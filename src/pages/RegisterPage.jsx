import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { api } from '../api.js';
import { AuthCard, IconField } from '../components/AuthCard.jsx';
import { emptyPlace, majorError, PlacePicker } from '../components/PlacePicker.jsx';
import { birthYearError } from '../lib/birthYear.js';
import { emailError, failFields, passwordError, useSubmit } from '../lib/useSubmit.js';

const ROLES = [['student', 'Sinh viên'], ['teacher', 'Giáo viên']];

export function RegisterPage() {
  const navigate = useNavigate();
  const [role, setRole] = useState('student');
  const [place, setPlace] = useState(emptyPlace);
  const { submit, loading, error, fields } = useSubmit(async ({ fullName, birthYear, email, password }) => {
    failFields({
      fullName: fullName.trim() ? '' : 'Nhập họ tên.',
      birthYear: birthYearError(birthYear),
      email: emailError(email),
      password: passwordError(password),
      ...(role === 'student' && { majorId: majorError(place) }),
    });
    const body = { fullName: fullName.trim(), birthYear: Number(birthYear), email: email.trim(), password, role, ...(role === 'student' ? place : {}) };
    const result = await api('/auth/register', { method: 'POST', body });
    navigate('/verify-email', { state: { email: result.email } });
  });

  return (
    <AuthCard title="Tạo tài khoản">
      <form onSubmit={submit} noValidate>
        <IconField name="fullName" label="Họ tên" icon="user" maxLength={100} autoComplete="name" error={fields.fullName} />
        <IconField name="birthYear" label="Năm sinh, ví dụ 2006" icon="calendar" inputMode="numeric" maxLength={4} autoComplete="bday-year" error={fields.birthYear} />
        <IconField name="email" label="Nhập email" icon="mail" type="email" autoComplete="email" error={fields.email} />
        <IconField name="password" label="Mật khẩu, từ 8 ký tự" icon="lock" type="password" autoComplete="new-password" error={fields.password} />
        <fieldset className="role-picker">
          <legend>Bạn là</legend>
          {ROLES.map(([value, label]) => (
            <label key={value}>
              <input type="radio" name="role" checked={role === value} onChange={() => setRole(value)} />
              {label}
            </label>
          ))}
        </fieldset>
        {role === 'student' && <PlacePicker value={place} onChange={setPlace} errors={fields} />}
        {error && <p className="error" role="alert">{error}</p>}
        <button disabled={loading}>{loading ? 'Đang tạo tài khoản...' : 'Đăng ký'}</button>
      </form>
      <p className="auth-note">Bạn đã có tài khoản? <Link to="/login">Đăng nhập</Link></p>
    </AuthCard>
  );
}
