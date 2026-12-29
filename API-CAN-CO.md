# API cần có

Danh sách API mới mà giao diện đang gọi, ghi thêm sau mỗi giai đoạn. Bản mẫu chạy được nằm trong `mock/server.js`.

**Quy ước chung**

- Mọi đường dẫn bắt đầu bằng `/api`. Gửi và nhận JSON.
- Sau khi đăng nhập, giao diện gửi `Authorization: Bearer <token>`.
- Lỗi trả về `{ "message": "...", "fields": { "email": "..." } }`. `fields` chỉ cần khi lỗi thuộc một ô nhập, giao diện sẽ hiện lỗi ngay dưới ô đó.
- `401`: phiên hết hạn. `403`: không có quyền. `409`: trùng hoặc sai trạng thái.

## Giai đoạn 1

| API | Gửi lên | Trả về | Mã lỗi |
|---|---|---|---|
| `GET /catalog` | | `Catalog` | |
| `GET /catalog/majors` | | `Major[]` | |
| `POST /auth/register` | `{ fullName, birthYear, email, password, role }`, sinh viên thêm `level, majorId, studyYear` | `{ email }`, chưa đăng nhập | `400` sai dữ liệu, `409` trùng email, đều có `fields` |
| `POST /auth/verify-email` | `{ token }` | `{ message }` | `400` liên kết hết hạn hoặc đã dùng |
| `POST /auth/resend-verification` | `{ email }` | `{ message }`, luôn cùng một câu | `429` quá 3 lần mỗi giờ |
| `POST /auth/login` | `{ email, password }` | `Session` | `401` sai email hoặc mật khẩu, `403` tài khoản bị khóa, hoặc chưa xác nhận email kèm `needsVerification: true` |
| `POST /auth/forgot-password` | `{ email }` | `{ message }` | |
| `POST /auth/reset-password` | `{ token, password }` | `{ message }` | `400` liên kết hết hạn hoặc mật khẩu sai quy định |

Hai API danh mục không cần đăng nhập, vì trang đăng ký dùng đến.

Liên kết xác nhận email có dạng `/verify-email?token=...`, hạn 24 giờ, dùng một lần. Gửi lại thì liên kết cũ hết hiệu lực.

`forgot-password` luôn trả cùng một câu, kể cả khi email không có tài khoản. Liên kết trong email có dạng `/reset-password?token=...`, hạn 30 phút, dùng một lần.

### Kiểu dữ liệu

```js
// Session
{
  token: '...',
  user: {
    id: 2,
    fullName: 'Trần Minh An',
    role: 'student',        // 'teacher' | 'student' | 'admin'
    level: 'university',    // 'college' | 'university', chỉ sinh viên có
    majorId: 9,
    studyYear: 3,           // cao đẳng 1-3, đại học 1-4
    studentCode: '21CN0114' // chỉ sinh viên có, chuỗi rỗng khi chưa có
  }
}

// Catalog
{
  years: { college: 3, university: 4 },
  generalSubjects: ['Giải tích']                            // môn đại cương
}

// Major
{ id: 9, level: 'university', name: 'Công nghệ thông tin', baseSubjects: ['Cơ sở dữ liệu'], majorSubjects: ['Học máy'] }
```

Quy định: họ tên 1-100 ký tự, mật khẩu ít nhất 8 ký tự và không quá 72 byte, `role` khi đăng ký chỉ nhận `student` hoặc `teacher`. Ai cũng tự đăng ký được vai trò giáo viên.

Năm sinh `birthYear` là số nguyên, bắt buộc với giáo viên và sinh viên. Lấy năm hiện tại trừ năm sinh phải từ 15 đến 100. Sai thì trả `400` kèm `fields.birthYear`.

Không trả `birthYear` trong `Session`, danh sách thành viên lớp, trang quản trị hay bất kỳ API nào khác. Chỉ `GET /me` và `PATCH /me` trả về, cho chính người đó.

## Giai đoạn 2

| API | Gửi lên | Trả về | Mã lỗi |
|---|---|---|---|
| `GET /me` | | `Profile` | |
| `PATCH /me` | `{ fullName }`, giáo viên và sinh viên thêm `birthYear`, sinh viên thêm `level, majorId, studyYear, school, studentCode` | `Profile` | `400` sai dữ liệu, có `fields` |
| `POST /auth/change-password` | `{ oldPassword, newPassword }` | `Session` mới | `400` có `fields.oldPassword` hoặc `fields.newPassword` |
| `GET /me/dashboard` | giáo viên, quản trị viên | `TeacherDashboard`, `AdminDashboard` | |
| `GET /me/dashboard?mode=practice` | sinh viên | `PracticeDashboard` | |
| `GET /me/dashboard?mode=test` | sinh viên | `TestDashboard` | |

- Đổi mật khẩu xong thì token cũ hết hiệu lực trên mọi thiết bị. API trả token mới để thiết bị đang dùng không bị đăng xuất.
- Email và vai trò không sửa được qua `PATCH /me`. Đổi ngành không xóa tiến độ cũ.
- `openTests` chỉ gồm bài kiểm tra của lớp mà sinh viên đang học, không trả bài của lớp khác.

### Kiểu dữ liệu

```js
// Profile: user trong Session, thêm. birthYear là null với quản trị viên
{ email: 'sv@demo.vn', birthYear: 2005, school: '', createdAt: '2026-11-02T08:00:00.000Z', classes: [{ id: 1, name: 'CNPM K21 nhóm 2' }] }

// TeacherDashboard
{
  questionCount: 3, setCount: 2, classCount: 2, pendingContributionCount: 1,
  joinRequestCount: 2, joinRequestClassId: 1,   // sinh viên đang xin vào lớp, và lớp đầu tiên có yêu cầu (null khi không có)
  makeupAssignmentId: 3,   // bài có từ 5 sinh viên nộp để soạn đề ôn bù, null khi chưa có
  // Bài đang mở của các lớp, bài sắp đóng đứng trước. submittedCount đếm theo sinh viên
  openAssignments: [{ id: 2, title: '...', className: '...', memberCount: 7, submittedCount: 0, closesAt: '...' }]
}

// AdminDashboard
{ userCount: 7, lockedCount: 1, inactiveSubjectCount: 1, aiCallCount: 0, aiErrorCount: 0 }

// PracticeDashboard
{
  hasClass: true, hasPendingRequest: false,
  sentContributionCount: 0,                // số đóng góp đã gửi. TestDashboard cũng có ba trường này
  waitingTestCount: 1,                     // bài kiểm tra của lớp chưa nộp
  course: { courseTermId: 83, subjectName: '...', done: 1, total: 8 },               // null khi chưa có tài liệu
  nextItem: { type: 'material', id: 22, title: '...', term: 'hk2', studyYear: 3 },  // type: 'material' | 'set', null khi học xong. Với 'set', id là id của bài giao để mở /tests/:id
  doing: { attemptId: 101, title: '...' }, // bài ôn đang làm dở, hoặc null
  lastResult: { attemptId: 100, title: '...', score: 6.67, submittedAt: '...' },      // hoặc null
  wrongCount: 0, doneCount: 0,
  // Môn của năm đang học
  subjects: [{ courseTermId: 83, subjectName: '...', kind: 'Chuyên ngành', term: 'hk2', done: 1, total: 8 }]
}

// TestDashboard
{
  waitingTestCount: 1,
  // attemptStatus: 'none' | 'doing' | 'submitted'
  openTests: [{ id: 2, title: '...', classId: 1, className: '...', questionCount: 3, durationMinutes: 5, opensAt: '...', closesAt: '...', attemptId: null, attemptStatus: 'none', reminderAt: null }],
  upcomingTests: [],                       // cùng dạng openTests. reminderAt: giờ sẽ gửi email nhắc, null khi đã gửi hoặc không gửi
  recentResults: []                        // tối đa 3 dòng, cùng dạng lastResult
}
```

