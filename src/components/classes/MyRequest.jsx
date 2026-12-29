import { useOutletContext } from 'react-router';
import { api } from '../../api.js';
import { formatDateTime } from '../../lib/format.js';
import { useConfirm } from '../../lib/useConfirm.jsx';

// Một yêu cầu vào lớp của sinh viên: đang chờ hoặc bị từ chối. Được nhận thì lớp nằm ở danh sách lớp.
export function MyRequest({ request, onResend, onRemoved }) {
  const { showToast } = useOutletContext();
  const [dialog, ask] = useConfirm();
  const { id, className, teacherName, status, reason, createdAt } = request;
  const isRejected = status === 'rejected';

  const remove = () =>
    ask({
      title: isRejected ? 'Xóa yêu cầu này?' : 'Hủy yêu cầu vào lớp?',
      text: isRejected ? 'Bạn vẫn xin vào lớp lại được bằng mã lớp.' : `Giáo viên sẽ không thấy yêu cầu vào lớp ${className} nữa.`,
      button: isRejected ? 'Xóa' : 'Hủy yêu cầu',
      async onConfirm() {
        await api(`/class-requests/${id}`, { method: 'DELETE' });
        showToast(isRejected ? 'Đã xóa yêu cầu' : 'Đã hủy yêu cầu');
        onRemoved();
      },
    });

  return (
    <div className={isRejected ? 'request request-rejected' : 'request'}>
      <div>
        <strong>{className}</strong>, giáo viên {teacherName}
        <p>{isRejected ? `Giáo viên chưa nhận yêu cầu của bạn${reason ? `: ${reason}` : '.'}` : `Đang chờ giáo viên duyệt, gửi lúc ${formatDateTime(createdAt)}.`}</p>
      </div>
      <div className="actions">
        {isRejected && <button type="button" className="secondary" onClick={() => onResend(request.code)}>Gửi lại</button>}
        <button type="button" className="secondary" onClick={remove}>{isRejected ? 'Xóa' : 'Hủy yêu cầu'}</button>
      </div>
      {dialog}
    </div>
  );
}
