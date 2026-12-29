import { Link } from 'react-router';
import { formatDateTime, formatNumber } from '../../lib/format.js';
import { NoClassBox } from './NoClassBox.jsx';

function TestRow({ test, isUpcoming }) {
  const time = isUpcoming ? `mở lúc ${formatDateTime(test.opensAt)}` : test.closesAt ? `đóng lúc ${formatDateTime(test.closesAt)}` : 'chưa đặt giờ đóng';
  return (
    <li>
      <div className="grow"><strong>{test.title}</strong><small>{test.className}, {test.durationMinutes} phút, {time}</small></div>
      {test.attemptStatus === 'submitted' && <><span>Đã nộp</span><Link className="button secondary" to={`/attempts/${test.attemptId}`}>Xem kết quả</Link></>}
      {test.attemptStatus === 'doing' && <Link className="button" to={`/attempts/${test.attemptId}`}>Làm tiếp</Link>}
      {test.attemptStatus === 'none' && !isUpcoming && <Link className="button" to={`/tests/${test.id}`}>Vào bài</Link>}
    </li>
  );
}

// Bài nên làm ngay, và bài sắp mở kèm giờ gửi email nhắc
function Next({ test, upcoming }) {
  return (
    <section className="hero">
      <div>
        <h2>{test ? test.title : 'Hiện không có bài nào cần làm'}</h2>
        <p>{test ? `${test.className}, ${test.questionCount} câu, ${test.durationMinutes} phút. Đóng lúc ${formatDateTime(test.closesAt)}.` : 'Bài mới sẽ hiện ở đây khi đến giờ mở.'}</p>
        {test && <Link className="button" to={test.attemptId ? `/attempts/${test.attemptId}` : `/tests/${test.id}`}>{test.attemptId ? 'Làm tiếp' : 'Vào bài'}</Link>}
      </div>
      {upcoming && (
        <div className="hero-side">
          <small>Bài sắp mở</small>
          <strong>{upcoming.title}</strong>
          <p>Mở lúc {formatDateTime(upcoming.opensAt)}.{upcoming.reminderAt && ` Web gửi email nhắc bạn lúc ${formatDateTime(upcoming.reminderAt)}.`}</p>
          <Link className="button secondary" to={`/my-classes/${upcoming.classId}`}>Xem lịch của lớp</Link>
        </div>
      )}
    </section>
  );
}

export function TestHome({ data, functions }) {
  const { openTests, upcomingTests, recentResults } = data;
  return (
    <>
      <NoClassBox data={data} />
      {data.hasClass && <Next test={openTests.find((t) => t.attemptStatus !== 'submitted')} upcoming={upcomingTests[0]} />}
      <h2>Bài đang mở</h2>
      <ul className="list">
        {openTests.map((test) => <TestRow key={test.id} test={test} />)}
        {openTests.length === 0 && <li>Hiện chưa có bài kiểm tra nào đang mở.</li>}
      </ul>
      {upcomingTests.length > 0 && (
        <>
          <h2>Sắp mở</h2>
          <ul className="list">{upcomingTests.map((test) => <TestRow key={test.id} test={test} isUpcoming />)}</ul>
        </>
      )}
      {recentResults.length > 0 && (
        <>
          <h2>Kết quả gần đây</h2>
          <ul className="list">
            {recentResults.map((r) => (
              <li key={r.attemptId}>
                <div className="grow"><strong>{r.title}</strong><small>Nộp {formatDateTime(r.submittedAt)}</small></div>
                <strong>{formatNumber(r.score)} điểm</strong>
                <Link className="button secondary" to={`/attempts/${r.attemptId}`}>Xem kết quả</Link>
              </li>
            ))}
          </ul>
        </>
      )}
      {functions}
    </>
  );
}
