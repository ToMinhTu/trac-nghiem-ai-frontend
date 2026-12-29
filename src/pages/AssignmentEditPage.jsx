import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { AssignmentForm } from '../components/assignments/AssignmentForm.jsx';
import { EmptyState, ErrorState, Loading } from '../components/Feedback.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { emailText } from '../lib/emailText.js';
import { formatDateTime } from '../lib/format.js';
import { useApi } from '../lib/useApi.js';

export function AssignmentEditPage() {
  const { id } = useParams();
  const [created, setCreated] = useState(null);
  if (created) return <Created assignment={created} />;
  return (
    <>
      <PageHeader title={id ? 'Sửa bài đã giao' : 'Giao kiểm tra cho lớp'} />
      {id ? <SavedAssignment key={id} id={id} /> : <WithLists onCreated={setCreated} />}
    </>
  );
}

function Created({ assignment }) {
  const { title, kind, classId, className, memberCount, opensAt, closesAt, questionCount, durationMinutes, emails } = assignment;
  const isTest = kind === 'test';
  return (
    <>
      <PageHeader title={isTest ? 'Đã giao bài kiểm tra' : 'Đã giao bài ôn'} />
      <section className="panel">
        <h2>{title}</h2>
        <p>
          Lớp {className}, {memberCount} sinh viên<br />
          Mở lúc {formatDateTime(opensAt)}<br />
          Đóng lúc {formatDateTime(closesAt)}<br />
          {questionCount} câu, {durationMinutes} phút, {isTest ? 'làm một lần' : 'làm được nhiều lần'}
        </p>
      </section>
      <p className="success">{isTest && `${emailText(emails)}. `}Sinh viên thấy bài trong mục Lớp của tôi và vào bài từ đó, không cần mã.</p>
      <div className="actions">
        <Link className="button" to={`/classes/${classId}`}>Về lớp</Link>
        <Link className="button secondary" to="/assignments">Các bài đã giao</Link>
      </div>
    </>
  );
}

function SavedAssignment({ id }) {
  const { data, error, status, reload } = useApi(`/assignments/${id}`);
  const back = <Link className="button" to="/assignments">Về bài đã giao</Link>;
  // Đề ôn tập công khai không có giờ đóng, sửa trong bộ đề
  if (status === 404 || (data && !data.closesAt)) return <EmptyState text="Không tìm thấy bài giao.">{back}</EmptyState>;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return <Loading />;
  if (data.status === 'closed') return <EmptyState text="Bài đã đóng nên không sửa được.">{back}</EmptyState>;
  return <WithLists saved={data} />;
}

function WithLists({ saved, onCreated }) {
  const sets = useApi('/sets?scope=mine');
  const classes = useApi('/classes');
  const failed = [sets, classes].filter((x) => x.error);
  if (failed.length) return <ErrorState message={failed[0].error} onRetry={() => failed.forEach((x) => x.reload())} />;
  if (!sets.data || !classes.data) return <Loading />;
  const active = classes.data.filter((c) => !c.isArchived);
  const tests = sets.data.items.filter((s) => s.kind === 'test');
  if (!active.length) return <EmptyState text="Bạn cần có một lớp trước khi giao bài."><Link className="button" to="/classes">Tạo lớp</Link></EmptyState>;
  if (!tests.length) {
    return <EmptyState text="Bạn chưa có đề kiểm tra nào. Hãy tạo bộ đề trước."><Link className="button" to="/sets/new">Tạo bộ đề</Link></EmptyState>;
  }
  return <AssignmentForm saved={saved} sets={tests} classes={active} onSetsChanged={sets.reload} onCreated={onCreated} />;
}
