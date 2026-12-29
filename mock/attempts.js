import { LATE_MINUTES } from '../src/lib/duration.js';
import { cleanCode } from '../src/lib/code.js';
import { reminderAt } from './emails.js';
import { mixQuestions } from './shuffle.js';
import { useAi } from './ai.js';
import { allAssignments, statusOf } from './assignments.js';
import { isMember } from './class-info.js';
import { createCodeLimit } from './code-limit.js';
import { fail } from './fail.js';
import { isAlwaysOpen, ratingOf } from './snapshot.js';

export const correctKeys = (question) => question.options.filter((o) => o.isCorrect).map((o) => o.key);
// Câu nhiều đáp án phải chọn đúng toàn bộ mới có điểm
export const isRight = (question, selected = []) => [...selected].sort().join() === correctKeys(question).join();

// Thang điểm 10, làm tròn 2 chữ số
export function score({ questions, answers }) {
  const count = questions.filter((q) => isRight(q, answers[q.id])).length;
  return Math.round((count / questions.length) * 1000) / 100;
}

export const canSeeAnswers = (assignment) => assignment.resultRelease === 'submit' || statusOf(assignment) === 'closed';

// submitType: 'manual' là tự bấm Nộp, 'auto' là hệ thống nộp khi hết giờ hoặc bài bị đóng,
// 'late_sync' là đã gửi bù đáp án làm lúc mất mạng
export function finishAttempt(attempt) {
  attempt.submitType ??= 'auto';
  attempt.submittedAt = new Date(Math.min(Date.now(), attempt.expiresAt)).toISOString();
  attempt.score = score(attempt);
}

// Hạn gửi bù, null khi không gửi bù được: tự nộp, đã gửi bù, đã xem đáp án hoặc quá 10 phút
function lateUntil(attempt) {
  const until = attempt.expiresAt + LATE_MINUTES * 60_000;
  return attempt.submitType === 'auto' && !attempt.answersViewedAt && Date.now() <= until ? new Date(until).toISOString() : null;
}

// withAnswers là false thì không được gửi đáp án đúng
export const attemptView = (attempt, withAnswers) => ({
  id: attempt.id,
  attemptNo: attempt.attemptNo,
  submittedAt: attempt.submittedAt,
  submitType: attempt.submittedAt && (attempt.submitType ?? 'manual'),
  questions: attempt.questions.map((q) => {
    const selected = attempt.answers[q.id] ?? [];
    const question = {
      id: q.id,
      type: q.type,
      content: q.content,
      imageUrl: q.imageUrl,
      options: q.options.map(({ key, content }) => ({ key, content })),
      selected,
      isFlagged: Boolean(attempt.flags[q.id]),
    };
    if (!withAnswers) return question;
    return {
      ...question,
      correctKeys: correctKeys(q),
      isCorrect: isRight(q, selected),
      aiExplanation: attempt.explanations[q.id] ?? null,
      sourceUrl: q.sourceUrl ?? null,
      sourceTitle: q.sourceTitle ?? null,
      sourceChecked: q.sourceChecked ?? null,
    };
  }),
});

