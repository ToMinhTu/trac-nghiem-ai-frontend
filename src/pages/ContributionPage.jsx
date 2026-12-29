import { useRef, useState } from 'react';
import { Link, useOutletContext, useParams } from 'react-router';
import { api } from '../api.js';
import { EmptyState, ErrorState, FieldError, Loading } from '../components/Feedback.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { ChangeDiff, FullQuestion } from '../components/public-sets/ChangeDiff.jsx';
import { ChangeEditor } from '../components/public-sets/ChangeEditor.jsx';
import { changeTitle, ContributionTag } from '../components/public-sets/ContributionList.jsx';
import { ROLE } from '../labels.js';
import { formatDateTime } from '../lib/format.js';
import { useApi } from '../lib/useApi.js';
import { useLeaveGuard } from '../lib/useLeaveGuard.jsx';
import { useSubmit } from '../lib/useSubmit.js';

export function ContributionPage({ user }) {
  const { id } = useParams();
  const { data, error, status, reload } = useApi(`/contributions/${id}`);
  if (data) return <Contribution key={id} contribution={data} isTeacher={user.role === 'teacher'} onChanged={reload} />;
  return (
    <>
      <PageHeader title="Chi tiết đóng góp" />
      {status === 404 && <EmptyState text={error}><Link className="button" to="/contributions">Về danh sách đóng góp</Link></EmptyState>}
      {error && status !== 404 && <ErrorState message={error} onRetry={reload} />}
      {!error && <Loading />}
    </>
  );
}

const isRemoved = (change) => change.type !== 'add' && change.number === null;

function Contribution({ contribution, isTeacher, onChanged }) {
  const { setId, setTitle, set, senderName, senderRole, canDecide, note, status, reply, versionNumber, createdAt, changes } = contribution;
  const { showToast } = useOutletContext();
  // Quyết định cho từng thay đổi: { [mã]: { decision, question } }, question là bản chủ đề đã chỉnh
  const [decisions, setDecisions] = useState({});
  const [editing, setEditing] = useState(null);
  const [answer, setAnswer] = useState('');
  const isSent = useRef(false);
  const guard = useLeaveGuard(
    () => canDecide && !isSent.current && Boolean(Object.keys(decisions).length || editing || answer.trim()),
    'Bạn chưa bấm Hoàn tất duyệt. Rời trang bây giờ thì các lựa chọn sẽ mất.'
  );

  // Câu đã bị bỏ khỏi đề thì không nhận được nữa
  const decisionOf = (change) => {
    const chosen = decisions[change.id];
    return chosen?.decision === 'accepted' && isRemoved(change) ? undefined : chosen;
  };
  const decide = (id, decision, question) => setDecisions((old) => ({ ...old, [id]: { decision, question } }));
  function close(id) {
    setEditing(null);
    setTimeout(() => document.getElementById(`change-${id}`)?.focus());
  }
  const acceptAll = () =>
    setDecisions((old) => Object.fromEntries(changes.map((c) => [c.id, isRemoved(c) ? { decision: 'rejected' } : { decision: 'accepted', question: old[c.id]?.question }])));

  const left = changes.filter((c) => !decisionOf(c)).length;
  const accepted = changes.filter((c) => decisionOf(c)?.decision === 'accepted').length;
  let result = 'Không nhận thay đổi nào. Đóng góp sẽ hiện là Từ chối.';
  if (left) result = `Còn ${left} thay đổi chưa chọn.`;
  else if (accepted) result = `Nhận ${accepted}/${changes.length} thay đổi. Bộ đề sẽ có phiên bản ${set.versionNumber + 1}.`;

  const { submit, loading, error, fields } = useSubmit(async () => {
    try {
      const reviewed = await api(`/contributions/${contribution.id}/review`, {
        method: 'POST',
        body: { baseVersion: set.versionNumber, reply: answer, decisions: changes.map((c) => ({ id: c.id, ...decisionOf(c) })) },
      });
      isSent.current = true;
      showToast(reviewed.status === 'rejected' ? 'Đã từ chối đóng góp' : `Đã nhận và tạo phiên bản ${reviewed.versionNumber}`);
      onChanged();
      window.scrollTo(0, 0);
    } catch (err) {
      // 409: đã duyệt ở cửa sổ khác, hoặc bộ đề vừa có phiên bản mới
      if (err.status === 409) onChanged();
      throw err;
    }
  });

  return (
    <>
      <PageHeader title={canDecide ? 'Duyệt đóng góp' : 'Chi tiết đóng góp'} description={`${setTitle}, ${isTeacher ? `${senderName}, ${ROLE[senderRole].toLowerCase()}, ` : ''}gửi lúc ${formatDateTime(createdAt)}`}>
        <ContributionTag status={status} />
        {set.isPublic && <Link className="button secondary" to={`/public-sets/${setId}`}>Xem bộ đề</Link>}
      </PageHeader>
      {!canDecide && <FieldError text={error} />}
      <blockquote>{note}</blockquote>
      {reply && <p className={status === 'rejected' ? 'problem' : 'notice'}><strong>Phản hồi của chủ đề:</strong> {reply}</p>}
      {versionNumber && <p>Các thay đổi được nhận nằm trong phiên bản {versionNumber} của bộ đề.</p>}
      <div className={canDecide ? 'side' : undefined}>
        <section>
          <p className="muted">Phần <del>gạch ngang</del> là nội dung bỏ đi, phần <ins>tô nền</ins> là nội dung thêm vào.</p>
          {changes.map((change) => (
            <ChangeCard key={change.id} change={change} canDecide={canDecide} chosen={decisionOf(change)}>
              {editing === change.id ? (
                <ChangeEditor
                  question={decisions[change.id]?.question ?? change.newQuestion}
                  subject={set.subject}
                  onDone={(question) => { decide(change.id, 'accepted', question); close(change.id); }}
                  onCancel={() => close(change.id)}
                />
              ) : (
                <DecideButtons change={change} chosen={decisionOf(change)} isLocked={editing !== null} onDecide={(decision) => decide(change.id, decision, decisions[change.id]?.question)} onEdit={() => setEditing(change.id)} />
              )}
            </ChangeCard>
          ))}
        </section>
        {canDecide && (
          <form className="panel" noValidate onSubmit={submit}>
            <h2>Kết quả duyệt</h2>
            <p role="status">{result}</p>
            <label>
              Phản hồi cho người gửi, không bắt buộc
              <textarea name="reply" value={answer} onChange={(e) => setAnswer(e.target.value)} maxLength={500} aria-invalid={Boolean(fields.reply)} />
              <FieldError text={fields.reply} />
            </label>
            {editing !== null && <p className="muted">Bấm Xong ở câu đang sửa rồi hoàn tất.</p>}
            <FieldError text={fields.decisions || fields.changes || error} />
            <div className="actions">
              <button disabled={left > 0 || editing !== null || loading}>{loading ? 'Đang lưu...' : 'Hoàn tất duyệt'}</button>
              <button type="button" className="secondary" disabled={editing !== null || loading} onClick={acceptAll}>Đồng ý tất cả</button>
            </div>
          </form>
        )}
      </div>
      {guard}
    </>
  );
}

