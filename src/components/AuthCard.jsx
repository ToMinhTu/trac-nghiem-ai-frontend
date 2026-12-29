import { useState } from 'react';
import { usePageTitle } from '../lib/usePageTitle.js';
import { Icon } from './Icon.jsx';

export function AuthCard({ title, children }) {
  usePageTitle(title);
  return (
    <main className="auth">
      <section>
        <h1>{title}</h1>
        {children}
      </section>
    </main>
  );
}

// Ô nhập có biểu tượng. Ô mật khẩu có thêm nút hiện mật khẩu.
export function IconField({ name, label, icon, error, type = 'text', ...input }) {
  const [visible, setVisible] = useState(false);
  const isPassword = type === 'password';
  return (
    <div className="icon-field">
      <label htmlFor={name}>{label}</label>
      <Icon name={icon} size={18} />
      <input
        id={name}
        name={name}
        type={isPassword && visible ? 'text' : type}
        placeholder={label}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${name}-error` : undefined}
        {...input}
      />
      {isPassword && (
        <button type="button" aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} onClick={() => setVisible(!visible)}>
          <Icon name={visible ? 'eye' : 'eyeOff'} size={19} />
        </button>
      )}
      {error && <p className="error" id={`${name}-error`} role="alert">{error}</p>}
    </div>
  );
}
