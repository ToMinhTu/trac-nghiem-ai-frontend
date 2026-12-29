# Tiến độ giao diện

## Sửa theo gói 28/12/2026

Theo `PROMPT-SUA-GIAO-DIEN.md`. Bản trước khi sửa nằm ở `../frontend-truoc-28-12`, không có `node_modules`.

### Khảo sát màn hình

| Màn hình | Tình trạng |
|---|---|
| M1 Đăng nhập, đăng ký | Đúng |
| M2 Trang chủ | Xong ở giai đoạn 10. Đã có ô "Bạn hay sai ở phần..." và ô "AI soạn đề ôn bù" |
| M3 Hồ sơ | Đúng |
| M4 Lớp học, Lớp của tôi | Xong tab Bài kiểm tra và phần của giai đoạn 3. Tab Tiến độ và Bảng điểm xong ở giai đoạn 7 |
| M5 đến M9 Câu hỏi | Đúng |
| M10, M11, M12 Bộ đề | Xong ở giai đoạn 5 |
| M13 Giao bài | Xong ở giai đoạn 5 |
| M14 Bảng điểm | Xong ở giai đoạn 7 |
| M15 Bài kiểm tra | Xong ở giai đoạn 6 |
| M16 Làm bài | Xong ở giai đoạn 6 |
| M17 Lịch sử làm bài | Xong ở giai đoạn 6 |
| M18 Luyện câu sai | Đúng |
| M19 Lộ trình học | Xong ở giai đoạn 9 |
| M20 Thông báo | Đúng với các sự kiện đã có. Đã có đổi giờ, hủy bài. Lời nhắc xong ở giai đoạn 7 |
| M21 Quản trị | Đúng, rà lại ở giai đoạn 10 |
| M22 Kho đề | Đúng, nhập mã lớp thì được chỉ sang Lớp của tôi |
| M23, M24, M25 Đóng góp | Xong ở giai đoạn 8, sinh viên gửi được |
| M26 đến M31 Chọn chế độ, môn học, tài liệu | Đúng. Đã bỏ nội dung mẫu môn Giải tích ở giai đoạn 8 |
| M32 AI tạo đề | Xong ở giai đoạn 9 |
| M33 AI soạn đề ôn bù | Xong ở giai đoạn 7 |

Giai đoạn 1, 2, 3 đã xong, trừ các điểm ghi số giai đoạn ở trên. Giai đoạn 4 đã có từ trước, giai đoạn 5 đến 10 xong ngày 29/12/2026. **Đủ 33 màn hình. Việc tiếp theo là làm backend theo `API-CAN-CO.md`.**

### Giai đoạn 10: Quản trị và rà lại

| Màn hình | Cách mở |
|---|---|
| M21 Tài khoản | `admin@demo.vn`, `/admin` |
| M21 Môn học | `admin@demo.vn`, `/admin?tab=subjects` |
| M21 Sử dụng AI | `admin@demo.vn`, `/admin?tab=ai` |
| M2 ô "AI soạn đề ôn bù" | `gv@demo.vn`, trang chủ, nhóm Đề và bài kiểm tra |
| M10, M13, M17 chia trang | `/sets`, `/assignments`, `/history`, có hơn 20 mục mới hiện nút sang trang |

**Đã làm**

- Bộ đề, Bài giao và Lịch sử làm bài chia 20 mục một trang.
- Trang chủ giáo viên có ô "AI soạn đề ôn bù", mở thẳng bài có đủ 5 sinh viên nộp.
- Quản trị viên đổi tên chủ đề thì kết quả cũ và lộ trình học đổi theo.
- Xóa mã và dữ liệu mẫu không còn dùng.

**Bảng kiểm ở mục 10**, chạy tự động bằng Edge trên bản build ngày 29/12/2026:

| Việc | Kết quả |
|---|---|
| Build, lỗi đỏ trong trình duyệt | Đạt |
| So với ảnh trong `hinh/` | Chưa làm được, không có thư mục `hinh/`. Đã so với `mo-phong.html` |
| 33 màn hình ở 1280px và 375px: thẳng lề, không cuộn ngang, thanh dưới không che nút | Đạt |
| Đang tải, lỗi, thử lại | Đạt. Thử bằng cách làm chậm và ngắt API trong trình duyệt, không sửa `DELAY_MS` |
| Trạng thái trống, hỏi lại khi xóa và nộp, bấm liên tiếp, lỗi tại ô | Đạt, nằm trong bộ kiểm của từng giai đoạn |
| Phím Tab, thấy rõ ô đang chọn, nút và ô nhập cao từ 44px | Đạt |
| Nền tối và 8 màu | Đạt |
| Quyền theo vai trò, dữ liệu của người khác, năm sinh | Đạt với API giả. Backend thật phải tự kiểm tra lại quyền |
| Không còn lớp 1-12, kì chuyển cấp, mã bài kiểm tra | Đạt |
| Trang của giai đoạn trước | Đạt, đã chạy lại mọi bộ kiểm |

**Chưa kiểm tra:** ảnh trong `hinh/`, điện thoại thật, Firefox, Safari, trình đọc màn hình.

**Điều tự chọn**

- Chưa có bài nào đủ 5 sinh viên nộp thì ô "AI soạn đề ôn bù" mở danh sách Bài đã giao.
- Giới hạn AI của sinh viên trong dữ liệu mẫu là 20 lượt mỗi ngày, bản mô phỏng ghi 10. Quản trị viên đổi được.

### Giai đoạn 9: AI và lộ trình học

| Màn hình | Cách mở |
|---|---|
| M19 Lộ trình học | `my@demo.vn`, chế độ Ôn tập, `/learning-path`. Tab thứ hai: `/learning-path?tab=chart` |
| M32 AI tạo đề, khung Google | `sv@demo.vn` hoặc `gv@demo.vn`, `/ai-quiz`, bấm một câu gợi ý |
| M18 Luyện câu sai | `my@demo.vn`, `/review-wrong` |
| M3 Kết quả học | `my@demo.vn`, `/profile` |
| M2 ô "Bạn hay sai ở phần..." | `my@demo.vn`, trang chủ, chế độ Ôn tập |

**Đã làm**

- Trang Tiến bộ đổi thành Lộ trình học, có hai tab. Đường dẫn `/progress` không còn.
- Mỗi chương có việc: đọc tài liệu, luyện câu sai, làm đề ôn. Hết đề ôn thì có nút AI tạo 5 câu, bấm là gửi yêu cầu vào khung chat.
- Trang chủ nêu chương hay sai nhất, cùng số liệu với lộ trình.
- Khung "Tìm thêm trên Google" dưới danh sách trang nguồn. API trả `null` thì ẩn.
- Gõ "toán 10", "hóa 8" thì báo web chỉ có môn cao đẳng và đại học.
- Trang thêm tài liệu có ô Chương, để tài liệu mới vào đúng chương trong lộ trình.

