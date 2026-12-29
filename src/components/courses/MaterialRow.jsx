import { Link } from 'react-router';

// showType: ghi thêm chữ "Tài liệu" khi danh sách có cả đề ôn
export function MaterialRow({ material, showType }) {
  const { id, title, readMinutes, isRead } = material;
  return (
    <li>
      <div className="grow"><strong>{title}</strong><small>{showType ? 'Tài liệu, đọc' : 'Đọc'} khoảng {readMinutes} phút</small></div>
      {isRead && <span className="tag tag-open">Đã học</span>}
      <Link className="button secondary" to={`/materials/${id}`} aria-label={`Đọc ${title}`}>Đọc</Link>
    </li>
  );
}
