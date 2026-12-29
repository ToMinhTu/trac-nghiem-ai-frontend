import { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router';
import { MODE } from '../labels.js';
import { useDoingAttempt } from '../lib/useDoingAttempt.js';
import { useNotifications } from '../lib/useNotifications.js';
import { modeOfPath } from '../menu.js';
import { DoingBar } from './DoingBar.jsx';
import { Toast } from './Feedback.jsx';
import { Sidebar } from './Sidebar.jsx';
import { ThemePanel } from './ThemePanel.jsx';
import { TopStrip } from './TopStrip.jsx';

// Khung của mọi trang sau khi đăng nhập. Bề rộng nội dung đặt ở đây, không đặt trong từng trang.
export function AppShell({ user, mode, onChangeMode, theme, onChangeTheme, onLogout }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [themeOpen, setThemeOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const notifications = useNotifications(user);
  const isStudent = user.role === 'student';
  // Trang của một bài báo lên chế độ và mục menu của nó: { mode, menuPath }
  const [place, setPlace] = useState(null);
  const pathMode = isStudent ? place?.mode ?? modeOfPath(pathname) : null;

  const isDoing = pathname.startsWith('/attempts/') && place?.menuPath !== '/history';
  const [doing, reloadDoing] = useDoingAttempt(isStudent && !isDoing, pathname);

  useEffect(() => {
    setThemeOpen(false);
    window.scrollTo(0, 0);
    document.querySelector('main h1')?.focus({ preventScroll: true });
  }, [pathname]);

  // Mở trang của chế độ kia, ví dụ bằng liên kết hoặc nút Quay lại.
  useEffect(() => {
    if (!pathMode || pathMode === mode) return;
    if (mode) setToast({ text: `Đã chuyển sang chế độ ${MODE[pathMode]}` });
    onChangeMode(pathMode);
  }, [pathMode, pathname]);

  if (isStudent && !mode && !pathMode) return <Navigate to="/mode" replace />;

  // Các trang lấy bằng useOutletContext()
  const context = { ...notifications, showToast: (text) => setToast({ text }), setPlace };
  const toggleTheme = () => setThemeOpen(!themeOpen);

  function chooseMode(next) {
    onChangeMode(next);
    navigate('/');
  }

  return (
    <div className="shell">
      <Sidebar user={user} mode={mode} activePath={place?.menuPath ?? pathname} decorated={theme.fest === 'on'} themeOpen={themeOpen} onToggleTheme={toggleTheme}>
        {themeOpen && <ThemePanel theme={theme} onChange={onChangeTheme} onClose={() => setThemeOpen(false)} />}
      </Sidebar>
      <div className="content">
        <TopStrip
          user={user}
          mode={mode}
          hideMode={isDoing}
          unreadCount={notifications.unreadCount}
          onChangeMode={chooseMode}
          themeOpen={themeOpen}
          onToggleTheme={toggleTheme}
          onLogout={onLogout}
        />
        {doing && <DoingBar doing={doing} onEnd={reloadDoing} />}
        <main><Outlet context={context} /></main>
      </div>
      <Toast message={toast} onHide={() => setToast(null)} />
    </div>
  );
}
