import { Link, useParams } from 'react-router';
import { EmptyState, ErrorState, Loading, NoSubjects } from '../components/Feedback.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { QuestionForm } from '../components/questions/QuestionForm.jsx';
import { useApi } from '../lib/useApi.js';

export function QuestionEditPage() {
  const { id } = useParams();
  return (
    <>
      <PageHeader title={id ? 'Sửa câu hỏi' : 'Thêm câu hỏi'} />
      {id ? <SavedQuestion key={id} id={id} /> : <WithSubjects />}
    </>
  );
}

function SavedQuestion({ id }) {
  const { data, error, status, reload } = useApi(`/questions/${id}`);
  if (status === 404) return <EmptyState text={error}><Link className="button" to="/questions">Về ngân hàng</Link></EmptyState>;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  return data ? <WithSubjects saved={data} /> : <Loading />;
}

function WithSubjects({ saved }) {
  const { data, error, reload } = useApi('/subjects');
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (data?.length === 0) return <NoSubjects />;
  return data ? <QuestionForm saved={saved} subjects={data} /> : <Loading />;
}
