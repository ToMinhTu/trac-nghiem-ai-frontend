import { useState } from 'react';
import { Link, useOutletContext, useSearchParams } from 'react-router';
import { api, download } from '../api.js';
import { EmptyState, ErrorState, FieldError, Loading } from '../components/Feedback.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { Pages } from '../components/Pages.jsx';
import { QuestionFilters } from '../components/questions/QuestionFilters.jsx';
import { Answers, QuestionImage, SourceNote, SourceTag } from '../components/questions/QuestionView.jsx';
import { DIFFICULTY, QUESTION_TYPE } from '../labels.js';
import { useApi } from '../lib/useApi.js';
import { useConfirm } from '../lib/useConfirm.jsx';

const FILTERS = ['search', 'subjectId', 'topicId', 'difficulty', 'type', 'source'];

function QuestionRow({ question, checked, onCheck }) {
  const { id, content, options, imageUrl, subjectName, topicName, type, difficulty, source } = question;
  return (
    <li className="question-row">
      <label className="hit">
        <input type="checkbox" checked={checked} onChange={(e) => onCheck(e.target.checked)} aria-label={`Chọn câu ${content}`} />
      </label>
      <div className="grow">
        <strong>{content}</strong>
        <QuestionImage url={imageUrl} />
        <Answers options={options} />
        <small>{subjectName}, {topicName}. {QUESTION_TYPE[type]}, {DIFFICULTY[difficulty].toLowerCase()}</small>
        <SourceNote question={question} />
      </div>
      <SourceTag source={source} />
      <Link className="button secondary" to={`/questions/${id}/edit`} aria-label={`Sửa câu ${content}`}>Sửa</Link>
    </li>
  );
}

export function QuestionsPage() {
  const { showToast } = useOutletContext();
  const [dialog, ask] = useConfirm();
  // Bộ lọc nằm trên đường dẫn nên tải lại trang vẫn còn
  const [params, setParams] = useSearchParams();
  const [picked, setPicked] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const subjects = useApi('/subjects');
  const bank = useApi(`/questions?${params}`, { keepData: true });
  const filters = Object.fromEntries(FILTERS.map((key) => [key, params.get(key) ?? '']));

  function filter(change) {
    const wanted = { ...filters, ...change };
    setPicked([]);
    setParams(Object.fromEntries(Object.entries(wanted).filter(([, value]) => value)), { replace: true, flushSync: true });
  }

  function openPage(page) {
    params.set('page', page);
    setParams(params);
    window.scrollTo(0, 0);
  }

  // Chạy một việc của nút, báo lỗi trên danh sách
  async function run(action) {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  }

  const askDelete = () =>
    run(async () => {
      const { setTitles } = await api('/questions/usage', { method: 'POST', body: { ids: picked } });
      ask({
        title: `Xóa ${picked.length} câu hỏi?`,
        text: setTitles.length
          ? `Đang dùng trong bộ đề: ${setTitles.join(', ')}. Các bộ đề này vẫn giữ đủ câu.`
          : 'Các câu này chưa nằm trong bộ đề nào.',
        button: 'Xóa',
        onConfirm: async () => {
          const { deletedCount } = await api('/questions/delete', { method: 'POST', body: { ids: picked } });
          setPicked([]);
          bank.reload();
          showToast(`Đã xóa ${deletedCount} câu`);
        },
      });
    });

  const { data } = bank;
  return (
    <>
      <PageHeader title="Ngân hàng câu hỏi">
        <Link className="button" to="/questions/new">Thêm câu hỏi</Link>
        <Link className="button secondary" to="/questions/import">Nhập Excel</Link>
        <button type="button" className="secondary" disabled={busy || !data?.total} onClick={() => run(() => download(`/questions/export?${params}`))}>Xuất Excel</button>
      </PageHeader>
      <QuestionFilters filters={filters} onChange={filter} subjects={subjects.data ?? []} />
      {bank.error && <ErrorState message={bank.error} onRetry={bank.reload} />}
      {!data && !bank.error && <Loading />}
      {data && (
        <>
          <div className="section-head">
            <strong role="status">{data.total} câu hỏi</strong>
            <div className="actions">
              {picked.length > 0 && <button type="button" className="danger" disabled={busy} onClick={askDelete}>Xóa {picked.length} câu đã chọn</button>}
              <small>Xuất Excel không kèm ảnh</small>
            </div>
          </div>
          <FieldError text={error} />
          {data.total === 0 && (
            <EmptyState text={FILTERS.some((key) => filters[key]) ? 'Không có câu hỏi nào khớp với bộ lọc.' : 'Ngân hàng chưa có câu hỏi nào.'}>
              {FILTERS.some((key) => filters[key])
                ? <button type="button" className="secondary" onClick={() => setParams({}, { replace: true, flushSync: true })}>Bỏ lọc</button>
                : <Link className="button" to="/questions/new">Thêm câu hỏi</Link>}
            </EmptyState>
          )}
          {data.total > 0 && (
            <ul className="list">
              {data.items.map((q) => (
                <QuestionRow
                  key={q.id}
                  question={q}
                  checked={picked.includes(q.id)}
                  onCheck={(checked) => setPicked((ids) => (checked ? [...ids, q.id] : ids.filter((id) => id !== q.id)))}
                />
              ))}
            </ul>
          )}
          <Pages label="Trang câu hỏi" page={data.page} pageCount={data.pageCount} onChange={openPage} />
        </>
      )}
      {dialog}
    </>
  );
}
