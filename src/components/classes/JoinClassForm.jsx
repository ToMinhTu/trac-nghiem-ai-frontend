import { useNavigate, useOutletContext } from 'react-router';
import { api } from '../../api.js';
import { studentCodeError } from '../../lib/studentCode.js';
import { useConfirm } from '../../lib/useConfirm.jsx';
import { failFields, useSubmit } from '../../lib/useSubmit.js';
import { FieldError } from '../Feedback.jsx';

// profile: kết quả GET /me, để điền sẵn. code có sẵn khi gửi lại yêu cầu bị từ chối.
export function JoinClassForm({ profile, code = '', onCancel, onSent }) {
  const navigate = useNavigate();
  const { showToast } = useOutletContext();
  const [dialog, ask] = useConfirm();
  const { submit, loading, error, fields } = useSubmit(async (form) => {
    const body = {
      code: form.code.trim().toUpperCase(),
      fullName: form.fullName.trim(),
      studentCode: form.studentCode.trim().toUpperCase(),
    };
    failFields({
      code: body.code ? '' : 'Nhập mã lớp.',
      fullName: body.fullName ? '' : 'Nhập họ tên.',
      studentCode: studentCodeError(body.studentCode),
    });
    const group = await api(`/classes/lookup?code=${encodeURIComponent(body.code)}`);
    if (group.isMember) return navigate(`/my-classes/${group.id}`);
    failFields({ code: group.hasPendingRequest ? 'Bạn đã gửi yêu cầu vào lớp này, đang chờ duyệt.' : '' });
    return ask({
      title: 'Gửi yêu cầu vào lớp?',
      text: (
        <>
          <strong>{group.name}</strong><br />
          {group.subjectName}, giáo viên {group.teacherName}<br /><br />
          Giáo viên sẽ thấy: {body.fullName}, mã số {body.studentCode}, email {profile.email}. Email này cũng nhận thư nhắc kiểm tra.
        </>
      ),
      button: 'Gửi yêu cầu',
      async onConfirm() {
        await api('/class-requests', { method: 'POST', body });
        showToast('Đã gửi yêu cầu, bạn chờ giáo viên duyệt nhé');
        onSent();
      },
    });
  });

  return (
    <>
      <form className="panel" onSubmit={submit} noValidate>
        <h2>Xin vào lớp</h2>
        <div className="three-columns">
          <label>
            Mã lớp giáo viên gửi
            <input name="code" className="code" maxLength={6} defaultValue={code} autoComplete="off" autoCapitalize="characters" autoFocus aria-invalid={Boolean(fields.code)} />
            <FieldError text={fields.code} />
          </label>
          <label>
            Họ tên trong danh sách lớp
            <input name="fullName" maxLength={100} autoComplete="name" defaultValue={profile.fullName} aria-invalid={Boolean(fields.fullName)} />
            <FieldError text={fields.fullName} />
          </label>
          <label>
            Mã số sinh viên
            <input name="studentCode" maxLength={20} autoComplete="off" defaultValue={profile.studentCode} aria-invalid={Boolean(fields.studentCode)} />
            <FieldError text={fields.studentCode} />
          </label>
        </div>
        <p className="muted">Giáo viên xem họ tên và mã số rồi mới nhận bạn vào lớp.</p>
        <FieldError text={error} />
        <div className="actions">
          <button disabled={loading}>{loading ? 'Đang tìm...' : 'Tìm lớp'}</button>
          <button type="button" className="secondary" onClick={onCancel}>Hủy</button>
        </div>
      </form>
      {dialog}
    </>
  );
}
