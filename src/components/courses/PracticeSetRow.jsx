import { Link } from 'react-router';
import { formatNumber } from '../../lib/format.js';
import { StarRating } from '../StarRating.jsx';

// Một đề ôn tập công khai. set.id là mã bài giao, dùng để vào làm bài.
export function PracticeSetRow({ set, showType }) {
  const { id, title, questionCount, durationMinutes, rating, bestScore, doingAttemptId, submittedCount } = set;
  const action = doingAttemptId ? 'Làm tiếp' : submittedCount ? 'Làm lại' : 'Làm đề';
  return (
    <li>
      <div className="grow">
        <strong>{title}</strong>
        <small>{showType && 'Đề ôn, '}{questionCount} câu, {durationMinutes} phút</small>
        <StarRating rating={rating} />
      </div>
      {bestScore !== null && <span>{formatNumber(bestScore)} điểm</span>}
      <Link className="button secondary" to={`/tests/${id}`} aria-label={`${action} ${title}`}>{action}</Link>
    </li>
  );
}
