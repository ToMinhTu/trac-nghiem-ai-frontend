import { useRef, useState } from 'react';
import { Link, useNavigate, useOutletContext, useParams } from 'react-router';
import { api } from '../api.js';
import { EmptyState, ErrorState, FieldError, Loading } from '../components/Feedback.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { ChangeDiff, FullQuestion } from '../components/public-sets/ChangeDiff.jsx';
import { ChangeEditor } from '../components/public-sets/ChangeEditor.jsx';
import { summaryText } from '../components/public-sets/ContributionList.jsx';
import { CHANGE_TYPE } from '../labels.js';
import { newId } from '../lib/newId.js';
import { changedParts, emptyQuestion } from '../lib/question.js';
import { useApi } from '../lib/useApi.js';
import { useLeaveGuard } from '../lib/useLeaveGuard.jsx';
import { failFields, useSubmit } from '../lib/useSubmit.js';

const NEW = 'new';

export function SuggestPage({ user }) {
  const { id } = useParams();
  const { data, error, status, reload } = useApi(`/public-sets/${id}`);
  const isStudent = user.role === 'student';
  if (data?.canReview) return <SuggestForm key={id} set={data} canUpload={!isStudent} />;
  return (
    <>
      <PageHeader title="Đề xuất thay đổi" description={data?.title} />
      {data && isStudent && (
        <EmptyState text="Nộp ít nhất một lượt của đề này rồi bạn đề xuất sửa được."><Link className="button" to={`/tests/${data.assignmentId}`}>Làm bài</Link></EmptyState>
      )}
      {(status === 404 || (data && !isStudent)) && (
        <EmptyState text={error ?? 'Bạn chỉ đề xuất cho đề công khai của giáo viên khác.'}><Link className="button" to={isStudent ? '/library' : '/public-sets'}>{isStudent ? 'Về tài liệu ôn' : 'Về kho đề'}</Link></EmptyState>
      )}
      {error && status !== 404 && <ErrorState message={error} onRetry={reload} />}
      {!data && !error && <Loading />}
    </>
  );
}