## Giai đoạn 3

| API | Vai trò | Gửi lên | Trả về | Mã lỗi |
|---|---|---|---|---|
| `GET /subjects` | mọi vai trò | | `[{ id, name, topics: [{ id, name }] }]`, chỉ môn đang dùng | |
| `GET /classes` | giáo viên | | `TeacherClass[]`, gồm cả lớp đã lưu trữ | |
| `POST /classes` | giáo viên | `{ name, subjectId, termName }` | `TeacherClass` | `400` có `fields` |
| `GET /classes/:id` | giáo viên của lớp | | `TeacherClass` thêm `assignments` | `404` |
| `PATCH /classes/:id` | giáo viên | `{ name }`, `{ isLocked }` hoặc `{ isArchived: true }` | `TeacherClass` | `400`, `409` lớp còn bài đang mở |
| `POST /classes/:id/reset-code` | giáo viên | | `{ joinCode }` | `404` |
| `GET /classes/:id/requests` | giáo viên | | `[{ id, fullName, studentCode, email, createdAt }]`, chỉ yêu cầu đang chờ | `404` |
| `POST /classes/:id/requests/review` | giáo viên | `{ ids: [1], action: 'accept' hoặc 'reject', reason }`, lý do không bắt buộc, tối đa 200 ký tự | `{ accepted, rejected, notFound: [] }` | `400`, `404`, `409` lớp đã lưu trữ |
| `GET /classes/:id/members` | giáo viên | | `Member[]` | `404` |
| `DELETE /classes/:id/members/:userId` | giáo viên | | `{}` | `404` |
| `GET /classes/:id/posts` | giáo viên | | `Post[]`, mới nhất đứng trước | `404` |
| `POST /classes/:id/posts` | giáo viên | `{ content }`, 1-1.000 ký tự | `Post[]` | `400` có `fields.content` |
| `DELETE /classes/:id/posts/:postId` | giáo viên | | `Post[]` | `404` |
| `GET /classes/:id/materials` | giáo viên | | `[{ id, title, readCount }]` | `404` |
| `POST /classes/:id/materials` | giáo viên | `{ materialId }`, tài liệu của chính giáo viên đó | như trên | `400` có `fields.materialId` |
| `DELETE /classes/:id/materials/:materialId` | giáo viên | | như trên | `404` |
| `GET /me/classes` | sinh viên | | `[Class]` thêm `waitingTestCount, materialCount, postCount` | |
| `GET /me/classes/:id` | sinh viên trong lớp | | `MyClass` | `404`, kể cả khi yêu cầu đang chờ |
| `GET /classes/lookup?code=` | sinh viên | | `Class` thêm `isMember, hasPendingRequest` | `404` mã sai, `409` lớp khóa mã, đều có `fields.code`; `429` sai 10 lần trong 15 phút |
| `GET /me/class-requests` | sinh viên | | `ClassRequest[]` đang chờ hoặc bị từ chối | |
| `POST /class-requests` | sinh viên | `{ code, fullName, studentCode }` | `ClassRequest` | `400`, `404`, `409` đã gửi, đã ở trong lớp hoặc lớp khóa mã, `429` |
| `DELETE /class-requests/:id` | sinh viên | | `{}` | `404` giáo viên vừa duyệt |
| `POST /classes/:id/leave` | sinh viên | | `{}` | `409` đang làm bài của lớp |
| `GET /classes/:id/results` | giáo viên | | `ClassResults` | `404` |
| `GET /classes/:id/results/export?fileName=` | giáo viên | | tệp `.xlsx`, xem phần Kết quả của lớp ở giai đoạn 5 | `404` |
| `GET /classes/:id/progress` | giáo viên của lớp | | `ClassProgress` | `404` |
| `POST /classes/:id/remind` | giáo viên của lớp | `{ studentId }` | `ClassProgress` | `404` không còn trong lớp; `409` đã nhắc trong 24 giờ, lớp đã lưu trữ |
| `GET /notifications` | giáo viên, sinh viên | | `Notifications` | |
| `POST /notifications/read` | giáo viên, sinh viên | `{ ids: [1] }`, để trống là đọc hết | `Notifications` | |

- Lớp của người khác thì trả `404`, không trả `403`, để không lộ là lớp có thật.
- Mã lớp 6 ký tự, không dùng `0 O 1 I` để dễ đọc. Đổi mã thì mã cũ hết hiệu lực ngay.
- Nhận hai lần không tạo hai thành viên. Khi nhận, chép `studentCode` của yêu cầu vào tài khoản sinh viên. Bị từ chối rồi gửi lại thì yêu cầu mới thay yêu cầu cũ.
- Các API của sinh viên không trả mã lớp, sĩ số, email và điểm của bạn khác.
- Gửi yêu cầu, nhận, từ chối, đăng thông báo, thêm tài liệu đều tạo thông báo trong web.
- Mã lớp và mã ôn tập không được trùng nhau.
- Rời lớp hoặc bị xóa thì kết quả cũ vẫn giữ.
- `POST /attempts` với bài kiểm tra của lớp: người ngoài lớp nhận `404`.
- Bản mẫu xuất tệp `.xlsx`. Tên người bắt đầu bằng `= + - @` cần được xử lý để Excel không hiểu là công thức.
- Giao diện gọi `GET /notifications` mỗi 60 giây để cập nhật chuông.

### Kiểu dữ liệu

