import { useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router';
import { api } from '../../api.js';
import { checkQuestion, emptyQuestion } from '../../lib/question.js';
import { useConfirm } from '../../lib/useConfirm.jsx';
import { failFields, useSubmit } from '../../lib/useSubmit.js';
import { FieldError } from '../Feedback.jsx';
import { QuestionEditor } from './QuestionEditor.jsx';

// saved: câu đang sửa, không có thì là thêm câu mới
export function QuestionForm({ saved, subjects }) {
  const navigate = useNavigate();
  const { showToast } = useOutletContext();
  const [dialog, ask] = useConfirm();
  const [question, setQuestion] = useState(() => {
    if (!saved) return { ...emptyQuestion, subjectId: subjects[0].id, topicName: subjects[0].topics[0]?.name ?? '' };
    // Môn đã ngừng dùng thì để giáo viên chọn lại môn
    return { ...saved, subjectId: subjects.some((s) => s.id === saved.subjectId) ? saved.subjectId : null };
  });

  async function send(allowDuplicates) {
    if (saved) await api(`/questions/${saved.id}`, { method: 'PUT', body: { ...question, allowDuplicates } });
    else await api('/questions', { method: 'POST', body: { questions: [{ ...question, source: 'manual' }], allowDuplicates } });
    showToast('Đã lưu câu hỏi');
    navigate('/questions');
  }

  const { submit, loading, error, fields } = useSubmit(async () => {
    failFields(checkQuestion(question));
    try {
      await send(false);
    } catch (err) {
      if (err.status !== 409) throw err;
      ask({
        title: 'Câu này đã có trong ngân hàng',
        text: `Câu đã có: "${err.data.duplicates[0].content}". Bạn vẫn muốn lưu?`,
        button: 'Vẫn lưu',
        onConfirm: () => send(true),
      });
    }
  });

  return (
    <form onSubmit={submit} noValidate>
      <QuestionEditor name="question" value={question} onChange={setQuestion} subjects={subjects} errors={fields} />
      <AiReview question={question}>
        <button disabled={loading}>{loading ? 'Đang lưu...' : 'Lưu câu hỏi'}</button>
      </AiReview>
      <FieldError text={error} />
      {dialog}
    </form>
  );
}

// AI chỉ nhận xét, không tự sửa câu hỏi.
function AiReview({ question, children }) {
  const [review, setReview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function check() {
    if (!question.content.trim()) return setError('Nhập nội dung trước khi kiểm tra.');
    setLoading(true);
    setError('');
    setReview(null);
    try {
      setReview(await api('/ai/check-question', { method: 'POST', body: question }));
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  }

  return (
    <>
      {review && (
        <section className="panel" role="status">
          <h2>Nhận xét của AI <span className="tag tag-ai">AI</span></h2>
          <ul>{review.comments.map((comment) => <li key={comment}>{comment}</li>)}</ul>
          <p className="muted">AI chỉ nhận xét, câu hỏi không tự thay đổi.{review.mock && ' Nội dung này là mẫu, chưa gọi Gemini.'}</p>
        </section>
      )}
      <FieldError text={error} />
      <div className="actions">
        {children}
        <button type="button" className="secondary" disabled={loading} onClick={check}>{loading ? 'AI đang đọc...' : 'Kiểm tra bằng AI'}</button>
        <Link className="button secondary" to="/questions">Hủy</Link>
      </div>
    </>
  );
}
