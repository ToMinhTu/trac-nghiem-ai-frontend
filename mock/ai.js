// AI giả: soạn câu từ chính văn bản gửi lên, không gọi Gemini.
import { checkQuestion, normalizeText } from '../src/lib/question.js';
import { dayOf, recordAi } from './ai-usage.js';
import { fail } from './fail.js';
import { readZip, unescapeXml } from './zip.js';

// Số token mẫu của một lượt gọi
const TOKENS = { generate: 1800, check: 700, explain: 470, suggest: 560, web: 3050, check_set: 1300, class_review: 1500, makeup: 3200 };
const WRONG = [
  'Tài liệu nói điều ngược lại (lựa chọn mẫu)',
  'Tài liệu không nhắc đến nội dung này (lựa chọn mẫu)',
  'Chỉ đúng trong một số trường hợp đặc biệt (lựa chọn mẫu)',
];

function quotaOf(db, user) {
  const today = dayOf(Date.now());
  const limit = { teacher: db.settings.teacherDailyLimit, student: db.settings.studentDailyLimit }[user.role] ?? 0;
  return {
    limit,
    remaining: Math.max(0, limit - (db.aiUsed[`${user.id} ${today}`] ?? 0)),
    // 0 giờ ngày mai theo giờ Việt Nam
    resetsAt: new Date(Date.parse(`${today}T00:00:00+07:00`) + 24 * 60 * 60 * 1000).toISOString(),
    lockedBy: testLock(db, user),
  };
}

// Bài kiểm tra chưa nộp của sinh viên. Còn bài này thì mọi chức năng AI bị khóa.
export function testLock(db, user) {
  const assignmentOf = (attempt) => db.assignments.find((x) => x.id === attempt.assignmentId);
  const attempt = db.attempts.find((a) => a.studentId === user.id && !a.submittedAt && assignmentOf(a).kind === 'test');
  return attempt ? { attemptId: attempt.id, title: assignmentOf(attempt).title } : null;
}

// feature: một khóa của TOKENS
export function useAi(db, user, feature) {
  if (testLock(db, user)) fail(409, 'AI tạm khóa khi bạn đang làm bài kiểm tra.');
  const { limit, remaining } = quotaOf(db, user);
  if (!limit) fail(429, 'Quản trị viên đang tắt AI cho vai trò của bạn.');
  if (!remaining) fail(429, 'Bạn đã dùng hết lượt AI hôm nay. Bạn dùng lại được từ 0 giờ ngày mai.');
  const key = `${user.id} ${dayOf(Date.now())}`;
  db.aiUsed[key] = (db.aiUsed[key] ?? 0) + 1;
  recordAi(db, feature, { callCount: 1, tokenCount: TOKENS[feature] });
}

function readDocument(file) {
  if (!file) fail(400, 'Bạn hãy chọn tệp.');
  if (file.size > 10 * 1024 * 1024) fail(400, 'Tệp lớn quá 10 MB.');
  if (/\.pdf$/i.test(file.name)) fail(422, 'Bản chạy thử chưa đọc được tệp PDF. Bạn hãy dán văn bản.');
  if (!/\.docx$/i.test(file.name)) fail(400, 'Chỉ nhận tệp PDF hoặc DOCX.');
  let xml = '';
  try {
    xml = readZip(file.buffer)('word/document.xml');
  } catch {
    // Tệp hỏng thì báo chung một lỗi ở dưới
  }
  const paragraphs = xml
    .split('</w:p>')
    .map((p) => unescapeXml([...p.matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g)].map((m) => m[1]).join('')));
  const text = paragraphs.filter((p) => p.trim()).join('\n');
  return text || fail(422, 'Không đọc được chữ trong tệp này. Bạn hãy dán văn bản.');
}

function draftFrom(sentences, i, { type, difficulty, subjectId }, topicName) {
  const sentence = sentences[i];
  const start = sentence.split(/\s+/).slice(0, 7).join(' ');
  const correct = (content) => ({ content: content.slice(0, 500), isCorrect: true });
  const wrong = WRONG.map((content) => ({ content, isCorrect: false }));
  const shapes = {
    single: { content: `Theo tài liệu, phát biểu nào đúng về "${start}..."?`, options: [correct(sentence), ...wrong] },
    multiple: {
      content: `Theo tài liệu, những phát biểu nào đúng, tính từ đoạn "${start}..."?`,
      options: [correct(sentence), wrong[0], correct(sentences[i + 1] ?? ''), wrong[1]],
    },
    true_false: {
      content: sentence.slice(0, 2000),
      options: [
        { content: 'Đúng', isCorrect: true },
        { content: 'Sai', isCorrect: false },
      ],
    },
  };
  // Đổi chỗ để đáp án đúng không luôn nằm ở A
  const shift = type === 'single' ? i % 4 : 0;
  const { content, options } = shapes[type];
  return {
    type,
    difficulty,
    subjectId,
    topicName,
    content,
    imageUrl: null,
    explanation: 'Câu mẫu, soạn từ một câu trong tài liệu.',
    options: [...options.slice(shift), ...options.slice(0, shift)],
    sourceQuote: sentence,
  };
}

