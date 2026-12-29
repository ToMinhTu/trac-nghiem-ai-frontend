// Chọn câu cho đề ôn bù: câu trong ngân hàng trước, thiếu thì lấy câu "AI soạn" từ kho mẫu
import { normalizeText } from '../src/lib/question.js';
import { webOf } from './quiz-sessions.js';
import { shuffle } from './shuffle.js';
import { snapshot } from './snapshot.js';

// skip: các câu đang có trong đề ôn bù. Câu đã có trong bài kiểm tra không được dùng lại.
export function pickMakeup(db, user, assignment, topicIds, count, skip = []) {
  const { subjectId } = assignment.questions[0];
  const { topics } = db.subjects.find((s) => s.id === subjectId);
  const bank = db.questions.filter((q) => q.teacherId === user.id && !q.isDeleted);
  const isIn = (list, q) => list.some((x) => normalizeText(x.content) === normalizeText(q.content));
  const isNew = (q) => !isIn(assignment.questions, q) && !isIn(skip, q);

  // Mỗi phần một hàng chờ, lấy xoay vòng để phần nào cũng có câu
  const queues = topicIds.map((topicId) => {
    const name = topics.find((t) => t.id === topicId)?.name ?? '';
    const own = bank.filter((q) => q.topicId === topicId && isNew(q)).map((q) => ({ ...snapshot(q, db.subjects), origin: 'bank' }));
    const written = webOf(subjectId)
      .filter((q) => normalizeText(q.topicName) === normalizeText(name) && isNew(q) && !isIn(bank, q))
      .map((q) => ({ ...structuredClone(q), topicName: name, origin: 'ai' }));
    return [...shuffle(own), ...shuffle(written)].map((q) => ({ ...q, topicId, isApproved: false }));
  });
  const chosen = [];
  while (chosen.length < count && queues.some((queue) => queue.length))
    queues.forEach((queue) => {
      const next = queue.shift();
      if (next && chosen.length < count && !isIn(chosen, next)) chosen.push(next);
    });
  return chosen;
}
