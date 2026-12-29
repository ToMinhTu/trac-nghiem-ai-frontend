// API giả, để làm giao diện khi backend chưa có API mới.
//   npm run mock      chạy ở cổng 3000, dùng cùng npm run dev
//   npm run dev:mock  chạy chung trong Vite, chỉ cần một cửa sổ
// Dữ liệu nằm trong bộ nhớ, tắt là mất.
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { catalog, majors } from './catalog.js';
import { createState, newStudent } from './data.js';
import { isMember } from './class-info.js';
import { classRoutes } from './classes.js';
import { dashboard } from './dashboard.js';
import { adminRoutes } from './admin.js';
import { aiRoutes } from './ai.js';
import { assignmentRoutes, runSchedule } from './assignments.js';
import { checkSetRoutes } from './check-set.js';
import { classProgressRoutes } from './class-progress.js';
import { classReviewRoutes } from './class-review.js';
import { attemptRoutes } from './attempts.js';
import { birthYearError } from '../src/lib/birthYear.js';
import { studentCodeError } from '../src/lib/studentCode.js';
import { fail } from './fail.js';
import { emailRoutes, sendVerifyLink } from './email-verify.js';
import { learningRoutes } from './learning.js';
import { myClassRoutes } from './my-classes.js';
import { notificationRoutes } from './notifications.js';
import { progressRoutes } from './progress.js';
import { publicSetRoutes } from './public-sets.js';
import { questionRoutes } from './questions.js';
import { quizSessionRoutes } from './quiz-sessions.js';
import { setRoutes } from './sets.js';

const PORT = 3000;
// Đổi thành 3000 để xem trạng thái đang tải
const DELAY_MS = 150;

function checkPassword(password = '', field = 'password') {
  const message =
    password.length < 8 ? 'Mật khẩu cần ít nhất 8 ký tự.' : Buffer.byteLength(password) > 72 ? 'Mật khẩu quá dài.' : '';
  if (message) fail(400, message, { [field]: message });
}

function checkName(value) {
  const fullName = String(value ?? '').trim();
  const message = 'Họ tên cần từ 1 đến 100 ký tự.';
  if (!fullName || fullName.length > 100) fail(400, message, { fullName: message });
  return fullName;
}

function checkBirthYear(value) {
  const message = birthYearError(value);
  if (message) fail(400, message, { birthYear: message });
  return Number(value);
}

// Bậc học, ngành và năm học của sinh viên
function checkPlace({ level, majorId, studyYear }) {
  if (!majors.some((m) => m.id === majorId && m.level === level))
    fail(400, 'Bạn hãy chọn ngành.', { majorId: 'Bạn hãy chọn ngành.' });
  if (!(studyYear >= 1 && studyYear <= catalog.years[level]))
    fail(400, 'Bạn hãy chọn năm học.', { studyYear: 'Bạn hãy chọn năm học.' });
  return { level, majorId, studyYear };
}

// Hồ sơ để trống mã số được, vì có thể chưa vào lớp nào
function checkStudentCode(value) {
  const code = String(value ?? '')
    .trim()
    .toUpperCase();
  const message = code && studentCodeError(code);
  if (message) fail(400, message, { studentCode: message });
  return code;
}

function checkSchool(value) {
  const school = String(value ?? '').trim();
  if (school.length > 150) fail(400, 'Tên trường dài tối đa 150 ký tự.', { school: 'Tên trường dài tối đa 150 ký tự.' });
  return school;
}

// Trả về người dùng mới, hoặc báo lỗi nếu dữ liệu sai
function checkRegister(body) {
  const fullName = checkName(body.fullName);
  const birthYear = checkBirthYear(body.birthYear);
  const email = String(body.email ?? '')
    .trim()
    .toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) fail(400, 'Email chưa đúng.', { email: 'Email chưa đúng.' });
  checkPassword(body.password);
  const user = { fullName, birthYear, email, password: body.password, createdAt: new Date().toISOString() };
  if (body.role === 'teacher') return { ...user, role: 'teacher' };
  if (body.role !== 'student') fail(400, 'Vai trò không hợp lệ.');
  return { ...user, ...newStudent, ...checkPlace(body) };
}

