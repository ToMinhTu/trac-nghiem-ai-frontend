// AI tìm trên mạng và tạo đề, có khung chat. Không gọi mạng thật, câu hỏi lấy từ web-data.js.
import { DIFFICULTY, QUIZ_DIFFICULTY } from '../src/labels.js';
import { quizText } from '../src/lib/courseText.js';
import { answerLetters, normalizeText } from '../src/lib/question.js';
import { MAX_MAKEUP, MIN_MAKEUP, MIN_REVIEWED } from '../src/lib/scores.js';
import { testLock, useAi } from './ai.js';
import { allAssignments, fullAssignment, statusOf } from './assignments.js';
import { studentView } from './attempts.js';
import { classStats } from './class-review.js';
import { courseTerms } from './courses.js';
import { fail } from './fail.js';
import { currentCourse } from './learning.js';
import { pickMakeup } from './makeup.js';
import { topicIdOf } from './questions.js';
import { shuffle } from './shuffle.js';
import { snapshot } from './snapshot.js';
import { plain, understand } from './understand.js';
import { searchSuggestionHtml, UNCHECKED_TOPICS, WEB_PAGES, WEB_QUESTIONS } from './web-data.js';

const MAX_PER_TIME = 20;
const MAX_TOTAL = 30;
const STEP_MS = 800;
const LEVELS = ['easy', 'medium', 'hard'];

// Đổi chỗ các lựa chọn để đáp án đúng không luôn nằm ở A
const webQuestions = Object.entries(WEB_QUESTIONS).flatMap(([subjectId, rows]) =>
  rows.map(([topicName, difficulty, content, texts, explanation], i) => {
    const answer = (i * 3 + 1) % 4;
    const order = [...texts.slice(4 - answer), ...texts.slice(0, 4 - answer)];
    return {
      id: 5000 + subjectId * 1000 + i,
      type: 'single',
      content,
      imageUrl: null,
      explanation,
      difficulty,
      subjectId: Number(subjectId),
      topicName,
      options: order.map((text, k) => ({ key: 'abcd'[k], content: text, isCorrect: k === answer })),
    };
  }),
);
export const webOf = (subjectId) => webQuestions.filter((q) => q.subjectId === subjectId);

const findCourse = (id) => courseTerms.find((c) => c.id === id);

// Câu mẫu của một môn, danh sách rỗng là chưa có dữ liệu mẫu
function poolOf(courseTermId) {
  const { subjectName } = findCourse(courseTermId) ?? {};
  if (subjectName === 'Công nghệ phần mềm') return webOf(1);
  if (subjectName === 'Cơ sở dữ liệu') return webOf(2);
  return [];
}
const topicsOf = (courseTermId) => [...new Set(poolOf(courseTermId).map((q) => q.topicName))];

function pick({ courseTermId, difficulty, topicName }, count, skip) {
  const pool = shuffle(
    poolOf(courseTermId).filter((q) => (!topicName || q.topicName === topicName) && !skip.some((x) => x.id === q.id)),
  );
  const chosen = [];
  const take = (level, n) =>
    chosen.push(...pool.filter((q) => q.difficulty === level && !chosen.includes(q)).slice(0, Math.max(0, n)));
  // Trộn: 40% dễ, 40% trung bình, còn lại khó
  if (difficulty === 'mix') {
    take('easy', Math.ceil(count * 0.4));
    take('medium', Math.round(count * 0.4));
    take('hard', count - chosen.length);
  }
  // Thiếu câu đúng mức thì lấy mức gần nhất
  const order = { easy: LEVELS, mix: LEVELS, medium: ['medium', 'easy', 'hard'], hard: ['hard', 'medium', 'easy'] };
  order[difficulty].forEach((level) => take(level, count - chosen.length));
  return chosen.map((q) => ({
    ...structuredClone(q),
    sourceTitle: WEB_PAGES[q.topicName][0],
    sourceUrl: WEB_PAGES[q.topicName][1],
    sourceChecked: !UNCHECKED_TOPICS.includes(q.topicName),
    isApproved: false,
  }));
}

