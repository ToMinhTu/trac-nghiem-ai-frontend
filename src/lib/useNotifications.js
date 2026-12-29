import { useEffect, useState } from 'react';
import { api } from '../api.js';

const EVERY = 60_000;

// Số thông báo chưa đọc ở biểu tượng chuông, cập nhật mỗi 60 giây.
export function useNotifications(user) {
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (user.role === 'admin') return undefined;
    let isCurrent = true;
    // Lỗi mạng thì giữ số cũ, lần sau thử lại.
    const load = () => api('/notifications').then((data) => isCurrent && setUnreadCount(data.unreadCount), () => {});
    load();
    const timer = setInterval(load, EVERY);
    return () => {
      isCurrent = false;
      clearInterval(timer);
    };
  }, [user.id]);

  return { unreadCount, setUnreadCount };
}
