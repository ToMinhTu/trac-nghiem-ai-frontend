import { Link } from 'react-router';
import { termText } from '../lib/courseText.js';
import { ProgressBar } from './ProgressBar.jsx';

function SubjectCard({ courseTermId, subjectName, kind, done, total }) {
  return (
    <Link to={`/course-terms/${courseTermId}`} className={total ? undefined : 'empty'}>
      <strong>{subjectName}</strong>
      <small>{kind}</small>
      {total ? (
        <>
          <ProgressBar label={`Tiến độ ${subjectName}`} done={done} total={total} />
          <small>Xong {done}/{total} mục</small>
        </>
      ) : (
        <small>Chưa có tài liệu</small>
      )}
    </Link>
  );
}

// Môn của một năm học, chia theo học kì
export function SubjectCards({ subjects, studyYear }) {
  return (
    <div className="terms">
      {['hk1', 'hk2'].map((term) => {
        const list = subjects.filter((s) => s.term === term);
        return list.length > 0 && (
          <section key={term}>
            <h3 className="group-title">{termText({ studyYear, term })}</h3>
            <div className="subjects">{list.map((s) => <SubjectCard key={s.courseTermId} {...s} />)}</div>
          </section>
        );
      })}
    </div>
  );
}
