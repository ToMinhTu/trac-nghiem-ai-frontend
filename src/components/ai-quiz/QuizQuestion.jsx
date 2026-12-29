import { useState } from 'react';
import { DIFFICULTY, MAKEUP_ORIGIN } from '../../labels.js';
import { Answers, QuestionImage, SourceNote, SourceTag } from '../questions/QuestionView.jsx';

// Câu của đề ôn bù có origin (bank hoặc ai), câu tìm trên mạng thì có trang nguồn.
// onApprove chỉ có với giáo viên. onReplace và onRemove trả về Promise.
export function QuizQuestion({ number, question, onApprove, onReplace, onRemove }) {
  const [busy, setBusy] = useState('');
  async function run(name, action) {
    setBusy(name);
    await action();
    setBusy('');
  }
  return (
    <article className="panel" aria-label={`Câu ${number}`}>
      <div className="section-head">
        <h3>Câu {number} {question.origin ? <span className="tag">{question.topicName}</span> : <SourceTag source="ai" />} <span className="tag">{DIFFICULTY[question.difficulty]}</span></h3>
        {onApprove && (
          <label className="check">
            <input type="checkbox" checked={question.isApproved} disabled={Boolean(busy)} onChange={(e) => onApprove(e.target.checked)} />
            Duyệt câu này
          </label>
        )}
      </div>
      <p className="question-text">{question.content}</p>
      <QuestionImage url={question.imageUrl} />
      <Answers options={question.options} />
      {question.explanation && <p className="muted explanation">Lời giải: {question.explanation}</p>}
      {question.origin && <p className="muted">{MAKEUP_ORIGIN[question.origin]}</p>}
      <SourceNote question={question} isWeb={!question.origin} />
      <div className="actions">
        <button type="button" className="link" disabled={Boolean(busy)} onClick={() => run('replace', onReplace)}>{busy === 'replace' ? 'Đang đổi...' : 'Đổi câu khác'}</button>
        <button type="button" className="link" disabled={Boolean(busy)} onClick={() => run('remove', onRemove)}>Bỏ câu này</button>
      </div>
    </article>
  );
}
