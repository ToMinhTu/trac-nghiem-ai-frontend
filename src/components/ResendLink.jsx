import { useState } from 'react';
import { api } from '../api.js';

// Nút gửi lại liên kết xác nhận email
export function ResendLink({ email }) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  async function resend() {
    setLoading(true);
    try {
      const { message } = await api('/auth/resend-verification', { method: 'POST', body: { email } });
      setResult({ text: message, className: 'success' });
    } catch (err) {
      setResult({ text: err.message, className: 'error' });
    }
    setLoading(false);
  }

  return (
    <div className="auth-note">
      {result && <p className={result.className} role="status">{result.text}</p>}
      Chưa nhận được? <button type="button" className="link" disabled={loading} onClick={resend}>{loading ? 'Đang gửi...' : 'Gửi lại liên kết'}</button>
    </div>
  );
}
