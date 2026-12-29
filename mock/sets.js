import { cleanCode, isCode } from '../src/lib/code.js';
import { checkQuestion, normalizeText } from '../src/lib/question.js';
import { isCodeUsed, allAssignments, statusOf } from './assignments.js';
import { courseTerms } from './courses.js';
import { fail } from './fail.js';
import { notify } from './notifications.js';
import { isAlwaysOpen, isSameQuestion, latestVersion, ratingOf, snapshot } from './snapshot.js';

export const addVersion = (set, questions, note) =>
  set.versions.push({ number: (latestVersion(set)?.number ?? 0) + 1, note, createdAt: new Date().toISOString(), questions });

// Đề công khai không được có câu đang nằm trong bài kiểm tra chưa đóng của cùng giáo viên
export function publicClash(db, teacherId, questions) {
  const texts = questions.map((q) => normalizeText(q.content));
  const isUsed = (q) => texts.includes(normalizeText(q.content));
  const clash = allAssignments(db).filter(
    (a) => a.kind === 'test' && a.teacherId === teacherId && statusOf(a) !== 'closed' && a.questions.some(isUsed),
  );
  if (!clash.length) return '';
  const { content } = clash.flatMap((a) => a.questions).find(isUsed);
  return `Câu "${content}" đang dùng trong bài kiểm tra chưa đóng: ${clash.map((a) => a.title).join(', ')}.`;
}

