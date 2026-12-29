import { useState } from 'react';
import { Link } from 'react-router';
import { CreateClassForm } from '../components/classes/CreateClassForm.jsx';
import { EmptyState, ErrorState, Loading } from '../components/Feedback.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { useApi } from '../lib/useApi.js';

function ClassRow({ group }) {
  const { id, name, subjectName, termName, isArchived, isLocked, memberCount, pendingCount, joinCode } = group;
  return (
    <li>
      <div className="grow"><strong>{name}</strong><small>{subjectName}, {termName.toLowerCase()}</small></div>
      {isArchived && <span className="tag tag-closed">Đã lưu trữ</span>}
      {!isArchived && isLocked && <span className="tag tag-closed">Đang khóa mã</span>}
      <span>{memberCount} sinh viên</span>
      {!isArchived && <strong className="code">{joinCode}</strong>}
      {pendingCount > 0 && <Link className="button" to={`/classes/${id}?tab=requests`} aria-label={`Duyệt ${pendingCount} yêu cầu vào lớp ${name}`}>Duyệt {pendingCount} yêu cầu</Link>}
      <Link className="button secondary" to={`/classes/${id}`} aria-label={`Mở lớp ${name}`}>Mở lớp</Link>
    </li>
  );
}

export function ClassesPage() {
  const { data, error, reload } = useApi('/classes');
  const [formOpen, setFormOpen] = useState(false);
  return (
    <>
      <PageHeader title="Lớp học">
        {!formOpen && <button type="button" onClick={() => setFormOpen(true)}>Tạo lớp</button>}
      </PageHeader>
      {formOpen && <CreateClassForm onCancel={() => setFormOpen(false)} />}
      {!data && (error ? <ErrorState message={error} onRetry={reload} /> : <Loading />)}
      {data?.length === 0 && <EmptyState text="Bạn chưa có lớp nào. Tạo lớp rồi gửi mã cho sinh viên." />}
      {data?.length > 0 && <ul className="list">{data.map((group) => <ClassRow key={group.id} group={group} />)}</ul>}
    </>
  );
}
