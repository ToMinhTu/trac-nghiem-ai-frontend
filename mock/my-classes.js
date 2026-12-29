// Lớp của tôi, phần của sinh viên. Không trả điểm, email của bạn khác và mã lớp.
import { studentCodeError } from '../src/lib/studentCode.js';
import { statusOf } from './assignments.js';
import { canSeeAnswers } from './attempts.js';
import {
  assignmentSummary,
  attemptsOf,
  bestOf,
  classAssignments,
  classMaterials,
  classPosts,
  classSummary,
  isMember,
  submittedOf,
} from './class-info.js';
import { scoreOf } from './class-scores.js';
import { createCodeLimit } from './code-limit.js';
import { dropMember, reminderAt } from './emails.js';
import { fail } from './fail.js';
import { notifyAgain } from './notifications.js';

const cleanStudentCode = (value) =>
  String(value ?? '')
    .trim()
    .toUpperCase();

export function myClassRoutes(db) {
  const codeLimit = createCodeLimit();
  const findJoined = (id, user) =>
    db.classes.find((c) => c.id === Number(id) && isMember(c, user.id) && !c.isArchived) ?? fail(404, 'Không tìm thấy lớp.');

  function findByCode(code, user) {
    codeLimit.check(user);
    const wanted = String(code ?? '')
      .trim()
      .toUpperCase();
    const group = db.classes.find((c) => c.joinCode === wanted && !c.isArchived);
    if (group) return group;
    codeLimit.countWrong(user);
    const message = 'Không tìm thấy lớp với mã này.';
    return fail(404, message, { code: message });
  }
  const requestOf = (group, user) => db.classRequests.find((r) => r.classId === group.id && r.userId === user.id);

  // Khóa mã chỉ chặn người chưa vào lớp và chưa gửi yêu cầu
  function checkOpen(group) {
    const message = 'Lớp đang ngừng nhận sinh viên. Bạn hỏi giáo viên nhé.';
    if (group.isLocked) fail(409, message, { code: message });
  }

  function requestView({ id, classId, code, studentCode, status, reason, createdAt }) {
    const { name, teacherName } = classSummary(
      db,
      db.classes.find((c) => c.id === classId),
    );
    return { id, classId, className: name, teacherName, code, studentCode, status, reason, createdAt };
  }

  function assignmentView(item, user) {
    const doing = attemptsOf(db, item, user.id).find((a) => !a.submittedAt);
    const submitted = submittedOf(db, item, user.id);
    const best = submitted.length ? bestOf(submitted) : null;
    return {
      ...assignmentSummary(item),
      attemptStatus: doing ? 'doing' : best ? 'submitted' : 'none',
      attemptId: (doing ?? best)?.id ?? null,
      bestScore: best?.score ?? null,
      reminderAt: reminderAt(db, item, user.id),
    };
  }

  // Số câu đúng chỉ có khi đã được xem đáp án
  function scoreRow(item, user) {
    const { attemptId, status, score, correct, total, minutes } = scoreOf(db, item, user.id);
    return { assignmentId: item.id, title: item.title, attemptId, status, score, correct: canSeeAnswers(item) ? correct : null, total, minutes };
  }

  const materialsFor = (group, user) =>
    classMaterials(db, group).map(({ id, title, readMinutes }) => ({ id, title, readMinutes, isRead: user.readIds.includes(id) }));

  return [
    [
      'GET',
      /^\/me\/classes$/,
      'student',
      ({ user }) =>
        db.classes
          .filter((c) => isMember(c, user.id) && !c.isArchived)
          .map((c) => ({
            ...classSummary(db, c),
            waitingTestCount: classAssignments(db, c).filter(
              (a) => a.kind === 'test' && statusOf(a) === 'open' && !submittedOf(db, a, user.id).length,
            ).length,
            materialCount: classMaterials(db, c).length,
            postCount: classPosts(db, c).length,
          })),
    ],
    [
      'GET',
      /^\/me\/classes\/(\d+)$/,
      'student',
      ({ user, params }) => {
        const group = findJoined(params[0], user);
        const list = classAssignments(db, group);
        return {
          ...classSummary(db, group),
          assignments: list.map((a) => assignmentView(a, user)),
          materials: materialsFor(group, user),
          posts: classPosts(db, group),
          scores: list.filter((a) => a.kind === 'test' && statusOf(a) !== 'upcoming').map((a) => scoreRow(a, user)),
        };
      },
    ],
    [
      'GET',
      /^\/classes\/lookup$/,
      'student',
      ({ user, query }) => {
        const group = findByCode(query.get('code'), user);
        const joined = isMember(group, user.id);
        const hasPendingRequest = requestOf(group, user)?.status === 'pending';
        if (!joined && !hasPendingRequest) checkOpen(group);
        return { ...classSummary(db, group), isMember: joined, hasPendingRequest };
      },
    ],
    // Yêu cầu đang chờ hoặc bị từ chối, mới nhất đứng trước
    [
      'GET',
      /^\/me\/class-requests$/,
      'student',
      ({ user }) =>
        db.classRequests
          .filter((r) => r.userId === user.id)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          .map(requestView),
    ],
    // Bị từ chối rồi thì gửi lại được, yêu cầu mới thay yêu cầu cũ
    [
      'POST',
      /^\/class-requests$/,
      'student',
      ({ user, body }) => {
        const group = findByCode(body.code, user);
        const old = requestOf(group, user);
        const conflict = (message) => fail(409, message, { code: message });
        if (isMember(group, user.id)) conflict('Bạn đã ở trong lớp này.');
        if (old?.status === 'pending') conflict('Bạn đã gửi yêu cầu vào lớp này, đang chờ duyệt.');
        checkOpen(group);
        const fullName = String(body.fullName ?? '').trim();
        const studentCode = cleanStudentCode(body.studentCode);
        const errors = {
          ...((!fullName || fullName.length > 100) && { fullName: 'Họ tên cần từ 1 đến 100 ký tự.' }),
          ...(studentCodeError(studentCode) && { studentCode: studentCodeError(studentCode) }),
        };
        if (Object.keys(errors).length) fail(400, Object.values(errors)[0], errors);
        const request = {
          id: db.nextId++,
          classId: group.id,
          userId: user.id,
          code: group.joinCode,
          fullName,
          studentCode,
          status: 'pending',
          reason: null,
          createdAt: new Date().toISOString(),
        };
        db.classRequests = [...db.classRequests.filter((r) => r !== old), request];
        notifyAgain(db, group.teacherId, `${fullName} xin vào lớp ${group.name}`, `/classes/${group.id}?tab=requests`);
        return requestView(request);
      },
    ],
    // Hủy yêu cầu đang chờ, hoặc xóa yêu cầu bị từ chối khỏi danh sách
    [
      'DELETE',
      /^\/class-requests\/(\d+)$/,
      'student',
      ({ user, params }) => {
        const request = db.classRequests.find((r) => r.id === Number(params[0]) && r.userId === user.id);
        if (!request) fail(404, 'Yêu cầu này không còn. Có thể giáo viên vừa duyệt.');
        db.classRequests = db.classRequests.filter((r) => r !== request);
        return {};
      },
    ],
    [
      'POST',
      /^\/classes\/(\d+)\/leave$/,
      'student',
      ({ user, params }) => {
        const group = findJoined(params[0], user);
        if (classAssignments(db, group).some((a) => attemptsOf(db, a, user.id).some((x) => !x.submittedAt)))
          fail(409, 'Bạn đang làm bài của lớp. Hãy nộp bài trước khi rời lớp.');
        group.members = group.members.filter((m) => m.userId !== user.id);
        group.formerIds.push(user.id);
        dropMember(db, group, user.id);
        return {};
      },
    ],
  ];
}
