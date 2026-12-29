import { normalizeText } from '../src/lib/question.js';
import { aiUsage } from './ai-usage.js';
import { fail } from './fail.js';

const PAGE_SIZE = 20;
const MAX_LIMIT = 1000;
const bad = (field, message, status = 400) => fail(status, message, { [field]: message });

// Bản chụp trong API giả lưu tên chủ đề, nên đổi tên thì đổi theo. Bản thật lưu mã chủ đề, không cần bước này.
function renameInSnapshots(db, subjectId, oldName, newName) {
  const snapshots = [
    ...db.sets.flatMap((s) => s.versions.flatMap((v) => v.questions)),
    ...db.attempts.flatMap((a) => a.questions),
    ...db.reviewResults.map((r) => r.question),
  ];
  snapshots.filter((q) => q.subjectId === subjectId && q.topicName === oldName).forEach((q) => (q.topicName = newName));
}

export function adminRoutes(db) {
  const userRow = ({ id, fullName, email, role, createdAt, isLocked }) => ({
    id,
    fullName,
    email,
    role,
    createdAt,
    isLocked: Boolean(isLocked),
  });
  const subjectRow = ({ id, name, isActive, topics }) => ({ id, name, isActive, topics });
  const findSubject = (id) => db.subjects.find((s) => s.id === Number(id)) ?? fail(404, 'Không tìm thấy môn học.');

  // Tên từ 1 đến 100 ký tự, không trùng với mục khác trong danh sách. Không phân biệt chữ hoa và chữ thường.
  function newName(value, list, item, message) {
    const name = String(value ?? '')
      .trim()
      .replace(/\s+/g, ' ');
    if (!name || name.length > 100) bad('name', 'Nhập tên từ 1 đến 100 ký tự.');
    if (list.some((x) => x !== item && normalizeText(x.name) === normalizeText(name))) bad('name', message, 409);
    return name;
  }
  const subjectNameOf = (value, item) => newName(value, db.subjects, item, 'Môn này đã có.');
  const topicNameOf = (value, subject, item) => newName(value, subject.topics, item, 'Chủ đề này đã có trong môn.');

  function searchUsers(query) {
    const wanted = normalizeText(query.get('search') ?? '');
    const role = query.get('role');
    const status = query.get('status');
    const found = db.users
      .filter(
        (u) =>
          (normalizeText(u.fullName).includes(wanted) || u.email.includes(wanted)) &&
          (!role || u.role === role) &&
          (!status || (status === 'locked') === Boolean(u.isLocked)),
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || a.id - b.id);
    const pageCount = Math.max(1, Math.ceil(found.length / PAGE_SIZE));
    const page = Math.min(Math.max(1, Number(query.get('page')) || 1), pageCount);
    return { total: found.length, page, pageCount, items: found.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map(userRow) };
  }

  return [
    ['GET', /^\/admin\/users$/, 'admin', ({ query }) => searchUsers(query)],
    [
      'PATCH',
      /^\/admin\/users\/(\d+)$/,
      'admin',
      ({ user, params, body }) => {
        const target = db.users.find((u) => u.id === Number(params[0])) ?? fail(404, 'Không tìm thấy tài khoản.');
        if (typeof body.isLocked !== 'boolean') fail(400, 'Dữ liệu không hợp lệ.');
        if (target === user) fail(409, 'Bạn không khóa được tài khoản của mình.');
        target.isLocked = body.isLocked;
        return userRow(target);
      },
    ],

    ['GET', /^\/admin\/subjects$/, 'admin', () => db.subjects.map(subjectRow)],
    [
      'POST',
      /^\/admin\/subjects$/,
      'admin',
      ({ body }) => {
        const subject = { id: db.nextId++, name: subjectNameOf(body.name), isActive: true, topics: [] };
        db.subjects.push(subject);
        return subjectRow(subject);
      },
    ],
    [
      'PATCH',
      /^\/admin\/subjects\/(\d+)$/,
      'admin',
      ({ params, body }) => {
        const subject = findSubject(params[0]);
        if (body.name !== undefined) subject.name = subjectNameOf(body.name, subject);
        if (typeof body.isActive === 'boolean') subject.isActive = body.isActive;
        return subjectRow(subject);
      },
    ],
    [
      'POST',
      /^\/admin\/topics$/,
      'admin',
      ({ body }) => {
        const subject = findSubject(body.subjectId);
        const topic = { id: db.nextId++, name: topicNameOf(body.name, subject) };
        subject.topics.push(topic);
        return topic;
      },
    ],
    [
      'PATCH',
      /^\/admin\/topics\/(\d+)$/,
      'admin',
      ({ params, body }) => {
        const isWanted = (t) => t.id === Number(params[0]);
        const subject = db.subjects.find((s) => s.topics.some(isWanted)) ?? fail(404, 'Không tìm thấy chủ đề.');
        const topic = subject.topics.find(isWanted);
        const name = topicNameOf(body.name, subject, topic);
        renameInSnapshots(db, subject.id, topic.name, name);
        topic.name = name;
        return topic;
      },
    ],

    [
      'GET',
      /^\/admin\/ai-usage$/,
      'admin',
      ({ query }) => aiUsage(db, [7, 30].includes(Number(query.get('days'))) ? Number(query.get('days')) : 1),
    ],
    ['GET', /^\/admin\/settings$/, 'admin', () => db.settings],
    [
      'PATCH',
      /^\/admin\/settings$/,
      'admin',
      ({ body }) => {
        const errors = {};
        for (const key of ['teacherDailyLimit', 'studentDailyLimit'])
          if (!Number.isInteger(body[key]) || body[key] < 0 || body[key] > MAX_LIMIT)
            errors[key] = 'Nhập số nguyên từ 0 đến 1.000.';
        if (Object.keys(errors).length) fail(400, Object.values(errors)[0], errors);
        db.settings = { teacherDailyLimit: body.teacherDailyLimit, studentDailyLimit: body.studentDailyLimit };
        return db.settings;
      },
    ],
  ];
}
