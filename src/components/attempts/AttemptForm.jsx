import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { api } from '../../api.js';
import { KIND } from '../../labels.js';
import { formatClock } from '../../lib/format.js';
import { openAttempt } from '../../lib/pendingAnswers.js';
import { useAnswers } from '../../lib/useAnswers.js';
import { useConfirm } from '../../lib/useConfirm.jsx';
import { useCountdown } from '../../lib/useCountdown.js';
import { useLeaveGuard } from '../../lib/useLeaveGuard.jsx';
import { PageHeader } from '../PageHeader.jsx';
import { AnswerSheet } from './AnswerSheet.jsx';
import { QuestionChoices } from './QuestionChoices.jsx';
import { SaveWarning, saveText } from './SaveStatus.jsx';

// onFinished nhận { attempt, refused } khi lượt đã nộp, xem openAttempt
export function AttemptForm({ attempt, onFinished }) {
  const { id, assignment, questions } = attempt;
  const [params, setParams] = useSearchParams();
  const [left, syncClock] = useCountdown(attempt.remainingSeconds);
  const [dialog, ask] = useConfirm();
  const [sheetOpen, setSheetOpen] = useState(false);
  const questionRef = useRef(null);
  const lastIndex = useRef(null);
  const isTimeUp = left === 0;

  // Máy chủ quyết định lượt đã xong hay chưa, vì giáo viên có thể gia hạn hoặc đóng bài giữa chừng.
  // Đáp án còn trên máy được gửi trước khi tải kết quả.
  async function finish() {
    const result = await openAttempt(id);
    if (result.attempt.submittedAt) onFinished(result);
    else syncClock(result.attempt.remainingSeconds);
  }

  const { answers, change, save, state, savedAt, waitingIds } = useAnswers(attempt, {
    isStopped: isTimeUp,
    onSaved: syncClock,
    onClosed: () => finish().catch(() => {}),
  });
  const waitingCount = waitingIds.length;
  const isWaiting = state === 'offline' || state === 'failed';
  const guard = useLeaveGuard(
    () => isWaiting && waitingCount > 0,
    `Còn ${waitingCount} câu chưa gửi. Đáp án vẫn được giữ trên máy này, nhưng web chỉ gửi khi bạn mở lại bài.`
  );

  useEffect(() => {
    if (!isTimeUp) return undefined;
    const check = () => finish().catch(() => {});
    check();
    // Mất mạng đúng lúc hết giờ thì thử lại đến khi mở được kết quả
    const timer = setInterval(check, 3000);
    return () => clearInterval(timer);
  }, [isTimeUp]);

  // Số câu đang xem nằm trên đường dẫn để tải lại trang vẫn ở câu đó
  const index = Math.min(Math.max(Number.parseInt(params.get('q'), 10) || 1, 1), questions.length) - 1;
  const question = questions[index];
  const { selected, isFlagged } = answers[question.versionQuestionId];
  const isDone = (q) => answers[q.versionQuestionId].selected.length > 0;
  const doneCount = questions.filter(isDone).length;

  // Đổi câu thì đưa con trỏ về câu mới, không làm vậy khi vừa mở trang
  useEffect(() => {
    if (lastIndex.current !== null && lastIndex.current !== index) questionRef.current?.focus();
    lastIndex.current = index;
  }, [index]);

  function open(next) {
    // flushSync: vẽ lại ngay, để bấm liên tiếp không bị mất lần nào
    setParams({ q: next + 1 }, { replace: true, flushSync: true });
    setSheetOpen(false);
  }

  function submit() {
    const missing = questions.flatMap((q, i) => (isDone(q) ? [] : i + 1));
    const text = missing.length ? `Bạn còn ${missing.length} câu bỏ trống: câu ${missing.join(', ')}.` : 'Bạn đã trả lời đủ các câu.';
    ask({
      title: 'Nộp bài?',
      text: `${text} Sau khi nộp, bạn không sửa được đáp án.`,
      button: 'Nộp bài',
      async onConfirm() {
        try {
          await save();
        } catch (err) {
          // 409 là lượt vừa kết thúc, máy chủ đã nộp phần đã lưu
          if (err.status !== 409) throw new Error(`Chưa nộp được bài. ${err.message}`);
        }
        await api(`/attempts/${id}/submit`, { method: 'POST' });
        onFinished(await openAttempt(id));
      },
    });
  }

  return (
    <>
      <PageHeader title={assignment.title} description={`${KIND[assignment.kind]}, lượt ${attempt.attemptNo}`} />
      <div className="exam-bar">
        <span className={left < 60 ? 'exam-time low' : 'exam-time'} role="timer">Còn {formatClock(left)}</span>
        <span>Đã trả lời {doneCount}/{questions.length}</span>
        <span role="status">{isTimeUp && !isWaiting ? 'Đã hết giờ, đang nộp bài...' : saveText({ state, savedAt, waitingCount })}</span>
      </div>
      <SaveWarning state={state} waitingCount={waitingCount} isTimeUp={isTimeUp} />
      <div className="side exam">
        <section>
          <QuestionChoices
            key={question.versionQuestionId}
            headingRef={questionRef}
            number={index + 1}
            question={question}
            selected={selected}
            disabled={isTimeUp}
            onChange={(next) => change(question.versionQuestionId, { selected: next })}
          />
          <div className="actions">
            <button type="button" className="secondary" disabled={index === 0} onClick={() => open(index - 1)}>Câu trước</button>
            <button type="button" className="secondary" disabled={index === questions.length - 1} onClick={() => open(index + 1)}>Câu sau</button>
            <button type="button" className="secondary" disabled={isTimeUp} aria-pressed={isFlagged} onClick={() => change(question.versionQuestionId, { isFlagged: !isFlagged })}>
              {isFlagged ? 'Bỏ đánh dấu' : 'Đánh dấu xem lại'}
            </button>
          </div>
        </section>
        <aside className="panel">
          <AnswerSheet
            items={questions.map((q) => ({ id: q.versionQuestionId, isDone: isDone(q), isFlagged: answers[q.versionQuestionId].isFlagged, isWaiting: waitingIds.includes(q.versionQuestionId) }))}
            current={index}
            isOpen={sheetOpen}
            onToggle={() => setSheetOpen(!sheetOpen)}
            onPick={open}
          />
          <button type="button" disabled={isTimeUp || isWaiting} onClick={submit}>Nộp bài</button>
          {isWaiting && !isTimeUp && <p className="muted submit-note">{state === 'offline' ? 'Có mạng lại' : 'Máy chủ chạy lại'} thì bạn nộp được bài.</p>}
        </aside>
      </div>
      {dialog}
      {guard}
    </>
  );
}
