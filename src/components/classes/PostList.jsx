import { formatDateTime } from '../../lib/format.js';

// Thông báo của lớp, mới nhất ở trên. onDelete chỉ có ở trang của giáo viên.
export function PostList({ posts, onDelete }) {
  return (
    <ul className="list">
      {posts.map((post) => (
        <li key={post.id}>
          <div className="grow post"><p>{post.content}</p><small>{formatDateTime(post.createdAt)}</small></div>
          {onDelete && <button type="button" className="link" aria-label={`Xóa thông báo ${post.content.slice(0, 40)}`} onClick={() => onDelete(post)}>Xóa</button>}
        </li>
      ))}
      {posts.length === 0 && <li>Chưa có thông báo nào.</li>}
    </ul>
  );
}
