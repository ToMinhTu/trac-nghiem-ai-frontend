import { Link } from 'react-router';
import { formatNumber, percent } from '../../lib/format.js';
import { levelOf } from '../../lib/level.js';
import { useApi } from '../../lib/useApi.js';
import { ErrorState, Loading } from '../Feedback.jsx';
import { LevelBar } from '../LevelBar.jsx';
import { Ring } from '../Ring.jsx';

export function TeacherActivity() {
  const { data, error, reload } = useApi('/me/profile-stats');
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return <Loading />;

  const { done, total, average, scoreCount, publicSetCount, setCount, questionCount, tests } = data;
  const averagePercent = Math.round((average ?? 0) * 10);
  return (
    <>
      <section className="rings" aria-label="Hoạt động chung">
        <div>
          <Ring percent={percent({ done, total })} label="Tỷ lệ nộp bài" />
          <strong>Tỷ lệ nộp bài</strong>
          <small>{done}/{total} lượt cần nộp</small>
        </div>
        <div>
          <Ring percent={averagePercent} label="Điểm trung bình của sinh viên" tone={scoreCount ? levelOf(averagePercent) : ''} />
          <strong>Điểm trung bình của sinh viên</strong>
          <small>{scoreCount ? `${formatNumber(average)}/10 trong bài kiểm tra` : 'Chưa có bài kiểm tra nào được nộp'}</small>
        </div>
        <div>
          <Ring percent={percent({ done: publicSetCount, total: setCount })} label="Đề đã công khai" />
          <strong>Đề đã công khai</strong>
          <small>{publicSetCount}/{setCount} bộ đề, {questionCount} câu hỏi</small>
        </div>
      </section>
      <section className="panel">
        <h2>Tỷ lệ nộp từng bài kiểm tra</h2>
        {tests.length === 0 && <p>Chưa có bài kiểm tra nào của lớp.</p>}
        <ul className="level-bars">
          {tests.map((t) => (
            <LevelBar key={t.assignmentId} name={<Link to={`/assignments/${t.assignmentId}`}>{t.title}</Link>} text={`${t.done}/${t.total}, ${percent(t)}%`} percent={percent(t)} />
          ))}
        </ul>
      </section>
    </>
  );
}
