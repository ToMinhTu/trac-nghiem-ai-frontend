import { formatDateTime } from '../../lib/format.js';

// Nội dung thư nhắc mà sinh viên sẽ nhận
export const EmailSample = ({ title, className, opensAt, closesAt, durationMinutes }) => (
  <article className="email-sample">
    <p><small>Tiêu đề</small><strong>Nhắc bài kiểm tra: {title}</strong></p>
    <p>Chào bạn, lớp {className} có bài kiểm tra sắp mở.</p>
    <p>
      Mở lúc {opensAt ? formatDateTime(opensAt) : '...'}<br />
      Đóng lúc {closesAt ? formatDateTime(closesAt) : '...'}<br />
      Thời gian làm {durationMinutes} phút, làm một lần
    </p>
    <p>Bạn đăng nhập vào web, chọn Lớp của tôi rồi mở bài khi đến giờ.</p>
  </article>
);
