import { Link } from 'react-router';
import { assignmentText } from '../components/classes/assignmentText.js';
import { EmptyState, ErrorState, Loading } from '../components/Feedback.jsx';
import { NoClassBox } from '../components/home/NoClassBox.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { StatusTag } from '../components/StatusTag.jsx';
import { ASSIGNMENT_STATUS } from '../labels.js';
import { formatNumber } from '../lib/format.js';
import { useApi } from '../lib/useApi.js';

export function TestsPage() {
  const tests = useApi('/me/assignments');
  const classes = useApi('/me/classes');
  const requests = useApi('/me/class-requests');
  const parts = [tests, classes, requests];
  const failed = parts.filter((x) => x.error);
  return (
    <>
      <PageHeader title="Bài kiểm tra" description="Bài giáo viên giao cho các lớp của bạn. Bạn vào thẳng bài, không cần mã." />
      {failed.length > 0 && <ErrorState message={failed[0].error} onRetry={() => failed.forEach((x) => x.reload())} />}
      {!failed.length && parts.some((x) => !x.data) && <Loading />}
      {!failed.length && parts.every((x) => x.data) && (
        <Groups groups={tests.data} hasClass={classes.data.length > 0} hasPendingRequest={requests.data.some((r) => r.status === 'pending')} />
      )}
    </>
  );
}

function Groups({ groups, hasClass, hasPendingRequest }) {
  const shown = ['open', 'upcoming', 'closed'].filter((status) => groups[status].length);
  if (!hasClass) return <NoClassBox data={{ hasClass, hasPendingRequest }} />;
  if (!shown.length) return <EmptyState text="Các lớp của bạn chưa có bài kiểm tra nào." />;
  return shown.map((status) => (
    <section key={status}>
      <h2>{ASSIGNMENT_STATUS[status]}</h2>
      <ul className="list">{groups[status].map((a) => <Test key={a.id} test={a} />)}</ul>
    </section>
  ));
}

function Test({ test }) {
  const { id, title, className, status, bestScore, submittedCount, doingAttemptId } = test;
  const action = doingAttemptId ? 'Làm tiếp' : 'Mở bài';
  return (
    <li>
      <div className="grow"><strong>{title}</strong><small>{className}. {assignmentText(test)}</small></div>
      {bestScore !== null && <span>{formatNumber(bestScore)} điểm</span>}
      {status === 'closed' && !submittedCount && <span className="tag tag-rejected">Vắng</span>}
      <StatusTag status={status} />
      <Link className={doingAttemptId ? 'button' : 'button secondary'} to={`/tests/${id}`} aria-label={`${action} ${title}`}>{action}</Link>
    </li>
  );
}