**Đã kiểm tra:** chạy tự động bằng Edge trên bản build, mọi bộ của giai đoạn 1 đến 9 đều đạt. Bảy câu chat ở mục 8.10 đúng khi có dấu và không dấu. Đã xem ảnh ở 1280px và 375px, sáng và tối thì kiểm tra tự động.

**Chưa kiểm tra:** ảnh trong `hinh/`, điện thoại thật, Firefox, Safari.

**Điều tự chọn**

- Ô Chương khi thêm tài liệu không bắt buộc. Tài liệu chưa chọn chương thì không hiện trong lộ trình.
- Trang chủ nêu chương yếu nhất kể cả khi mới làm một câu của chương đó, để luôn khớp với lộ trình.
- Chương của môn Công nghệ phần mềm trong dữ liệu mẫu xếp lại: Quy trình, Yêu cầu, Mô hình hóa, Kiểm thử.
- Biểu đồ điểm vẫn có điểm của bài chưa được xem đáp án, giống trang Lịch sử làm bài. Chỉ phần trăm theo chương là không tính.

### Giai đoạn 8: Tài liệu và đề ôn

| Màn hình | Cách mở |
|---|---|
| M23, M24 Đề ôn, đề xuất thay đổi | `sv@demo.vn`, chế độ Ôn tập, `/public-sets/15`. Làm bài và nộp rồi mới có nút Đề xuất thay đổi |
| M25 Đóng góp của tôi | `bao@demo.vn`, `/contributions`, có sẵn 1 đề xuất |
| M25 Duyệt đóng góp | `gv@demo.vn`, `/contributions`, có 1 đề xuất của giáo viên và 1 của sinh viên |
| M27, M28, M29, M30 | `sv@demo.vn`, `/subjects`, `/library` |
| M22, M31 Kho ôn tập | `gv@demo.vn`, `/public-sets`, `/my-materials` |

**Đã làm**

- Sinh viên gửi đóng góp, xem lại đóng góp của mình và kết quả từng thay đổi. Chủ đề thấy nhãn Giáo viên hoặc Sinh viên.
- Trang chủ sinh viên có ô Đóng góp của tôi.
- Kho đề, nhận xét, tất cả tài liệu, tài liệu của tôi và đóng góp chia 20 mục một trang, số trang nằm trên đường dẫn.
- Bỏ tài liệu, đề ôn và câu hỏi mẫu môn Giải tích, vì lấy từ nội dung Toán 12 cũ. Chỉ Công nghệ phần mềm và Cơ sở dữ liệu có nội dung mẫu.

**Đã kiểm tra** bằng Edge trên bản build:

- Đủ 8 ngành ở hai bậc, mỗi ngành đủ môn và đủ năm. Môn trống ghi "Chưa có tài liệu".
- Bấm Đã học hoặc nộp đề ôn thì tiến độ tăng ngay.
- Chưa nộp lượt nào thì không gửi được đóng góp, API trả 403. Nộp rồi thì gửi được, giáo viên duyệt, sinh viên nhận thông báo.
- Sinh viên khác không mở được đóng góp của bạn mình.
- Chấm sao, nhận xét, xem thay đổi, nhận một phần, từ chối.
- Chạy lại mọi bài kiểm tra cũ. Xem ảnh ở 1280px và 375px.

**Điều tự chọn**

- Sinh viên đề xuất thì không tải ảnh lên được. Ảnh có sẵn của câu vẫn giữ.
- Khung chat của AI tạo đề đổi một câu gợi ý, vì môn Giải tích không còn câu mẫu.

**Chưa kiểm tra:** ảnh trong `hinh/`, điện thoại thật, Firefox, Safari.

### Giai đoạn 7: Kết quả của lớp

| Màn hình | Cách mở, tài khoản `gv@demo.vn` |
|---|---|
| M14 Bảng điểm, Thống kê, AI nhận xét | `/assignments/3`, đã đóng, 6 bạn đã nộp |
| M14 Email nhắc | `/assignments/2?tab=emails`, có 1 thư lỗi để thử Gửi lại |
| M33 AI soạn đề ôn bù | `/assignments/3/make-up` |
| M4 Tiến độ, Bảng điểm | `/classes/1?tab=progress`, `/classes/1?tab=scores` |

**Đã kiểm tra** bằng Edge trên bản build:

- Tính lại điểm từ từng bài làm, khớp với bảng điểm, tab Thống kê, tab Tiến độ và tệp Excel.
- Microsoft Excel 16 mở được cả hai tệp, đúng tiếng Việt, điểm là số.
- Tên tệp: bỏ ký tự cấm, để trống, quá 80 ký tự, nhớ tên cho lần sau.
- Vắng để trống điểm. Bài ôn lấy điểm cao nhất và không vào điểm trung bình.
- Nhắc một bạn, nhắc cả lớp, chặn nhắc lại trong 24 giờ, thông báo dẫn đúng bài.
- AI nhận xét: đủ 5 bài mới chạy, mở lại không tốn lượt, có bài mới thì nhận xét lại được.
- Đề ôn bù: chọn phần, duyệt, đổi, bỏ, tải lại trang, giao cho lớp, sinh viên thấy bài.
- Giáo viên khác không xem được. Chạy lại mọi bài kiểm tra cũ. Xem ảnh ở 1280px và 375px.

**Điều tự chọn**

- Bảng điểm của lớp chỉ còn bài kiểm tra, theo đặc tả. Điểm bài ôn xem ở trang của bài đó.
- Mỗi lần đổi câu trong đề ôn bù tính một lượt AI, như bản mô phỏng.
- Danh sách sinh viên dưới 5 điểm nằm ở mục riêng, không nằm trong lời của AI.
- Bài đã đóng thì không gửi lại email nhắc.

**Chưa kiểm tra:** email thật và Gemini thật (API giả không gọi), ảnh trong `hinh/`, điện thoại thật, Firefox, Safari.

### Giai đoạn 6: Làm bài

| Màn hình | Cách mở |
|---|---|
| M15 Bài kiểm tra | `sv@demo.vn`, chế độ Kiểm tra, `/tests`, `/tests/2` |
| M16 Làm bài | Bấm Bắt đầu ở `/tests/2`. Thử mất mạng: F12, tab Network, chọn Offline |
| M17 Lịch sử làm bài | `/history`. `long@demo.vn` có bài tự nộp, `mai@demo.vn` có bài nộp bù |

Đường dẫn cũ `/take` thành `/tests`, `/results` thành `/history`.

**Đã kiểm tra** bằng Edge trên bản build:

