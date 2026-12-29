import { PracticeArt, TestArt } from '../components/ModeArt.jsx';
import { MODE } from '../labels.js';
import { useApi } from '../lib/useApi.js';
import { usePageTitle } from '../lib/usePageTitle.js';
import { usePlaceText } from '../lib/usePlaceText.js';

export function ModePage({ user, onChoose }) {
  usePageTitle('Chọn chế độ');
  const place = usePlaceText(user);
  // Không tải được số liệu thì chỉ thiếu hai dòng nhắc, vẫn chọn chế độ được.
  const { data } = useApi('/me/dashboard?mode=practice');
  const course = data?.course;
  return (
    <main className="choose">
      <h1>Chào {user.fullName}, hôm nay bạn muốn làm gì?</h1>
      <p className="muted">{place}</p>
      <div className="mode-cards">
        <button type="button" className="mode-practice" onClick={() => onChoose('practice')}>
          <PracticeArt />
          <strong>{MODE.practice}</strong>
          <span>Đọc tài liệu, làm đề nhiều lần, xem giải thích ngay sau khi nộp.</span>
          <em>{course ? `${course.subjectName}: đã xong ${course.done}/${course.total} mục` : 'Xem các môn của bạn'}</em>
        </button>
        <button type="button" className="mode-test" onClick={() => onChoose('test')}>
          <TestArt />
          <strong>{MODE.test}</strong>
          <span>Mở bài giáo viên giao cho lớp. Có đồng hồ, mỗi bài làm một lần.</span>
          <em>{data?.waitingTestCount ? `${data.waitingTestCount} bài đang chờ bạn làm` : data ? 'Chưa có bài nào đang chờ' : 'Mở bài kiểm tra'}</em>
        </button>
      </div>
      <p className="muted">Bạn đổi chế độ được bất cứ lúc nào ở đầu trang.</p>
    </main>
  );
}
