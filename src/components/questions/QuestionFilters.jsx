import { useEffect, useRef, useState } from 'react';
import { DIFFICULTY, QUESTION_TYPE, SOURCE } from '../../labels.js';
import { SelectField } from '../SelectField.jsx';

const ALL = ['', 'Tất cả'];

// filters: { search, subjectId, topicId, difficulty, type, source }, giá trị đều là chữ
export function QuestionFilters({ filters, onChange, subjects }) {
  const [search, setSearch] = useState(filters.search);
  const timer = useRef();
  const topics = subjects.filter((s) => !filters.subjectId || String(s.id) === filters.subjectId).flatMap((s) => s.topics);

  // Bấm Bỏ lọc hoặc nút lùi của trình duyệt thì ô từ khóa đổi theo
  useEffect(() => setSearch(filters.search), [filters.search]);
  useEffect(() => () => clearTimeout(timer.current), []);

  // Gõ xong mới tìm, không gọi máy chủ sau mỗi phím
  function type(text) {
    setSearch(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => onChange({ search: text }), 300);
  }

  return (
    <div className="filters">
      <label>
        Từ khóa
        <input type="search" value={search} onChange={(e) => type(e.target.value)} />
      </label>
      <SelectField label="Môn" value={filters.subjectId} onChange={(subjectId) => onChange({ subjectId, topicId: '' })} options={[ALL, ...subjects.map((s) => [s.id, s.name])]} />
      <SelectField label="Chủ đề" value={filters.topicId} onChange={(topicId) => onChange({ topicId })} options={[ALL, ...topics.map((t) => [t.id, t.name])]} />
      <SelectField label="Độ khó" value={filters.difficulty} onChange={(difficulty) => onChange({ difficulty })} options={[ALL, ...Object.entries(DIFFICULTY)]} />
      <SelectField label="Loại" value={filters.type} onChange={(kind) => onChange({ type: kind })} options={[ALL, ...Object.entries(QUESTION_TYPE)]} />
      <SelectField label="Nguồn" value={filters.source} onChange={(source) => onChange({ source })} options={[ALL, ...Object.entries(SOURCE)]} />
    </div>
  );
}