- Đi hết một bài từ lớp đến kết quả.
- Mất mạng, chọn 2 câu, tải lại trang, có mạng: cả 2 câu được gửi, câu chọn sau cùng thắng.
- Lúc mất mạng có báo số câu chưa gửi, viền đứt, đồng hồ vẫn chạy, nút Nộp bài khóa. Máy chủ lỗi thì báo khác.
- Hết giờ lúc mất mạng: có mạng lại thì gửi bù trước, tải kết quả sau, điểm được chấm lại (2 thành 6 điểm).
- Quá 10 phút, đã xem đáp án, đã nộp ở cửa sổ khác hoặc gửi bù lần hai: bị từ chối, trang nói rõ lý do.
- Dữ liệu API lúc làm bài và phần lưu trên máy không có đáp án đúng.
- Lịch sử lọc được theo loại và lớp, tải lại còn bộ lọc, rời lớp vẫn còn bài cũ.
- Chạy lại mọi bài kiểm tra cũ. Xem ảnh ở 1280px và 375px.

Hạn 10 phút được thử bằng cách gọi thẳng hàm tính hạn, không ngồi chờ đủ 10 phút.

**Điều tự chọn**

- Rời trang khi còn câu chưa gửi thì hỏi lại. Bản mô phỏng không có bước này.
- Chỉ đổi dấu "cần xem lại" lúc mất mạng thì không tính là nộp bù.
- Đã bắt đầu Luyện câu sai thì coi như đã xem đáp án, để không xem đáp án rồi mới gửi bù.
- Ở chế độ Kiểm tra, Lịch sử làm bài mở sẵn tab Kiểm tra.

**Lưu ý:** đang mất mạng mà tải lại trang thì trình duyệt không mở được web. Đáp án vẫn còn trên máy, có mạng rồi mở lại bài là được gửi.

**Chưa kiểm tra:** ảnh trong `hinh/` (chưa có trên máy), điện thoại thật, Firefox, Safari.

### Giai đoạn 5: Bộ đề, giao bài

| Màn hình | Cách mở |
|---|---|
| M13 Bài đã giao | `gv@demo.vn`, `/assignments` |
| M13 Giao kiểm tra | `gv@demo.vn`, `/assignments/new?set=5`, đề này có 3 câu cài lỗi để thử soát đề |
| M13 Sửa bài | `gv@demo.vn`, `/assignments/4/edit` |
| M4 Tab Bài kiểm tra | `gv@demo.vn`, `/classes/1` |
| M10, M11, M12 Bộ đề, in đề | `gv@demo.vn`, `/sets`, `/sets/5/edit`, `/sets/1/print` |
| M2 Trang chủ kiểm tra | `sv@demo.vn`, chế độ Kiểm tra |

**Đã kiểm tra** bằng Edge trên bản build:

- Giao được bài kiểm tra và bài ôn cho lớp. Bấm đúp chỉ tạo một bài. Bài không còn mã.
- Soát đề báo 3 câu. Dùng gợi ý thì bộ đề lên phiên bản mới, bài đã giao trước đó vẫn 6 câu ở phiên bản 1. AI lỗi vẫn giao được.
- Xem thử đề của hai sinh viên. "Tất cả đều đúng" luôn cuối, câu đúng/sai không đảo, tải lại không đổi thứ tự, trộn rồi vẫn chấm đúng.
- Email chờ gửi đúng 24 giờ trước giờ mở. Giao gấp thì gửi ngay. Người vào lớp muộn, rời lớp, đổi giờ, hủy bài đều đúng.
- Có người làm thì khóa các cài đặt, chỉ đổi được giờ đóng và lúc xem đáp án. API cũng chặn.
- Người ngoài lớp nhận 404. Bài ôn của lớp không lộ ra kho đề công khai.
- In được bản có và không có đáp án.
- Chạy lại mọi bài kiểm tra cũ. Xem ảnh ở 1280px và 375px.

**Điều tự chọn**

- Mỗi lần bấm Dùng gợi ý lưu một phiên bản mới của bộ đề.
- Còn câu AI báo chưa xem thì nhắc trước, rồi mới tới các cảnh báo khác.
- Bài chưa đóng và chưa ai làm thì nút là Hủy bài, có báo cho lớp. Bài đã đóng thì là Xóa.
- Ô nhập mã ở trang Vào bài bỏ luôn từ giai đoạn này, vì bài kiểm tra không còn mã.
- Bài mẫu "Kiểm tra quy trình phần mềm" chuyển vào lớp CNPM K21 nhóm 2. Lớp này có 7 sinh viên.

**Chưa xong:** tab Email nhắc và nút Gửi lại (giai đoạn 7). Email và Gemini đều là mẫu, chưa gọi thật.

**Chưa kiểm tra:** ảnh trong `hinh/` (chưa có trên máy), điện thoại thật, Firefox, Safari.

### Giai đoạn 3: Lớp học, thông báo (kèm phần thiếu của giai đoạn 1 và 2)

| Màn hình | Cách mở |
|---|---|
| M4 Lớp học | `gv@demo.vn`, `/classes`, `/classes/1?tab=requests`, `/classes/1?tab=posts` |
| M4 Lớp của tôi | `sv@demo.vn`, `/my-classes`, `/my-classes/1` |
| M4 Xin vào lớp | `sv2@demo.vn`, `/my-classes?join=1`, mã `H4TW9X` |
| M4 Yêu cầu bị từ chối | `kiet@demo.vn`, `/my-classes` |
| M1 Xác nhận email | Đăng ký tài khoản mới, liên kết nằm ở cửa sổ dòng lệnh |
| M3 Mã số sinh viên | `sv2@demo.vn`, `/profile?tab=info` |

**Đã kiểm tra** bằng Edge trên bản build:

- `sv2` xin vào, giáo viên từ chối kèm lý do, sinh viên gửi lại, giáo viên nhận. Cả hai thấy thông báo.
- Lớp khóa mã không gửi được yêu cầu, kể cả khi khóa giữa lúc sinh viên đang điền. Đổi mã vẫn giữ yêu cầu chờ.
- Sai mã 10 lần thì phải chờ. Bấm đúp không tạo hai yêu cầu, hai thành viên hoặc hai thông báo.
- Sinh viên hủy khi giáo viên đang mở trang thì báo yêu cầu không còn.
- Chưa được nhận thì API trả 404. Sinh viên không nhận được mã lớp, email và điểm của bạn khác.
- Chưa xác nhận email thì chưa đăng nhập được. Liên kết dùng một lần, gửi lại tối đa 3 lần mỗi giờ.
- Chạy lại mọi bài kiểm tra cũ. Xem ảnh ở 1280px và 375px.

**Điều tự chọn**

- Tab Tiến độ chưa hiện, vì làm ở giai đoạn 7.
- Nút Hủy yêu cầu cũng dùng để xóa yêu cầu đã bị từ chối khỏi danh sách.
- Từ chối nhiều yêu cầu cùng lúc: API có, giao diện chỉ có nút cho từng người.
- Lưu trữ lớp thì yêu cầu đang chờ bị từ chối với lý do "Lớp đã lưu trữ."
- `nam1@demo.vn` đổi thành `sv2@demo.vn` theo bảng tài khoản mẫu.

