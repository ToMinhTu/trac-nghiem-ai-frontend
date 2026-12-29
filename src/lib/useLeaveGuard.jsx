import { useEffect } from 'react';
import { useBlocker } from 'react-router';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';

// Hỏi lại khi rời trang mà chưa lưu. hasUnsaved là hàm trả về true khi còn dữ liệu chưa lưu.
export function useLeaveGuard(hasUnsaved, text) {
  const blocker = useBlocker(({ currentLocation, nextLocation }) => currentLocation.pathname !== nextLocation.pathname && hasUnsaved());

  // Tải lại hoặc đóng thẻ: trình duyệt tự hiện câu hỏi của nó
  useEffect(() => {
    const warn = (event) => hasUnsaved() && event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  });

  return blocker.state === 'blocked' && (
    <ConfirmDialog title="Rời trang này?" text={text} button="Rời trang" onConfirm={() => blocker.proceed()} onClose={() => blocker.reset()} />
  );
}
