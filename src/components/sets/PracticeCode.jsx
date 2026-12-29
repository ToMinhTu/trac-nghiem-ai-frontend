import { useState } from 'react';
import { useOutletContext } from 'react-router';
import { api } from '../../api.js';
import { cleanCode, isCode } from '../../lib/code.js';
import { failFields, useSubmit } from '../../lib/useSubmit.js';
import { FieldError } from '../Feedback.jsx';

export function PracticeCode({ code, onChanged }) {
  const { showToast } = useOutletContext();
  const [editing, setEditing] = useState(false);
  const { submit, loading, error, fields } = useSubmit(async (form) => {
    const next = cleanCode(form.code);
    failFields({ code: isCode(next, 4) ? '' : 'Mã gồm 4 đến 20 chữ không dấu, số hoặc dấu gạch ngang.' });
    await api('/me/practice-code', { method: 'PUT', body: { code: next } });
    showToast('Đã đổi mã ôn tập');
    setEditing(false);
    onChanged();
  });

  if (!editing) {
    return (
      <div className="banner">
        <div>
          <small>Mã ôn tập chung, mở mọi đề ôn tập công khai của bạn</small>
          <strong className="class-code">{code ?? 'Chưa có mã'}</strong>
        </div>
        <button type="button" className="secondary" onClick={() => setEditing(true)}>{code ? 'Đổi mã' : 'Đặt mã'}</button>
      </div>
    );
  }
  return (
    <form className="panel" onSubmit={submit} noValidate>
      <h2>{code ? 'Đổi mã ôn tập chung' : 'Đặt mã ôn tập chung'}</h2>
      <label>
        Mã mới, 4 đến 20 ký tự
        <input name="code" className="code" maxLength={20} autoComplete="off" autoFocus aria-invalid={Boolean(fields.code)} />
        <FieldError text={fields.code} />
      </label>
      <p className="muted">Chỉ dùng chữ không dấu, số và dấu gạch ngang. Mã cũ sẽ ngừng dùng ngay.</p>
      <FieldError text={error} />
      <div className="actions">
        <button disabled={loading}>{loading ? 'Đang lưu...' : 'Lưu mã'}</button>
        <button type="button" className="secondary" onClick={() => setEditing(false)}>Hủy</button>
      </div>
    </form>
  );
}
