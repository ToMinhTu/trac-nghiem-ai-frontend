import { LATE_MINUTES } from '../../lib/duration.js';
import { formatTime } from '../../lib/format.js';

// Dòng nhỏ trên thanh giờ: "Đã lưu lúc 14:05:12" hoặc "Chờ mạng, 2 câu chưa gửi"
export function saveText({ state, savedAt, waitingCount }) {
  const waiting = waitingCount ? `, ${waitingCount} câu chưa gửi` : '';
  if (state === 'offline') return `Chờ mạng${waiting}`;
  if (state === 'failed') return `Chưa lưu được${waiting}`;
  if (state === 'saving') return 'Đang lưu...';
  return savedAt ? `Đã lưu lúc ${formatTime(savedAt)}` : 'Đã lưu';
}

// Khung cảnh báo khi đáp án chưa gửi được. isTimeUp: hết giờ mà vẫn chưa có mạng.
export function SaveWarning({ state, waitingCount, isTimeUp }) {
  if (state !== 'offline' && state !== 'failed') return null;
  if (isTimeUp) {
    return (
      <p className="notice" role="alert">
        <strong>Hết giờ khi đang mất mạng.</strong>{' '}
        {waitingCount
          ? `Còn ${waitingCount} câu chưa gửi được, đang giữ trên máy của bạn. Có mạng lại trong ${LATE_MINUTES} phút thì web gửi bù và tính lại điểm. Bạn giữ trang này mở nhé.`
          : 'Bài được nộp với các đáp án đã lưu. Có mạng lại thì bạn xem được điểm.'}
      </p>
    );
  }
  return (
    <p className="notice" role="alert">
      <strong>{state === 'offline' ? 'Mất mạng.' : 'Máy chủ đang lỗi.'}</strong>{' '}
      Bạn cứ làm tiếp, đáp án được giữ trên máy này và tự gửi lại khi {state === 'offline' ? 'có mạng' : 'máy chủ chạy lại'}. Đồng hồ vẫn chạy. Bạn đừng đóng trang nhé.
    </p>
  );
}