```js
// Class
{ id: 1, name: 'CNPM K21 nhóm 2', subjectId: 1, subjectName: 'Công nghệ phần mềm', termName: 'Học kì 1, 2026-2027', teacherName: 'Nguyễn Hoài Nam', isArchived: false }

// TeacherClass: Class, thêm
{ joinCode: 'H4TW9X', isLocked: false, memberCount: 3, pendingCount: 2 }

// ClassRequest. status: 'pending' | 'rejected'. code là mã sinh viên đã nhập, để gửi lại
{ id: 12, classId: 1, className: '...', teacherName: '...', code: 'H4TW9X', studentCode: '21CN0114', status: 'pending', reason: null, createdAt: '...' }

// Post
{ id: 1, content: '...', createdAt: '...' }

// MyClass: Class, thêm. correct là null khi chưa được xem đáp án.
// status của scores: 'submitted' | 'auto' | 'late_sync' | 'doing' | 'not_started' | 'absent'
{
  assignments: [], posts: [Post], materials: [{ id, title, readMinutes, isRead }],
  scores: [{ assignmentId: 2, title: '...', attemptId: 125, status: 'submitted', score: 3.33, correct: 1, total: 3, minutes: 4 }]
}

// assignments của giáo viên. kind: 'practice' | 'test', status: 'upcoming' | 'open' | 'closed'. Có thêm emails như ở Assignment
{ id: 2, title: '...', kind: 'test', status: 'open', questionCount: 3, durationMinutes: 5, opensAt: null, closesAt: null, submittedCount: 0 }

// assignments của sinh viên: như trên, bỏ submittedCount và emails, thêm reminderAt và
{ attemptStatus: 'none', attemptId: null, bestScore: null }   // attemptStatus: 'none' | 'doing' | 'submitted'

// Member
{ id: 2, fullName: 'Trần Minh An', studentCode: '21CN0114', email: 'sv@demo.vn', joinedAt: '...', submittedCount: 1 }

// ClassResults. Chỉ có bài kiểm tra đã mở, không có bài ôn tập. isMember là false khi đã rời lớp
// status: 'submitted' | 'auto' | 'late_sync' | 'doing' | 'not_started' | 'absent'
// average: chỉ tính bài đã nộp, vắng không tính là 0, chưa nộp bài nào thì null
{
  assignments: [{ id: 2, title: '...' }],
  rows: [{ studentId: 2, studentCode: '21CN0114', fullName: '...', email: '...', isMember: true, average: 3.33,
    results: [{ assignmentId: 2, status: 'submitted', score: 3.33 }] }]
}

// ClassProgress. testCount: số bài kiểm tra đã mở. average phải khớp ClassResults
// remindedAt: lần nhắc trong 24 giờ qua, không có thì null
{
  testCount: 2, materialCount: 3,
  rows: [{ studentId, studentCode, fullName, doneCount: 1, average: 6, readCount: 0, remindedAt: null,
    missing: [{ assignmentId: 2, title: '...', isOpen: true }] }]
}

// Notifications, mới nhất đứng trước. link là đường dẫn trong web
{ unreadCount: 1, items: [{ id: 1, title: 'Bài mới: Kiểm tra CNPM', link: '/tests/2', createdAt: '...', isRead: false }] }
```

## Giai đoạn 4

Tất cả chỉ dành cho giáo viên, trừ `GET /ai/quota` và `GET /images/:id`. Mỗi giáo viên chỉ thấy câu của mình, câu của người khác trả `404`.

| API | Gửi lên | Trả về | Lỗi |
|---|---|---|---|
| `GET /questions` | `search, subjectId, topicId, difficulty, type, source, page, pageSize` trên đường dẫn, đều không bắt buộc | `{ items: [Question], total, page, pageCount }`, câu sửa gần nhất đứng trước, 20 câu một trang | |
| `GET /questions/:id` | | `Question` | `404` |
| `POST /questions` | `{ questions: [QuestionInput], allowDuplicates }` | `{ ids }` | `400` kèm `errors: [{ index, fields }]`; `409` kèm `duplicates: [{ index, content }]` |
| `PUT /questions/:id` | `QuestionInput` và `allowDuplicates` | `Question` | `400` kèm `fields`; `409` như trên; `404` |
| `POST /questions/usage` | `{ ids }` | `{ setTitles }`, tên các bộ đề đang dùng những câu này | |
| `POST /questions/delete` | `{ ids }` | `{ deletedCount }`, bỏ qua câu đã xóa | |
| `POST /questions/images` | biểu mẫu, ô `file`: JPG hoặc PNG, tối đa 2 MB | `{ imageUrl }` | `400` |
| `GET /images/:id` | | tệp ảnh, không cần token vì thẻ `img` không gửi được | `404` |
| `GET /questions/template` | | tệp `.xlsx` mẫu | |
| `GET /questions/export` | bộ lọc như `GET /questions` | tệp `.xlsx`, cùng cột với tệp mẫu | |
| `POST /questions/import/preview` | biểu mẫu, ô `file` | `{ rows: [{ row, content, answer, status, message }] }`, `status`: `ok`, `duplicate`, `error` | `400` |
| `POST /questions/import` | biểu mẫu, ô `file` và `skipDuplicates` (`true` hoặc `false`) | `{ savedCount, skippedCount }` | `400` |
| `POST /documents` | biểu mẫu, ô `file`: PDF hoặc DOCX, tối đa 10 MB | `{ text }` | `400`, `422` khi không đọc được chữ |
| `GET /ai/quota` | | `{ limit, remaining, resetsAt }` | |
| `POST /ai/generate-questions` | `{ text, count, type, difficulty, subjectId, exclude }` | `{ mock, questions: [Draft], missingCount, quota }` | `400`, `422`, `429` khi hết lượt, `503` khi AI lỗi |
| `POST /ai/check-question` | `QuestionInput` | `{ mock, comments: ['...'] }` | `429`, `503` |

Backend cần làm:

- Kiểm tra lại mọi quy định của câu hỏi. Các quy định nằm trong `src/lib/question.js`.
- Lưu nhiều câu, nhập Excel: có một câu sai thì không lưu câu nào. Đọc lại tệp khi nhập, không tin kết quả xem trước.
- Trùng là giống nội dung, không phân biệt hoa thường và khoảng trắng.
- `topicName` chưa có trong môn thì tạo chủ đề mới.
- Bộ đề giữ bản chụp câu hỏi. Sửa hoặc xóa câu trong ngân hàng không làm đổi bộ đề đã tạo.
- `count` là 5 đến 20, riêng nút Sinh lại gửi `count: 1`. `exclude` là nội dung các câu đã đưa ra, không soạn trùng.
- `quoteFound` do backend tìm trích dẫn trong tài liệu rồi trả về, không để AI tự khai.
- Gọi AI bị lỗi thì không trừ lượt. Khi dùng Gemini thật, `mock` là `false`.
- `POST /questions` chỉ nhận `source` là `manual` hoặc `ai`. Nhập Excel thì backend tự đặt `import`.

### Kiểu dữ liệu

```js
// QuestionInput. type: 'single' | 'multiple' | 'true_false', difficulty: 'easy' | 'medium' | 'hard'
{
  type: 'single', content: '...', subjectId: 1, topicName: 'Kiểm thử', difficulty: 'easy', explanation: '', imageUrl: null, source: 'manual',
  options: [{ content: '...', isCorrect: true }]   // 2 đến 6 lựa chọn, câu đúng/sai có đúng 2
}

// Question: QuestionInput, thêm. source: 'manual' | 'ai' | 'import', mỗi lựa chọn có thêm key: 'a', 'b'...
{ id: 1, subjectName: 'Công nghệ phần mềm', topicId: 1, sourceUrl: null, updatedAt: '...' }

// Draft: QuestionInput chưa có source, thêm
{ sourceQuote: 'câu trích nguyên văn từ tài liệu', quoteFound: true }
```

Cột của tệp Excel, theo thứ tự: Môn, Chủ đề, Loại câu, Độ khó, Nội dung, Lựa chọn A đến Lựa chọn F, Đáp án đúng (`B` hoặc `A, C`), Lời giải.

## Giai đoạn 5

Các API cũ `/exams` không còn dùng. "Đề" cũ tách thành **bộ đề** (có nhiều phiên bản) và **bài giao** (dùng một phiên bản).

### Bộ đề, chỉ dành cho giáo viên

