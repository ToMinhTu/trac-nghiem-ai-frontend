import { Link } from 'react-router';
import { minutesBetween } from '../../lib/duration.js';
import { formatDateTime, formatNumber } from '../../lib/format.js';
import { useApi } from '../../lib/useApi.js';
import { useStartAttempt } from '../../lib/useStartAttempt.js';
import { AiLock } from '../AiLock.jsx';
import { AttemptReview } from '../assignments/AttemptReview.jsx';
import { FieldError } from '../Feedback.jsx';
import { PageHeader } from '../PageHeader.jsx';
import { ExplainAnswer } from './ExplainAnswer.jsx';

// refused: { count, message } khi có đáp án gửi bù mà máy chủ không nhận
export function AttemptResult({ attempt, refused }) {
  const { id, assignment, questions, attempts, answersVisible, answersVisibleAt, submitType, startedAt, submittedAt } = attempt;
  const { start, starting, error } = useStartAttempt(assignment.id);
  const lock = useApi('/ai/quota').data?.lockedBy;
  return (
    <>
      <PageHeader title="Kết quả" description={assignment.title} />
      {refused && <p className="notice" role="alert"><strong>Có {refused.count} câu làm lúc mất mạng không được tính.</strong> {refused.message}</p>}
      {submitType === 'late_sync' && <p className="success" role="status">Đáp án làm lúc mất mạng đã được gửi bù và tính điểm.</p>}
      {submitType === 'auto' && <p className="notice" role="status">Bài này đã hết giờ hoặc đã đóng nên web tự nộp với các đáp án đã lưu.</p>}
      <section className="hero">
        <div><span className="number score">{formatNumber(attempt.score)}</span> / 10 điểm</div>
        <div>
          <p>
            {answersVisible && <>Đúng {questions.filter((q) => q.isCorrect).length}/{questions.length} câu<br /></>}
            Thời gian làm: {minutesBetween(startedAt, submittedAt)} phút<br />
            Nộp lúc {formatDateTime(submittedAt)}
          </p>
          {assignment.kind === 'practice' && (
            <div className="actions">
              {assignment.status === 'open' && <button type="button" disabled={starting} onClick={start}>{starting ? 'Đang vào bài...' : 'Làm lại'}</button>}
              {assignment.isPersonal
                ? <Link className="button secondary" to="/ai-quiz">Tạo đề khác</Link>
                : assignment.setId && <Link className="button secondary" to={`/public-sets/${assignment.setId}?tab=reviews`}>Đánh giá đề</Link>}
            </div>
          )}
          <FieldError text={error} />
        </div>
      </section>
      {attempts.length > 1 && (
        <>
          <h2>Các lượt đã nộp</h2>
          <ul className="list">
            {attempts.map((a) => (
              <li key={a.id}>
                <div className="grow">Lượt {a.attemptNo}, {formatDateTime(a.submittedAt)}</div>
                <strong>{formatNumber(a.score)} điểm</strong>
                {a.id === id ? (
                  <span className="tag tag-open">Đang xem</span>
                ) : (
                  <Link className="button secondary" to={`/attempts/${a.id}`} aria-label={`Xem lượt ${a.attemptNo}`}>Xem</Link>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
      {!answersVisible && (
        <p className="notice"><strong>Chưa đến lúc xem đáp án.</strong> Bạn xem được từ {formatDateTime(answersVisibleAt)}.</p>
      )}
      {answersVisible && <AiLock lock={lock} />}
      {answersVisible && questions.map((q, i) => (
        <AttemptReview key={q.versionQuestionId} number={i + 1} question={q} chosenText="Bạn chọn">
          {!q.isCorrect && <ExplainAnswer attemptId={id} question={q} disabled={Boolean(lock)} />}
        </AttemptReview>
      ))}
    </>
  );
}