const timeText = (value) => {
  const date = new Date(value);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())} ngày ${pad(date.getDate())}/${pad(date.getMonth() + 1)}`;
};

const attemptsBy = (db, assignment, user) =>
  db.attempts.filter((a) => a.assignmentId === assignment.id && a.studentId === user.id);

// Bài giao cho lớp chỉ dành cho thành viên, trừ người đã làm trước khi rời lớp
// Đề AI cá nhân chỉ người tạo mở được
function canOpen(db, assignment, user) {
  if (assignment.isPersonal) return assignment.teacherId === user.id;
  const group = db.classes.find((c) => c.id === assignment.classId);
  return isAlwaysOpen(assignment) || (group && isMember(group, user.id)) || attemptsBy(db, assignment, user).length > 0;
}

// Bài giao như sinh viên thấy, không kèm câu hỏi
export function studentView(db, a, user) {
  const attempts = attemptsBy(db, a, user);
  const submitted = attempts.filter((x) => x.submittedAt);
  const best = submitted.length ? submitted.reduce((x, y) => (y.score > x.score ? y : x)) : null;
  const set = isAlwaysOpen(a) ? db.sets.find((s) => s.id === a.setId) : null;
  const publicSet = a.isPersonal ? null : set;
  return {
    id: a.id,
    title: a.title,
    kind: a.kind,
    status: statusOf(a),
    questionCount: a.questions.length,
    durationMinutes: a.durationMinutes,
    opensAt: a.opensAt,
    closesAt: a.closesAt,
    resultRelease: a.resultRelease,
    shuffleQuestions: Boolean(a.shuffleQuestions),
    shuffleOptions: Boolean(a.shuffleOptions),
    className: db.classes.find((c) => c.id === a.classId)?.name ?? null,
    teacherName: db.users.find((u) => u.id === a.teacherId).fullName,
    isPersonal: Boolean(a.isPersonal),
    setId: publicSet?.id ?? null,
    courseTermId: set?.courseTermId ?? null,
    rating: publicSet && ratingOf(publicSet),
    submittedCount: submitted.length,
    doingAttemptId: attempts.find((x) => !x.submittedAt)?.id ?? null,
    bestAttemptId: best?.id ?? null,
    bestScore: best?.score ?? null,
    reminderAt: reminderAt(db, a, user.id),
  };
}

// Bài kiểm tra của các lớp đang tham gia
const classTests = (db, user) =>
  allAssignments(db)
    .filter((a) => a.kind === 'test' && db.classes.some((c) => c.id === a.classId && !c.isArchived && isMember(c, user.id)))
    .map((a) => studentView(db, a, user));

export function findStudentAssignment(db, id, user) {
  const found = allAssignments(db).find((a) => a.id === Number(id) && canOpen(db, a, user)) ?? fail(404, 'Không tìm thấy bài.');
  return studentView(db, found, user);
}

export function attemptRoutes(db) {
  const attemptsOf = (assignment, user) => attemptsBy(db, assignment, user);
  const codeLimit = createCodeLimit();
  const assignmentOf = (attempt) => allAssignments(db).find((a) => a.id === attempt.assignmentId);
  const findOwn = (id, user) =>
    db.attempts.find((a) => a.id === Number(id) && a.studentId === user.id) ?? fail(404, 'Không tìm thấy bài làm.');
  function checkAnswer(attempt, { versionQuestionId, selected }) {
    const question = attempt.questions.find((q) => q.id === versionQuestionId);
    const isValid = question && Array.isArray(selected) && selected.every((key) => question.options.some((o) => o.key === key));
    if (!isValid || (question.type !== 'multiple' && selected.length > 1)) fail(400, 'Đáp án không hợp lệ.');
  }
  const remaining = (attempt) => Math.max(0, Math.ceil((attempt.expiresAt - Date.now()) / 1000));

  return [
    // Mã ôn tập mở mọi đề ôn tập công khai của giáo viên. Bài kiểm tra không có mã.
    [
      'GET',
      /^\/practice-codes\/([^/]+)$/,
      'student',
      ({ user, params }) => {
        codeLimit.check(user);
        const code = cleanCode(decodeURIComponent(params[0]));
        const found = allAssignments(db).filter((a) => a.code === code && canOpen(db, a, user));
        if (!code || !found.length) {
          codeLimit.countWrong(user);
          const isClassCode = db.classes.some((c) => c.joinCode === code);
          fail(404, isClassCode ? 'Đây là mã lớp. Bạn dùng mã này ở mục Lớp của tôi.' : 'Không tìm thấy mã ôn tập này. Bài kiểm tra không cần mã, bạn mở trong lớp của mình.');
        }
        return found.map((a) => studentView(db, a, user));
      },
    ],
    // Đang mở: sắp đóng đứng trước. Sắp mở: mở sớm đứng trước. Đã đóng: mới đóng đứng trước.
    [
      'GET',
      /^\/me\/assignments$/,
      'student',
      ({ user }) => {
        const tests = classTests(db, user);
        const by = (status, key) => tests.filter((a) => a.status === status).sort((a, b) => a[key].localeCompare(b[key]));
        return { open: by('open', 'closesAt'), upcoming: by('upcoming', 'opensAt'), closed: by('closed', 'closesAt').reverse() };
      },
    ],
    // Các lượt đã nộp, mới nhất đứng trước. classId là 0 thì lấy bài tự ôn, không thuộc lớp.
    // total là số lượt trước khi lọc.
    [
      'GET',
      /^\/attempts$/,
      'student',
      ({ user, query }) => {
        const [kind, classId] = [query.get('kind'), query.get('classId')];
        const mine = db.attempts
          .filter((a) => a.studentId === user.id && a.submittedAt)
          .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
          .map((a) => ({ attempt: a, assignment: assignmentOf(a) }));
        const items = mine
          .filter(({ assignment }) => (!kind || assignment.kind === kind) && (!classId || (assignment.classId ?? 0) === Number(classId)))
          .map(({ attempt, assignment: { id, title, kind: type } }) => ({
            id: attempt.id,
            attemptNo: attempt.attemptNo,
            score: attempt.score,
            startedAt: new Date(attempt.startedAt).toISOString(),
            submittedAt: attempt.submittedAt,
            submitType: attempt.submitType ?? 'manual',
            assignment: { id, title, kind: type },
          }));
        return { total: mine.length, items };
      },
    ],
    [
      'POST',
      /^\/attempts$/,
      'student',
      ({ user, body }) => {
        const assignment =
          allAssignments(db).find((a) => a.id === body.assignmentId && canOpen(db, a, user)) ?? fail(404, 'Không tìm thấy bài.');
        const mine = attemptsOf(assignment, user);
        const latest = mine.at(-1);
        if (latest && !latest.submittedAt) return { id: latest.id };
        if (latest && assignment.kind === 'test') fail(409, 'Bạn đã làm bài kiểm tra này.', undefined, { attemptId: latest.id });
        const status = statusOf(assignment);
        if (status === 'upcoming') fail(409, `Bài mở lúc ${timeText(assignment.opensAt)}.`);
        if (status === 'closed') fail(409, `Bài đã đóng lúc ${timeText(assignment.closesAt)}.`);
        const closesAt = assignment.closesAt ? new Date(assignment.closesAt).getTime() : Infinity;
        const attempt = {
          id: db.nextId++,
          assignmentId: assignment.id,
          studentId: user.id,
          attemptNo: mine.length + 1,
          versionNumber: assignment.versionNumber,
          startedAt: Date.now(),
          // Hạn nộp là mốc đến trước: hết thời lượng hoặc giờ đóng bài
          expiresAt: Math.min(Date.now() + assignment.durationMinutes * 60_000, closesAt),
          submittedAt: null,
          score: null,
          // Thứ tự được chốt ở đây, tải lại trang không đổi
          questions: mixQuestions(assignment.questions, assignment),
          answers: {},
          flags: {},
          explanations: {},
        };
        db.attempts.push(attempt);
        return { id: attempt.id };
      },
    ],
    [
      'GET',
      /^\/attempts\/(\d+)$/,
      'student',
      ({ user, params }) => {
        const attempt = findOwn(params[0], user);
        const assignment = assignmentOf(attempt);
        const { id, setId, title, kind, closesAt } = assignment;
        const isDone = Boolean(attempt.submittedAt);
        const answersVisible = isDone && canSeeAnswers(assignment);
        if (answersVisible) attempt.answersViewedAt ??= Date.now();
        const result = {
          ...attemptView(attempt, answersVisible),
          assignment: {
            id,
            title,
            kind,
            closesAt,
            status: statusOf(assignment),
            isPersonal: Boolean(assignment.isPersonal),
            setId: isAlwaysOpen(assignment) && !assignment.isPersonal ? setId : null,
          },
        };
        if (!isDone) return { ...result, remainingSeconds: remaining(attempt) };
        const attempts = attemptsOf(assignment, user)
          .filter((a) => a.submittedAt)
          .map((a) => ({ id: a.id, attemptNo: a.attemptNo, score: a.score, submittedAt: a.submittedAt }));
        return {
          ...result,
          answersVisible,
          answersVisibleAt: assignment.resultRelease === 'close' ? assignment.closesAt : attempt.submittedAt,
          lateUntil: lateUntil(attempt),
          startedAt: new Date(attempt.startedAt).toISOString(),
          score: attempt.score,
          attempts,
        };
      },
    ],
    // Bài chưa nộp sắp hết giờ nhất, cho thanh nhắc ở mọi trang
    [
      'GET',
      /^\/me\/doing-attempt$/,
      'student',
      ({ user }) => {
        const [first] = db.attempts
          .filter((a) => a.studentId === user.id && !a.submittedAt)
          .sort((a, b) => a.expiresAt - b.expiresAt);
        return {
          attempt: first ? { attemptId: first.id, title: assignmentOf(first).title, remainingSeconds: remaining(first) } : null,
        };
      },
    ],
    [
      'PUT',
      /^\/attempts\/(\d+)\/answers$/,
      'student',
      ({ user, params, body }) => {
        const attempt = findOwn(params[0], user);
        if (attempt.submittedAt) fail(409, 'Lượt làm đã kết thúc.');
        checkAnswer(attempt, body);
        attempt.answers[body.versionQuestionId] = body.selected;
        attempt.flags[body.versionQuestionId] = Boolean(body.isFlagged);
        return { saved: true, remainingSeconds: remaining(attempt) };
      },
    ],
    // Gửi bù đáp án làm lúc mất mạng, một lần, trong 10 phút sau khi hết giờ
    [
      'POST',
      /^\/attempts\/(\d+)\/late-answers$/,
      'student',
      ({ user, params, body }) => {
        const attempt = findOwn(params[0], user);
        if (!attempt.submittedAt) fail(409, 'Lượt làm chưa kết thúc.');
        if (attempt.submitType === 'late_sync') fail(409, 'Lượt này đã gửi bù một lần rồi.');
        if (attempt.submitType !== 'auto') fail(409, 'Bạn đã nộp bài này rồi.');
        if (attempt.answersViewedAt) fail(409, 'Bạn đã mở xem đáp án của bài này.');
        if (!lateUntil(attempt)) fail(409, `Đã quá ${LATE_MINUTES} phút kể từ lúc hết giờ.`);
        const answers = Array.isArray(body.answers) && body.answers.length ? body.answers : fail(400, 'Chưa có đáp án nào.');
        answers.forEach((answer) => checkAnswer(attempt, answer));
        answers.forEach(({ versionQuestionId, selected }) => { attempt.answers[versionQuestionId] = selected; });
        attempt.submitType = 'late_sync';
        attempt.score = score(attempt);
        return { submitType: attempt.submitType, score: attempt.score };
      },
    ],
    // Nộp lần hai vẫn trả về điểm cũ
    [
      'POST',
      /^\/attempts\/(\d+)\/submit$/,
      'student',
      ({ user, params }) => {
        const attempt = findOwn(params[0], user);
        if (!attempt.submittedAt) {
          attempt.submitType = 'manual';
          finishAttempt(attempt);
        }
        return { score: attempt.score };
      },
    ],
    [
      'POST',
      /^\/attempts\/(\d+)\/questions\/(\d+)\/explain$/,
      'student',
      ({ user, params }) => {
        const attempt = findOwn(params[0], user);
        if (!attempt.submittedAt || !canSeeAnswers(assignmentOf(attempt))) fail(409, 'Chưa đến lúc xem đáp án.');
        const question = attempt.questions.find((q) => q.id === Number(params[1])) ?? fail(404, 'Không tìm thấy câu hỏi.');
        // Đã giải thích rồi thì trả lại, không tính thêm lượt AI
        if (attempt.explanations[question.id]) return attempt.explanations[question.id];
        useAi(db, user, 'explain');
        const names = (options) => options.map((o) => `"${o.content}"`).join(', ');
        const chosen = question.options.filter((o) => attempt.answers[question.id]?.includes(o.key));
        const parts = [
          `Đáp án đúng là ${names(question.options.filter((o) => o.isCorrect))}.`,
          question.explanation,
          chosen.length > 0 && `Bạn đã chọn ${names(chosen)}, chưa khớp với đáp án.`,
        ];
        attempt.explanations[question.id] = { content: parts.filter(Boolean).join(' '), mock: true };
        return attempt.explanations[question.id];
      },
    ],
  ];
}
