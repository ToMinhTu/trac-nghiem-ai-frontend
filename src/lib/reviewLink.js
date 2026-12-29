// Trang luyện câu sai, chọn sẵn môn và chủ đề
export const reviewLink = (subjectId, topic) => `/review-wrong?${new URLSearchParams({ subjectId, topic })}`;
