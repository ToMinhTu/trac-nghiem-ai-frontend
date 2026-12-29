import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import { api } from '../api.js';
import { AuthCard } from '../components/AuthCard.jsx';
import { ResendLink } from '../components/ResendLink.jsx';

// Mở từ liên kết trong email thì có ?token=. Mở sau khi đăng ký thì email nằm trong state.
export function VerifyEmailPage() {
  const navigate = useNavigate();
  const email = useLocation().state?.email;
  const token = useSearchParams()[0].get('token');
  const [error, setError] = useState('');
  const sent = useRef(false);

  useEffect(() => {
    if (!token || sent.current) return;
    // Liên kết chỉ dùng được một lần nên không gửi hai lần
    sent.current = true;
    api('/auth/verify-email', { method: 'POST', body: { token } }).then(
      () => navigate('/login', { replace: true, state: { message: 'Email đã được xác nhận. Mời bạn đăng nhập.' } }),
      (err) => setError(err.message)
    );
  }, [token]);

  if (token) {
    return (
      <AuthCard title="Xác nhận email">
        {error ? <p className="error" role="alert">{error}</p> : <p role="status">Đang xác nhận...</p>}
        {error && <p className="auth-note">Đăng nhập bằng email và mật khẩu của bạn để nhận liên kết mới.</p>}
        <p className="auth-note"><Link to="/login">Về đăng nhập</Link></p>
      </AuthCard>
    );
  }
  return (
    <AuthCard title="Kiểm tra email">
      <p role="status">Liên kết xác nhận đã được gửi đến {email ? <strong>{email}</strong> : 'email của bạn'}, có hạn 24 giờ. Mở liên kết trong thư rồi đăng nhập.</p>
      {email && <ResendLink email={email} />}
      <p className="auth-note"><Link to="/login">Về đăng nhập</Link></p>
    </AuthCard>
  );
}
