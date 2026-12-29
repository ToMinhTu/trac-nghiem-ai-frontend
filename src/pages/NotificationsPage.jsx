import { useEffect, useRef, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router';
import { api } from '../api.js';
import { EmptyState, ErrorState, FieldError, Loading } from '../components/Feedback.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { Pages } from '../components/Pages.jsx';
import { formatDateTime } from '../lib/format.js';
import { useApi } from '../lib/useApi.js';

const PAGE_SIZE = 20;

export function NotificationsPage() {
  const navigate = useNavigate();
  const { setUnreadCount } = useOutletContext();
  const { data, error, reload } = useApi('/notifications');
  const [readError, setReadError] = useState('');
  const [page, setPage] = useState(1);
  const busy = useRef(false);

  // Số ở biểu tượng chuông luôn khớp với danh sách
  useEffect(() => { if (data) setUnreadCount(data.unreadCount); }, [data]);

  function open(item) {
    // Đánh dấu bị lỗi thì vẫn mở trang.
    if (!item.isRead) {
      api('/notifications/read', { method: 'POST', body: { ids: [item.id] } }).then((next) => setUnreadCount(next.unreadCount), () => {});
    }
    navigate(item.link);
  }

  async function readAll() {
    if (busy.current) return;
    busy.current = true;
    setReadError('');
    try {
      await api('/notifications/read', { method: 'POST', body: {} });
      reload();
    } catch (err) {
      setReadError(err.message);
    }
    busy.current = false;
  }

  return (
    <>
      <PageHeader title="Thông báo">
        {data?.unreadCount > 0 && <button type="button" className="secondary" onClick={readAll}>Đánh dấu tất cả đã đọc</button>}
      </PageHeader>
      <FieldError text={readError} />
      {!data && (error ? <ErrorState message={error} onRetry={reload} /> : <Loading />)}
      {data?.items.length === 0 && <EmptyState text="Bạn chưa có thông báo nào." />}
      {data?.items.length > 0 && (
        <ul className="list">
          {data.items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((item) => (
            <li key={item.id} className={item.isRead ? undefined : 'unread'}>
              <div className="grow">
                <strong>{item.title}</strong>
                <small>{formatDateTime(item.createdAt)}{!item.isRead && ', chưa đọc'}</small>
              </div>
              <button type="button" className="secondary" aria-label={`Mở thông báo ${item.title}`} onClick={() => open(item)}>Mở</button>
            </li>
          ))}
        </ul>
      )}
      {data && <Pages label="Các trang thông báo" page={page} pageCount={Math.ceil(data.items.length / PAGE_SIZE)} onChange={setPage} />}
    </>
  );
}
