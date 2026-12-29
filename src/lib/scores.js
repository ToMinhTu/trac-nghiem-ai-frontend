// Điểm trung bình của các bài đã nộp, làm tròn 2 chữ số. Chưa có bài nào thì là null
export function averageOf(scores) {
  const list = scores.filter((s) => s !== null);
  return list.length ? Math.round((list.reduce((a, b) => a + b, 0) / list.length) * 100) / 100 : null;
}

// Cần ít nhất chừng này sinh viên đã nộp thì AI mới nhận xét và soạn đề ôn bù
export const MIN_REVIEWED = 5;
// Phần có tỷ lệ đúng dưới mức này là phần cần ôn lại
export const WEAK_PERCENT = 70;
export const MIN_MAKEUP = 3;
export const MAX_MAKEUP = 15;
