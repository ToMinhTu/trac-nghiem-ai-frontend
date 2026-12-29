import { Link, useSearchParams } from 'react-router';
import { CodeForm } from '../components/CodeForm.jsx';
import { LinkTabs } from '../components/LinkTabs.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { PublicSetList } from '../components/public-sets/PublicSetList.jsx';
import { useApi } from '../lib/useApi.js';
import { SHARED_TABS } from '../menu.js';

// Giáo viên thấy mọi đề công khai, sinh viên mở bằng mã ôn tập của giáo viên
export function PublicSetsPage({ user }) {
  const [params] = useSearchParams();
  const code = params.get('code');
  if (user.role === 'teacher') return <PublicSetList header={() => <TeacherHeader />} />;
  if (!code) {
    return (
      <>
        <PageHeader title="Đề ôn tập" description="Nhập mã ôn tập để xem mọi đề của giáo viên có mã đó." />
        <section className="panel">
          <h2>Nhập mã ôn tập</h2>
          <CodeForm label="Mã ôn tập" button="Xem đề" />
        </section>
      </>
    );
  }
  return (
    <PublicSetList
      key={code}
      isStudent
      header={(data) => (
        <PageHeader title={data ? `Đề ôn tập của ${data.ownerName}` : 'Đề ôn tập'} description={`Mã ôn tập ${code.toUpperCase()}`}>
          {data && <Link className="button secondary" to="/public-sets">Nhập mã khác</Link>}
        </PageHeader>
      )}
      notFound={<Link className="button" to="/public-sets">Nhập mã khác</Link>}
    />
  );
}

function TeacherHeader() {
  // Chưa đếm được thì vẫn hiện nút, chỉ thiếu con số
  const waiting = useApi('/contributions?scope=in').data?.filter((c) => c.status === 'pending').length;
  return (
    <>
      <PageHeader title="Kho ôn tập" description="Các bộ đề công khai của mọi giáo viên.">
        <Link className="button secondary" to="/contributions">Duyệt đóng góp{waiting > 0 && `, ${waiting} mới`}</Link>
      </PageHeader>
      <LinkTabs label="Kho ôn tập" tabs={SHARED_TABS} />
    </>
  );
}
