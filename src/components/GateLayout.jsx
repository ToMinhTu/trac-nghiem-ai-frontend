import { Outlet } from 'react-router';
import { isDark } from '../lib/theme.js';
import { Icon } from './Icon.jsx';
import { Logo } from './Logo.jsx';

// Khung không có sidebar: đăng nhập, đăng ký, chọn chế độ.
export function GateLayout({ theme, onChangeTheme, onLogout }) {
  const dark = isDark(theme);
  return (
    <div className="gate">
      <header>
        <span className="brand"><Logo size={44} decorated={theme.fest === 'on'} />Trắc nghiệm AI</span>
        <button type="button" onClick={() => onChangeTheme({ mode: dark ? 'light' : 'dark' })}>
          <Icon name={dark ? 'sun' : 'moon'} size={18} />{dark ? 'Chế độ sáng' : 'Chế độ tối'}
        </button>
        {onLogout && <button type="button" onClick={onLogout}>Đăng xuất</button>}
      </header>
      <Outlet />
    </div>
  );
}
