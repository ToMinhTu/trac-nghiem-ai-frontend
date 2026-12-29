import { Link, useSearchParams } from 'react-router';
import { Chips } from '../components/Chips.jsx';
import { ErrorState, Loading } from '../components/Feedback.jsx';
import { LinkTabs } from '../components/LinkTabs.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { SubjectCards } from '../components/SubjectCards.jsx';
import { LEVEL } from '../labels.js';
import { useApi } from '../lib/useApi.js';
import { LIBRARY_TABS } from '../menu.js';

// Bậc và ngành đang xem nằm trên đường dẫn, chưa chọn thì là ngành của sinh viên
function readPlace(params, user) {
  const level = params.get('level');
  if (LEVEL[level]) return { level, majorId: Number(params.get('majorId')) || null };
  return { level: user.level, majorId: user.majorId };
}

export function SubjectsPage({ user }) {
  const [params, setParams] = useSearchParams();
  const place = readPlace(params, user);

  return (
    <>
      <PageHeader title="Tất cả tài liệu ôn" description="Bạn mở được tài liệu của mọi ngành và học kì." />
      <LinkTabs label="Cách tìm tài liệu" tabs={LIBRARY_TABS} />
      <Chips label="Bậc học" options={Object.entries(LEVEL)} value={place.level} onChange={(level) => setParams({ level })} />
      <Majors user={user} place={place} />
    </>
  );
}

function Majors({ user, place }) {
  const { data, error, reload } = useApi('/catalog/majors');
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return <Loading />;
  const majors = data.filter((m) => m.level === place.level);
  const major = majors.find((m) => m.id === place.majorId);
  if (major) {
    return (
      <>
        <div className="section-head">
          <h2>Ngành {major.name}</h2>
          <Link to={`/subjects?level=${place.level}`}>Chọn ngành khác</Link>
        </div>
        <Subjects place={place} />
      </>
    );
  }
  return (
    <>
      <h2>Chọn ngành</h2>
      <div className="subjects majors">
        {majors.map(({ id, name, baseSubjects, majorSubjects }) => (
          <Link key={id} to={`/subjects?level=${place.level}&majorId=${id}`}>
            <strong>{name}</strong>
            {user.majorId === id && <span className="tag tag-open">Ngành của bạn</span>}
            <small>{baseSubjects.length} môn cơ sở, {majorSubjects.length} môn chuyên ngành</small>
            <small>{majorSubjects.slice(0, 3).join(', ')}...</small>
          </Link>
        ))}
      </div>
    </>
  );
}

function Subjects({ place }) {
  const { data, error, reload } = useApi(`/course-terms?${new URLSearchParams(place)}`);
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return <Loading />;
  const years = [...new Set(data.map((s) => s.studyYear))];
  return years.map((year) => <SubjectCards key={year} studyYear={year} subjects={data.filter((s) => s.studyYear === year)} />);
}
