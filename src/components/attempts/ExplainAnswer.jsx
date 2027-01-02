import { useState } from 'react';
import { api } from '../../api.js';
import { FieldError } from '../Feedback.jsx';
import { SourceTag } from '../questions/QuestionView.jsx';

// Nhờ AI giải thích một câu sai hoặc bỏ trống. disabled: AI đang tạm khóa
export function ExplainAnswer({ attemptId, question, disabled }) {
  const [explanation, setExplanation] = useState(question.aiExplanation);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function explain() {
    setError('');
    setLoading(true);
    try {
      setExplanation(await api(`/attempts/${attemptId}/questions/${question.versionQuestionId}/explain`, { method: 'POST' }));
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  }

  if (explanation) {
    return (
      <div className="success" role="status">
        <p><strong>Giải thích</strong> <SourceTag source="ai" /></p>
        <p className="explanation">{explanation.content}</p>
        <small>{explanation.mock && 'Đây là dữ liệu mẫu, chưa gọi AI thật. '}AI có thể chưa chính xác.</small>
      </div>
    );
  }
  return (
    <>
      <FieldError text={error} />
      <button type="button" className="secondary" disabled={loading || disabled} onClick={explain}>{loading ? 'Đang giải thích...' : 'Giải thích'}</button>
    </>
  );
}
