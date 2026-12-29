import { Link, useLocation, useParams } from 'react-router';
import { EmptyState, ErrorState, Loading, NoSubjects } from '../components/Feedback.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { SetForm } from '../components/sets/SetForm.jsx';
import { useApi } from '../lib/useApi.js';

export function SetEditPage() {
  const { id } = useParams();
  const { state } = useLocation();
  return id ? <SavedSet key={id} id={id} /> : <><PageHeader title="Tạo bộ đề" /><WithLists draft={state?.draft} /></>;
}

function SavedSet({ id }) {
  const { data, error, status, reload } = useApi(`/sets/${id}`);
  const canEdit = data?.isOwner;
  return (
    <>
      <PageHeader title="Sửa bộ đề" description={canEdit && `Đang sửa từ phiên bản ${data.versionNumber}`} />
      {(status === 404 || (data && !canEdit)) && (
        <EmptyState text="Không tìm thấy bộ đề."><Link className="button" to="/sets">Về danh sách bộ đề</Link></EmptyState>
      )}
      {error && status !== 404 && <ErrorState message={error} onRetry={reload} />}
      {!data && !error && <Loading />}
      {/* Khôi phục xong thì mở lại biểu mẫu với phiên bản mới */}
      {canEdit && <WithLists key={data.versionNumber} saved={data} onRestored={reload} />}
    </>
  );
}

function WithLists({ saved, draft, onRestored }) {
  const subjects = useApi('/subjects');
  const classes = useApi('/classes');
  const failed = [subjects, classes].find((x) => x.error);
  if (failed) return <ErrorState message={failed.error} onRetry={failed.reload} />;
  if (!subjects.data || !classes.data) return <Loading />;
  if (!subjects.data.length && !saved) return <NoSubjects />;
  return <SetForm saved={saved} draft={draft} subjects={subjects.data} classes={classes.data.filter((c) => !c.isArchived)} onRestored={onRestored} />;
}
