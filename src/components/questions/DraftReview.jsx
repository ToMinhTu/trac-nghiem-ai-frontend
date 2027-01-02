import { useEffect, useRef, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router';
import { api } from '../../api.js';
import { newId } from '../../lib/newId.js';
import { checkQuestion } from '../../lib/question.js';
import { useConfirm } from '../../lib/useConfirm.jsx';
import { useLeaveGuard } from '../../lib/useLeaveGuard.jsx';
import { EmptyState, FieldError } from '../Feedback.jsx';
import { PageHeader } from '../PageHeader.jsx';
import { DraftCard } from './DraftCard.jsx';

// Backend trả sourceFound và topic (tên chủ đề). Form sửa cần subjectId và topicName.
const toDraft = (subjectId, { sourceQuote, sourceFound, topic, ...question }) => ({
  key: newId(), question: { ...question, subjectId, topicName: topic ?? '' }, sourceQuote, quoteFound: sourceFound,
  isApproved: false, isEditing: false,
});

// result: kết quả của /ai/generate-questions. redo(exclude) soạn một câu khác, tránh các câu trong exclude.
export function DraftReview({ result, subjectId, subjects, redo, onBack }) {
  const navigate = useNavigate();
  const { showToast } = useOutletContext();
  const [dialog, ask] = useConfirm();
  const [drafts, setDrafts] = useState(() => result.questions.map((q) => toDraft(subjectId, q)));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const isSaved = useRef(false);
  // Mọi câu AI đã đưa ra, kể cả câu đã bỏ, để sinh lại không trùng
  const seen = useRef(result.questions.map((q) => q.content));
  const leaveDialog = useLeaveGuard(() => drafts.length > 0 && !isSaved.current, 'Các câu nháp chưa lưu sẽ mất.');

  // Trang duyệt thay chỗ biểu mẫu trên cùng đường dẫn nên phải tự về đầu trang
  useEffect(() => {
    window.scrollTo(0, 0);
    document.querySelector('main h1').focus({ preventScroll: true });
  }, []);

  const approved = drafts.filter((d) => d.isApproved);

  // change là phần cần đổi, hoặc hàm nhận câu cũ rồi trả về phần cần đổi
  const update = (key, change) =>
    setDrafts((list) => list.map((d) => (d.key === key ? { ...d, ...(typeof change === 'function' ? change(d) : change) } : d)));

  async function redoDraft({ key }) {
    update(key, { isBusy: true, error: '' });
    try {
      const draft = toDraft(subjectId, await redo(seen.current));
      seen.current.push(draft.question.content);
      update(key, { ...draft, key, isBusy: false, fields: {} });
      showToast(`Đã sinh lại câu ${drafts.findIndex((d) => d.key === key) + 1}`);
    } catch (err) {
      update(key, { isBusy: false, error: `${err.message} Câu cũ vẫn còn.` });
    }
  }

  // Có câu đã duyệt mà chưa đúng: mở câu đó để sửa, không lưu câu nào
  function showWrong(draft, fields) {
    update(draft.key, { isEditing: true, fields });
    setError(`Câu ${drafts.indexOf(draft) + 1} chưa đúng: ${Object.values(fields)[0]} Chưa lưu câu nào.`);
    document.getElementById(`draft-${draft.key}`).focus();
  }

  async function send(allowDuplicates) {
    await api('/questions', { method: 'POST', body: { questions: approved.map((d) => d.question), source: 'ai', allowDuplicates } });
    isSaved.current = true;
    showToast(`Đã lưu ${approved.length} câu vào ngân hàng`);
    navigate('/questions');
  }

  async function save() {
    setSaving(true);
    try {
      await send(false);
    } catch (err) {
      const [wrong] = err.data?.errors ?? [];
      if (wrong) showWrong(approved[wrong.index], wrong.fields);
      else if (err.status === 409) {
        const numbers = err.data.duplicates.map((d) => drafts.indexOf(approved[d.index]) + 1);
        ask({
          title: `Câu ${numbers.join(', ')} đã có trong ngân hàng`,
          text: 'Bạn vẫn muốn lưu, hay quay lại để sửa hoặc bỏ câu trùng?',
          button: 'Vẫn lưu',
          onConfirm: () => send(true),
        });
      } else setError(err.message);
    }
    setSaving(false);
  }

  function startSave() {
    setError('');
    const wrong = approved.find((d) => Object.keys(checkQuestion(d.question)).length);
    if (wrong) return showWrong(wrong, checkQuestion(wrong.question));
    const leftCount = drafts.length - approved.length;
    if (!leftCount) return save();
    ask({
      title: `Lưu ${approved.length} câu đã duyệt?`,
      text: `${leftCount} câu chưa duyệt sẽ bị bỏ.`,
      button: 'Lưu',
      onConfirm: save,
    });
  }

  if (!drafts.length) {
    return (
      <>
        <PageHeader title="Duyệt câu nháp" />
        <EmptyState text="Không còn câu nháp nào."><button type="button" onClick={onBack}>Sinh câu hỏi</button></EmptyState>
      </>
    );
  }
  return (
    <>
      <PageHeader title="Duyệt câu nháp" description={`${drafts.length} câu do AI soạn. Chỉ câu được duyệt mới vào ngân hàng.`} />
      {result.mock && <p className="notice">Đây là câu mẫu, chưa gọi Gemini.</p>}
      {result.missingCount > 0 && <p className="notice">AI trả về thiếu {result.missingCount} câu sau khi bỏ câu trùng.</p>}
      {drafts.map((draft, i) => (
        <DraftCard
          key={draft.key}
          number={i + 1}
          draft={draft}
          subjects={subjects}
          onChange={(change) => update(draft.key, change)}
          onRedo={() => redoDraft(draft)}
          onRemove={() => setDrafts((list) => list.filter((d) => d.key !== draft.key))}
        />
      ))}
      <FieldError text={error} />
      <div className="actions">
        <button type="button" disabled={saving || !approved.length || drafts.some((d) => d.isBusy)} onClick={startSave}>
          {saving ? 'Đang lưu...' : `Lưu ${approved.length} câu đã duyệt`}
        </button>
        <button type="button" className="secondary" onClick={() => setDrafts((list) => list.map((d) => ({ ...d, isApproved: true })))}>Duyệt tất cả</button>
      </div>
      {dialog}
      {leaveDialog}
    </>
  );
}
