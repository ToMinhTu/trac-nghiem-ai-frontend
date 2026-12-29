import { useSearchParams } from 'react-router';
import { AiUsageTab } from '../components/admin/AiUsageTab.jsx';
import { SubjectsTab } from '../components/admin/SubjectsTab.jsx';
import { UsersTab } from '../components/admin/UsersTab.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { Tabs } from '../components/Tabs.jsx';

const TABS = [['users', 'Tài khoản'], ['subjects', 'Môn học'], ['ai', 'Sử dụng AI']];

export function AdminPage({ user }) {
  const [params, setParams] = useSearchParams();
  const wanted = params.get('tab');
  const tab = TABS.some(([key]) => key === wanted) ? wanted : 'users';
  return (
    <>
      <PageHeader title="Quản trị" />
      <Tabs label="Quản trị" tabs={TABS} value={tab} onChange={(key) => setParams(key === 'users' ? {} : { tab: key }, { replace: true })} />
      {tab === 'users' && <UsersTab user={user} />}
      {tab === 'subjects' && <SubjectsTab />}
      {tab === 'ai' && <AiUsageTab />}
    </>
  );
}
