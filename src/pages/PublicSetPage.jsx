import { Link, useParams, useSearchParams } from 'react-router';
import { EmptyState, ErrorState, FieldError, Loading } from '../components/Feedback.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { ContributionList } from '../components/public-sets/ContributionList.jsx';
import { SetQuestions } from '../components/public-sets/SetQuestions.jsx';
import { SetReviews } from '../components/public-sets/SetReviews.jsx';
import { StarRating } from '../components/StarRating.jsx';
import { Tabs } from '../components/Tabs.jsx';
import { courseText } from '../lib/courseText.js';
import { useApi } from '../lib/useApi.js';
import { useCopySet } from '../lib/useCopySet.js';

export function PublicSetPage({ user }) {
  const { id } = useParams();
  const { data, error, status, reload } = useApi(`/public-sets/${id}`);
  const isTeacher = user.role === 'teacher';
  if (data) return <PublicSet key={id} set={data} isTeacher={isTeacher} onChanged={reload} />;
  return (
    <>
      <PageHeader title="Đề ôn tập" />
      {status === 404 && (
        <EmptyState text={error}><Link className="button" to={isTeacher ? '/public-sets' : '/library'}>{isTeacher ? 'Về kho đề' : 'Về tài liệu ôn'}</Link></EmptyState>
      )}
      {error && status !== 404 && <ErrorState message={error} onRetry={reload} />}
      {!error && <Loading />}
    </>
  );
}

function PublicSet({ set, isTeacher, onChanged }) {
  const [params, setParams] = useSearchParams();
  const { copy, copying, copyError } = useCopySet();
  const tabs = [
    ['questions', 'Câu hỏi'],
    ['reviews', `Đánh giá, ${set.commentCount} nhận xét`],
    ['contributions', isTeacher
      ? `Đóng góp${set.pendingCount ? `, ${set.pendingCount} chờ duyệt` : ''}`
      : `Đóng góp của tôi${set.myContributionCount ? ` (${set.myContributionCount})` : ''}`],
  ];
  const tab = tabs.some(([key]) => key === params.get('tab')) ? params.get('tab') : 'questions';

  return (
    <>
      <PageHeader title={set.title} description={`${courseText(set.courseTerm)}. ${set.questionCount} câu, của ${set.ownerName}, phiên bản ${set.versionNumber}`}>
        {!isTeacher && (
          <>
            <Link className="button" to={`/tests/${set.assignmentId}`}>Làm bài</Link>
            {set.canReview && <Link className="button secondary" to={`/public-sets/${set.id}/suggest`}>Đề xuất thay đổi</Link>}
          </>
        )}
        {isTeacher && set.isOwner && (
          <>
            <Link className="button" to={`/sets/${set.id}/edit`}>Sửa bộ đề</Link>
            <Link className="button secondary" to={`/assignments/${set.assignmentId}`}>Kết quả</Link>
          </>
        )}
        {isTeacher && !set.isOwner && (
          <>
            <Link className="button" to={`/public-sets/${set.id}/suggest`}>Đề xuất thay đổi</Link>
            <button type="button" className="secondary" disabled={copying} onClick={() => copy(set.id)}>Sao chép về của tôi</button>
          </>
        )}
      </PageHeader>
      <FieldError text={copyError} />
      <p><StarRating rating={set.rating} /></p>
      {set.description && <p>{set.description}</p>}
      <Tabs label="Chi tiết đề ôn tập" tabs={tabs} value={tab} onChange={(key) => setParams(key === 'questions' ? {} : { tab: key }, { replace: true })} />
      {tab === 'questions' && <SetQuestions set={set} />}
      {tab === 'reviews' && <SetReviews set={set} onChanged={onChanged} />}
      {tab === 'contributions' && <SetContributions set={set} isTeacher={isTeacher} />}
    </>
  );
}

function SetContributions({ set, isTeacher }) {
  const { data, error, reload } = useApi(`/contributions?setId=${set.id}`);
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return <Loading />;
  if (data.length) return <ContributionList items={data} showSender={isTeacher} />;
  if (isTeacher) return <EmptyState text="Chưa có đóng góp nào." />;
  if (!set.canReview) return <EmptyState text="Nộp ít nhất một lượt của đề này rồi bạn đề xuất sửa được." />;
  return (
    <EmptyState text="Bạn chưa gửi đề xuất nào cho đề này. Thấy câu sai hoặc khó hiểu thì bạn đề xuất sửa nhé.">
      <Link className="button" to={`/public-sets/${set.id}/suggest`}>Đề xuất thay đổi</Link>
    </EmptyState>
  );
}
