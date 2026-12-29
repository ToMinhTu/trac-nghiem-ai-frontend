import { Link } from 'react-router';
import { formatNumber } from '../../lib/format.js';
import { StatusTag } from '../StatusTag.jsx';
import { assignmentText } from './assignmentText.js';

// Đang mở đứng trước, rồi sắp mở, rồi đã đóng
const ORDER = ['open', 'upcoming', 'closed'];
export const bySchedule = (a, b) =>
  ORDER.indexOf(a.status) - ORDER.indexOf(b.status) ||
  (a.status === 'closed' ? b.closesAt.localeCompare(a.closesAt) : a.opensAt.localeCompare(b.opensAt));

export function MyAssignmentRow({ assignment }) {
  const { id, title, kind, status, attemptStatus, attemptId, bestScore } = assignment;
  // Đề ôn tập làm được nhiều lần, bài kiểm tra chỉ một lần
  const canStart = status === 'open' && (attemptStatus === 'none' || (attemptStatus === 'submitted' && kind === 'practice'));
  return (
    <li>
      <div className="grow"><strong>{title}</strong><small>{assignmentText(assignment)}</small></div>
      {bestScore !== null && <span>{formatNumber(bestScore)} điểm</span>}
      {status === 'closed' && attemptStatus === 'none' && <span className="tag tag-rejected">Vắng</span>}
      <StatusTag status={status} />
      {attemptStatus === 'submitted' && <Link className="button secondary" to={`/attempts/${attemptId}`}>Xem kết quả</Link>}
      {attemptStatus === 'doing' && <Link className="button" to={`/attempts/${attemptId}`}>Làm tiếp</Link>}
      {canStart && <Link className="button" to={`/tests/${id}`}>{attemptStatus === 'none' ? 'Vào bài' : 'Làm lại'}</Link>}
    </li>
  );
}
