import { Link } from 'react-router';
import { levelOf } from '../../lib/level.js';
import { reviewLink } from '../../lib/reviewLink.js';
import { useApi } from '../../lib/useApi.js';
import { ColumnChart, scoreColumns } from '../ColumnChart.jsx';
import { EmptyState, ErrorState, Loading } from '../Feedback.jsx';
import { LevelBar } from '../LevelBar.jsx';
import { SelectField } from '../SelectField.jsx';

const RANGES = [[7, '7 ngày gần đây'], [30, '30 ngày gần đây'], [90, '90 ngày gần đây']];

export function ProgressTab({ params, onChange }) {
  const query = new URLSearchParams({ subjectId: params.get('subjectId') ?? '', days: params.get('days') ?? '' });
  const { data, error, reload } = useApi(`/me/progress?${query}`, { keepData: true });

  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return <Loading />;
  return (
    <>
      <div className="row">
        <SelectField label="Môn học" value={params.get('subjectId') ?? data.subjectId} onChange={(subjectId) => onChange({ subjectId })} options={data.subjects.map((s) => [s.id, s.name])} />
        <SelectField label="Khoảng thời gian" value={params.get('days') ?? data.days} onChange={(days) => onChange({ days })} options={RANGES} />
      </div>
      {data.attemptCount === 0
        ? <EmptyState text="Chưa có bài nào trong khoảng này."><Link className="button" to="/library">Chọn tài liệu</Link></EmptyState>
        : <Charts key={`${data.subjectId}-${data.days}`} data={data} />}
    </>
  );
}

function Charts({ data }) {
  const { subjectId, assignmentCount, attemptCount, scores, topics } = data;
  return (
    <>
      <p className="muted">{assignmentCount} bài, {attemptCount} lượt đã nộp</p>
      <div className="two-columns">
        <section className="panel">
          <h2>Điểm theo thời gian</h2>
          <ColumnChart label="Điểm các lượt gần đây, thang 10" items={scoreColumns(scores)} />
        </section>
        <section className="panel">
          <h2>Tỷ lệ đúng theo chương, từ yếu đến mạnh</h2>
          {topics.length === 0 && <p>Chưa có câu nào được xem đáp án.</p>}
          {topics.length > 0 && (
            <>
              <ul className="level-bars">
                {topics.map(({ topicName, percent }) => (
                  <LevelBar key={topicName} name={<Link to={reviewLink(subjectId, topicName)}>{topicName}</Link>} text={`${percent}%`} percent={percent} tone={levelOf(percent)} />
                ))}
              </ul>
              <p className="muted">Bấm tên chương để luyện câu sai.</p>
            </>
          )}
        </section>
      </div>
    </>
  );
}
