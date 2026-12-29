// Kho đề ôn tập công khai: danh sách, chấm sao, nhận xét, gửi và duyệt đóng góp
import { cleanCode } from '../src/lib/code.js';
import { checkQuestion } from '../src/lib/question.js';
import { CONTRIBUTION_STATUS } from '../src/labels.js';
import { courseTerms } from './courses.js';
import { fail } from './fail.js';
import { notify } from './notifications.js';
import { cleanQuestion, topicIdOf } from './questions.js';
import { addVersion, publicClash } from './sets.js';
import { isAlwaysOpen, isSameQuestion, latestVersion, ratingOf } from './snapshot.js';

// Trang nguồn của câu AI soạn từ trên mạng, giữ lại khi câu được sửa
const sourceOf = ({ sourceUrl, sourceTitle, sourceChecked }) => sourceUrl && { sourceUrl, sourceTitle, sourceChecked };
const setOf = (db, contribution) => db.sets.find((s) => s.id === contribution.setId);
export const pendingFor = (db, user) =>
  db.contributions.filter((c) => c.status === 'pending' && setOf(db, c).ownerId === user.id);

// Đề chỉ có một lượt 5 sao không được đứng đầu
const weighted = ({ count, average }) => ((average ?? 0) * count + 3 * 3.5) / (count + 3);
const SORT = {
  stars: (a, b) => weighted(b.rating) - weighted(a.rating),
  plays: (a, b) => b.playCount - a.playCount,
  new: (a, b) => b.updatedAt.localeCompare(a.updatedAt),
};

