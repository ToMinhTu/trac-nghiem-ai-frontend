import { Link, useNavigate, useSearchParams } from 'react-router';
import { api } from '../api.js';
import { AuthCard, IconField } from '../components/AuthCard.jsx';
import { failFields, passwordError, useSubmit } from '../lib/useSubmit.js';

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const token = useSearchParams()[0].get('token');
  const { submit, loading, error, fields } = useSubmit(async ({ password }) => {
    failFields({ password: passwordError(password) });
    await api('/auth/reset-password', { method: 'POST', body: { token, password } });
    navigate('/login', { replace: true, state: { message: 'Đã đổi mật khẩu. Bạn đăng nhập lại nhé.' } });
  });

  return (
    <AuthCard title="Đặt mật khẩu mới">
      {token ? (
        <form onSubmit={submit} noValidate>
          <IconField name="password" label="Mật khẩu mới, từ 8 ký tự" icon="lock" type="password" autoComplete="new-password" error={fields.password} />
          {error && <p className="error" role="alert">{error}</p>}
          <button disabled={loading}>{loading ? 'Đang lưu...' : 'Lưu mật khẩu'}</button>
        </form>
      ) : (
        <p className="error">Liên kết không đúng. Bạn hãy mở lại liên kết trong email.</p>
      )}
      <p className="auth-note"><Link to="/forgot-password">Gửi lại liên kết khác</Link></p>
    </AuthCard>
  );
}
