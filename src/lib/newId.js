let last = 0;

// Mã tạm trong trình duyệt. Không dùng crypto.randomUUID vì mở bằng địa chỉ IP trên điện thoại thì không có hàm đó.
export const newId = () => `new-${++last}`;
