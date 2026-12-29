// Mục "Tất cả chức năng" ở trang chủ: [đường dẫn, biểu tượng, tên, mô tả].
// data là số liệu trang chủ, có thể chưa tải xong. unreadCount là số thông báo chưa đọc.
const PROFILE = (text) => ['/profile', 'profile', 'Hồ sơ', text];

const NOTIFICATIONS = (unreadCount) => ['/notifications', 'bell', 'Thông báo', unreadCount ? `${unreadCount} chưa đọc` : 'Đã đọc hết'];

const teacher = ({ data, unreadCount }) => [
  ['Câu hỏi', [
    ['/ai-quiz', 'chat', 'AI tìm trên mạng, tạo đề', 'Chọn môn, số câu hoặc chat'],
    ['/generate', 'spark', 'Sinh câu hỏi bằng AI', 'Từ văn bản hoặc tệp'],
    ['/questions/new', 'pencil', 'Soạn câu hỏi', 'Tự nhập, có AI kiểm tra'],
    ['/questions/import', 'done', 'Nhập câu hỏi từ Excel', 'Báo dòng lỗi và câu trùng'],
    ['/questions', 'question', 'Ngân hàng câu hỏi', data ? `${data.questionCount} câu` : 'Tìm, sửa và xóa câu'],
  ]],
  ['Đề và bài kiểm tra', [
    ['/sets/new', 'book', 'Tạo bộ đề', 'Chọn câu hoặc lấy tự động'],
    ['/sets', 'book', 'Bộ đề của tôi', 'Sửa, chia sẻ, in'],
    ['/assignments/new', 'clipboard', 'Giao kiểm tra cho lớp', 'Chọn đề, đặt giờ, email nhắc'],
    ['/assignments', 'chart', 'Bài giao và kết quả', 'Bảng điểm, tải Excel, AI nhận xét'],
    // Chưa có bài nào đủ 5 sinh viên nộp thì mở danh sách bài đã giao
    [data?.makeupAssignmentId ? `/assignments/${data.makeupAssignmentId}/make-up` : '/assignments', 'spark', 'AI soạn đề ôn bù', data && !data.makeupAssignmentId ? 'Cần bài có từ 5 sinh viên nộp' : 'Từ phần cả lớp còn yếu'],
  ]],
  ['Ôn tập và lớp học', [
    ['/public-sets', 'globe', 'Kho đề ôn tập', 'Đánh giá sao, đề xuất sửa'],
    ['/my-materials', 'library', 'Tài liệu ôn', 'Gắn theo ngành, môn, học kì'],
    ['/contributions', 'done', 'Duyệt đóng góp', data?.pendingContributionCount ? `${data.pendingContributionCount} đóng góp chờ duyệt` : 'Không có đóng góp chờ'],
    ['/classes', 'classes', 'Lớp học', data?.joinRequestCount ? `${data.joinRequestCount} sinh viên xin vào lớp` : 'Mã lớp, thành viên, tiến độ'],
    NOTIFICATIONS(unreadCount),
    PROFILE('Hoạt động và mật khẩu'),
  ]],
];

const student = ({ data, unreadCount }) => [
  ['Ôn tập', [
    ['/library', 'library', 'Tất cả tài liệu ôn', 'Mọi ngành và học kì'],
    ['/ai-quiz', 'chat', 'AI tạo đề theo yêu cầu', 'Chọn môn, số câu hoặc chat'],
    ['/public-sets', 'globe', 'Đề ôn theo mã giáo viên', 'Nhập mã ôn tập'],
    ['/contributions', 'done', 'Đóng góp của tôi', data?.sentContributionCount ? `${data.sentContributionCount} đề xuất đã gửi` : 'Đề xuất sửa đề ôn tập'],
    ['/review-wrong', 'redo', 'Luyện câu sai', data?.wrongCount ? `${data.wrongCount} câu cần luyện` : 'Làm lại các câu từng sai'],
    ['/learning-path', 'chart', 'Lộ trình học', 'Phần hay sai và việc nên làm'],
  ]],
  ['Kiểm tra, kết quả và lớp học', [
    ['/tests', 'pencil', 'Bài kiểm tra của lớp', data?.waitingTestCount ? `${data.waitingTestCount} bài đang chờ` : 'Lịch và bài đang mở'],
    ['/history', 'done', 'Lịch sử làm bài', 'Xem lại và nhờ AI giải thích'],
    ['/learning-path?tab=chart', 'chart', 'Biểu đồ tiến bộ', 'Điểm theo thời gian, theo chương'],
    ['/my-classes', 'classes', 'Lớp của tôi', data?.hasClass === false ? 'Xin vào lớp bằng mã' : 'Lịch, tài liệu, điểm của lớp'],
    NOTIFICATIONS(unreadCount),
    PROFILE('Phần trăm từng bài'),
  ]],
];

const admin = () => [
  ['', [
    ['/admin', 'profile', 'Tài khoản', 'Tìm, khóa và mở khóa'],
    ['/admin?tab=subjects', 'book', 'Môn học', 'Thêm môn, thêm chủ đề'],
    ['/admin?tab=ai', 'spark', 'Sử dụng AI', 'Lượt gọi và giới hạn mỗi ngày'],
    PROFILE('Họ tên và mật khẩu'),
  ]],
];

export const functionsOf = (role, info) => ({ teacher, student, admin })[role](info);
