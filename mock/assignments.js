import { SCORE_STATUS } from '../src/labels.js';
import { MAX_MINUTES } from '../src/lib/duration.js';
import { normalizeText } from '../src/lib/question.js';
import { attemptView, findStudentAssignment, finishAttempt, isRight } from './attempts.js';
import { byName } from './class-info.js';
import { scoreOf } from './class-scores.js';
import { cancelReminders, emailRows, emailSummary, rescheduleReminders, resendEmails, runEmails, scheduleReminders } from './emails.js';
import { excelFile, fullTime } from './excel-file.js';
import { fail } from './fail.js';
import { notify, notifyAgain } from './notifications.js';
import { mixQuestions } from './shuffle.js';
import { isAlwaysOpen, latestVersion } from './snapshot.js';

const DAY = 24 * 60 * 60 * 1000;
// "08:00 30/12"
const timeText = (value) => {
  const date = new Date(value);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())} ${pad(date.getDate())}/${pad(date.getMonth() + 1)}`;
};
const round = (value) => Math.round(value * 100) / 100;

export function statusOf({ opensAt, closesAt }) {
  if (new Date(opensAt) > new Date()) return 'upcoming';
  return closesAt && new Date(closesAt) <= new Date() ? 'closed' : 'open';
}

// Bài giao kèm câu hỏi. Bài của lớp giữ phiên bản lúc giao.
// Đề ôn tập công khai lấy tên, thời lượng, lớp và phiên bản mới nhất của bộ đề.
export function fullAssignment(db, assignment) {
  const set = db.sets.find((s) => s.id === assignment.setId);
  if (!isAlwaysOpen(assignment)) {
    return { ...assignment, questions: set.versions.find((v) => v.number === assignment.versionNumber).questions };
  }
  const { number, questions } = latestVersion(set);
  const teacher = db.users.find((u) => u.id === set.ownerId);
  return {
    ...assignment,
    title: set.title,
    isPersonal: set.kind === 'ai_practice',
    code: teacher.practiceCode,
    classId: set.classId,
    durationMinutes: set.durationMinutes,
    resultRelease: 'submit',
    // Bản đầy đủ có số phiên bản, nên cần đánh dấu để vẫn nhận ra đề mở thường xuyên
    usesLatestVersion: true,
    versionNumber: number,
    questions,
  };
}

export const allAssignments = (db) => db.assignments.map((a) => fullAssignment(db, a));

// Mã ôn tập và mã lớp không được trùng nhau
export const isCodeUsed = (db, code, { userId } = {}) =>
  db.users.some((u) => u.id !== userId && u.practiceCode === code) || db.classes.some((c) => c.joinCode === code);

// Chạy trước mỗi yêu cầu: nộp các lượt hết giờ, gửi email và thông báo theo giờ
export function runSchedule(db) {
  db.attempts.filter((a) => !a.submittedAt && a.expiresAt <= Date.now()).forEach((a) => finishAttempt(a));
  runEmails(db);
  for (const a of db.assignments.filter((x) => !isAlwaysOpen(x))) {
    const status = statusOf(a);
    const once = (event, send) => {
      if (a.announced.includes(event)) return;
      a.announced.push(event);
      send();
    };
    const members = db.classes.find((c) => c.id === a.classId)?.members.map((m) => m.userId) ?? [];
    const submitted = db.attempts.filter((x) => x.assignmentId === a.id && x.submittedAt);
    if (status === 'open' && new Date(a.closesAt) - Date.now() < DAY) {
      const waiting = members.filter((id) => !submitted.some((x) => x.studentId === id));
      once('soon', () => waiting.forEach((id) => notify(db, id, `Sắp đóng: ${a.title}`, `/tests/${a.id}`)));
    }
    if (status === 'closed') {
      once('closed', () => {
        notify(db, a.teacherId, `Bài đã đóng: ${a.title}`, `/assignments/${a.id}`);
        if (a.resultRelease === 'close') {
          submitted.forEach((x) => notify(db, x.studentId, `Đã được xem đáp án: ${a.title}`, `/attempts/${x.id}`));
        }
      });
    }
  }
}

export function assignmentRoutes(db) {
  const attemptsOf = (id) => db.attempts.filter((a) => a.assignmentId === id);
  const classOf = (id) => db.classes.find((c) => c.id === id);
  const membersOf = (classId) => classOf(classId)?.members.map((m) => m.userId) ?? [];
  const tellClass = (classId, title, link) => membersOf(classId).forEach((id) => notifyAgain(db, id, title, link));
  const findOwn = (id, user) =>
    allAssignments(db).find((a) => a.id === Number(id) && a.teacherId === user.id) ?? fail(404, 'Không tìm thấy bài giao.');
  // Bài đã giao cho lớp. Đề ôn tập công khai thì sửa trong bộ đề.
  const findClassWork = (id, user) => {
    findOwn(id, user);
    return db.assignments.find((a) => a.id === Number(id) && !isAlwaysOpen(a)) ?? fail(404, 'Không tìm thấy bài giao.');
  };
  const summary = ({ questions, announced, teacherId, usesLatestVersion, ...a }) => {
    const attempts = attemptsOf(a.id);
    return {
      ...a,
      className: classOf(a.classId)?.name ?? null,
      isClassArchived: classOf(a.classId)?.isArchived ?? false,
      memberCount: membersOf(a.classId).length,
      status: statusOf(a),
      questionCount: questions.length,
      hasAttempts: attempts.length > 0,
      submittedCount: new Set(attempts.filter((x) => x.submittedAt).map((x) => x.studentId)).size,
      emails: emailSummary(db, a),
    };
  };

  // Trả về phần dữ liệu đã kiểm tra. old là bài đang sửa.
  function clean(body, user, old) {
    const set = db.sets.find((s) => s.id === body.setId && s.ownerId === user.id && s.kind === 'test');
    const group = db.classes.find((c) => c.id === body.classId && c.teacherId === user.id && !c.isArchived);
    const [opens, closes] = [new Date(body.opensAt), new Date(body.closesAt)];
    const title = String(body.title ?? '').trim() || set?.title;
    const errors = {
      setId: set ? '' : 'Bạn hãy chọn đề.',
      classId: group ? '' : 'Bạn hãy chọn lớp.',
      kind: ['test', 'practice'].includes(body.kind) ? '' : 'Loại bài không hợp lệ.',
      title: title?.length > 200 ? 'Tên bài dài tối đa 200 ký tự.' : '',
      opensAt: Number.isNaN(opens.getTime()) ? 'Bạn hãy chọn giờ mở.' : '',
      closesAt: !(closes > opens) ? 'Giờ đóng phải sau giờ mở.' : closes < new Date() ? 'Giờ đóng đã qua.' : '',
      durationMinutes:
        Number.isInteger(body.durationMinutes) && body.durationMinutes >= 1 && body.durationMinutes <= MAX_MINUTES
          ? ''
          : 'Từ 1 đến 180 phút.',
    };
    const found = Object.fromEntries(Object.entries(errors).filter(([, message]) => message));
    if (Object.keys(found).length) fail(400, Object.values(found)[0], found);
    return {
      setId: set.id,
      classId: group.id,
      kind: body.kind,
      title,
      opensAt: opens.toISOString(),
      closesAt: closes.toISOString(),
      durationMinutes: body.durationMinutes,
      shuffleQuestions: Boolean(body.shuffleQuestions),
      shuffleOptions: Boolean(body.shuffleOptions),
      resultRelease: body.resultRelease === 'submit' ? 'submit' : 'close',
      // Bài ôn tập của lớp không gửi email
      sendReminder: body.kind === 'test' && Boolean(body.sendReminder),
      versionNumber: old?.setId === set.id ? old.versionNumber : latestVersion(set).number,
    };
  }

  // Những điều nên biết trước khi giao, giáo viên vẫn được giao
  function warningsOf(data) {
    const minutes = (new Date(data.closesAt) - Math.max(Date.now(), new Date(data.opensAt))) / 60_000;
    const publicTexts = db.sets
      .filter((s) => s.kind === 'practice')
      .flatMap((s) => latestVersion(s).questions.map((q) => normalizeText(q.content)));
    const known = fullAssignment(db, data).questions.filter((q) =>
      publicTexts.includes(normalizeText(q.content)),
    ).length;
    return [
      minutes < data.durationMinutes && 'Từ lúc mở đến lúc đóng ngắn hơn thời gian làm, sinh viên có thể thiếu giờ.',
      !membersOf(data.classId).length && 'Lớp chưa có sinh viên nào.',
      data.kind === 'test' &&
        known > 0 && `${known} câu trong đề này đang có ở đề ôn tập công khai, sinh viên có thể đã biết đáp án.`,
    ].filter(Boolean);
  }

  // Cả lớp, gồm người chưa làm và người đã rời lớp nhưng từng làm bài
  function results(assignment) {
    const started = attemptsOf(assignment.id).map((a) => a.studentId);
    return [...new Set([...membersOf(assignment.classId), ...started])]
      .map((studentId) => {
        const { fullName, studentCode, email } = db.users.find((u) => u.id === studentId);
        return { studentId, studentCode, fullName, email, ...scoreOf(db, assignment, studentId) };
      })
      .sort(byName);
  }

  function stats(assignment) {
    // Đề ôn tập chỉ tính lượt đầu của mỗi sinh viên trên phiên bản hiện tại
    const used = attemptsOf(assignment.id).filter(
      (a) => a.submittedAt && (assignment.kind === 'test' || (a.attemptNo === 1 && a.versionNumber === assignment.versionNumber)),
    );
    const scores = used.map((a) => a.score);
    if (!used.length) return { attemptCount: 0 };
    return {
      attemptCount: used.length,
      average: round(scores.reduce((a, b) => a + b, 0) / used.length),
      highest: Math.max(...scores),
      lowest: Math.min(...scores),
      // Số bài trong các khoảng 0-2, 2-4, 4-6, 6-8, 8-10
      distribution: [0, 1, 2, 3, 4].map((i) => scores.filter((s) => Math.min(4, Math.floor(s / 2)) === i).length),
      questions: assignment.questions.map((q) => {
        const correctCount = used.filter((a) => isRight(q, a.answers[q.id])).length;
        return {
          id: q.id,
          content: q.content,
          correctCount,
          correctPercent: Math.round((correctCount / used.length) * 100),
          options: q.options.map((o) => ({ ...o, count: used.filter((a) => a.answers[q.id]?.includes(o.key)).length })),
        };
      }),
    };
  }

  return [
    [
      'GET',
      /^\/assignments$/,
      'teacher',
      ({ user }) =>
        allAssignments(db)
          .filter((a) => a.teacherId === user.id && !isAlwaysOpen(a))
          .sort((a, b) => b.opensAt.localeCompare(a.opensAt))
          .map(summary),
    ],
    [
      'GET',
      /^\/assignments\/(\d+)$/,
      ['teacher', 'student'],
      ({ user, params }) =>
        user.role === 'student' ? findStudentAssignment(db, params[0], user) : summary(findOwn(params[0], user)),
    ],
    [
      'POST',
      /^\/assignments$/,
      'teacher',
      ({ user, body }) => {
        const data = clean(body, user);
        const warnings = warningsOf(data);
        if (warnings.length && !body.confirmWarnings) fail(409, warnings.join(' '), undefined, { warnings });
        const assignment = { ...data, id: db.nextId++, teacherId: user.id, announced: [] };
        db.assignments.push(assignment);
        tellClass(data.classId, `${data.kind === 'test' ? 'Bài kiểm tra' : 'Bài ôn'} mới: ${data.title}`, `/tests/${assignment.id}`);
        scheduleReminders(db, assignment, membersOf(data.classId));
        return summary(fullAssignment(db, assignment));
      },
    ],
    // Đề của hai sinh viên đầu lớp sau khi trộn, để giáo viên xem thử. Mỗi lần gọi trộn lại.
    [
      'POST',
      /^\/assignments\/preview-shuffle$/,
      'teacher',
      ({ user, body }) => {
        const set = db.sets.find((x) => x.id === body.setId && x.ownerId === user.id) ?? fail(404, 'Không tìm thấy bộ đề.');
        const { questions } = set.versions.find((v) => v.number === body.versionNumber) ?? latestVersion(set);
        const group = db.classes.find((c) => c.id === body.classId && c.teacherId === user.id);
        const names = membersOf(group?.id).map((id) => db.users.find((u) => u.id === id).fullName);
        return {
          students: [0, 1].map((i) => ({
            name: names[i] ?? `Sinh viên ${i + 1}`,
            questions: mixQuestions(questions, body).map((q) => ({ content: q.content, options: q.options.map((o) => o.content) })),
          })),
        };
      },
    ],
    [
      'PATCH',
      /^\/assignments\/(\d+)$/,
      'teacher',
      ({ user, params, body }) => {
        const old = findClassWork(params[0], user);
        if (statusOf(old) === 'closed') fail(409, 'Bài đã đóng nên không sửa được.');
        const data = clean({ ...old, ...body }, user, old);
        const attempts = attemptsOf(old.id);
        // Đã có người làm thì chỉ đổi được giờ đóng và lúc cho xem đáp án
        const isLocked = ({ closesAt, resultRelease, ...rest }) => Object.keys(rest).some((key) => rest[key] !== old[key]);
        if (attempts.length && isLocked(data))
          fail(409, 'Đã có sinh viên làm bài, nên chỉ đổi được giờ đóng và lúc cho xem đáp án.');
        const warnings = warningsOf(data).filter((text) => text.startsWith('Từ lúc mở'));
        if (warnings.length && !attempts.length && !body.confirmWarnings) fail(409, warnings.join(' '), undefined, { warnings });
        const isTimeChanged = ['opensAt', 'closesAt', 'durationMinutes'].some((key) => old[key] !== data[key]);
        const oldClassId = old.classId;
        // Chuyển sang lớp khác thì với lớp cũ là hủy bài
        if (oldClassId !== data.classId) {
          tellClass(oldClassId, `Đã hủy bài: ${old.title}`, `/my-classes/${oldClassId}`);
          cancelReminders(db, old, membersOf(oldClassId));
        }
        Object.assign(old, data);
        if (oldClassId !== data.classId) tellClass(data.classId, `${data.kind === 'test' ? 'Bài kiểm tra' : 'Bài ôn'} mới: ${data.title}`, `/tests/${old.id}`);
        else if (isTimeChanged) tellClass(data.classId, `Đổi giờ: ${data.title}, mở ${timeText(data.opensAt)}, đóng ${timeText(data.closesAt)}`, `/tests/${old.id}`);
        rescheduleReminders(db, old, membersOf(data.classId), { isTimeChanged: isTimeChanged && oldClassId === data.classId });
        attempts
          .filter((a) => !a.submittedAt)
          .forEach((a) => {
            a.expiresAt = Math.min(a.startedAt + old.durationMinutes * 60_000, new Date(old.closesAt).getTime());
          });
        return summary(fullAssignment(db, old));
      },
    ],
    [
      'DELETE',
      /^\/assignments\/(\d+)$/,
      'teacher',
      ({ user, params }) => {
        const old = findClassWork(params[0], user);
        if (attemptsOf(old.id).length) fail(409, 'Đã có sinh viên làm bài nên không xóa được.');
        // Bài chưa đóng thì báo cho lớp. Giữ thư hủy để tác vụ gửi email còn gửi được.
        if (statusOf(old) !== 'closed') {
          tellClass(old.classId, `Đã hủy bài: ${old.title}`, `/my-classes/${old.classId}`);
          cancelReminders(db, old, membersOf(old.classId));
          runEmails(db);
        }
        db.assignments = db.assignments.filter((a) => a !== old);
        return {};
      },
    ],
    [
      'POST',
      /^\/assignments\/(\d+)\/close$/,
      'teacher',
      ({ user, params }) => {
        const old = findClassWork(params[0], user);
        if (statusOf(old) !== 'open') fail(409, 'Bài không ở trạng thái đang mở.');
        old.closesAt = new Date().toISOString();
        attemptsOf(old.id)
          .filter((a) => !a.submittedAt)
          .forEach((a) => {
            a.expiresAt = Date.now();
          });
        runSchedule(db);
        return summary(fullAssignment(db, old));
      },
    ],
    ['GET', /^\/assignments\/(\d+)\/results$/, 'teacher', ({ user, params }) => results(findOwn(params[0], user))],
    ['GET', /^\/assignments\/(\d+)\/stats$/, 'teacher', ({ user, params }) => stats(findOwn(params[0], user))],
    [
      'GET',
      /^\/assignments\/(\d+)\/export$/,
      'teacher',
      ({ user, params, query }) => {
        const assignment = findOwn(params[0], user);
        const { title, kind, opensAt, closesAt } = assignment;
        const className = classOf(assignment.classId)?.name;
        const isPractice = kind === 'practice';
        return excelFile({
          fileName: query.get('fileName'),
          suggested: [className, title].filter(Boolean).join(' '),
          sheet: 'Bảng điểm',
          top: [
            [className ? `Lớp ${className}` : 'Đề công khai'],
            [`${isPractice ? 'Bài ôn tập' : 'Bài kiểm tra'}: ${title}`],
            [closesAt ? `Mở lúc ${fullTime(opensAt)}, đóng lúc ${fullTime(closesAt)}` : 'Mở thường xuyên'],
          ],
          heads: ['MSSV', 'Họ tên', 'Điểm', 'Số câu đúng', 'Số câu', 'Thời gian làm (phút)', ...(isPractice ? ['Số lượt'] : []), 'Trạng thái', 'Email', 'Giờ nộp'],
          rows: results(assignment).map((r) => [
            r.studentCode,
            r.fullName,
            r.score,
            r.correct,
            r.total,
            r.minutes,
            ...(isPractice ? [r.attemptCount] : []),
            SCORE_STATUS[r.status],
            r.email,
            fullTime(r.submittedAt),
          ]),
        });
      },
    ],
    // Thông báo trên web cho những bạn chưa nộp
    [
      'POST',
      /^\/assignments\/(\d+)\/remind$/,
      'teacher',
      ({ user, params }) => {
        const work = findClassWork(params[0], user);
        if (statusOf(work) !== 'open') fail(409, 'Bài không ở trạng thái đang mở.');
        const waiting = membersOf(work.classId).filter((id) => !attemptsOf(work.id).some((a) => a.studentId === id && a.submittedAt));
        waiting.forEach((id) => notifyAgain(db, id, `Giáo viên nhắc bạn làm bài: ${work.title}`, `/tests/${work.id}`));
        return { remindedCount: waiting.length };
      },
    ],
    [
      'GET',
      /^\/assignments\/(\d+)\/emails$/,
      'teacher',
      ({ user, params }) => {
        const work = findClassWork(params[0], user);
        return emailRows(db, work, membersOf(work.classId));
      },
    ],
    // Gửi lại một thư lỗi, không gửi studentId thì gửi lại mọi thư lỗi
    [
      'POST',
      /^\/assignments\/(\d+)\/emails\/resend$/,
      'teacher',
      ({ user, params, body }) => {
        const work = findClassWork(params[0], user);
        if (statusOf(work) === 'closed') fail(409, 'Bài đã đóng nên không gửi email nhắc nữa.');
        resendEmails(db, work, body.studentId);
        return emailRows(db, work, membersOf(work.classId));
      },
    ],
    // Bài làm của một sinh viên, giáo viên luôn thấy đáp án
    [
      'GET',
      /^\/assignments\/(\d+)\/attempts\/(\d+)$/,
      'teacher',
      ({ user, params }) => {
        const assignment = findOwn(params[0], user);
        const attempt =
          attemptsOf(assignment.id).find((a) => a.id === Number(params[1]) && a.submittedAt) ??
          fail(404, 'Không tìm thấy bài làm.');
        return { ...attemptView(attempt, true), studentName: db.users.find((u) => u.id === attempt.studentId).fullName, score: attempt.score };
      },
    ],
  ];
}
