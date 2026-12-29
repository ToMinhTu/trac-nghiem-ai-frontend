import { useEffect, useState } from 'react';

// Đếm ngược theo số giây máy chủ gửi, không phụ thuộc giờ của máy sinh viên. Trả về [số giây còn lại, đặt lại].
export function useCountdown(seconds) {
  const [deadline, setDeadline] = useState(() => Date.now() + seconds * 1000);
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, []);

  // Chỉ chỉnh khi lệch rõ, ví dụ giáo viên gia hạn, để đồng hồ không nhảy tới lui một giây
  function sync(remaining) {
    const next = Date.now() + remaining * 1000;
    setDeadline((old) => (Math.abs(next - old) > 2000 ? next : old));
  }

  return [Math.max(0, Math.ceil((deadline - now) / 1000)), sync];
}
