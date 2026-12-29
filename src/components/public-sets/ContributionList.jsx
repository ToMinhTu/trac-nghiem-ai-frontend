import { useState } from 'react';
import { Link } from 'react-router';
import { CHANGE_TYPE, CONTRIBUTION_STATUS, ROLE } from '../../labels.js';
import { formatDateTime } from '../../lib/format.js';
import { usePages } from '../../lib/usePages.jsx';
import { ChangeDiff } from './ChangeDiff.jsx';

const TAG = { pending: 'tag-closed', rejected: 'tag-rejected' };

export const ContributionTag = ({ status }) => <span className={`tag ${TAG[status] ?? 'tag-open'}`}>{CONTRIBUTION_STATUS[status]}</span>;

// "Thêm 1 câu, sửa 2 câu"
export function summaryText(changes) {
  const parts = Object.entries(CHANGE_TYPE)
    .map(([type, name]) => [name, changes.filter((c) => c.type === type).length])
    .filter(([, count]) => count)
    .map(([name, count]) => name.replace(' câu', ` ${count} câu`));
  return parts.map((text, i) => (i ? text.toLowerCase() : text)).join(', ');
}

// "Sửa câu 2", "Thêm câu mới"
export function changeTitle({ type, number }) {
  if (type === 'add') return `${CHANGE_TYPE.add} mới`;
  return `${CHANGE_TYPE[type]} ${number ?? '(đã bỏ khỏi đề)'}`;
}

// Tên người gửi kèm nhãn Giáo viên hoặc Sinh viên
const Sender = ({ name, role }) => <>{name} <span className="tag">{ROLE[role]}</span> </>;

// Danh sách đóng góp. showSet ghi tên đề, showSender ghi tên người gửi.
export function ContributionList({ items, showSet, showSender }) {
  const [openId, setOpenId] = useState(null);
  const [rows, pages] = usePages(items, 'Các trang đóng góp');
  return (
    <>
      <ul className="list">
        {rows.map(({ id, setTitle, senderName, senderRole, canDecide, note, status, createdAt, changes }) => {
          const isOpen = openId === id;
          const summary = summaryText(changes);
          const sender = showSender && <Sender name={senderName} role={senderRole} />;
          return (
            <li key={id}>
              <div className="grow">
                <strong>{showSet ? setTitle : <>{sender}{summary}</>}</strong>
                <div>{showSet && <>{sender}{summary}. </>}{note}</div>
                <small>{formatDateTime(createdAt)}</small>
              </div>
              <ContributionTag status={status} />
              <button type="button" className="secondary" aria-expanded={isOpen} onClick={() => setOpenId(isOpen ? null : id)}>
                {isOpen ? 'Ẩn thay đổi' : 'Xem thay đổi'}
              </button>
              <Link className={canDecide ? 'button' : undefined} to={`/contributions/${id}`} aria-label={`${canDecide ? 'Duyệt' : 'Chi tiết'} đóng góp cho đề ${setTitle}`}>
                {canDecide ? 'Duyệt' : 'Chi tiết'}
              </Link>
              {isOpen && (
                <div className="changes">
                  {changes.map((change) => (
                    <article key={change.id}>
                      <h2>{changeTitle(change)}</h2>
                      <ChangeDiff change={change} />
                    </article>
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {pages}
    </>
  );
}
