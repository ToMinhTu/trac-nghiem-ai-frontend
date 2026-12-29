import { useState } from 'react';
import { useOutletContext } from 'react-router';
import { api } from '../../api.js';
import { formatNumber } from '../../lib/format.js';
import { useApi } from '../../lib/useApi.js';
import { Chips } from '../Chips.jsx';
import { DataTable } from '../DataTable.jsx';
import { EmptyState, ErrorState, FieldError, Loading } from '../Feedback.jsx';

const isLow = (r) => r.average !== null && r.average < 5;

export function ClassProgress({ group }) {
  const { showToast } = useOutletContext();
  const { data, error, reload } = useApi(`/classes/${group.id}/progress`);
  const [filter, setFilter] = useState('all');
  const [sendingId, setSendingId] = useState(null);
  const [sendError, setSendError] = useState('');

  if (!data) return error ? <ErrorState message={error} onRetry={reload} /> : <Loading />;
  const { testCount, materialCount, rows } = data;
  if (rows.length === 0) return <EmptyState text="Lớp chưa có sinh viên." />;

  const hasUnread = (r) => r.readCount < materialCount;
  const filters = {
    all: ['Tất cả', () => true],
    missing: ['Chưa làm bài', (r) => r.missing.length > 0],
    low: ['Điểm dưới 5', isLow],
    unread: ['Chưa đọc đủ tài liệu', hasUnread],
  };
  const shown = rows.filter(filters[filter][1]);

  async function remind({ studentId, fullName }) {
    setSendingId(studentId);
    setSendError('');
    try {
      await api(`/classes/${group.id}/remind`, { method: 'POST', body: { studentId } });
      showToast(`Đã nhắc ${fullName}`);
    } catch (err) {
      setSendError(err.message);
    }
    setSendingId(null);
    reload();
  }

  const noteOf = (r) =>
    [r.missing.length > 0 && `Chưa làm: ${r.missing.map((a) => a.title).join('; ')}`, isLow(r) && 'Điểm thấp', hasUnread(r) && 'Chưa đọc đủ tài liệu'].filter(Boolean).join('. ');
  const columns = [
    { key: 'code', title: 'MSSV', render: (r) => r.studentCode },
    { key: 'name', title: 'Họ tên', render: (r) => <strong>{r.fullName}</strong> },
    { key: 'done', title: 'Bài đã làm', render: (r) => `${r.doneCount}/${testCount}` },
    { key: 'average', title: 'Điểm trung bình', render: (r) => r.average !== null && <span className={isLow(r) ? 'error' : undefined}>{formatNumber(r.average)}</span> },
    { key: 'read', title: 'Tài liệu đã đọc', render: (r) => materialCount > 0 && `${r.readCount}/${materialCount}` },
    { key: 'note', title: 'Cần chú ý', render: (r) => noteOf(r) || <span className="muted">Không có</span> },
    {
      key: 'remind',
      title: '',
      render: (r) =>
        !group.isArchived && (r.missing.length > 0 || hasUnread(r)) && (
          <button type="button" className="secondary" disabled={Boolean(r.remindedAt) || sendingId !== null} aria-label={`${r.remindedAt ? 'Đã nhắc' : 'Nhắc'} ${r.fullName}`} onClick={() => remind(r)}>
            {r.remindedAt ? 'Đã nhắc' : 'Nhắc'}
          </button>
        ),
    },
  ];

  return (
    <>
      <Chips label="Lọc sinh viên" options={Object.entries(filters).map(([key, [name, test]]) => [key, `${name} (${rows.filter(test).length})`])} value={filter} onChange={setFilter} />
      <FieldError text={sendError} />
      {shown.length ? <DataTable stack columns={columns} rows={shown} rowKey={(r) => r.studentId} /> : <EmptyState text="Không có sinh viên nào trong nhóm này." />}
    </>
  );
}
