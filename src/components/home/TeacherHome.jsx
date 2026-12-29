import { Link } from 'react-router';
import { formatDateTime } from '../../lib/format.js';
import { EmptyState } from '../Feedback.jsx';
import { StatCards } from '../StatCards.jsx';

const closeText = ({ closesAt }) => (closesAt ? `đóng lúc ${formatDateTime(closesAt)}` : 'chưa đặt giờ đóng');

function NextAssignment({ assignment }) {
  if (!assignment) {
    return (
      <div className="hero-side">
        <p>Chưa có bài nào đang mở</p>
        <Link className="button secondary" to="/assignments/new">Giao kiểm tra cho lớp</Link>
      </div>
    );
  }
  return (
    <div className="hero-side">
      <small>{assignment.closesAt ? 'Bài sắp đóng' : 'Bài đang mở'}</small>
      <strong>{assignment.title}</strong>
      <p>Bài {closeText(assignment)}, đã có {assignment.submittedCount} sinh viên nộp.</p>
      <Link className="button secondary" to={`/assignments/${assignment.id}`}>Xem kết quả</Link>
    </div>
  );
}

export function TeacherHome({ data, functions }) {
  const { openAssignments, questionCount, pendingContributionCount } = data;
  return (
    <>
      {data.joinRequestCount > 0 && (
        <div className="banner">
          <span>Có <strong>{data.joinRequestCount} sinh viên</strong> xin vào lớp của bạn.</span>
          <Link className="button secondary" to={`/classes/${data.joinRequestClassId}?tab=requests`}>Xem yêu cầu</Link>
        </div>
      )}
      {pendingContributionCount > 0 && (
        <div className="banner">
          <span>Có <strong>{pendingContributionCount} đóng góp</strong> cho đề công khai của bạn đang chờ duyệt.</span>
          <Link className="button secondary" to="/contributions">Xem đóng góp</Link>
        </div>
      )}
      <section className="hero">
        <div>
          <h2>{questionCount ? 'Có tài liệu mới? Để AI soạn câu nháp, bạn duyệt rồi lưu.' : 'Bạn chưa có câu hỏi nào. Hãy bắt đầu từ một tài liệu có sẵn.'}</h2>
          <div className="actions">
            <Link className="button" to="/generate">Sinh câu hỏi bằng AI</Link>
            <Link className="button secondary" to="/ai-quiz">AI tìm trên mạng</Link>
            <Link className="button secondary" to="/questions/new">Tự soạn câu hỏi</Link>
          </div>
        </div>
        <NextAssignment assignment={openAssignments[0]} />
      </section>
      <StatCards
        items={[
          [questionCount, 'câu hỏi trong ngân hàng', '/questions'],
          [data.setCount, 'bộ đề của bạn', '/sets'],
          [openAssignments.length, 'bài đang mở', '/assignments'],
          [data.classCount, 'lớp đang dạy', '/classes'],
        ]}
      />
      {functions}
      <h2>Bài đang mở, sắp đóng trước</h2>
      {openAssignments.length === 0 ? (
        <EmptyState text="Chưa có bài nào đang mở."><Link className="button" to="/assignments/new">Giao bài</Link></EmptyState>
      ) : (
        <ul className="list">
          {openAssignments.map((a) => (
            <li key={a.id}>
              <div className="grow"><strong>{a.title}</strong><small>{a.className}, {closeText(a)}</small></div>
              <span>{a.submittedCount}{a.memberCount !== null && `/${a.memberCount}`} đã nộp</span>
              <Link className="button secondary" to={`/assignments/${a.id}`}>Xem kết quả</Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
