import { AdminHome } from '../components/home/AdminHome.jsx';
import { PracticeHome } from '../components/home/PracticeHome.jsx';
import { TeacherHome } from '../components/home/TeacherHome.jsx';
import { TestHome } from '../components/home/TestHome.jsx';
import { ErrorState, Loading } from '../components/Feedback.jsx';
import { FunctionGrid } from '../components/FunctionGrid.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { useApi } from '../lib/useApi.js';
import { usePlaceText } from '../lib/usePlaceText.js';

export function HomePage({ user, mode }) {
  const isStudent = user.role === 'student';
  const place = usePlaceText(user);
  const { data, error, reload } = useApi(isStudent ? `/me/dashboard?mode=${mode}` : '/me/dashboard');
  const Content = isStudent ? { practice: PracticeHome, test: TestHome }[mode] : { teacher: TeacherHome, admin: AdminHome }[user.role];
  const isTest = isStudent && mode === 'test';

  return (
    <>
      <PageHeader title={isTest ? 'Kiểm tra' : `Xin chào, ${user.fullName}`} description={isStudent && place} />
      {/* Số liệu lỗi thì chỉ phần đó báo lỗi, các ô chức năng vẫn dùng được */}
      {data ? (
        <Content data={data} user={user} functions={<FunctionGrid user={user} mode={mode} data={data} />} />
      ) : (
        <>
          {error ? <ErrorState message={error} onRetry={reload} /> : <Loading />}
          <FunctionGrid user={user} mode={mode} />
        </>
      )}
    </>
  );
}
