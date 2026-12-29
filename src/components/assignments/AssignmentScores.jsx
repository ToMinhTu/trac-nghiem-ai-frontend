import { useState } from 'react';
import { Link, useOutletContext } from 'react-router';
import { api } from '../../api.js';
import { formatNumber, nameKey } from '../../lib/format.js';
import { averageOf } from '../../lib/scores.js';
import { useApi } from '../../lib/useApi.js';
import { DataTable } from '../DataTable.jsx';
import { EmptyState, ErrorState, FieldError, Loading } from '../Feedback.jsx';
import { ExcelButton } from '../ExcelButton.jsx';
import { ScoreTag } from '../ScoreTag.jsx';
import { SelectField } from '../SelectField.jsx';
import { StatCards } from '../StatCards.jsx';

const SORTS = [['name', 'Theo tên'], ['code', 'Theo mã số sinh viên'], ['score', 'Điểm cao trước']];
const byName = (a, b) => nameKey(a.fullName).localeCompare(nameKey(b.fullName), 'vi');
const COMPARE = {
  name: byName,
  code: (a, b) => a.studentCode.localeCompare(b.studentCode) || byName(a, b),
  // Chưa có điểm thì xếp dưới điểm 0
  score: (a, b) => (b.score ?? -1) - (a.score ?? -1) || byName(a, b),
};
const numberOrDash = (value) => (value === null ? '-' : formatNumber(value));

export function AssignmentScores({ assignment }) {
  const { id, title, className, classId, kind, status, closesAt } = assignment;
  if (status === 'upcoming') {
    return <EmptyState text="Bài chưa mở nên chưa có điểm."><Link className="button secondary" to={`/assignments/${id}/edit`}>Sửa giờ hoặc đề</Link></EmptyState>;
  }
  return <Scores key={id} id={id} title={title} className={className} classId={classId} isPractice={kind === 'practice'} canRemind={status === 'open' && Boolean(closesAt)} />;
}

function Scores({ id, title, className, classId, isPractice, canRemind }) {
  const { data, error, reload } = useApi(`/assignments/${id}/results`);
  const [sort, setSort] = useState('name');

  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return <Loading />;
  if (!data.length) return <EmptyState text={classId ? 'Lớp chưa có sinh viên.' : 'Chưa có ai bắt đầu bài này.'} />;

  const scores = data.map((r) => r.score).filter((s) => s !== null);
  const [highest, lowest] = scores.length ? [Math.max(...scores), Math.min(...scores)] : [null, null];
  const columns = [
    { key: 'code', title: 'MSSV', render: (r) => r.studentCode },
    { key: 'name', title: 'Họ tên', render: (r) => <strong>{r.fullName}</strong> },
    { key: 'score', title: 'Điểm', render: (r) => r.score !== null && <strong>{formatNumber(r.score)}</strong> },
    { key: 'correct', title: 'Số câu đúng', render: (r) => r.correct !== null && `${r.correct}/${r.total}` },
    { key: 'minutes', title: 'Thời gian làm', render: (r) => r.minutes !== null && `${r.minutes} phút` },
    ...(isPractice ? [{ key: 'count', title: 'Số lượt', render: (r) => r.attemptCount || '' }] : []),
    { key: 'status', title: 'Trạng thái', render: (r) => <ScoreTag status={r.status} /> },
    { key: 'open', title: '', render: (r) => r.attemptId && <Link to={`/assignments/${id}?attempt=${r.attemptId}`} aria-label={`Xem bài của ${r.fullName}`}>Xem bài</Link> },
  ];
  return (
    <>
      <StatCards
        items={[
          [`${scores.length}/${data.length}`, 'sinh viên đã nộp'],
          [numberOrDash(averageOf(scores)), 'điểm trung bình'],
          [numberOrDash(highest), 'cao nhất'],
          [numberOrDash(lowest), 'thấp nhất'],
        ]}
      />
      <div className="table-tools">
        <SelectField label="Sắp xếp" value={sort} onChange={setSort} options={SORTS} />
        <div className="actions">
          {canRemind && scores.length < data.length && <RemindButton assignmentId={id} />}
          <ExcelButton table={`assignment-${id}`} name={[className, title].filter(Boolean).join(' ')} path={`/assignments/${id}/export`} />
        </div>
      </div>
      {isPractice && <p className="muted">Bài ôn tập lấy điểm cao nhất của mỗi sinh viên.</p>}
      <DataTable columns={columns} rows={[...data].sort(COMPARE[sort])} rowKey={(r) => r.studentId} stack />
    </>
  );
}

function RemindButton({ assignmentId }) {
  const { showToast } = useOutletContext();
  // '', 'sending' hoặc 'done'
  const [state, setState] = useState('');
  const [error, setError] = useState('');

  async function remind() {
    setState('sending');
    setError('');
    try {
      const { remindedCount } = await api(`/assignments/${assignmentId}/remind`, { method: 'POST' });
      showToast(`Đã nhắc ${remindedCount} sinh viên chưa nộp`);
      setState('done');
    } catch (err) {
      setError(err.message);
      setState('');
    }
  }
  return (
    <>
      <FieldError text={error} />
      <button type="button" className="secondary" disabled={Boolean(state)} onClick={remind}>
        {{ sending: 'Đang nhắc...', done: 'Đã nhắc' }[state] ?? 'Nhắc bạn chưa làm'}
      </button>
    </>
  );
}
