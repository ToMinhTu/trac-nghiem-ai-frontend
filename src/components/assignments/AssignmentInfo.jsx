import { CLASS_KIND } from '../../labels.js';
import { emailText } from '../../lib/emailText.js';
import { formatDateTime } from '../../lib/format.js';

// Các dòng thông tin của một bài đã giao, dùng ở trang Bài giao và trang lớp của giáo viên
export function AssignmentInfo({ assignment, className }) {
  const { title, kind, durationMinutes, opensAt, closesAt, emails } = assignment;
  return (
    <div className="grow">
      <strong>{title}</strong>
      {closesAt ? (
        <>
          <small>{CLASS_KIND[kind]}{className && `, ${className}`}, {durationMinutes} phút</small>
          <small>{formatDateTime(opensAt)} đến {formatDateTime(closesAt)}</small>
        </>
      ) : (
        <small>Đề ôn tập công khai, mở thường xuyên</small>
      )}
      {kind === 'test' && <small>{emailText(emails)}</small>}
    </div>
  );
}
