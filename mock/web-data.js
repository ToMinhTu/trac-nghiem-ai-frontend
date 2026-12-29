// Dữ liệu mẫu cho AI tìm trên mạng. Trang nguồn là trang thật cùng chủ đề, câu hỏi do nhóm soạn sẵn.

// Chủ đề -> [tên trang, địa chỉ]
export const WEB_PAGES = {
  'Quy trình': [
    'Tìm hiểu về các mô hình, quy trình phát triển phần mềm',
    'https://viblo.asia/p/tim-hieu-ve-cac-mo-hinhquy-trinh-phat-trien-phan-mem-4dbZN7Y8lYM',
  ],
  'Kiểm thử': ['Các mức kiểm thử phần mềm', 'https://viblo.asia/p/cac-muc-kiem-thu-phan-mem-ORNZq9kMZ0n'],
  'Yêu cầu': [
    'Phân tích yêu cầu phần mềm qua các ví dụ',
    'https://viblo.asia/p/phan-tich-yeu-cau-phan-mem-qua-cac-vi-du-Do754w0JlM6',
  ],
  'Mô hình hóa': [
    'Phân tích thiết kế hệ thống sử dụng biểu đồ UML, phần 1',
    'https://viblo.asia/p/phan-tich-thiet-ke-he-thong-thong-tin-su-dung-bieu-do-uml-phan-1-PjxMe6yNG4YL',
  ],
  'Khóa và quan hệ': [
    'Cơ sở dữ liệu và hệ quản trị cơ sở dữ liệu MySQL, phần 2',
    'https://viblo.asia/p/co-so-du-lieu-va-he-quan-tri-co-so-du-lieu-mysql-phan-2-6J3Zg0GBlmB',
  ],
  'Truy vấn SQL': ['Sức mạnh của câu lệnh HAVING', 'https://viblo.asia/p/1-4-suc-manh-cua-cau-lenh-having-KE7bGoQgR5e2'],
};

// Chủ đề có trang nguồn chưa mở kiểm tra được, để thấy cảnh báo trên trang
export const UNCHECKED_TOPICS = ['Mô hình hóa'];

