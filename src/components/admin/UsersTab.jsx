import { useOutletContext } from 'react-router';
import { api } from '../../api.js';
import { ROLE } from '../../labels.js';
import { formatDate } from '../../lib/format.js';
import { useApi } from '../../lib/useApi.js';
import { useConfirm } from '../../lib/useConfirm.jsx';
import { useFilters } from '../../lib/useFilters.js';
import { DataTable } from '../DataTable.jsx';
import { EmptyState, ErrorState, Loading } from '../Feedback.jsx';
import { Pages } from '../Pages.jsx';
import { SelectField } from '../SelectField.jsx';

const ALL = ['', 'Tất cả'];
const STATUS = [['active', 'Đang hoạt động'], ['locked', 'Bị khóa']];

export function UsersTab({ user }) {
  const { showToast } = useOutletContext();
  const { filters, query, search, filter, clear } = useFilters(['search', 'role', 'status', 'page']);
  const { data, error, reload } = useApi(`/admin/users?${query}`, { keepData: true });
  const [dialog, ask] = useConfirm();

  const askLock = ({ id, fullName, email, isLocked }) =>
    ask({
      title: isLocked ? 'Mở khóa tài khoản?' : 'Khóa tài khoản?',
      text: `${fullName}, ${email}. ${isLocked ? 'Người này sẽ đăng nhập lại được.' : 'Người này sẽ mất quyền truy cập ngay. Dữ liệu vẫn được giữ.'}`,
      button: isLocked ? 'Mở khóa' : 'Khóa',
      async onConfirm() {
        await api(`/admin/users/${id}`, { method: 'PATCH', body: { isLocked: !isLocked } });
        reload();
        showToast(isLocked ? 'Đã mở khóa tài khoản' : 'Đã khóa tài khoản');
      },
    });

  const columns = [
    { key: 'fullName', title: 'Họ tên', render: (u) => u.fullName },
    { key: 'email', title: 'Email', render: (u) => u.email },
    { key: 'role', title: 'Vai trò', render: (u) => ROLE[u.role] },
    { key: 'createdAt', title: 'Ngày tạo', render: (u) => formatDate(u.createdAt) },
    { key: 'status', title: 'Trạng thái', render: (u) => (u.isLocked ? <span className="tag tag-rejected">Bị khóa</span> : <span className="tag tag-open">Hoạt động</span>) },
    {
      key: 'action',
      title: 'Thao tác',
      render: (u) =>
        u.id === user.id
          ? <small>Tài khoản của bạn</small>
          : <button type="button" className="link" aria-label={`${u.isLocked ? 'Mở khóa' : 'Khóa'} ${u.fullName}`} onClick={() => askLock(u)}>{u.isLocked ? 'Mở khóa' : 'Khóa'}</button>,
    },
  ];

  return (
    <>
      <div className="filters filters-short">
        <label>Tên hoặc email<input type="search" value={search} onChange={(e) => filter({ search: e.target.value })} /></label>
        <SelectField label="Vai trò" value={filters.role} onChange={(role) => filter({ role })} options={[ALL, ...Object.entries(ROLE)]} />
        <SelectField label="Trạng thái" value={filters.status} onChange={(status) => filter({ status })} options={[ALL, ...STATUS]} />
      </div>
      {error && <ErrorState message={error} onRetry={reload} />}
      {!data && !error && <Loading />}
      {data?.total === 0 && (
        <EmptyState text="Không có tài khoản nào khớp."><button type="button" className="secondary" onClick={clear}>Bỏ lọc</button></EmptyState>
      )}
      {data?.total > 0 && (
        <>
          <p role="status">Có {data.total} tài khoản</p>
          <DataTable columns={columns} rows={data.items} rowKey={(u) => u.id} stack />
          <Pages label="Trang tài khoản" page={data.page} pageCount={data.pageCount} onChange={(page) => { filter({ page }); window.scrollTo(0, 0); }} />
        </>
      )}
      {dialog}
    </>
  );
}
