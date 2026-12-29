import { useState } from 'react';
import { useOutletContext } from 'react-router';
import { api } from '../../api.js';
import { useApi } from '../../lib/useApi.js';
import { emailError, failFields, useSubmit } from '../../lib/useSubmit.js';
import { ErrorState, FieldError, Loading } from '../Feedback.jsx';

export function ShareBox({ set, onClose }) {
  const { showToast } = useOutletContext();
  const shares = useApi(`/sets/${set.id}/shares`);
  const [email, setEmail] = useState('');
  const [removeError, setRemoveError] = useState('');
  const { submit, loading, error, fields } = useSubmit(async () => {
    failFields({ email: emailError(email) });
    await api(`/sets/${set.id}/shares`, { method: 'POST', body: { email: email.trim() } });
    setEmail('');
    shares.reload();
    showToast('Đã chia sẻ bộ đề');
  });

  async function remove(teacher) {
    setRemoveError('');
    try {
      await api(`/sets/${set.id}/shares/${teacher.id}`, { method: 'DELETE' });
      shares.reload();
      showToast('Đã ngừng chia sẻ');
    } catch (err) {
      setRemoveError(err.message);
    }
  }

  return (
    <form className="panel" onSubmit={submit} noValidate>
      <h2>Chia sẻ "{set.title}"</h2>
      <p className="muted">Người nhận xem được bộ đề kèm đáp án và sao chép, không sửa được bản gốc.</p>
      <label>
        Email giáo viên
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus aria-invalid={Boolean(fields.email)} />
        <FieldError text={fields.email} />
      </label>
      <FieldError text={error} />
      <div className="actions">
        <button disabled={loading}>{loading ? 'Đang chia sẻ...' : 'Chia sẻ'}</button>
        <button type="button" className="secondary" onClick={onClose}>Đóng</button>
      </div>
      {shares.error && <ErrorState message={shares.error} onRetry={shares.reload} />}
      {!shares.data && !shares.error && <Loading />}
      {shares.data?.length > 0 && (
        <ul className="list share-list">
          {shares.data.map((teacher) => (
            <li key={teacher.id}>
              <div className="grow"><strong>{teacher.fullName}</strong><small>{teacher.email}</small></div>
              <button type="button" className="link" onClick={() => remove(teacher)} aria-label={`Ngừng chia sẻ với ${teacher.fullName}`}>Ngừng chia sẻ</button>
            </li>
          ))}
        </ul>
      )}
      <FieldError text={removeError} />
    </form>
  );
}
