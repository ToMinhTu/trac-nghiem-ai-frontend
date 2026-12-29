import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '../../api.js';
import { ISSUE_TYPE } from '../../labels.js';
import { FieldError } from '../Feedback.jsx';
import { Icon } from '../Icon.jsx';
import { SourceTag } from '../questions/QuestionView.jsx';

// AI soát cả đề trước khi giao. AI chỉ gợi ý, giáo viên chọn Dùng gợi ý hoặc Giữ nguyên cho từng câu.
// questions là các câu của phiên bản đang chọn, trống khi đang tải. onUnread nhận số gợi ý chưa xem.
export function SetCheck({ setId, versionNumber, questions, onUnread, onNewVersion, children }) {
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  // Phiên bản vừa lưu, chờ trang tải xong câu hỏi của phiên bản đó rồi mới sửa tiếp
  const [savedVersion, setSavedVersion] = useState(null);
  const isLoading = !questions || (savedVersion !== null && savedVersion !== versionNumber);
  const issues = result?.issues ?? [];
  const unreadOf = (list) => list.filter((x) => !x.answer).length;

  function show(next) {
    setResult(next);
    onUnread(unreadOf(next.issues));
  }

  async function run(name, action) {
    setBusy(name);
    setError('');
    try {
      await action();
    } catch (err) {
      setError(err.message);
    }
    setBusy('');
  }

  const check = () => run('check', async () => show(await api('/ai/check-set', { method: 'POST', body: { setId, refresh: Boolean(result) } })));

  const answer = (issue, value) => show({ ...result, issues: issues.map((x) => (x === issue ? { ...x, answer: value } : x)) });

  // Lưu thành phiên bản mới của bộ đề, phiên bản cũ và các bài đã giao không đổi
  const apply = (issue) =>
    run(issue.versionQuestionId, async () => {
      const kept = questions.filter((q) => issue.fixed || q.id !== issue.versionQuestionId);
      const saved = await api(`/sets/${setId}/versions`, {
        method: 'POST',
        body: {
          baseVersion: versionNumber,
          note: 'Sửa theo gợi ý khi AI soát đề',
          questions: kept.map(({ id }) => (id === issue.versionQuestionId ? { id, fixed: issue.fixed } : { id })),
        },
      });
      setSavedVersion(saved.versionNumber);
      answer(issue, 'applied');
      onNewVersion();
    });

  return (
    <>
      <div className="actions">
        {children}
        <button type="button" className="secondary" disabled={Boolean(busy) || isLoading} onClick={check}>
          <Icon name="spark" size={18} />{busy === 'check' ? 'AI đang đọc đề...' : result ? 'Soát lại' : 'Nhờ AI soát đề'}
        </button>
        <Link to="/sets/new">Tạo đề mới</Link>
      </div>
      {error && <FieldError text={`${error} Bạn vẫn giao bài được bình thường.`} />}
      {result && (
        <section className="set-check" aria-live="polite" aria-label="Kết quả soát đề">
          <h3>{!issues.length ? 'AI chưa thấy câu nào có vấn đề' : unreadOf(issues) ? `AI thấy ${unreadOf(issues)} câu cần xem lại` : 'Bạn đã xem hết các gợi ý'} <SourceTag source="ai" /></h3>
          {issues.map((issue) => (
            <Issue key={issue.versionQuestionId} issue={issue} setId={setId} isBusy={Boolean(busy) || isLoading} isSaving={busy === issue.versionQuestionId} onApply={() => apply(issue)} onKeep={() => answer(issue, 'kept')} />
          ))}
          <p className="muted">AI có thể bỏ sót hoặc báo nhầm, bạn vẫn nên đọc lại đề.{result.mock && ' Kết quả này là mẫu, chưa gọi Gemini.'}</p>
        </section>
      )}
    </>
  );
}

function Issue({ issue, setId, isBusy, isSaving, onApply, onKeep }) {
  const { type, content, reason, suggestion, fixed, answer } = issue;
  // Câu trùng thì bỏ được ngay. Câu khác mà AI không đưa bản sửa thì giáo viên tự sửa.
  const canApply = fixed || type === 'duplicate';
  return (
    <article>
      <p><span className={answer ? 'tag' : 'tag tag-rejected'}>{ISSUE_TYPE[type]}</span> <strong>{content}</strong></p>
      <p>{reason}</p>
      {answer && <p className="muted">{answer === 'applied' ? 'Đã sửa theo gợi ý.' : 'Bạn giữ nguyên câu này.'}</p>}
      {!answer && (
        <>
          <p>Gợi ý: {suggestion}</p>
          <div className="actions">
            {canApply
              ? <button type="button" disabled={isBusy} onClick={onApply}>{isSaving ? 'Đang sửa...' : 'Dùng gợi ý'}</button>
              : <Link className="button" to={`/sets/${setId}/edit`}>Mở trang sửa đề</Link>}
            <button type="button" className="secondary" disabled={isBusy} onClick={onKeep}>Giữ nguyên</button>
          </div>
        </>
      )}
    </article>
  );
}
