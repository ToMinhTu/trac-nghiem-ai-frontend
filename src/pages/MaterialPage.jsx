import { useRef, useState } from 'react';
import { Link, useNavigate, useOutletContext, useParams } from 'react-router';
import { api } from '../api.js';
import { EmptyState, ErrorState, FieldError, Loading } from '../components/Feedback.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { courseText } from '../lib/courseText.js';
import { useApi } from '../lib/useApi.js';

export function MaterialPage({ user }) {
  const { id } = useParams();
  const { data, error, status, errorData, reload } = useApi(`/materials/${id}`);
  const isStudent = user.role === 'student';
  if (data) return <Material key={id} material={data} isStudent={isStudent} />;

  const [backTo, backText] = !isStudent
    ? ['/my-materials', 'Về danh sách tài liệu']
    : errorData?.courseTermId ? [`/course-terms/${errorData.courseTermId}`, 'Về môn học'] : ['/library', 'Tất cả tài liệu ôn'];
  return (
    <>
      <PageHeader title="Tài liệu ôn" />
      {status === 404 && <EmptyState text={error}><Link className="button" to={backTo}>{backText}</Link></EmptyState>}
      {error && status !== 404 && <ErrorState message={error} onRetry={reload} />}
      {!error && <Loading />}
    </>
  );
}

function Material({ material, isStudent }) {
  const { title, body, example, readMinutes, ownerName, courseTerm } = material;
  return (
    <>
      <PageHeader title={title} description={courseText(courseTerm)} />
      <article className="panel reading">
        <p className="muted">Đọc khoảng {readMinutes} phút, người đăng: {ownerName}</p>
        {body.split(/\n\s*\n/).map((paragraph, i) => <p key={i}>{paragraph}</p>)}
        {example && <div className="example"><strong>Ví dụ</strong><p>{example}</p></div>}
      </article>
      {isStudent ? <StudentActions material={material} /> : <Link className="button secondary" to="/my-materials">Về danh sách tài liệu</Link>}
    </>
  );
}

// Đánh dấu đã học xong thì sang bài tiếp theo, hết bài thì về môn học để làm đề ôn
function StudentActions({ material }) {
  const { id, isRead, next, courseTerm } = material;
  const navigate = useNavigate();
  const { showToast } = useOutletContext();
  const busy = useRef(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const coursePath = `/course-terms/${courseTerm.id}`;

  async function finish() {
    if (busy.current) return;
    busy.current = true;
    setSaving(true);
    setError('');
    try {
      await api(`/materials/${id}/progress`, { method: 'PUT', body: { isRead: true } });
      showToast('Đã lưu tiến độ');
      navigate(next ? `/materials/${next.id}` : coursePath);
    } catch (err) {
      setError(err.message);
      setSaving(false);
      busy.current = false;
    }
  }

  return (
    <>
      <FieldError text={error} />
      <div className="actions">
        {isRead ? (
          <span className="tag tag-open">Đã học</span>
        ) : (
          <button type="button" disabled={saving} onClick={finish}>{saving ? 'Đang lưu...' : next ? 'Đã học, sang bài tiếp' : 'Đánh dấu đã học'}</button>
        )}
        {isRead && next && <Link className="button" to={`/materials/${next.id}`}>Bài tiếp: {next.title}</Link>}
        <Link className="button secondary" to={coursePath}>Về môn học</Link>
      </div>
    </>
  );
}
