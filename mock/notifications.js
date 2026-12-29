import { fail } from './fail.js';

// Mỗi sự kiện chỉ tạo một thông báo cho mỗi người
export function notify(db, userId, title, link) {
  if (db.notifications.some((n) => n.userId === userId && n.title === title && n.link === link)) return;
  db.notifications.push({ id: db.nextId++, userId, title, link, createdAt: new Date().toISOString(), isRead: false });
}

// Việc lặp lại, ví dụ gửi lại yêu cầu: bỏ thông báo cũ để thông báo mới hiện là chưa đọc
export function notifyAgain(db, userId, title, link) {
  db.notifications = db.notifications.filter((n) => !(n.userId === userId && n.title === title && n.link === link));
  notify(db, userId, title, link);
}

const listOf = (db, user) => {
  const mine = db.notifications.filter((n) => n.userId === user.id);
  return {
    unreadCount: mine.filter((n) => !n.isRead).length,
    items: mine.map(({ userId, ...n }) => n).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  };
};

export const notificationRoutes = (db) => [
  ['GET', /^\/notifications$/, 'any', ({ user }) => listOf(db, user)],
  // Không gửi ids thì đánh dấu tất cả
  [
    'POST',
    /^\/notifications\/read$/,
    'any',
    ({ user, body }) => {
      if (body.ids && !Array.isArray(body.ids)) fail(400, 'Dữ liệu không hợp lệ.');
      db.notifications.forEach((n) => {
        if (n.userId === user.id && (!body.ids || body.ids.includes(n.id))) n.isRead = true;
      });
      return listOf(db, user);
    },
  ],
];
