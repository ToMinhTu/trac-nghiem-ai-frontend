import { Link } from 'react-router';
import { SET_SORT, STARS_FILTER } from '../../labels.js';
import { courseText } from '../../lib/courseText.js';
import { useApi } from '../../lib/useApi.js';
import { useFilters } from '../../lib/useFilters.js';
import { usePages } from '../../lib/usePages.jsx';
import { EmptyState, ErrorState, Loading } from '../Feedback.jsx';
import { SelectField } from '../SelectField.jsx';
import { StarRating } from '../StarRating.jsx';

const FILTERS = ['search', 'subjectId', 'stars', 'sort'];
const ALL = ['', 'Tất cả'];

// Danh sách đề ôn công khai với bộ lọc. header là hàm nhận dữ liệu, trả về phần đầu trang.
export function PublicSetList({ isStudent, header, notFound }) {
  const { filters, query, search, filter, clear } = useFilters(FILTERS);
  const { data, error, status, reload } = useApi(`/public-sets?${query}`, { keepData: true });
  const [rows, pages] = usePages(data?.items, 'Các trang đề ôn tập');
  const isFiltered = Boolean(filters.search || filters.subjectId || filters.stars);

  if (status === 404) return <>{header(null)}<EmptyState text={error}>{notFound}</EmptyState></>;
  return (
    <>
      {header(data)}
      <div className="filters filters-sets">
        <label>Tên đề<input value={search} onChange={(e) => filter({ search: e.target.value })} /></label>
        <SelectField label="Môn" value={filters.subjectId} onChange={(subjectId) => filter({ subjectId })} options={[ALL, ...(data?.subjects ?? []).map((s) => [s.id, s.name])]} />
        <SelectField label="Số sao" value={filters.stars} onChange={(stars) => filter({ stars })} options={[ALL, ...STARS_FILTER]} />
        <SelectField label="Sắp xếp" value={filters.sort || 'stars'} onChange={(sort) => filter({ sort: sort === 'stars' ? '' : sort })} options={Object.entries(SET_SORT)} />
      </div>
      {error && <ErrorState message={error} onRetry={reload} />}
      {!data && !error && <Loading />}
      {data && data.items.length === 0 && (
        <EmptyState text={isFiltered ? 'Không có đề nào khớp với bộ lọc.' : 'Chưa có đề ôn tập công khai nào.'}>
          {isFiltered && <button type="button" className="secondary" onClick={clear}>Bỏ lọc</button>}
        </EmptyState>
      )}
      {data && data.items.length > 0 && (
        <>
          <div className="section-head">
            <p role="status">Có {data.items.length} đề</p>
            {isFiltered && <button type="button" className="link" onClick={clear}>Bỏ lọc</button>}
          </div>
          <ul className="list">
            {rows.map(({ id, assignmentId, title, courseTerm, questionCount, ownerName, playCount, rating }) => (
              <li key={id}>
                <div className="grow">
                  <strong>{title}</strong>
                  <small>{courseText(courseTerm)}. {questionCount} câu, của {ownerName}, {playCount} lượt làm</small>
                  <StarRating rating={rating} />
                </div>
                {isStudent && <Link className="button" to={`/tests/${assignmentId}`} aria-label={`Làm bài ${title}`}>Làm bài</Link>}
                <Link className="button secondary" to={`/public-sets/${id}`} aria-label={`Xem chi tiết ${title}`}>Xem chi tiết</Link>
              </li>
            ))}
          </ul>
          {pages}
        </>
      )}
    </>
  );
}
