import { Link, useParams } from 'react-router';
import { StudentClass } from '../components/classes/StudentClass.jsx';
import { TeacherClass } from '../components/classes/TeacherClass.jsx';
import { EmptyState, ErrorState, Loading } from '../components/Feedback.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { useApi } from '../lib/useApi.js';

// Trang một lớp: giáo viên mở ở /classes/:id, sinh viên mở ở /my-classes/:id
export function ClassPage({ user }) {
  const { id } = useParams();
  const isTeacher = user.role === 'teacher';
  const [apiPath, listPath] = isTeacher ? ['/classes', '/classes'] : ['/me/classes', '/my-classes'];
  const { data, error, status, reload } = useApi(`${apiPath}/${encodeURIComponent(id)}`);

  if (status === 404) {
    return (
      <>
        <PageHeader title="Không tìm thấy lớp" />
        <EmptyState text="Lớp không còn, hoặc bạn không ở trong lớp này."><Link className="button" to={listPath}>Về danh sách lớp</Link></EmptyState>
      </>
    );
  }
  if (!data) {
    return <><PageHeader title={isTeacher ? 'Lớp học' : 'Lớp của tôi'} />{error ? <ErrorState message={error} onRetry={reload} /> : <Loading />}</>;
  }
  const View = isTeacher ? TeacherClass : StudentClass;
  return <View key={data.id} group={data} onChanged={reload} />;
}