export function quizSessionRoutes(db) {
  db.quizSessions = [];
  const textOf = (config) => quizText(findCourse(config.courseTermId), config.topicName);
  const reply = (session, content) => session.messages.push({ id: db.nextId++, sender: 'assistant', content });
  const said = (session, content) => session.messages.push({ id: db.nextId++, sender: 'user', content });

  // Đã đủ thời gian của ba bước thì đưa câu vào đề
  function settle(session) {
    if (session.status !== 'running' || Date.now() < session.startedAt + 3 * STEP_MS) return;
    session.status = 'ready';
    session.finish();
  }

  const hasSubmitted = (session) =>
    db.attempts.some((a) => session.assignmentId && a.assignmentId === session.assignmentId && a.submittedAt);
  const seesAnswers = (session, user) => user.role === 'teacher' || (session.isAnswerShown ?? hasSubmitted(session));

  function view(session, user) {
    settle(session);
    const answersVisible = seesAnswers(session, user);
    const { courseTermId, ...config } = session.config;
    const isMakeup = session.kind === 'makeup';
    return {
      mock: true,
      id: session.id,
      status: session.status,
      step: session.status === 'running' ? Math.min(3, 1 + Math.floor((Date.now() - session.startedAt) / STEP_MS)) : null,
      kind: session.kind,
      config: isMakeup ? config : { ...config, courseTerm: findCourse(courseTermId) },
      ...(isMakeup ? { missingCount: session.missingCount } : { searchSuggestionHtml: session.searchSuggestionHtml ?? null }),
      messages: session.messages,
      answersVisible,
      // Chưa bấm Xem đáp án và chưa nộp bài thì không gửi đáp án
      questions: session.questions.map(({ explanation, options, ...q }) => ({
        ...q,
        ...(answersVisible && { explanation }),
        options: options.map(({ key, content, isCorrect }) => ({ key, content, ...(answersVisible && { isCorrect }) })),
      })),
    };
  }

  function findOwn(id, user) {
    const session = db.quizSessions.find((x) => x.id === Number(id) && x.userId === user.id) ?? fail(404, 'Không tìm thấy đề.');
    settle(session);
    return session;
  }
  function checkIdle(session) {
    if (session.status === 'running') fail(409, 'AI đang soạn đề, bạn chờ chút nhé.');
  }
  // Đề đã đổi thì lần làm bài sau phải tạo đề mới
  function edited(session) {
    session.assignmentId = null;
    session.setId = null;
  }

  function generate(session, user, wanted, message, { isAdding = false } = {}) {
    const limited = wanted.count > MAX_PER_TIME;
    const count = Math.min(wanted.count, MAX_PER_TIME);
    const answer = (content) => {
      said(session, message);
      reply(session, content);
    };
    if (count < 1) return answer('Mỗi lần mình tạo được từ 1 đến 20 câu. Bạn nhập lại số câu nhé.');
    const left = MAX_TOTAL - session.questions.length;
    if (isAdding && count > left)
      return answer(
        `Một bộ đề có tối đa ${MAX_TOTAL} câu. Đề đang có ${session.questions.length} câu, ${left ? `bạn thêm được ${left} câu nữa` : 'nên không thêm được nữa'}.`,
      );
    if (!poolOf(wanted.courseTermId).length)
      return answer(
        `Dữ liệu mẫu chưa có câu cho ${textOf(wanted)}. Bạn thử Công nghệ phần mềm hoặc Cơ sở dữ liệu nhé.`,
      );
    useAi(db, user, 'web');
    said(session, message);
    session.config = { ...wanted, count: isAdding ? session.config.count : count };
    session.status = 'running';
    session.startedAt = Date.now();
    session.finish = () => {
      const got = pick(wanted, count, isAdding ? session.questions : []);
      const other = wanted.difficulty === 'mix' ? 0 : got.filter((q) => q.difficulty !== wanted.difficulty).length;
      edited(session);
      session.questions = isAdding ? [...session.questions, ...got] : got;
      if (!isAdding) session.isAnswerShown = null;
      if (!got.length) return reply(session, 'Mình không còn câu mẫu nào khác cho phần này.');
      const { subjectName } = findCourse(wanted.courseTermId);
      session.searchSuggestionHtml = searchSuggestionHtml(
        [...new Set(session.questions.map((q) => `${q.topicName} ${subjectName}`))].slice(0, 3),
      );
      const pages = new Set(got.map((q) => q.sourceUrl)).size;
      const parts = [
        limited && `Mỗi lần mình tạo tối đa ${MAX_PER_TIME} câu.`,
        `Mình đã ${isAdding ? 'thêm' : 'soạn'} ${got.length} câu ${textOf(wanted)}, tham khảo ${pages} trang.`,
        got.length < count && `Còn thiếu ${count - got.length} câu vì dữ liệu mẫu chỉ có ${got.length} câu phù hợp.`,
        other > 0 && `Có ${other} câu ở mức khác vì thiếu câu ${DIFFICULTY[wanted.difficulty].toLowerCase()}.`,
        user.role === 'teacher' ? 'Bạn kiểm tra và duyệt từng câu nhé.' : 'Bạn bấm "Làm bài ngay" để bắt đầu.',
      ];
      return reply(session, parts.filter(Boolean).join(' '));
    };
    return undefined;
  }

  function removeAt(session, index) {
    session.questions.splice(index, 1);
    edited(session);
    reply(session, `Đã bỏ câu ${index + 1}. Bộ đề còn ${session.questions.length} câu.`);
  }

  // Trả về false khi không còn câu khác, lúc đó không tính lượt AI
  function replaceAt(session, user, index, message) {
    const { difficulty, topicId } = session.questions[index];
    const isMakeup = session.kind === 'makeup';
    const [next] = isMakeup
      ? pickMakeup(db, user, baseOf(session.config.assignmentId, user), [topicId], 1, session.questions)
      : pick({ ...session.config, difficulty }, 1, session.questions);
    if (isMakeup && !next) fail(409, 'Không còn câu khác cho phần này.');
    if (next) useAi(db, user, isMakeup ? 'makeup' : 'web');
    if (message) said(session, message);
    if (!next) return reply(session, 'Dữ liệu mẫu không còn câu khác cho phần này.');
    session.questions[index] = next;
    edited(session);
    return reply(session, `Đã đổi câu ${index + 1}.`);
  }

  function explain(session, user, index) {
    const { options, explanation } = session.questions[index];
    if (!seesAnswers(session, user)) return 'Bạn làm bài trước nhé. Nộp bài xong, bạn xem được đáp án và lời giải của từng câu.';
    return `Câu ${index + 1}: đáp án ${answerLetters({ options })}. ${explanation}`;
  }

  function chat(session, user, message, now) {
    const s = plain(message);
    const answer = (content) => {
      said(session, message);
      reply(session, content);
    };
    const total = session.questions.length;
    const remove = /\b(bo|xoa)\b/.test(s);
    const replace = /\b(doi|thay|sinh lai)\b/.test(s);
    const ask = /\b(giai thich|vi sao|tai sao)\b/.test(s);
    if (total && (remove || replace || ask) && /\bcau\b/.test(s)) {
      const number = s.match(/\bcau (?:so |hoi )?(\d+)/);
      if (!number) return answer(`Bạn cho mình biết câu số mấy nhé. Bộ đề hiện có ${total} câu.`);
      const index = Number(number[1]) - 1;
      if (!session.questions[index]) return answer(`Bộ đề hiện có ${total} câu, không có câu ${index + 1}.`);
      if (ask) return answer(explain(session, user, index));
      if (replace) return replaceAt(session, user, index, message);
      said(session, message);
      return removeAt(session, index);
    }

    const { config, hasSubject, hasCount, isRequest, problem } = understand(message, now, user, topicsOf);
    if (problem) return answer(problem);

    const add = total && s.match(/\bthem\s+(?:(\d+)\s*)?ca+u/);
    if (add && config.courseTermId === now.courseTermId) {
      const wanted = {
        ...now,
        count: Number(add[1] ?? 1),
        difficulty: config.difficulty,
        topicName: config.topicName ?? now.topicName,
      };
      return generate(session, user, wanted, message, { isAdding: true });
    }
    // Soạn lại cả đề mà không nói số câu thì giữ số câu đang có
    const count = total && !hasCount && !hasSubject ? Math.min(total, MAX_PER_TIME) : config.count;
    if (total && /\b(kho|de) hon\b/.test(s)) {
      const step = /\bkho hon\b/.test(s) ? 1 : -1;
      const level = now.difficulty === 'mix' ? 1 : LEVELS.indexOf(now.difficulty);
      const difficulty = LEVELS[Math.min(2, Math.max(0, level + step))];
      return generate(session, user, { ...now, count, difficulty }, message);
    }
    if (!isRequest)
      return answer(
        'Mình chỉ hỗ trợ tạo và chỉnh đề. Bạn nhắn môn và số câu nhé, ví dụ "10 câu Công nghệ phần mềm". Khi đã có đề, bạn nhắn được "đổi câu 3", "bỏ câu 2", "thêm 5 câu" hoặc "khó hơn".',
      );
    if (!config.courseTermId) return answer('Bạn cần đề môn nào? Bạn nhắn tên môn nhé.');
    return generate(session, user, { ...config, count }, message);
  }

  // Một yêu cầu: { content } từ khung chat, hoặc { courseTermId, count, difficulty } từ biểu mẫu.
  // Yêu cầu từ khung chat có thể kèm các ô đang chọn, để hiểu câu không nói rõ môn.
  function handle(session, user, body) {
    checkIdle(session);
    const lock = testLock(db, user);
    if (lock) fail(409, 'AI tạm khóa khi bạn đang làm bài kiểm tra.');
    if (body.content !== undefined) {
      const content = String(body.content).trim();
      if (!content || content.length > 500)
        fail(400, 'Yêu cầu dài từ 1 đến 500 ký tự.', { content: 'Yêu cầu dài từ 1 đến 500 ký tự.' });
      const form = { courseTermId: findCourse(body.courseTermId)?.id ?? null, count: 10, difficulty: 'mix', topicName: null };
      return chat(session, user, content, session.config ?? form);
    }
    const { courseTermId, count, difficulty } = body;
    const errors = {
      ...(!findCourse(courseTermId) && { courseTermId: 'Bạn hãy chọn môn.' }),
      ...(!(Number.isInteger(count) && count >= 1 && count <= MAX_PER_TIME) && { count: 'Chọn từ 1 đến 20 câu.' }),
      ...(!QUIZ_DIFFICULTY[difficulty] && { difficulty: 'Độ khó không hợp lệ.' }),
    };
    if (Object.keys(errors).length) fail(400, Object.values(errors)[0], errors);
    const config = { courseTermId, count, difficulty, topicName: null };
    return generate(
      session,
      user,
      config,
      `Tạo ${count} câu ${textOf(config)}, độ khó ${QUIZ_DIFFICULTY[difficulty].toLowerCase()}`,
    );
  }

  // Bài kiểm tra làm căn cứ cho đề ôn bù
  const baseOf = (id, user) =>
    allAssignments(db).find((a) => a.id === id && a.teacherId === user.id && a.kind === 'test') ??
    fail(404, 'Không tìm thấy bài kiểm tra.');

  function startMakeup(user, { assignmentId, topicIds, questionCount }) {
    const base = baseOf(assignmentId, user);
    const { submittedCount, topics } = classStats(db, base);
    if (statusOf(base) === 'upcoming' || submittedCount < MIN_REVIEWED)
      fail(409, `Bài này cần ít nhất ${MIN_REVIEWED} sinh viên nộp để biết lớp yếu phần nào.`);
    if (db.classes.find((c) => c.id === base.classId).isArchived) fail(409, 'Lớp đã lưu trữ nên không giao bài mới được.');
    // Giữ thứ tự phần yếu nhất đứng trước
    const wanted = topics.map((t) => t.topicId).filter((id) => Array.isArray(topicIds) && topicIds.includes(id));
    const errors = {
      ...(!wanted.length && { topicIds: 'Chọn ít nhất một phần.' }),
      ...(!(Number.isInteger(questionCount) && questionCount >= MIN_MAKEUP && questionCount <= MAX_MAKEUP) && {
        questionCount: `Chọn từ ${MIN_MAKEUP} đến ${MAX_MAKEUP} câu.`,
      }),
    };
    if (Object.keys(errors).length) fail(400, Object.values(errors)[0], errors);
    // Không còn câu nào thì báo luôn, không tính lượt AI
    if (!pickMakeup(db, user, base, wanted, 1).length) fail(409, 'Không còn câu mới cho các phần bạn chọn.');
    useAi(db, user, 'makeup');
    const session = {
      id: db.nextId++,
      kind: 'makeup',
      userId: user.id,
      status: 'running',
      startedAt: Date.now(),
      config: { assignmentId: base.id, topicIds: wanted, count: questionCount },
      messages: [],
      questions: [],
      missingCount: 0,
      setId: null,
    };
    session.finish = () => {
      session.questions = pickMakeup(db, user, base, wanted, questionCount);
      session.missingCount = questionCount - session.questions.length;
    };
    db.quizSessions.push(session);
    return session;
  }

  // Đề ôn bù thành một bộ đề riêng tư. Chưa sửa gì mà bấm lại thì dùng bộ đề đã lưu.
  function saveMakeup(session, user) {
    const base = baseOf(session.config.assignmentId, user);
    if (!db.sets.some((s) => s.id === session.setId)) {
      const questions = saveApproved(session, user);
      session.setId = db.nextId++;
      db.sets.push({
        id: session.setId,
        ownerId: user.id,
        kind: 'test',
        title: `Ôn bù: ${base.title}`.slice(0, 200),
        description: 'AI soạn từ phần lớp còn yếu, giáo viên đã duyệt',
        subjectId: questions[0].subjectId,
        courseTermId: null,
        durationMinutes: null,
        classId: null,
        sourceName: null,
        sharedWith: [],
        ratings: {},
        comments: [],
        versions: [{ number: 1, note: 'AI soạn đề ôn bù', createdAt: new Date().toISOString(), questions }],
      });
    }
    return { setId: session.setId, classId: base.classId };
  }

  // Câu đã duyệt vào ngân hàng, câu trùng thì dùng lại câu đang có. Trả về bản chụp của các câu.
  function saveApproved(session, user) {
    const approved = session.questions.filter((q) => q.isApproved);
    if (!approved.length) fail(409, 'Bạn hãy duyệt ít nhất một câu.');
    return approved.map(({ isApproved, origin, topicName, ...q }) => {
      const same = (x) => x.teacherId === user.id && !x.isDeleted && normalizeText(x.content) === normalizeText(q.content);
      let saved = db.questions.find(same);
      if (!saved) {
        saved = {
          ...q,
          id: db.nextId++,
          teacherId: user.id,
          topicId: topicIdOf(db, q.subjectId, topicName),
          source: 'ai',
          updatedAt: new Date().toISOString(),
          isDeleted: false,
        };
        db.questions.push(saved);
      }
      return snapshot(saved, db.subjects);
    });
  }

  function saveToBank(session, user) {
    const questions = saveApproved(session, user);
    const course = findCourse(session.config.courseTermId);
    return {
      draft: {
        title: `${course.subjectName}, ${questions.length} câu`,
        description: 'AI tìm trên mạng và soạn, giáo viên đã duyệt',
        subjectId: questions[0].subjectId,
        courseTerm: course,
        durationMinutes: Math.max(5, Math.ceil(questions.length * 1.5)),
        questions,
      },
    };
  }

  // Đề AI cá nhân: chỉ sinh viên đó thấy, làm nhiều lượt, xem đáp án ngay khi nộp
  function savePersonal(session, user) {
    if (session.assignmentId) return { assignmentId: session.assignmentId };
    if (!session.questions.length) fail(409, 'Bộ đề chưa có câu nào.');
    const createdAt = new Date().toISOString();
    const set = {
      id: db.nextId++,
      ownerId: user.id,
      kind: 'ai_practice',
      title: `Đề AI: ${textOf(session.config)}`,
      description: '',
      subjectId: session.questions[0].subjectId,
      courseTermId: session.config.courseTermId,
      durationMinutes: Math.max(5, Math.ceil(session.questions.length * 1.5)),
      classId: null,
      sourceName: null,
      sharedWith: [],
      ratings: {},
      comments: [],
      versions: [
        { number: 1, note: 'Bản đầu', createdAt, questions: session.questions.map(({ isApproved, ...q }) => structuredClone(q)) },
      ],
    };
    db.sets.push(set);
    session.assignmentId = db.nextId++;
    db.assignments.push({
      id: session.assignmentId,
      setId: set.id,
      teacherId: user.id,
      kind: 'practice',
      opensAt: createdAt,
      closesAt: null,
      announced: [],
    });
    return { assignmentId: session.assignmentId };
  }

  const ROLES = ['teacher', 'student'];
  return [
    // Đề đang soạn gần nhất, môn nên chọn sẵn và các đề AI cá nhân đã tạo
    [
      'GET',
      /^\/ai\/quiz-sessions$/,
      ROLES,
      ({ user }) => {
        const session = db.quizSessions.findLast((x) => x.userId === user.id && x.kind === 'web');
        const suggested =
          user.role === 'teacher'
            ? courseTerms.find((c) => c.subjectName === 'Công nghệ phần mềm')
            : findCourse(currentCourse(db, user).course?.courseTermId);
        const personal = db.assignments.filter((a) =>
          db.sets.some((s) => s.id === a.setId && s.kind === 'ai_practice' && s.ownerId === user.id),
        );
        return {
          mock: true,
          current: session ? view(session, user) : null,
          suggestedCourse: suggested ?? null,
          quizzes: personal.map((a) => studentView(db, fullAssignment(db, a), user)).reverse(),
        };
      },
    ],
    [
      'POST',
      /^\/ai\/quiz-sessions$/,
      ROLES,
      ({ user, body }) => {
        const session = {
          id: db.nextId++,
          kind: 'web',
          userId: user.id,
          status: 'ready',
          config: null,
          messages: [],
          questions: [],
          isAnswerShown: null,
          assignmentId: null,
        };
        handle(session, user, body);
        // AI mới hỏi lại, chưa soạn gì: giữ các ô đang chọn
        session.config ??= {
          courseTermId: findCourse(body.courseTermId)?.id ?? null,
          count: 10,
          difficulty: 'mix',
          topicName: null,
        };
        db.quizSessions.push(session);
        return view(session, user);
      },
    ],
    // Đề ôn bù. Tạo xong thì dùng chung các đường dẫn /ai/quiz-sessions/:id
    [
      'POST',
      /^\/ai\/makeup-sessions$/,
      'teacher',
      ({ user, body }) => {
        const { id, status } = startMakeup(user, body);
        return { background: { id, status } };
      },
    ],
    ['GET', /^\/ai\/quiz-sessions\/(\d+)$/, ROLES, ({ user, params }) => view(findOwn(params[0], user), user)],
    [
      'POST',
      /^\/ai\/quiz-sessions\/(\d+)\/messages$/,
      ROLES,
      ({ user, params, body }) => {
        const session = findOwn(params[0], user);
        if (session.kind === 'makeup') fail(409, 'Đề ôn bù không có khung chat.');
        handle(session, user, body);
        return view(session, user);
      },
    ],
    // Sinh viên bật tắt đáp án, giáo viên duyệt tất cả
    [
      'PATCH',
      /^\/ai\/quiz-sessions\/(\d+)$/,
      ROLES,
      ({ user, params, body }) => {
        const session = findOwn(params[0], user);
        checkIdle(session);
        if (typeof body.answersVisible === 'boolean' && user.role === 'student') {
          // Ẩn lại trước khi nộp bài thì nộp xong vẫn tự hiện
          session.isAnswerShown = body.answersVisible || hasSubmitted(session) ? body.answersVisible : null;
        }
        if (body.approveAll && user.role === 'teacher') {
          session.questions.forEach((q) => (q.isApproved = true));
          session.setId = null;
        }
        return view(session, user);
      },
    ],
    [
      'PATCH',
      /^\/ai\/quiz-sessions\/(\d+)\/questions\/(\d+)$/,
      ROLES,
      ({ user, params, body }) => {
        const session = findOwn(params[0], user);
        checkIdle(session);
        const index = session.questions.findIndex((q) => q.id === Number(params[1]));
        if (index < 0) fail(404, 'Câu này không còn trong đề.');
        if (body.replace) replaceAt(session, user, index);
        else if (user.role === 'teacher') {
          session.questions[index].isApproved = Boolean(body.isApproved);
          session.setId = null;
        }
        return view(session, user);
      },
    ],
    [
      'DELETE',
      /^\/ai\/quiz-sessions\/(\d+)\/questions\/(\d+)$/,
      ROLES,
      ({ user, params }) => {
        const session = findOwn(params[0], user);
        checkIdle(session);
        const index = session.questions.findIndex((q) => q.id === Number(params[1]));
        if (index < 0) fail(404, 'Câu này không còn trong đề.');
        removeAt(session, index);
        return view(session, user);
      },
    ],
    [
      'POST',
      /^\/ai\/quiz-sessions\/(\d+)\/save$/,
      ROLES,
      ({ user, params }) => {
        const session = findOwn(params[0], user);
        checkIdle(session);
        if (session.kind === 'makeup') return saveMakeup(session, user);
        return user.role === 'teacher' ? saveToBank(session, user) : savePersonal(session, user);
      },
    ],
  ];
}
