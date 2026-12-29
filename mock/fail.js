// Báo lỗi cho giao diện. fields: lỗi của từng ô nhập, ví dụ { email: 'Email đã được sử dụng' }
// extra: dữ liệu kèm theo, ví dụ danh sách câu trùng
export function fail(status, message, fields, extra) {
  throw Object.assign(new Error(message), { status, fields, extra });
}
