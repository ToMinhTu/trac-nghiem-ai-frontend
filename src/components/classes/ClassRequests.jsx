import { useEffect, useRef, useState } from 'react';
import { useOutletContext } from 'react-router';
import { api } from '../../api.js';
import { formatDateTime, nameKey } from '../../lib/format.js';
import { useApi } from '../../lib/useApi.js';
import { useSubmit } from '../../lib/useSubmit.js';
import { DataTable } from '../DataTable.jsx';
import { EmptyState, ErrorState, FieldError, Loading } from '../Feedback.jsx';

export function ClassRequests({ classId, onChanged }) {
  const { showToast } = useOutletContext();
  const { data, error, reload } = useApi(`/classes/${classId}/requests`);
  const [rejecting, setRejecting] = useState(null);
  const [sendError, setSendError] = useState('');
  const [isSending, setIsSending] = useState(false);
  const busy = useRef(false);

  async function review(action, requests, reason) {
    const body = { ids: requests.map((r) => r.id), action, reason };
    const { accepted, rejected, notFound } = await api(`/classes/${classId}/requests/review`, { method: 'POST', body });
    const [first] = requests;
    if (notFound.length) showToast(accepted ? `Đã nhận ${accepted} sinh viên, ${notFound.length} yêu cầu không còn` : 'Yêu cầu này không còn, danh sách đã được tải lại');
    else if (rejected) showToast('Đã từ chối yêu cầu');
    else showToast(accepted === 1 ? `Đã nhận ${first.fullName} vào lớp` : `Đã nhận ${accepted} sinh viên vào lớp`);
    reload();
    onChanged();
  }

  async function accept(requests) {
    if (busy.current) return;
    busy.current = true;
    setIsSending(true);
    setSendError('');
    await review('accept', requests).catch((err) => setSendError(err.message));
    busy.current = false;
    setIsSending(false);
  }

  if (!data) return error ? <ErrorState message={error} onRetry={reload} /> : <Loading />;
  if (data.length === 0) return <EmptyState text="Không có yêu cầu nào đang chờ. Gửi mã lớp cho sinh viên để các bạn xin vào." />;

  const columns = [
    { key: 'code', title: 'MSSV', render: (r) => r.studentCode, sort: (r) => r.studentCode },
    { key: 'name', title: 'Họ tên', render: (r) => <strong>{r.fullName}</strong>, sort: (r) => nameKey(r.fullName) },
    { key: 'email', title: 'Email', render: (r) => r.email },
    { key: 'time', title: 'Gửi lúc', render: (r) => formatDateTime(r.createdAt) },
    {
      key: 'actions',
      title: '',
      render: (r) => (
        <div className="actions">
          <button type="button" disabled={isSending} aria-label={`Nhận ${r.fullName}`} onClick={() => accept([r])}>Nhận</button>
          <button type="button" className="danger" disabled={isSending} aria-label={`Từ chối ${r.fullName}`} onClick={() => setRejecting(r)}>Từ chối</button>
        </div>
      ),
    },
  ];

  return (
    <>
      <div className="section-head">
        <p>{data.length} sinh viên đang chờ. Bạn so mã số với danh sách lớp trước khi nhận.</p>
        {data.length > 1 && <button type="button" className="secondary" disabled={isSending} onClick={() => accept(data)}>Nhận cả {data.length} sinh viên</button>}
      </div>
      <FieldError text={sendError} />
      <DataTable stack columns={columns} rows={data} rowKey={(r) => r.id} />
      {rejecting && <RejectDialog request={rejecting} onReject={(reason) => review('reject', [rejecting], reason)} onClose={() => setRejecting(null)} />}
    </>
  );
}

function RejectDialog({ request, onReject, onClose }) {
  const ref = useRef(null);
  const { submit, loading, error, fields } = useSubmit(async ({ reason }) => {
    await onReject(reason.trim());
    ref.current?.close();
  });

  useEffect(() => ref.current.showModal(), []);

  return (
    <dialog ref={ref} aria-label="Từ chối yêu cầu" onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <h2>Từ chối yêu cầu?</h2>
        <p>{request.fullName}, mã số {request.studentCode}, sẽ nhận được thông báo và gửi lại được yêu cầu.</p>
        <label>
          Lý do, không bắt buộc
          <input name="reason" maxLength={200} autoComplete="off" autoFocus aria-invalid={Boolean(fields.reason)} />
          <FieldError text={fields.reason} />
        </label>
        <FieldError text={error} />
        <div className="actions">
          <button disabled={loading}>{loading ? 'Đang gửi...' : 'Từ chối'}</button>
          <button type="button" className="secondary" onClick={() => ref.current.close()}>Quay lại</button>
        </div>
      </form>
    </dialog>
  );
}
