// Email nhắc của bài kiểm tra. Không gửi email thật, chỉ đổi trạng thái theo giờ.
// type: reminder (nhắc trước giờ mở), changed (đổi giờ), canceled (hủy bài)
// status: pending (chờ gửi), sent, failed, skipped (không gửi nữa)
import { statusOf } from './assignments.js';
import { byName } from './class-info.js';

const DAY = 24 * 60 * 60 * 1000;
const isPending = (e) => e.status === 'pending' && e.type === 'reminder';
const emailsOf = (db, assignment) => db.assignmentEmails.filter((e) => e.assignmentId === assignment.id);

// Đúng 1 ngày trước giờ mở. Đã qua mốc đó, tức là giao gấp hoặc vào lớp muộn, thì gửi ngay.
const sendTime = (assignment) => new Date(Math.max(new Date(assignment.opensAt) - DAY, Date.now())).toISOString();

const add = (db, assignment, studentId, type, sendAt) =>
  db.assignmentEmails.push({ id: db.nextId++, assignmentId: assignment.id, studentId, type, status: 'pending', sendAt, sentAt: null });

export function scheduleReminders(db, assignment, studentIds) {
  if (assignment.kind !== 'test' || !assignment.sendReminder || statusOf(assignment) === 'closed') return;
  studentIds.forEach((id) => add(db, assignment, id, 'reminder', sendTime(assignment)));
}

// Sinh viên vừa được nhận vào lớp: nhắc các bài chưa đóng
export const remindNewMember = (db, group, studentId) =>
  db.assignments.filter((a) => a.classId === group.id).forEach((a) => scheduleReminders(db, a, [studentId]));

// Sinh viên rời lớp thì bỏ các thư chưa gửi
export const dropMember = (db, group, studentId) =>
  db.assignmentEmails
    .filter((e) => isPending(e) && e.studentId === studentId && db.assignments.find((a) => a.id === e.assignmentId)?.classId === group.id)
    .forEach((e) => (e.status = 'skipped'));

// Sau khi sửa bài. isTimeChanged: đã đổi giờ mở, giờ đóng hoặc thời gian làm
export function rescheduleReminders(db, assignment, studentIds, { isTimeChanged }) {
  // Bỏ hết lịch cũ rồi lập lại, nên không còn thư nhắc theo giờ cũ
  db.assignmentEmails = db.assignmentEmails.filter((e) => !(isPending(e) && e.assignmentId === assignment.id));
  if (!assignment.sendReminder) return;
  const isReminded = (id) => emailsOf(db, assignment).some((e) => e.type === 'reminder' && e.studentId === id);
  const opensLater = new Date(assignment.opensAt) - DAY > Date.now();
  // Đã nhắc rồi thì chỉ nhắc lại khi giờ mở mới còn hơn 1 ngày
  scheduleReminders(db, assignment, studentIds.filter((id) => !isReminded(id) || (isTimeChanged && opensLater)));
  const now = new Date().toISOString();
  if (isTimeChanged) studentIds.forEach((id) => add(db, assignment, id, 'changed', now));
}

export function cancelReminders(db, assignment, studentIds) {
  emailsOf(db, assignment)
    .filter(isPending)
    .forEach((e) => (e.status = 'skipped'));
  if (assignment.sendReminder) studentIds.forEach((id) => add(db, assignment, id, 'canceled', new Date().toISOString()));
}

// Chạy trước mỗi yêu cầu, thay cho tác vụ nền: gửi các thư đã đến giờ
export function runEmails(db) {
  db.assignmentEmails
    .filter((e) => e.status === 'pending' && new Date(e.sendAt) <= new Date())
    .forEach((e) => {
      const assignment = db.assignments.find((a) => a.id === e.assignmentId);
      const isLate = e.type === 'reminder' && statusOf(assignment) === 'closed';
      Object.assign(e, isLate ? { status: 'skipped' } : { status: 'sent', sentAt: new Date().toISOString() });
    });
}

// Số thư nhắc theo trạng thái, cho danh sách bài. null là bài không gửi email.
export function emailSummary(db, assignment) {
  if (assignment.kind !== 'test' || !assignment.sendReminder) return null;
  const reminders = emailsOf(db, assignment).filter((e) => e.type === 'reminder');
  const count = (status) => reminders.filter((e) => e.status === status).length;
  return {
    pendingCount: count('pending'),
    sentCount: count('sent'),
    failedCount: count('failed'),
    sendAt: reminders.find((e) => e.status === 'pending')?.sendAt ?? null,
  };
}

// Giờ sẽ gửi thư nhắc cho một sinh viên, null khi đã gửi hoặc không gửi
export const reminderAt = (db, assignment, studentId) =>
  emailsOf(db, assignment).find((e) => isPending(e) && e.studentId === studentId)?.sendAt ?? null;

// Thư nhắc của từng sinh viên trong lớp, và các lần báo đổi giờ
export function emailRows(db, assignment, studentIds) {
  const emails = emailsOf(db, assignment);
  const changes = new Map();
  emails.filter((e) => e.type === 'changed').forEach((e) => changes.set(e.sendAt, (changes.get(e.sendAt) ?? 0) + 1));
  return {
    isEnabled: assignment.kind === 'test' && assignment.sendReminder,
    rows: studentIds.map((studentId) => {
      const { fullName, studentCode, email } = db.users.find((u) => u.id === studentId);
      const { status = 'skipped', sendAt = null, sentAt = null } =
        emails.findLast((e) => e.type === 'reminder' && e.studentId === studentId) ?? {};
      return { studentId, studentCode, fullName, email, status, sendAt, sentAt };
    }).sort(byName),
    changes: [...changes].map(([sentAt, count]) => ({ sentAt, count })).reverse(),
  };
}

export const resendEmails = (db, assignment, studentId) =>
  emailsOf(db, assignment)
    .filter((e) => e.type === 'reminder' && e.status === 'failed' && (!studentId || e.studentId === studentId))
    .forEach((e) => Object.assign(e, { status: 'sent', sentAt: new Date().toISOString() }));
