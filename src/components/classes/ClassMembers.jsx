import { useState } from 'react';
import { useOutletContext } from 'react-router';
import { api } from '../../api.js';
import { formatDate, nameKey } from '../../lib/format.js';
import { useApi } from '../../lib/useApi.js';
import { useConfirm } from '../../lib/useConfirm.jsx';
import { DataTable } from '../DataTable.jsx';
import { EmptyState, ErrorState, Loading } from '../Feedback.jsx';

export function ClassMembers({ classId, onChanged }) {
  const { showToast } = useOutletContext();
  const { data, error, reload } = useApi(`/classes/${classId}/members`);
  const [search, setSearch] = useState('');
  const [dialog, ask] = useConfirm();

  if (!data) return error ? <ErrorState message={error} onRetry={reload} /> : <Loading />;
  if (data.length === 0) return <EmptyState text="Lớp chưa có sinh viên. Bạn gửi mã lớp cho sinh viên rồi duyệt ở tab Yêu cầu." />;

  const wanted = search.trim().toLowerCase();
  const found = data.filter((m) => `${m.fullName} ${m.studentCode} ${m.email}`.toLowerCase().includes(wanted));

  const remove = (member) =>
    ask({
      title: 'Xóa sinh viên khỏi lớp?',
      text: `${member.fullName} sẽ không thấy bài mới. Điểm cũ vẫn được giữ.`,
      button: 'Xóa khỏi lớp',
      async onConfirm() {
        await api(`/classes/${classId}/members/${member.id}`, { method: 'DELETE' });
        showToast('Đã xóa sinh viên khỏi lớp');
        reload();
        onChanged();
      },
    });

  const columns = [
    { key: 'name', title: 'Họ tên', render: (m) => m.fullName, sort: (m) => nameKey(m.fullName) },
    { key: 'code', title: 'MSSV', render: (m) => m.studentCode, sort: (m) => m.studentCode },
    { key: 'email', title: 'Email nhận nhắc', render: (m) => m.email },
    { key: 'joined', title: 'Vào lớp', render: (m) => formatDate(m.joinedAt) },
    { key: 'submitted', title: 'Đã nộp', render: (m) => `${m.submittedCount} bài`, sort: (m) => m.submittedCount },
    {
      key: 'remove',
      title: '',
      render: (m) => <button type="button" className="danger" aria-label={`Xóa ${m.fullName} khỏi lớp`} onClick={() => remove(m)}>Xóa</button>,
    },
  ];

  return (
    <>
      <label>
        Tìm sinh viên
        <input type="search" value={search} placeholder="Tên, mã số hoặc email" onChange={(e) => setSearch(e.target.value)} />
      </label>
      {found.length ? <DataTable stack columns={columns} rows={found} rowKey={(m) => m.id} /> : <EmptyState text="Không có sinh viên nào khớp." />}
      {dialog}
    </>
  );
}