| API | Gửi lên | Trả về | Lỗi |
|---|---|---|---|
| `GET /sets?scope=mine` hoặc `scope=shared` | | `{ practiceCode, items: [SetSummary] }`, mới tạo đứng trước | |
| `PUT /me/practice-code` | `{ code }` | `{ practiceCode }` | `400` kèm `fields.code` |
| `POST /sets` | `SetInput` | `{ id }` | `400` kèm `fields` |
| `GET /sets/:id` | | `SetDetail` | `404` |
| `PATCH /sets/:id` | `SetInput`, thêm `baseVersion` và `note` | `{ versionNumber, isNewVersion }` | `400`; `409` khi `baseVersion` không còn là bản mới nhất |
| `GET /sets/:id/versions/:number` | | `{ number, note, createdAt, questions }` | `404` |
| `POST /sets/:id/versions` | `{ baseVersion, note, questions: [{ id }, { id, fixed }] }`, dùng khi nhận gợi ý soát đề. `fixed` là `{ type, content, options, explanation }`, cũng sửa câu trong ngân hàng | `{ versionNumber }` | `400`, `404`, `409` như trên |
| `POST /sets/:id/restore` | `{ number }` | `{ versionNumber }` | `400`, `404` |
| `POST /sets/pick-questions` | `{ subjectId, rows: [{ topicId, difficulty, count }] }` | `{ questions }` | `409` kèm `shortages: [{ index, message }]` |
| `GET /sets/:id/shares` | | `[{ id, fullName, email }]` | `404` |
| `POST /sets/:id/shares` | `{ email }` | danh sách như trên | `400` kèm `fields.email` |
| `DELETE /sets/:id/shares/:teacherId` | | danh sách như trên | `404` |
| `POST /sets/:id/copy` | | `{ id }` | `404` |
| `GET /catalog/course-terms?level&majorId` | | `[{ id, level, majorId, majorName, kind, subjectName, studyYear, term }]`, mọi vai trò | |

### Bài giao, chỉ dành cho giáo viên

| API | Gửi lên | Trả về | Lỗi |
|---|---|---|---|
| `GET /assignments` | | `[Assignment]`, bài đã giao cho lớp, không có đề ôn tập công khai | |
| `GET /assignments/:id` | | `Assignment`, gồm cả đề ôn tập | `404` |
| `POST /assignments` | `AssignmentInput` | `Assignment` | `400` kèm `fields`; `409` kèm `warnings: ['...']` khi chưa gửi `confirmWarnings: true` |
| `POST /assignments/preview-shuffle` | `{ setId, versionNumber, classId, shuffleQuestions, shuffleOptions }` | `{ students: [{ name, questions: [{ content, options: ['...'] }] }] }`, hai sinh viên, mỗi lần gọi trộn lại | `404` |
| `PATCH /assignments/:id` | `AssignmentInput` | `Assignment` | như trên; `409` khi sửa phần bị khóa hoặc bài đã đóng |
| `DELETE /assignments/:id` | | `{}`, bài chưa đóng thì là hủy bài và báo cho lớp | `409` khi đã có người làm |
| `POST /assignments/:id/close` | | `Assignment` | `409` |
| `GET /assignments/:id/results` | | `[ScoreRow]` | `404` |
| `GET /assignments/:id/stats` | | `Stats`, hoặc `{ attemptCount: 0 }` | `404` |
| `GET /assignments/:id/export?fileName=` | | tệp `.xlsx` | `404` |
| `POST /assignments/:id/remind` | | `{ remindedCount }`, thông báo cho các bạn chưa nộp | `404`, `409` bài không đang mở |
| `GET /assignments/:id/emails` | | `Emails` | `404` |
| `POST /assignments/:id/emails/resend` | `{ studentId }`, để trống là mọi thư lỗi | `Emails` | `404`, `409` bài đã đóng |
| `GET /assignments/:id/ai-review` | | `ClassReview`, không gọi AI | `404` |
| `POST /assignments/:id/ai-review` | | `ClassReview`. Chưa có bài nộp mới thì trả nhận xét cũ, không trừ lượt | `409` dưới 5 bài nộp; `429`, `503` |
| `POST /ai/makeup-sessions` | `{ assignmentId, topicIds, questionCount }`, `questionCount` từ 3 đến 15 | `202`, `{ id, status: 'running' }` | `400` kèm `fields`, `404`, `409`, `429` |
| `GET /assignments/:id/attempts/:attemptId` | | bài làm đã nộp kèm đáp án, `studentName`, `score` | `404` |
| `POST /ai/check-set` | `{ setId, refresh }` | `CheckSet`. Đã soát phiên bản đó rồi thì trả kết quả cũ, trừ khi `refresh: true` | `404`, `429`, `503` |

Backend cần làm:

- Phiên bản giữ bản chụp câu hỏi và không bao giờ sửa. Câu có `refresh: false` giữ nội dung cũ trong phiên bản, `true` thì chụp lại từ ngân hàng.
- Đề ôn tập có đúng một bài giao mở thường xuyên, luôn dùng phiên bản mới nhất. Lượt đang làm giữ phiên bản lúc bắt đầu.
- Không công khai đề có câu đang dùng trong bài kiểm tra chưa đóng.
- Bài giao luôn thuộc một lớp và không có mã. Sinh viên mở bài trong lớp, người ngoài lớp nhận `404`.
- Bài đã giao giữ số phiên bản lúc giao. Sửa bộ đề, kể cả qua gợi ý soát đề, không làm đổi bài.
- `warnings`: thời gian mở ngắn hơn thời gian làm, lớp chưa có sinh viên, câu đang có ở đề ôn tập công khai.
- Trộn đề: lưu thứ tự theo lượt làm. Lựa chọn như "Tất cả đều đúng", "Cả A và B" luôn đứng cuối. Câu đúng/sai không đảo lựa chọn.
- Mã lớp và mã ôn tập không trùng nhau, không phân biệt chữ hoa và chữ thường, lưu bằng chữ hoa.
- Không gửi `isCorrect`, `correctKeys` hoặc `explanation` cho sinh viên khi chưa đến lúc xem đáp án.
- Hạn nộp là mốc đến trước giữa hết thời lượng và giờ đóng. Quá hạn thì backend tự nộp với đáp án đã lưu.
- Có người làm rồi thì chỉ đổi được giờ đóng và lúc cho xem đáp án.
- Gửi thông báo khi giao bài, đổi giờ, hủy bài, còn 24 giờ, đóng, được xem đáp án và khi được chia sẻ bộ đề. Mỗi sự kiện một lần.

Kết quả của lớp:

- Vắng là bài đã đóng mà chưa làm. Khi đó `score` là `null`, không phải 0. Làm nhiều lượt thì lấy lượt điểm cao nhất.
- Tệp Excel: có tên lớp, tên bài, thời gian, mọi cột của bảng, thêm email và giờ nộp. Điểm ghi dạng số.
- `fileName`: đổi `\ / : * ? " < > |` thành khoảng trắng, tối đa 80 ký tự, để trống thì dùng tên gợi ý. Quy tắc nằm ở `src/lib/fileName.js`.
- Tên tệp có dấu phải trả bằng `Content-Disposition: attachment; filename="..."; filename*=UTF-8''...`.
- AI nhận xét lớp: không gửi tên, email, mã số sinh viên cho Gemini. `stats` do hệ thống tính từ lượt đầu của mỗi sinh viên.
- Đề ôn bù dùng chung các API `/ai/quiz-sessions/:id` (xem, duyệt, đổi, bỏ, `save`), trừ khung chat. Lấy câu trong ngân hàng trước, thiếu thì AI soạn. Không dùng lại câu đã có trong bài kiểm tra.
- `save` của đề ôn bù trả `{ setId, classId }`: lưu các câu đã duyệt thành bộ đề riêng tư. Gọi lại khi chưa sửa gì thì trả bộ đề cũ.

