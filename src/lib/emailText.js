import { formatDateTime } from './format.js';

// Một dòng về thư nhắc của một bài kiểm tra. emails là null khi bài không gửi email.
export function emailText(emails) {
  if (!emails) return 'Không gửi email nhắc';
  const { pendingCount, sentCount, failedCount, sendAt } = emails;
  if (failedCount) return `Email nhắc: ${sentCount} đã gửi, ${failedCount} lỗi`;
  if (pendingCount) return `Email nhắc gửi lúc ${formatDateTime(sendAt)}`;
  return `Đã gửi email nhắc cho ${sentCount} sinh viên`;
}
