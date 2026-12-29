export const MAX_FILE_NAME = 80;

// Bỏ đuôi .xlsx, đổi các ký tự không đặt được tên tệp thành khoảng trắng, cắt còn 80 ký tự
export const cleanFileName = (text) =>
  String(text ?? '')
    .replace(/\.xlsx$/i, '')
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_FILE_NAME)
    .trim();

// Tên đã đặt cho từng bảng được nhớ trên máy. table: ví dụ "assignment-3"
const KEY = 'ten-tep-excel';
const readNames = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? {};
  } catch {
    return {};
  }
};
export const savedFileName = (table) => readNames()[table];
export const saveFileName = (table, name) => localStorage.setItem(KEY, JSON.stringify({ ...readNames(), [table]: name }));