Email nhắc, chỉ cho bài `kind: 'test'` có `sendReminder: true`:

- Gửi trước giờ mở đúng 24 giờ. Giao khi còn dưới 24 giờ thì gửi ngay.
- Sinh viên vào lớp sau khi giao cũng được nhắc. Rời lớp thì bỏ thư chưa gửi.
- Đổi giờ mở, giờ đóng hoặc thời gian làm: lập lại lịch và gửi thêm thư báo đổi giờ. Hủy bài: bỏ thư chưa gửi và gửi thư báo hủy.
- Mỗi sinh viên một thư riêng, không để lộ địa chỉ của nhau.

### Kiểu dữ liệu

```js
// SetInput. kind: 'test' | 'practice'. Ba trường courseTermId, durationMinutes, classId chỉ dùng cho đề ôn tập
{ title, description, subjectId, kind, courseTermId, durationMinutes, classId, questions: [{ id: 5, refresh: true }] }

// SetSummary. sourceName: tên người sở hữu bản gốc nếu là bản sao
{ id, title, kind, subjectName, questionCount, versionNumber, ownerName, sourceName, rating: { count: 2, average: 4.5 } }

// SetDetail: SetSummary, thêm. bankQuestion: câu trong ngân hàng nếu đã khác bản trong bộ đề, không thì null
{
  isOwner, description, subjectId, courseTerm, durationMinutes, classId,
  versions: [{ number, note, createdAt, questionCount }],
  questions: [{ id, type, content, imageUrl, explanation, difficulty, subjectId, topicName, options, bankQuestion }]
}

// AssignmentInput. kind: 'test' | 'practice', resultRelease: 'submit' | 'close', classId bắt buộc
{ classId, kind, setId, title, opensAt, closesAt, durationMinutes, shuffleQuestions, shuffleOptions, resultRelease, sendReminder, confirmWarnings }

// Assignment: AssignmentInput, thêm. status: 'upcoming' | 'open' | 'closed'
// emails là null khi bài không gửi email. sendAt là null khi không còn thư chờ
{
  id, className, memberCount, status, versionNumber, questionCount, hasAttempts, submittedCount,
  emails: { pendingCount: 7, sentCount: 0, failedCount: 0, sendAt: '...' }
}

// CheckSet. type: 'duplicate' | 'ambiguous' | 'wrong_answer'. duplicateOf: vị trí câu bị trùng
// fixed: bản sửa của AI, null thì gợi ý là bỏ câu hoặc giáo viên tự sửa
{
  mock, versionNumber,
  issues: [{ versionQuestionId, position, content, type, duplicateOf, reason, suggestion, fixed: { type, content, options, explanation } }]
}

// Assignment của giáo viên có thêm isClassArchived

// ScoreRow. status như ClassResults. correct, minutes, score, attemptId là null khi chưa nộp
{ studentId, studentCode, fullName, email, status, score, correct: 3, total: 5, minutes: 9, attemptCount, submittedAt, attemptId }

// Emails. status: 'pending' | 'sent' | 'failed' | 'skipped'. changes: các lần đã báo đổi giờ
{ isEnabled, rows: [{ studentId, studentCode, fullName, email, status, sendAt, sentAt }], changes: [{ sentAt, count: 7 }] }

// ClassReview. review là null khi chưa nhờ AI. submittedCount khác reviewedCount thì mời nhận xét lại
{
  mock, submittedCount, reviewedCount,
  review: { comment, weakTopics: ['...'], strongTopics: ['...'], reteach: [21] },   // reteach: mã câu
  stats: {
    topics: [{ topicId, name, correct, total, percent }],
    questions: [{ versionQuestionId, position, content, topicName, answer, percent }],
    lowScores: [{ studentId, studentCode, fullName, score, attemptId }]
  }
}

// Phiên của đề ôn bù: QuizSession ở giai đoạn 9, có kind: 'makeup', missingCount và
{ config: { assignmentId, topicIds, count } }
// Mỗi câu có thêm topicId và origin: 'bank' | 'ai'

// Stats. distribution: số bài trong các khoảng 0-2, 2-4, 4-6, 6-8, 8-10
{ attemptCount, average, highest, lowest, distribution: [0, 2, 0, 2, 2],
  questions: [{ id, content, correctCount, correctPercent, options: [{ key, content, isCorrect, count }] }] }
```

## Giai đoạn 6

Chỉ dành cho sinh viên. Riêng `GET /assignments/:id` dùng chung đường dẫn với giáo viên, backend trả dữ liệu theo vai trò.

| API | Gửi lên | Trả về | Lỗi |
|---|---|---|---|
| `GET /me/assignments` | | `{ open: [StudentAssignment], upcoming: [], closed: [] }`, bài kiểm tra của các lớp đang tham gia. `open` xếp theo giờ đóng, `upcoming` theo giờ mở, `closed` mới đóng đứng trước | |
| `GET /assignments/:id` | | `StudentAssignment` | `404`, kể cả bài của lớp khác |
| `GET /practice-codes/:code` | | `[StudentAssignment]`, mọi đề ôn tập công khai của giáo viên có mã đó | `404`, nhập nhầm mã lớp thì `message` chỉ sang Lớp của tôi; `429` khi nhập sai 10 lần trong 15 phút |
| `GET /attempts?kind=&classId=` | `kind`: `practice` hoặc `test`. `classId=0`: bài tự ôn, không thuộc lớp. Bỏ trống là lấy hết | `{ total, items }`, mới nhất đứng trước, kể cả bài của lớp đã rời. `total` là số lượt trước khi lọc | |
| `POST /attempts` | `{ assignmentId }` | `{ id }`, còn lượt chưa nộp thì trả lại lượt đó | `404`, `409` |
| `GET /attempts/:id` | | `Attempt` | `404`, kể cả lượt của người khác |
| `PUT /attempts/:id/answers` | `{ versionQuestionId, selected: ['a'], isFlagged }` | `{ saved: true, remainingSeconds }` | `400`, `409` khi lượt đã kết thúc |
| `POST /attempts/:id/late-answers` | `{ answers: [{ versionQuestionId, selected: ['a'] }] }` | `{ submitType: 'late_sync', score }` | `400`; `409` quá 10 phút, đã gửi bù, đã tự nộp, đã xem đáp án hoặc lượt chưa kết thúc |
| `POST /attempts/:id/submit` | | `{ score }`, gọi lần hai vẫn trả điểm cũ | `404` |
| `POST /attempts/:id/questions/:questionId/explain` | | `{ content, mock }` | `409`, `429` |

Backend cần làm:

- Không gửi `isCorrect`, `correctKeys`, `explanation` khi chưa đến lúc xem đáp án. Trang không tự giấu được.
- Gọi `POST /attempts` hai lần cùng lúc chỉ tạo một lượt.
- Hết giờ thì backend tự nộp. Trang không tự chấm, chỉ gọi lại `GET /attempts/:id` để xem đã có `submittedAt` chưa. Vì vậy `GET` phải nộp lượt quá hạn trước khi trả dữ liệu.
- `remainingSeconds` tính theo giờ server. Giáo viên gia hạn thì lần lưu kế tiếp trả số giây mới.
- Câu đã giải thích thì trả lại lời cũ, không trừ lượt AI. `mock: true` thì trang ghi rõ là dữ liệu mẫu.
- Sinh viên đang có bài kiểm tra chưa nộp thì mọi API AI trả `409`.
- Thông báo bài mới và sắp đóng dẫn đến `/tests/:id`.

