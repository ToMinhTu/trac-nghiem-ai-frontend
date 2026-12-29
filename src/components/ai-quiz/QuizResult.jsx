import { useRef, useState } from 'react';
import { DIFFICULTY } from '../../labels.js';
import { quizText } from '../../lib/courseText.js';
import { ErrorState } from '../Feedback.jsx';
import { SourceLink } from '../questions/QuestionView.jsx';
import { SearchSuggestion } from './SearchSuggestion.jsx';
import { QuizQuestion } from './QuizQuestion.jsx';

const STEPS = ['Đang tìm trên mạng', 'Đang đọc các trang tìm được', 'Đang soạn câu hỏi'];

const levelText = (questions) =>
  Object.entries(DIFFICULTY)
    .map(([key, name]) => [questions.filter((q) => q.difficulty === key).length, name.toLowerCase()])
    .filter(([count]) => count)
    .map(([count, name]) => `${count} câu ${name}`)
    .join(', ');

// quiz là kết quả của useQuizSession. onSave: giáo viên tạo bộ đề, sinh viên làm bài.
export function QuizResult({ quiz, isTeacher, onSave, showToast }) {
  const { session, isRunning, pollError } = quiz;
  const [saving, setSaving] = useState(false);
  const headingRef = useRef(null);
  const tell = (err) => showToast(err.message);

  if (pollError) return <ErrorState message={pollError} onRetry={quiz.retryPoll} />;
  if (isRunning) {
    return (
      <div className="panel working" role="status">
        <h2>{STEPS[session.step - 1]}</h2>
        <i />
        <p>Bước {session.step} trên 3</p>
      </div>
    );
  }
  if (session?.status === 'failed') {
    return <div className="problem" role="alert"><strong>AI chưa soạn được đề.</strong> Yêu cầu của bạn vẫn còn, bạn bấm Tạo đề để thử lại.</div>;
  }
  if (!session?.questions.length) {
    return (
      <div className="panel">
        <h2>Bộ đề sẽ hiện ở đây</h2>
        <p>
          AI tìm các trang cùng chủ đề, đọc rồi soạn câu mới.{' '}
          {isTeacher ? 'Bạn duyệt từng câu trước khi lưu thành bộ đề.' : 'Đề chỉ mình bạn thấy, làm lại được nhiều lần.'}
        </p>
      </div>
    );
  }

  const { questions, config, answersVisible } = session;
  const approvedCount = questions.filter((q) => q.isApproved).length;
  const pages = [...new Map(questions.filter((q) => q.sourceUrl).map((q) => [q.sourceUrl, q])).values()];

  async function save() {
    setSaving(true);
    try {
      await onSave(await quiz.save());
    } catch (err) {
      tell(err);
      setSaving(false);
    }
  }

  return (
    <>
      <div className="section-head">
        <div>
          <h2 ref={headingRef} tabIndex={-1}>{questions.length} câu, {quizText(config.courseTerm, config.topicName)}</h2>
          <p className="muted">{levelText(questions)}</p>
        </div>
        <div className="actions">
          <button type="button" disabled={saving || (isTeacher && !approvedCount)} onClick={save}>
            {isTeacher
              ? saving ? 'Đang tạo...' : `Tạo bộ đề từ ${approvedCount} câu đã duyệt`
              : saving ? 'Đang vào bài...' : 'Làm bài ngay'}
          </button>
          {isTeacher
            ? <button type="button" className="secondary" disabled={approvedCount === questions.length} onClick={() => quiz.update({ approveAll: true }).catch(tell)}>Duyệt tất cả</button>
            : <button type="button" className="secondary" onClick={() => quiz.update({ answersVisible: !answersVisible }).catch(tell)}>{answersVisible ? 'Ẩn đáp án' : 'Xem đáp án'}</button>}
        </div>
      </div>
      <details className="panel sources">
        <summary>{pages.length} trang AI đã tham khảo</summary>
        <ul>{pages.map((q) => <li key={q.sourceUrl}><SourceLink url={q.sourceUrl} title={q.sourceTitle} /></li>)}</ul>
      </details>
      <SearchSuggestion html={session.searchSuggestionHtml} />
      {questions.map((q, i) => (
        <QuizQuestion
          key={q.id}
          number={i + 1}
          question={q}
          onApprove={isTeacher ? (isApproved) => quiz.approve(q.id, isApproved).catch(tell) : undefined}
          onReplace={() => quiz.replace(q.id).catch(tell)}
          onRemove={() => quiz.remove(q.id).then(() => headingRef.current?.focus({ preventScroll: true }), tell)}
        />
      ))}
    </>
  );
}
