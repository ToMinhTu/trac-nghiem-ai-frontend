import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { EmptyState, ErrorState, FieldError, Loading } from '../components/Feedback.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { SelectField } from '../components/SelectField.jsx';
import { PracticeCode } from '../components/sets/PracticeCode.jsx';
import { ShareBox } from '../components/sets/ShareBox.jsx';
import { StarRating } from '../components/StarRating.jsx';
import { Tabs } from '../components/Tabs.jsx';
import { SET_KIND } from '../labels.js';
import { useApi } from '../lib/useApi.js';
import { usePages } from '../lib/usePages.jsx';
import { useCopySet } from '../lib/useCopySet.js';

const TABS = [['mine', 'Của tôi'], ['shared', 'Được chia sẻ']];

function SetRow({ set, isMine, children }) {
  const { id, title, kind, subjectName, questionCount, versionNumber, ownerName, sourceName, rating } = set;
  return (
    <li>
      <div className="grow">
        <strong>{title}</strong> <span className={`tag ${kind === 'practice' ? 'tag-open' : 'tag-closed'}`}>{SET_KIND[kind]}</span>
        <small>
          {subjectName}, {questionCount} câu, phiên bản {versionNumber}{!isMine && `, của ${ownerName}`}{sourceName && `, sao chép từ ${sourceName}`}
        </small>
        {kind === 'practice' && <StarRating rating={rating} />}
      </div>
      <div className="actions">
        {children}
        <Link className="button secondary" to={`/sets/${id}/print`} aria-label={`Xem và in ${title}`}>Xem và in</Link>
      </div>
    </li>
  );
}

export function SetsPage() {
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'shared' ? 'shared' : 'mine';
  const kind = params.get('kind') ?? '';
  const isMine = tab === 'mine';
  const { data, error, reload } = useApi(`/sets?scope=${tab}`);
  const [sharing, setSharing] = useState(null);
  const { copy, copying, copyError } = useCopySet();

  const items = data?.items.filter((set) => !kind || set.kind === kind);
  const [rows, pages] = usePages(items, 'Trang bộ đề');
  return (
    <>
      <PageHeader title="Bộ đề"><Link className="button" to="/sets/new">Tạo bộ đề</Link></PageHeader>
      {isMine && data && <PracticeCode code={data.practiceCode} onChanged={reload} />}
      <Tabs label="Bộ đề" tabs={TABS} value={tab} onChange={(key) => { setSharing(null); setParams(key === 'mine' ? {} : { tab: key }); }} />
      {sharing && <ShareBox key={sharing.id} set={sharing} onClose={() => setSharing(null)} />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {!data && !error && <Loading />}
      <FieldError text={copyError} />
      {data && isMine && (
        <div className="row">
          <SelectField label="Loại đề" value={kind} onChange={(value) => setParams(value ? { kind: value } : {}, { replace: true })} options={[['', 'Tất cả'], ...Object.entries(SET_KIND)]} />
        </div>
      )}
      {items?.length === 0 && <EmptyState text={isMine ? 'Chưa có bộ đề nào.' : 'Chưa có ai chia sẻ bộ đề cho bạn.'} />}
      {items?.length > 0 && (
        <ul className="list">
          {rows.map((set) => (
            <SetRow key={set.id} set={set} isMine={isMine}>
              {isMine ? (
                <>
                  {set.kind === 'test'
                    ? <Link className="button" to={`/assignments/new?set=${set.id}`} aria-label={`Giao bài ${set.title}`}>Giao bài</Link>
                    : <Link className="button" to={`/public-sets/${set.id}?tab=reviews`} aria-label={`Đánh giá và đóng góp của ${set.title}`}>Đánh giá và đóng góp</Link>}
                  <Link className="button secondary" to={`/sets/${set.id}/edit`} aria-label={`Sửa ${set.title}`}>Sửa</Link>
                  {set.kind === 'test' && (
                    <button type="button" className="secondary" onClick={() => { setSharing(set); window.scrollTo(0, 0); }} aria-label={`Chia sẻ ${set.title}`}>Chia sẻ</button>
                  )}
                </>
              ) : (
                <button type="button" disabled={copying} onClick={() => copy(set.id)}>Sao chép về của tôi</button>
              )}
            </SetRow>
          ))}
        </ul>
      )}
      {pages}
    </>
  );
}
