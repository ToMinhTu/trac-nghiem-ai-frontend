// Tiến độ của lớp và nút Nhắc của giáo viên
import { averageOf } from '../src/lib/scores.js';
import { statusOf } from './assignments.js';
import { byName, classMaterials, isMember, submittedOf } from './class-info.js';
import { openedTests, scoreOf } from './class-scores.js';
import { fail } from './fail.js';
import { notifyAgain } from './notifications.js';

const DAY = 24 * 60 * 60 * 1000;

export function classProgressRoutes(db) {
  // Lần nhắc gần nhất: "mã lớp mã sinh viên" -> thời điểm
  const reminded = new Map();
  const findOwn = (id, user) =>
    db.classes.find((c) => c.id === Number(id) && c.teacherId === user.id) ?? fail(404, 'Không tìm thấy lớp.');
  const remindedAt = (group, studentId) => {
    const time = reminded.get(`${group.id} ${studentId}`);
    return time > Date.now() - DAY ? new Date(time).toISOString() : null;
  };

  function progress(group) {
    const tests = openedTests(db, group);
    const materials = classMaterials(db, group);
    return {
      testCount: tests.length,
      materialCount: materials.length,
      rows: group.members.map(({ userId }) => {
        const { id, fullName, studentCode, readIds } = db.users.find((u) => u.id === userId);
        const missing = tests.filter((a) => !submittedOf(db, a, id).length);
        return {
          studentId: id,
          fullName,
          studentCode,
          doneCount: tests.length - missing.length,
          missing: missing.map((a) => ({ assignmentId: a.id, title: a.title, isOpen: statusOf(a) === 'open' })),
          average: averageOf(tests.map((a) => scoreOf(db, a, id).score)),
          readCount: materials.filter((m) => readIds.includes(m.id)).length,
          remindedAt: remindedAt(group, id),
        };
      }).sort(byName),
    };
  }

  return [
    ['GET', /^\/classes\/(\d+)\/progress$/, 'teacher', ({ user, params }) => progress(findOwn(params[0], user))],
    // Thông báo dẫn đến bài đang mở chưa làm, bài nào đóng trước thì nhắc trước
    [
      'POST',
      /^\/classes\/(\d+)\/remind$/,
      'teacher',
      ({ user, params, body }) => {
        const group = findOwn(params[0], user);
        const id = body.studentId;
        if (group.isArchived) fail(409, 'Lớp đã lưu trữ nên không nhắc được.');
        if (!isMember(group, id)) fail(404, 'Sinh viên không còn trong lớp.');
        if (remindedAt(group, id)) fail(409, 'Bạn đã nhắc sinh viên này trong 24 giờ qua.');
        const [test] = openedTests(db, group)
          .filter((a) => statusOf(a) === 'open' && !submittedOf(db, a, id).length)
          .sort((a, b) => a.closesAt.localeCompare(b.closesAt));
        if (test) notifyAgain(db, id, `Giáo viên nhắc bạn làm bài: ${test.title}`, `/tests/${test.id}`);
        else notifyAgain(db, id, `Giáo viên nhắc bạn xem lại bài và tài liệu của lớp ${group.name}`, `/my-classes/${group.id}`);
        reminded.set(`${group.id} ${id}`, Date.now());
        return progress(group);
      },
    ],
  ];
}
