// Mức kết quả theo phần trăm đúng: Tốt từ 80, Đạt từ 50, còn lại Cần ôn lại
export const levelOf = (percent) => (percent >= 80 ? 'good' : percent >= 50 ? 'pass' : 'weak');
