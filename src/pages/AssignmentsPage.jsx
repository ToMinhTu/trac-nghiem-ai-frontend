import { Link, useOutletContext } from 'react-router';
import { api } from '../api.js';
import { AssignmentInfo } from '../components/assignments/AssignmentInfo.jsx';
import { EmptyState, ErrorState, Loading } from '../components/Feedback.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { StatusTag } from '../components/StatusTag.jsx';
import { useApi } from '../lib/useApi.js';
import { usePages } from '../lib/usePages.jsx';
import { useConfirm } from '../lib/useConfirm.jsx';

export function AssignmentsPage() {
  const { showToast } = useOutletContext();
  const { data, error, reload } = useApi('/assignments');
  const [rows, pages] = usePages(data, 'Trang bài đã giao');
  const [dialog, ask] = useConfirm();

  const close = ({ id, title }) =>
    ask({
      title: `Đóng bài ${title} ngay?`,
      text: 'Các lượt đang làm sẽ được nộp với đáp án đã lưu. Không ai bắt đầu được lượt mới.',
      button: 'Đóng bài',
      async onConfirm() {
        await api(`/assignments/${id}/close`, { method: 'POST' });
        showToast('Đã đóng bài');
        reload();
      },
    });

  // Bài chưa đóng thì là hủy, cả lớp được báo. Bài đã đóng mà không ai làm thì chỉ xóa.
  const remove = ({ id, title, status, memberCount, emails }) => {
    const isClosed = status === 'closed';
    ask({
      title: `${isClosed ? 'Xóa' : 'Hủy'} bài ${title}?`,
      text: `Chưa có sinh viên nào làm bài này. Bộ đề vẫn được giữ.${isClosed ? '' : ` ${memberCount} sinh viên của lớp sẽ được báo trên web${emails ? ' và qua email' : ''}.`}`,
      button: isClosed ? 'Xóa' : 'Hủy bài',
      async onConfirm() {
        await api(`/assignments/${id}`, { method: 'DELETE' });
        showToast(isClosed ? 'Đã xóa bài' : 'Đã hủy bài và báo cho lớp');
        reload();
      },
    });
  };

  return (
    <>
      <PageHeader title="Bài đã giao"><Link className="button" to="/assignments/new">Giao kiểm tra</Link></PageHeader>
      {error && <ErrorState message={error} onRetry={reload} />}
      {!data && !error && <Loading />}
      {data?.length === 0 && <EmptyState text="Bạn chưa giao bài nào." />}
      {data?.length > 0 && (
        <ul className="list list-columns">
          {rows.map((a) => (
            <li key={a.id}>
              <AssignmentInfo assignment={a} className={a.className} />
              {a.status !== 'upcoming' && <span>{a.submittedCount}/{a.memberCount} đã nộp</span>}
              <StatusTag status={a.status} />
              <div className="actions">
                <Link className="button secondary" to={`/assignments/${a.id}`} aria-label={`${a.status === 'upcoming' ? 'Xem bài' : 'Bảng điểm'} ${a.title}`}>{a.status === 'upcoming' ? 'Xem bài' : 'Bảng điểm'}</Link>
                {a.status !== 'closed' && <Link className="button secondary" to={`/assignments/${a.id}/edit`} aria-label={`Sửa ${a.title}`}>Sửa</Link>}
                {a.status === 'open' && <button type="button" className="danger" onClick={() => close(a)} aria-label={`Đóng ngay ${a.title}`}>Đóng ngay</button>}
                {!a.hasAttempts && <button type="button" className="danger" onClick={() => remove(a)} aria-label={`${a.status === 'closed' ? 'Xóa' : 'Hủy bài'} ${a.title}`}>{a.status === 'closed' ? 'Xóa' : 'Hủy bài'}</button>}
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