function SuggestForm({ set, canUpload }) {
  const navigate = useNavigate();
  const { showToast } = useOutletContext();
  // Mỗi thay đổi: { key, type, oldQuestion, newQuestion }. key là mã câu cũ, hoặc mã tự tạo khi thêm câu.
  const [changes, setChanges] = useState([]);
  const [editing, setEditing] = useState(null);
  const [note, setNote] = useState('');
  const isSent = useRef(false);
  const guard = useLeaveGuard(() => !isSent.current && Boolean(changes.length || editing || note.trim()), 'Đề xuất chưa được gửi. Rời trang bây giờ thì các thay đổi sẽ mất.');

  const { submit, loading, error, fields } = useSubmit(async () => {
    failFields({ note: note.trim() ? '' : 'Nhập lý do để chủ đề dễ duyệt.' });
    const { id } = await api(`/sets/${set.id}/contributions`, {
      method: 'POST',
      body: {
        baseVersion: set.versionNumber,
        note,
        changes: changes.map(({ type, oldQuestion, newQuestion }) => ({ type, questionId: oldQuestion?.id, question: newQuestion })),
      },
    });
    isSent.current = true;
    showToast(`Đã gửi đề xuất đến ${set.ownerName}`);
    navigate(`/contributions/${id}`, { replace: true });
  });

  // Đóng ô sửa thì đưa con trỏ về khung của câu đó
  const focusCard = (key) => setTimeout(() => document.getElementById(`change-${key}`)?.focus());
  function close(key) {
    setEditing(null);
    focusCard(key);
  }
  function remove(key) {
    setChanges((list) => list.filter((c) => c.key !== key));
    focusCard(key);
  }
  function saveEdit(oldQuestion, newQuestion) {
    const key = oldQuestion.id;
    const isChanged = changedParts(oldQuestion, newQuestion).length > 0;
    if (!isChanged) showToast('Câu này chưa có gì thay đổi');
    setChanges((list) => [...list.filter((c) => c.key !== key), ...(isChanged ? [{ key, type: 'edit', oldQuestion, newQuestion }] : [])]);
    close(key);
  }
  function saveAdded(key, newQuestion) {
    if (key === NEW) {
      const added = newId();
      setChanges((list) => [...list, { key: added, type: 'add', oldQuestion: null, newQuestion }]);
      close(added);
    } else {
      setChanges((list) => list.map((c) => (c.key === key ? { ...c, newQuestion } : c)));
      close(key);
    }
  }
  function suggestDelete(oldQuestion) {
    setChanges((list) => [...list, { key: oldQuestion.id, type: 'delete', oldQuestion, newQuestion: null }]);
    focusCard(oldQuestion.id);
  }

  const isAllDeleted = changes.filter((c) => c.type === 'delete').length >= set.questions.length;
  const isBlocked = !changes.length || editing !== null || isAllDeleted;
  const editor = (question, onDone) => <ChangeEditor question={question} subject={set.subject} canUpload={canUpload} onDone={onDone} onCancel={() => close(editing)} />;
  const blank = { ...emptyQuestion, subjectId: set.subject.id, topicName: set.questions[0].topicName, difficulty: 'medium' };

  return (
    <>
      <PageHeader title="Đề xuất thay đổi" description={`${set.title}, của ${set.ownerName}`} />
      <p className="success">Bộ đề gốc không đổi. {set.ownerName} sẽ xem từng thay đổi rồi quyết định.</p>
      <div className="side">
        <section>
          {set.questions.map((q, i) => {
            const change = changes.find((c) => c.key === q.id);
            return (
              <Card key={q.id} id={q.id} title={`Câu ${i + 1}`} type={change?.type}>
                {editing === q.id ? editor(change?.newQuestion ?? q, (next) => saveEdit(q, next)) : (
                  <>
                    {change ? <ChangeDiff change={change} /> : <FullQuestion question={q} />}
                    <div className="actions">
                      {change && <button type="button" className="secondary" onClick={() => remove(q.id)}>Bỏ thay đổi này</button>}
                      {change?.type !== 'delete' && <button type="button" className="secondary" disabled={editing !== null} onClick={() => setEditing(q.id)}>Sửa câu này</button>}
                      {!change && <button type="button" className="danger" onClick={() => suggestDelete(q)}>Đề nghị xóa</button>}
                    </div>
                  </>
                )}
              </Card>
            );
          })}
          {changes.filter((c) => c.type === 'add').map((change) => (
            <Card key={change.key} id={change.key} title="Câu mới" type="add">
              {editing === change.key ? editor(change.newQuestion, (next) => saveAdded(change.key, next)) : (
                <>
                  <ChangeDiff change={change} />
                  <div className="actions">
                    <button type="button" className="secondary" disabled={editing !== null} onClick={() => setEditing(change.key)}>Sửa</button>
                    <button type="button" className="danger" onClick={() => remove(change.key)}>Bỏ</button>
                  </div>
                </>
              )}
            </Card>
          ))}
          {editing === NEW
            ? <Card id={NEW} title="Câu mới">{editor(blank, (next) => saveAdded(NEW, next))}</Card>
            : <div className="field-block"><button type="button" className="secondary" disabled={editing !== null} onClick={() => setEditing(NEW)}>Thêm câu hỏi</button></div>}
        </section>
        <form className="panel" noValidate onSubmit={submit}>
          <h2 role="status">{summaryText(changes) || 'Chưa có thay đổi'}</h2>
          <label>
            Lý do, bắt buộc, giúp chủ đề dễ duyệt
            <textarea name="note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} aria-invalid={Boolean(fields.note)} />
            <FieldError text={fields.note} />
          </label>
          {editing !== null && <p className="muted">Bấm Xong ở câu đang sửa rồi gửi.</p>}
          <FieldError text={isAllDeleted ? 'Bộ đề cần còn ít nhất 1 câu.' : fields.changes || error} />
          <div className="actions">
            <button disabled={isBlocked || loading}>{loading ? 'Đang gửi...' : 'Gửi đề xuất'}</button>
            <Link className="button secondary" to={`/public-sets/${set.id}`}>Hủy</Link>
          </div>
        </form>
      </div>
      {guard}
    </>
  );
}

const Card = ({ id, title, type, children }) => (
  <article className="panel" id={`change-${id}`} tabIndex={-1} aria-label={title}>
    <h2>{title} {type && <span className={`tag ${type === 'delete' ? 'tag-rejected' : 'tag-open'}`}>{CHANGE_TYPE[type]}</span>}</h2>
    {children}
  </article>
);