export function publicSetRoutes(db) {
  const userOf = (id) => db.users.find((u) => u.id === id);
  const subjectOf = (set) => db.subjects.find((s) => s.id === set.subjectId);
  const practiceOf = (set) => db.assignments.find((a) => a.setId === set.id && isAlwaysOpen(a));
  const submittedOf = (set) => db.attempts.filter((a) => a.assignmentId === practiceOf(set).id && a.submittedAt);
  const findPublic = (id) =>
    db.sets.find((s) => s.id === Number(id) && s.kind === 'practice') ??
    fail(404, 'Không tìm thấy đề ôn tập. Có thể giáo viên đã chuyển đề về riêng tư.');
  const text = (value, max, name, field, isNeeded) => {
    const clean = String(value ?? '').trim();
    const message =
      isNeeded && !clean ? `Nhập ${name}.` : clean.length > max ? `Dài tối đa ${max.toLocaleString('vi-VN')} ký tự.` : '';
    if (message) fail(400, message, { [field]: message });
    return clean;
  };

  // Sinh viên phải nộp ít nhất một lượt mới xem được đáp án và đánh giá
  const hasDone = (set, user) => user.role === 'teacher' || submittedOf(set).some((a) => a.studentId === user.id);
  const canReview = (set, user) => set.ownerId !== user.id && hasDone(set, user);

  const summary = (set) => ({
    id: set.id,
    assignmentId: practiceOf(set).id,
    title: set.title,
    subjectId: set.subjectId,
    courseTerm: courseTerms.find((c) => c.id === set.courseTermId),
    questionCount: latestVersion(set).questions.length,
    ownerName: userOf(set.ownerId).fullName,
    playCount: (set.pastPlays ?? 0) + submittedOf(set).length,
    updatedAt: latestVersion(set).createdAt,
    rating: ratingOf(set),
  });

  const contributionsOf = (set) => db.contributions.filter((c) => c.setId === set.id);

  const commentsOf = (set, user) =>
    set.comments
      .map(({ id, userId, content, createdAt }) => ({
        id,
        authorName: userOf(userId).fullName,
        isOwner: userId === set.ownerId,
        isMine: userId === user.id,
        stars: set.ratings[userId] ?? null,
        content,
        createdAt,
      }))
      .reverse();

  function detail(set, user) {
    const answersVisible = hasDone(set, user);
    const { number, questions } = latestVersion(set);
    return {
      ...summary(set),
      description: set.description,
      versionNumber: number,
      isOwner: set.ownerId === user.id,
      subject: subjectOf(set),
      starCounts: [5, 4, 3, 2, 1].map((stars) => ({
        stars,
        count: Object.values(set.ratings).filter((n) => n === stars).length,
      })),
      myStars: set.ratings[user.id] ?? null,
      canReview: canReview(set, user),
      commentCount: set.comments.length,
      ...(user.role === 'teacher'
        ? { pendingCount: contributionsOf(set).filter((c) => c.status === 'pending').length }
        : { myContributionCount: contributionsOf(set).filter((c) => c.userId === user.id).length }),
      answersVisible,
      questions: questions.map(({ explanation, options, ...q }) =>
        answersVisible
          ? { ...q, explanation, options }
          : { ...q, options: options.map(({ key, content }) => ({ key, content })) },
      ),
    };
  }

  const mustReview = (set, user) => {
    if (set.ownerId === user.id) fail(403, 'Bạn không chấm được đề của mình.');
    if (!hasDone(set, user)) fail(403, 'Làm xong một lượt để đánh giá.');
  };

  // ----- Đóng góp -----
  function contributionView(contribution, user) {
    const set = setOf(db, contribution);
    const { number, questions } = latestVersion(set);
    const { id, note, status, reply, versionNumber, createdAt, userId } = contribution;
    const sender = userOf(userId);
    const canDecide = status === 'pending' && set.ownerId === user.id;
    return {
      id,
      setId: set.id,
      setTitle: set.title,
      set: { isPublic: set.kind === 'practice', versionNumber: number, subject: subjectOf(set) },
      senderName: sender.fullName,
      senderRole: sender.role,
      isMine: userId === user.id,
      canDecide,
      note,
      status,
      reply,
      versionNumber,
      createdAt,
      changes: contribution.changes.map(({ finalQuestion, ...change }) => {
        const index = change.oldQuestion ? questions.findIndex((q) => q.id === change.oldQuestion.id) : -1;
        const current = questions[index];
        return {
          ...change,
          newQuestion: finalQuestion ?? change.newQuestion,
          isAdjusted: Boolean(finalQuestion),
          // Số thứ tự của câu trong đề hiện tại, null là câu mới hoặc câu đã bị bỏ khỏi đề
          number: index >= 0 ? index + 1 : null,
          // Nội dung hiện tại, chỉ gửi cho người duyệt khi câu đã được sửa sau lúc gửi đóng góp
          currentQuestion: canDecide && current && !isSameQuestion(current, change.oldQuestion) ? current : null,
        };
      }),
    };
  }

  function questionOf(input, set, id) {
    const question = cleanQuestion({ ...input, subjectId: set.subjectId });
    const errors = checkQuestion(question);
    const { source, sourceUrl, ...rest } = question;
    return { errors, question: { ...rest, id } };
  }

  const errorOf = (errors, index) =>
    Object.keys(errors).length &&
    fail(400, 'Có câu hỏi chưa đúng.', { changes: 'Có câu hỏi chưa đúng.' }, { errors: [{ index, fields: errors }] });

  function readChanges(list, set, base, user) {
    const changes = Array.isArray(list) ? list : [];
    const bad = (message) => fail(400, message, { changes: message });
    if (!changes.length) bad('Chưa có thay đổi nào.');
    const ids = changes.filter((c) => c.type !== 'add').map((c) => c.questionId);
    if (new Set(ids).size < ids.length) bad('Mỗi câu chỉ có một thay đổi.');
    if (changes.filter((c) => c.type === 'delete').length >= base.questions.length) bad('Bộ đề cần còn ít nhất 1 câu.');
    return changes.map(({ type, questionId, question }, index) => {
      const oldQuestion = type === 'add' ? null : base.questions.find((q) => q.id === questionId);
      if (!['add', 'edit', 'delete'].includes(type) || oldQuestion === undefined) bad('Có câu không còn trong bộ đề.');
      const change = { id: db.nextId++, type, decision: null, oldQuestion, newQuestion: null };
      if (type === 'delete') return change;
      const { errors, question: newQuestion } = questionOf(question, set, questionId ?? null);
      errorOf(errors, index);
      // Sinh viên không tải ảnh lên được, câu sửa giữ ảnh cũ
      if (user.role === 'student') newQuestion.imageUrl = oldQuestion?.imageUrl ?? null;
      return { ...change, newQuestion };
    });
  }

  // Cập nhật ngân hàng của chủ bộ đề, trả về mã câu hỏi
  function saveToBank(set, question) {
    const { topicName, ...data } = question;
    const values = { ...data, topicId: topicIdOf(db, set.subjectId, topicName), updatedAt: new Date().toISOString() };
    if (question.id) {
      const saved = db.questions.find((q) => q.id === question.id && q.teacherId === set.ownerId);
      if (saved) Object.assign(saved, values);
      return question.id;
    }
    const id = db.nextId++;
    db.questions.push({ ...values, id, teacherId: set.ownerId, source: 'manual', sourceUrl: null, isDeleted: false });
    return id;
  }

  function review(contribution, user, body) {
    const set = setOf(db, contribution);
    if (contribution.status !== 'pending') fail(409, 'Đóng góp này đã được duyệt ở cửa sổ khác.');
    if (body.baseVersion !== latestVersion(set).number)
      fail(409, 'Bộ đề vừa có phiên bản mới. Bạn hãy xem lại nội dung hiện tại rồi duyệt tiếp.');
    const reply = text(body.reply, 500, 'phản hồi', 'reply');
    const decisionOf = (change) => (body.decisions ?? []).find((d) => d.id === change.id) ?? {};
    const left = contribution.changes.filter((c) => !['accepted', 'rejected'].includes(decisionOf(c).decision)).length;
    if (left) fail(400, `Còn ${left} thay đổi chưa chọn.`);

    const bad = (message) => fail(400, message, { decisions: message });
    let { questions } = latestVersion(set);
    const decided = contribution.changes.map((change, index) => {
      const { decision, question: input } = decisionOf(change);
      if (decision === 'rejected') return { ...change, decision };
      if (change.oldQuestion && !questions.some((q) => q.id === change.oldQuestion.id)) bad('Có câu không còn trong bộ đề.');
      if (change.type === 'delete' || !input) return { ...change, decision };
      const { errors, question } = questionOf(input, set, change.newQuestion.id);
      errorOf(errors, index);
      return { ...change, decision, finalQuestion: question };
    });
    const accepted = decided.filter((c) => c.decision === 'accepted');
    const changed = [];
    accepted.forEach((c) => {
      let next = c.finalQuestion ?? c.newQuestion;
      if (c.type === 'edit') next = { ...sourceOf(questions.find((q) => q.id === next.id)), ...next };
      changed.push(next);
      if (c.type === 'delete') questions = questions.filter((q) => q.id !== c.oldQuestion.id);
      else if (c.type === 'edit') questions = questions.map((q) => (q.id === next.id ? next : q));
      else questions = [...questions, next];
    });
    if (!questions.length) bad('Bộ đề cần còn ít nhất 1 câu.');
    if (questions.length > 100) bad('Bộ đề có tối đa 100 câu.');
    const clash = accepted.length && set.kind === 'practice' && publicClash(db, set.ownerId, questions);
    if (clash) bad(`Chưa nhận được. ${clash}`);

    if (accepted.length) {
      questions = questions.map((q) => (changed.includes(q) ? { ...q, id: saveToBank(set, q) } : q));
      addVersion(set, questions, `Nhận đóng góp của ${userOf(contribution.userId).fullName}`);
    }
    contribution.changes = decided;
    contribution.reply = reply;
    contribution.status = !accepted.length ? 'rejected' : accepted.length < decided.length ? 'partial' : 'accepted';
    contribution.versionNumber = accepted.length ? latestVersion(set).number : null;
    const result = CONTRIBUTION_STATUS[contribution.status].toLowerCase();
    notify(db, contribution.userId, `Đóng góp của bạn cho đề ${set.title}: ${result}`, `/contributions/${contribution.id}`);
    return contributionView(contribution, user);
  }

  // Người gửi, chủ bộ đề, và mọi giáo viên khi đề còn công khai. Sinh viên chỉ mở được đóng góp của mình.
  const findContribution = (id, user) =>
    db.contributions.find((c) => {
      const set = setOf(db, c);
      return c.id === Number(id) && (c.userId === user.id || (user.role === 'teacher' && (set.ownerId === user.id || set.kind === 'practice')));
    }) ?? fail(404, 'Không tìm thấy đóng góp.');

  return [
    [
      'GET',
      /^\/public-sets$/,
      ['teacher', 'student'],
      ({ query }) => {
        const wanted = (key) => query.get(key) ?? '';
        const code = cleanCode(wanted('code'));
        const owner = code && db.users.find((u) => u.practiceCode === code);
        if (code && !owner) fail(404, 'Không tìm thấy đề với mã này. Bạn kiểm tra lại từng ký tự nhé.');
        const all = db.sets.filter((s) => s.kind === 'practice' && (!owner || s.ownerId === owner.id)).map(summary);
        const search = wanted('search').trim().toLowerCase();
        const stars = wanted('stars');
        const items = all.filter(
          (s) =>
            s.title.toLowerCase().includes(search) &&
            (!wanted('subjectId') || String(s.subjectId) === wanted('subjectId')) &&
            (!stars || (stars === 'none' ? !s.rating.count : s.rating.average >= Number(stars))),
        );
        return {
          total: all.length,
          ownerName: owner ? owner.fullName : null,
          subjects: db.subjects.filter((x) => all.some((s) => s.subjectId === x.id)).map(({ id, name }) => ({ id, name })),
          items: items.sort(SORT[wanted('sort')] ?? SORT.stars),
        };
      },
    ],
    ['GET', /^\/public-sets\/(\d+)$/, ['teacher', 'student'], ({ user, params }) => detail(findPublic(params[0]), user)],
    // Chấm lại thì thay số sao cũ, mỗi người chỉ có một lượt chấm
    [
      'PUT',
      /^\/sets\/(\d+)\/rating$/,
      ['teacher', 'student'],
      ({ user, params, body }) => {
        const set = findPublic(params[0]);
        mustReview(set, user);
        if (![1, 2, 3, 4, 5].includes(body.stars)) fail(400, 'Chọn từ 1 đến 5 sao.');
        set.ratings[user.id] = body.stars;
        return { myStars: body.stars, rating: ratingOf(set) };
      },
    ],
    ['GET', /^\/sets\/(\d+)\/comments$/, ['teacher', 'student'], ({ user, params }) => commentsOf(findPublic(params[0]), user)],
    [
      'POST',
      /^\/sets\/(\d+)\/comments$/,
      ['teacher', 'student'],
      ({ user, params, body }) => {
        const set = findPublic(params[0]);
        // Chủ bộ đề không chấm sao nhưng trả lời được
        if (set.ownerId !== user.id) mustReview(set, user);
        const content = text(body.content, 1000, 'nội dung nhận xét', 'content', true);
        set.comments.push({ id: db.nextId++, userId: user.id, content, createdAt: new Date().toISOString() });
        return commentsOf(set, user);
      },
    ],
    [
      'DELETE',
      /^\/sets\/(\d+)\/comments\/(\d+)$/,
      ['teacher', 'student'],
      ({ user, params }) => {
        const set = findPublic(params[0]);
        const comment = set.comments.find((c) => c.id === Number(params[1]) && c.userId === user.id);
        if (!comment) fail(404, 'Không tìm thấy nhận xét.');
        set.comments = set.comments.filter((c) => c !== comment);
        return commentsOf(set, user);
      },
    ],
    [
      'POST',
      /^\/sets\/(\d+)\/contributions$/,
      ['teacher', 'student'],
      ({ user, params, body }) => {
        const set = findPublic(params[0]);
        if (set.ownerId === user.id) fail(403, 'Bạn chỉ đề xuất cho đề công khai của giáo viên khác.');
        if (!hasDone(set, user)) fail(403, 'Nộp ít nhất một lượt của đề này rồi bạn đề xuất sửa được.');
        const base = set.versions.find((v) => v.number === body.baseVersion) ?? fail(400, 'Không tìm thấy phiên bản.');
        const changes = readChanges(body.changes, set, base, user);
        const note = text(body.note, 500, 'lý do', 'note', true);
        const contribution = {
          id: db.nextId++,
          setId: set.id,
          userId: user.id,
          baseVersion: base.number,
          note,
          status: 'pending',
          reply: '',
          versionNumber: null,
          createdAt: new Date().toISOString(),
          changes,
        };
        db.contributions.push(contribution);
        notify(db, set.ownerId, `${user.fullName} đề xuất thay đổi cho đề ${set.title}`, `/contributions/${contribution.id}`);
        return { id: contribution.id };
      },
    ],
    // scope: in là gửi đến tôi, out là tôi đã gửi. setId: mọi đóng góp của một đề công khai.
    // Sinh viên chỉ nhận đóng góp của mình. Chờ duyệt đứng trước.
    [
      'GET',
      /^\/contributions$/,
      ['teacher', 'student'],
      ({ user, query }) => {
        const setId = query.get('setId');
        if (setId) findPublic(setId);
        return db.contributions
          .filter((c) => {
            if (user.role === 'student') return c.userId === user.id && (!setId || c.setId === Number(setId));
            if (setId) return c.setId === Number(setId);
            return query.get('scope') === 'out' ? c.userId === user.id : setOf(db, c).ownerId === user.id;
          })
          .map((c) => contributionView(c, user))
          .sort((a, b) => (b.status === 'pending') - (a.status === 'pending') || b.createdAt.localeCompare(a.createdAt));
      },
    ],
    [
      'GET',
      /^\/contributions\/(\d+)$/,
      ['teacher', 'student'],
      ({ user, params }) => contributionView(findContribution(params[0], user), user),
    ],
    [
      'POST',
      /^\/contributions\/(\d+)\/review$/,
      'teacher',
      ({ user, params, body }) => {
        const contribution = findContribution(params[0], user);
        if (setOf(db, contribution).ownerId !== user.id) fail(404, 'Không tìm thấy đóng góp.');
        return review(contribution, user, body);
      },
    ],
  ];
}
