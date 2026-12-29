// Phần dùng chung cho trang lớp của giáo viên và của sinh viên
import { nameKey } from '../src/lib/format.js';
import { allAssignments, statusOf } from './assignments.js';
import { isAlwaysOpen } from './snapshot.js';

// Xếp theo tên gọi, dùng cho mọi bảng sinh viên
export const byName = (a, b) => nameKey(a.fullName).localeCompare(nameKey(b.fullName), 'vi');

export const isMember = (group, userId) => group.members.some((m) => m.userId === userId);

export const classSummary = (db, group) => ({
  id: group.id,
  name: group.name,
  subjectId: group.subjectId,
  subjectName: db.subjects.find((s) => s.id === group.subjectId).name,
  termName: group.termName,
  teacherName: db.users.find((u) => u.id === group.teacherId).fullName,
  isArchived: group.isArchived,
});

export const classAssignments = (db, group) =>
  allAssignments(db).filter((a) => a.classId === group.id && !(isAlwaysOpen(a) && a.closesAt));

export const assignmentSummary = (a) => ({
  id: a.id,
  title: a.title,
  kind: a.kind,
  status: statusOf(a),
  questionCount: a.questions.length,
  durationMinutes: a.durationMinutes,
  opensAt: a.opensAt,
  closesAt: a.closesAt,
});

export const attemptsOf = (db, item, userId) => db.attempts.filter((a) => a.assignmentId === item.id && a.studentId === userId);
export const submittedOf = (db, item, userId) => attemptsOf(db, item, userId).filter((a) => a.submittedAt);
export const bestOf = (attempts) => attempts.reduce((a, b) => (b.score > a.score ? b : a));

export const pendingRequests = (db, group) => db.classRequests.filter((r) => r.classId === group.id && r.status === 'pending');

export const classPosts = (db, group) =>
  db.classPosts
    .filter((p) => p.classId === group.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id)
    .map(({ id, content, createdAt }) => ({ id, content, createdAt }));

// Tài liệu đã xóa khỏi kho ôn tập thì không hiện trong lớp nữa
export const classMaterials = (db, group) =>
  db.classMaterials
    .filter((x) => x.classId === group.id)
    .map((x) => db.materials.find((m) => m.id === x.materialId))
    .filter((m) => !m.deletedAt);
