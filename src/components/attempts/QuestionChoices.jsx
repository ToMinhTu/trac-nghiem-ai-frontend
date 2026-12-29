import { LETTERS } from '../../lib/question.js';
import { QuestionImage } from '../questions/QuestionView.jsx';

// Một câu đang làm. selected là danh sách key đã chọn.
export function QuestionChoices({ headingRef, number, question, selected, disabled, onChange }) {
  const { id, type, content, imageUrl, options } = question;
  const isMultiple = type === 'multiple';

  function choose(key, checked) {
    if (!isMultiple) onChange([key]);
    else onChange(checked ? [...selected, key] : selected.filter((k) => k !== key));
  }

  return (
    <fieldset className="choices" disabled={disabled} aria-labelledby={`question-${id}`}>
      <h2 className="question-text" id={`question-${id}`} ref={headingRef} tabIndex={-1}>Câu {number}. {content}</h2>
      <QuestionImage url={imageUrl} />
      {isMultiple && <p className="muted">Chọn mọi đáp án đúng. Thiếu hoặc thừa một đáp án thì câu không có điểm.</p>}
      {options.map(({ key, content: text }, i) => (
        <label className="choice" key={key}>
          <input type={isMultiple ? 'checkbox' : 'radio'} name={`question-${id}`} checked={selected.includes(key)} onChange={(e) => choose(key, e.target.checked)} />
          <b aria-hidden="true">{LETTERS[i]}</b>
          <span>{text}</span>
        </label>
      ))}
    </fieldset>
  );
}
