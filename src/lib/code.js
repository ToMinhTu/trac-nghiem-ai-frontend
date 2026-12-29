// Mã ôn tập. API giả cũng dùng tệp này để kiểm tra mã.
export const cleanCode = (value) => String(value ?? '').trim().toUpperCase();

export const isCode = (code, min) => new RegExp(`^[A-Z0-9-]{${min},20}$`).test(code);