Gửi bù đáp án làm lúc mất mạng:

- Chỉ nhận khi lượt do hệ thống tự nộp (`submitType` là `auto`), chưa quá 10 phút sau hạn nộp và sinh viên chưa xem đáp án. Nhận một lần, chấm lại rồi đổi `submitType` thành `late_sync`.
- Tính là đã xem đáp án khi `GET /attempts/:id` trả `answersVisible: true`, hoặc khi sinh viên bắt đầu Luyện câu sai có câu của lượt đó. Backend nên lưu thời điểm này.
- Trang luôn gửi `PUT .../answers` trước. Nhận `409` thì chuyển sang `late-answers`, sau đó mới gọi `GET /attempts/:id`.
- Mọi lỗi "không nhận" phải là `409` kèm `message` dễ hiểu, vì trang hiện nguyên câu đó. Lỗi `5xx` thì trang giữ đáp án và tự gửi lại.

### Kiểu dữ liệu

```js
// StudentAssignment, không có câu hỏi. setId và courseTermId chỉ có ở đề ôn tập công khai, bài của lớp là null
{
  id, title, kind, status, questionCount, durationMinutes, opensAt, closesAt, resultRelease, className, teacherName,
  shuffleQuestions, shuffleOptions, setId, courseTermId, submittedCount, doingAttemptId, bestAttemptId, bestScore,
  reminderAt   // giờ sẽ gửi email nhắc, hoặc null
}

// Một dòng của GET /attempts
{ id, attemptNo, score, startedAt, submittedAt, submitType, assignment: { id, title, kind } }

// Attempt. selected là danh sách key đã chọn, thứ tự câu và lựa chọn giữ nguyên suốt lượt
{
  id, attemptNo, submittedAt, assignment: { id, title, kind, status, closesAt, setId },
  questions: [{ id, type, content, imageUrl, options: [{ key, content }], selected: ['a'], isFlagged: false }]
}
// chưa nộp thì thêm remainingSeconds
// submitType: 'manual' tự bấm nộp, 'auto' hệ thống nộp, 'late_sync' nộp bù khi có mạng, null khi chưa nộp
// đã nộp thì thêm startedAt, submitType, answersVisibleAt, lateUntil (hạn gửi bù hoặc null), score, answersVisible, attempts: [{ id, attemptNo, score, submittedAt }]
// answersVisible là true thì mỗi câu thêm correctKeys, isCorrect, aiExplanation: { content, mock } hoặc null
```

## Giai đoạn 7

Môn học và tài liệu. "Mục" là một tài liệu hoặc một đề ôn tập công khai.

| API | Gửi lên | Trả về | Lỗi |
|---|---|---|---|
| `GET /course-terms?level&majorId` | | `[SubjectSummary]`, mỗi môn một dòng | |
| `GET /course-terms/:id` | | `Course` | `404` |
| `GET /library?search&level&majorId&subject&term&type` | `type`: `material` hoặc `set` | `{ total, subjectNames, groups: [{ courseTerm, materials, sets }] }` | |
| `GET /materials` | | tài liệu của giáo viên đang đăng nhập, mới nhất đứng trước | |
| `GET /course-terms/:id/topics` (GV) | | `[{ id, name }]`, các chương của môn, rỗng khi môn chưa có chương | `404` |
| `POST /materials` | `{ courseTermId, topicId, title, body, example }`, `topicId` là chương, có thể `null` | tài liệu vừa đăng | `400` kèm `fields` |
| `GET /materials/:id` | | `Material` | `404` kèm `courseTermId` khi tài liệu đã xóa |
| `DELETE /materials/:id` | | | `404`, kể cả tài liệu của người khác |
| `PUT /materials/:id/progress` | `{ isRead: true }` | `{ isRead: true }` | `404` |

Ba API `course-terms`, `library`, `progress` chỉ dành cho sinh viên. `GET`, `POST`, `DELETE /materials` chỉ dành cho giáo viên. `GET /materials/:id` dùng cho cả hai.

Backend cần làm:

- Tiến độ = số mục đã xong / tổng số mục. Tài liệu xong khi `isRead`, đề ôn xong khi đã nộp ít nhất một lượt.
- `/library` và `/course-terms` không được trả đề kiểm tra.
- Xóa tài liệu là xóa mềm, để trang báo được "đã xóa" và có nút về môn học.

### Kiểu dữ liệu

```js
// SubjectSummary. term: 'hk1' | 'hk2'
{ courseTermId, subjectName, kind, studyYear, term, done, total }

// Course
{
  id, subjectName, level, majorId, majorName, kind, studyYear, term, done, total,
  materials: [{ id, title, readMinutes, isRead }],
  sets: [StudentAssignment]
}
// sets dùng kiểu StudentAssignment ở giai đoạn 6, thêm rating (điểm sao trung bình và số lượt)

// Material. example có thể rỗng. next là bài tiếp trong cùng học kì, null ở bài cuối
{ id, title, readMinutes, isRead, body, example, ownerName, courseTerm, next: { id, title } }

// Một dòng của GET /materials
{ id, title, readMinutes, courseTerm }
```

## Giai đoạn 8

Kho đề ôn tập công khai, chấm sao, nhận xét và đóng góp. Các danh sách ở đây và ở mục trên trả đủ mọi dòng, trang tự chia 20 mục. `:id` của `/public-sets` và `/sets` là mã bộ đề.

| API | Vai trò | Gửi lên | Trả về | Lỗi |
|---|---|---|---|---|
| `GET /public-sets?code&search&subjectId&stars&sort` | GV, SV | `stars`: `1` đến `4` hoặc `none`; `sort`: `stars`, `plays`, `new` | `{ total, ownerName, subjects, items: [PublicSet] }` | `404` khi mã sai |
| `GET /public-sets/:id` | GV, SV | | `PublicSetDetail` | `404` khi đề đã chuyển riêng tư |
| `PUT /sets/:id/rating` | GV, SV | `{ stars: 5 }` | `{ myStars, rating }` | `403` |
| `GET /sets/:id/comments` | GV, SV | | `[Comment]`, mới nhất đứng trước | `404` |
| `POST /sets/:id/comments` | GV, SV | `{ content }` | `[Comment]` | `400`, `403` |
| `DELETE /sets/:id/comments/:commentId` | GV, SV | | `[Comment]` | `404`, kể cả nhận xét của người khác |
| `POST /sets/:id/contributions` | GV, SV đã nộp ít nhất một lượt của đề | `{ baseVersion, note, changes: [{ type, questionId, question }] }` | `{ id }` | `400`, `403` |
| `GET /contributions?scope` | GV, SV | `in`: gửi đến tôi, `out`: tôi đã gửi | `[Contribution]`, chờ duyệt đứng trước | |
| `GET /contributions?setId` | GV, SV | | mọi đóng góp của một đề công khai. SV chỉ nhận đóng góp của mình | `404` |
| `GET /contributions/:id` | GV, SV | | `Contribution` | `404`, kể cả SV mở đóng góp của người khác |
| `POST /contributions/:id/review` | GV là chủ đề | `{ baseVersion, reply, decisions: [{ id, decision, question }] }` | `Contribution` | `400`, `404`, `409` |

