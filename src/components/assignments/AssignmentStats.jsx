import { formatNumber } from '../../lib/format.js';
import { LETTERS } from '../../lib/question.js';
import { useApi } from '../../lib/useApi.js';
import { Bar } from '../Bar.jsx';
import { EmptyState, ErrorState, Loading } from '../Feedback.jsx';
import { StatCards } from '../StatCards.jsx';

const RANGES = ['0 đến dưới 2', '2 đến dưới 4', '4 đến dưới 6', '6 đến dưới 8', '8 đến 10'];

function QuestionStats({ number, question, attemptCount }) {
  const { content, correctPercent, options } = question;
  const isLow = correctPercent < 30;
  return (
    <article className="panel">
      <div className="section-head">
        <h3>Câu {number}. {content}</h3>
        <strong className={isLow ? 'error' : undefined}>{correctPercent}% đúng</strong>
      </div>
      {isLow && <p className="error">Dưới 30% đúng, nên xem lại câu này.</p>}
      {options.map((o, i) => (
        <Bar
          key={o.key}
          label={<>{LETTERS[i]}. {o.content}{o.isCorrect && <strong> (đúng)</strong>}</>}
          value={o.count}
          max={attemptCount}
          text={`${o.count} người`}
          tone={o.isCorrect ? 'good' : 'wrong'}
        />
      ))}
    </article>
  );
}

export function AssignmentStats({ assignmentId }) {
  const { data, error, reload } = useApi(`/assignments/${assignmentId}/stats`);
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return <Loading />;
  if (!data.attemptCount) return <EmptyState text="Chưa có lượt nộp nào để thống kê." />;
  const { attemptCount, average, highest, lowest, distribution, questions } = data;
  return (
    <>
      {attemptCount < 5 && <p className="notice">Mới có dưới 5 lượt nộp, số liệu chưa đủ để kết luận.</p>}
      <StatCards items={[[formatNumber(average), 'điểm trung bình'], [formatNumber(highest), 'cao nhất'], [formatNumber(lowest), 'thấp nhất'], [attemptCount, 'lượt được tính']]} />
      <section className="bars">
        <h2>Phân bố điểm</h2>
        {distribution.map((count, i) => <Bar key={RANGES[i]} label={RANGES[i]} value={count} max={Math.max(...distribution)} text={`${count} bài`} />)}
      </section>
      <h2>Từng câu hỏi</h2>
      {questions.map((q, i) => <QuestionStats key={q.id} number={i + 1} question={q} attemptCount={attemptCount} />)}
    </>
  );
}
