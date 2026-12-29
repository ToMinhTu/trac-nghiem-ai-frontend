import { Link, useSearchParams } from 'react-router';
import { EmptyState, ErrorState, Loading } from '../components/Feedback.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { ContributionList } from '../components/public-sets/ContributionList.jsx';
import { Tabs } from '../components/Tabs.jsx';
import { useApi } from '../lib/useApi.js';

const TABS = [['in', 'Gửi đến tôi'], ['out', 'Tôi đã gửi']];

// Giáo viên có hai tab, sinh viên chỉ xem các đề xuất mình đã gửi
export function ContributionsPage({ user }) {
  const [params, setParams] = useSearchParams();
  const isTeacher = user.role === 'teacher';
  const tab = !isTeacher || params.get('tab') === 'out' ? 'out' : 'in';
  const { data, error, reload } = useApi(`/contributions?scope=${tab}`);
  return (
    <>
      {isTeacher ? <PageHeader title="Đóng góp" /> : <PageHeader title="Đóng góp của tôi" description="Các đề xuất bạn đã gửi cho đề ôn tập và kết quả duyệt." />}
      {isTeacher && <Tabs label="Đóng góp" tabs={TABS} value={tab} onChange={(key) => setParams(key === 'in' ? {} : { tab: key }, { replace: true })} />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {!data && !error && <Loading />}
      {data?.length === 0 && (isTeacher ? <EmptyState text="Chưa có đóng góp nào." /> : (
        <EmptyState text="Bạn chưa gửi đề xuất nào. Mở một đề ôn tập đã làm rồi bấm Đề xuất thay đổi."><Link className="button" to="/library">Tất cả tài liệu ôn</Link></EmptyState>
      ))}
      {data?.length > 0 && <ContributionList items={data} showSet showSender={tab === 'in'} />}
    </>
  );
}
