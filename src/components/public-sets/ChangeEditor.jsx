import { useEffect, useId, useRef, useState } from 'react';
import { checkQuestion } from '../../lib/question.js';
import { QuestionEditor } from '../questions/QuestionEditor.jsx';

// Ô sửa một câu khi đề xuất hoặc khi duyệt đóng góp. Môn học luôn theo bộ đề.
export function ChangeEditor({ question: initial, subject, canUpload, onDone, onCancel }) {
  const name = useId();
  const ref = useRef(null);
  const [question, setQuestion] = useState(initial);
  const [errors, setErrors] = useState({});

  useEffect(() => ref.current.querySelector('textarea').focus(), []);

  function done() {
    const found = checkQuestion(question);
    if (!Object.keys(found).length) return onDone(question);
    setErrors(found);
    setTimeout(() => ref.current?.querySelector('[aria-invalid="true"]')?.focus());
  }

  return (
    <div ref={ref}>
      <QuestionEditor name={name} value={question} onChange={setQuestion} subjects={[subject]} errors={errors} canUpload={canUpload} />
      <div className="actions">
        <button type="button" onClick={done}>Xong</button>
        <button type="button" className="secondary" onClick={onCancel}>Hủy sửa</button>
      </div>
    </div>
  );
}
