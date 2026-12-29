import { FieldError } from '../Feedback.jsx';
import { QuestionEditor } from './QuestionEditor.jsx';
import { Answers, QuestionImage, SourceTag } from './QuestionView.jsx';

// draft: { key, question, sourceQuote, quoteFound, isApproved, isEditing, isBusy, error, fields }
export function DraftCard({ number, draft, subjects, onChange, onRedo, onRemove }) {
  const { question, isApproved, isEditing, isBusy } = draft;
  return (
    <article className="panel" aria-label={`Câu ${number}`} id={`draft-${draft.key}`} tabIndex={-1}>
      <div className="section-head">
        <h2>Câu {number} <SourceTag source="ai" /></h2>
        <label className="check">
          <input type="checkbox" checked={isApproved} disabled={isBusy} onChange={(e) => onChange({ isApproved: e.target.checked })} />
          Duyệt câu này
        </label>
      </div>
      {isEditing ? (
        <QuestionEditor name={draft.key} value={question} onChange={(update) => onChange((old) => ({ question: update(old.question) }))} subjects={subjects} errors={draft.fields ?? {}} />
      ) : (
        <>
          <p className="question-text">{question.content}</p>
          <QuestionImage url={question.imageUrl} />
          <Answers options={question.options} />
        </>
      )}
      <blockquote>Trích từ tài liệu: "{draft.sourceQuote}"</blockquote>
      {!draft.quoteFound && (
        <div className="notice"><strong>Không tìm thấy trích dẫn này trong tài liệu.</strong> Hãy kiểm tra kỹ trước khi duyệt.</div>
      )}
      <FieldError text={draft.error} />
      <div className="actions">
        <button type="button" className="secondary" disabled={isBusy} onClick={() => onChange({ isEditing: !isEditing })}>{isEditing ? 'Xong' : 'Sửa'}</button>
        <button type="button" className="secondary" disabled={isBusy} onClick={onRedo}>{isBusy ? 'Đang sinh lại...' : 'Sinh lại'}</button>
        <button type="button" className="danger" disabled={isBusy} onClick={onRemove}>Bỏ</button>
      </div>
    </article>
  );
}
