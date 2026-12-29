// Lớp học, phần của giáo viên: tạo lớp, duyệt yêu cầu, thành viên, thông báo, tài liệu, bảng điểm
import { SCORE_STATUS } from '../src/labels.js';
import { averageOf } from '../src/lib/scores.js';
import { statusOf } from './assignments.js';
import {
  assignmentSummary,
  byName,
  classAssignments,
  classMaterials,
  classPosts,
  classSummary,
  isMember,
  pendingRequests,
  submittedOf,
} from './class-info.js';
import { openedTests, scoreOf } from './class-scores.js';
import { dropMember, emailSummary, remindNewMember } from './emails.js';
import { excelFile, fullTime } from './excel-file.js';
import { fail } from './fail.js';
import { notifyAgain } from './notifications.js';
import { isAlwaysOpen } from './snapshot.js';

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function newCode(db) {
  const code = Array.from({ length: 6 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join('');
  const isUsed = db.classes.some((c) => c.joinCode === code) || db.users.some((u) => u.practiceCode === code);
  return isUsed ? newCode(db) : code;
}

// Chữ đã bỏ khoảng trắng hai đầu, báo lỗi tại ô nếu quá ngắn hoặc quá dài
function readText(value, field, name, max, min = 1) {
  const text = String(value ?? '').trim();
  const message = `${name} cần từ ${min} đến ${max.toLocaleString('vi-VN')} ký tự.`;
  if (text.length < min || text.length > max) fail(400, message, { [field]: message });
  return text;
}

export function classRoutes(db) {
  const userOf = (id) => db.users.find((u) => u.id === id);
  const findOwn = (id, user) =>
    db.classes.find((c) => c.id === Number(id) && c.teacherId === user.id) ?? fail(404, 'Không tìm thấy lớp.');
  const tellClass = (group, title, link) => group.members.forEach((m) => notifyAgain(db, m.userId, title, link));

  // Mã lớp và sĩ số chỉ giáo viên của lớp thấy
  const summary = (group) => ({
    ...classSummary(db, group),
    joinCode: group.joinCode,
    isLocked: group.isLocked,
    memberCount: group.members.length,
    pendingCount: pendingRequests(db, group).length,
  });

  function accept(group, request) {
    db.classRequests = db.classRequests.filter((r) => r !== request);
    group.members.push({ userId: request.userId, joinedAt: new Date().toISOString() });
    userOf(request.userId).studentCode = request.studentCode;
    remindNewMember(db, group, request.userId);
    notifyAgain(db, request.userId, `Bạn đã được nhận vào lớp ${group.name}`, `/my-classes/${group.id}`);
  }
  function reject(group, request, reason) {
    Object.assign(request, { status: 'rejected', reason: reason || null });
    notifyAgain(db, request.userId, `Yêu cầu vào lớp ${group.name} chưa được nhận`, '/my-classes');
  }

  const materialRows = (group) =>
    classMaterials(db, group).map(({ id, title }) => ({
      id,
      title,
      readCount: group.members.filter((m) => userOf(m.userId).readIds.includes(id)).length,
    }));

  // Bảng tổng kết chỉ có bài kiểm tra đã mở. Điểm trung bình chỉ tính các bài đã nộp.
  function results(group) {
    const tests = openedTests(db, group);
    // Người đã rời lớp vẫn còn trong bảng nếu từng làm bài
    const former = db.users.filter(
      (u) => !isMember(group, u.id) && group.formerIds.includes(u.id) && tests.some((a) => submittedOf(db, a, u.id).length),
    );
    return {
      assignments: tests.map(({ id, title }) => ({ id, title })),
      rows: [...group.members.map((m) => userOf(m.userId)), ...former]
        .map(({ id, fullName, studentCode, email }) => {
          const scores = tests.map((item) => {
            const { status, score } = scoreOf(db, item, id);
            return { assignmentId: item.id, status, score };
          });
          return {
            studentId: id,
            studentCode,
            fullName,
            email,
            isMember: isMember(group, id),
            results: scores,
            average: averageOf(scores.map((s) => s.score)),
          };
        })
        .sort(byName),
    };
  }

  return [
    [
      'GET',
      /^\/subjects$/,
      'any',
      () => db.subjects.filter((s) => s.isActive).map(({ id, name, topics }) => ({ id, name, topics })),
    ],
    ['GET', /^\/classes$/, 'teacher', ({ user }) => db.classes.filter((c) => c.teacherId === user.id).map(summary)],
    [
      'POST',
      /^\/classes$/,
      'teacher',
      ({ user, body }) => {
        const name = readText(body.name, 'name', 'Tên lớp', 100);
        const termName = readText(body.termName, 'termName', 'Học kì', 60);
        const subject = db.subjects.find((s) => s.id === body.subjectId && s.isActive);
        if (!subject) fail(400, 'Bạn hãy chọn môn học.', { subjectId: 'Bạn hãy chọn môn học.' });
        const group = {
          id: db.nextId++,
          name,
          termName,
          teacherId: user.id,
          subjectId: subject.id,
          joinCode: newCode(db),
          isLocked: false,
          isArchived: false,
          members: [],
          formerIds: [],
        };
        db.classes.unshift(group);
        return summary(group);
      },
    ],
    [
      'GET',
      /^\/classes\/(\d+)$/,
      'teacher',
      ({ user, params }) => {
        const group = findOwn(params[0], user);
        const submittedCount = (a) => group.members.filter((m) => submittedOf(db, a, m.userId).length).length;
        return {
          ...summary(group),
          // Mới giao đứng trước, đề ôn tập công khai đứng cuối
          assignments: classAssignments(db, group)
            .sort((a, b) => isAlwaysOpen(a) - isAlwaysOpen(b) || b.opensAt.localeCompare(a.opensAt))
            .map((a) => ({
            ...assignmentSummary(a),
            submittedCount: submittedCount(a),
            emails: emailSummary(db, a),
          })),
        };
      },
    ],
    [
      'PATCH',
      /^\/classes\/(\d+)$/,
      'teacher',
      ({ user, params, body }) => {
        const group = findOwn(params[0], user);
        if (body.name !== undefined) group.name = readText(body.name, 'name', 'Tên lớp', 100);
        if (typeof body.isLocked === 'boolean') group.isLocked = body.isLocked;
        if (body.isArchived) {
          if (classAssignments(db, group).some((a) => !isAlwaysOpen(a) && statusOf(a) !== 'closed'))
            fail(409, 'Lớp còn bài đang mở hoặc sắp mở. Hãy đóng bài trước.');
          group.isArchived = true;
          pendingRequests(db, group).forEach((r) => reject(group, r, 'Lớp đã lưu trữ.'));
        }
        return summary(group);
      },
    ],
    [
      'POST',
      /^\/classes\/(\d+)\/reset-code$/,
      'teacher',
      ({ user, params }) => {
        const group = findOwn(params[0], user);
        group.joinCode = newCode(db);
        return { joinCode: group.joinCode };
      },
    ],
    // Yêu cầu đang chờ, gửi trước đứng trước
    [
      'GET',
      /^\/classes\/(\d+)\/requests$/,
      'teacher',
      ({ user, params }) =>
        pendingRequests(db, findOwn(params[0], user))
          .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
          .map(({ id, userId, fullName, studentCode, createdAt }) => ({
            id,
            fullName,
            studentCode,
            email: userOf(userId).email,
            createdAt,
          })),
    ],
    // Nhận hoặc từ chối nhiều yêu cầu. notFound là các mã đã được xử lý hoặc sinh viên vừa hủy
    [
      'POST',
      /^\/classes\/(\d+)\/requests\/review$/,
      'teacher',
      ({ user, params, body }) => {
        const group = findOwn(params[0], user);
        const { ids, action } = body;
        if (!Array.isArray(ids) || !ids.length || !['accept', 'reject'].includes(action)) fail(400, 'Dữ liệu không hợp lệ.');
        if (group.isArchived) fail(409, 'Lớp đã lưu trữ nên không nhận thêm sinh viên.');
        const reason = readText(body.reason, 'reason', 'Lý do', 200, 0);
        const found = pendingRequests(db, group).filter((r) => ids.includes(r.id));
        found.forEach((r) => (action === 'accept' ? accept(group, r) : reject(group, r, reason)));
        return {
          accepted: action === 'accept' ? found.length : 0,
          rejected: action === 'reject' ? found.length : 0,
          notFound: ids.filter((id) => !found.some((r) => r.id === id)),
        };
      },
    ],
    [
      'GET',
      /^\/classes\/(\d+)\/members$/,
      'teacher',
      ({ user, params }) => {
        const group = findOwn(params[0], user);
        return group.members.map(({ userId, joinedAt }) => {
          const { fullName, studentCode, email } = userOf(userId);
          return {
            id: userId,
            fullName,
            studentCode,
            email,
            joinedAt,
            submittedCount: classAssignments(db, group).filter((a) => submittedOf(db, a, userId).length).length,
          };
        });
      },
    ],
    [
      'DELETE',
      /^\/classes\/(\d+)\/members\/(\d+)$/,
      'teacher',
      ({ user, params }) => {
        const group = findOwn(params[0], user);
        const id = Number(params[1]);
        if (!isMember(group, id)) fail(404, 'Sinh viên không còn trong lớp.');
        group.members = group.members.filter((m) => m.userId !== id);
        group.formerIds.push(id);
        dropMember(db, group, id);
        return {};
      },
    ],
    // Thông báo của lớp
    ['GET', /^\/classes\/(\d+)\/posts$/, 'teacher', ({ user, params }) => classPosts(db, findOwn(params[0], user))],
    [
      'POST',
      /^\/classes\/(\d+)\/posts$/,
      'teacher',
      ({ user, params, body }) => {
        const group = findOwn(params[0], user);
        const content = readText(body.content, 'content', 'Thông báo', 1000);
        const post = { id: db.nextId++, classId: group.id, content, createdAt: new Date().toISOString() };
        db.classPosts.push(post);
        const short = content.length > 60 ? `${content.slice(0, 60)}...` : content;
        tellClass(group, `${group.name}: ${short}`, `/my-classes/${group.id}?tab=posts`);
        return classPosts(db, group);
      },
    ],
    [
      'DELETE',
      /^\/classes\/(\d+)\/posts\/(\d+)$/,
      'teacher',
      ({ user, params }) => {
        const group = findOwn(params[0], user);
        db.classPosts = db.classPosts.filter((p) => !(p.classId === group.id && p.id === Number(params[1])));
        return classPosts(db, group);
      },
    ],
    // Tài liệu của lớp, chọn từ tài liệu giáo viên đã đăng
    ['GET', /^\/classes\/(\d+)\/materials$/, 'teacher', ({ user, params }) => materialRows(findOwn(params[0], user))],
    [
      'POST',
      /^\/classes\/(\d+)\/materials$/,
      'teacher',
      ({ user, params, body }) => {
        const group = findOwn(params[0], user);
        const material = db.materials.find((m) => m.id === body.materialId && m.ownerId === user.id && !m.deletedAt);
        if (!material) fail(400, 'Bạn hãy chọn một tài liệu.', { materialId: 'Bạn hãy chọn một tài liệu.' });
        if (!db.classMaterials.some((x) => x.classId === group.id && x.materialId === material.id)) {
          db.classMaterials.push({ classId: group.id, materialId: material.id, addedAt: new Date().toISOString() });
          tellClass(group, `${group.name} có tài liệu mới: ${material.title}`, `/materials/${material.id}`);
        }
        return materialRows(group);
      },
    ],
    // Chỉ bỏ khỏi lớp, tài liệu gốc và tiến độ đọc vẫn còn
    [
      'DELETE',
      /^\/classes\/(\d+)\/materials\/(\d+)$/,
      'teacher',
      ({ user, params }) => {
        const group = findOwn(params[0], user);
        db.classMaterials = db.classMaterials.filter((x) => !(x.classId === group.id && x.materialId === Number(params[1])));
        return materialRows(group);
      },
    ],
    ['GET', /^\/classes\/(\d+)\/results$/, 'teacher', ({ user, params }) => results(findOwn(params[0], user))],
    [
      'GET',
      /^\/classes\/(\d+)\/results\/export$/,
      'teacher',
      ({ user, params, query }) => {
        const group = findOwn(params[0], user);
        const { assignments, rows } = results(group);
        return excelFile({
          fileName: query.get('fileName'),
          suggested: `Tổng kết điểm ${group.name}`,
          sheet: 'Tổng kết',
          top: [
            [`Lớp ${group.name}, môn ${classSummary(db, group).subjectName}`],
            [`${group.termName}. Tải lúc ${fullTime(new Date())}`],
          ],
          heads: ['MSSV', 'Họ tên', ...assignments.map((a) => a.title), 'Trung bình', 'Email'],
          rows: rows.map((r) => [
            r.studentCode,
            r.fullName,
            ...r.results.map((x) => x.score ?? SCORE_STATUS[x.status]),
            r.average,
            r.email,
          ]),
        });
      },
    ],
  ];
}
