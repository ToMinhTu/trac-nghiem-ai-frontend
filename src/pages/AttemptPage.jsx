import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { AttemptForm } from '../components/attempts/AttemptForm.jsx';
import { AttemptResult } from '../components/attempts/AttemptResult.jsx';
import { EmptyState, ErrorState, Loading } from '../components/Feedback.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { getPending, openAttempt } from '../lib/pendingAnswers.js';
import { usePlace } from '../lib/usePlace.js';

export function AttemptPage() {
  const { id } = useParams();
  // key tạo lại trang khi chuyển sang lượt khác, không giữ dữ liệu của lượt cũ
  return <Attempt key={id} id={id} />;
}

function Attempt({ id }) {
  // { attempt, refused } hoặc { error, status }. refused: đáp án gửi bù mà máy chủ không nhận.
  const [state, setState] = useState({});
  const [round, setRound] = useState(0);
  const { attempt, refused, error, status } = state;
  const reload = () => setRound((n) => n + 1);

  useEffect(() => {
    let isCurrent = true;
    setState({});
    openAttempt(id).then(
      (result) => isCurrent && setState(result),
      (err) => isCurrent && setState({ error: err.message, status: err.status })
    );
    return () => { isCurrent = false; };
  }, [id, round]);

  // Mở trang lúc mất mạng thì tự tải lại khi có mạng
  useEffect(() => {
    if (!error) return undefined;
    window.addEventListener('online', reload);
    return () => window.removeEventListener('online', reload);
  }, [error]);

  const kind = attempt?.assignment.kind;
  const doingPath = attempt?.assignment.isPersonal ? '/ai-quiz' : kind === 'practice' ? '/library' : '/tests';
  usePlace(kind, attempt?.submittedAt ? '/history' : doingPath);

  if (!attempt) {
    const waiting = error ? getPending(id).length : 0;
    return (
      <>
        <PageHeader title="Bài làm" />
        {status === 404 && <EmptyState text={error}><Link className="button" to="/history">Về lịch sử làm bài</Link></EmptyState>}
        {error && status !== 404 && <ErrorState message={error} onRetry={reload} />}
        {status !== 404 && waiting > 0 && <p className="notice">Còn {waiting} câu chưa gửi, đang được giữ trên máy này. Có mạng lại thì web tự gửi.</p>}
        {!error && <Loading />}
      </>
    );
  }
  if (attempt.submittedAt) return <AttemptResult attempt={attempt} refused={refused} />;
  return <AttemptForm attempt={attempt} onFinished={(result) => { setState(result); window.scrollTo(0, 0); }} />;
}
