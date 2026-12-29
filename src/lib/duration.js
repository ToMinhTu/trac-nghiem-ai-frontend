// Số phút gợi ý cho mỗi câu theo độ khó, cộng lại rồi làm tròn lên bội số của 5
const MINUTES_PER_QUESTION = { easy: 1, medium: 1.5, hard: 2.5 };
const STEP = 5;
export const MAX_MINUTES = 180;
// Hết giờ lúc mất mạng thì được gửi bù đáp án trong số phút này
export const LATE_MINUTES = 10;

export function suggestMinutes(questions) {
  const total = questions.reduce((sum, q) => sum + MINUTES_PER_QUESTION[q.difficulty], 0);
  return Math.min(MAX_MINUTES, Math.max(STEP, Math.ceil(total / STEP) * STEP));
}

// Thời gian làm một lượt, tính theo phút, ít nhất là 1
export const minutesBetween = (startedAt, submittedAt) => Math.max(1, Math.round((new Date(submittedAt) - new Date(startedAt)) / 60_000));
