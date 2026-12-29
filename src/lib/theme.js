import { useEffect, useState } from 'react';

const KEY = 'giao-dien';
const DEFAULTS = { theme: 'muc-xanh', mode: 'system', border: 'mid', size: 'mid', text: 'normal', fest: 'on', width: 'fit' };

export function loadTheme() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY)) };
  } catch {
    return DEFAULTS;
  }
}

// Ghi lựa chọn lên thẻ <html>, CSS trong tokens.css đọc các thuộc tính data-* này.
export function applyTheme(theme) {
  Object.assign(document.documentElement.dataset, theme);
}

export function useTheme() {
  const [theme, setTheme] = useState(loadTheme);

  useEffect(() => {
    applyTheme(theme);
    try {
      localStorage.setItem(KEY, JSON.stringify(theme));
    } catch {
      // Trình duyệt chặn lưu: lựa chọn vẫn dùng được đến khi đóng trang.
    }
  }, [theme]);

  const change = (part) => setTheme((old) => ({ ...old, ...part }));
  return [theme, change];
}

export function isDark(theme) {
  if (theme.mode === 'system') return window.matchMedia('(prefers-color-scheme: dark)').matches;
  return theme.mode === 'dark';
}

// Tháng 12 là Giáng sinh, tháng 1 và 2 có hoa mai, tháng khác không trang trí.
export function currentSeason(date = new Date()) {
  return { 11: 'christmas', 0: 'tet', 1: 'tet' }[date.getMonth()];
}
