import { Link, useOutletContext } from 'react-router';
import { api } from '../api.js';
import { EmptyState, ErrorState, Loading } from '../components/Feedback.jsx';
import { LinkTabs } from '../components/LinkTabs.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { courseText } from '../lib/courseText.js';
import { useApi } from '../lib/useApi.js';
import { usePages } from '../lib/usePages.jsx';
import { useConfirm } from '../lib/useConfirm.jsx';
import { SHARED_TABS } from '../menu.js';

export function MyMaterialsPage() {
  const { showToast } = useOutletContext();
  const { data, error, reload } = useApi('/materials');
  const [rows, pages] = usePages(data, 'Các trang tài liệu');
  const [dialog, ask] = useConfirm();

  const askDelete = ({ id, title }) =>
    ask({
      title: 'Xóa tài liệu?',
      text: `Sinh viên sẽ không thấy tài liệu "${title}" nữa.`,
      button: 'Xóa',
      async onConfirm() {
        await api(`/materials/${id}`, { method: 'DELETE' });
        reload();
        showToast('Đã xóa tài liệu');
      },
    });

  return (
    <>
      <PageHeader title="Kho ôn tập" description="Tài liệu gắn đúng ngành, môn, học kì để sinh viên lọc được.">
        <Link className="button" to="/my-materials/new">Thêm tài liệu</Link>
      </PageHeader>
      <LinkTabs label="Kho ôn tập" tabs={SHARED_TABS} />
      {error && <ErrorState message={error} onRetry={reload} />}
      {!data && !error && <Loading />}
      {data?.length === 0 && <EmptyState text="Bạn chưa đăng tài liệu nào." />}
      {data?.length > 0 && (
        <ul className="list">
          {rows.map((m) => (
            <li key={m.id}>
              <div className="grow"><strong>{m.title}</strong><small>{courseText(m.courseTerm)}</small></div>
              <div className="actions">
                <Link className="button secondary" to={`/materials/${m.id}`} aria-label={`Xem ${m.title}`}>Xem</Link>
                <button type="button" className="link" aria-label={`Xóa ${m.title}`} onClick={() => askDelete(m)}>Xóa</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {pages}
      {dialog}
    </>
  );
}
