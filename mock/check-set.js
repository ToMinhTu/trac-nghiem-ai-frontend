// AI soát cả đề trước khi giao. Không gọi Gemini: so các câu trong đề với danh sách lỗi cài sẵn.
import { normalizeText } from '../src/lib/question.js';
import { useAi } from './ai.js';
import { fail } from './fail.js';
import { latestVersion } from './snapshot.js';

const DUPLICATE_OF = 'Trong Scrum, ai sắp thứ tự ưu tiên cho Product Backlog?';
// Nội dung câu -> vấn đề. fix nhận câu cũ, trả về phần cần sửa. Không có fix nghĩa là nên bỏ câu.
const KNOWN = {
  'Ai chịu trách nhiệm sắp thứ tự ưu tiên của Product Backlog trong Scrum?': {
    type: 'duplicate',
    duplicateOf: DUPLICATE_OF,
    reason: `Câu này hỏi cùng một ý với câu "${DUPLICATE_OF}".`,
    suggestion: 'Bỏ câu này khỏi đề.',
  },
  'Kiểm thử thường được làm khi nào?': {
    type: 'ambiguous',
    reason: 'Chữ "thường" làm nhiều lựa chọn cùng có vẻ đúng, tùy quy trình của dự án.',
    suggestion: 'Sửa thành: "Theo cách làm Agile, kiểm thử được thực hiện khi nào?"',
    fix: () => ({ content: 'Theo cách làm Agile, kiểm thử được thực hiện khi nào?' }),
  },
  'Quan hệ nào cho biết một ca sử dụng luôn gọi một ca sử dụng khác?': {
    type: 'wrong_answer',
    reason: 'Đề đang chọn Extend. Lời giải lại nói về Include, là phần luôn được thực hiện.',
    suggestion: 'Đổi đáp án đúng thành Include.',
    // Đáp án đã đúng thì không còn vấn đề
    isFixed: (q) => q.options.find((o) => o.content === 'Include').isCorrect,
    fix: (q) => ({ options: q.options.map((o) => ({ ...o, isCorrect: o.content === 'Include' })) }),
  },
};

function findIssues(questions) {
  const positionOf = (content) => questions.findIndex((q) => normalizeText(q.content) === normalizeText(content)) + 1;
  return questions.flatMap((q, i) => {
    const { type, duplicateOf, reason, suggestion, isFixed, fix } = KNOWN[q.content] ?? {};
    if (!type || isFixed?.(q) || (duplicateOf && !positionOf(duplicateOf))) return [];
    const fixed = fix && { type: q.type, content: q.content, options: q.options, explanation: q.explanation, ...fix(q) };
    return [
      {
        versionQuestionId: q.id,
        position: i + 1,
        content: q.content,
        type,
        duplicateOf: duplicateOf ? positionOf(duplicateOf) : null,
        reason,
        suggestion,
        fixed: fixed ?? null,
      },
    ];
  });
}

export function checkSetRoutes(db) {
  // Kết quả theo bộ đề và phiên bản, xem lại không tốn thêm lượt AI
  const saved = new Map();
  return [
    [
      'POST',
      /^\/ai\/check-set$/,
      'teacher',
      ({ user, body }) => {
        const set = db.sets.find((s) => s.id === body.setId && s.ownerId === user.id) ?? fail(404, 'Không tìm thấy bộ đề.');
        const { number, questions } = latestVersion(set);
        const key = `${set.id} ${number}`;
        if (body.refresh || !saved.has(key)) {
          useAi(db, user, 'check_set');
          saved.set(key, { mock: true, versionNumber: number, issues: findIssues(questions) });
        }
        return saved.get(key);
      },
    ],
  ];
}
