// Môn học theo học kì, tài liệu ôn và tiến độ
import { allAssignments } from './assignments.js';
import { studentView } from './attempts.js';
import { courseTerms } from './courses.js';
import { fail } from './fail.js';
import { isAlwaysOpen } from './snapshot.js';

const WORDS_PER_MINUTE = 180;

const findTerm = (id) => courseTerms.find((c) => c.id === Number(id));
const materialsOf = (db, termId) => db.materials.filter((m) => m.courseTermId === termId && !m.deletedAt);
const setsOf = (db, termId) => db.sets.filter((s) => s.kind === 'practice' && s.courseTermId === termId);
// Các chương của môn trong một học kì, rỗng khi môn chưa có trong danh sách môn học
const topicsOfTerm = (db, term) => db.subjects.find((s) => s.name === term.subjectName)?.topics ?? [];
export const practiceOf = (db, set) => db.assignments.find((a) => a.setId === set.id && isAlwaysOpen(a));

export const isSetDone = (db, user, set) =>
  db.attempts.some((a) => a.assignmentId === practiceOf(db, set).id && a.studentId === user.id && a.submittedAt);

// Đếm tài liệu đã học và đề ôn đã nộp ít nhất một lượt
function progressOf(db, user, terms) {
  const materials = terms.flatMap((t) => materialsOf(db, t.id));
  const sets = terms.flatMap((t) => setsOf(db, t.id));
  return {
    done: materials.filter((m) => user.readIds.includes(m.id)).length + sets.filter((s) => isSetDone(db, user, s)).length,
    total: materials.length + sets.length,
  };
}

const termsOfPlace = ({ level, majorId }) => courseTerms.filter((c) => c.level === level && c.majorId === majorId);

const subjectRow = (db, user, { id, subjectName, kind, studyYear, term }) => ({
  courseTermId: id,
  subjectName,
  kind,
  studyYear,
  term,
  ...progressOf(db, user, [{ id }]),
});

export const homeSubjects = (db, user) =>
  termsOfPlace(user)
    .filter((c) => c.studyYear === user.studyYear)
    .map((c) => subjectRow(db, user, c));

// Môn gợi ý ở trang chủ: môn có tài liệu của năm đang học, không có thì của năm khác. Kèm mục nên học tiếp.
// Với đề ôn, id là mã bài giao để mở thẳng trang vào bài.
export function currentCourse(db, user) {
  const withContent = termsOfPlace(user).filter((c) => progressOf(db, user, [c]).total > 0);
  const term = withContent.find((c) => c.studyYear === user.studyYear) ?? withContent[0];
  if (!term) return { course: null, nextItem: null };
  const course = { courseTermId: term.id, subjectName: term.subjectName, ...progressOf(db, user, [term]) };
  const place = { term: term.term, studyYear: term.studyYear };
  const material = materialsOf(db, term.id).find((m) => !user.readIds.includes(m.id));
  if (material) return { course, nextItem: { type: 'material', id: material.id, title: material.title, ...place } };
  const set = setsOf(db, term.id).find((s) => !isSetDone(db, user, s));
  return { course, nextItem: set ? { type: 'set', id: practiceOf(db, set).id, title: set.title, ...place } : null };
}

function clean(db, body) {
  const text = (key) => String(body[key] ?? '').trim();
  const [title, content, example] = [text('title'), text('body'), text('example')];
  const term = findTerm(body.courseTermId);
  const errors = {
    courseTermId: term ? '' : 'Bạn hãy chọn môn và học kì.',
    topicId:
      !body.topicId || (term && topicsOfTerm(db, term).some((t) => t.id === body.topicId)) ? '' : 'Chương này không thuộc môn đã chọn.',
    title: !title ? 'Nhập tên tài liệu.' : title.length > 200 ? 'Tên tài liệu dài tối đa 200 ký tự.' : '',
    body:
      content.length < 20 ? 'Nội dung cần ít nhất 20 ký tự.' : content.length > 20000 ? 'Nội dung dài tối đa 20.000 ký tự.' : '',
    example: example.length > 1000 ? 'Ví dụ dài tối đa 1.000 ký tự.' : '',
  };
  const found = Object.fromEntries(Object.entries(errors).filter(([, message]) => message));
  if (Object.keys(found).length) fail(400, Object.values(found)[0], found);
  return {
    courseTermId: body.courseTermId,
    topicId: body.topicId || null,
    title,
    body: content,
    example,
    readMinutes: Math.max(1, Math.round(content.split(/\s+/).length / WORDS_PER_MINUTE)),
  };
}

