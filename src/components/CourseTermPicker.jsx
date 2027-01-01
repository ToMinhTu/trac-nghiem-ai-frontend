import { useEffect, useState } from 'react';
import { LEVEL, TERM } from '../labels.js';
import { useApi } from '../lib/useApi.js';
import { ErrorState, FieldError, Loading } from './Feedback.jsx';
import { SelectField } from './SelectField.jsx';

// Chọn một môn của một ngành, để đề ôn và tài liệu nằm đúng chỗ.
// value là mã môn trong ngành. place là bậc và ngành ban đầu, subjectName là môn nên chọn sẵn.
// Đổi version khi trang tự đổi value và place, lúc đó bỏ ngành người dùng đã chọn trước.
export function CourseTermPicker({ value, onChange, place, subjectName, error, version = 0 }) {
  const majors = useApi('/catalog/majors');
  const [choice, setChoice] = useState({ version, place });
  const chosen = choice.version === version ? choice.place : place;
  const setChosen = (next) => setChoice({ version, place: next });

  if (majors.error) return <ErrorState message={majors.error} onRetry={majors.reload} />;
  if (!majors.data) return <Loading />;

  const placeOf = (level) => ({ level, majorId: majors.data.find((m) => m.level === level).id });
  // Thiếu ngành thì chọn ngành đầu tiên của bậc, không gửi majorId trống lên máy chủ
  const current = chosen?.majorId ? chosen : placeOf(chosen?.level ?? 'university');
  return (
    <fieldset>
      <legend>Dành cho</legend>
      <div className="row">
        <SelectField label="Bậc học" value={current.level} onChange={(level) => setChosen(placeOf(level))} options={Object.entries(LEVEL)} />
        <SelectField
          label="Ngành"
          value={current.majorId}
          onChange={(id) => setChosen({ ...current, majorId: Number(id) })}
          options={majors.data.filter((m) => m.level === current.level).map((m) => [m.id, m.name])}
        />
        <Subject key={current.majorId} place={current} value={value} onChange={onChange} subjectName={subjectName} />
      </div>
      <FieldError text={error} />
    </fieldset>
  );
}

function Subject({ place, value, onChange, subjectName }) {
  const { data, error, reload } = useApi(`/catalog/course-terms?${new URLSearchParams(place)}`);
  const term = data?.find((t) => t.id === value);

  // Đổi ngành thì chọn sẵn môn trùng tên, không có thì môn đầu tiên
  useEffect(() => {
    if (data && !term) onChange((data.find((t) => t.subjectName === subjectName) ?? data[0]).id);
  }, [data, term]);

  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!term) return <Loading />;
  return (
    <>
      <SelectField label="Môn" value={term.id} onChange={(id) => onChange(Number(id))} options={data.map((t) => [t.id, t.subjectName])} />
      <p className="muted">Môn này học ở năm {term.studyYear}, {TERM[term.term].toLowerCase()} của ngành.</p>
    </>
  );
}
