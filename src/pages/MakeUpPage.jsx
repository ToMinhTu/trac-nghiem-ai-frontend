import { useRef, useState } from 'react';
import { Link, useNavigate, useOutletContext, useParams, useSearchParams } from 'react-router';
import { AiOut } from '../components/AiLock.jsx';
import { QuizQuestion } from '../components/ai-quiz/QuizQuestion.jsx';
import { EmptyState, ErrorState, FieldError, Loading } from '../components/Feedback.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { SelectField } from '../components/SelectField.jsx';
import { MAX_MAKEUP, MIN_MAKEUP, MIN_REVIEWED, WEAK_PERCENT } from '../lib/scores.js';
import { useApi } from '../lib/useApi.js';
import { useQuizSession } from '../lib/useQuizSession.js';
import { failFields, useSubmit } from '../lib/useSubmit.js';

const STEPS = ['Đang tìm câu trong ngân hàng của bạn', 'Đang soạn thêm câu còn thiếu', 'Đang bỏ các câu bị trùng'];
const DEFAULT_COUNT = 6;

export function MakeUpPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  // Đề đang soạn nằm trên đường dẫn nên tải lại trang vẫn còn
  const [first] = useState({ id, sessionId: params.get('session') });
  const sessionId = first.id === id ? first.sessionId : null;
  const quota = useApi('/ai/quota');
  const list = useApi('/assignments');
  const review = useApi(`/assignments/${id}/ai-review`);
  // Tải lại số lượt mà lỗi thì vẫn dùng số cũ
  const known = useRef(null);
  if (quota.data) known.current = quota.data;

  const tests = list.data?.filter((a) => a.kind === 'test' && !a.isClassArchived && a.submittedCount >= MIN_REVIEWED);
  const assignment = tests?.find((a) => String(a.id) === id);
  const failed = [list, review, ...(known.current ? [] : [quota])].find((x) => x.error);
  const isMissing = review.status === 404 || (tests && !assignment);

  function content() {
    if (isMissing) {
      return <EmptyState text={`Cần một bài kiểm tra có ít nhất ${MIN_REVIEWED} sinh viên nộp để biết lớp yếu phần nào.`}><Link className="button" to="/assignments">Bài đã giao</Link></EmptyState>;
    }
    if (failed) return <ErrorState message={failed.error} onRetry={failed.reload} />;
    if (!tests || !review.data || !known.current) return <Loading />;
    const props = { assignment, tests, topics: review.data.stats.topics, quota: known.current, onSettled: quota.reload };
    return sessionId ? <SavedSession key={id} sessionId={sessionId} {...props} /> : <Workspace key={id} {...props} />;
  }

  const { limit, remaining } = known.current ?? {};
  return (
    <>
      <PageHeader title="AI soạn đề ôn bù" description={assignment && `${assignment.className}.${limit > 0 ? ` Hôm nay bạn còn ${remaining}/${limit} lượt AI.` : ''}`}>
        {assignment && <Link className="button secondary" to={`/assignments/${id}?tab=ai`}>Về kết quả bài</Link>}
      </PageHeader>
      {content()}
    </>
  );
}

function SavedSession({ sessionId, ...props }) {
  const { data, error, status, reload } = useApi(`/ai/quiz-sessions/${sessionId}`);
  if (error && status !== 404) return <ErrorState message={error} onRetry={reload} />;
  if (!data && !error) return <Loading />;
  const isSame = data?.kind === 'makeup' && data.config.assignmentId === props.assignment.id;
  return <Workspace saved={isSame ? data : null} {...props} />;
}

const weakIds = (topics) => {
  const weak = topics.filter((t) => t.percent < WEAK_PERCENT);
  // Phần nào cũng tốt thì chọn phần thấp nhất
  return (weak.length ? weak : topics.slice(0, 1)).map((t) => t.topicId);
};

