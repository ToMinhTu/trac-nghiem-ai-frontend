import { Link } from 'react-router';
import { formatDateTime } from '../lib/format.js';

// Lý do AI bị khóa. lock: { attemptId, title } là bài kiểm tra chưa nộp, trống thì không hiện gì.
export const AiLock = ({ lock }) => lock && (
  <div className="notice">
    <strong>AI tạm khóa vì bạn đang làm bài kiểm tra {lock.title}.</strong> Nộp bài xong, bạn dùng lại được ngay.{' '}
    <Link to={`/attempts/${lock.attemptId}`}>Về bài đang làm</Link>
  </div>
);

// Lý do không còn lượt AI. quota: dữ liệu của GET /ai/quota, còn lượt thì không hiện gì.
export const AiOut = ({ quota }) => quota?.remaining === 0 && (
  <p className="notice">
    {quota.limit === 0 ? 'Quản trị viên đang tắt AI cho vai trò của bạn.' : `Bạn đã dùng hết lượt AI hôm nay. Bạn dùng lại được từ ${formatDateTime(quota.resetsAt)}.`}
  </p>
);
