import { useEffect } from 'react';
import { Link } from 'react-router';
import { formatClock } from '../lib/format.js';
import { useCountdown } from '../lib/useCountdown.js';

// Nhắc bài chưa nộp. doing: { attemptId, title, remainingSeconds }. Hết giờ thì gọi onEnd.
export function DoingBar({ doing, onEnd }) {
  const [left, sync] = useCountdown(doing.remainingSeconds);
  useEffect(() => sync(doing.remainingSeconds), [doing]);
  // Chờ máy chủ tự nộp xong rồi mới hỏi lại
  useEffect(() => {
    if (left > 0) return undefined;
    const timer = setTimeout(onEnd, 1500);
    return () => clearTimeout(timer);
  }, [left === 0]);
  return (
    <aside className="doing" aria-label="Bài đang làm dở">
      <span>Bạn đang làm dở <strong>{doing.title}</strong></span>
      <b role="timer">Còn {formatClock(left)}</b>
      <Link className="button" to={`/attempts/${doing.attemptId}`}>Làm tiếp</Link>
    </aside>
  );
}
