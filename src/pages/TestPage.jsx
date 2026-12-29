import { Link, useParams } from 'react-router';
import { EmptyState, ErrorState, FieldError, Loading } from '../components/Feedback.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { StatCards } from '../components/StatCards.jsx';
import { StatusTag } from '../components/StatusTag.jsx';
import { KIND } from '../labels.js';
import { formatDateTime } from '../lib/format.js';
import { useApi } from '../lib/useApi.js';
import { usePlace } from '../lib/usePlace.js';
import { useStartAttempt } from '../lib/useStartAttempt.js';

function describe({ kind, isPersonal, setId, teacherName, className }) {
  if (isPersonal) return 'Đề AI của bạn, chỉ mình bạn thấy';
  return setId ? `Đề ôn tập của ${teacherName}` : `${KIND[kind]}, lớp ${className}`;
}

export function TestPage() {
  const { id } = useParams();
  const { data, error, status, reload } = useApi(`/assignments/${id}`);
  usePlace(data?.kind, data?.isPersonal ? '/ai-quiz' : data?.kind === 'practice' ? '/library' : '/tests');

  if (data) return <Assignment key={data.id} assignment={data} />;
  return (
    <>
      <PageHeader title="Bài kiểm tra" />
      {status === 404 && <EmptyState text={error}><Link className="button" to="/tests">Về bài kiểm tra</Link></EmptyState>}
      {error && status !== 404 && <ErrorState message={error} onRetry={reload} />}
      {!error && <Loading />}
    </>
  );
}

function Assignment({ assignment }) {
  const { title, kind, isPersonal, setId, courseTermId, questionCount, durationMinutes, submittedCount, closesAt, resultRelease, shuffleQuestions, shuffleOptions } = assignment;
  const shuffled = [shuffleQuestions && 'câu hỏi', shuffleOptions && 'lựa chọn'].filter(Boolean).join(' và ');
  const isTest = kind === 'test';
  return (
    <>
      <PageHeader title={title} description={describe(assignment)}>
        {!setId && !isPersonal && <StatusTag status={assignment.status} />}
        {setId && <Link className="button secondary" to={`/public-sets/${setId}`}>Xem câu hỏi và đánh giá</Link>}
      </PageHeader>
      <StatCards
        items={[
          [questionCount, 'câu hỏi'],
          [durationMinutes, 'phút'],
          [isTest ? '1' : 'Nhiều', 'lượt làm'],
          [submittedCount, 'lượt đã nộp'],
        ]}
      />
      <ul>
        <li>{isTest ? 'Đây là bài kiểm tra, bạn chỉ làm được một lần.' : 'Đây là bài ôn tập, bạn làm lại được nhiều lần.'}</li>
        <li>{closesAt ? `Bài đóng lúc ${formatDateTime(closesAt)}.` : 'Đề mở thường xuyên.'} Hết giờ, web tự nộp với đáp án đã lưu.</li>
        <li>Rớt mạng thì bạn cứ làm tiếp. Đáp án được giữ trên máy và gửi lại khi có mạng, đồng hồ vẫn chạy.</li>
        {shuffled && <li>Thứ tự {shuffled} của mỗi bạn khác nhau.</li>}
        <li>Đáp án được xem {resultRelease === 'submit' ? 'ngay khi nộp' : 'sau khi bài đóng'}.</li>
      </ul>
      <NextStep assignment={assignment}>
        {isPersonal && <Link className="button secondary" to="/ai-quiz">Về trang AI tạo đề</Link>}
        {!isPersonal && courseTermId && <Link className="button secondary" to={`/course-terms/${courseTermId}`}>Về môn học</Link>}
        {!courseTermId && <Link className="button secondary" to={isTest ? '/tests' : '/my-classes'}>{isTest ? 'Bài khác' : 'Lớp của tôi'}</Link>}
      </NextStep>
    </>
  );
}

// Việc làm được lúc này: làm tiếp, chờ giờ mở, xem kết quả hoặc bắt đầu
function NextStep({ assignment, children }) {
  const { id, kind, status, opensAt, closesAt, submittedCount, doingAttemptId, bestAttemptId, reminderAt } = assignment;
  const { start, starting, error } = useStartAttempt(id);
  const isDone = kind === 'test' && submittedCount > 0;
  const result = bestAttemptId && <Link className="button" to={`/attempts/${bestAttemptId}`}>Xem kết quả</Link>;

  let text = '';
  let action = null;
  if (doingAttemptId) action = <Link className="button" to={`/attempts/${doingAttemptId}`}>Làm tiếp</Link>;
  else if (status === 'upcoming') text = `Bài mở lúc ${formatDateTime(opensAt)}.${reminderAt ? ` Web gửi email nhắc bạn lúc ${formatDateTime(reminderAt)}.` : ''}`;
  else if (status === 'closed') [text, action] = [`Bài đã đóng lúc ${formatDateTime(closesAt)}.`, result];
  else if (isDone) [text, action] = ['Bạn đã nộp bài kiểm tra này, mỗi người chỉ làm một lần.', result];
  else {
    action = (
      <button type="button" disabled={starting} onClick={start}>
        {starting ? 'Đang vào bài...' : submittedCount ? 'Làm lượt mới' : 'Bắt đầu'}
      </button>
    );
  }
  return (
    <>
      {text && <p><strong>{text}</strong></p>}
      <FieldError text={error} />
      <div className="actions">{action}{children}</div>
    </>
  );
}
