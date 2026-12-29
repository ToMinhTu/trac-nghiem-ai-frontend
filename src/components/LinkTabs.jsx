import { Link, useLocation } from 'react-router';

// Các trang cùng nhóm, hiện thành tab ở đầu trang. tabs: [đường dẫn, tên]
export function LinkTabs({ label, tabs }) {
  const { pathname } = useLocation();
  return (
    <nav className="tabs" aria-label={label}>
      {tabs.map(([to, name]) => <Link key={to} to={to} aria-current={to === pathname ? 'page' : undefined}>{name}</Link>)}
    </nav>
  );
}