function generate(db, user, body) {
  const text = String(body.text ?? '').trim();
  const { count, type, difficulty, subjectId, exclude = [] } = body;
  if (text.length < 100) fail(400, 'Nội dung cần ít nhất 100 ký tự.', { text: 'Nội dung cần ít nhất 100 ký tự.' });
  if (text.length > 30000)
    fail(400, 'Nội dung dài quá 30.000 ký tự.', { text: 'Nội dung dài quá 30.000 ký tự, bạn chọn ngắn lại.' });
  // count là 1 khi soạn lại một câu
  if (!Number.isInteger(count) || count < 1 || count > 20) fail(400, 'Chọn từ 5 đến 20 câu.', { count: 'Chọn từ 5 đến 20 câu.' });
  if (!['single', 'multiple', 'true_false'].includes(type) || !['easy', 'medium', 'hard'].includes(difficulty))
    fail(400, 'Cài đặt không hợp lệ.');
  const subject =
    db.subjects.find((s) => s.id === subjectId && s.isActive) ??
    fail(400, 'Bạn hãy chọn môn học.', { subjectId: 'Bạn hãy chọn môn học.' });
  useAi(db, user, 'generate');

  const sentences = [
    ...new Set(
      text
        .split(/(?<=[.!?])\s+|\n+/)
        .map((s) => s.trim())
        .filter((s) => s.length >= 20),
    ),
  ];
  const used = new Set(
    [...exclude, ...db.questions.filter((q) => q.teacherId === user.id && !q.isDeleted).map((q) => q.content)].map(normalizeText),
  );
  const questions = [];
  for (let i = 0; i < sentences.length && questions.length < count; i++) {
    const draft = draftFrom(sentences, i, body, subject.topics[0]?.name ?? 'Chung');
    if (used.has(normalizeText(draft.content)) || Object.keys(checkQuestion(draft)).length) continue;
    questions.push(draft);
  }
  if (!questions.length) {
    recordAi(db, 'generate', { errorCount: 1 });
    fail(422, 'AI không soạn được câu mới từ tài liệu này. Bạn thử thêm nội dung.');
  }
  // Câu thứ tư cố ý có trích dẫn sai, để thấy cảnh báo ở trang duyệt
  if (count >= 6 && questions[3]) questions[3].sourceQuote = 'Câu trích mẫu, không có trong tài liệu.';
  return {
    mock: true,
    missingCount: count - questions.length,
    questions: questions.map((q) => ({ ...q, quoteFound: text.includes(q.sourceQuote) })),
    quota: quotaOf(db, user),
  };
}

function review({ content, options, type }) {
  const comments = [];
  const lengths = options.map((o) => o.content.trim().length);
  if (!options.some((o) => o.isCorrect)) comments.push('Câu chưa có đáp án đúng.');
  if (lengths.includes(0)) comments.push('Còn lựa chọn để trống.');
  else if (type !== 'true_false' && Math.max(...lengths) > 2.5 * Math.min(...lengths))
    comments.push('Độ dài các lựa chọn chênh nhau nhiều, sinh viên có thể đoán được đáp án.');
  if (type !== 'true_false' && !content.trim().endsWith('?'))
    comments.push('Nên viết nội dung thành câu hỏi và kết thúc bằng dấu hỏi.');
  comments.push(comments.length ? 'Phần còn lại rõ ràng.' : 'Câu hỏi rõ ràng, chưa thấy vấn đề về đáp án hoặc chính tả.');
  return comments;
}

export const aiRoutes = (db) => [
  ['GET', /^\/ai\/quota$/, 'any', ({ user }) => quotaOf(db, user)],
  ['POST', /^\/documents$/, 'teacher', ({ file }) => ({ text: readDocument(file) })],
  ['POST', /^\/ai\/generate-questions$/, 'teacher', ({ user, body }) => generate(db, user, body)],
  [
    'POST',
    /^\/ai\/check-question$/,
    'teacher',
    ({ user, body }) => {
      if (!body.content?.trim()) fail(400, 'Nhập nội dung trước khi kiểm tra.', { content: 'Nhập nội dung trước khi kiểm tra.' });
      useAi(db, user, 'check');
      return { mock: true, comments: review(body) };
    },
  ],
];
