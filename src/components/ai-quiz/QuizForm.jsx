import { QUIZ_DIFFICULTY } from '../../labels.js';
import { failFields, useSubmit } from '../../lib/useSubmit.js';
import { CourseTermPicker } from '../CourseTermPicker.jsx';
import { FieldError } from '../Feedback.jsx';
import { SelectField } from '../SelectField.jsx';

// form: { place, version, courseTermId, count, difficulty }
export function QuizForm({ form, onChange, disabled, onSend }) {
  const { submit, loading, error, fields } = useSubmit(async () => {
    const { courseTermId, difficulty } = form;
    const count = Number(form.count);
    failFields({ count: Number.isInteger(count) && count >= 1 && count <= 20 ? '' : 'Chọn từ 1 đến 20 câu.' });
    await onSend({ courseTermId, count, difficulty });
  });

  return (
    <form className="panel quiz-form" onSubmit={submit} noValidate>
      <CourseTermPicker value={form.courseTermId} onChange={(courseTermId) => onChange({ courseTermId })} place={form.place} version={form.version} error={fields.courseTermId} />
      <div>
        <div className="row">
          <label>
            Số câu, 1 đến 20
            <input name="count" type="number" min={1} max={20} value={form.count} onChange={(e) => onChange({ count: e.target.value })} aria-invalid={Boolean(fields.count)} />
            <FieldError text={fields.count} />
          </label>
          <SelectField label="Độ khó" value={form.difficulty} onChange={(difficulty) => onChange({ difficulty })} options={Object.entries(QUIZ_DIFFICULTY)} />
        </div>
        <FieldError text={error} />
        <button disabled={disabled || loading || !form.courseTermId}>Tạo đề</button>
      </div>
    </form>
  );
}