// Chỉ những phần giao diện cần giữ trong phiên. Năm sinh không nằm trong đó.
const sessionUser = ({ id, fullName, role, level, majorId, studyYear, studentCode }) => ({
  id,
  fullName,
  role,
  level,
  majorId,
  studyYear,
  studentCode,
});

function createApi() {
  const db = createState();
  const session = (user) => ({ token: `mock-${user.id}`, user: sessionUser(user) });
  const profile = (user) => ({
    ...sessionUser(user),
    email: user.email,
    // Chỉ GET /me và PATCH /me trả năm sinh, tức là chỉ chính người đó thấy
    birthYear: user.birthYear ?? null,
    school: user.school,
    createdAt: user.createdAt,
    classes: db.classes
      .filter((c) => !c.isArchived && (c.teacherId === user.id || isMember(c, user.id)))
      .map(({ id, name }) => ({ id, name })),
  });
  // [phương thức, đường dẫn, vai trò, xử lý({ body, user, params })]
  return [
    ...emailRoutes(db),
    ...classRoutes(db),
    ...myClassRoutes(db),
    ...notificationRoutes(db),
    ...questionRoutes(db),
    ...adminRoutes(db),
    ...aiRoutes(db),
    ...checkSetRoutes(db),
    ...classReviewRoutes(db),
    ...classProgressRoutes(db),
    ...quizSessionRoutes(db),
    ...progressRoutes(db),
    ...setRoutes(db),
    ...publicSetRoutes(db),
    ...assignmentRoutes(db),
    ...attemptRoutes(db),
    ...learningRoutes(db),

    ['GET', /^\/catalog$/, null, () => catalog],
    ['GET', /^\/catalog\/majors$/, null, () => majors],

    [
      'POST',
      /^\/auth\/register$/,
      null,
      ({ body }) => {
        const user = checkRegister(body);
        if (db.users.some((u) => u.email === user.email)) {
          fail(409, 'Email đã được sử dụng', { email: 'Email đã được sử dụng' });
        }
        user.id = db.nextId++;
        db.users.push(user);
        sendVerifyLink(db, user);
        return { email: user.email };
      },
    ],
    [
      'POST',
      /^\/auth\/login$/,
      null,
      ({ body }) => {
        const email = String(body.email ?? '')
          .trim()
          .toLowerCase();
        const user = db.users.find((u) => u.email === email);
        // Tài khoản mẫu chưa đặt mật khẩu nên nhận mật khẩu bất kỳ
        if (!user || !body.password || (user.password && user.password !== body.password))
          fail(401, 'Email hoặc mật khẩu không đúng.');
        if (user.isLocked) fail(403, 'Tài khoản đã bị khóa. Bạn hãy liên hệ quản trị viên.');
        if (!user.isVerified)
          fail(403, 'Bạn chưa xác nhận email. Mở liên kết trong thư để dùng tài khoản.', undefined, { needsVerification: true });
        return session(user);
      },
    ],
    // Luôn trả cùng một câu, để không lộ email nào có tài khoản
    [
      'POST',
      /^\/auth\/forgot-password$/,
      null,
      () => {
        console.log('Liên kết đặt lại mật khẩu mẫu: http://localhost:5173/reset-password?token=demo');
        return { message: 'Nếu email có tài khoản, liên kết đặt lại mật khẩu sẽ được gửi đến, có hạn 30 phút.' };
      },
    ],
    [
      'POST',
      /^\/auth\/reset-password$/,
      null,
      ({ body }) => {
        if (body.token !== 'demo') fail(400, 'Liên kết đã hết hạn hoặc đã được dùng.');
        checkPassword(body.password);
        return { message: 'Đã đổi mật khẩu.' };
      },
    ],
    [
      'POST',
      /^\/auth\/change-password$/,
      'any',
      ({ body, user }) => {
        const message = 'Mật khẩu hiện tại không đúng.';
        if (!body.oldPassword || (user.password && user.password !== body.oldPassword))
          fail(400, message, { oldPassword: message });
        checkPassword(body.newPassword, 'newPassword');
        user.password = body.newPassword;
        return session(user);
      },
    ],

    ['GET', /^\/me$/, 'any', ({ user }) => profile(user)],
    [
      'PATCH',
      /^\/me$/,
      'any',
      ({ body, user }) => {
        const change = { fullName: checkName(body.fullName) };
        if (user.role !== 'admin') change.birthYear = checkBirthYear(body.birthYear);
        if (user.role === 'student') Object.assign(change, checkPlace(body), { school: checkSchool(body.school), studentCode: checkStudentCode(body.studentCode) });
        return profile(Object.assign(user, change));
      },
    ],
    ['GET', /^\/me\/dashboard$/, 'any', ({ user, query }) => dashboard(db, user, query.get('mode'))],
  ].map(([method, pattern, role, handle]) => ({
    method,
    pattern,
    handle(request) {
      runSchedule(db);
      const user = db.users.find((u) => `Bearer mock-${u.id}` === request.authorization);
      if (role && !user) fail(401, 'Phiên đăng nhập đã hết hạn');
      if (role && user.isLocked) fail(401, 'Tài khoản đã bị khóa. Bạn hãy liên hệ quản trị viên.');
      if (role && role !== 'any' && ![].concat(role).includes(user.role)) fail(403, 'Bạn không có quyền dùng chức năng này');
      return handle({ ...request, user });
    },
  }));
}

