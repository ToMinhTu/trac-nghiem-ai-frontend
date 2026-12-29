// Trả về lời báo lỗi, chuỗi rỗng là đúng
export const studentCodeError = (value) =>
  /^[a-z0-9.-]{4,20}$/i.test(String(value ?? '').trim()) ? '' : 'Nhập mã số sinh viên, 4 đến 20 chữ và số.';