// Mã môn -> các câu: [chủ đề, độ khó, câu hỏi, lựa chọn (câu đúng đứng đầu), lời giải]
export const WEB_QUESTIONS = {
  1: [
    [
      'Quy trình',
      'easy',
      'Giai đoạn nào thường đứng đầu trong mô hình thác nước?',
      ['Thu thập và phân tích yêu cầu', 'Kiểm thử', 'Lập trình', 'Bảo trì'],
      'Phải hiểu yêu cầu rồi mới thiết kế và lập trình.',
    ],
    [
      'Quy trình',
      'easy',
      'Trong Scrum, ai chịu trách nhiệm sắp thứ tự ưu tiên của Product Backlog?',
      ['Product Owner', 'Scrum Master', 'Người kiểm thử', 'Kế toán trưởng'],
      'Product Owner quyết định việc nào mang lại giá trị cao và cần làm trước.',
    ],
    [
      'Quy trình',
      'easy',
      'Buổi Daily Scrum kéo dài tối đa bao lâu?',
      ['15 phút', '1 giờ', '4 giờ', '1 ngày'],
      'Daily Scrum là buổi trao đổi ngắn hằng ngày, tối đa 15 phút.',
    ],
    [
      'Kiểm thử',
      'easy',
      'Kiểm thử đơn vị kiểm tra phần nào?',
      ['Từng hàm hoặc lớp riêng lẻ', 'Toàn bộ hệ thống', 'Cách hai hệ thống trao đổi dữ liệu', 'Nhu cầu của khách hàng'],
      'Đơn vị là phần nhỏ nhất kiểm thử được, như một hàm hoặc một lớp.',
    ],
    [
      'Kiểm thử',
      'easy',
      'Khi kiểm thử hộp đen, người kiểm thử không cần biết điều gì?',
      ['Mã nguồn bên trong', 'Dữ liệu đầu vào', 'Kết quả mong đợi', 'Đặc tả'],
      'Hộp đen dựa vào đầu vào, đầu ra và đặc tả, không dựa vào mã nguồn.',
    ],
    [
      'Kiểm thử',
      'easy',
      'Kiểm thử hồi quy được chạy khi nào?',
      ['Sau khi sửa hoặc thay đổi mã', 'Trước khi viết yêu cầu', 'Chỉ khi ký hợp đồng', 'Khi chọn màu giao diện'],
      'Mục đích là bảo đảm phần đang chạy tốt không bị hỏng sau thay đổi.',
    ],
    [
      'Yêu cầu',
      'easy',
      '"Người dùng đặt lại được mật khẩu qua email" là loại yêu cầu nào?',
      ['Yêu cầu chức năng', 'Yêu cầu phi chức năng', 'Yêu cầu phần cứng', 'Yêu cầu nhân sự'],
      'Câu này nói hệ thống làm được việc gì.',
    ],
    [
      'Yêu cầu',
      'easy',
      '"Hệ thống hoạt động 99,9% thời gian trong tháng" là yêu cầu về điều gì?',
      ['Độ sẵn sàng', 'Chức năng đăng nhập', 'Bố cục giao diện', 'Chi phí dự án'],
      'Đây là yêu cầu phi chức năng về độ sẵn sàng.',
    ],
    [
      'Mô hình hóa',
      'easy',
      'Trong biểu đồ ca sử dụng, tác nhân là gì?',
      ['Người hoặc hệ thống bên ngoài tương tác với hệ thống', 'Một bảng dữ liệu', 'Một hàm trong mã nguồn', 'Một ca kiểm thử'],
      'Tác nhân nằm ngoài hệ thống và dùng các ca sử dụng.',
    ],
    [
      'Mô hình hóa',
      'easy',
      'Biểu đồ hoạt động thường dùng để mô tả điều gì?',
      ['Luồng công việc theo từng bước', 'Cấu trúc bảng dữ liệu', 'Vị trí đặt máy chủ', 'Danh sách nhân sự'],
      'Biểu đồ hoạt động cho thấy các bước, điểm rẽ nhánh và luồng song song.',
    ],
    [
      'Quy trình',
      'medium',
      'Dự án có yêu cầu thay đổi liên tục nên chọn cách làm nào?',
      ['Làm lặp từng đợt ngắn như Scrum', 'Thác nước', 'Không lập kế hoạch', 'Viết xong toàn bộ mã rồi mới hỏi khách hàng'],
      'Mỗi đợt ngắn cho phép nhận phản hồi và điều chỉnh yêu cầu.',
    ],
    [
      'Quy trình',
      'medium',
      'Cuối mỗi Sprint, nhóm cần có gì?',
      ['Một phần sản phẩm dùng được', 'Chỉ một bản báo cáo', 'Toàn bộ sản phẩm hoàn chỉnh', 'Một hợp đồng mới'],
      'Mỗi Sprint tạo ra một phần tăng trưởng dùng được của sản phẩm.',
    ],
    [
      'Kiểm thử',
      'medium',
      'Ô tuổi nhận số nguyên từ 18 đến 60. Bộ giá trị nào kiểm tra đúng các biên?',
      ['17, 18, 60, 61', '20, 30, 40, 50', '0 và 100', '18 và 39'],
      'Phân tích giá trị biên thử tại biên và ngay sát hai bên biên.',
    ],
    [
      'Kiểm thử',
      'medium',
      'Kiểm thử tích hợp thường tìm ra loại lỗi nào?',
      [
        'Lỗi khi các phần trao đổi dữ liệu với nhau',
        'Lỗi chính tả trong hợp đồng',
        'Lỗi chọn sai khách hàng',
        'Lỗi máy in của người dùng',
      ],
      'Từng phần chạy đúng vẫn có thể sai khi ghép lại.',
    ],
    [
      'Yêu cầu',
      'medium',
      'Câu nào là yêu cầu kiểm chứng được?',
      [
        'Kết quả tìm kiếm hiện trong 2 giây với 1.000 bản ghi',
        'Giao diện phải đẹp',
        'Hệ thống phải thân thiện',
        'Hệ thống phải rất nhanh',
      ],
      'Yêu cầu có số đo cụ thể thì mới kiểm tra được.',
    ],
    [
      'Yêu cầu',
      'medium',
      'User story thường được viết theo mẫu nào?',
      [
        'Là [vai trò], tôi muốn [việc cần làm] để [lợi ích]',
        'Nếu [lỗi] thì [dừng chương trình]',
        '[Bảng] có [cột]',
        '[Ngày] giao [sản phẩm]',
      ],
      'Mẫu này nêu ai cần, cần gì và vì sao cần.',
    ],
    [
      'Mô hình hóa',
      'medium',
      'Quan hệ extend giữa hai ca sử dụng có nghĩa là gì?',
      [
        'Ca mở rộng chỉ chạy thêm trong một số điều kiện',
        'Ca mở rộng luôn chạy',
        'Hai ca giống hệt nhau',
        'Hai ca không liên quan',
      ],
      'Nếu phần đó luôn chạy thì dùng include.',
    ],
    [
      'Mô hình hóa',
      'medium',
      'Hình thoi tô đặc trong biểu đồ lớp biểu thị quan hệ nào?',
      ['Hợp thành (composition)', 'Kết tập (aggregation)', 'Kế thừa', 'Phụ thuộc'],
      'Hình thoi rỗng là kết tập, hình thoi đặc là hợp thành.',
    ],
    [
      'Kiểm thử',
      'hard',
      'Hàm có 3 câu lệnh if nối tiếp, mỗi câu một điều kiện đơn và không có vòng lặp. Độ phức tạp cyclomatic bằng bao nhiêu?',
      ['4', '3', '6', '8'],
      'Lấy số điểm rẽ nhánh cộng 1: 3 + 1 = 4.',
    ],
    [
      'Kiểm thử',
      'hard',
      'Hàm có 2 câu lệnh if nối tiếp, độc lập với nhau. Cần ít nhất bao nhiêu ca kiểm thử để phủ hết các nhánh?',
      ['2', '1', '4', '8'],
      'Một ca cho cả hai điều kiện đúng và một ca cho cả hai điều kiện sai là đủ.',
    ],
    [
      'Kiểm thử',
      'hard',
      'Phủ 100% câu lệnh có bảo đảm phủ 100% nhánh không?',
      [
        'Không, vì nhánh điều kiện sai có thể chưa được chạy',
        'Có, trong mọi trường hợp',
        'Có, nếu hàm dài dưới 10 dòng',
        'Không, vì phủ câu lệnh luôn bằng 0',
      ],
      'Câu if không có else: một ca điều kiện đúng đã phủ hết câu lệnh nhưng chưa thử nhánh sai.',
    ],
    [
      'Quy trình',
      'hard',
      'Lỗi trong yêu cầu thường tốn chi phí sửa nhất khi được phát hiện lúc nào?',
      ['Sau khi đã giao sản phẩm', 'Khi đang viết yêu cầu', 'Khi đang thiết kế', 'Khi đang lập trình'],
      'Phát hiện càng muộn thì càng nhiều phần phải làm lại.',
    ],
    [
      'Mô hình hóa',
      'hard',
      'Phòng ban có nhiều nhân viên. Xóa phòng ban thì nhân viên vẫn còn. Quan hệ nào phù hợp?',
      ['Kết tập', 'Hợp thành', 'Kế thừa', 'Hiện thực hóa'],
      'Ở quan hệ hợp thành, phần sẽ mất theo tổng thể. Ở đây nhân viên vẫn tồn tại.',
    ],
  ],
  2: [
    [
      'Khóa và quan hệ',
      'easy',
      'Bảng SinhVien nên chọn cột nào làm khóa chính?',
      ['Mã sinh viên', 'Họ tên', 'Ngày sinh', 'Quê quán'],
      'Mã sinh viên không trùng và không để trống. Các cột còn lại có thể trùng.',
    ],
    [
      'Khóa và quan hệ',
      'easy',
      'Cột MaLop trong bảng SinhVien trỏ đến bảng Lop. Cột này được gọi là gì?',
      ['Khóa ngoại', 'Khóa chính', 'Chỉ mục toàn văn', 'Ràng buộc CHECK'],
      'Khóa ngoại trỏ đến khóa chính của bảng khác.',
    ],
    [
      'Khóa và quan hệ',
      'easy',
      'Một lớp có nhiều sinh viên, mỗi sinh viên thuộc một lớp. Đây là quan hệ gì?',
      ['Một - nhiều', 'Một - một', 'Nhiều - nhiều', 'Kế thừa'],
      'Một dòng ở bảng Lop ứng với nhiều dòng ở bảng SinhVien.',
    ],
    [
      'Truy vấn SQL',
      'easy',
      'Lệnh nào dùng để đọc dữ liệu từ bảng?',
      ['SELECT', 'INSERT', 'UPDATE', 'DELETE'],
      'SELECT chỉ đọc dữ liệu, ba lệnh còn lại làm thay đổi dữ liệu.',
    ],
    [
      'Truy vấn SQL',
      'easy',
      'Mệnh đề nào lọc từng dòng trước khi nhóm?',
      ['WHERE', 'HAVING', 'ORDER BY', 'LIMIT'],
      'WHERE lọc dòng trước khi nhóm, HAVING lọc sau khi nhóm.',
    ],
    [
      'Truy vấn SQL',
      'easy',
      'ORDER BY Diem DESC sắp xếp điểm theo thứ tự nào?',
      ['Từ cao xuống thấp', 'Từ thấp lên cao', 'Theo tên sinh viên', 'Ngẫu nhiên'],
      'DESC là giảm dần, ASC là tăng dần.',
    ],
    ['Truy vấn SQL', 'easy', 'Hàm nào đếm số dòng?', ['COUNT', 'SUM', 'AVG', 'MAX'], 'COUNT(*) trả về số dòng của kết quả.'],
    [
      'Khóa và quan hệ',
      'medium',
      'Bảng DangKy có khóa chính gồm MaSV và MaMon. Điều nào đúng?',
      [
        'Mỗi sinh viên đăng ký một môn tối đa một lần',
        'Mỗi sinh viên chỉ học một môn',
        'Mỗi môn chỉ có một sinh viên',
        'MaSV không được lặp lại',
      ],
      'Cặp hai cột phải khác nhau, còn từng cột thì được lặp.',
    ],
    [
      'Khóa và quan hệ',
      'medium',
      'Xóa một lớp đang có sinh viên, khóa ngoại đặt ON DELETE RESTRICT. Kết quả là gì?',
      ['Lệnh xóa bị từ chối', 'Sinh viên của lớp bị xóa theo', 'Mã lớp của sinh viên thành NULL', 'Bảng Lop bị xóa'],
      'RESTRICT không cho xóa khi còn dòng khác trỏ đến.',
    ],
    [
      'Truy vấn SQL',
      'medium',
      'Muốn hiện cả sinh viên chưa có điểm, dùng phép nối nào từ SinhVien sang Diem?',
      ['LEFT JOIN', 'INNER JOIN', 'CROSS JOIN', 'Không nối được'],
      'LEFT JOIN giữ mọi dòng của bảng bên trái, thiếu thì để NULL.',
    ],
    [
      'Truy vấn SQL',
      'medium',
      'Điều kiện nào tìm đúng các dòng có Email để trống (NULL)?',
      ['Email IS NULL', 'Email = NULL', "Email = 'NULL'", 'Email <> 0'],
      'So sánh bằng với NULL không cho kết quả đúng, nên phải dùng IS NULL.',
    ],
    [
      'Truy vấn SQL',
      'medium',
      'Câu nào cho số sinh viên của từng lớp?',
      [
        'SELECT MaLop, COUNT(*) FROM SinhVien GROUP BY MaLop',
        'SELECT COUNT(*) FROM SinhVien',
        'SELECT MaLop FROM SinhVien ORDER BY MaLop',
        'SELECT MAX(MaLop) FROM SinhVien',
      ],
      'GROUP BY gom các dòng cùng lớp rồi COUNT đếm từng nhóm.',
    ],
    [
      'Khóa và quan hệ',
      'hard',
      'Bảng DangKy(MaSV, MaMon, TenMon, Diem) có khóa chính (MaSV, MaMon). Bảng này chưa đạt dạng chuẩn 2 vì sao?',
      ['TenMon chỉ phụ thuộc vào MaMon', 'Diem phụ thuộc vào cả khóa', 'Khóa chính gồm hai cột', 'Bảng có bốn cột'],
      'Dạng chuẩn 2 không cho cột thường phụ thuộc vào một phần của khóa.',
    ],
    [
      'Truy vấn SQL',
      'hard',
      'Câu nào tìm các lớp có trên 40 sinh viên?',
      [
        'SELECT MaLop FROM SinhVien GROUP BY MaLop HAVING COUNT(*) > 40',
        'SELECT MaLop FROM SinhVien WHERE COUNT(*) > 40',
        'SELECT MaLop FROM SinhVien HAVING MaLop > 40',
        'SELECT MaLop FROM SinhVien ORDER BY COUNT(*) > 40',
      ],
      'Điều kiện trên kết quả đếm phải đặt ở HAVING.',
    ],
    [
      'Truy vấn SQL',
      'hard',
      'Bảng A có 3 dòng, bảng B có 4 dòng. A CROSS JOIN B cho bao nhiêu dòng?',
      ['12', '7', '4', '3'],
      'Mỗi dòng của A ghép với mọi dòng của B: 3 · 4 = 12.',
    ],
  ],
};

// Gợi ý tìm kiếm. Bản thật là đoạn HTML Gemini trả về (searchEntryPoint.renderedContent), trang phải hiện nguyên văn.
// Đoạn này do nhóm tự viết để giữ chỗ.
export const searchSuggestionHtml = (queries) => `<!doctype html>
<html lang="vi">
<meta charset="utf-8">
<style>
  body { margin: 0; padding: 10px 12px; background: #fff; color: #444; font: 14px/1.4 system-ui, sans-serif; }
  p { margin: 0 0 8px; }
  div { display: flex; gap: 8px; overflow-x: auto; }
  a { flex: none; padding: 9px 14px; border: 1px solid #ccc; border-radius: 20px; color: #222; text-decoration: none; }
  a:focus-visible { outline: 2px solid #222; outline-offset: -3px; }
</style>
<p>Dữ liệu mẫu, chưa phải gợi ý thật của Google</p>
<div>${queries.map((q) => `<a href="https://www.google.com/search?q=${encodeURIComponent(q)}" target="_blank" rel="noopener">${q}</a>`).join('')}</div>
</html>`;
