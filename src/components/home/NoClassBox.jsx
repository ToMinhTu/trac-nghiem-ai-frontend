import { Link } from 'react-router';

// Nhắc sinh viên chưa vào lớp nào, ở trang chủ của cả hai chế độ
export function NoClassBox({ data }) {
  if (data.hasClass) return null;
  return (
    <section className="banner">
      <div>
        <h2>Bạn chưa vào lớp nào</h2>
        <p>{data.hasPendingRequest ? 'Yêu cầu của bạn đang chờ giáo viên duyệt.' : 'Nhập mã lớp giáo viên gửi để xin vào lớp.'}</p>
      </div>
      <Link className="button" to={data.hasPendingRequest ? '/my-classes' : '/my-classes?join=1'}>{data.hasPendingRequest ? 'Xem yêu cầu' : 'Xin vào lớp'}</Link>
    </section>
  );
}
