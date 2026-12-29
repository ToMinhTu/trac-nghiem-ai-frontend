// Điểm và trạng thái của một sinh viên trong một bài giao, dùng chung cho mọi bảng điểm
import { minutesBetween } from '../src/lib/duration.js';
import { statusOf } from './assignments.js';
import { isRight } from './attempts.js';
import { attemptsOf, bestOf, classAssignments } from './class-info.js';

// status: submitted, auto, late_sync, doing, not_started, absent. Làm nhiều lượt thì lấy lượt điểm cao nhất.
export function scoreOf(db, item, studentId) {
  const attempts = attemptsOf(db, item, studentId);
  const submitted = attempts.filter((a) => a.submittedAt);
  const row = { attemptId: null, score: null, correct: null, total: item.questions.length, minutes: null, attemptCount: attempts.length, submittedAt: null };
  if (!submitted.length) {
    return { ...row, status: attempts.length ? 'doing' : statusOf(item) === 'closed' ? 'absent' : 'not_started' };
  }
  const best = bestOf(submitted);
  return {
    ...row,
    attemptId: best.id,
    status: (best.submitType ?? 'manual') === 'manual' ? 'submitted' : best.submitType,
    score: best.score,
    correct: best.questions.filter((q) => isRight(q, best.answers[q.id])).length,
    total: best.questions.length,
    minutes: minutesBetween(best.startedAt, best.submittedAt),
    submittedAt: best.submittedAt,
  };
}

// Các bài kiểm tra đã mở của lớp, mở trước đứng trước. Bài ôn tập không tính vào điểm trung bình.
export const openedTests = (db, group) =>
  classAssignments(db, group)
    .filter((a) => a.kind === 'test' && statusOf(a) !== 'upcoming')
    .sort((a, b) => a.opensAt.localeCompare(b.opensAt));
