import { useEffect, useRef } from 'react';
import { failFields, useSubmit } from '../../lib/useSubmit.js';
import { FieldError } from '../Feedback.jsx';

// Hộp thoại có một ô tên. onSave(name) chạy xong thì đóng, bị lỗi thì giữ chữ đã nhập.
export function NameDialog({ title, label, value, button, onSave, onClose }) {
  const ref = useRef(null);
  const { submit, loading, error, fields } = useSubmit(async ({ name }) => {
    failFields({ name: name.trim() ? '' : 'Bạn hãy nhập tên.' });
    await onSave(name);
    ref.current?.close();
  });

  useEffect(() => ref.current.showModal(), []);

  return (
    <dialog ref={ref} aria-label={title} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <h2>{title}</h2>
        <label>
          {label}
          <input name="name" defaultValue={value} maxLength={100} autoComplete="off" aria-invalid={Boolean(fields.name)} />
          <FieldError text={fields.name} />
        </label>
        <FieldError text={error} />
        <div className="actions">
          <button disabled={loading}>{loading ? 'Đang lưu...' : button}</button>
          <button type="button" className="secondary" onClick={() => ref.current.close()}>Hủy</button>
        </div>
      </form>
    </dialog>
  );
}
