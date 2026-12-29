import { useNavigate, useOutletContext } from 'react-router';
import { api } from '../../api.js';
import { useApi } from '../../lib/useApi.js';
import { failFields, useSubmit } from '../../lib/useSubmit.js';
import { ErrorState, FieldError, Loading } from '../Feedback.jsx';

export function CreateClassForm({ onCancel }) {
  const navigate = useNavigate();
  const { showToast } = useOutletContext();
  const subjects = useApi('/subjects');
  const { submit, loading, error, fields } = useSubmit(async ({ name, subjectId, termName }) => {
    failFields({ name: name.trim() ? '' : 'Nhập tên lớp.', termName: termName.trim() ? '' : 'Nhập học kì.' });
    const group = await api('/classes', { method: 'POST', body: { name: name.trim(), subjectId: Number(subjectId), termName: termName.trim() } });
    showToast('Đã tạo lớp. Bạn gửi mã lớp cho sinh viên nhé.');
    navigate(`/classes/${group.id}`);
  });

  if (subjects.error) return <ErrorState message={subjects.error} onRetry={subjects.reload} />;
  if (!subjects.data) return <Loading />;
  return (
    <form className="panel" onSubmit={submit} noValidate>
      <h2>Tạo lớp</h2>
      <div className="three-columns">
        <label>
          Tên lớp
          <input name="name" maxLength={100} autoFocus aria-invalid={Boolean(fields.name)} />
          <FieldError text={fields.name} />
        </label>
        <label>
          Môn học
          <select name="subjectId">{subjects.data.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
          <FieldError text={fields.subjectId} />
        </label>
        <label>
          Học kì
          <input name="termName" maxLength={60} placeholder="Học kì 1, 2026-2027" aria-invalid={Boolean(fields.termName)} />
          <FieldError text={fields.termName} />
        </label>
      </div>
      <p className="muted">Web tạo mã lớp cho bạn. Sinh viên nhập mã để xin vào, bạn duyệt rồi các bạn mới vào được.</p>
      <FieldError text={error} />
      <div className="actions">
        <button disabled={loading}>{loading ? 'Đang tạo...' : 'Tạo lớp'}</button>
        <button type="button" className="secondary" onClick={onCancel}>Hủy</button>
      </div>
    </form>
  );
}