export function learningRoutes(db) {
  const materialRow = (user, m) => ({
    id: m.id,
    title: m.title,
    readMinutes: m.readMinutes,
    isRead: user.readIds?.includes(m.id) ?? false,
  });
  const setRows = (user, sets) => {
    const all = allAssignments(db);
    return sets.map((set) =>
      studentView(
        db,
        all.find((a) => a.id === practiceOf(db, set).id),
        user,
      ),
    );
  };
  const findMaterial = (id) => {
    const material = db.materials.find((m) => m.id === Number(id));
    // Đã xóa thì vẫn cho biết môn, để trang có nút quay về
    if (!material || material.deletedAt)
      fail(404, 'Không tìm thấy tài liệu. Có thể giáo viên đã xóa.', undefined, { courseTermId: material?.courseTermId ?? null });
    return material;
  };
  const ownRow = (m) => ({ id: m.id, title: m.title, readMinutes: m.readMinutes, courseTerm: findTerm(m.courseTermId) });

  return [
    // Các môn của một ngành, kèm tiến độ
    [
      'GET',
      /^\/course-terms$/,
      'student',
      ({ user, query }) => {
        const place = { level: query.get('level'), majorId: Number(query.get('majorId')) };
        return termsOfPlace(place).map((c) => subjectRow(db, user, c));
      },
    ],
    // Các chương của một môn, để giáo viên gắn tài liệu
    [
      'GET',
      /^\/course-terms\/(\d+)\/topics$/,
      'teacher',
      ({ params }) => topicsOfTerm(db, findTerm(params[0]) ?? fail(404, 'Không tìm thấy môn học.')).map(({ id, name }) => ({ id, name })),
    ],
    // Một môn, kèm tài liệu và đề ôn
    [
      'GET',
      /^\/course-terms\/(\d+)$/,
      'student',
      ({ user, params }) => {
        const term = findTerm(params[0]) ?? fail(404, 'Không tìm thấy môn học.');
        return {
          ...term,
          ...progressOf(db, user, [term]),
          materials: materialsOf(db, term.id).map((m) => materialRow(user, m)),
          sets: setRows(user, setsOf(db, term.id)),
        };
      },
    ],
    // Mọi tài liệu và đề ôn công khai, gom theo môn và học kì
    [
      'GET',
      /^\/library$/,
      'student',
      ({ user, query }) => {
        const wanted = (key) => query.get(key) ?? '';
        const search = wanted('search').trim().toLowerCase();
        const matches = (title, term) => `${title} ${term.subjectName}`.toLowerCase().includes(search);
        const inPlace = courseTerms.filter(
          (c) =>
            (!wanted('level') || c.level === wanted('level')) &&
            (!wanted('majorId') || c.majorId === Number(wanted('majorId'))) &&
            materialsOf(db, c.id).length + setsOf(db, c.id).length > 0,
        );
        const groups = inPlace
          .filter(
            (c) => (!wanted('subject') || c.subjectName === wanted('subject')) && (!wanted('term') || c.term === wanted('term')),
          )
          .map((c) => ({
            courseTerm: c,
            materials: wanted('type') === 'set' ? [] : materialsOf(db, c.id).filter((m) => matches(m.title, c)),
            sets: wanted('type') === 'material' ? [] : setsOf(db, c.id).filter((s) => matches(s.title, c)),
          }))
          .filter((g) => g.materials.length + g.sets.length > 0);
        return {
          total: groups.reduce((sum, g) => sum + g.materials.length + g.sets.length, 0),
          // Môn có nội dung trong ngành đang lọc
          subjectNames: [...new Set(inPlace.map((c) => c.subjectName))],
          groups: groups.map((g) => ({
            courseTerm: g.courseTerm,
            materials: g.materials.map((m) => materialRow(user, m)),
            sets: setRows(user, g.sets),
          })),
        };
      },
    ],
    // Tài liệu của tôi, mới đăng đứng trước
    [
      'GET',
      /^\/materials$/,
      'teacher',
      ({ user }) =>
        db.materials
          .filter((m) => m.ownerId === user.id && !m.deletedAt)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          .map(ownRow),
    ],
    [
      'POST',
      /^\/materials$/,
      'teacher',
      ({ user, body }) => {
        const material = {
          ...clean(db, body),
          id: db.nextId++,
          ownerId: user.id,
          createdAt: new Date().toISOString(),
          deletedAt: null,
        };
        db.materials.push(material);
        return ownRow(material);
      },
    ],
    [
      'GET',
      /^\/materials\/(\d+)$/,
      ['teacher', 'student'],
      ({ user, params }) => {
        const material = findMaterial(params[0]);
        const list = materialsOf(db, material.courseTermId);
        const next = list[list.indexOf(material) + 1];
        return {
          ...materialRow(user, material),
          body: material.body,
          example: material.example,
          ownerName: db.users.find((u) => u.id === material.ownerId).fullName,
          courseTerm: findTerm(material.courseTermId),
          next: next ? { id: next.id, title: next.title } : null,
        };
      },
    ],
    [
      'DELETE',
      /^\/materials\/(\d+)$/,
      'teacher',
      ({ user, params }) => {
        const material = findMaterial(params[0]);
        if (material.ownerId !== user.id) fail(404, 'Không tìm thấy tài liệu.');
        material.deletedAt = new Date().toISOString();
        return {};
      },
    ],
    [
      'PUT',
      /^\/materials\/(\d+)\/progress$/,
      'student',
      ({ user, params, body }) => {
        const { id } = findMaterial(params[0]);
        user.readIds = user.readIds.filter((x) => x !== id);
        if (body.isRead) user.readIds.push(id);
        return { isRead: Boolean(body.isRead) };
      },
    ],
  ];
}
