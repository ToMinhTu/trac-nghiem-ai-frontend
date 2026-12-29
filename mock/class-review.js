// AI nhận xét kết quả cả lớp. Không gọi Gemini: câu chữ ghép từ số liệu do hệ thống tính.
import { MIN_REVIEWED, WEAK_PERCENT } from '../src/lib/scores.js';
import { useAi } from './ai.js';
import { allAssignments } from './assignments.js';
import { isRight } from './attempts.js';
import { fail } from './fail.js';
import { topicIdOf } from './questions.js';
import { scoreOf } from './class-scores.js';

const RETEACH_PERCENT = 60;
const LOW_SCORE = 5;
const toPercent = (part, whole) => Math.round((part / whole) * 100);

// Câu còn trong ngân hàng thì lấy chủ đề hiện tại, câu khác thì tìm theo tên chủ đề
const topicOf = (db, question) =>
  db.questions.find((q) => q.id === question.id)?.topicId ?? topicIdOf(db, question.subjectId, question.topicName);

// Chỉ tính lượt đầu của mỗi sinh viên
export function classStats(db, item) {
  const submitted = db.attempts.filter((a) => a.assignmentId === item.id && a.submittedAt);
  const studentIds = [...new Set(submitted.map((a) => a.studentId))];
  const first = submitted.filter((a) => a.attemptNo === 1);

  const topics = new Map();
  first.forEach((a) =>
    a.questions.forEach((q) => {
      const topicId = topicOf(db, q);
      const row = topics.get(topicId) ?? { topicId, name: q.topicName, correct: 0, total: 0 };
      row.total++;
      if (isRight(q, a.answers[q.id])) row.correct++;
      topics.set(topicId, row);
    }),
  );
  return {
    submittedCount: studentIds.length,
    topics: [...topics.values()].map((t) => ({ ...t, percent: toPercent(t.correct, t.total) })).sort((a, b) => a.percent - b.percent),
    questions: item.questions.flatMap((q, i) => {
      const done = first.filter((a) => a.questions.some((x) => x.id === q.id));
      if (!done.length) return [];
      const correct = done.filter((a) => isRight(a.questions.find((x) => x.id === q.id), a.answers[q.id])).length;
      return [
        {
          versionQuestionId: q.id,
          position: i + 1,
          content: q.content,
          topicName: q.topicName,
          answer: q.options.filter((o) => o.isCorrect).map((o) => o.content).join(', '),
          percent: toPercent(correct, done.length),
        },
      ];
    }),
    lowScores: studentIds
      .map((id) => {
        const { fullName, studentCode } = db.users.find((u) => u.id === id);
        const { score, attemptId } = scoreOf(db, item, id);
        return { studentId: id, studentCode, fullName, score, attemptId };
      })
      .filter((x) => x.score < LOW_SCORE)
      .sort((a, b) => a.score - b.score),
  };
}

function writeReview({ topics, questions, lowScores }) {
  const weak = topics.filter((t) => t.percent < WEAK_PERCENT);
  const strong = topics.filter((t) => t.percent >= WEAK_PERCENT);
  const reteach = questions.filter((q) => q.percent < RETEACH_PERCENT).sort((a, b) => a.percent - b.percent);
  const list = (rows) => rows.map((t) => `${t.name} (${t.percent}%)`).join(', ');
  const comment = [
    weak.length
      ? `Lớp yếu nhất ở phần ${weak[0].name}, mới đúng ${weak[0].percent}%.`
      : `Phần nào lớp cũng đúng từ ${WEAK_PERCENT}% trở lên.`,
    weak.length > 1 && `${list(weak.slice(1))} cũng cần ôn thêm.`,
    weak.length > 0 && strong.length > 0 && `${list(strong)} đã khá chắc.`,
    reteach.length > 0 && `Nên giảng lại câu ${reteach.map((q) => q.position).join(', ')}, vì chưa đến ${RETEACH_PERCENT}% lớp làm đúng.`,
    // Không nêu tên, vì tên sinh viên không được gửi cho AI
    lowScores.length
      ? `${lowScores.length} sinh viên dưới ${LOW_SCORE} điểm, bạn nên hỏi thăm riêng.`
      : `Không có sinh viên nào dưới ${LOW_SCORE} điểm.`,
  ];
  return {
    comment: comment.filter(Boolean).join(' '),
    weakTopics: weak.map((t) => t.name),
    strongTopics: strong.map((t) => t.name),
    reteach: reteach.map((q) => q.versionQuestionId),
  };
}

export function classReviewRoutes(db) {
  // Nhận xét đã có theo bài giao, mở lại không tốn thêm lượt AI
  const saved = new Map();
  const findOwn = (id, user) =>
    allAssignments(db).find((a) => a.id === Number(id) && a.teacherId === user.id) ?? fail(404, 'Không tìm thấy bài giao.');
  function view(item) {
    const { submittedCount, ...stats } = classStats(db, item);
    return { mock: true, submittedCount, reviewedCount: 0, review: null, ...saved.get(item.id), stats };
  }

  return [
    ['GET', /^\/assignments\/(\d+)\/ai-review$/, 'teacher', ({ user, params }) => view(findOwn(params[0], user))],
    [
      'POST',
      /^\/assignments\/(\d+)\/ai-review$/,
      'teacher',
      ({ user, params }) => {
        const item = findOwn(params[0], user);
        const { submittedCount, stats, reviewedCount } = view(item);
        if (submittedCount < MIN_REVIEWED)
          fail(409, `Cần ít nhất ${MIN_REVIEWED} sinh viên nộp bài để nhận xét. Hiện có ${submittedCount} bài.`);
        if (submittedCount !== reviewedCount) {
          useAi(db, user, 'class_review');
          saved.set(item.id, { reviewedCount: submittedCount, review: writeReview(stats) });
        }
        return view(item);
      },
    ],
  ];
}
