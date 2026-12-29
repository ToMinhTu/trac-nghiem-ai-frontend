import { Link } from 'react-router';
import { formatNumber } from '../../lib/format.js';
import { DataTable } from '../DataTable.jsx';
import { EmptyState } from '../Feedback.jsx';
import { ScoreTag } from '../ScoreTag.jsx';

export function MyScores({ scores }) {
  if (scores.length === 0) return <EmptyState text="Lớp chưa có bài kiểm tra nào đã mở." />;
  const columns = [
    { key: 'title', title: 'Bài kiểm tra', render: (r) => <strong>{r.title}</strong> },
    { key: 'score', title: 'Điểm', render: (r) => r.score !== null && <strong>{formatNumber(r.score)}</strong> },
    { key: 'correct', title: 'Số câu đúng', render: (r) => r.correct !== null && `${r.correct}/${r.total}` },
    { key: 'minutes', title: 'Thời gian làm', render: (r) => r.minutes !== null && `${r.minutes} phút` },
    { key: 'status', title: 'Trạng thái', render: (r) => <ScoreTag status={r.status} /> },
    { key: 'open', title: '', render: (r) => r.attemptId && <Link to={`/attempts/${r.attemptId}`} aria-label={`Xem kết quả ${r.title}`}>Xem kết quả</Link> },
  ];
  return (
    <>
      <DataTable stack columns={columns} rows={scores} rowKey={(r) => r.assignmentId} />
      <p className="muted">Bạn chỉ thấy điểm của mình.</p>
    </>
  );
}
