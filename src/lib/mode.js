// Chế độ Ôn tập hoặc Kiểm tra của sinh viên, lưu trong trình duyệt.
const KEY = 'che-do';

export const getMode = () => {
  const mode = localStorage.getItem(KEY);
  return mode === 'practice' || mode === 'test' ? mode : null;
};
export const saveMode = (mode) => localStorage.setItem(KEY, mode);
export const clearMode = () => localStorage.removeItem(KEY);