export function setRoutes(db) {
  const userOf = (id) => db.users.find((u) => u.id === id);
  const subjectName = (id) => db.subjects.find((s) => s.id === id).name;
  const bankQuestion = (id, user) => db.questions.find((q) => q.id === id && q.teacherId === user.id && !q.isDeleted);
  const missing = () => fail(404, 'Không tìm thấy bộ đề.');
  const findOwn = (id, user) => db.sets.find((s) => s.id === Number(id) && s.ownerId === user.id) ?? missing();
  // Xem được: đề của mình, đề được chia sẻ, đề ôn tập công khai
  const findVisible = (id, user) =>
    db.sets.find(
      (s) => s.id === Number(id) && (s.ownerId === user.id || s.sharedWith.includes(user.id) || s.kind === 'practice'),
    ) ?? missing();

  function summary(set) {
    return {
      id: set.id,
      title: set.title,
      kind: set.kind,
      subjectName: subjectName(set.subjectId),
      questionCount: latestVersion(set).questions.length,
      versionNumber: latestVersion(set).number,
      ownerName: userOf(set.ownerId).fullName,
      sourceName: set.sourceName,
      rating: ratingOf(set),
    };
  }

  function detail(set, user) {
    const isOwner = set.ownerId === user.id;
    return {
      ...summary(set),
      isOwner,
      description: set.description,
      subjectId: set.subjectId,
      courseTerm: courseTerms.find((c) => c.id === set.courseTermId) ?? null,
      durationMinutes: set.durationMinutes ?? null,
      classId: set.classId ?? null,
      versions: set.versions.map(({ number, note, createdAt, questions }) => ({
        number,
        note,
        createdAt,
        questionCount: questions.length,
      })),
      // bankQuestion: câu trong ngân hàng nếu đã được sửa sau khi đưa vào bộ đề
      questions: latestVersion(set).questions.map((q) => {
        const current = isOwner && bankQuestion(q.id, user);
        return { ...q, bankQuestion: current && !isSameQuestion(current, q) ? snapshot(current, db.subjects) : null };
      }),
    };
  }

  const clip = (value, max, name, field) => {
    const text = String(value ?? '').trim();
    if (text.length > max) fail(400, `${name} dài tối đa ${max} ký tự.`, { [field]: `${name} dài tối đa ${max} ký tự.` });
    return text;
  };

  // Lấy bản chụp của từng câu. refresh là true, hoặc câu chưa có trong bộ đề, thì chụp mới từ ngân hàng.
  function pickQuestions(items, user, old = []) {
    const list = Array.isArray(items) ? items : [];
    const message = !list.length ? 'Chọn ít nhất 1 câu.' : list.length > 100 ? 'Tối đa 100 câu.' : '';
    if (message) fail(400, message, { questions: message });
    if (new Set(list.map((x) => x.id)).size < list.length)
      fail(400, 'Có câu bị chọn hai lần.', { questions: 'Có câu bị chọn hai lần.' });
    return list.map(({ id, refresh }) => {
      const kept = !refresh && old.find((q) => q.id === id);
      if (kept) return kept;
      const question = bankQuestion(id, user);
      if (question) return snapshot(question, db.subjects);
      const text = `Câu "${db.questions.find((q) => q.id === id)?.content ?? id}" không còn trong ngân hàng. Bạn hãy bỏ câu này.`;
      return fail(400, text, { questions: text });
    });
  }

  // old: bộ đề đang sửa. Môn đã ngừng dùng thì bộ đề cũ vẫn giữ được.
  function clean(body, user, questions, old) {
    const title = clip(body.title, 200, 'Tên bộ đề', 'title');
    const subject = db.subjects.find((s) => s.id === body.subjectId && (s.isActive || s.id === old?.subjectId));
    const kind = body.kind === 'practice' ? 'practice' : 'test';
    const errors = { title: title ? '' : 'Nhập tên bộ đề.', subjectId: subject ? '' : 'Bạn hãy chọn môn học.' };
    if (kind === 'practice') {
      const clash = publicClash(db, user.id, questions);
      errors.kind = !user.practiceCode
        ? 'Bạn chưa có mã ôn tập chung. Hãy đặt mã ở trang Bộ đề trước.'
        : clash && `Chưa công khai được. ${clash}`;
      errors.courseTermId = courseTerms.some((c) => c.id === body.courseTermId) ? '' : 'Bạn hãy chọn môn và học kì.';
      const minutes = body.durationMinutes;
      errors.durationMinutes = Number.isInteger(minutes) && minutes >= 1 && minutes <= 180 ? '' : 'Từ 1 đến 180 phút.';
      errors.classId =
        body.classId && !db.classes.some((c) => c.id === body.classId && c.teacherId === user.id && !c.isArchived)
          ? 'Không tìm thấy lớp.'
          : '';
    }
    const found = Object.fromEntries(Object.entries(errors).filter(([, message]) => message));
    if (Object.keys(found).length) fail(400, Object.values(found)[0], found);
    const data = { title, subjectId: subject.id, kind, description: clip(body.description, 1000, 'Mô tả', 'description') };
    if (kind === 'test') return data;
    return { ...data, courseTermId: body.courseTermId, durationMinutes: body.durationMinutes, classId: body.classId ?? null };
  }

  // Đề ôn tập có đúng một bài mở thường xuyên. Chuyển về đề kiểm tra thì bài đó đóng lại.
  function syncPractice(set) {
    const old = db.assignments.find((a) => a.setId === set.id && isAlwaysOpen(a));
    if (set.kind === 'practice') {
      if (old) old.closesAt = null;
      else
        db.assignments.push({
          id: db.nextId++,
          setId: set.id,
          teacherId: set.ownerId,
          kind: 'practice',
          opensAt: new Date().toISOString(),
          closesAt: null,
          announced: [],
        });
    } else if (old) old.closesAt ??= new Date().toISOString();
  }

  function create(user, data, questions, note) {
    const set = {
      ...data,
      id: db.nextId++,
      ownerId: user.id,
      sourceName: data.sourceName ?? null,
      sharedWith: [],
      ratings: {},
      comments: [],
      versions: [],
    };
    addVersion(set, questions, note);
    db.sets.push(set);
    syncPractice(set);
    return set;
  }

  const shareList = (set) => set.sharedWith.map(userOf).map(({ id, fullName, email }) => ({ id, fullName, email }));

  return [
    // scope: mine là của tôi, shared là được chia sẻ. Mới tạo đứng trước.
    [
      'GET',
      /^\/sets$/,
      'teacher',
      ({ user, query }) => {
        const isShared = query.get('scope') === 'shared';
        const list = db.sets.filter((s) =>
          isShared ? s.sharedWith.includes(user.id) && s.kind === 'test' : s.ownerId === user.id,
        );
        return { practiceCode: user.practiceCode ?? null, items: list.map(summary).reverse() };
      },
    ],
    [
      'PUT',
      /^\/me\/practice-code$/,
      'teacher',
      ({ user, body }) => {
        const code = cleanCode(body.code);
        const message = !isCode(code, 4)
          ? 'Mã gồm 4 đến 20 chữ không dấu, số hoặc dấu gạch ngang.'
          : isCodeUsed(db, code, { userId: user.id })
            ? 'Mã này đã được dùng.'
            : '';
        if (message) fail(400, message, { code: message });
        user.practiceCode = code;
        return { practiceCode: code };
      },
    ],
    // Lấy ngẫu nhiên theo bảng. Thiếu câu ở dòng nào thì báo dòng đó và không lấy câu nào.
    [
      'POST',
      /^\/sets\/pick-questions$/,
      'teacher',
      ({ user, body }) => {
        const picked = [];
        const shortages = [];
        (body.rows ?? []).forEach(({ topicId, difficulty, count }, index) => {
          const isValid = Number.isInteger(count) && count >= 1;
          const pool = db.questions.filter(
            (q) =>
              q.teacherId === user.id &&
              !q.isDeleted &&
              q.subjectId === body.subjectId &&
              q.topicId === topicId &&
              q.difficulty === difficulty &&
              !picked.includes(q),
          );
          if (!isValid) shortages.push({ index, message: 'Nhập số câu từ 1.' });
          else if (pool.length < count) shortages.push({ index, message: `Thiếu ${count - pool.length} câu ở dòng này.` });
          else picked.push(...pool.sort(() => Math.random() - 0.5).slice(0, count));
        });
        if (shortages.length) fail(409, 'Ngân hàng chưa đủ câu.', undefined, { shortages });
        if (!picked.length || picked.length > 100) fail(400, 'Chọn từ 1 đến 100 câu.');
        return { questions: picked.map((q) => snapshot(q, db.subjects)) };
      },
    ],
    ['GET', /^\/sets\/(\d+)$/, 'teacher', ({ user, params }) => detail(findVisible(params[0], user), user)],
    [
      'POST',
      /^\/sets$/,
      'teacher',
      ({ user, body }) => {
        const questions = pickQuestions(body.questions, user);
        return { id: create(user, clean(body, user, questions), questions, 'Bản đầu').id };
      },
    ],
    [
      'PATCH',
      /^\/sets\/(\d+)$/,
      'teacher',
      ({ user, params, body }) => {
        const set = findOwn(params[0], user);
        const old = latestVersion(set);
        if (body.baseVersion !== old.number)
          fail(409, `Bộ đề đã có phiên bản ${old.number} mới hơn, lưu ở cửa sổ khác. Hãy tải lại trang rồi sửa tiếp.`);
        const questions = pickQuestions(body.questions, user, old.questions);
        const data = clean(body, user, questions, set);
        const note = clip(body.note, 200, 'Ghi chú', 'note');
        const isSame =
          questions.length === old.questions.length &&
          questions.every((q, i) => q.id === old.questions[i].id && isSameQuestion(q, old.questions[i]));
        Object.assign(set, data);
        if (!isSame) addVersion(set, questions, note);
        syncPractice(set);
        return { versionNumber: latestVersion(set).number, isNewVersion: !isSame };
      },
    ],
    [
      'GET',
      /^\/sets\/(\d+)\/versions\/(\d+)$/,
      'teacher',
      ({ user, params }) =>
        findVisible(params[0], user).versions.find((v) => v.number === Number(params[1])) ??
        fail(404, 'Không tìm thấy phiên bản.'),
    ],
    // Lưu phiên bản mới từ trang giao bài, khi dùng gợi ý của AI. Câu nào không gửi lại là bỏ khỏi đề.
    // questions: [{ id }] giữ nguyên, hoặc [{ id, fixed: { type, content, options, explanation } }]
    [
      'POST',
      /^\/sets\/(\d+)\/versions$/,
      'teacher',
      ({ user, params, body }) => {
        const set = findOwn(params[0], user);
        const old = latestVersion(set);
        if (body.baseVersion !== old.number) fail(409, `Bộ đề đã có phiên bản ${old.number} mới hơn. Bạn hãy soát lại đề.`);
        const list = Array.isArray(body.questions) ? body.questions : [];
        if (!list.length) fail(409, 'Bộ đề cần còn ít nhất 1 câu.');
        const questions = list.map(({ id, fixed }) => {
          const question = old.questions.find((q) => q.id === id) ?? fail(400, 'Có câu không còn trong bộ đề.');
          if (!fixed) return question;
          const { type, content, options, explanation } = fixed;
          const next = { ...question, type, content, options, explanation };
          const [message] = Object.values(checkQuestion(next));
          if (message) fail(400, message);
          return next;
        });
        addVersion(set, questions, clip(body.note, 200, 'Ghi chú', 'note'));
        // Câu gốc trong ngân hàng cũng được sửa theo
        list.filter((x) => x.fixed).forEach(({ id, fixed }) => {
          const saved = bankQuestion(id, user);
          if (saved) Object.assign(saved, { content: fixed.content, options: fixed.options, explanation: fixed.explanation, updatedAt: new Date().toISOString() });
        });
        return { versionNumber: latestVersion(set).number };
      },
    ],
    [
      'POST',
      /^\/sets\/(\d+)\/restore$/,
      'teacher',
      ({ user, params, body }) => {
        const set = findOwn(params[0], user);
        const version = set.versions.find((v) => v.number === body.number) ?? fail(404, 'Không tìm thấy phiên bản.');
        // Đề công khai thì các câu cũ cũng không được trùng với bài kiểm tra chưa đóng
        if (set.kind === 'practice') clean(set, user, version.questions, set);
        addVersion(set, version.questions, `Khôi phục từ phiên bản ${version.number}`);
        return { versionNumber: latestVersion(set).number };
      },
    ],
    ['GET', /^\/sets\/(\d+)\/shares$/, 'teacher', ({ user, params }) => shareList(findOwn(params[0], user))],
    [
      'POST',
      /^\/sets\/(\d+)\/shares$/,
      'teacher',
      ({ user, params, body }) => {
        const set = findOwn(params[0], user);
        const email = String(body.email ?? '')
          .trim()
          .toLowerCase();
        const teacher = db.users.find((u) => u.email === email && u.role === 'teacher' && u.id !== user.id);
        const message = !teacher
          ? 'Không tìm thấy giáo viên với email này.'
          : set.sharedWith.includes(teacher.id)
            ? 'Giáo viên này đã có trong danh sách.'
            : '';
        if (message) fail(400, message, { email: message });
        set.sharedWith.push(teacher.id);
        notify(db, teacher.id, `${user.fullName} chia sẻ bộ đề ${set.title}`, '/sets?tab=shared');
        return shareList(set);
      },
    ],
    [
      'DELETE',
      /^\/sets\/(\d+)\/shares\/(\d+)$/,
      'teacher',
      ({ user, params }) => {
        const set = findOwn(params[0], user);
        set.sharedWith = set.sharedWith.filter((id) => id !== Number(params[1]));
        return shareList(set);
      },
    ],
    // Chép bộ đề và câu hỏi về tài khoản của mình. Bản sao luôn là đề kiểm tra riêng tư.
    [
      'POST',
      /^\/sets\/(\d+)\/copy$/,
      'teacher',
      ({ user, params }) => {
        const set = findVisible(params[0], user);
        const questions = latestVersion(set).questions.map((q) => {
          const { topicName, ...rest } = structuredClone(q);
          const { topics } = db.subjects.find((s) => s.id === q.subjectId);
          const copy = {
            ...rest,
            id: db.nextId++,
            teacherId: user.id,
            topicId: topics.find((t) => t.name === topicName)?.id ?? topics[0].id,
            source: q.sourceUrl ? 'ai' : 'manual',
            sourceUrl: q.sourceUrl ?? null,
            updatedAt: new Date().toISOString(),
            isDeleted: false,
          };
          db.questions.push(copy);
          return snapshot(copy, db.subjects);
        });
        const { title, description, subjectId } = set;
        return {
          id: create(
            user,
            { title, description, subjectId, kind: 'test', sourceName: userOf(set.ownerId).fullName },
            questions,
            'Sao chép',
          ).id,
        };
      },
    ],
    // Môn và học kì của một ngành, để đặt đề ôn tập đúng chỗ
    [
      'GET',
      /^\/catalog\/course-terms$/,
      'any',
      ({ query }) => {
        const [level, majorId] = [query.get('level'), Number(query.get('majorId'))];
        return courseTerms.filter((c) => c.level === level && c.majorId === majorId);
      },
    ],
  ];
}
