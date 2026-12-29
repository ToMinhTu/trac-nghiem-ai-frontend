import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useOutletContext, useSearchParams } from 'react-router';
import { api } from '../../api.js';
import { CLASS_KIND, DIFFICULTY, RESULT_RELEASE } from '../../labels.js';
import { MAX_MINUTES, suggestMinutes } from '../../lib/duration.js';
import { formatDateTime, fromInputTime, toInputTime } from '../../lib/format.js';
import { useApi } from '../../lib/useApi.js';
import { failFields, useSubmit } from '../../lib/useSubmit.js';
import { ErrorState, FieldError, Loading } from '../Feedback.jsx';
import { Answers } from '../questions/QuestionView.jsx';
import { SelectField } from '../SelectField.jsx';
import { EmailSample } from './EmailSample.jsx';
import { SetCheck } from './SetCheck.jsx';
import { ShufflePreview } from './ShufflePreview.jsx';

const DAY = 24 * 60 * 60 * 1000;
const KIND_TEXT = { test: 'Mỗi sinh viên làm một lần, điểm vào bảng điểm.', practice: 'Làm nhiều lần, xem đáp án ngay khi nộp.' };
const UNREAD_ISSUES = 'Còn câu AI báo mà bạn chưa xem.';
const releaseOf = (kind) => (kind === 'practice' ? 'submit' : 'close');

// Bài mới: mở lúc 8 giờ của 2 ngày sau, đóng lúc 22 giờ cùng ngày
function newAssignment(sets, classes, params) {
  const wanted = (list, key) => list.find((x) => String(x.id) === params.get(key)) ?? list[0];
  const kind = params.get('kind') === 'practice' ? 'practice' : 'test';
  const day = new Date(Date.now() + 2 * DAY);
  return {
    classId: wanted(classes, 'class').id,
    kind,
    setId: wanted(sets, 'set').id,
    title: '',
    opensAt: toInputTime(day.setHours(8, 0, 0, 0)),
    closesAt: toInputTime(day.setHours(22, 0, 0, 0)),
    // null: dùng số phút gợi ý của đề
    durationMinutes: null,
    shuffleQuestions: true,
    shuffleOptions: true,
    resultRelease: releaseOf(kind),
    sendReminder: true,
  };
}

const errorsOf = ({ opensAt, closesAt }, minutes) => ({
  opensAt: opensAt ? '' : 'Chọn giờ mở.',
  closesAt: !closesAt ? 'Chọn giờ đóng.' : !(closesAt > opensAt) ? 'Giờ đóng phải sau giờ mở.' : new Date(closesAt) < new Date() ? 'Giờ đóng đã qua.' : '',
  durationMinutes: Number.isInteger(Number(minutes)) && minutes >= 1 && minutes <= MAX_MINUTES ? '' : `Từ 1 đến ${MAX_MINUTES} phút.`,
});

const difficultyText = (questions) =>
  Object.entries(DIFFICULTY)
    .map(([key, name]) => [questions.filter((q) => q.difficulty === key).length, name.toLowerCase()])
    .filter(([count]) => count)
    .map(([count, name]) => `${count} câu ${name}`)
    .join(', ');

