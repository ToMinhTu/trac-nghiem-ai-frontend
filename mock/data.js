import { createUsage } from './ai-usage.js';
import { createQuestions } from './question-data.js';
import { createMaterials } from './material-data.js';
import { CLASS_MEMBERS, createContributions, createSets } from './set-data.js';

// readIds: tài liệu đã học
export const newStudent = {
  role: 'student',
  level: 'university',
  majorId: null,
  studyYear: null,
  school: '',
  studentCode: '',
  readIds: [],
};

const members = (...ids) => ids.map((userId) => ({ userId, joinedAt: '2026-11-20T02:00:00.000Z' }));
// Mã số sinh viên mẫu
const codeOf = (userId) => `21CN${String(100 + userId * 7).padStart(4, '0')}`;

const topics = (from, ...names) => names.map((name, i) => ({ id: from + i, name }));

// Thứ tự chương của môn Công nghệ phần mềm
const CHAPTERS = ['Quy trình', 'Yêu cầu', 'Mô hình hóa', 'Kiểm thử'];

const ago = (hours) => new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();

export function createState() {
  const subjects = [
    { id: 1, name: 'Công nghệ phần mềm', isActive: true, topics: topics(1, 'Kiểm thử', 'Yêu cầu', 'Mô hình hóa', 'Quy trình').sort((a, b) => CHAPTERS.indexOf(a.name) - CHAPTERS.indexOf(b.name)) },
    { id: 2, name: 'Cơ sở dữ liệu', isActive: true, topics: topics(11, 'Khóa và quan hệ', 'Truy vấn SQL') },
    { id: 3, name: 'Mạng máy tính', isActive: false, topics: topics(21, 'Mô hình OSI') },
    {
      id: 4,
      name: 'Giải tích',
      isActive: true,
      topics: topics(31, 'Hàm số', 'Nguyên hàm, tích phân'),
    },
  ];
  const questions = createQuestions(subjects);
  const setData = createSets(questions, subjects);
  return {
    nextId: 100,
    // Mật khẩu bất kỳ đều đăng nhập được
    users: [
      { id: 1, fullName: 'Nguyễn Hoài Nam', email: 'gv@demo.vn', role: 'teacher', practiceCode: 'ONTAP1' },
      {
        ...newStudent,
        id: 2,
        fullName: 'Trần Minh An',
        email: 'sv@demo.vn',
        level: 'university',
        majorId: 9,
        studyYear: 3,
        readIds: [21],
      },
      { id: 3, fullName: 'Quản trị viên', email: 'admin@demo.vn', role: 'admin' },
      { id: 4, fullName: 'Lê Thu Hà', email: 'gv2@demo.vn', role: 'teacher', practiceCode: 'ONCSDL' },
      {
        ...newStudent,
        id: 5,
        fullName: 'Mai Ngọc Trâm',
        email: 'cd@demo.vn',
        level: 'college',
        majorId: 1,
        studyYear: 1,
        readIds: [11],
      },
      { ...newStudent, id: 6, fullName: 'Lý Gia Huy', email: 'sv2@demo.vn', majorId: 9, studyYear: 1, readIds: [21] },
      { ...newStudent, id: 7, fullName: 'Tài khoản thử', email: 'khoa@demo.vn', majorId: 9, studyYear: 1, isLocked: true },
      { ...newStudent, id: 8, fullName: 'Phạm Quốc Bảo', email: 'bao@demo.vn', level: 'university', majorId: 9, studyYear: 3 },
      { ...newStudent, id: 9, fullName: 'Đỗ Khánh Chi', email: 'chi@demo.vn', level: 'university', majorId: 9, studyYear: 3 },
      { ...newStudent, id: 10, fullName: 'Vũ Đức Long', email: 'long@demo.vn', level: 'university', majorId: 9, studyYear: 3 },
      { ...newStudent, id: 11, fullName: 'Hoàng Thu Mai', email: 'mai@demo.vn', level: 'university', majorId: 9, studyYear: 3 },
      { ...newStudent, id: 12, fullName: 'Ngô Tuấn Kiệt', email: 'kiet@demo.vn', level: 'university', majorId: 9, studyYear: 3 },
      { ...newStudent, id: 13, fullName: 'Bùi Hà My', email: 'my@demo.vn', level: 'university', majorId: 9, studyYear: 3 },
      { id: 14, fullName: 'Đặng Minh Tuấn', email: 'tuan@demo.vn', role: 'teacher' },
      { ...newStudent, id: 15, fullName: 'Phan Thảo Vy', email: 'vy@demo.vn', majorId: 9, studyYear: 3 },
      { ...newStudent, id: 16, fullName: 'Tô Hải Đăng', email: 'dang@demo.vn', majorId: 9, studyYear: 3 },
    ].map((user) => ({
      birthYear: user.role === 'teacher' ? 1985 : user.role === 'student' ? 2005 : null,
      ...user,
      // sv2 chưa vào lớp nào nên chưa có mã số
      ...(user.role === 'student' && user.id !== 6 && { studentCode: codeOf(user.id) }),
      isVerified: true,
      createdAt: '2026-11-02T08:00:00.000Z',
    })),
    classes: [
      { id: 1, name: 'CNPM K21 nhóm 2', teacherId: 1, subjectId: 1, joinCode: 'H4TW9X', members: members(...CLASS_MEMBERS) },
      { id: 2, name: 'CSDL K22 nhóm 1', teacherId: 1, subjectId: 2, joinCode: 'P8ZK3R', members: members(5, 8) },
      { id: 3, name: 'Giải tích K24 nhóm 1', teacherId: 4, subjectId: 4, joinCode: 'T5QK8M', members: [] },
      { id: 4, name: 'CNPM K20 nhóm 1', teacherId: 1, subjectId: 1, joinCode: 'B6NA7D', members: [], isArchived: true, termName: 'Học kì 1, 2025-2026' },
    ].map((group) => ({ termName: 'Học kì 1, 2026-2027', isArchived: false, isLocked: false, formerIds: [], ...group })),
    // Yêu cầu vào lớp. Được nhận thì bỏ khỏi danh sách này
    classRequests: [
      { id: 1, classId: 1, userId: 15, code: 'H4TW9X', fullName: 'Phan Thảo Vy', status: 'pending', createdAt: ago(9) },
      { id: 2, classId: 1, userId: 16, code: 'H4TW9X', fullName: 'Tô Hải Đăng', status: 'pending', createdAt: ago(3) },
      {
        id: 3,
        classId: 2,
        userId: 12,
        code: 'P8ZK3R',
        fullName: 'Ngô Tuấn Kiệt',
        status: 'rejected',
        reason: 'Mã số chưa có trong danh sách lớp.',
        createdAt: ago(50),
      },
    ].map((r) => ({ reason: null, ...r, studentCode: codeOf(r.userId) })),
    classPosts: [
      { id: 1, classId: 1, content: 'Tuần này học chương Kiểm thử, ở phòng máy 2.', createdAt: ago(120) },
      { id: 2, classId: 1, content: 'Bài kiểm tra CNPM đã mở. Các bạn xem lại tài liệu trước khi vào bài nhé.', createdAt: ago(20) },
    ],
    classMaterials: [21, 22, 23].map((materialId) => ({ classId: 1, materialId, addedAt: ago(100) })),
    notifications: [
      { userId: 2, title: 'Bài mới: Kiểm tra CNPM', link: '/tests/2', createdAt: '2026-12-27T02:00:00.000Z', isRead: false },
      { userId: 2, title: 'Bài mới: Ôn tập CNPM', link: '/tests/1', createdAt: '2026-12-20T02:00:00.000Z', isRead: true },
      {
        userId: 1,
        title: 'Lê Thu Hà đề xuất thay đổi cho đề Yêu cầu phần mềm',
        link: '/contributions/1',
        createdAt: '2026-12-26T12:00:00.000Z',
        isRead: false,
      },
      {
        userId: 1,
        title: 'Phạm Quốc Bảo đề xuất thay đổi cho đề Yêu cầu phần mềm',
        link: '/contributions/3',
        createdAt: ago(6),
        isRead: false,
      },
      {
        userId: 1,
        title: 'Đóng góp của bạn cho đề Ôn tập SQL cơ bản: từ chối',
        link: '/contributions/2',
        createdAt: '2026-12-23T08:00:00.000Z',
        isRead: true,
      },
      { userId: 1, title: 'Phan Thảo Vy xin vào lớp CNPM K21 nhóm 2', link: '/classes/1?tab=requests', createdAt: ago(9), isRead: true },
      { userId: 1, title: 'Tô Hải Đăng xin vào lớp CNPM K21 nhóm 2', link: '/classes/1?tab=requests', createdAt: ago(3), isRead: true },
    ].map((n, i) => ({ id: i + 1, ...n })),
    subjects,
    settings: { teacherDailyLimit: 20, studentDailyLimit: 20 },
    aiUsage: createUsage(),
    questions,
    materials: createMaterials(),
    images: {},
    // Liên kết xác nhận email: { token, userId, expiresAt }
    emailTokens: [],
    // Số lượt đã dùng, theo mã người dùng và ngày
    aiUsed: {},
    // Kết quả từng câu khi luyện câu sai
    reviewResults: [],
    ...setData,
    contributions: createContributions(setData.sets),
  };
}
