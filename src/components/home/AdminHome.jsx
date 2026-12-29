import { Link } from 'react-router';
import { StatCards } from '../StatCards.jsx';

export function AdminHome({ data, functions }) {
  return (
    <>
      <StatCards
        items={[
          [data.userCount, 'tài khoản', '/admin'],
          [data.aiCallCount, 'lượt gọi AI hôm nay', '/admin?tab=ai'],
          [data.aiErrorCount, 'lỗi AI hôm nay', '/admin?tab=ai'],
        ]}
      />
      {functions}
      <h2>Việc cần xem</h2>
      <ul className="list">
        <li>
          <strong className="grow">{data.lockedCount} tài khoản đang bị khóa</strong>
          <Link className="button secondary" to="/admin?status=locked">Mở danh sách</Link>
        </li>
        <li>
          <strong className="grow">{data.inactiveSubjectCount} môn học đã ngừng dùng</strong>
          <Link className="button secondary" to="/admin?tab=subjects">Mở môn học</Link>
        </li>
      </ul>
    </>
  );
}
