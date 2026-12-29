import { formatNumber, nameKey } from '../../lib/format.js';
import { useApi } from '../../lib/useApi.js';
import { SCORE_STATUS } from '../../labels.js';
import { DataTable } from '../DataTable.jsx';
import { ExcelButton } from '../ExcelButton.jsx';
import { EmptyState, ErrorState, Loading } from '../Feedback.jsx';

export function ClassScores({ group }) {
  const { data, error, reload } = useApi(`/classes/${group.id}/results`);

  if (!data) return error ? <ErrorState message={error} onRetry={reload} /> : <Loading />;
  if (data.assignments.length === 0) return <EmptyState text="Lớp chưa có bài kiểm tra nào đã mở." />;
  if (data.rows.length === 0) return <EmptyState text="Lớp chưa có sinh viên." />;

  const resultOf = (row, test) => row.results.find((r) => r.assignmentId === test.id);
  // Chưa có điểm thì xếp dưới điểm 0
  const columns = [
    { key: 'code', title: 'MSSV', render: (r) => r.studentCode, sort: (r) => r.studentCode },
    {
      key: 'name',
      title: 'Họ tên',
      render: (r) => <><strong>{r.fullName}</strong>{!r.isMember && <small> (đã rời lớp)</small>}</>,
      sort: (r) => nameKey(r.fullName),
    },
    ...data.assignments.map((test) => ({
      key: test.id,
      title: test.title,
      render(row) {
        const { status, score } = resultOf(row, test);
        return score === null ? <span className="muted">{SCORE_STATUS[status]}</span> : formatNumber(score);
      },
      sort: (row) => resultOf(row, test).score ?? -1,
    })),
    { key: 'average', title: 'Trung bình', render: (r) => r.average !== null && <strong>{formatNumber(r.average)}</strong>, sort: (r) => r.average ?? -1 },
  ];

  return (
    <>
      <div className="section-head">
        <p>Trung bình tính trên các bài kiểm tra đã nộp. Bài ôn tập không tính.</p>
        <ExcelButton table={`class-${group.id}`} name={`Tổng kết điểm ${group.name}`} path={`/classes/${group.id}/results/export`} />
      </div>
      <DataTable columns={columns} rows={data.rows} rowKey={(r) => r.studentId} />
    </>
  );
}
