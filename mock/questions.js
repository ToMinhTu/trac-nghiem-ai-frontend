import { answerLetters, checkQuestion, LETTERS, normalizeText } from '../src/lib/question.js';
import { DIFFICULTY, QUESTION_TYPE } from '../src/labels.js';
import { fail } from './fail.js';
import { latestVersion } from './snapshot.js';
import { readXlsx, writeXlsx, XLSX_TYPE } from './xlsx.js';

const COLUMNS = [
  'Môn',
  'Chủ đề',
  'Loại câu',
  'Độ khó',
  'Nội dung',
  ...LETTERS.map((l) => `Lựa chọn ${l}`),
  'Đáp án đúng',
  'Lời giải',
];
const EXAMPLE = [
  'Công nghệ phần mềm',
  'Kiểm thử',
  'Một đáp án',
  'Dễ',
  'Câu ví dụ, bạn xóa dòng này: 1 + 1 bằng mấy?',
  '1',
  '2',
  '3',
  '4',
  '',
  '',
  'B',
  'Lời giải có thể để trống.',
];
const MAX_ROWS = 500;

const excel = (name, rows) => ({ file: { name, type: XLSX_TYPE, content: writeXlsx([COLUMNS, ...rows]) } });
const keyOf = (labels, text) => Object.keys(labels).find((key) => normalizeText(labels[key]) === normalizeText(text));

export function cleanQuestion(body) {
  const text = (value) => String(value ?? '');
  return {
    type: body.type,
    content: text(body.content).trim(),
    subjectId: body.subjectId,
    topicName: text(body.topicName).trim(),
    difficulty: body.difficulty,
    explanation: text(body.explanation).trim(),
    imageUrl: body.imageUrl ?? null,
    source: body.source,
    sourceUrl: body.sourceUrl ?? null,
    options: (Array.isArray(body.options) ? body.options : []).map((o, i) => ({
      key: 'abcdef'[i],
      content: text(o.content).trim(),
      isCorrect: Boolean(o.isCorrect),
    })),
  };
}

// Chủ đề chưa có thì tạo mới trong môn
export function topicIdOf(db, subjectId, name) {
  const { topics } = db.subjects.find((s) => s.id === subjectId);
  let topic = topics.find((t) => normalizeText(t.name) === normalizeText(name));
  if (!topic) topics.push((topic = { id: db.nextId++, name: name.trim() }));
  return topic.id;
}

