// Tài liệu ôn mẫu. body: mỗi đoạn cách nhau một dòng trống, giống lúc giáo viên dán vào.
import { courseTerms } from './courses.js';

const findTerm = (majorId, subjectName) => courseTerms.find((c) => c.majorId === majorId && c.subjectName === subjectName).id;

export const databaseTerm = findTerm(1, 'Cơ sở dữ liệu');
export const softwareTerm = findTerm(9, 'Công nghệ phần mềm');

// [mã, môn của ngành, người đăng, tên, số phút đọc, nội dung, ví dụ]
const ROWS = [
  [
    11,
    databaseTerm,
    4,
    'Bảng, khóa chính và khóa ngoại',
    8,
    [
      'Dữ liệu được lưu trong các bảng. Khóa chính giúp phân biệt từng dòng, nên giá trị không được trùng và không được để trống (NULL).',
      'Khóa ngoại là cột tham chiếu đến một dòng của bảng khác. Nhờ khóa ngoại, hệ quản trị ngăn được dữ liệu trỏ đến dòng không tồn tại.',
    ],
    'Bảng SinhVien có khóa chính maSV. Bảng Diem có cột maSV là khóa ngoại trỏ về SinhVien.',
  ],
  [
    12,
    databaseTerm,
    4,
    'Các kiểu quan hệ giữa hai bảng',
    7,
    [
      'Quan hệ một-nhiều: khóa ngoại nằm ở bảng phía nhiều.',
      'Quan hệ nhiều-nhiều: cần một bảng trung gian chứa khóa ngoại của cả hai bảng.',
    ],
    'Một sinh viên học nhiều môn và một môn có nhiều sinh viên, nên cần bảng DangKy(maSV, maMon).',
  ],
  [
    13,
    databaseTerm,
    4,
    'Đọc dữ liệu với SELECT',
    8,
    [
      'SELECT chọn cột, FROM chọn bảng, WHERE lọc dòng và ORDER BY sắp xếp kết quả.',
      'SELECT chỉ đọc dữ liệu, còn INSERT, UPDATE và DELETE làm thay đổi dữ liệu.',
    ],
    "SELECT hoTen FROM SinhVien WHERE lop = 'K15' ORDER BY hoTen;",
  ],
  [
    14,
    databaseTerm,
    4,
    'Nhóm dữ liệu với GROUP BY và HAVING',
    9,
    [
      'GROUP BY gom các dòng có cùng giá trị thành một nhóm để đếm, tính tổng hoặc tính trung bình.',
      'WHERE lọc dòng trước khi nhóm, còn HAVING lọc nhóm sau khi đã tính.',
    ],
    'SELECT lop, COUNT(*) FROM SinhVien GROUP BY lop HAVING COUNT(*) > 30;',
  ],
  [
    21,
    softwareTerm,
    1,
    'Yêu cầu chức năng và phi chức năng',
    8,
    [
      'Yêu cầu chức năng nói hệ thống làm được việc gì. Yêu cầu phi chức năng nói về chất lượng như tốc độ, bảo mật và độ tin cậy.',
      'Một yêu cầu tốt phải kiểm chứng được, vì vậy nên có số đo cụ thể.',
    ],
    '"Hệ thống phải chạy nhanh" chưa kiểm chứng được. "Trang danh sách phản hồi dưới 1 giây" thì kiểm chứng được.',
  ],
  [
    22,
    softwareTerm,
    1,
    'Mô hình hóa với UML',
    10,
    [
      'Biểu đồ ca sử dụng cho biết ai dùng hệ thống để làm gì. Biểu đồ lớp cho biết các lớp, thuộc tính, phương thức và quan hệ.',
      'Biểu đồ tuần tự xếp các thông điệp giữa các đối tượng theo thời gian.',
    ],
    'Khi "Rút tiền" luôn cần "Xác thực thẻ", ta dùng quan hệ include từ Rút tiền đến Xác thực thẻ.',
  ],
  [
    23,
    softwareTerm,
    1,
    'Quy trình phát triển phần mềm',
    9,
    [
      'Mô hình thác nước làm lần lượt từng giai đoạn, hợp với dự án có yêu cầu rõ và ít thay đổi.',
      'Scrum chia công việc thành các Sprint không quá một tháng. Cuối mỗi Sprint, nhóm trình bày sản phẩm và rút kinh nghiệm về cách làm việc.',
    ],
    'Dự án thay đổi yêu cầu thường xuyên nên chọn cách làm lặp như Scrum thay cho thác nước.',
  ],
  [
    24,
    softwareTerm,
    1,
    'Các mức kiểm thử',
    8,
    [
      'Kiểm thử đơn vị kiểm tra từng hàm hoặc lớp. Kiểm thử tích hợp kiểm tra cách các phần làm việc cùng nhau.',
      'Kiểm thử hệ thống kiểm tra toàn bộ phần mềm theo đặc tả. Kiểm thử chấp nhận do khách hàng thực hiện.',
    ],
    'Sau khi sửa lỗi, nhóm chạy lại các ca kiểm thử cũ. Việc này gọi là kiểm thử hồi quy.',
  ],
];

// Mã chủ đề (chương) của từng tài liệu
const TOPIC_IDS = { 11: 11, 12: 11, 13: 12, 14: 12, 21: 2, 22: 3, 23: 4, 24: 1 };

export const createMaterials = () =>
  ROWS.map(([id, courseTermId, ownerId, title, readMinutes, body, example]) => ({
    id,
    courseTermId,
    topicId: TOPIC_IDS[id],
    ownerId,
    title,
    readMinutes,
    body: body.join('\n\n'),
    example,
    createdAt: '2026-12-01T02:00:00.000Z',
    deletedAt: null,
  }));
