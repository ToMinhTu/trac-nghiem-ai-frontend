import { useState } from 'react';
import { useOutletContext } from 'react-router';
import { api } from '../../api.js';
import { EMAIL_STATUS } from '../../labels.js';
import { formatDateTime } from '../../lib/format.js';
import { useApi } from '../../lib/useApi.js';
import { DataTable } from '../DataTable.jsx';
import { EmptyState, ErrorState, FieldError, Loading } from '../Feedback.jsx';
import { EmailSample } from './EmailSample.jsx';

const TAG = { sent: 'tag-open', failed: 'tag-rejected', skipped: 'tag-closed', pending: '' };

export function AssignmentEmails({ assignment }) {
  const { showToast } = useOutletContext();
  const path = `/assignments/${assignment.id}/emails`;
  const { data, error, reload } = useApi(path);
  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState('');

  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return <Loading />;
  if (!data.isEnabled) return <EmptyState text="Bài này không bật email nhắc." />;

  const { rows, changes } = data;
  const failedCount = rows.filter((r) => r.status === 'failed').length;
  const canResend = assignment.status !== 'closed';

  // Không có studentId thì gửi lại mọi thư lỗi
  async function resend(studentId) {
    setIsSending(true);
    setSendError('');
    try {
      await api(`${path}/resend`, { method: 'POST', body: { studentId } });
      showToast('Đã gửi lại email');
      reload();
    } catch (err) {
      setSendError(err.message);
    }
    setIsSending(false);
  }

  const columns = [
    { key: 'code', title: 'MSSV', render: (r) => r.studentCode },
    { key: 'name', title: 'Họ tên', render: (r) => <strong>{r.fullName}</strong> },
    { key: 'email', title: 'Email', render: (r) => r.email },
    { key: 'status', title: 'Trạng thái', render: (r) => <span className={`tag ${TAG[r.status]}`}>{EMAIL_STATUS[r.status]}</span> },
    { key: 'time', title: 'Thời gian', render: (r) => (r.sentAt || r.status === 'pending') && formatDateTime(r.sentAt ?? r.sendAt) },
    {
      key: 'resend',
      title: '',
      render: (r) => canResend && r.status === 'failed' && <button type="button" className="link" disabled={isSending} aria-label={`Gửi lại cho ${r.fullName}`} onClick={() => resend(r.studentId)}>Gửi lại</button>,
    },
  ];
  return (
    <>
      <p>Web gửi email nhắc trước giờ mở 1 ngày. Sinh viên vào lớp muộn được gửi ngay.</p>
      {failedCount > 0 && (
        <div className="problem section-head">
          <span><strong>{failedCount} email chưa gửi được.</strong> Có thể địa chỉ sai hoặc hộp thư đầy.</span>
          {canResend && <button type="button" className="secondary" disabled={isSending} onClick={() => resend()}>{isSending ? 'Đang gửi...' : 'Gửi lại tất cả'}</button>}
        </div>
      )}
      <FieldError text={sendError} />
      {rows.length ? <DataTable stack columns={columns} rows={rows} rowKey={(r) => r.studentId} /> : <EmptyState text="Lớp chưa có sinh viên." />}
      {changes.length > 0 && (
        <>
          <h2>Đã báo thêm cho lớp</h2>
          <ul className="list">
            {changes.map(({ sentAt, count }) => <li key={sentAt}><div className="grow">Báo đổi giờ hoặc thời gian làm cho {count} sinh viên<small>{formatDateTime(sentAt)}</small></div></li>)}
          </ul>
        </>
      )}
      <h2>Email mẫu</h2>
      <EmailSample {...assignment} />
    </>
  );
}
