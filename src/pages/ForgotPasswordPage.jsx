import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api.js';
import { AuthCard, IconField } from '../components/AuthCard.jsx';
import { emailError, failFields, useSubmit } from '../lib/useSubmit.js';

export function ForgotPasswordPage() {
  const [message, setMessage] = useState('');
  const { submit, loading, error, fields } = useSubmit(async ({ email }) => {
    failFields({ email: emailError(email) });
    const result = await api('/auth/forgot-password', { method: 'POST', body: { email: email.trim() } });
    setMessage(result.message);
  });

  return (
    <AuthCard title={message ? 'Kiểm tra email' : 'Quên mật khẩu'}>
      {message ? (
        <p role="status">{message}</p>
      ) : (
        <form onSubmit={submit} noValidate>
          <p>Nhập email của bạn để nhận liên kết đặt lại.</p>
          <IconField name="email" label="Nhập email" icon="user" type="email" autoComplete="email" error={fields.email} />
          {error && <p className="error" role="alert">{error}</p>}
          <button disabled={loading}>{loading ? 'Đang gửi...' : 'Gửi liên kết'}</button>
        </form>
      )}
      <p className="auth-note"><Link to="/login">Về đăng nhập</Link></p>
    </AuthCard>
  );
}
