// Luyện câu sai, tiến bộ và số liệu trong hồ sơ. Mọi số liệu tính từ các lượt đã nộp.
import { useAi } from './ai.js';
import { allAssignments, statusOf } from './assignments.js';
import { canSeeAnswers, correctKeys, isRight } from './attempts.js';
import { courseTerms } from './courses.js';
import { shuffle } from './shuffle.js';
import { fail } from './fail.js';
import { currentCourse, isSetDone, practiceOf } from './learning.js';
import { latestVersion } from './snapshot.js';

const DAY = 24 * 60 * 60 * 1000;
const MIN_ANSWERS = 10;
const GOOD_PERCENT = 80;
const round = (value) => Math.round(value * 100) / 100;
const average = (list) => (list.length ? round(list.reduce((a, b) => a + b, 0) / list.length) : null);

// Các lượt đã nộp của một sinh viên, cũ đứng trước, kèm bài giao và quyền xem đáp án
function submittedOf(db, user) {
  const assignments = allAssignments(db);
  return db.attempts
    .filter((a) => a.studentId === user.id && a.submittedAt)
    .sort((a, b) => a.submittedAt.localeCompare(b.submittedAt))
    .map((attempt) => {
      const assignment = assignments.find((a) => a.id === attempt.assignmentId);
      return { attempt, assignment, isVisible: canSeeAnswers(assignment) };
    });
}
const subjectOf = ({ attempt }) => attempt.questions[0].subjectId;

// Câu có kết quả gần nhất là sai, tính cả các lần luyện lại
export function wrongQuestions(db, user) {
  const results = [
    ...submittedOf(db, user)
      .filter((x) => x.isVisible)
      .flatMap(({ attempt }) =>
        attempt.questions.map((question) => ({
          question,
          at: attempt.submittedAt,
          isCorrect: isRight(question, attempt.answers[question.id]),
        })),
      ),
    ...db.reviewResults.filter((r) => r.userId === user.id),
  ].sort((a, b) => a.at.localeCompare(b.at));
  const last = new Map(results.map((r) => [r.question.id, r]));
  return [...last.values()].filter((r) => !r.isCorrect).map((r) => r.question);
}

// Tỷ lệ đúng theo chủ đề, từ yếu đến mạnh
function topicsOf(list) {
  const topics = new Map();
  list
    .filter((x) => x.isVisible)
    .forEach(({ attempt }) =>
      attempt.questions.forEach((q) => {
        const topic = topics.get(q.topicName) ?? { topicName: q.topicName, correct: 0, total: 0 };
        topic.total++;
        topic.correct += isRight(q, attempt.answers[q.id]) ? 1 : 0;
        topics.set(q.topicName, topic);
      }),
    );
  return [...topics.values()]
    .map((t) => ({ ...t, percent: Math.round((t.correct / t.total) * 100) }))
    .sort((a, b) => a.percent - b.percent);
}

// Các môn chọn được, và môn đang xem. Chưa chọn thì mở môn đang học, không có thì môn vừa làm gần nhất.
function pickSubject(db, user, all, wantedId) {
  const subjects = db.subjects
    .filter((s) => s.isActive || all.some((x) => subjectOf(x) === s.id))
    .map(({ id, name }) => ({ id, name }));
  const courseName = currentCourse(db, user).course?.subjectName;
  const chosen = subjects.find((s) => s.id === wantedId) ?? subjects.find((s) => s.name === courseName);
  return { subjects, subjectId: chosen?.id ?? (all.length ? subjectOf(all.at(-1)) : subjects[0].id) };
}

// Lộ trình học: chương yếu nhất đứng đầu, chương chưa có kết quả đứng sau theo thứ tự trong môn
function learningPath(db, user, wantedId) {
  const all = submittedOf(db, user);
  const { subjects, subjectId } = pickSubject(db, user, all, wantedId);
  const subject = db.subjects.find((s) => s.id === subjectId);
  const results = topicsOf(all.filter((x) => subjectOf(x) === subjectId));
  const wrong = wrongQuestions(db, user).filter((q) => q.subjectId === subjectId);
  const materials = db.materials.filter(
    (m) => !m.deletedAt && courseTerms.find((c) => c.id === m.courseTermId).subjectName === subject.name,
  );
  const newSets = db.sets.filter((s) => s.kind === 'practice' && s.subjectId === subjectId && !isSetDone(db, user, s));
  // Chủ đề đã đổi tên hoặc đã bỏ vẫn có kết quả cũ, nên xếp thêm vào cuối
  const oldTopics = results.filter((r) => !subject.topics.some((t) => t.name === r.topicName));
  const topics = [...subject.topics, ...oldTopics.map((r) => ({ id: null, name: r.topicName }))].map(({ id, name }, i) => {
    const { correct = 0, total = 0, percent = null } = results.find((r) => r.topicName === name) ?? {};
    const set = newSets.find((s) => latestVersion(s).questions.some((q) => q.topicName === name));
    return {
      topicId: id,
      name,
      position: id && i + 1,
      correct,
      total,
      percent,
      wrongCount: wrong.filter((q) => q.topicName === name).length,
      materials: materials
        .filter((m) => id && m.topicId === id)
        .map((m) => ({ id: m.id, title: m.title, isRead: user.readIds.includes(m.id) })),
      set: set ? { assignmentId: practiceOf(db, set).id, title: set.title } : null,
    };
  });
  topics.sort((a, b) => (a.percent === null) - (b.percent === null) || a.percent - b.percent);
  return {
    subjects,
    subjectId,
    subjectName: subject.name,
    topics,
    answeredCount: topics.reduce((sum, t) => sum + t.total, 0),
    neededCount: MIN_ANSWERS,
  };
}