**Chưa kiểm tra:** ảnh trong `hinh/` (chưa có trên máy), điện thoại thật, Firefox, Safari.

### Bậc học và năm sinh

- Đã bỏ lớp 1-12, kì chuyển cấp, đếm ngược ngày thi, biểu đồ thi thử và các API đi kèm.
- Có ô Năm sinh ở đăng ký và hồ sơ. Ô Ngành để trống lúc đăng ký, sinh viên phải tự chọn.
- Trang chủ gợi ý môn của năm đang học trước, rồi mới tới năm khác.
- Môn mẫu Toán 10, Toán 12 thay bằng Giải tích. Mã `TOAN12` thành `GTICH1`.

Các mục bên dưới ghi lại những giai đoạn trước, có chỗ nhắc lớp 1-12 và nay không còn đúng.

## Rà lại độ dễ dùng (sau canh chỉnh)

Đo tự động 50 trang ở 1280px và 375px, cả nền sáng và nền tối.

- Viền khi dùng phím Tab đậm hơn trên nền sáng, và dùng màu vàng sáng trên menu.
- Các chỗ bấm nhỏ được nới lên khoảng 44px: ô chọn câu, chọn đáp án đúng, nút Bỏ, Xóa, nút đổi chế độ, liên kết chủ đề.
- Mỗi trang có tên tab riêng, xem `src/lib/usePageTitle.js`.
- Nút sẫm đi khi nhấn. Tiêu đề dài chia dòng đều hơn. Số trong bảng thẳng cột.
- Còn lại: thanh dưới trên điện thoại có 7 mục, chữ khoảng 10px. Muốn chữ to hơn thì phải bớt mục.

## Canh chỉnh giao diện (sau giai đoạn 10)

Chỉ sửa cách trình bày, không đổi chức năng. Sửa ở `src/styles/components.css`, `src/styles/layout.css` và một class trong `AssignmentsPage.jsx`.

- Ô nhập, ô chọn, ô ngày giờ và ô chọn tệp cao bằng nhau, chữ bên trong thẳng lề.
- Trang chủ: thẻ chức năng 3 cột trên máy tính, 2 cột trên máy tính bảng và điện thoại.
- Thẻ môn học và hai khung cạnh nhau cao bằng nhau.
- Danh sách: nút, mã và nhãn thẳng cột giữa các dòng. Bỏ đường kẻ đôi dưới hàng tab.
- Nút Tạo đề và dòng "Môn này học ở năm..." ngang hàng với ô Môn.
- Bảng số trên điện thoại không còn bị ngắt giữa số.

Đã xem ảnh các trang chính ở 1280px và 375px, một số trang ở 768px và 1024px, và chạy lại các bài kiểm tra cũ.

## Giai đoạn 10 của gói cũ: Quản trị và rà lại

Đã đủ 32 màn hình M1 đến M32. Không còn trang nào ghi "Đang xây dựng".

### Màn hình đã xong

| Màn hình | Cách mở |
|---|---|
| M21 Quản trị, tab Tài khoản | `admin@demo.vn`, `/admin` |
| M21 Quản trị, tab Môn học | `admin@demo.vn`, `/admin?tab=subjects` |
| M21 Quản trị, tab Sử dụng AI | `admin@demo.vn`, `/admin?tab=ai` |
| Thanh nhắc bài làm dở | `sv@demo.vn`, bắt đầu một bài rồi sang trang khác |

### Đã kiểm tra

Chạy tự động bằng Edge trên bản build: 71 mục mới và 663 mục của chín giai đoạn trước.

- Mở lần lượt 32 màn hình ở 1280px và 375px: không lỗi, không cuộn ngang, thẳng lề, thanh dưới không che nút, ô nhập có nhãn.
- Khóa tài khoản thì người đó bị đưa ra ở yêu cầu tiếp theo. Mở khóa thì bài đang làm vẫn còn.
- Ngừng dùng môn thì không chọn mới được. Câu hỏi, lớp và bộ đề cũ vẫn mở được.
- Đổi giới hạn AI có hiệu lực ngay. Vượt giới hạn thì bị chặn, đặt 0 là tắt AI.
- Thanh nhắc có ở các trang của sinh viên, trừ trang làm bài. Hết giờ thì thanh tự mất.
- Chữ đủ rõ ở 8 màu, nền sáng và tối: đo tự động ở trang quản trị, tài liệu và hồ sơ.
- `npm run dev:mock` khởi động được, trang và API đều trả lời.

### Đã sửa ở các trang cũ

- Sửa bộ đề của môn đã ngừng dùng thì môn bị đổi sang môn khác. Nay giữ đúng môn cũ.
- Trang thêm câu hỏi, tạo bộ đề bị hỏng khi không còn môn nào đang dùng. Nay có lời báo.
- Xóa trang tạm "Đang xây dựng" và các đoạn CSS không còn dùng.

### Chưa xong hoặc chưa kiểm tra

- Chưa thử trên điện thoại thật, Firefox, Safari, trình đọc màn hình, phần mềm Excel và máy in thật.
- Số liệu dùng AI của các ngày trước là số mẫu.

### Điều tự chọn

- Đổi tên chủ đề bằng cách bấm vào tên. Đặc tả có việc này, bản mô phỏng chưa có.
- Thêm ô chọn hôm nay, 7 ngày, 30 ngày và bảng theo ngày, theo đặc tả H3.
- Hỏi lại khi ngừng dùng hoặc dùng lại môn.
- Giới hạn AI ban đầu là 20 lượt cho cả hai vai trò. Bản mô phỏng để sinh viên 10 lượt.
- Còn nhiều bài làm dở thì nhắc bài sắp hết giờ nhất.

## Giai đoạn 9: AI tạo đề, câu sai, tiến bộ

### Màn hình đã xong

| Màn hình | Cách mở |
|---|---|
| M32 AI tìm trên mạng và tạo đề | `gv@demo.vn` hoặc `sv@demo.vn`, `/ai-quiz` |
| M18 Luyện câu sai | `sv@demo.vn`, `/review-wrong` |
| M19 Tiến bộ | `my@demo.vn`, `/progress` |
| M3 Hồ sơ, tab Kết quả học | `my@demo.vn`, `/profile` |
| M3 Hồ sơ, tab Hoạt động | `gv@demo.vn`, `/profile` |

### Đã kiểm tra

Chạy tự động bằng Edge trên bản build: 92 mục mới và 571 mục của tám giai đoạn trước.

