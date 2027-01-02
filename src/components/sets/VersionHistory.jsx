import { Link, useOutletContext } from 'react-router';
import { api } from '../../api.js';
import { useApi } from '../../lib/useApi.js';
import { formatDateTime } from '../../lib/format.js';
import { useConfirm } from '../../lib/useConfirm.jsx';
import { EmptyState, FieldError } from '../Feedback.jsx';

export function VersionHistory({ saved, onRestored }) {
  if (!saved) return <EmptyState text="Lịch sử có sau khi bạn lưu bộ đề." />;
  return <VersionList saved={saved} onRestored={onRestored} />;
}

// Danh sách lấy từ GET /sets/:id/versions, mỗi dòng có versionNumber như spec.
function VersionList({ saved, onRestored }) {
  const { showToast } = useOutletContext();
  const [dialog, ask] = useConfirm();
  const versions = useApi(`/sets/${saved.id}/versions`);

  const restore = (number) =>
    ask({
      title: `Khôi phục phiên bản ${number}?`,
      text: 'Khôi phục sẽ tạo phiên bản mới. Phần bạn đang sửa mà chưa lưu sẽ mất.',
      button: 'Khôi phục',
      async onConfirm() {
        await api(`/sets/${saved.id}/restore`, { method: 'POST', body: { number } });
        showToast('Đã khôi phục thành phiên bản mới');
        versions.reload();
        onRestored();
      },
    });

  if (versions.error) return <FieldError text={versions.error.message} />;
  if (!versions.data) return <p className="muted">Đang tải lịch sử...</p>;

  return (
    <>
      <ul className="list">
        {versions.data.map(({ versionNumber, note, createdAt, questionCount }) => (
          <li key={versionNumber}>
            <div className="grow">
              <strong>Phiên bản {versionNumber}</strong> {versionNumber === saved.versionNumber && <span className="tag tag-open">Hiện tại</span>}
              <small>{formatDateTime(createdAt)}, {questionCount} câu. {note}</small>
            </div>
            <Link className="button secondary" to={`/sets/${saved.id}/print?version=${versionNumber}`} aria-label={`Xem phiên bản ${versionNumber}`}>Xem</Link>
            {versionNumber !== saved.versionNumber && (
              <button type="button" className="secondary" onClick={() => restore(versionNumber)} aria-label={`Khôi phục phiên bản ${versionNumber}`}>Khôi phục</button>
            )}
          </li>
        ))}
      </ul>
      <p className="muted">Khôi phục sẽ tạo phiên bản mới. Bài đã giao không thay đổi.</p>
      {dialog}
    </>
  );
}
