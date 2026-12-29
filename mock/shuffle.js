export const shuffle = (list) => {
  const result = [...list];
  for (let i = result.length - 1; i > 0; i--) {
    const k = Math.floor(Math.random() * (i + 1));
    [result[i], result[k]] = [result[k], result[i]];
  }
  return result;
};

// Lựa chọn nhắc đến các lựa chọn khác, như "Tất cả đều đúng", "Cả A và B", luôn đứng cuối
const LAST = /^(tất cả( các)? (đều|đáp án|phương án|ý|câu)|cả (hai|ba|bốn|[a-f])(?![\p{L}])|không (có )?(đáp án|phương án|ý|câu) nào)/iu;
const isLast = (option) => LAST.test(option.content.normalize('NFC').trim());

function shuffleOptions(question) {
  // Câu đúng/sai luôn giữ thứ tự Đúng, Sai
  if (question.type === 'true_false') return question.options;
  return [...shuffle(question.options.filter((o) => !isLast(o))), ...question.options.filter(isLast)];
}

// Đề của một sinh viên: đảo thứ tự câu và thứ tự lựa chọn theo cài đặt của bài
export function mixQuestions(questions, settings) {
  const list = settings.shuffleQuestions ? shuffle(questions) : questions;
  return list.map((q) => ({ ...q, options: settings.shuffleOptions ? shuffleOptions(q) : q.options }));
}