- Sáu câu chat ở mục 8.4 đúng, cả khi gõ không dấu.
- Đang có bài kiểm tra chưa nộp thì mọi nút AI bị khóa và API từ chối. Nộp xong dùng lại được ngay.
- Sinh viên chưa bấm Xem đáp án thì API không gửi đáp án. Người khác không mở được đề AI của bạn.
- Giáo viên phải duyệt câu trước khi đưa vào bộ đề.
- Trả lời đúng khi luyện thì câu ra khỏi danh sách câu sai.
- Hồ sơ không hiện điểm chưa đến lúc xem.
- Không cuộn ngang ở 375px, thanh dưới không che nút. Xem ảnh chụp chế độ tối.

### Đã sửa ở các trang cũ

- Nguồn của câu hỏi AI hiện cả ở kho câu hỏi, đề công khai và trang kết quả.
- Số câu sai ở trang chủ không tính câu chưa được xem đáp án.

### Chưa xong hoặc chưa kiểm tra

- AI đang dùng dữ liệu mẫu, chưa tìm trên mạng thật. Chỉ có câu mẫu cho Công nghệ phần mềm, Cơ sở dữ liệu và Toán 10.
- Chưa thử trường hợp AI chạy bị lỗi giữa chừng, vì API giả không tạo ra lỗi này.
- Chưa thử trên điện thoại thật, Firefox, Safari và trình đọc màn hình.

### Điều tự chọn

- Yêu cầu trên 20 câu thì tạo 20 câu và nói rõ, theo đặc tả. Bản mô phỏng thì từ chối.
- Tiến bộ mở sẵn môn làm gần đây nhất. Hồ sơ mở sẵn tab kết quả.
- Hai chủ đề "Mô hình hóa" và "Thống kê lớp 10" cố ý để nguồn chưa kiểm tra, để thấy được cảnh báo.
- Thêm môn mẫu "Toán 10" và 15 câu mẫu Cơ sở dữ liệu.
- Tải lại trang khi đang luyện câu sai thì bắt đầu lượt luyện mới.

## Giai đoạn 8: Đề ôn công khai

### Màn hình đã xong

Mở bằng `gv@demo.vn`. Sinh viên dùng `sv@demo.vn`, nhập mã `ONCSDL`.

| Màn hình | Đường dẫn |
|---|---|
| M22 Kho đề ôn tập | `/public-sets`, sinh viên: `/public-sets?code=ONCSDL` |
| M23 Chi tiết đề: câu hỏi, đánh giá, đóng góp | `/public-sets/11` (đề của mình), `/public-sets/15` (đề người khác) |
| M24 Đề xuất thay đổi | `/public-sets/15/suggest` |
| M25 Đóng góp, duyệt đóng góp | `/contributions`, `/contributions/1` |

### Đã kiểm tra

Chạy tự động bằng Edge trên bản build: 64 mục mới và 507 mục của bảy giai đoạn trước.

- Lọc, sắp xếp, tải lại trang vẫn còn bộ lọc. Đề kiểm tra không có trong kho.
- Sinh viên chưa làm thì API không gửi đáp án và không chấm sao được. Chấm nhiều lần vẫn tính một lượt.
- Thêm, sửa, đề nghị xóa câu rồi gửi. Đề gốc không đổi cho đến khi được duyệt.
- Xem thay đổi ngay trong danh sách. Nhận hết, nhận một phần, chỉnh sửa rồi nhận, từ chối.
- Câu đã được sửa hoặc bỏ sau khi gửi thì có cảnh báo. Duyệt ở hai cửa sổ không tạo thêm phiên bản.
- Không cuộn ngang ở 375px, thanh dưới không che nút. Xem ảnh chụp chế độ tối.

### Đã sửa ở các trang cũ

- Ô đang báo lỗi có thể mất chữ đầu tiên vừa gõ. Lỗi này do lần sửa ở giai đoạn 7.

### Chưa xong hoặc chưa kiểm tra

- Chưa thử trên điện thoại thật, Firefox, Safari và trình đọc màn hình.
- Chưa thử đề xuất câu có ảnh trên giao diện.

### Điều tự chọn

- Lý do đóng góp là bắt buộc theo đặc tả E9. Bản mô phỏng không bắt buộc.
- Ô sửa câu khi đề xuất dùng lại ô soạn câu hỏi, nên sửa được cả chủ đề, độ khó và ảnh.
- Hỏi lại khi xóa nhận xét, và khi rời trang lúc chưa gửi đề xuất hoặc chưa hoàn tất duyệt.
- Mọi giáo viên đều xem được các đóng góp của một đề công khai, như bản mô phỏng.

## Giai đoạn 7: Môn học và tài liệu

### Màn hình đã xong

M27 đến M30 mở bằng `sv@demo.vn` (đại học) hoặc `hs12@demo.vn` (lớp 12). M31 mở bằng `gv@demo.vn`.

| Màn hình | Đường dẫn |
|---|---|
| M27 Xem theo môn | `/subjects` |
| M28 Chi tiết môn theo học kì | `/course-terms/292`, kì chuyển cấp: `/course-terms/177?term=cc` |
| M29 Đọc tài liệu | `/materials/22` |
| M30 Tất cả tài liệu ôn | `/library` |
| M31 Tài liệu ôn của giáo viên | `/my-materials`, `/my-materials/new` |

### Đã kiểm tra

Chạy tự động bằng Edge trên bản build: 67 mục mới và 440 mục của sáu giai đoạn trước.

- Đủ lớp 1 đến 12, 8 ngành cao đẳng và 8 ngành đại học. Lớp 9 và 12 có kì chuyển cấp.
- Bấm Đã học hoặc nộp một đề ôn thì tiến độ tăng ngay. Đăng nhập lại vẫn còn.
- Đếm ngược ngày thi, đổi và xóa ngày thi, biểu đồ điểm thi thử.
- Lọc tài liệu theo nhiều điều kiện, tải lại trang vẫn còn bộ lọc. Không hiện đề kiểm tra.
- Giáo viên đăng, xóa tài liệu. Bấm đúp không tạo hai bản. Không xóa được tài liệu của người khác.
- Không cuộn ngang ở 375px, thanh dưới không che nút. Xem ảnh chụp chế độ tối.

### Đã sửa ở các trang cũ

- Bấm nhanh hai bộ lọc thì bộ lọc trước bị mất (kho câu hỏi, tất cả tài liệu ôn). Chuyển câu khi làm bài cũng phản hồi ngay.
- Ở mọi biểu mẫu, sửa ô bị lỗi thì dòng báo lỗi của ô đó biến mất.

### Chưa xong hoặc chưa kiểm tra

- Tài liệu mẫu chỉ có ở Toán lớp 12, Cơ sở dữ liệu (cao đẳng) và Công nghệ phần mềm (đại học). Môn khác ghi "Chưa có tài liệu".
- Tab Đề ôn tập của giáo viên và phần xem, đánh giá đề còn "Đang xây dựng", làm ở giai đoạn 8.
- Chưa thử trên điện thoại thật, Firefox, Safari và trình đọc màn hình.

