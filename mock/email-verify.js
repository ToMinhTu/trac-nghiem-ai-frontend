// Xác nhận email khi đăng ký. Không gửi email thật, liên kết được in ra cửa sổ dòng lệnh.
import { randomUUID } from 'node:crypto';
import { fail } from './fail.js';

const HOUR = 60 * 60 * 1000;
const MAX_RESEND = 3;

export function sendVerifyLink(db, user) {
  const token = randomUUID();
  // Liên kết mới thay liên kết cũ
  db.emailTokens = db.emailTokens.filter((t) => t.userId !== user.id);
  db.emailTokens.push({ token, userId: user.id, expiresAt: Date.now() + 24 * HOUR });
  console.log(`Liên kết xác nhận email mẫu cho ${user.email}: http://localhost:5173/verify-email?token=${token}`);
}

export function emailRoutes(db) {
  const resends = new Map();
  return [
    [
      'POST',
      /^\/auth\/verify-email$/,
      null,
      ({ body }) => {
        const found = db.emailTokens.find((t) => t.token === body.token && t.expiresAt > Date.now());
        if (!found) fail(400, 'Liên kết đã hết hạn hoặc đã được dùng.');
        db.emailTokens = db.emailTokens.filter((t) => t !== found);
        db.users.find((u) => u.id === found.userId).isVerified = true;
        return { message: 'Email đã được xác nhận.' };
      },
    ],
    // Luôn trả cùng một câu, để không lộ email nào có tài khoản
    [
      'POST',
      /^\/auth\/resend-verification$/,
      null,
      ({ body }) => {
        const email = String(body.email ?? '')
          .trim()
          .toLowerCase();
        const times = (resends.get(email) ?? []).filter((t) => t > Date.now() - HOUR);
        if (times.length >= MAX_RESEND) fail(429, 'Bạn đã gửi lại 3 lần. Bạn thử lại sau 1 giờ.');
        resends.set(email, [...times, Date.now()]);
        const user = db.users.find((u) => u.email === email && !u.isVerified);
        if (user) sendVerifyLink(db, user);
        return { message: 'Đã gửi lại liên kết.' };
      },
    ],
  ];
}