// Một thay đổi. chosen là lựa chọn đang có trên trang, change.decision là kết quả đã lưu.
function ChangeCard({ change, canDecide, chosen, children }) {
  const decision = canDecide ? chosen?.decision : change.decision;
  const isAdjusted = canDecide ? Boolean(chosen?.question) : change.isAdjusted;
  return (
    <article className="panel" id={`change-${change.id}`} tabIndex={-1} aria-label={changeTitle(change)}>
      <h2>
        {changeTitle(change)}{' '}
        {decision === 'accepted' && <span className="tag tag-open">{isAdjusted ? 'Nhận, chủ đề đã chỉnh' : 'Nhận'}</span>}
        {decision === 'rejected' && <span className="tag tag-rejected">Không nhận</span>}
      </h2>
      {canDecide && isRemoved(change) && <p className="notice">Câu này không còn trong bộ đề nên không nhận được.</p>}
      {canDecide && change.currentQuestion && (
        <div className="notice">
          <p>Câu này đã được sửa sau khi đóng góp được gửi. Nhận sẽ thay nội dung hiện tại.</p>
          <strong>Nội dung hiện tại:</strong>
          <FullQuestion question={change.currentQuestion} />
        </div>
      )}
      <ChangeDiff change={chosen?.decision === 'accepted' && chosen.question ? { ...change, newQuestion: chosen.question } : change} />
      {canDecide && children}
    </article>
  );
}

function DecideButtons({ change, chosen, isLocked, onDecide, onEdit }) {
  const button = (decision, name, look) => (
    <button
      type="button"
      className={chosen?.decision === decision ? `${look} is-on` : look}
      aria-pressed={chosen?.decision === decision}
      disabled={isLocked || (decision === 'accepted' && isRemoved(change))}
      onClick={() => onDecide(decision)}
    >
      {name}
    </button>
  );
  return (
    <div className="actions">
      {button('accepted', 'Đồng ý', 'secondary')}
      {button('rejected', 'Không đồng ý', 'danger')}
      {change.type !== 'delete' && <button type="button" className="secondary" disabled={isLocked || isRemoved(change)} onClick={onEdit}>Chỉnh sửa rồi nhận</button>}
    </div>
  );
}
