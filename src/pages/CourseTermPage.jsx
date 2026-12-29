import { Link, useParams } from 'react-router';
import { MaterialRow } from '../components/courses/MaterialRow.jsx';
import { PracticeSetRow } from '../components/courses/PracticeSetRow.jsx';
import { EmptyState, ErrorState, Loading } from '../components/Feedback.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { ProgressBar } from '../components/ProgressBar.jsx';
import { placeText, termText } from '../lib/courseText.js';
import { percent } from '../lib/format.js';
import { useApi } from '../lib/useApi.js';

export function CourseTermPage() {
  const { id } = useParams();
  const { data, error, status, reload } = useApi(`/course-terms/${id}`);
  if (data) return <Course course={data} />;
  return (
    <>
      <PageHeader title="Môn học" />
      {status === 404 && <EmptyState text={error}><Link className="button" to="/subjects">Xem các môn</Link></EmptyState>}
      {error && status !== 404 && <ErrorState message={error} onRetry={reload} />}
      {!error && <Loading />}
    </>
  );
}

function Course({ course }) {
  const { subjectName, level, majorId, kind, done, total, materials, sets } = course;
  return (
    <>
      <PageHeader title={subjectName} description={placeText(course)}>
        <Link className="button secondary" to={`/subjects?level=${level}&majorId=${majorId}`}>Các môn khác</Link>
      </PageHeader>
      <div className="panel one-term">
        <strong>{termText(course)}</strong>
        <span className="muted">{kind}</span>
        {total > 0 && <ProgressBar label="Tiến độ môn học" done={done} total={total} />}
        <small>{total ? `Xong ${done}/${total} mục, ${percent(course)}%` : 'Chưa có tài liệu'}</small>
      </div>
      {total === 0 ? (
        <EmptyState text="Môn này chưa có tài liệu và đề ôn. Giáo viên thêm nội dung thì mục này sẽ hiện ở đây.">
          <Link className="button secondary" to="/library">Tìm tài liệu khác</Link>
        </EmptyState>
      ) : (
        <div className="two-columns">
          <section>
            <h2>Tài liệu</h2>
            <ul className="list">
              {materials.map((m) => <MaterialRow key={m.id} material={m} />)}
              {materials.length === 0 && <li>Chưa có tài liệu.</li>}
            </ul>
          </section>
          <section>
            <h2>Đề ôn</h2>
            <ul className="list">
              {sets.map((s) => <PracticeSetRow key={s.id} set={s} />)}
              {sets.length === 0 && <li>Chưa có đề ôn.</li>}
            </ul>
          </section>
        </div>
      )}
    </>
  );
}
