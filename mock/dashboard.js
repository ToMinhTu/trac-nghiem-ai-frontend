// Số liệu trang chủ của từng vai trò, tính từ dữ liệu đang có trong API giả.
import { MIN_REVIEWED } from '../src/lib/scores.js';
import { aiUsage } from './ai-usage.js';
import { allAssignments, statusOf } from './assignments.js';
import { isMember, pendingRequests } from './class-info.js';
import { reminderAt } from './emails.js';
import { isAlwaysOpen } from './snapshot.js';
import { pendingFor } from './public-sets.js';
import { weakestTopic, wrongQuestions } from './progress.js';
import { currentCourse, homeSubjects } from './learning.js';

function teacherDashboard(db, user) {
  const openAssignments = allAssignments(db)
    .filter((a) => a.teacherId === user.id && !isAlwaysOpen(a) && statusOf(a) === 'open')
    .map(({ id, title, classId, closesAt }) => {
      const group = db.classes.find((c) => c.id === classId);
      return {
        id,
        title,
        className: group?.name ?? null,
        memberCount: group?.members.length ?? null,
        // Bài ôn làm được nhiều lượt, nên đếm theo sinh viên
        submittedCount: new Set(db.attempts.filter((a) => a.assignmentId === id && a.submittedAt).map((a) => a.studentId)).size,
        closesAt,
      };
    })
    .sort((a, b) => a.closesAt.localeCompare(b.closesAt));
  const submittedCount = (a) => new Set(db.attempts.filter((x) => x.assignmentId === a.id && x.submittedAt).map((x) => x.studentId)).size;
  // Bài kiểm tra gần nhất soạn được đề ôn bù, bài đã đóng đứng trước
  const [makeupTest] = allAssignments(db)
    .filter((a) => a.teacherId === user.id && a.kind === 'test' && submittedCount(a) >= MIN_REVIEWED)
    .filter((a) => !db.classes.find((c) => c.id === a.classId).isArchived)
    .sort((a, b) => (statusOf(b) === 'closed') - (statusOf(a) === 'closed') || b.closesAt.localeCompare(a.closesAt));
  const joinClasses = db.classes.filter((c) => c.teacherId === user.id && pendingRequests(db, c).length);
  return {
    // Số sinh viên đang xin vào lớp, và lớp đầu tiên có yêu cầu để mở thẳng
    joinRequestCount: joinClasses.reduce((sum, c) => sum + pendingRequests(db, c).length, 0),
    joinRequestClassId: joinClasses[0]?.id ?? null,
    questionCount: db.questions.filter((q) => q.teacherId === user.id && !q.isDeleted).length,
    setCount: db.sets.filter((s) => s.ownerId === user.id).length,
    classCount: db.classes.filter((c) => c.teacherId === user.id && !c.isArchived).length,
    makeupAssignmentId: makeupTest?.id ?? null,
    pendingContributionCount: pendingFor(db, user).length,
    openAssignments,
  };
}

function studentDashboard(db, user, mode) {
  const assignments = allAssignments(db);
  const assignmentOf = (attempt) => assignments.find((a) => a.id === attempt.assignmentId);
  const attempts = db.attempts.filter((a) => a.studentId === user.id);
  const submitted = attempts.filter((a) => a.submittedAt).sort((a, b) => a.submittedAt.localeCompare(b.submittedAt));
  const result = (a) => ({ attemptId: a.id, title: assignmentOf(a).title, score: a.score, submittedAt: a.submittedAt });

  // Sinh viên chỉ thấy bài kiểm tra của lớp mình
  const tests = assignments
    .filter((a) => a.kind === 'test' && statusOf(a) !== 'closed')
    .map((a) => ({ ...a, group: db.classes.find((c) => c.id === a.classId) }))
    .filter(({ group }) => group && isMember(group, user.id))
    .map((a) => {
      const { id, title, group, durationMinutes, opensAt, closesAt } = a;
      const attempt = attempts.find((x) => x.assignmentId === id);
      const attemptStatus = !attempt ? 'none' : attempt.submittedAt ? 'submitted' : 'doing';
      const test = {
        id,
        title,
        classId: group.id,
        className: group.name,
        durationMinutes,
        opensAt,
        closesAt,
        attemptId: attempt?.id ?? null,
        attemptStatus,
        questionCount: a.questions.length,
        reminderAt: reminderAt(db, a, user.id),
      };
      return { status: statusOf(a), test };
    });
  // Đang mở thì bài sắp đóng đứng trước, sắp mở thì bài mở sớm đứng trước
  const withStatus = (status, key) => tests.filter((x) => x.status === status).map((x) => x.test).sort((a, b) => a[key].localeCompare(b[key]));
  const openTests = withStatus('open', 'closesAt');
  const waitingTestCount = openTests.filter((test) => test.attemptStatus !== 'submitted').length;

  const common = {
    sentContributionCount: db.contributions.filter((c) => c.userId === user.id).length,
    hasClass: db.classes.some((c) => isMember(c, user.id) && !c.isArchived),
    hasPendingRequest: db.classRequests.some((r) => r.userId === user.id && r.status === 'pending'),
  };

  if (mode === 'test') {
    const recentResults = submitted
      .filter((a) => assignmentOf(a).kind === 'test')
      .slice(-3)
      .reverse()
      .map(result);
    return { ...common, waitingTestCount, openTests, upcomingTests: withStatus('upcoming', 'opensAt'), recentResults };
  }
  const doing = attempts.find((a) => !a.submittedAt && assignmentOf(a).kind === 'practice');
  return {
    ...common,
    waitingTestCount,
    ...currentCourse(db, user),
    subjects: homeSubjects(db, user),
    weakTopic: weakestTopic(db, user),
    doing: doing ? { attemptId: doing.id, title: assignmentOf(doing).title } : null,
    lastResult: submitted.length ? result(submitted.at(-1)) : null,
    wrongCount: wrongQuestions(db, user).length,
    doneCount: new Set(submitted.map((a) => a.assignmentId)).size,
  };
}

const adminDashboard = (db) => {
  const { callCount, errorCount } = aiUsage(db, 1);
  return {
    userCount: db.users.length,
    lockedCount: db.users.filter((u) => u.isLocked).length,
    inactiveSubjectCount: db.subjects.filter((s) => !s.isActive).length,
    aiCallCount: callCount,
    aiErrorCount: errorCount,
  };
};

export function dashboard(db, user, mode) {
  if (user.role === 'teacher') return teacherDashboard(db, user);
  if (user.role === 'admin') return adminDashboard(db);
  return studentDashboard(db, user, mode);
}
