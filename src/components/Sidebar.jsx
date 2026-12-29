import { Link } from 'react-router';
import { isActive, menuOf } from '../menu.js';
import { HolidayDecor } from './HolidayDecor.jsx';
import { Icon } from './Icon.jsx';
import { Logo } from './Logo.jsx';

// children: bảng Giao diện, đặt trong sidebar để nằm cạnh nút mở.
export function Sidebar({ user, mode, activePath, decorated, themeOpen, onToggleTheme, children }) {
  return (
    <aside className="rail">
      {decorated && <HolidayDecor />}
      <Link className="rail-logo" to="/" aria-label="Trắc nghiệm AI, về trang chủ">
        <Logo decorated={decorated} />
        <span className="tip">Trắc nghiệm AI</span>
      </Link>
      <hr />
      <nav aria-label="Menu chính">
        {menuOf(user, mode).map((item) => (
          <Link
            key={item.to}
            to={item.to}
            aria-label={item.label}
            aria-current={isActive(item, activePath) ? 'page' : undefined}
            data-phone={item.hideOnPhone ? 'hidden' : undefined}
          >
            <Icon name={item.icon} />
            <span className="short">{item.short}</span>
            <span className="tip">{item.label}</span>
          </Link>
        ))}
      </nav>
      <hr />
      <button type="button" className="rail-theme" data-theme-button aria-label="Chỉnh giao diện" aria-expanded={themeOpen} onClick={onToggleTheme}>
        <Icon name="palette" size={24} />
        <span className="tip">Chỉnh giao diện</span>
      </button>
      {children}
    </aside>
  );
}
