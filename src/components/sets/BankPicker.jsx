import { useState } from 'react';
import { Link } from 'react-router';
import { DIFFICULTY, QUESTION_TYPE } from '../../labels.js';
import { normalizeText } from '../../lib/question.js';
import { useApi } from '../../lib/useApi.js';
import { EmptyState, ErrorState, Loading } from '../Feedback.jsx';
import { SelectField } from '../SelectField.jsx';

const ALL = ['', 'Tất cả'];

// Đánh dấu câu trong ngân hàng của một môn
export function BankPicker({ subject, selected, onChange }) {
  const { data, error, reload } = useApi(`/questions?subjectId=${subject.id}&pageSize=500`);
  const [filter, setFilter] = useState({ search: '', topicId: '', difficulty: '' });

  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return <Loading />;
  if (!data.total) return <EmptyState text="Môn này chưa có câu hỏi."><Link className="button secondary" to="/questions/new">Thêm câu hỏi</Link></EmptyState>;

  const visible = data.items.filter(
    (q) =>
      normalizeText(q.content).includes(normalizeText(filter.search)) &&
      (!filter.topicId || String(q.topicId) === filter.topicId) &&
      (!filter.difficulty || q.difficulty === filter.difficulty)
  );
  const toggle = (question, checked) =>
    onChange(checked ? [...selected, { ...question, refresh: true }] : selected.filter((q) => q.id !== question.id));

  return (
    <>
      <div className="filters filters-short">
        <label>
          Từ khóa
          <input
            type="search"
            value={filter.search}
            onChange={(e) => setFilter({ ...filter, search: e.target.value })}
            onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
          />
        </label>
        <SelectField label="Chủ đề" value={filter.topicId} onChange={(topicId) => setFilter({ ...filter, topicId })} options={[ALL, ...subject.topics.map((t) => [t.id, t.name])]} />
        <SelectField label="Độ khó" value={filter.difficulty} onChange={(difficulty) => setFilter({ ...filter, difficulty })} options={[ALL, ...Object.entries(DIFFICULTY)]} />
      </div>
      {visible.length === 0 && <p>Không có câu nào khớp với bộ lọc.</p>}
      {visible.length > 0 && (
        <ul className="list">
          {visible.map((q) => (
            <li key={q.id}>
              <label className="pick">
                <input type="checkbox" checked={selected.some((x) => x.id === q.id)} onChange={(e) => toggle(q, e.target.checked)} />
                <span>{q.content}<small>{q.topicName}, {DIFFICULTY[q.difficulty].toLowerCase()}, {QUESTION_TYPE[q.type].toLowerCase()}</small></span>
              </label>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
