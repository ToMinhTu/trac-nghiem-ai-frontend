export const formatNumber = (value) => value.toLocaleString('vi-VN', { maximumFractionDigits: 2 });

export const formatDate = (value) => new Date(value).toLocaleDateString('vi-VN');

// "20:00 28/12"
export function formatDateTime(value) {
  const date = new Date(value);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())} ${pad(date.getDate())}/${pad(date.getMonth() + 1)}`;
}

// "14:05:12"
export const formatTime = (value) => new Date(value).toLocaleTimeString('vi-VN');

// Giờ cho ô datetime-local, theo giờ của máy: "2026-12-28T20:00"
export function toInputTime(value) {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

export const fromInputTime = (text) => new Date(text).toISOString();

// Đồng hồ đếm ngược: 125 giây thành "02:05"
export const formatClock = (seconds) => [Math.floor(seconds / 60), seconds % 60].map((n) => String(n).padStart(2, '0')).join(':');

export const percent = ({ done, total }) => (total ? Math.round((done / total) * 100) : 0);

// Chữ viết tắt trong ảnh đại diện: hai từ cuối của họ tên
export const initials = (fullName) => fullName.trim().split(/\s+/).slice(-2).map((word) => word[0]).join('').toUpperCase();

// Khóa để xếp danh sách theo tên gọi trước, rồi tới họ: "Trần Minh An" thành "An Trần Minh An"
export const nameKey = (fullName) => `${fullName.trim().split(/\s+/).at(-1)} ${fullName}`;
