import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { LEVEL } from '../labels.js';
import { ErrorState, FieldError, Loading } from './Feedback.jsx';
import { SelectField } from './SelectField.jsx';

export const emptyPlace = { level: 'university', majorId: null, studyYear: 1 };

export const majorError = ({ majorId }) => (majorId ? '' : 'Bạn hãy chọn ngành.');

const range = (n) => Array.from({ length: n }, (_, i) => i + 1);

// Chọn nơi học: bậc cao đẳng hoặc đại học, kèm ngành và năm học.
// value: { level, majorId, studyYear }
export function PlacePicker({ value, onChange, errors = {} }) {
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState('');

  function load() {
    setLoadError('');
    Promise.all([api('/catalog'), api('/catalog/majors')]).then(
      ([catalog, majors]) => setData({ catalog, majors }),
      (err) => setLoadError(err.message)
    );
  }
  useEffect(load, []);

  if (loadError) return <ErrorState message={loadError} onRetry={load} />;
  if (!data) return <Loading text="Đang tải danh sách ngành..." />;

  const { catalog, majors } = data;
  const options = majors.filter((m) => m.level === value.level).map((m) => [m.id, m.name]);
  return (
    <>
      <div className="row">
        <SelectField
          label="Bậc học"
          value={value.level}
          onChange={(level) => onChange({ level, majorId: null, studyYear: 1 })}
          options={Object.entries(LEVEL)}
          error={errors.level}
        />
        <SelectField
          label="Năm học"
          value={value.studyYear}
          onChange={(year) => onChange({ ...value, studyYear: Number(year) })}
          options={range(catalog.years[value.level]).map((year) => [year, `Năm ${year}`])}
          error={errors.studyYear}
        />
      </div>
      <label>
        Ngành
        <select name="majorId" value={value.majorId ?? ''} onChange={(e) => onChange({ ...value, majorId: Number(e.target.value) || null })} aria-invalid={Boolean(errors.majorId)}>
          <option value="">Chọn ngành</option>
          {options.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
        <FieldError text={errors.majorId} />
      </label>
    </>
  );
}
