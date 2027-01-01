import { useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router';
import { api } from '../../api.js';
import { failFields, useSubmit } from '../../lib/useSubmit.js';
import { CourseTermPicker } from '../CourseTermPicker.jsx';
import { FieldError } from '../Feedback.jsx';
import { SelectField } from '../SelectField.jsx';
import { Tabs } from '../Tabs.jsx';
import { AutoPicker } from './AutoPicker.jsx';
import { BankPicker } from './BankPicker.jsx';
import { SelectedQuestions } from './SelectedQuestions.jsx';
import { VersionHistory } from './VersionHistory.jsx';

const TABS = [['bank', 'Chọn câu'], ['auto', 'Tạo tự động'], ['history', 'Lịch sử phiên bản']];
const KINDS = [
  ['test', 'Đề kiểm tra, riêng tư', 'Chỉ bạn thấy. Dùng để giao kiểm tra hoặc bài ôn cho lớp.'],
  ['practice', 'Đề ôn tập, công khai', 'Mở bằng mã ôn tập chung. Mọi người xem, đánh giá và đóng góp được.'],
];

// saved: bộ đề đang sửa, không có thì là tạo mới. draft: nội dung điền sẵn cho bộ đề mới, từ trang AI tìm trên mạng.
export function SetForm({ saved, draft, subjects, classes, onRestored }) {
  const start = saved ?? draft;
  // Bộ đề cũ của môn đã ngừng dùng vẫn giữ môn đó
  const isStopped = saved && !subjects.some((s) => s.id === saved.subjectId);
  const choices = isStopped ? [{ id: saved.subjectId, name: saved.subjectName, topics: [] }, ...subjects] : subjects;
  const navigate = useNavigate();
  const { showToast } = useOutletContext();
  const [tab, setTab] = useState('bank');
  const [set, setSet] = useState({
    title: start?.title ?? '',
    description: start?.description ?? '',
    subjectId: choices.some((s) => s.id === start?.subjectId) ? start.subjectId : choices[0].id,
    kind: saved?.kind ?? 'test',
    courseTermId: start?.courseTerm?.id ?? null,
    durationMinutes: start?.durationMinutes ?? 20,
    classId: saved?.classId ?? '',
    note: '',
  });
  // refresh: true là lấy nội dung mới từ ngân hàng, không có thì giữ nội dung trong phiên bản đang sửa
  const [questions, setQuestions] = useState(start?.questions ?? []);
  const change = (part) => setSet((old) => ({ ...old, ...part }));
  const subject = choices.find((s) => s.id === set.subjectId);

  const { submit, loading, error, fields } = useSubmit(async () => {
    failFields({
      title: set.title.trim() ? '' : 'Nhập tên bộ đề.',
      questions: !questions.length ? 'Chọn ít nhất 1 câu.' : questions.length > 100 ? 'Tối đa 100 câu.' : '',
    });
    const body = {
      ...set,
      durationMinutes: Number(set.durationMinutes),
      classId: set.classId ? Number(set.classId) : null,
      questions: questions.map(({ id, refresh }) => ({ id, refresh })),
    };
    if (saved) {
      const result = await api(`/sets/${saved.id}`, { method: 'PATCH', body: { ...body, baseVersion: saved.versionNumber } });
      showToast(result.isNewVersion ? `Đã lưu phiên bản ${result.versionNumber}` : 'Câu hỏi không đổi nên không tạo phiên bản mới');
    } else {
      await api('/sets', { method: 'POST', body });
      showToast('Đã lưu bộ đề');
    }
    navigate('/sets');
  });

  return (
    <form onSubmit={submit} noValidate>
      <div className="row">
        <label>
          Tên bộ đề
          <input value={set.title} onChange={(e) => change({ title: e.target.value })} maxLength={200} aria-invalid={Boolean(fields.title)} />
          <FieldError text={fields.title} />
        </label>
        <SelectField label="Môn học" value={set.subjectId} onChange={(id) => change({ subjectId: Number(id) })} options={choices.map((s, i) => [s.id, isStopped && i === 0 ? `${s.name} (ngừng dùng)` : s.name])} error={fields.subjectId} />
      </div>
      <label>
        Mô tả, không bắt buộc
        <input value={set.description} onChange={(e) => change({ description: e.target.value })} maxLength={1000} aria-invalid={Boolean(fields.description)} />
        <FieldError text={fields.description} />
      </label>
      <fieldset>
        <legend>Loại đề</legend>
        <div className="kinds">
          {KINDS.map(([key, title, text]) => (
            <label key={key} className="kind">
              <input type="radio" name="kind" checked={set.kind === key} onChange={() => change({ kind: key })} aria-invalid={Boolean(fields.kind)} />
              <span><strong>{title}</strong><small>{text}</small></span>
            </label>
          ))}
        </div>
        <FieldError text={fields.kind} />
      </fieldset>
      {fields.practiceCode && (
        <p className="notice">
          Chưa có mã ôn tập nên chưa công khai được đề. <Link to="/sets">Đặt mã ôn tập</Link> ở trang Bộ đề, rồi lưu lại.
        </p>
      )}
      {saved?.kind === 'practice' && set.kind === 'test' && (
        <p className="notice">Đề này đã từng công khai nên sinh viên có thể biết đáp án. Bạn nên thay câu trước khi dùng để kiểm tra.</p>
      )}
      {set.kind === 'practice' && (
        <>
          <CourseTermPicker
            value={set.courseTermId}
            onChange={(courseTermId) => change({ courseTermId })}
            place={start?.courseTerm && { level: start.courseTerm.level, majorId: start.courseTerm.majorId }}
            subjectName={subject.name}
            error={fields.courseTermId}
          />
          <div className="row">
            <label>
              Thời lượng mỗi lượt, phút
              <input type="number" min={1} max={180} value={set.durationMinutes} onChange={(e) => change({ durationMinutes: e.target.value })} aria-invalid={Boolean(fields.durationMinutes)} />
              <FieldError text={fields.durationMinutes} />
            </label>
            <SelectField label="Hiện thêm trong lớp" value={set.classId} onChange={(classId) => change({ classId })} options={[['', 'Không'], ...classes.map((c) => [c.id, c.name])]} error={fields.classId} />
          </div>
        </>
      )}
      <div className="side">
        <section>
          <Tabs label="Cách chọn câu" tabs={TABS} value={tab} onChange={setTab} />
          {tab === 'bank' && <BankPicker key={subject.id} subject={subject} selected={questions} onChange={setQuestions} />}
          {tab === 'auto' && <AutoPicker key={subject.id} subject={subject} hasQuestions={questions.length > 0} onPicked={setQuestions} />}
          {tab === 'history' && <VersionHistory saved={saved} onRestored={onRestored} />}
        </section>
        <aside className="panel">
          <SelectedQuestions questions={questions} onChange={setQuestions} />
          <FieldError text={fields.questions} />
          {saved && (
            <label>
              Ghi chú thay đổi
              <input value={set.note} onChange={(e) => change({ note: e.target.value })} maxLength={200} />
            </label>
          )}
          <FieldError text={error} />
          <div className="actions">
            <button disabled={loading}>{loading ? 'Đang lưu...' : saved ? 'Lưu phiên bản mới' : 'Lưu bộ đề'}</button>
            <Link className="button secondary" to="/sets">Hủy</Link>
          </div>
        </aside>
      </div>
    </form>
  );
}