// saved: bài đang sửa, không có thì là giao bài mới
export function AssignmentForm({ saved, sets, classes, onSetsChanged, onCreated }) {
  const navigate = useNavigate();
  const { showToast } = useOutletContext();
  const [params] = useSearchParams();
  const [data, setData] = useState(() =>
    saved ? { ...saved, opensAt: toInputTime(saved.opensAt), closesAt: toInputTime(saved.closesAt) } : newAssignment(sets, classes, params)
  );
  const [warnings, setWarnings] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [peekOpen, setPeekOpen] = useState(false);
  const warningRef = useRef(null);

  // Đổi gì trong biểu mẫu thì phải xem lại cảnh báo
  function change(part) {
    setData((old) => ({ ...old, ...part }));
    setWarnings([]);
  }

  const set = sets.find((s) => s.id === data.setId);
  const group = classes.find((c) => c.id === data.classId);
  // Đã có người làm thì chỉ đổi được giờ đóng và lúc cho xem đáp án
  const isLocked = Boolean(saved?.hasAttempts);
  // Sửa bài mà không đổi đề thì vẫn dùng phiên bản lúc giao
  const versionNumber = saved?.setId === data.setId ? saved.versionNumber : set.versionNumber;
  const version = useApi(`/sets/${data.setId}/versions/${versionNumber}`);
  const questions = version.data?.questions;
  const suggested = questions && suggestMinutes(questions);
  const minutes = data.durationMinutes ?? suggested ?? '';
  const title = data.title.trim() || set.title;
  const isTest = data.kind === 'test';
  const opens = data.opensAt && new Date(data.opensAt);
  const isUrgent = opens && opens - DAY <= Date.now();

  useEffect(() => { if (warnings.length) warningRef.current.scrollIntoView({ block: 'nearest' }); }, [warnings]);

  function chooseSet(id) {
    setUnreadCount(0);
    setPeekOpen(false);
    change({ setId: Number(id), durationMinutes: null });
  }

  const { submit, loading, error, fields } = useSubmit(async () => {
    failFields(errorsOf(data, minutes));
    if (unreadCount && !warnings.length) return setWarnings([UNREAD_ISSUES]);
    const { setId, classId, kind, shuffleQuestions, shuffleOptions, resultRelease, sendReminder } = data;
    const body = {
      setId,
      classId,
      kind,
      title,
      // Không đổi giờ thì gửi lại đúng giờ cũ, vì ô nhập không có phần giây
      opensAt: saved && data.opensAt === toInputTime(saved.opensAt) ? saved.opensAt : fromInputTime(data.opensAt),
      closesAt: saved && data.closesAt === toInputTime(saved.closesAt) ? saved.closesAt : fromInputTime(data.closesAt),
      durationMinutes: Number(minutes),
      shuffleQuestions,
      shuffleOptions,
      resultRelease,
      sendReminder: isTest && sendReminder,
      // Chỉ xác nhận những cảnh báo của máy chủ mà giáo viên đã thấy
      confirmWarnings: warnings.some((text) => text !== UNREAD_ISSUES),
    };
    try {
      if (!saved) return onCreated(await api('/assignments', { method: 'POST', body }));
      await api(`/assignments/${saved.id}`, { method: 'PATCH', body });
    } catch (err) {
      if (!err.data?.warnings) throw err;
      return setWarnings([...warnings, ...err.data.warnings]);
    }
    const isTimeChanged = ['opensAt', 'closesAt', 'durationMinutes'].some((key) => body[key] !== saved[key]);
    showToast(isTimeChanged ? 'Đã lưu và báo giờ mới cho lớp' : 'Đã lưu thay đổi');
    return navigate('/assignments');
  });

  const input = (key, rest) => (
    <input name={key} value={data[key]} onChange={(e) => change({ [key]: e.target.value })} aria-invalid={Boolean(fields[key])} {...rest} />
  );
  const checkbox = (key, text) => (
    <label className="check">
      <input type="checkbox" checked={data[key]} disabled={isLocked} onChange={(e) => change({ [key]: e.target.checked })} />
      {text}
    </label>
  );

  return (
    <form onSubmit={submit} noValidate>
      {isLocked && <p className="notice">Đã có sinh viên làm bài, nên bạn chỉ đổi được giờ đóng và lúc cho xem đáp án.</p>}
      <div className="side assign">
        <div>
          <section className="panel">
            <h2>1. Lớp và loại bài</h2>
            <SelectField label="Giao cho cả lớp" value={data.classId} disabled={isLocked} onChange={(id) => change({ classId: Number(id) })} options={classes.map((c) => [c.id, `${c.name}, ${c.memberCount} sinh viên`])} error={fields.classId} />
            <fieldset disabled={isLocked}>
              <legend>Loại bài</legend>
              <div className="kinds">
                {Object.entries(CLASS_KIND).map(([key, name]) => (
                  <label key={key} className="kind">
                    <input type="radio" name="kind" checked={data.kind === key} onChange={() => change({ kind: key, resultRelease: releaseOf(key) })} />
                    <span><strong>{name}</strong><small>{KIND_TEXT[key]}</small></span>
                  </label>
                ))}
              </div>
            </fieldset>
          </section>

          <section className="panel">
            <h2>2. Chọn đề</h2>
            <div className="row">
              <SelectField label="Đề có sẵn của bạn" value={data.setId} disabled={isLocked} onChange={chooseSet} options={sets.map((s) => [s.id, `${s.title}, ${s.questionCount} câu`])} error={fields.setId} />
              <label>
                Tên bài
                {input('title', { maxLength: 200, placeholder: set.title, disabled: isLocked })}
                <FieldError text={fields.title} />
              </label>
            </div>
            {version.error && <ErrorState message={version.error} onRetry={version.reload} />}
            {!questions && !version.error && <Loading />}
            {questions && <p>{questions.length} câu: {difficultyText(questions)}. Phiên bản {versionNumber}, sửa bộ đề sau khi giao không làm đổi bài.</p>}
            {isLocked ? (
              <div className="actions"><PeekButton isOpen={peekOpen} onToggle={setPeekOpen} /></div>
            ) : (
              <SetCheck
                key={data.setId}
                setId={data.setId}
                versionNumber={versionNumber}
                questions={questions}
                onUnread={(count) => { setUnreadCount(count); setWarnings([]); }}
                onNewVersion={onSetsChanged}
              >
                <PeekButton isOpen={peekOpen} onToggle={setPeekOpen} />
              </SetCheck>
            )}
            {peekOpen && questions && <ol className="peek">{questions.map((q) => <li key={q.id}><strong>{q.content}</strong><Answers options={q.options} /></li>)}</ol>}
          </section>

          <section className="panel">
            <h2>3. Thời gian</h2>
            <div className="three-columns">
              <label>
                Giờ mở
                {input('opensAt', { type: 'datetime-local', disabled: isLocked })}
                <FieldError text={fields.opensAt} />
              </label>
              <label>
                Giờ đóng
                {input('closesAt', { type: 'datetime-local' })}
                <FieldError text={fields.closesAt} />
              </label>
              <label>
                Thời gian làm, phút
                {input('durationMinutes', { value: minutes, type: 'number', min: 1, max: MAX_MINUTES, disabled: isLocked })}
                <FieldError text={fields.durationMinutes} />
              </label>
            </div>
            {suggested && <p className="muted">Gợi ý {suggested} phút cho đề này, tính theo số câu và độ khó.</p>}
            {!isLocked && (
              <div className="actions">
                {suggested && Number(minutes) !== suggested && <button type="button" className="link" onClick={() => change({ durationMinutes: suggested })}>Dùng {suggested} phút</button>}
                {!saved && <button type="button" className="link" onClick={() => change({ opensAt: toInputTime(Date.now()) })}>Mở ngay bây giờ</button>}
              </div>
            )}
          </section>

          <section className="panel">
            <h2>4. Trộn đề và đáp án</h2>
            {checkbox('shuffleQuestions', 'Đảo thứ tự câu hỏi, mỗi sinh viên một thứ tự')}
            {checkbox('shuffleOptions', 'Đảo thứ tự lựa chọn trong từng câu')}
            <p className="muted">Lựa chọn như "Tất cả đều đúng" luôn đứng cuối. Tải lại trang không làm đổi thứ tự.</p>
            {(data.shuffleQuestions || data.shuffleOptions) && (
              <ShufflePreview setId={data.setId} versionNumber={versionNumber} classId={data.classId} shuffleQuestions={data.shuffleQuestions} shuffleOptions={data.shuffleOptions} />
            )}
            <SelectField label="Cho xem đáp án" value={data.resultRelease} onChange={(resultRelease) => change({ resultRelease })} options={Object.entries(RESULT_RELEASE)} />
          </section>
        </div>

        <aside className="panel" aria-label="Tóm tắt bài">
          <h2>{title}</h2>
          <p>
            {CLASS_KIND[data.kind]}, {group.name}<br />
            {questions ? `${questions.length} câu, ` : ''}{minutes || 0} phút<br />
            Mở {data.opensAt ? formatDateTime(data.opensAt) : 'chưa chọn giờ'}<br />
            Đóng {data.closesAt ? formatDateTime(data.closesAt) : 'chưa chọn giờ'}
          </p>
          {isTest && !isLocked && (
            <>
              {checkbox('sendReminder', 'Gửi email nhắc trước 1 ngày')}
              {data.sendReminder && (
                <>
                  <p className="muted">
                    {saved
                      ? 'Đổi giờ thì web gửi thêm email báo cho cả lớp.'
                      : isUrgent
                        ? 'Bài mở trong chưa đầy 1 ngày nữa nên email được gửi ngay khi giao.'
                        : `Gửi đến email của ${group.memberCount} sinh viên${opens ? ` lúc ${formatDateTime(opens - DAY)}` : ''}.`}
                  </p>
                  <details>
                    <summary>Xem email mẫu</summary>
                    <EmailSample title={title} className={group.name} opensAt={data.opensAt} closesAt={data.closesAt} durationMinutes={minutes} />
                  </details>
                </>
              )}
            </>
          )}
          {!isTest && <p className="muted">Bài ôn tập của lớp không gửi email nhắc.</p>}
          {warnings.length > 0 && <p className="notice" role="alert" ref={warningRef}>{warnings.join(' ')} Bấm lần nữa để vẫn {saved ? 'lưu' : 'giao'}.</p>}
          <FieldError text={error} />
          <div className="actions">
            <button disabled={loading || !questions}>{loading ? 'Đang lưu...' : saved ? 'Lưu thay đổi' : 'Giao cho lớp'}</button>
            <Link className="button secondary" to="/assignments">Hủy</Link>
          </div>
        </aside>
      </div>
    </form>
  );
}

const PeekButton = ({ isOpen, onToggle }) => (
  <button type="button" className="secondary" aria-expanded={isOpen} onClick={() => onToggle(!isOpen)}>{isOpen ? 'Ẩn câu hỏi' : 'Xem câu hỏi'}</button>
);
