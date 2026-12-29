import { MaterialRow } from '../components/courses/MaterialRow.jsx';
import { PracticeSetRow } from '../components/courses/PracticeSetRow.jsx';
import { EmptyState, ErrorState, Loading } from '../components/Feedback.jsx';
import { LinkTabs } from '../components/LinkTabs.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { SelectField } from '../components/SelectField.jsx';
import { LEVEL, LIBRARY_TYPE, TERM } from '../labels.js';
import { courseText } from '../lib/courseText.js';
import { useApi } from '../lib/useApi.js';
import { useFilters } from '../lib/useFilters.js';
import { usePages } from '../lib/usePages.jsx';
import { LIBRARY_TABS } from '../menu.js';

const FILTERS = ['search', 'level', 'majorId', 'subject', 'term', 'type'];
const ALL = ['', 'Tất cả'];

export function LibraryPage() {
  const { filters, query, search, filter, clear } = useFilters(FILTERS);
  const { data, error, reload } = useApi(`/library?${query}`, { keepData: true });
  const majors = useApi('/catalog/majors');
  // Trải các nhóm thành một danh sách để chia trang, rồi gom lại theo môn
  const all = (data?.groups ?? []).flatMap(({ courseTerm, materials, sets }) => [
    ...materials.map((material) => ({ courseTerm, material })),
    ...sets.map((set) => ({ courseTerm, set })),
  ]);
  const [rows, pages] = usePages(all, 'Các trang tài liệu ôn');
  const terms = [...new Set(rows.map((row) => row.courseTerm))];
  const isFiltered = FILTERS.some((key) => filters[key]);

  // Đổi bậc hoặc ngành thì bỏ môn đang chọn, vì nơi mới có thể không có môn đó
  return (
    <>
      <PageHeader title="Tất cả tài liệu ôn" description="Bạn mở được tài liệu của mọi ngành và học kì." />
      <LinkTabs label="Cách tìm tài liệu" tabs={LIBRARY_TABS} />
      <div className="filters filters-library">
        <label>Tìm theo tên<input value={search} placeholder="Ví dụ: khóa ngoại" onChange={(e) => filter({ search: e.target.value })} /></label>
        <SelectField label="Bậc học" value={filters.level} onChange={(level) => filter({ level, majorId: '', subject: '' })} options={[ALL, ...Object.entries(LEVEL)]} />
        {filters.level && (
          <SelectField
            label="Ngành"
            value={filters.majorId}
            onChange={(majorId) => filter({ majorId, subject: '' })}
            options={[ALL, ...(majors.data ?? []).filter((m) => m.level === filters.level).map((m) => [m.id, m.name])]}
          />
        )}
        <SelectField label="Môn" value={filters.subject} onChange={(subject) => filter({ subject })} options={[ALL, ...(data?.subjectNames ?? [filters.subject].filter(Boolean)).map((name) => [name, name])]} />
        <SelectField label="Học kì" value={filters.term} onChange={(term) => filter({ term })} options={[ALL, ...Object.entries(TERM)]} />
        <SelectField label="Loại" value={filters.type} onChange={(type) => filter({ type })} options={[ALL, ...Object.entries(LIBRARY_TYPE)]} />
      </div>
      {error && <ErrorState message={error} onRetry={reload} />}
      {!data && !error && <Loading />}
      {data && (
        <>
          <div className="section-head">
            <p role="status">Có {data.total} mục</p>
            {isFiltered && <button type="button" className="link" onClick={clear}>Bỏ lọc</button>}
          </div>
          {data.total === 0 && (
            <EmptyState text={data.subjectNames.length ? 'Không có mục nào khớp với bộ lọc.' : 'Ngành này chưa có tài liệu nào.'}>
              <button type="button" className="secondary" onClick={clear}>Bỏ lọc</button>
            </EmptyState>
          )}
          {terms.map((courseTerm) => (
            <section key={courseTerm.id}>
              <h2 className="group-title">{courseText(courseTerm)}</h2>
              <ul className="list">
                {rows.filter((row) => row.courseTerm === courseTerm).map(({ material, set }) => (material
                  ? <MaterialRow key={`m${material.id}`} material={material} showType />
                  : <PracticeSetRow key={`s${set.id}`} set={set} showType />
                ))}
              </ul>
            </section>
          ))}
          {pages}
        </>
      )}
    </>
  );
}