Backend cần làm:

- Không trả đề kiểm tra ở các API này.
- Sinh viên chưa nộp lượt nào của đề thì không gửi `isCorrect` và `explanation`, và trả `403` khi chấm sao hoặc nhận xét.
- Chủ đề không chấm sao đề của mình nhưng nhận xét được. Mỗi người chỉ có một lượt chấm.
- Xếp theo sao dùng điểm điều chỉnh: (tổng số sao + 3 × 3,5) / (số người chấm + 3).
- Sinh viên gửi đóng góp khi chưa nộp lượt nào của đề thì trả `403`. Sinh viên không tải ảnh lên được: bỏ `imageUrl` do sinh viên gửi, câu sửa giữ ảnh cũ.
- Sinh viên gọi `GET /contributions` thì luôn chỉ nhận đóng góp của chính mình, dù gửi `scope` nào.
- Lưu bản chụp câu cũ và câu mới lúc gửi đóng góp. Kiểm tra câu theo quy định C1. Không cho đề nghị xóa hết câu.
- `question` trong `decisions` chỉ có khi chủ đề chọn "Chỉnh sửa rồi nhận".
- `409` khi đóng góp đã được duyệt, hoặc `baseVersion` không còn là phiên bản mới nhất.
- Nhận ít nhất một thay đổi thì tạo một phiên bản mới, ghi tên người góp, cập nhật ngân hàng của chủ đề. Làm tất cả trong một giao dịch.
- Không nhận nếu đề sẽ trống, quá 100 câu, hoặc có câu trùng với bài kiểm tra chưa đóng.
- Gửi thông báo cho chủ đề khi có đóng góp, cho người gửi khi duyệt xong. Liên kết là `/contributions/:id`.

### Kiểu dữ liệu

```js
// PublicSet
{ id, assignmentId, title, subjectId, courseTerm, questionCount, ownerName, playCount, updatedAt, rating: { count, average } }

// PublicSetDetail = PublicSet và thêm. pendingCount chỉ gửi cho giáo viên, myContributionCount chỉ gửi cho sinh viên.
// canReview: được chấm sao, nhận xét và đề xuất thay đổi
{
  description, versionNumber, isOwner, subject: { id, name, topics }, starCounts: [{ stars: 5, count: 4 }],
  myStars, canReview, commentCount, pendingCount, myContributionCount, answersVisible, questions
}

// Comment
{ id, authorName, isOwner, isMine, stars, content, createdAt }

// Contribution. senderRole: 'teacher' | 'student'. status: 'pending' | 'accepted' | 'partial' | 'rejected'
{
  id, setId, setTitle, set: { isPublic, versionNumber, subject }, senderName, senderRole, isMine, canDecide,
  note, status, reply, versionNumber, createdAt,
  // type: 'add' | 'edit' | 'delete'. decision: null | 'accepted' | 'rejected'
  // number: số thứ tự trong đề hiện tại, null khi là câu mới hoặc câu đã bị bỏ
  // currentQuestion: nội dung hiện tại, chỉ gửi cho người duyệt khi câu đã được sửa sau lúc gửi
  changes: [{ id, type, decision, isAdjusted, number, oldQuestion, newQuestion, currentQuestion }]
}
```

## Giai đoạn 9

AI tìm trên mạng và tạo đề, luyện câu sai, tiến bộ, kết quả trong hồ sơ. Khi sinh viên đang có bài kiểm tra chưa nộp, mọi API gọi AI trả `409` và không trừ lượt.

| API | Vai trò | Gửi lên | Trả về | Lỗi |
|---|---|---|---|---|
| `GET /ai/quota` (thêm trường) | GV, SV | | thêm `lockedBy: { attemptId, title }` hoặc `null` | |
| `GET /ai/quiz-sessions` | GV, SV | | `{ mock, current, suggestedCourse, quizzes }` | |
| `POST /ai/quiz-sessions` | GV, SV | `{ content, courseTermId }` khi chat, hoặc `{ courseTermId, count, difficulty }` khi dùng ô chọn | `QuizSession` | `400`, `409`, `429` |
| `GET /ai/quiz-sessions/:id` | GV, SV | | `QuizSession` | `404`, kể cả phiên của người khác |
| `POST /ai/quiz-sessions/:id/messages` | GV, SV | như khi tạo phiên | `QuizSession` | `400`, `409`, `429` |
| `PATCH /ai/quiz-sessions/:id` | GV, SV | `{ answersVisible }`, hoặc `{ approveAll: true }` (GV) | `QuizSession` | `404` |
| `PATCH /ai/quiz-sessions/:id/questions/:questionId` | GV, SV | `{ isApproved }` (GV) hoặc `{ replace: true }` | `QuizSession` | `404`, `409` |
| `DELETE /ai/quiz-sessions/:id/questions/:questionId` | GV, SV | | `QuizSession` | `404` |
| `POST /ai/quiz-sessions/:id/save` | GV, SV | | GV: `{ draft }`, SV: `{ assignmentId }` | `409` khi chưa có câu nào hoặc chưa duyệt câu nào |
| `GET /me/wrong-questions` | SV | | `[{ id, subjectId, subjectName, topicName }]` | |
| `POST /me/review-attempts` | SV | `{ subjectId, topicName, count }`, `count` từ 5 đến 30 | `{ id, questions }`, không có đáp án | `400`, `409` khi hết câu sai |
| `POST /attempts/:id/questions/:questionId/check` | SV | `{ selected }` | `{ isCorrect, selected, correctKeys, explanation }` và nguồn | `400`, `404` |
| `GET /me/learning-path?subjectId` | SV | `subjectId` trống thì lấy môn đang học | `LearningPath` | |
| `GET /me/progress?subjectId&days` | SV | `days`: `7`, `30`, `90` | `Progress` | |
| `POST /ai/study-suggestions` | SV | `{ subjectId }` | `{ mock, advice, topics: [{ topicId, name }] }` | `400`, `409`, `429` |
| `GET /me/profile-stats` | GV, SV | | `StudentStats` hoặc `TeacherStats` | |

`PATCH /ai/quiz-sessions/:id` chưa có trong đặc tả, tôi thêm để ẩn hoặc xem đáp án và duyệt tất cả.

Backend cần làm:

