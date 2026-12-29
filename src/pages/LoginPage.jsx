import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import { api } from '../api.js';
import { AuthCard, IconField } from '../components/AuthCard.jsx';
import { ResendLink } from '../components/ResendLink.jsx';
import { useSubmit } from '../lib/useSubmit.js';

export function LoginPage({ onLogin }) {
  const message = useLocation().state?.message;
  const [unverified, setUnverified] = useState('');
  const { submit, loading, error } = useSubmit(async ({ email, password }) => {
    setUnverified('');
    if (!email.trim() || !password) throw new Error('Nhập email và mật khẩu.');
    try {
      onLogin(await api('/auth/login', { method: 'POST', body: { email: email.trim(), password } }));
    } catch (err) {
      if (err.data?.needsVerification) setUnverified(email.trim());
      throw err;
    }
  });

  return (
    <AuthCard title="Đăng nhập">
      {message && <p className="success" role="status">{message}</p>}
      <form onSubmit={submit} noValidate>
        <IconField name="email" label="Nhập email" icon="user" type="email" autoComplete="username" />
        <IconField name="password" label="Mật khẩu" icon="lock" type="password" autoComplete="current-password" />
        {error && <p className="error" role="alert">{error}</p>}
        <p className="auth-forgot"><Link to="/forgot-password">Quên mật khẩu?</Link></p>
        <button disabled={loading}>{loading ? 'Đang đăng nhập...' : 'Đăng nhập'}</button>
      </form>
      {unverified && <ResendLink key={unverified} email={unverified} />}
      <p className="auth-note">Bạn chưa có tài khoản? <Link to="/register">Tạo một tài khoản mới</Link></p>
    </AuthCard>
  );
}
