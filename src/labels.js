// Chữ hiển thị cho các mã trong dữ liệu.
export const ROLE = { teacher: 'Giáo viên', student: 'Sinh viên', admin: 'Quản trị viên' };
export const MODE = { practice: 'Ôn tập', test: 'Kiểm tra' };
export const QUESTION_TYPE = { single: 'Một đáp án', multiple: 'Nhiều đáp án', true_false: 'Đúng/sai' };
export const DIFFICULTY = { easy: 'Dễ', medium: 'Trung bình', hard: 'Khó' };
export const QUIZ_DIFFICULTY = { mix: 'Trộn', ...DIFFICULTY };
export const SOURCE = { manual: 'Nhập tay', ai: 'AI', import: 'Excel' };
export const SET_KIND = { practice: 'Công khai, đề ôn tập', test: 'Riêng tư, đề kiểm tra' };
export const RESULT_RELEASE = { submit: 'Ngay khi nộp', close: 'Sau khi đóng bài' };
// Loại đề và trạng thái bài giao
export const CLASS_KIND = { test: 'Kiểm tra', practice: 'Ôn tập của lớp' };
export const KIND = { practice: 'Ôn tập', test: 'Kiểm tra' };
export const ASSIGNMENT_STATUS = { upcoming: 'Sắp mở', open: 'Đang mở', closed: 'Đã đóng' };
export const LEVEL = { college: 'Cao đẳng', university: 'Đại học' };
export const TERM = { hk1: 'Học kì 1', hk2: 'Học kì 2' };
export const LIBRARY_TYPE = { material: 'Tài liệu', set: 'Đề ôn' };
export const CONTRIBUTION_STATUS = { pending: 'Chờ duyệt', accepted: 'Đã nhận', partial: 'Nhận một phần', rejected: 'Từ chối' };
// Trạng thái của sinh viên trong một bài kiểm tra
export const SCORE_STATUS = { submitted: 'Đã nộp', auto: 'Tự nộp khi hết giờ', late_sync: 'Nộp bù khi có mạng', doing: 'Đang làm', not_started: 'Chưa làm', absent: 'Vắng' };
// Cách nộp một lượt làm
export const SUBMIT_TYPE = { manual: 'Bạn nộp', auto: 'Tự nộp khi hết giờ', late_sync: 'Nộp bù khi có mạng' };
export const EMAIL_STATUS = { pending: 'Chờ gửi', sent: 'Đã gửi', failed: 'Gửi lỗi', skipped: 'Không gửi' };
// Nguồn của câu trong đề ôn bù
export const MAKEUP_ORIGIN = { bank: 'Lấy từ ngân hàng của bạn', ai: 'Câu AI soạn mới' };
export const CHANGE_TYPE = { add: 'Thêm câu', edit: 'Sửa câu', delete: 'Xóa câu' };
export const STARS_FILTER = [['4', 'Từ 4 sao'], ['3', 'Từ 3 sao'], ['2', 'Từ 2 sao'], ['1', 'Từ 1 sao'], ['none', 'Chưa có đánh giá']];
export const SET_SORT = { stars: 'Đánh giá cao', plays: 'Làm nhiều nhất', new: 'Mới cập nhật' };
export const AI_FEATURE = { generate: 'Sinh câu hỏi', check: 'Kiểm tra câu hỏi', explain: 'Giải thích đáp án', suggest: 'Gợi ý ôn tập', web: 'Tìm trên mạng và tạo đề', check_set: 'Soát đề trước khi giao', class_review: 'Nhận xét kết quả lớp', makeup: 'Soạn đề ôn bù' }
export const ISSUE_TYPE = { duplicate: 'Trùng ý', ambiguous: 'Dễ hiểu nhầm', wrong_answer: 'Có thể sai đáp án' };
export const RESULT_LEVEL = { good: 'Tốt', pass: 'Đạt', weak: 'Cần ôn lại' };
