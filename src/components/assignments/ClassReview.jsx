import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '../../api.js';
import { formatNumber } from '../../lib/format.js';
import { levelOf } from '../../lib/level.js';
import { MIN_REVIEWED } from '../../lib/scores.js';
import { useApi } from '../../lib/useApi.js';
import { AiOut } from '../AiLock.jsx';
import { EmptyState, ErrorState, FieldError, Loading } from '../Feedback.jsx';
import { LevelBar } from '../LevelBar.jsx';
import { SourceTag } from '../questions/QuestionView.jsx';

// AI viết nhận xét, còn mọi con số do hệ thống tính từ bài làm
export function ClassReview({ assignment }) {
  const path = `/assignments/${assignment.id}/ai-review`;
  const { data, error, reload } = useApi(path);
  const quota = useApi('/ai/quota');
  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState('');

  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return <Loading />;
  const { mock, submittedCount, reviewedCount, review, stats } = data;
  if (submittedCount < MIN_REVIEWED) {
    return <EmptyState text={`Cần ít nhất ${MIN_REVIEWED} sinh viên nộp bài để nhận xét. Hiện có ${submittedCount} bài.`} />;
  }

  async function ask() {
    setIsSending(true);
    setSendError('');
    try {
      await api(path, { method: 'POST' });
      reload();
      quota.reload();
    } catch (err) {
      setSendError(err.message);
    }
    setIsSending(false);
  }
  const askButton = (text) => (
    <button type="button" className={review ? 'secondary' : undefined} disabled={isSending || quota.data?.remaining === 0} onClick={ask}>{isSending ? 'AI đang đọc số liệu...' : text}</button>
  );
  const newCount = submittedCount - reviewedCount;

  if (!review) {
    return (
      <section className="panel">
        <h2>Nhờ AI nhận xét kết quả của cả lớp</h2>
        <p>AI đọc tỷ lệ đúng theo chương và theo câu, rồi chỉ ra phần cả lớp còn yếu và câu nên giảng lại. Tên và email sinh viên không được gửi đi.</p>
        {assignment.status === 'open' && <p className="muted">Bài còn mở, nhận xét có thể thay đổi khi có thêm bài nộp.</p>}
        <AiOut quota={quota.data} />
        <FieldError text={sendError} />
        {askButton('Nhờ AI nhận xét')}
      </section>
    );
  }

  const canMakeUp = assignment.kind === 'test' && !assignment.isClassArchived;
  return (
    <>
      {newCount > 0 && (
        <div className="notice">
          <p>Có thêm {newCount} bài nộp sau lần nhận xét này. Các số liệu bên dưới đã tính cả bài mới.</p>
          <AiOut quota={quota.data} />
          <FieldError text={sendError} />
          {askButton('Nhận xét lại')}
        </div>
      )}
      <section className="panel">
        <h2>Nhận xét kết quả của lớp <SourceTag source="ai" /></h2>
        <p>{review.comment}</p>
        {assignment.status === 'open' && <p className="muted">Bài còn mở, nhận xét có thể thay đổi khi có thêm bài nộp.</p>}
        {mock && <p className="muted">Câu chữ được soạn sẵn, chưa gọi Gemini. Số liệu lấy từ bài làm của lớp.</p>}
        {canMakeUp && <Link className="button" to={`/assignments/${assignment.id}/make-up`}>AI soạn đề ôn bù</Link>}
      </section>
      <div className="two-columns">
        <section className="panel">
          <h2>Tỷ lệ đúng theo chương</h2>
          <ul className="level-bars">
            {stats.topics.map((t) => <LevelBar key={t.topicId} name={t.name} text={`${t.percent}%`} percent={t.percent} tone={levelOf(t.percent)} />)}
          </ul>
        </section>
        <Reteach questions={stats.questions} />
      </div>
      <LowScores assignmentId={assignment.id} students={stats.lowScores} />
    </>
  );
}

const RETEACH_PERCENT = 60;

function Reteach({ questions }) {
  const low = questions.filter((q) => q.percent < RETEACH_PERCENT).sort((a, b) => a.percent - b.percent);
  return (
    <section className="panel">
      <h2>Câu nên giảng lại</h2>
      {low.length === 0 && <p>Câu nào cũng có từ {RETEACH_PERCENT}% lớp làm đúng.</p>}
      {low.length > 0 && (
        <ul className="list flush">
          {low.map((q) => (
            <li key={q.versionQuestionId}>
              <div className="grow"><strong>Câu {q.position}. {q.content}</strong><small>{q.topicName}. Đáp án: {q.answer}</small></div>
              <span>{q.percent}% đúng</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function LowScores({ assignmentId, students }) {
  return (
    <>
      <h2>Sinh viên dưới 5 điểm</h2>
      {students.length === 0 && <EmptyState text="Không có sinh viên nào dưới 5 điểm." />}
      {students.length > 0 && (
        <ul className="list">
          {students.map((s) => (
            <li key={s.studentId}>
              <div className="grow"><strong>{s.fullName}</strong><small>{s.studentCode}</small></div>
              <strong>{formatNumber(s.score)} điểm</strong>
              <Link className="button secondary" to={`/assignments/${assignmentId}?attempt=${s.attemptId}`} aria-label={`Xem bài của ${s.fullName}`}>Xem bài</Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
