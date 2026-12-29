import { useEffect, useRef, useState } from 'react';
import { FieldError } from './Feedback.jsx';

// onConfirm chạy xong thì hộp thoại đóng, bị lỗi thì báo lỗi ngay trong hộp thoại.
export function ConfirmDialog({ title, text, button, onConfirm, onClose }) {
  const ref = useRef(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => ref.current.showModal(), []);

  async function confirm() {
    setLoading(true);
    setError('');
    try {
      await onConfirm();
      ref.current?.close();
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  }

  return (
    <dialog ref={ref} aria-label={title} onClose={onClose}>
      <h2>{title}</h2>
      <p>{text}</p>
      <FieldError text={error} />
      <div className="actions">
        <button type="button" disabled={loading} onClick={confirm}>{loading ? 'Đang xử lý...' : button}</button>
        <button type="button" className="secondary" onClick={() => ref.current.close()}>Quay lại</button>
      </div>
    </dialog>
  );
}