### Điều tự chọn

- Môn thi thứ ba vào lớp 10 chỉ giải thích bằng chữ như bản mô phỏng, chưa có ô chọn.
- Ngày thi tốt nghiệp mẫu có ghi rõ là lịch dự kiến.
- Bộ lọc nằm trên đường dẫn.
- Thêm tài khoản mẫu `tuan@demo.vn` (giáo viên Toán, mã ôn tập `TOAN12`). `gv@demo.vn` giờ có 4 bộ đề.

## Giai đoạn 6: Làm bài

### Màn hình đã xong

Mở bằng `sv@demo.vn`. `mai@demo.vn` có sẵn một bài kiểm tra đã nộp.

| Màn hình | Đường dẫn |
|---|---|
| M15 Vào bài | `/take`, `/take/2` (kiểm tra), `/take/1` (ôn tập) |
| M16 Làm bài | Bấm Bắt đầu |
| M17 Bài đã làm, kết quả | `/results`, hoặc nộp một bài |

Nhập mã ôn tập, ví dụ `ONTAP1`, thì mở danh sách đề ở `/public-sets?code=ONTAP1`.

### Đã kiểm tra

Chạy tự động bằng Edge trên bản build: 63 mục mới và 377 mục của năm giai đoạn trước đều đạt.

- Đi hết một bài từ nhập mã đến xem kết quả. Bấm Bắt đầu hai lần chỉ tạo một lượt.
- Tải lại trang giữa chừng vẫn còn câu đang xem, đáp án, dấu xem lại và giờ.
- Dữ liệu API không có đáp án khi đang làm, hoặc khi chưa đến lúc xem.
- Mất mạng thì đáp án còn trên trang và tự gửi lại khi có mạng. Nộp lúc mất mạng thì bấm lại được.
- Bài 1 phút chờ hết giờ thật: hệ thống tự nộp với đáp án đã lưu.
- Mở hai cửa sổ thì đáp án gửi sau được giữ. Nộp ở cửa sổ này thì cửa sổ kia chuyển sang kết quả.
- Không mở được bài của lớp khác và kết quả của người khác. Nhập sai mã 10 lần thì phải chờ.
- Không cuộn ngang ở 375px, thanh dưới không che nút, chọn đáp án bằng phím mũi tên. Xem ảnh chụp chế độ tối.

### Chưa xong hoặc chưa kiểm tra

- Các nút "Xem câu hỏi và đánh giá", "Đánh giá đề", "Về môn học", "Chọn tài liệu" mở trang "Đang xây dựng", làm ở giai đoạn 7 và 8.
- Chưa thử trên điện thoại thật, Firefox, Safari và trình đọc màn hình.
- Chưa thử giáo viên gia hạn khi sinh viên đang làm trên giao diện thật, mới thử phần chỉnh lại đồng hồ.

### Điều tự chọn

- Mã ôn tập luôn mở danh sách đề, kể cả khi giáo viên chỉ có một đề.
- Thêm nút "Đánh giá đề" ở kết quả ôn tập vì đặc tả F6 yêu cầu. Bản mô phỏng không có.
- Nút Giải thích chỉ có ở câu sai hoặc bỏ trống. Xem lại lời giải thích cũ không tốn lượt AI.
- Rời trang khi còn đáp án chưa gửi được thì được hỏi lại.
- Thông báo "Bài mới" và "Sắp đóng" dẫn thẳng đến trang vào bài.
- Đã xóa trang làm bài cũ và đường dẫn `/student`.

### Ý kiến thêm, chưa làm

- Bài kiểm tra không gắn lớp: sinh viên đoán được số trên đường dẫn thì vào được mà không cần mã. Backend nên chỉ cho vào sau khi nhập đúng mã.

## Giai đoạn 5: Bộ đề và giao bài

### Màn hình đã xong

Mở bằng `gv@demo.vn`.

| Màn hình | Đường dẫn |
|---|---|
| M10 Danh sách bộ đề, mã ôn tập chung, chia sẻ, sao chép | `/sets` |
| M11 Soạn bộ đề, tạo tự động, lịch sử phiên bản | `/sets/new`, `/sets/1/edit` |
| M12 Xem và in bộ đề | `/sets/1/print` |
| M13 Bài đã giao, giao bài, sửa bài | `/assignments`, `/assignments/new` |
| M14 Kết quả: bảng điểm, bài làm, thống kê | `/assignments/3` có sẵn 6 bài nộp mẫu |

### Đã kiểm tra

Chạy tự động bằng Edge trên bản build: 94 mục mới và 283 mục của bốn giai đoạn trước đều đạt.

- Tạo được đề kiểm tra và đề ôn tập. Lấy câu tự động đúng số theo bảng, thiếu câu thì báo tại dòng.
- Sửa bộ đề hoặc sửa câu trong ngân hàng không làm đổi bài đã giao. Khôi phục tạo phiên bản mới.
- In bản có và không có đáp án. Bản không có đáp án không có dấu hiệu nào của đáp án. Khi in chỉ còn phần bài.
- Mã trùng, giờ sai thì báo tại ô. Có người làm rồi thì khóa cài đặt, API cũng chặn.
- Đóng bài thì lượt đang làm được nộp. Điểm trong Excel khớp với trang, thống kê khớp với tính tay.
- Chia sẻ, sao chép, ngừng chia sẻ. Người nhận không sửa được bản gốc.
- Sinh viên không nhận được đáp án khi đang làm, hoặc khi bài đặt "Sau khi đóng bài" mà chưa đóng.
- Không cuộn ngang ở 375px, xem ảnh chụp chế độ tối.

### Chưa xong hoặc chưa kiểm tra

- Trang làm bài và kết quả của sinh viên vẫn là giao diện cũ, chỉ sửa để dùng được dữ liệu mới. Làm lại ở giai đoạn 6.
- Nút "Đánh giá và đóng góp" mở trang "Đang xây dựng", làm ở giai đoạn 8.
- Chưa in ra giấy thật, chỉ kiểm tra bằng chế độ in của trình duyệt.
- Chưa chờ thật đến giờ mở, mốc 24 giờ và giờ đóng để xem thông báo tự gửi.
- Chưa thử trên điện thoại thật, Firefox và Safari.

### Điều tự chọn

