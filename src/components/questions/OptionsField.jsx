import { LETTERS, MAX_OPTIONS } from '../../lib/question.js';
import { FieldError } from '../Feedback.jsx';

export function OptionsField({ name, type, options, onChange, error }) {
  const isMultiple = type === 'multiple';
  const isFixed = type === 'true_false';

  const setContent = (index, content) => onChange(options.map((o, i) => (i === index ? { ...o, content } : o)));
  const setCorrect = (index, checked) =>
    onChange(options.map((o, i) => (isMultiple ? (i === index ? { ...o, isCorrect: checked } : o) : { ...o, isCorrect: i === index })));

  return (
    <fieldset>
      <legend>Lựa chọn, đánh dấu {isMultiple ? 'mọi đáp án đúng' : 'một đáp án đúng'}</legend>
      {options.map((option, i) => (
        <div className="option" key={i}>
          <label className="hit">
            <input
              type={isMultiple ? 'checkbox' : 'radio'}
              name={`${name}-correct`}
              checked={option.isCorrect}
              onChange={(e) => setCorrect(i, e.target.checked)}
              aria-label={`Đáp án đúng ${LETTERS[i]}`}
            />
            <span aria-hidden="true">{LETTERS[i]}</span>
          </label>
          <input
            type="text"
            value={option.content}
            onChange={(e) => setContent(i, e.target.value)}
            maxLength={500}
            readOnly={isFixed}
            aria-label={`Nội dung lựa chọn ${LETTERS[i]}`}
            aria-invalid={Boolean(error)}
          />
          {!isFixed && options.length > 2 && (
            <button type="button" className="link" onClick={() => onChange(options.filter((_, k) => k !== i))} aria-label={`Bỏ lựa chọn ${LETTERS[i]}`}>Bỏ</button>
          )}
        </div>
      ))}
      <FieldError text={error} />
      {!isFixed && options.length < MAX_OPTIONS && (
        <div className="option">
          <button type="button" className="secondary" onClick={() => onChange([...options, { content: '', isCorrect: false }])}>Thêm lựa chọn</button>
        </div>
      )}
    </fieldset>
  );
}
