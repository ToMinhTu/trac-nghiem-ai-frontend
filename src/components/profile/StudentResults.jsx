import { useState } from 'react';
import { Link } from 'react-router';
import { KIND, RESULT_LEVEL } from '../../labels.js';
import { formatDate, formatNumber, percent } from '../../lib/format.js';
import { levelOf } from '../../lib/level.js';
import { useApi } from '../../lib/useApi.js';
import { Chips } from '../Chips.jsx';
import { ColumnChart } from '../ColumnChart.jsx';
import { EmptyState, ErrorState, Loading } from '../Feedback.jsx';
import { LevelBar } from '../LevelBar.jsx';
import { Ring } from '../Ring.jsx';

const weekday = (value) => new Date(value).toLocaleDateString('vi-VN', { weekday: 'short' });

export function StudentResults() {
  const { data, error, reload } = useApi('/me/profile-stats');
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return <Loading />;

  const { course, correctCount, answeredCount, average, attemptCount, results } = data;
  const correct = percent({ done: correctCount, total: answeredCount });
  const averagePercent = Math.round((average ?? 0) * 10);
  return (
    <>
      <section className="rings" aria-label="Kết quả chung">
        {course && (
          <div>
            <Ring percent={percent(course)} label={`Tiến độ môn ${course.subjectName}`} />
            <strong>Tiến độ môn {course.subjectName}</strong>
            <small>Xong {course.done}/{course.total} mục</small>
          </div>
        )}
        {answeredCount > 0 && (
          <div>
            <Ring percent={correct} label="Trả lời đúng" tone={levelOf(correct)} />
            <strong>Trả lời đúng</strong>
            <small>{correctCount}/{answeredCount} câu đã xem đáp án</small>
          </div>
        )}
        {attemptCount > 0 && (
          <div>
            <Ring percent={averagePercent} label="Điểm trung bình" tone={levelOf(averagePercent)} />
            <strong>Điểm trung bình</strong>
            <small>{formatNumber(average)}/10 qua {attemptCount} lượt nộp</small>
          </div>
        )}
      </section>
      {results.length === 0 && (
        <EmptyState text="Bạn chưa nộp bài nào. Kết quả sẽ hiện ở đây sau bài đầu tiên."><Link className="button" to="/library">Chọn đề ôn</Link></EmptyState>
      )}
      {results.length > 0 && <Details data={data} />}
    </>
  );
}

function Details({ data }) {
  const { results, topics, days } = data;
  const [kind, setKind] = useState('');
  const count = (key) => results.filter((r) => !key || r.kind === key).length;
  const shown = results.filter((r) => !kind || r.kind === kind);
  const most = Math.max(1, ...days.map((d) => d.count));
  return (
    <>
      <div className="section-head">
        <h2>Bài đã làm</h2>
        <Chips label="Lọc loại bài" options={[['', 'Tất cả'], ...Object.entries(KIND)].map(([key, name]) => [key, `${name} (${count(key)})`])} value={kind} onChange={setKind} />
      </div>
      {shown.length === 0 && <EmptyState text="Chưa có bài nào thuộc loại này." />}
      {shown.length > 0 && <div className="results">{shown.map((r) => <Result key={r.assignmentId} result={r} />)}</div>}
      <div className="two-columns">
        <section className="panel">
          <h2>Mức nắm vững theo chủ đề</h2>
          {topics.length === 0 && <p>Phần này hiện sau khi bạn được xem đáp án.</p>}
          <ul className="level-bars">
            {topics.map((t) => <LevelBar key={t.topicName} name={t.topicName} text={`${RESULT_LEVEL[levelOf(t.percent)]}, ${t.percent}%`} percent={t.percent} tone={levelOf(t.percent)} />)}
          </ul>
          {topics.some((t) => t.percent < 100) && <Link className="button secondary" to="/review-wrong">Luyện câu sai</Link>}
        </section>
        <section className="panel">
          <h2>Số câu đã làm trong 7 ngày</h2>
          <ColumnChart
            label="Số câu đã làm từng ngày"
            items={days.map((d, i) => ({ key: d.date, value: d.count || '', height: (d.count / most) * 100, caption: i === days.length - 1 ? 'Nay' : weekday(d.date) }))}
          />
          <p className="muted">Tổng {days.reduce((sum, d) => sum + d.count, 0)} câu.</p>
        </section>
      </div>
    </>
  );
}

function Result({ result }) {
  const { assignmentId, title, kind, attemptId, score, attemptCount, submittedAt, canRetry } = result;
  const value = Math.round((score ?? 0) * 10);
  const isHidden = score === null;
  return (
    <article>
      {!isHidden && <Ring percent={value} label={title} tone={levelOf(value)} />}
      <div>
        <strong>{title}</strong>
        <small>{KIND[kind]}{!isHidden && `, ${formatNumber(score)} điểm`}{!isHidden && attemptCount > 1 && `, cao nhất trong ${attemptCount} lượt`}</small>
        <small>Nộp gần nhất {formatDate(submittedAt)}</small>
        {isHidden ? <span className="level">Chưa đến lúc xem kết quả</span> : <span className={`level ${levelOf(value)}`}>{RESULT_LEVEL[levelOf(value)]}</span>}
        {!isHidden && (
          <div className="actions">
            <Link to={`/attempts/${attemptId}`} aria-label={`Xem kết quả ${title}`}>Xem kết quả</Link>
            {canRetry && <Link to={`/tests/${assignmentId}`} aria-label={`Làm lại ${title}`}>Làm lại</Link>}
          </div>
        )}
      </div>
    </article>
  );
}