- Tab Chọn câu có thêm lọc từ khóa, chủ đề, độ khó vì đặc tả E1 yêu cầu. Bản mô phỏng không có.
- Lấy câu tự động khi đã có câu thì hỏi lại, vì các câu cũ sẽ bị thay.
- Cảnh báo khi giao bài hiện trong hộp thoại, bấm "Vẫn giao" để tiếp tục.
- Bảng điểm sắp xếp bằng cách bấm tên cột, giống bảng điểm của lớp.
- Giao bài xong hiện mã. Bỏ nút "Xem như sinh viên" vì chỉ có trong bản mô phỏng.
- Có lỗi thì con trỏ tự về ô sai đầu tiên, áp dụng cho mọi biểu mẫu.
- Trang chủ giáo viên chỉ tính bài kiểm tra là "bài đang mở". Đề ôn tập nằm ở trang Bộ đề.
- Đề mẫu Kiểm tra CNPM đổi sang ba câu khác, để không trùng câu với đề ôn tập công khai. Thêm 4 sinh viên và một bài đã đóng để xem thống kê.

### Ý kiến thêm, chưa làm

- Đặc tả có API xóa bộ đề nhưng bản mô phỏng không có nút xóa, nên chưa làm nút này.
- Rời trang soạn bộ đề khi chưa lưu thì mất phần đang soạn. Nên có hộp hỏi lại như trang duyệt câu nháp.

## Giai đoạn 4: Câu hỏi

### Màn hình đã xong

Mở bằng `gv@demo.vn`. `gv2@demo.vn` chưa có câu nào, dùng để xem trạng thái trống.

| Màn hình | Đường dẫn |
|---|---|
| M5 Ngân hàng câu hỏi | `/questions` |
| M6 Soạn và sửa câu hỏi | `/questions/new`, `/questions/1/edit` |
| M7 Nhập câu hỏi từ Excel | `/questions/import` |
| M8 Sinh câu hỏi từ tài liệu | `/generate` |
| M9 Duyệt câu nháp | `/generate`, sau khi bấm Sinh câu hỏi |

### Đã kiểm tra

Chạy tự động bằng Edge trên bản build: 73 mục mới và 210 mục của ba giai đoạn trước đều đạt.

- Thêm được cả ba loại câu, có ảnh và chủ đề mới. Lỗi báo tại ô, giữ chữ đã nhập.
- Câu AI chưa duyệt không vào ngân hàng. Câu đã duyệt mà còn sai thì không lưu câu nào.
- Tệp Excel có một dòng lỗi thì không lưu dòng nào, kể cả khi gọi thẳng API. Tệp xuất ra nhập lại được.
- Bộ lọc và số trang còn nguyên sau khi tải lại. Xóa câu thì đề đã tạo vẫn đủ câu.
- AI lỗi thì tài liệu, cài đặt và câu nháp cũ vẫn còn. Hết lượt thì khóa nút và báo giờ dùng lại.
- Rời trang duyệt khi còn câu nháp thì được hỏi lại. Bấm đúp nút lưu chỉ lưu một lần.
- Sinh viên và giáo viên khác không mở được câu hỏi. Không cuộn ngang ở 375px. Có xem ảnh chụp chế độ tối của trang ngân hàng.

### Chưa xong hoặc chưa kiểm tra

- API giả chưa đọc được PDF, nó báo dán văn bản. DOCX thì đọc được.
- Máy này không có Excel nên chưa mở thử tệp `.xlsx` bằng Excel, và chưa nhập thử tệp do Excel lưu.
- Trang tạo đề và làm bài cũ chưa dùng được câu nhiều đáp án, danh sách chọn câu ẩn loại này. Trang tạo đề thay ở giai đoạn 5, trang làm bài thay ở giai đoạn 6.
- Tab "Tìm trên mạng" mở trang "Đang xây dựng", làm ở giai đoạn 9.
- Chưa thử trên điện thoại thật, Firefox và Safari.

### Điều tự chọn

- Còn câu chưa duyệt mà bấm lưu thì hỏi lại, vì những câu đó sẽ bị bỏ.
- Câu nháp trùng với ngân hàng thì hiện số câu bị trùng và cho chọn Vẫn lưu.
- Sửa một câu thì câu đó lên đầu danh sách, vì xếp theo lần sửa gần nhất.
- Đổi bộ lọc thì bỏ các câu đang chọn, để không xóa nhầm câu không còn nhìn thấy.
- Câu nháp mẫu được ghép từ chính văn bản dán vào, có ghi "(lựa chọn mẫu)". Xin từ 6 câu trở lên thì câu thứ tư cố ý có trích dẫn sai để thấy cảnh báo.
- Trang duyệt nháp nằm cùng đường dẫn `/generate`, tải lại trang sẽ mất câu nháp (trình duyệt có hỏi trước).

## Giai đoạn 3: Lớp học và thông báo

### Màn hình đã xong

| Màn hình | Đường dẫn | Tài khoản |
|---|---|---|
| M4 Danh sách lớp, tạo lớp | `/classes` | `gv@demo.vn` |
| M4 Chi tiết lớp: bài giao, thành viên, bảng điểm | `/classes/1` | `gv@demo.vn` |
| M4 Vào lớp bằng mã, bài của lớp, rời lớp | `/classes`, `/classes/1` | `sv@demo.vn`, `bao@demo.vn`, `chi@demo.vn` |
| M20 Thông báo và số chưa đọc ở chuông | `/notifications` | `sv@demo.vn`, `gv@demo.vn` |

Mã lớp mẫu để thử vào lớp: `P8ZK3R` (dùng `sv@demo.vn`).

### Đã kiểm tra

Chạy tự động bằng Edge trên bản build: 58 mục mới, 50 mục của giai đoạn 2 và 102 mục của giai đoạn 1 đều đạt.

- Giáo viên tạo lớp có mã 6 ký tự, sinh viên vào lớp bằng mã và thấy bài của lớp.
- Mã sai, mã cũ sau khi đổi, mã của lớp đã lưu trữ đều báo không tìm thấy lớp. Đã ở trong lớp thì mở thẳng trang lớp.
- Đang làm bài thì không rời được lớp. Lớp còn bài đang mở thì không lưu trữ được.
- Xóa sinh viên khỏi lớp thì người đó không mở được lớp, điểm cũ vẫn còn trong bảng điểm.
- Điểm trong tệp xuất ra khớp với bảng. Sắp xếp theo tên và điểm.
- Mở thông báo thì chuông giảm số, đánh dấu tất cả đã đọc, tải lại vẫn giữ.
- Bấm đúp nút Tạo lớp chỉ tạo một lớp. Không cuộn ngang ở 375px.

### Chưa xong hoặc chưa kiểm tra

- Nút Giao bài cho lớp và Kết quả mở trang "Đang xây dựng", làm ở giai đoạn 5.
- API giả mới tự tạo thông báo "Bài đã đóng". Các loại khác là dữ liệu mẫu, thêm dần khi làm tới bài giao, xem đáp án và đóng góp.
- Chưa mở thử tệp xuất ra bằng Excel, chỉ đọc nội dung tệp.
- Chưa chờ đủ 60 giây để xem chuông tự cập nhật.

