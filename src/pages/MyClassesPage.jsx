import { Link, useSearchParams } from 'react-router';
import { JoinClassForm } from '../components/classes/JoinClassForm.jsx';
import { assignmentText } from '../components/classes/assignmentText.js';
import { MyRequest } from '../components/classes/MyRequest.jsx';
import { EmptyState, ErrorState, Loading } from '../components/Feedback.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { StatusTag } from '../components/StatusTag.jsx';
import { useApi } from '../lib/useApi.js';

export function MyClassesPage() {
  // ?join=1 mở sẵn biểu mẫu, ?code= điền sẵn mã khi gửi lại
  const [params, setParams] = useSearchParams();
  const parts = { classes: useApi('/me/classes'), requests: useApi('/me/class-requests'), tests: useApi('/me/assignments'), profile: useApi('/me') };
  const list = Object.values(parts);
  const failed = list.filter((x) => x.error);
  const isReady = list.every((x) => x.data);
  const isJoining = params.get('join') === '1';

  const close = () => setParams({}, { replace: true });
  function sent() {
    close();
    parts.requests.reload();
  }

  return (
    <>
      <PageHeader title="Lớp của tôi">
        {!isJoining && <button type="button" onClick={() => setParams({ join: 1 }, { replace: true })}>Xin vào lớp bằng mã</button>}
      </PageHeader>
      {failed.length > 0 && <ErrorState message={failed[0].error} onRetry={() => failed.forEach((x) => x.reload())} />}
      {!failed.length && !isReady && <Loading />}
      {!failed.length && isReady && (
        <>
          {isJoining && <JoinClassForm key={params.get('code')} profile={parts.profile.data} code={params.get('code') ?? ''} onCancel={close} onSent={sent} />}
          {parts.requests.data.map((r) => (
            <MyRequest key={r.id} request={r} onResend={(code) => setParams({ join: 1, code }, { replace: true })} onRemoved={parts.requests.reload} />
          ))}
          <Classes classes={parts.classes.data} tests={parts.tests.data} isEmptyShown={!isJoining && !parts.requests.data.length} />
        </>
      )}
    </>
  );
}

function Classes({ classes, tests, isEmptyShown }) {
  if (!classes.length) return isEmptyShown && <EmptyState text="Bạn chưa vào lớp nào. Hỏi giáo viên mã lớp rồi bấm Xin vào lớp bằng mã." />;
  const coming = [...tests.open, ...tests.upcoming];
  return (
    <>
      <div className="subjects majors">
        {classes.map((c) => (
          <Link key={c.id} to={`/my-classes/${c.id}`}>
            <strong>{c.name}</strong>
            {c.waitingTestCount > 0 && <span className="tag tag-open">{c.waitingTestCount} bài kiểm tra đang chờ</span>}
            <small>{c.subjectName}, giáo viên {c.teacherName}</small>
            <small>{c.materialCount} tài liệu, {c.postCount} thông báo</small>
          </Link>
        ))}
      </div>
      <h2>Lịch kiểm tra sắp tới</h2>
      <ul className="list">
        {coming.map((a) => (
          <li key={a.id}>
            <div className="grow"><strong>{a.title}</strong><small>{a.className}. {assignmentText(a)}</small></div>
            <StatusTag status={a.status} />
            <Link className="button secondary" to={`/tests/${a.id}`} aria-label={`Mở bài ${a.title}`}>Mở bài</Link>
          </li>
        ))}
        {coming.length === 0 && <li>Chưa có bài kiểm tra nào sắp tới.</li>}
      </ul>
    </>
  );
}
