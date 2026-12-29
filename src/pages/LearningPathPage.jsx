import { useSearchParams } from 'react-router';
import { PageHeader } from '../components/PageHeader.jsx';
import { PathTab } from '../components/learning/PathTab.jsx';
import { ProgressTab } from '../components/learning/ProgressTab.jsx';
import { Tabs } from '../components/Tabs.jsx';

export function LearningPathPage() {
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'chart' ? 'chart' : 'path';
  const Content = { path: PathTab, chart: ProgressTab }[tab];

  // Đổi tab vẫn giữ môn đang chọn. flushSync: vẽ lại ngay, để đổi hai ô liên tiếp không bị mất ô trước
  function change(values) {
    setParams({ ...Object.fromEntries(params), ...values }, { replace: true, flushSync: true });
  }

  return (
    <>
      <PageHeader title="Lộ trình học" description="Tính từ các câu bạn đã làm và đã được xem đáp án." />
      <Tabs label="Lộ trình học" tabs={[['path', 'Việc nên làm'], ['chart', 'Biểu đồ tiến bộ']]} value={tab} onChange={(key) => change({ tab: key })} />
      <Content params={params} onChange={change} />
    </>
  );
}
