// Bản chụp câu hỏi lưu trong một phiên bản bộ đề. Sửa hoặc xóa câu trong ngân hàng không làm đổi bản chụp.
export function snapshot(question, subjects) {
  const { id, type, content, imageUrl, explanation, difficulty, subjectId, topicId, sourceUrl, sourceTitle, sourceChecked } =
    question;
  const topic = subjects.find((s) => s.id === subjectId).topics.find((t) => t.id === topicId);
  return {
    id,
    type,
    content,
    imageUrl,
    explanation,
    difficulty,
    subjectId,
    topicName: topic.name,
    options: structuredClone(question.options),
    // Trang nguồn của câu AI soạn từ trên mạng
    ...(sourceUrl && { sourceUrl, sourceTitle, sourceChecked }),
  };
}

// Đề ôn tập công khai và đề AI cá nhân: mở thường xuyên, luôn dùng phiên bản mới nhất.
// Bài giao cho lớp, cả kiểm tra và ôn tập, thì giữ phiên bản lúc giao (versionNumber).
export const isAlwaysOpen = (assignment) => assignment.kind === 'practice' && (assignment.usesLatestVersion || !assignment.versionNumber);

export const latestVersion = (set) => set.versions.at(-1);

// Điểm sao trung bình của một bộ đề
export function ratingOf({ ratings }) {
  const stars = Object.values(ratings);
  return { count: stars.length, average: stars.length ? stars.reduce((a, b) => a + b, 0) / stars.length : null };
}

const parts = ({ type, content, imageUrl, options }) =>
  JSON.stringify([type, content, imageUrl, options.map((o) => [o.content, o.isCorrect])]);
export const isSameQuestion = (a, b) => parts(a) === parts(b);
