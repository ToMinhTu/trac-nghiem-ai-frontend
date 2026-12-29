// Số liệu dùng AI theo ngày và chức năng. Các ngày trước là số mẫu.
const DAY = 24 * 60 * 60 * 1000;

// Mã chức năng, và số mẫu của một ngày: lượt gọi, lỗi, token
const SAMPLE = {
  generate: [34, 2, 61200],
  check: [12, 0, 8400],
  explain: [87, 3, 40900],
  suggest: [9, 0, 5100],
  web: [6, 0, 18300],
  check_set: [4, 0, 5200],
  class_review: [3, 0, 4500],
  makeup: [2, 0, 6400],
};

// Ngày theo giờ Việt Nam, dạng "2026-12-28"
export const dayOf = (time) => new Date(time).toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' });

export function createUsage() {
  const rows = [];
  for (let ago = 0; ago < 30; ago++)
    for (const [feature, numbers] of Object.entries(SAMPLE)) {
      const part = ago ? 0.4 + ((ago * 7) % 10) / 10 : 1;
      const [callCount, errorCount, tokenCount] = numbers.map((n) => Math.round(n * part));
      rows.push({ date: dayOf(Date.now() - ago * DAY), feature, callCount, errorCount, tokenCount });
    }
  return rows;
}

export function recordAi(db, feature, change) {
  const date = dayOf(Date.now());
  let row = db.aiUsage.find((x) => x.date === date && x.feature === feature);
  if (!row) db.aiUsage.push((row = { date, feature, callCount: 0, errorCount: 0, tokenCount: 0 }));
  Object.entries(change).forEach(([key, value]) => (row[key] += value));
}

const total = (rows) => {
  const sum = (key) => rows.reduce((n, row) => n + row[key], 0);
  return { callCount: sum('callCount'), errorCount: sum('errorCount'), tokenCount: sum('tokenCount') };
};

// byDay: ngày mới nhất đứng trước, ngày không có lượt nào vẫn có một dòng
export function aiUsage(db, days) {
  const dates = Array.from({ length: days }, (_, ago) => dayOf(Date.now() - ago * DAY));
  const rows = db.aiUsage.filter((x) => dates.includes(x.date));
  return {
    days,
    ...total(rows),
    byFeature: Object.keys(SAMPLE).map((feature) => ({ feature, ...total(rows.filter((x) => x.feature === feature)) })),
    byDay: dates.map((date) => ({ date, ...total(rows.filter((x) => x.date === date)) })),
  };
}
