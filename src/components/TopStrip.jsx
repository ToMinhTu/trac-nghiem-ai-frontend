import { Link, useLocation, useNavigate } from 'react-router';
import { Icon } from './Icon.jsx';
import { ModeSwitch } from './ModeSwitch.jsx';

export function TopStrip({ user, mode, hideMode, unreadCount, onChangeMode, themeOpen, onToggleTheme, onLogout }) {
  const navigate = useNavigate();
  const { key, pathname } = useLocation();
  // key là 'default' ở trang đầu tiên của phiên, lúc đó chưa có trang nào để quay lại.
  const canGoBack = key !== 'default' && pathname !== '/';
  return (
    <header className="strip">
      {canGoBack && (
        <button type="button" className="strip-back" aria-label="Quay lại" onClick={() => navigate(-1)}>
          <Icon name="back" size={18} /><span>Quay lại</span>
        </button>
      )}
      {user.role === 'student' && !hideMode && <ModeSwitch mode={mode} onChange={onChangeMode} />}
      <div className="strip-user">
        <button type="button" className="strip-theme" data-theme-button aria-label="Chỉnh giao diện" aria-expanded={themeOpen} onClick={onToggleTheme}>
          <Icon name="palette" size={24} />
        </button>
        {user.role !== 'admin' && (
          <Link to="/notifications" aria-label={unreadCount ? `Thông báo, ${unreadCount} chưa đọc` : 'Thông báo'}>
            <Icon name="bell" />
            {unreadCount > 0 && <b className="badge">{unreadCount > 99 ? '99+' : unreadCount}</b>}
          </Link>
        )}
        <Link to="/profile" aria-label={`Hồ sơ của ${user.fullName}`}>
          <span className="name-full">{user.fullName}</span>
          <span className="name-short">Hồ sơ</span>
        </Link>
        <button type="button" onClick={onLogout}>Đăng xuất</button>
      </div>
    </header>
  );
}