// Chương hay sai nhất của môn đang học, để nêu ở trang chủ
export function weakestTopic(db, user) {
  const { subjectId, subjectName, topics } = learningPath(db, user);
  const [topic] = topics;
  if (!topic || topic.percent === null || topic.percent >= GOOD_PERCENT) return null;
  const { name, position, correct, total } = topic;
  return { subjectId, subjectName, name, position, correct, total };
}

function progress(db, user, wantedId, days) {
  const all = submittedOf(db, user);
  const { subjects, subjectId } = pickSubject(db, user, all, wantedId);
  const chapters = db.subjects.find((s) => s.id === subjectId).topics.map((t) => t.name);
  const chapterOf = ({ topicName }) => chapters.indexOf(topicName);
  const range = [7, 30, 90].includes(days) ? days : 30;
  const from = new Date(Date.now() - range * DAY).toISOString();
  const list = all.filter((x) => subjectOf(x) === subjectId && x.attempt.submittedAt >= from);
  return {
    subjects,
    subjectId,
    days: range,
    assignmentCount: new Set(list.map((x) => x.assignment.id)).size,
    attemptCount: list.length,
    scores: list.slice(-7).map(({ attempt, assignment }) => ({
      attemptId: attempt.id,
      title: assignment.title,
      score: attempt.score,
      submittedAt: attempt.submittedAt,
    })),
    // Bằng phần trăm thì theo thứ tự chương, giống tab Việc nên làm
    topics: topicsOf(list).sort((a, b) => a.percent - b.percent || chapterOf(a) - chapterOf(b)),
  };
}

function suggest(db, user, body) {
  const { topics, answeredCount } = learningPath(db, user, body.subjectId);
  if (answeredCount < MIN_ANSWERS)
    fail(409, `Cần ít nhất ${MIN_ANSWERS} câu đã xem đáp án để gợi ý. Bạn có ${answeredCount} câu.`);
  useAi(db, user, 'suggest');
  const weak = topics.filter((t) => t.percent !== null && t.percent < GOOD_PERCENT).slice(0, 3);
  const [first, second] = weak;
  const advice = first
    ? [
        `Bạn nên ôn ${first.name} trước, vì mới đúng ${first.percent}% trong ${first.total} câu.`,
        second && `Sau đó xem lại ${second.name} (đúng ${second.percent}%).`,
        'Mỗi ngày bạn đọc một tài liệu rồi luyện 5 câu, cuối tuần làm lại một đề ôn.',
      ]
    : ['Các chương đã học của bạn đều đúng từ 80%. Bạn làm thêm đề khó hơn để giữ phong độ nhé.'];
  return { mock: true, advice: advice.filter(Boolean).join(' '), topics: weak.map(({ topicId, name }) => ({ topicId, name })) };
}

function studentStats(db, user) {
  const all = submittedOf(db, user);
  // Bài chưa được xem kết quả thì không gửi điểm
  const seen = all.filter((x) => x.isVisible);
  const topics = topicsOf(seen);
  const results = [...new Set(all.map((x) => x.assignment.id))].map((id) => {
    const same = all.filter((x) => x.assignment.id === id);
    const { assignment, isVisible } = same[0];
    const best = same.reduce((a, b) => (b.attempt.score > a.attempt.score ? b : a)).attempt;
    return {
      assignmentId: id,
      title: assignment.title,
      kind: assignment.kind,
      attemptId: best.id,
      score: isVisible ? best.score : null,
      attemptCount: same.length,
      submittedAt: same.at(-1).attempt.submittedAt,
      canRetry: assignment.kind === 'practice' && statusOf(assignment) === 'open',
    };
  });
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = Array.from({ length: 7 }, (_, i) => {
    const from = new Date(today);
    from.setDate(from.getDate() - 6 + i);
    const to = new Date(from);
    to.setDate(to.getDate() + 1);
    const inDay = all.filter(({ attempt }) => new Date(attempt.submittedAt) >= from && new Date(attempt.submittedAt) < to);
    return { date: from.toISOString(), count: inDay.reduce((sum, { attempt }) => sum + attempt.questions.length, 0) };
  });
  return {
    course: currentCourse(db, user).course,
    correctCount: topics.reduce((sum, t) => sum + t.correct, 0),
    answeredCount: topics.reduce((sum, t) => sum + t.total, 0),
    average: average(seen.map((x) => x.attempt.score)),
    attemptCount: seen.length,
    results: results.sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)),
    topics,
    days,
  };
}

