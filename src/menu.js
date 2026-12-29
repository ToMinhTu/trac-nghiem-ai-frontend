// Menu của từng vai trò. children: trang con vẫn làm sáng mục cha.
const HOME = { to: '/', icon: 'home', label: 'Trang chủ', short: 'Trang chủ' };
const PROFILE = { to: '/profile', icon: 'profile', label: 'Hồ sơ', short: 'Hồ sơ', hideOnPhone: true };
const CLASSES = { to: '/classes', icon: 'classes', label: 'Lớp học', short: 'Lớp' };
const MY_CLASSES = { to: '/my-classes', icon: 'classes', label: 'Lớp của tôi', short: 'Lớp' };

const MENU = {
  teacher: [
    HOME,
    CLASSES,
    { to: '/questions', icon: 'question', label: 'Câu hỏi', short: 'Câu hỏi' },
    { to: '/generate', icon: 'spark', label: 'Sinh bằng AI', short: 'AI', children: ['/ai-quiz'] },
    { to: '/sets', icon: 'book', label: 'Bộ đề', short: 'Bộ đề' },
    { to: '/assignments', icon: 'clipboard', label: 'Bài giao', short: 'Bài giao' },
    { to: '/public-sets', icon: 'globe', label: 'Kho ôn tập', short: 'Kho đề', children: ['/contributions', '/materials', '/my-materials'] },
    PROFILE,
  ],
  admin: [HOME, { to: '/admin', icon: 'sliders', label: 'Quản trị', short: 'Quản trị' }, PROFILE],
  practice: [
    HOME,
    { to: '/library', icon: 'library', label: 'Tất cả tài liệu ôn', short: 'Tài liệu', children: ['/subjects', '/course-terms', '/materials', '/public-sets', '/contributions', '/tests'] },
    { to: '/ai-quiz', icon: 'chat', label: 'AI tạo đề', short: 'AI' },
    MY_CLASSES,
    { to: '/history', icon: 'done', label: 'Lịch sử làm bài', short: 'Lịch sử', children: ['/attempts'] },
    { to: '/review-wrong', icon: 'redo', label: 'Luyện câu sai', short: 'Câu sai' },
    { to: '/learning-path', icon: 'chart', label: 'Lộ trình học', short: 'Lộ trình' },
    PROFILE,
  ],
  test: [
    HOME,
    { to: '/tests', icon: 'pencil', label: 'Bài kiểm tra', short: 'Kiểm tra' },
    MY_CLASSES,
    { to: '/history', icon: 'done', label: 'Lịch sử làm bài', short: 'Lịch sử', children: ['/attempts'] },
    PROFILE,
  ],
};

// Tab chung của các trang cùng nhóm
export const LIBRARY_TABS = [['/library', 'Lọc tài liệu'], ['/subjects', 'Xem theo môn']];
export const SHARED_TABS = [['/public-sets', 'Đề ôn tập'], ['/my-materials', 'Tài liệu']];
export const AI_TABS = [['/ai-quiz', 'Tìm trên mạng'], ['/generate', 'Từ tài liệu của bạn']];

export const menuOf = (user, mode) => MENU[user.role === 'student' ? mode ?? 'practice' : user.role];

export function isActive(item, path) {
  if (item.to === '/') return path === '/';
  return [item.to, ...(item.children ?? [])].some((to) => path === to || path.startsWith(`${to}/`));
}

// Trang chỉ thuộc một chế độ. Mở trang của chế độ kia thì web tự đổi chế độ.
// Một bài cụ thể (/tests/1, /attempts/1) theo loại của bài đó, xem usePlace.
export function modeOfPath(path) {
  if (path === '/tests') return 'test';
  const inMenu = (mode) => MENU[mode].some((item) => isActive(item, path));
  if (inMenu('practice') === inMenu('test')) return null;
  return inMenu('practice') ? 'practice' : 'test';
}