// Nhận JSON, hoặc biểu mẫu có tệp (multipart) với ô tên là file
async function readBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 12 * 1024 * 1024) fail(413, 'Tệp quá lớn.');
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks);
  const type = req.headers['content-type'] ?? '';
  if (!type.startsWith('multipart/form-data')) return { body: size ? JSON.parse(raw) : {} };
  const { file, ...body } = Object.fromEntries(await new Response(raw, { headers: { 'Content-Type': type } }).formData());
  return { body, file: file && { name: file.name, size: file.size, buffer: Buffer.from(await file.arrayBuffer()) } };
}

export function createHandler() {
  const routes = createApi();
  return async (req, res) => {
    let status = 200;
    let data;
    try {
      const { body, file } = await readBody(req);
      await new Promise((resolve) => setTimeout(resolve, DELAY_MS));
      const { pathname, searchParams: query } = new URL(req.url, 'http://localhost');
      const path = pathname.replace(/^\/api/, '');
      const route = routes.find((r) => r.method === req.method && r.pattern.test(path)) ?? fail(404, 'Không tìm thấy đường dẫn');
      data = await route.handle({
        body,
        file,
        params: path.match(route.pattern).slice(1),
        query,
        authorization: req.headers.authorization,
      });
    } catch (err) {
      status = err.status ?? 500;
      if (status === 500) console.error(err);
      data = { message: status === 500 ? 'Lỗi máy chủ' : err.message, fields: err.fields, ...err.extra };
    }
    if (data?.file) {
      res.writeHead(200, {
        'Content-Type': data.file.type,
        ...(data.file.name && { 'Content-Disposition': `attachment; filename="${data.file.name.replace(/[^\x20-\x7e]/g, '_')}"; filename*=UTF-8''${encodeURIComponent(data.file.name)}` }),
      });
      res.end(data.file.content);
      return;
    }
    // Việc chạy nền: đã nhận yêu cầu nhưng chưa xong
    if (data?.background) [status, data] = [202, data.background];
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(data));
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  createServer(createHandler()).listen(PORT, () => console.log(`API giả: http://localhost:${PORT}/api`));
}