### Điều tự chọn

- Lúc đầu API giả xuất `.csv`. Từ giai đoạn 4 đã đổi sang `.xlsx`.
- Có thêm nút Sửa tên lớp. Bản mô phỏng không có nút này nhưng đặc tả B1 yêu cầu.
- Bài kiểm tra của lớp chỉ thành viên vào được bằng mã. Đề ôn tập thì ai có mã cũng làm được.
- Bảng điểm có dòng "(đã rời lớp)" cho người đã rời lớp mà từng nộp bài.
- Danh sách sinh viên xếp theo tên gọi trước, rồi tới họ.
- Dữ liệu mẫu thêm 2 sinh viên, 1 lớp đã lưu trữ và 4 thông báo.

## Giai đoạn 2: Trang chủ và tài khoản

### Màn hình đã xong

| Màn hình | Đường dẫn | Tài khoản |
|---|---|---|
| M2 Trang chủ giáo viên | `/` | `gv@demo.vn` có dữ liệu, `gv2@demo.vn` chưa có gì |
| M2 Trang chủ sinh viên, chế độ Ôn tập và Kiểm tra | `/` | `sv@demo.vn`, `cd@demo.vn`, `hs12@demo.vn` |
| M2 Trang chủ quản trị viên | `/` | `admin@demo.vn` |
| M3 Hồ sơ, tab Thông tin tài khoản | `/profile` | mọi tài khoản |

Trang chọn chế độ (M26) có thêm dòng tiến độ và số bài kiểm tra đang chờ.

### Đã kiểm tra

Chạy tự động bằng Edge trên bản build: 50 mục mới và 102 mục của giai đoạn 1 đều đạt.

- Trang chủ đúng môn theo lớp, ngành. Đổi lớp 12 sang lớp 9, sang cao đẳng Kế toán thì trang chủ đổi theo, đổi lại lớp 12 thì tiến độ vẫn còn.
- Số câu hỏi khớp trang câu hỏi. Nộp bài xong thì điểm, số câu sai, số bài đã làm đổi theo.
- Mọi liên kết trên trang chủ của giáo viên, học sinh lớp 12 (Ôn tập) và quản trị viên đều mở được.
- Đổi tên thì thanh trên đổi ngay. Đổi mật khẩu xong thì mật khẩu cũ không đăng nhập được.
- Lỗi báo tại ô, bấm đúp chỉ lưu một lần, trạng thái đang tải, lỗi kèm nút Thử lại.
- Không cuộn ngang ở 375px.

### Chưa xong hoặc chưa kiểm tra

- Tab Kết quả học và Hoạt động ở Hồ sơ hiện "Đang xây dựng", làm ở giai đoạn 9.
- Mục "Sắp mở" và giờ đóng bài đã viết nhưng chưa thử được, vì đề mẫu cũ không có giờ mở, giờ đóng.
- API giả chưa làm token cũ hết hiệu lực khi đổi mật khẩu. Backend cần làm phần này.

### Điều tự chọn

- Mở Hồ sơ thì vào tab Thông tin tài khoản trước, vì tab kia chưa làm.
- Bấm Vào bài hoặc nhập mã ở trang chủ thì sang trang nhập mã cũ, mã được điền sẵn. Đồng hồ chưa chạy ở bước này.
- Mã ôn tập tạm mở trang làm bài cũ, nên web chuyển sang chế độ Kiểm tra. Giai đoạn 6 và 8 sẽ sửa.
- Ô Soạn câu hỏi tạm mở trang Câu hỏi, ô Tạo bộ đề tạm mở trang đề cũ.
- Dữ liệu mẫu thêm 3 lớp, 1 đóng góp chờ duyệt và danh sách tài liệu của 3 môn. Câu hỏi, đề và lượt làm giữ nguyên.

## Giai đoạn 1: Khung trang và đăng nhập

### Màn hình đã xong

| Màn hình | Đường dẫn | Tài khoản |
|---|---|---|
| M1 Đăng nhập, đăng ký, quên và đặt lại mật khẩu | `/login`, `/register`, `/forgot-password`, `/reset-password?token=demo` | |
| M26 Chọn chế độ | `/mode` | `sv@demo.vn`, `cd@demo.vn`, `hs12@demo.vn` |
| Khung trang, menu, bảng Giao diện | mọi trang sau khi đăng nhập | thêm `gv@demo.vn`, `gv2@demo.vn`, `admin@demo.vn` |

Mật khẩu gõ gì cũng được. Cách chạy: mở hai cửa sổ lệnh, chạy `npm run mock` và `npm run dev`.

Trang cũ vẫn mở được trong khung mới: `/questions`, `/generate`, `/exams` (menu Bộ đề), `/student` (menu Vào bài). Trang làm bài đổi từ `/student/attempts/:id` sang `/attempts/:id`. Các mục khác hiện "Đang xây dựng".

### Đã kiểm tra

Chạy tự động bằng Edge trên bản build, 103 mục đều đạt:

- Đăng nhập đủ 4 loại tài khoản, tài khoản bị khóa, sai mật khẩu; đăng ký; quên và đặt lại mật khẩu; bấm đúp chỉ gửi một lần.
- Menu của từng vai trò, tự đổi chế độ, mở đường dẫn của vai trò khác thì báo không có quyền.
- 8 màu ở chế độ sáng và tối đều đủ tương phản chữ (từ 4.5 trở lên), tải lại trang vẫn giữ lựa chọn.
- Lề tiêu đề và thanh trên thẳng nhau ở 1280px, không cuộn ngang ở 390px và 375px, thanh dưới không che nút.
- Trạng thái đang tải, lỗi kèm nút Thử lại, mất kết nối.
- Làm và nộp một bài trong khung mới, không có lỗi trong console.

### Chưa kiểm tra

- Chưa so với ảnh trong `hinh/` vì không có thư mục này, chỉ so với bản mô phỏng.
- Chưa thử trên điện thoại thật, Firefox và Safari.
- Chưa bấm thử lại hết các chức năng sinh câu hỏi bằng AI, tạo đề, sửa và xóa câu hỏi trong khung mới.
- Chưa chạy lại `npm run dev:mock` sau khi tách API giả.
- Chưa xem hình hoa mai của tháng 1 và 2.

### Điều tự chọn

- Sinh viên đăng nhập xong luôn qua trang chọn chế độ, sau đó về trang đang định mở.
- Đăng xuất thì xóa chế độ đã chọn, giữ màu giao diện.
- Trang làm bài làm sáng mục Kết quả trên menu.
- Trang đang làm bài và trang xem kết quả đều ẩn nút đổi chế độ.
- Chuông chưa có số thông báo, sẽ làm cùng trang Thông báo.
- Màn hình thấp thì menu thu gọn để đủ chỗ cho mọi mục.
