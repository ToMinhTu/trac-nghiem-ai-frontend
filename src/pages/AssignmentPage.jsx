import { Link, useParams, useSearchParams } from 'react-router';
import { AttemptReview } from '../components/assignments/AttemptReview.jsx';
import { AssignmentEmails } from '../components/assignments/AssignmentEmails.jsx';
import { AssignmentScores } from '../components/assignments/AssignmentScores.jsx';
import { AssignmentStats } from '../components/assignments/AssignmentStats.jsx';
import { ClassReview } from '../components/assignments/ClassReview.jsx';
import { EmptyState, ErrorState, Loading } from '../components/Feedback.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { StatusTag } from '../components/StatusTag.jsx';
import { Tabs } from '../components/Tabs.jsx';
import { KIND } from '../labels.js';
import { formatDateTime, formatNumber } from '../lib/format.js';
import { useApi } from '../lib/useApi.js';

// Email nhắc chỉ có ở bài kiểm tra của lớp
const tabsOf = ({ kind }) => [['scores', 'Bảng điểm'], ['stats', 'Thống kê'], ['ai', 'AI nhận xét'], ...(kind === 'test' ? [['emails', 'Email nhắc']] : [])];

function describe({ kind, className, opensAt, closesAt, status }) {
  const place = className ?? 'công khai';
  const time = closesAt ? status === 'upcoming' ? `mở lúc ${formatDateTime(opensAt)}` : `${status === 'closed' ? 'đã đóng' : 'đóng'} lúc ${formatDateTime(closesAt)}` : 'mở thường xuyên';
  return `${KIND[kind]}, ${place}, ${time}`;
}

export function AssignmentPage() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const { data, error, status, reload } = useApi(`/assignments/${id}`);
  const attemptId = params.get('attempt');

  if (!data) {
    return (
      <>
        <PageHeader title="Kết quả bài giao" />
        {status === 404 && <EmptyState text={error}><Link className="button" to="/assignments">Về bài đã giao</Link></EmptyState>}
        {error && status !== 404 && <ErrorState message={error} onRetry={reload} />}
        {!error && <Loading />}
      </>
    );
  }
  const tabs = tabsOf(data);
  const tab = tabs.some(([key]) => key === params.get('tab')) ? params.get('tab') : 'scores';
  if (attemptId) return <StudentAttempt key={attemptId} assignment={data} attemptId={attemptId} />;
  return (
    <>
      <PageHeader title={data.title} description={describe(data)}><StatusTag status={data.status} /></PageHeader>
      <Tabs label="Kết quả bài giao" tabs={tabs} value={tab} onChange={(key) => setParams(key === 'scores' ? {} : { tab: key }, { replace: true })} />
      {tab === 'scores' && <AssignmentScores assignment={data} />}
      {tab === 'stats' && <AssignmentStats assignmentId={data.id} />}
      {tab === 'ai' && <ClassReview assignment={data} />}
      {tab === 'emails' && <AssignmentEmails assignment={data} />}
    </>
  );
}

function StudentAttempt({ assignment, attemptId }) {
  const { data, error, status, reload } = useApi(`/assignments/${assignment.id}/attempts/${attemptId}`);
  const back = <Link className="button secondary" to={`/assignments/${assignment.id}`}>Về bảng điểm</Link>;
  return (
    <>
      <PageHeader title={data ? `Bài làm của ${data.studentName}` : 'Bài làm'} description={data && `${assignment.title}, ${formatNumber(data.score)} điểm`}>{back}</PageHeader>
      {status === 404 && <EmptyState text={error} />}
      {error && status !== 404 && <ErrorState message={error} onRetry={reload} />}
      {!data && !error && <Loading />}
      {data && data.questions.map((q, i) => <AttemptReview key={q.id} number={i + 1} question={q} chosenText="Đã chọn" />)}
    </>
  );
}
