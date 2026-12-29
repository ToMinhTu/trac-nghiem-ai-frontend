import { useState } from 'react';
import { useOutletContext } from 'react-router';
import { api } from '../../api.js';
import { DIFFICULTY } from '../../labels.js';
import { newId } from '../../lib/newId.js';
import { useApi } from '../../lib/useApi.js';
import { useConfirm } from '../../lib/useConfirm.jsx';
import { EmptyState, ErrorState, FieldError, Loading } from '../Feedback.jsx';
import { SelectField } from '../SelectField.jsx';

// Lấy câu ngẫu nhiên theo bảng chủ đề, độ khó, số câu
export function AutoPicker({ subject, hasQuestions, onPicked }) {
  const { showToast } = useOutletContext();
  const bank = useApi(`/questions?subjectId=${subject.id}&pageSize=500`);
  const newRow = () => ({ key: newId(), topicId: subject.topics[0]?.id, difficulty: 'easy', count: 2 });
  const [rows, setRows] = useState(() => [newRow()]);
  const [shortages, setShortages] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [dialog, ask] = useConfirm();

  if (bank.error) return <ErrorState message={bank.error} onRetry={bank.reload} />;
  if (!bank.data) return <Loading />;
  if (!subject.topics.length) return <EmptyState text="Môn này chưa có chủ đề." />;

  function update(key, change) {
    setShortages([]);
    setRows(rows.map((row) => (row.key === key ? { ...row, ...change } : row)));
  }
  const available = (row) => bank.data.items.filter((q) => q.topicId === row.topicId && q.difficulty === row.difficulty).length;

  async function pick() {
    setLoading(true);
    setError('');
    setShortages([]);
    try {
      const { questions } = await api('/sets/pick-questions', {
        method: 'POST',
        body: { subjectId: subject.id, rows: rows.map(({ topicId, difficulty, count }) => ({ topicId, difficulty, count: Number(count) })) },
      });
      onPicked(questions.map((q) => ({ ...q, refresh: true })));
      showToast(`Đã lấy ${questions.length} câu`);
    } catch (err) {
      if (err.data?.shortages) setShortages(err.data.shortages);
      else setError(err.message);
    }
    setLoading(false);
  }

  const start = () =>
    hasQuestions
      ? ask({ title: 'Thay các câu đã chọn?', text: 'Các câu đang có trong danh sách sẽ được thay bằng câu lấy tự động.', button: 'Thay câu', onConfirm: pick })
      : pick();

  return (
    <>
      <p className="muted">Chọn số câu theo từng chủ đề và độ khó. Hệ thống lấy ngẫu nhiên, không trùng.</p>
      {rows.map((row, i) => (
        <div key={row.key} className="auto-row">
          <SelectField label="Chủ đề" value={row.topicId} onChange={(id) => update(row.key, { topicId: Number(id) })} options={subject.topics.map((t) => [t.id, t.name])} />
          <SelectField label="Độ khó" value={row.difficulty} onChange={(difficulty) => update(row.key, { difficulty })} options={Object.entries(DIFFICULTY)} />
          <label>
            Số câu, có {available(row)}
            <input type="number" min={1} max={100} value={row.count} onChange={(e) => update(row.key, { count: e.target.value })} aria-invalid={shortages.some((s) => s.index === i)} />
            <FieldError text={shortages.find((s) => s.index === i)?.message} />
          </label>
          {rows.length > 1 && <button type="button" className="link" onClick={() => { setShortages([]); setRows(rows.filter((r) => r !== row)); }} aria-label={`Bỏ dòng ${i + 1}`}>Bỏ</button>}
        </div>
      ))}
      <FieldError text={error} />
      <div className="actions">
        <button type="button" className="secondary" onClick={() => setRows([...rows, newRow()])}>Thêm dòng</button>
        <button type="button" disabled={loading} onClick={start}>{loading ? 'Đang lấy...' : 'Lấy câu tự động'}</button>
      </div>
      {dialog}
    </>
  );
}
