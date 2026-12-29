// Quy định chung của một câu hỏi. API giả cũng dùng tệp này để kiểm tra dữ liệu.
export const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
export const MAX_OPTIONS = 6;

const blankOptions = (count) => Array.from({ length: count }, () => ({ content: '', isCorrect: false }));

export const emptyQuestion = {
  type: 'single',
  content: '',
  subjectId: null,
  topicName: '',
  difficulty: 'easy',
  explanation: '',
  imageUrl: null,
  options: blankOptions(4),
};

// So nội dung không phân biệt hoa thường và khoảng trắng
export const normalizeText = (text) => text.toLowerCase().replace(/\s+/g, ' ').trim();

// Tên các phần khác nhau giữa hai bản của một câu, danh sách rỗng là không có gì thay đổi
export function changedParts(a, b) {
  const text = (value) => (value ?? '').trim();
  const optionTexts = (q) => JSON.stringify(q.options.map((o) => text(o.content)));
  return [
    a.type !== b.type && 'loại câu',
    text(a.content) !== text(b.content) && 'nội dung câu hỏi',
    optionTexts(a) !== optionTexts(b) && 'lựa chọn',
    answerLetters(a) !== answerLetters(b) && 'đáp án',
    text(a.explanation) !== text(b.explanation) && 'lời giải',
    (a.imageUrl ?? null) !== (b.imageUrl ?? null) && 'ảnh',
    a.topicName !== b.topicName && 'chủ đề',
    a.difficulty !== b.difficulty && 'độ khó',
  ].filter(Boolean);
}

export const answerLetters = ({ options }) => LETTERS.filter((_, i) => options[i]?.isCorrect).join(', ');

// Đổi loại câu thì sửa các lựa chọn cho hợp với loại mới.
export function changeType(question, type) {
  let { options } = question;
  if (type === 'true_false') options = ['Đúng', 'Sai'].map((content) => ({ content, isCorrect: false }));
  else if (question.type === 'true_false') options = blankOptions(4);
  else if (type === 'single') {
    const first = options.findIndex((o) => o.isCorrect);
    options = options.map((o, i) => ({ ...o, isCorrect: i === first }));
  }
  return { ...question, type, options };
}

function optionsError({ type, options }) {
  const texts = options.map((o) => normalizeText(o.content));
  const correct = options.filter((o) => o.isCorrect).length;
  if (type === 'true_false' && options.length !== 2) return 'Câu đúng/sai có đúng 2 lựa chọn.';
  if (options.length < 2 || options.length > MAX_OPTIONS) return 'Câu hỏi cần từ 2 đến 6 lựa chọn.';
  if (texts.some((text) => !text)) return 'Điền đủ nội dung các lựa chọn.';
  if (options.some((o) => o.content.trim().length > 500)) return 'Mỗi lựa chọn dài tối đa 500 ký tự.';
  if (new Set(texts).size < texts.length) return 'Có hai lựa chọn giống nhau.';
  if (correct === 0) return 'Đánh dấu đáp án đúng.';
  if (type === 'multiple' && correct < 2) return 'Câu nhiều đáp án cần ít nhất 2 đáp án đúng.';
  if (type !== 'multiple' && correct > 1) return 'Câu này chỉ có một đáp án đúng.';
  return '';
}

// Trả về lỗi theo từng ô, đối tượng rỗng là câu hợp lệ.
export function checkQuestion(question) {
  const { content, subjectId, topicName, explanation } = question;
  const errors = {
    content: !content.trim() ? 'Nhập nội dung câu hỏi.' : content.trim().length > 2000 ? 'Nội dung dài tối đa 2.000 ký tự.' : '',
    options: optionsError(question),
    subjectId: subjectId ? '' : 'Bạn hãy chọn môn học.',
    topicName: !topicName.trim() ? 'Nhập tên chủ đề.' : topicName.trim().length > 100 ? 'Tên chủ đề dài tối đa 100 ký tự.' : '',
    explanation: explanation.trim().length > 2000 ? 'Lời giải dài tối đa 2.000 ký tự.' : '',
  };
  return Object.fromEntries(Object.entries(errors).filter(([, message]) => message));
}
