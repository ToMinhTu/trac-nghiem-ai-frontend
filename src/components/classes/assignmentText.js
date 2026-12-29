import { KIND } from '../../labels.js';
import { formatDateTime } from '../../lib/format.js';

// "Kiểm tra, 3 câu, 5 phút. Đóng lúc 20:00 28/12."
export function assignmentText({ kind, questionCount, durationMinutes, status, opensAt, closesAt, reminderAt }) {
  const [verb, time] = status === 'upcoming' ? ['Mở', opensAt] : ['Đóng', closesAt];
  return `${KIND[kind]}, ${questionCount} câu, ${durationMinutes} phút.${time ? ` ${verb} lúc ${formatDateTime(time)}.` : ''}${reminderAt ? ` Email nhắc gửi lúc ${formatDateTime(reminderAt)}.` : ''}`;
}
