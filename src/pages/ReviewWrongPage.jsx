import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { api } from '../api.js';
import { AttemptReview } from '../components/assignments/AttemptReview.jsx';
import { QuestionChoices } from '../components/attempts/QuestionChoices.jsx';
import { EmptyState, ErrorState, FieldError, Loading } from '../components/Feedback.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { SelectField } from '../components/SelectField.jsx';
import { useApi } from '../lib/useApi.js';
import { failFields, useSubmit } from '../lib/useSubmit.js';

export function ReviewWrongPage() {
  // Luyện tiếp thì tải lại danh sách từ đầu
  const [round, setRound] = useState(0);
  return <Review key={round} onAgain={() => setRound(round + 1)} />;
}

function Review({ onAgain }) {
  const { data, error, reload } = useApi('/me/wrong-questions');
  const [params] = useSearchParams();
  const [review, setReview] = useState(null);

  if (review) return <Practice key={review.id} questions={review.questions} attemptId={review.id} onAgain={onAgain} />;
  return (
    <>
      <PageHeader title="Luyện câu sai" description="Gồm các câu bạn trả lời sai ở lần gần nhất và đã được xem đáp án." />
      {error && <ErrorState message={error} onRetry={reload} />}
      {!data && !error && <Loading />}
      {data?.length === 0 && (
        <EmptyState text="Bạn không còn câu sai nào cần luyện."><Link className="button" to="/library">Chọn tài liệu</Link></EmptyState>
      )}
      {data?.length > 0 && <StartForm questions={data} wantedTopic={params.get('topic') ?? ''} wantedSubject={Number(params.get('subjectId'))} onStart={setReview} />}
    </>
  );
}

// Đếm theo một trường, giữ thứ tự gặp trước: [[tên, số câu]]
function countBy(list, key) {
  const counts = new Map();
  list.forEach((q) => counts.set(q[key], (counts.get(q[key]) ?? 0) + 1));
  return [...counts];
}

// wantedTopic, wantedSubject: chọn sẵn khi mở từ lộ trình học
function StartForm({ questions, wantedTopic, wantedSubject, onStart }) {
  const hasWanted = questions.some((q) => q.topicName === wantedTopic && (!wantedSubject || q.subjectId === wantedSubject));
  const [subjectId, setSubjectId] = useState(hasWanted && wantedSubject ? wantedSubject : '');
  const [topicName, setTopicName] = useState(hasWanted ? wantedTopic : '');
  const [count, setCount] = useState('5');
  const inSubject = questions.filter((q) => !subjectId || q.subjectId === Number(subjectId));
  const found = inSubject.filter((q) => !topicName || q.topicName === topicName);
  const subjects = [...new Map(questions.map((q) => [q.subjectId, q.subjectName]))];

  const { submit, loading, error, fields } = useSubmit(async () => {
    const number = Number(count);
    failFields({ count: Number.isInteger(number) && number >= 5 && number <= 30 ? '' : 'Chọn từ 5 đến 30 câu.' });
    onStart(await api('/me/review-attempts', { method: 'POST', body: { subjectId: Number(subjectId) || null, topicName: topicName || null, count: number } }));
  });

  return (
    <>
      {wantedTopic && !hasWanted && <p className="notice">Bạn không còn câu sai ở chủ đề {wantedTopic}. Bạn có thể luyện chủ đề khác.</p>}
      <form className="panel" onSubmit={submit} noValidate>
        <div className="three-columns">
          <SelectField label="Môn học" value={subjectId} onChange={(id) => { setSubjectId(id); setTopicName(''); }} options={[['', 'Tất cả'], ...subjects]} />
          <SelectField
            label="Chủ đề"
            value={topicName}
            onChange={setTopicName}
            options={[['', `Tất cả, ${inSubject.length} câu`], ...countBy(inSubject, 'topicName').map(([name, n]) => [name, `${name}, ${n} câu`])]}
          />
          <label>
            Số câu, 5 đến 30
            <input name="count" type="number" min={5} max={30} value={count} onChange={(e) => setCount(e.target.value)} aria-invalid={Boolean(fields.count)} />
            <FieldError text={fields.count} />
          </label>
        </div>
        {found.length < Number(count) && <p className="muted">Hiện có {found.length} câu, hệ thống sẽ dùng tất cả.</p>}
        <p>Không giới hạn thời gian. Kết quả không tính vào bảng điểm.</p>
        <FieldError text={error} />
        <button disabled={loading}>{loading ? 'Đang chuẩn bị...' : 'Bắt đầu luyện'}</button>
      </form>
    </>
  );
}

function Practice({ attemptId, questions, onAgain }) {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState([]);
  const [result, setResult] = useState(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [error, setError] = useState('');
  const isBusy = useRef(false);
  const headingRef = useRef(null);
  const question = questions[index];

  useEffect(() => {
    window.scrollTo(0, 0);
    (headingRef.current ?? document.querySelector('main h1')).focus({ preventScroll: true });
  }, [index]);

  async function check() {
    if (isBusy.current) return;
    isBusy.current = true;
    setError('');
    try {
      const next = await api(`/attempts/${attemptId}/questions/${question.id}/check`, { method: 'POST', body: { selected } });
      setResult(next);
      if (next.isCorrect) setCorrectCount(correctCount + 1);
    } catch (err) {
      setError(err.message);
    }
    isBusy.current = false;
  }

  function next() {
    setIndex(index + 1);
    setSelected([]);
    setResult(null);
  }

  if (!question) {
    return (
      <>
        <PageHeader title="Luyện xong" />
        <section className="panel">
          <p className="number">{correctCount}/{questions.length} câu đúng</p>
          <p>Câu làm đúng đã được đưa ra khỏi danh sách câu sai.</p>
          <div className="actions">
            <button type="button" onClick={onAgain}>Luyện tiếp</button>
            <Link className="button secondary" to="/learning-path">Xem lộ trình học</Link>
          </div>
        </section>
      </>
    );
  }
  return (
    <>
      <PageHeader title="Luyện câu sai" description={`Câu ${index + 1}/${questions.length}, chủ đề ${question.topicName}`} />
      {result ? (
        <AttemptReview number={index + 1} question={{ ...question, ...result }} chosenText="Bạn chọn">
          <div className={result.isCorrect ? 'success' : 'problem'} role="status">
            <strong>{result.isCorrect ? 'Đúng.' : 'Chưa đúng.'}</strong> {result.explanation || 'Câu này chưa có lời giải.'}
          </div>
        </AttemptReview>
      ) : (
        <QuestionChoices headingRef={headingRef} number={index + 1} question={question} selected={selected} onChange={setSelected} />
      )}
      <FieldError text={error} />
      {result
        ? <button key="next" type="button" autoFocus onClick={next}>{index < questions.length - 1 ? 'Câu tiếp' : 'Xem kết quả'}</button>
        : <button key="check" type="button" disabled={!selected.length} onClick={check}>Kiểm tra</button>}
    </>
  );
}
