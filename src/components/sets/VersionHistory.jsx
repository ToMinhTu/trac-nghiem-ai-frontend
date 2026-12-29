import { Link, useOutletContext } from 'react-router';
import { api } from '../../api.js';
import { formatDateTime } from '../../lib/format.js';
import { useConfirm } from '../../lib/useConfirm.jsx';
import { EmptyState } from '../Feedback.jsx';

export function VersionHistory({ saved, onRestored }) {
  const { showToast } = useOutletContext();
  const [dialog, ask] = useConfirm();
  if (!saved) return <EmptyState text="Lịch sử có sau khi bạn lưu bộ đề." />;

  const restore = (number) =>
    ask({
      title: `Khôi phục phiên bản ${number}?`,
      text: 'Khôi phục sẽ tạo phiên bản mới. Phần bạn đang sửa mà chưa lưu sẽ mất.',
      button: 'Khôi phục',
      async onConfirm() {
        await api(`/sets/${saved.id}/restore`, { method: 'POST', body: { number } });
        showToast('Đã khôi phục thành phiên bản mới');
        onRestored();
      },
    });

  return (
    <>
      <ul className="list">
        {[...saved.versions].reverse().map(({ number, note, createdAt, questionCount }) => (
          <li key={number}>
            <div className="grow">
              <strong>Phiên bản {number}</strong> {number === saved.versionNumber && <span className="tag tag-open">Hiện tại</span>}
              <small>{formatDateTime(createdAt)}, {questionCount} câu. {note}</small>
            </div>
            <Link className="button secondary" to={`/sets/${saved.id}/print?version=${number}`} aria-label={`Xem phiên bản ${number}`}>Xem</Link>
            {number !== saved.versionNumber && (
              <button type="button" className="secondary" onClick={() => restore(number)} aria-label={`Khôi phục phiên bản ${number}`}>Khôi phục</button>
            )}
          </li>
        ))}
      </ul>
      <p className="muted">Khôi phục sẽ tạo phiên bản mới. Bài đã giao không thay đổi.</p>
      {dialog}
    </>
  );
}
