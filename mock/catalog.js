// Dữ liệu mẫu của API giả. Tên người và điểm đều là dữ liệu giả.

// Mỗi ngành: [mã, tên, môn cơ sở ngành, môn chuyên ngành]
const MAJOR = {
  cd: [
    [
      'cntt',
      'Công nghệ thông tin',
      ['Tin học đại cương', 'Lập trình cơ bản', 'Cơ sở dữ liệu', 'Mạng máy tính'],
      ['Lập trình web', 'Lập trình di động', 'Quản trị hệ thống mạng', 'Thiết kế giao diện', 'Kiểm thử phần mềm'],
    ],
    [
      'kt',
      'Kế toán',
      ['Nguyên lý kế toán', 'Kinh tế vi mô', 'Luật kế toán', 'Tài chính tiền tệ'],
      ['Kế toán doanh nghiệp', 'Kế toán thuế', 'Kế toán máy', 'Kế toán chi phí', 'Kiểm toán căn bản'],
    ],
    [
      'qtkd',
      'Quản trị kinh doanh',
      ['Quản trị học', 'Kinh tế vi mô', 'Marketing căn bản', 'Luật kinh doanh'],
      ['Quản trị bán hàng', 'Quản trị nhân sự', 'Thương mại điện tử', 'Nghiệp vụ chăm sóc khách hàng', 'Khởi sự kinh doanh'],
    ],
    [
      'dd',
      'Điều dưỡng',
      ['Giải phẫu và sinh lý', 'Vi sinh và ký sinh trùng', 'Dược lý', 'Dinh dưỡng'],
      [
        'Điều dưỡng cơ bản',
        'Chăm sóc sức khỏe người lớn',
        'Chăm sóc sức khỏe trẻ em',
        'Cấp cứu ban đầu',
        'Kiểm soát nhiễm khuẩn',
      ],
    ],
    [
      'dl',
      'Du lịch và khách sạn',
      ['Tổng quan du lịch', 'Tâm lý khách du lịch', 'Địa lý du lịch Việt Nam', 'Kỹ năng giao tiếp'],
      ['Nghiệp vụ lễ tân', 'Nghiệp vụ nhà hàng', 'Nghiệp vụ buồng phòng', 'Hướng dẫn du lịch', 'Tiếng Anh khách sạn'],
    ],
    [
      'oto',
      'Công nghệ ô tô',
      ['Vẽ kỹ thuật', 'Cơ kỹ thuật', 'Vật liệu cơ khí', 'An toàn lao động'],
      ['Động cơ đốt trong', 'Hệ thống truyền lực', 'Hệ thống phanh và lái', 'Điện ô tô', 'Chẩn đoán và sửa chữa ô tô'],
    ],
    [
      'dien',
      'Điện và điện tử',
      ['Mạch điện', 'An toàn điện', 'Đo lường điện', 'Vẽ điện'],
      ['Máy điện', 'Trang bị điện', 'Điện tử công suất', 'Lập trình PLC', 'Cung cấp điện'],
    ],
    [
      'anh',
      'Tiếng Anh',
      ['Ngữ âm thực hành', 'Ngữ pháp tiếng Anh', 'Nghe và nói', 'Đọc và viết'],
      ['Tiếng Anh thương mại', 'Biên dịch cơ bản', 'Phiên dịch cơ bản', 'Tiếng Anh văn phòng', 'Văn hóa Anh Mỹ'],
    ],
  ],
  dh: [
    [
      'cntt',
      'Công nghệ thông tin',
      ['Nhập môn lập trình', 'Cấu trúc dữ liệu và giải thuật', 'Cơ sở dữ liệu', 'Mạng máy tính', 'Hệ điều hành'],
      ['Công nghệ phần mềm', 'Phân tích và thiết kế hệ thống', 'Trí tuệ nhân tạo', 'An toàn thông tin', 'Học máy'],
    ],
    [
      'kt',
      'Kế toán',
      ['Nguyên lý kế toán', 'Kinh tế vi mô', 'Kinh tế vĩ mô', 'Lý thuyết tài chính tiền tệ'],
      ['Kế toán tài chính', 'Kế toán quản trị', 'Kiểm toán', 'Hệ thống thông tin kế toán', 'Phân tích báo cáo tài chính'],
    ],
    [
      'qtkd',
      'Quản trị kinh doanh',
      ['Quản trị học', 'Kinh tế vi mô', 'Marketing căn bản', 'Thống kê kinh doanh'],
      ['Quản trị chiến lược', 'Quản trị nguồn nhân lực', 'Quản trị vận hành', 'Quản trị tài chính', 'Hành vi tổ chức'],
    ],
    [
      'dd',
      'Điều dưỡng',
      ['Giải phẫu', 'Sinh lý', 'Hóa sinh', 'Dược lý'],
      ['Điều dưỡng nội khoa', 'Điều dưỡng ngoại khoa', 'Điều dưỡng nhi', 'Điều dưỡng cộng đồng', 'Quản lý điều dưỡng'],
    ],
    [
      'dl',
      'Du lịch và khách sạn',
      ['Nhập môn du lịch', 'Kinh tế du lịch', 'Địa lý du lịch', 'Văn hóa Việt Nam'],
      ['Quản trị khách sạn', 'Quản trị lữ hành', 'Quản trị nhà hàng', 'Marketing du lịch', 'Tổ chức sự kiện'],
    ],
    [
      'oto',
      'Công nghệ kỹ thuật ô tô',
      ['Hình họa và vẽ kỹ thuật', 'Cơ lý thuyết', 'Sức bền vật liệu', 'Nguyên lý máy'],
      ['Lý thuyết ô tô', 'Tính toán động cơ', 'Thiết kế ô tô', 'Hệ thống điện và điện tử ô tô', 'Ô tô điện và ô tô lai'],
    ],
    [
      'dien',
      'Kỹ thuật điện và điện tử',
      ['Lý thuyết mạch', 'Trường điện từ', 'Điện tử cơ bản', 'Tín hiệu và hệ thống'],
      ['Hệ thống cung cấp điện', 'Điều khiển tự động', 'Vi xử lý', 'Điện tử công suất', 'Năng lượng tái tạo'],
    ],
    [
      'anh',
      'Ngôn ngữ Anh',
      ['Dẫn luận ngôn ngữ học', 'Ngữ âm và âm vị học', 'Ngữ pháp học', 'Kỹ năng tiếng nâng cao'],
      ['Biên dịch', 'Phiên dịch', 'Phương pháp giảng dạy tiếng Anh', 'Văn học Anh', 'Giao tiếp liên văn hóa'],
    ],
  ],
};
const GENERAL = ['Triết học Mác - Lênin', 'Giải tích', 'Đại số tuyến tính', 'Xác suất thống kê', 'Pháp luật đại cương'];

// Số năm học của từng bậc
const YEARS = { college: 3, university: 4 };

export const catalog = {
  years: YEARS,
  generalSubjects: GENERAL,
};

// Cao đẳng có id 1-8, đại học có id 9-16
export const majors = [...MAJOR.cd.map((row) => ['college', ...row]), ...MAJOR.dh.map((row) => ['university', ...row])].map(
  ([level, , name, baseSubjects, majorSubjects], i) => ({ id: i + 1, level, name, baseSubjects, majorSubjects }),
);