export function questionRoutes(db) {
  const bankOf = (user) => db.questions.filter((q) => q.teacherId === user.id && !q.isDeleted);
  const subjectOf = (id) => db.subjects.find((s) => s.id === id);
  const findOwn = (id, user) => bankOf(user).find((q) => q.id === Number(id)) ?? fail(404, 'Không tìm thấy câu hỏi.');
  const findSame = (user, content, exceptId) =>
    bankOf(user).find((q) => q.id !== exceptId && normalizeText(q.content) === normalizeText(content));

  function view({ teacherId, isDeleted, ...q }) {
    const subject = subjectOf(q.subjectId);
    return { ...q, subjectName: subject.name, topicName: subject.topics.find((t) => t.id === q.topicId).name };
  }

  function errorsOf(question) {
    const errors = checkQuestion(question);
    if (!QUESTION_TYPE[question.type]) errors.type = 'Loại câu không hợp lệ.';
    if (!DIFFICULTY[question.difficulty]) errors.difficulty = 'Độ khó không hợp lệ.';
    if (!errors.subjectId && !subjectOf(question.subjectId)?.isActive) errors.subjectId = 'Không có môn học này.';
    return errors;
  }

  const store = (question, rest) => {
    const { topicName, ...data } = question;
    return { ...data, topicId: topicIdOf(db, question.subjectId, topicName), updatedAt: new Date().toISOString(), ...rest };
  };
  const add = (user, question) => {
    const saved = store(question, { id: db.nextId++, teacherId: user.id, isDeleted: false });
    db.questions.push(saved);
    return saved.id;
  };

  function search(user, query) {
    const wanted = normalizeText(query.get('search') ?? '');
    return bankOf(user)
      .filter(
        (q) =>
          ['subjectId', 'topicId', 'difficulty', 'type', 'source'].every(
            (key) => !query.get(key) || String(q[key]) === query.get(key),
          ) &&
          (!wanted || normalizeText(q.content).includes(wanted)),
      )
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || b.id - a.id);
  }

  // Đọc tệp Excel thành từng dòng kèm trạng thái
  function readImport(user, file) {
    if (!file) fail(400, 'Bạn hãy chọn tệp.');
    if (file.size > 5 * 1024 * 1024) fail(400, 'Tệp lớn quá 5 MB.');
    let rows;
    try {
      rows = readXlsx(file.buffer);
    } catch {
      fail(400, 'Không đọc được tệp. Bạn hãy dùng tệp XLSX theo mẫu.');
    }
    const [head, ...lines] = rows;
    if (!head || COLUMNS.some((name, i) => normalizeText(head.cells[i] ?? '') !== normalizeText(name)))
      fail(400, 'Tệp không đúng mẫu. Bạn hãy tải tệp mẫu rồi điền lại.');
    if (!lines.length) fail(400, 'Tệp chưa có câu hỏi nào.');
    if (lines.length > MAX_ROWS) fail(400, `Tệp có ${lines.length} dòng, tối đa ${MAX_ROWS} dòng.`);

    const seen = new Set();
    return lines.map(({ row, cells }) => {
      const [subjectName = '', topicName = '', type = '', difficulty = '', content = ''] = cells;
      const answers = (cells[11] ?? '')
        .toUpperCase()
        .split(/[\s,;]+/)
        .filter(Boolean);
      const texts = cells.slice(5, 11);
      while (texts.length && !texts.at(-1)) texts.pop();
      const question = cleanQuestion({
        type: keyOf(QUESTION_TYPE, type),
        difficulty: keyOf(DIFFICULTY, difficulty),
        content,
        topicName,
        subjectId: db.subjects.find((s) => normalizeText(s.name) === normalizeText(subjectName))?.id,
        explanation: cells[12],
        source: 'import',
        options: texts.map((text, i) => ({ content: text, isCorrect: answers.includes(LETTERS[i]) })),
      });
      const errors = errorsOf(question);
      if (!question.subjectId || errors.subjectId) errors.subjectId = `Không có môn "${subjectName}".`;
      if (answers.some((a) => !LETTERS.slice(0, texts.length).includes(a)))
        errors.options ??= 'Đáp án đúng không khớp với lựa chọn nào.';
      const messages = Object.values(errors);
      const isSame = seen.has(normalizeText(content)) || Boolean(findSame(user, content));
      seen.add(normalizeText(content));
      return { row, question, status: messages.length ? 'error' : isSame ? 'duplicate' : 'ok', message: messages.join(' ') };
    });
  }

  const usedBy = (user, ids) =>
    db.sets
      .filter((s) => s.ownerId === user.id && latestVersion(s).questions.some((q) => ids.includes(q.id)))
      .map((s) => s.title);

  return [
    [
      'GET',
      /^\/questions$/,
      'teacher',
      ({ user, query }) => {
        const found = search(user, query);
        const pageSize = Math.min(Number(query.get('pageSize')) || 20, 500);
        const pageCount = Math.max(1, Math.ceil(found.length / pageSize));
        const page = Math.min(Math.max(1, Number(query.get('page')) || 1), pageCount);
        return { total: found.length, page, pageCount, items: found.slice((page - 1) * pageSize, page * pageSize).map(view) };
      },
    ],
    ['GET', /^\/questions\/(\d+)$/, 'teacher', ({ user, params }) => view(findOwn(params[0], user))],
    // Lưu một hoặc nhiều câu. Có một câu sai thì không lưu câu nào.
    [
      'POST',
      /^\/questions$/,
      'teacher',
      ({ user, body }) => {
        const questions = (body.questions ?? []).map((q) => cleanQuestion({ ...q, source: q.source === 'ai' ? 'ai' : 'manual' }));
        if (!questions.length) fail(400, 'Chưa có câu hỏi nào.');
        const errors = questions.map((q, index) => ({ index, fields: errorsOf(q) })).filter((e) => Object.keys(e.fields).length);
        if (errors.length) fail(400, 'Có câu hỏi chưa đúng.', errors[0].fields, { errors });
        const duplicates = questions
          .map((q, index) => ({
            index,
            content: (
              findSame(user, q.content) ??
              questions.slice(0, index).find((x) => normalizeText(x.content) === normalizeText(q.content))
            )?.content,
          }))
          .filter((d) => d.content);
        if (duplicates.length && !body.allowDuplicates) fail(409, 'Câu này đã có trong ngân hàng.', undefined, { duplicates });
        return { ids: questions.map((q) => add(user, q)) };
      },
    ],
    [
      'PUT',
      /^\/questions\/(\d+)$/,
      'teacher',
      ({ user, params, body }) => {
        const old = findOwn(params[0], user);
        const question = cleanQuestion({ ...body, source: old.source, sourceUrl: old.sourceUrl });
        const fields = errorsOf(question);
        if (Object.keys(fields).length) fail(400, 'Câu hỏi chưa đúng.', fields);
        const same = findSame(user, question.content, old.id);
        if (same && !body.allowDuplicates)
          fail(409, 'Câu này đã có trong ngân hàng.', undefined, { duplicates: [{ index: 0, content: same.content }] });
        return view(Object.assign(old, store(question)));
      },
    ],
    ['POST', /^\/questions\/usage$/, 'teacher', ({ user, body }) => ({ setTitles: usedBy(user, body.ids ?? []) })],
    // Chỉ ẩn khỏi ngân hàng, đề đã tạo vẫn giữ đủ câu
    [
      'POST',
      /^\/questions\/delete$/,
      'teacher',
      ({ user, body }) => {
        const found = bankOf(user).filter((q) => body.ids?.includes(q.id));
        found.forEach((q) => {
          q.isDeleted = true;
        });
        return { deletedCount: found.length };
      },
    ],
    [
      'POST',
      /^\/questions\/images$/,
      'teacher',
      ({ file }) => {
        if (!file) fail(400, 'Bạn hãy chọn ảnh.');
        if (file.size > 2 * 1024 * 1024) fail(400, 'Ảnh lớn quá 2 MB.');
        const type =
          file.buffer.subarray(0, 3).toString('hex') === 'ffd8ff'
            ? 'image/jpeg'
            : file.buffer.subarray(1, 4).toString() === 'PNG'
              ? 'image/png'
              : fail(400, 'Chỉ nhận ảnh JPG hoặc PNG.');
        const id = db.nextId++;
        db.images[id] = { type, content: file.buffer };
        return { imageUrl: `/api/images/${id}` };
      },
    ],
    ['GET', /^\/images\/(\d+)$/, null, ({ params }) => ({ file: db.images[params[0]] ?? fail(404, 'Không tìm thấy ảnh.') })],

    ['GET', /^\/questions\/template$/, 'teacher', () => excel('mau-cau-hoi.xlsx', [EXAMPLE])],
    [
      'GET',
      /^\/questions\/export$/,
      'teacher',
      ({ user, query }) =>
        excel(
          'cau-hoi.xlsx',
          search(user, query)
            .map(view)
            .map((q) => [
              q.subjectName,
              q.topicName,
              QUESTION_TYPE[q.type],
              DIFFICULTY[q.difficulty],
              q.content,
              ...LETTERS.map((_, i) => q.options[i]?.content ?? ''),
              answerLetters(q),
              q.explanation,
            ]),
        ),
    ],
    [
      'POST',
      /^\/questions\/import\/preview$/,
      'teacher',
      ({ user, file }) => {
        const rows = readImport(user, file);
        return {
          rows: rows.map(({ row, question, status, message }) => ({
            row,
            content: question.content,
            answer: answerLetters(question),
            status,
            message,
          })),
        };
      },
    ],
    [
      'POST',
      /^\/questions\/import$/,
      'teacher',
      ({ user, file, body }) => {
        const rows = readImport(user, file);
        if (rows.some((r) => r.status === 'error')) fail(400, 'Tệp còn dòng lỗi, chưa có câu nào được lưu.');
        const wanted = rows.filter((r) => r.status === 'ok' || body.skipDuplicates !== 'true');
        // Dòng đầu trong tệp nằm trên cùng ở ngân hàng
        [...wanted].reverse().forEach((r) => add(user, r.question));
        return { savedCount: wanted.length, skippedCount: rows.length - wanted.length };
      },
    ],
  ];
}