function Workspace({ saved, assignment, tests, topics, quota, onSettled }) {
  const navigate = useNavigate();
  const { showToast } = useOutletContext();
  const [, setParams] = useSearchParams();
  const [topicIds, setTopicIds] = useState(() => saved?.config.topicIds ?? weakIds(topics));
  const [count, setCount] = useState(saved?.config.count ?? DEFAULT_COUNT);
  const quiz = useQuizSession(saved ?? null, { onSettled });
  const { session, isRunning } = quiz;

  const { submit, loading, error, fields } = useSubmit(async () => {
    const questionCount = Number(count);
    failFields({
      questionCount: Number.isInteger(questionCount) && questionCount >= MIN_MAKEUP && questionCount <= MAX_MAKEUP ? '' : `Chọn từ ${MIN_MAKEUP} đến ${MAX_MAKEUP} câu.`,
      topicIds: topicIds.length ? '' : 'Chọn ít nhất một phần.',
    });
    const { id } = await quiz.start('/ai/makeup-sessions', { assignmentId: assignment.id, topicIds, questionCount });
    setParams({ session: id }, { replace: true });
  });

  const toggle = (id, isOn) => setTopicIds((old) => (isOn ? [...old, id] : old.filter((x) => x !== id)));

  function openForm({ setId, classId }) {
    showToast('Đã lưu bộ đề. Bạn chọn giờ rồi giao cho lớp.');
    navigate(`/assignments/new?set=${setId}&class=${classId}&kind=practice`);
  }

  return (
    <>
      <AiOut quota={quota} />
      <form className="panel" onSubmit={submit} noValidate>
        <div className="row">
          <SelectField label="Dựa trên bài" value={assignment.id} onChange={(id) => navigate(`/assignments/${id}/make-up`, { replace: true })} options={tests.map((a) => [a.id, `${a.title}, ${a.className}`])} disabled={isRunning} />
          <label>
            Số câu, {MIN_MAKEUP} đến {MAX_MAKEUP}
            <input name="questionCount" type="number" min={MIN_MAKEUP} max={MAX_MAKEUP} value={count} onChange={(e) => setCount(e.target.value)} aria-invalid={Boolean(fields.questionCount)} />
            <FieldError text={fields.questionCount} />
          </label>
        </div>
        <fieldset>
          <legend>Phần cần ôn lại</legend>
          {topics.map((t) => (
            <label key={t.topicId} className="check">
              <input type="checkbox" name="topicIds" checked={topicIds.includes(t.topicId)} onChange={(e) => toggle(t.topicId, e.target.checked)} aria-invalid={Boolean(fields.topicIds)} />
              {t.name}, lớp đúng {t.percent}%
            </label>
          ))}
          <FieldError text={fields.topicIds} />
        </fieldset>
        <FieldError text={error} />
        <button disabled={loading || isRunning || quota.remaining === 0}>{session?.questions?.length ? 'Soạn lại' : 'Soạn đề ôn bù'}</button>
      </form>
      <Result quiz={quiz} topics={topics} onSave={openForm} showToast={showToast} />
    </>
  );
}

function Result({ quiz, topics, onSave, showToast }) {
  const { session, isRunning, pollError } = quiz;
  const [saving, setSaving] = useState(false);
  const headingRef = useRef(null);
  const tell = (err) => showToast(err.message);

  if (pollError) return <ErrorState message={pollError} onRetry={quiz.retryPoll} />;
  if (isRunning) {
    const step = session.step ?? 1;
    return <div className="panel working" role="status"><h2>{STEPS[step - 1]}</h2><i /><p>Bước {step} trên 3</p></div>;
  }
  if (session?.status === 'failed') {
    return <div className="problem" role="alert"><strong>AI chưa soạn được đề.</strong> Các phần bạn chọn vẫn còn, bạn bấm Soạn đề ôn bù để thử lại.</div>;
  }
  if (!session?.questions.length) {
    return (
      <div className="panel">
        <h2>Đề sẽ hiện ở đây</h2>
        <p>AI ưu tiên câu của phần lớp yếu và không dùng lại câu đã kiểm tra. Bạn duyệt từng câu rồi giao cho lớp làm như bài ôn, làm được nhiều lần.</p>
      </div>
    );
  }

  const { questions, missingCount, config, mock } = session;
  const approvedCount = questions.filter((q) => q.isApproved).length;
  const perTopic = config.topicIds.map((id) => `${topics.find((t) => t.topicId === id)?.name ?? 'Phần khác'}: ${questions.filter((q) => q.topicId === id).length} câu`);

  async function save() {
    setSaving(true);
    try {
      onSave(await quiz.save());
    } catch (err) {
      tell(err);
      setSaving(false);
    }
  }

  return (
    <>
      <div className="section-head">
        <div>
          <h2 ref={headingRef} tabIndex={-1}>{questions.length} câu AI đề nghị</h2>
          <p className="muted">{perTopic.join(', ')}</p>
        </div>
        <div className="actions">
          <button type="button" disabled={saving || !approvedCount} onClick={save}>{saving ? 'Đang lưu...' : `Giao ${approvedCount} câu đã duyệt cho lớp`}</button>
          <button type="button" className="secondary" disabled={approvedCount === questions.length} onClick={() => quiz.update({ approveAll: true }).catch(tell)}>Duyệt tất cả</button>
        </div>
      </div>
      {missingCount > 0 && <p className="notice">Còn thiếu {missingCount} câu so với yêu cầu, vì không còn câu mới cho các phần bạn chọn.</p>}
      {mock && questions.some((q) => q.origin === 'ai') && <p className="muted">Câu AI soạn mới là câu mẫu, chưa gọi Gemini.</p>}
      {questions.map((q, i) => (
        <QuizQuestion
          key={q.id}
          number={i + 1}
          question={q}
          onApprove={(isApproved) => quiz.approve(q.id, isApproved).catch(tell)}
          onReplace={() => quiz.replace(q.id).catch(tell)}
          onRemove={() => quiz.remove(q.id).then(() => headingRef.current?.focus({ preventScroll: true }), tell)}
        />
      ))}
    </>
  );
}
