import { Link, useSearchParams } from 'react-router';
import { DataTable } from '../components/DataTable.jsx';
import { EmptyState, ErrorState, Loading } from '../components/Feedback.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { SelectField } from '../components/SelectField.jsx';
import { Tabs } from '../components/Tabs.jsx';
import { KIND, SUBMIT_TYPE } from '../labels.js';
import { minutesBetween } from '../lib/duration.js';
import { formatDateTime, formatNumber } from '../lib/format.js';
import { useApi } from '../lib/useApi.js';
import { usePages } from '../lib/usePages.jsx';

const TABS = [['all', 'Tất cả'], ['practice', KIND.practice], ['test', KIND.test]];

const COLUMNS = [
  { key: 'title', title: 'Bài', render: ({ assignment, attemptNo }) => <><strong>{assignment.title}</strong>{assignment.kind === 'practice' && <small> Lượt {attemptNo}</small>}</> },
  { key: 'kind', title: 'Loại', render: ({ assignment }) => KIND[assignment.kind] },
  { key: 'startedAt', title: 'Bắt đầu', render: ({ startedAt }) => formatDateTime(startedAt) },
  { key: 'minutes', title: 'Thời gian làm', render: ({ startedAt, submittedAt }) => `${minutesBetween(startedAt, submittedAt)} phút` },
  { key: 'submitType', title: 'Cách nộp', render: ({ submitType }) => SUBMIT_TYPE[submitType] },
  { key: 'score', title: 'Điểm', render: ({ score }) => <strong>{formatNumber(score)}</strong> },
  { key: 'open', title: '', render: ({ id, attemptNo, assignment }) => <Link className="button secondary" to={`/attempts/${id}`} aria-label={`Xem lại ${assignment.title}, lượt ${attemptNo}`}>Xem lại</Link> },
];

export function HistoryPage({ mode }) {
  const [params, setParams] = useSearchParams();
  // Chưa chọn tab thì chế độ Kiểm tra chỉ hiện bài kiểm tra
  const wanted = params.get('tab');
  const tab = TABS.some(([key]) => key === wanted) ? wanted : mode === 'test' ? 'test' : 'all';
  const classId = params.get('class') ?? '';
  const query = new URLSearchParams({ ...(tab !== 'all' && { kind: tab }), ...(classId && { classId }) });
  const { data, error, reload } = useApi(`/attempts?${query}`, { keepData: true });
  const [rows, pages] = usePages(data?.items, 'Trang lịch sử');
  const classes = useApi('/me/classes').data ?? [];

  function choose(key, value) {
    const next = new URLSearchParams(params);
    next.delete('page');
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }

  return (
    <>
      <PageHeader title="Lịch sử làm bài" description={data && `${data.items.length} lượt đã nộp`} />
      <Tabs label="Loại bài" tabs={TABS} value={tab} onChange={(key) => choose('tab', key)} />
      {classes.length > 0 && (
        <div className="three-columns">
          <SelectField label="Lớp" value={classId} onChange={(id) => choose('class', id)} options={[['', 'Tất cả'], ...classes.map((c) => [c.id, c.name]), ['0', 'Tự ôn, không thuộc lớp']]} />
        </div>
      )}
      {error && <ErrorState message={error} onRetry={reload} />}
      {!data && !error && <Loading />}
      {data?.items.length > 0 && <DataTable stack columns={COLUMNS} rows={rows} rowKey={(row) => row.id} />}
      {pages}
      {data?.items.length === 0 && data.total > 0 && <EmptyState text="Không có lượt nào khớp với bộ lọc." />}
      {data?.total === 0 && (
        <EmptyState text="Bạn chưa nộp bài nào.">
          {mode === 'test' ? <Link className="button" to="/tests">Bài kiểm tra</Link> : <Link className="button" to="/library">Chọn tài liệu</Link>}
        </EmptyState>
      )}
    </>
  );
}