- `409` khi AI đang soạn mà gửi thêm yêu cầu, hoặc khi chưa đủ câu để gợi ý ôn tập.
- Phiên chạy nền. Giao diện hỏi lại `GET /ai/quiz-sessions/:id` mỗi 500 ms khi `status` là `running`.
- Trả `mock: true` khi dữ liệu là mẫu. Giao diện sẽ báo cho người dùng biết.
- Hiểu yêu cầu gõ có dấu và không dấu. Trên 20 câu thì tạo 20 câu và nói rõ trong tin nhắn. Bản mẫu nằm ở `mock/understand.js`.
- Mỗi câu phải có trang nguồn. Chưa đối chiếu được nguồn thì `sourceChecked: false`.
- Sinh viên chưa bấm Xem đáp án thì không gửi `isCorrect` và `explanation`.
- Giáo viên phải duyệt câu trước. Khi lưu, câu đã duyệt vào ngân hàng câu hỏi, câu trùng thì dùng lại câu cũ. `draft` chỉ gồm câu đã duyệt và chưa tạo bộ đề, giao diện mở sẵn ở trang Tạo bộ đề.
- Đề AI của sinh viên chỉ người tạo mở được, không có trong kho đề.
- Câu sai: tính theo lần trả lời gần nhất, và chỉ gồm câu đã được xem đáp án. Trả lời đúng khi luyện thì câu ra khỏi danh sách.
- Lượt luyện câu sai không tính vào bảng điểm.
- Hồ sơ không được làm lộ điểm chưa đến lúc xem. Khi đó `score` là `null`.
- Lộ trình học và tỷ lệ đúng theo chương chỉ tính câu đã được xem đáp án. Chương chưa có kết quả thì `percent` là `null`, không phải `0`.
- `topics` của `LearningPath` xếp sẵn: chương đúng ít nhất đứng đầu, chương chưa có kết quả đứng sau theo thứ tự trong môn.
- `GET /me/dashboard` của giáo viên có thêm `makeupAssignmentId`: mã bài kiểm tra có từ 5 sinh viên nộp để soạn đề ôn bù, ưu tiên bài đã đóng, bỏ lớp đã lưu trữ. Không có thì trả `null`.
- Kết quả cũ nên lưu `topic_id`, không lưu tên chủ đề. Như vậy quản trị viên đổi tên chủ đề (`PATCH /admin/topics/:id`) thì kết quả cũ và lộ trình học hiện tên mới.
- `GET /me/dashboard` ở chế độ Ôn tập có thêm `weakTopic`: chương hay sai nhất của môn đang học, `null` khi mọi chương đã đúng từ 80% hoặc chưa có kết quả. Phải khớp với dòng đầu của `LearningPath`.
- `searchSuggestionHtml` là đoạn HTML gợi ý tìm kiếm mà Gemini trả về (`searchEntryPoint.renderedContent`). Google không cho sửa, nên backend gửi nguyên chuỗi, không có thì gửi `null`. Tên trường này là đề xuất.

### Kiểu dữ liệu

```js
// QuizSession. kind: 'web' hoặc 'makeup'. status: 'running' | 'ready' | 'failed'. step: 1 đến 3
{
  mock, id, status, step, answersVisible,
  searchSuggestionHtml,   // chuỗi HTML hoặc null, chỉ có ở kind 'web'
  config: { courseTerm, count, difficulty, topicName },   // difficulty: 'mix' | 'easy' | 'medium' | 'hard'
  messages: [{ id, sender, content }],
  questions: [{
    id, type, content, difficulty, topicName, options, explanation,
    sourceUrl, sourceTitle, sourceChecked, isApproved,
  }],
}

// draft: điền sẵn vào trang Tạo bộ đề
{ title, description, subjectId, courseTerm, durationMinutes, questions }

// LearningPath. position: số thứ tự chương. set là đề ôn chưa làm có câu của chương, null thì trang mời AI tạo 5 câu
{
  subjects: [{ id, name }], subjectId, subjectName, answeredCount, neededCount,
  topics: [{
    topicId, name, position, correct, total, percent, wrongCount,
    materials: [{ id, title, isRead }],
    set: { assignmentId, title },
  }],
}

// weakTopic trong GET /me/dashboard
{ subjectId, subjectName, name, position, correct, total }

// Progress
{ subjects, subjectId, days, assignmentCount, attemptCount, scores, topics }

// StudentStats
{ course, correctCount, answeredCount, average, attemptCount, results, topics, days }

// TeacherStats
{ done, total, average, scoreCount, publicSetCount, setCount, questionCount, tests }
```

Dữ liệu mẫu đầy đủ của từng trường nằm trong `mock/progress.js` và `mock/quiz-sessions.js`.

## Giai đoạn 10

Trang quản trị và thanh nhắc bài làm dở. Các API `/admin/...` chỉ dành cho quản trị viên, vai trò khác nhận `403`.

| API | Vai trò | Gửi lên | Trả về | Lỗi |
|---|---|---|---|---|
| `GET /me/doing-attempt` | SV | | `{ attempt: { attemptId, title, remainingSeconds } }`, không có bài dở thì `attempt` là `null` | |
| `GET /admin/users?search&role&status&page` | QT | `status`: `active` hoặc `locked` | `{ total, page, pageCount, items: [AdminUser] }`, 20 người mỗi trang | |
| `PATCH /admin/users/:id` | QT | `{ isLocked }` | `AdminUser` | `404`, `409` khi khóa chính mình |
| `GET /admin/subjects` | QT | | `[AdminSubject]`, gồm cả môn ngừng dùng | |
| `POST /admin/subjects` | QT | `{ name }` | `AdminSubject` | `400`, `409` trùng tên, đều có `fields.name` |
| `PATCH /admin/subjects/:id` | QT | `{ name }` hoặc `{ isActive }` | `AdminSubject` | `400`, `404`, `409` |
| `POST /admin/topics` | QT | `{ subjectId, name }` | `{ id, name }` | `400`, `404`, `409` |
| `PATCH /admin/topics/:id` | QT | `{ name }` | `{ id, name }` | `400`, `404`, `409` |
| `GET /admin/ai-usage?days` | QT | `days`: `1`, `7`, `30` | `AiUsage` | |
| `GET /admin/settings` | QT | | `{ teacherDailyLimit, studentDailyLimit }` | |
| `PATCH /admin/settings` | QT | `{ teacherDailyLimit, studentDailyLimit }`, số nguyên từ 0 đến 1.000 | như `GET` | `400` có `fields` |

`GET /admin/topics` trong đặc tả chưa dùng, vì chủ đề đã nằm trong `GET /admin/subjects`. `GET /me/doing-attempt` chưa có trong đặc tả.

Backend cần làm:

- Tài khoản bị khóa: mọi yêu cầu tiếp theo trả `401`, giao diện sẽ về trang đăng nhập. Đăng nhập lại trả `403`. Mở khóa thì dữ liệu còn nguyên.
- Còn nhiều bài làm dở thì `doing-attempt` trả bài sắp hết giờ nhất. Hết giờ thì tự nộp trước rồi mới trả lời.
- Tên môn và chủ đề từ 1 đến 100 ký tự. So trùng không phân biệt chữ hoa và chữ thường. Chủ đề chỉ cần khác nhau trong cùng một môn.
- Môn ngừng dùng không có trong `GET /subjects`. Câu hỏi, lớp, bộ đề cũ vẫn xem được. Sửa bộ đề cũ được giữ môn đó.
- Giới hạn mới có hiệu lực ngay. Giới hạn là 0 thì `GET /ai/quota` trả `limit: 0`, các API gọi AI trả `429`.
- Ngày tính từ 0 giờ theo giờ Việt Nam.

### Kiểu dữ liệu

```js
// AdminUser. Không gửi mật khẩu
{ id, fullName, email, role, createdAt, isLocked }

// AdminSubject
{ id, name, isActive, topics: [{ id, name }] }

// AiUsage. feature: 'generate' | 'check' | 'explain' | 'suggest' | 'web'
// byDay: ngày mới nhất đứng trước, ngày không có lượt nào vẫn có một dòng
{
  days, callCount, errorCount, tokenCount,
  byFeature: [{ feature, callCount, errorCount, tokenCount }],
  byDay: [{ date: '2026-12-28', callCount, errorCount, tokenCount }],
}
```