function teacherStats(db, user) {
  const tests = allAssignments(db).filter((a) => a.teacherId === user.id && a.kind === 'test');
  const submitted = (a) => db.attempts.filter((x) => x.assignmentId === a.id && x.submittedAt);
  const rows = tests
    .filter((a) => a.classId && statusOf(a) !== 'upcoming')
    .map((a) => {
      const members = db.classes.find((c) => c.id === a.classId).members.map((m) => m.userId);
      const done = new Set(
        submitted(a)
          .map((x) => x.studentId)
          .filter((id) => members.includes(id)),
      ).size;
      return { assignmentId: a.id, title: a.title, done, total: members.length };
    });
  const scores = tests.flatMap(submitted).map((x) => x.score);
  const sets = db.sets.filter((s) => s.ownerId === user.id);
  return {
    done: rows.reduce((sum, r) => sum + r.done, 0),
    total: rows.reduce((sum, r) => sum + r.total, 0),
    average: average(scores),
    scoreCount: scores.length,
    publicSetCount: sets.filter((s) => s.kind === 'practice').length,
    setCount: sets.length,
    questionCount: db.questions.filter((q) => q.teacherId === user.id && !q.isDeleted).length,
    tests: rows,
  };
}

export function progressRoutes(db) {
  const reviews = [];
  const subjectName = (id) => db.subjects.find((s) => s.id === id)?.name ?? 'Môn khác';

  return [
    [
      'GET',
      /^\/me\/wrong-questions$/,
      'student',
      ({ user }) =>
        wrongQuestions(db, user).map((q) => ({
          id: q.id,
          subjectId: q.subjectId,
          subjectName: subjectName(q.subjectId),
          topicName: q.topicName,
        })),
    ],
    // Lượt luyện không vào bảng điểm và không giới hạn thời gian
    [
      'POST',
      /^\/me\/review-attempts$/,
      'student',
      ({ user, body }) => {
        const { subjectId, topicName, count } = body;
        if (!Number.isInteger(count) || count < 5 || count > 30)
          fail(400, 'Chọn từ 5 đến 30 câu.', { count: 'Chọn từ 5 đến 30 câu.' });
        const found = wrongQuestions(db, user).filter(
          (q) => (!subjectId || q.subjectId === subjectId) && (!topicName || q.topicName === topicName),
        );
        if (!found.length) fail(409, 'Không còn câu sai nào ở phần này.');
        // Luyện câu sai có hiện đáp án, nên từ đây không gửi bù được nữa
        submittedOf(db, user).filter((x) => x.isVisible).forEach(({ attempt }) => (attempt.answersViewedAt ??= Date.now()));
        const review = { id: db.nextId++, userId: user.id, questions: shuffle(found).slice(0, count), checked: {} };
        reviews.push(review);
        return {
          id: review.id,
          questions: review.questions.map(({ id, type, content, imageUrl, topicName: topic, options }) => ({
            id,
            type,
            content,
            imageUrl,
            topicName: topic,
            options: options.map(({ key, content: text }) => ({ key, content: text })),
          })),
        };
      },
    ],
    // Chấm một câu của lượt luyện. Gửi lại câu đã chấm thì trả về kết quả cũ.
    [
      'POST',
      /^\/attempts\/(\d+)\/questions\/(\d+)\/check$/,
      'student',
      ({ user, params, body }) => {
        const review =
          reviews.find((r) => r.id === Number(params[0]) && r.userId === user.id) ?? fail(404, 'Không tìm thấy lượt luyện.');
        const question = review.questions.find((q) => q.id === Number(params[1])) ?? fail(404, 'Không tìm thấy câu hỏi.');
        if (!review.checked[question.id]) {
          const { selected } = body;
          const isValid =
            Array.isArray(selected) && selected.length > 0 && selected.every((k) => question.options.some((o) => o.key === k));
          if (!isValid) fail(400, 'Bạn hãy chọn đáp án.');
          const isCorrect = isRight(question, selected);
          db.reviewResults.push({ userId: user.id, question, isCorrect, at: new Date().toISOString() });
          const { explanation, sourceUrl, sourceTitle, sourceChecked } = question;
          review.checked[question.id] = {
            isCorrect,
            selected,
            correctKeys: correctKeys(question),
            explanation,
            sourceUrl,
            sourceTitle,
            sourceChecked,
          };
        }
        return review.checked[question.id];
      },
    ],
    ['GET', /^\/me\/learning-path$/, 'student', ({ user, query }) => learningPath(db, user, Number(query.get('subjectId')))],
    [
      'GET',
      /^\/me\/progress$/,
      'student',
      ({ user, query }) => progress(db, user, Number(query.get('subjectId')), Number(query.get('days'))),
    ],
    ['POST', /^\/ai\/study-suggestions$/, 'student', ({ user, body }) => suggest(db, user, body)],
    [
      'GET',
      /^\/me\/profile-stats$/,
      ['teacher', 'student'],
      ({ user }) => (user.role === 'teacher' ? teacherStats(db, user) : studentStats(db, user)),
    ],
  ];
}
