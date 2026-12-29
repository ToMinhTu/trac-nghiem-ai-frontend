const MIN_AGE = 15;
const MAX_AGE = 100;

// Trả về lời báo lỗi, chuỗi rỗng là đúng. Tuổi tính bằng năm hiện tại trừ năm sinh.
export function birthYearError(value) {
  const text = String(value ?? '').trim();
  const age = new Date().getFullYear() - Number(text);
  const isValid = /^\d{4}$/.test(text) && age >= MIN_AGE && age <= MAX_AGE;
  return isValid ? '' : `Nhập năm sinh gồm 4 chữ số, tuổi từ ${MIN_AGE} đến ${MAX_AGE}.`;
}
