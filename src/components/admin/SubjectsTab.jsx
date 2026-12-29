import { useRef, useState } from 'react';
import { useOutletContext } from 'react-router';
import { api } from '../../api.js';
import { useApi } from '../../lib/useApi.js';
import { useConfirm } from '../../lib/useConfirm.jsx';
import { failFields, useSubmit } from '../../lib/useSubmit.js';
import { EmptyState, ErrorState, FieldError, Loading } from '../Feedback.jsx';
import { NameDialog } from './NameDialog.jsx';

export function SubjectsTab() {
  const { showToast } = useOutletContext();
  const { data, error, reload } = useApi('/admin/subjects');
  const [dialog, ask] = useConfirm();
  // Ô nhập tên đang mở: { title, label, value, button, path, method, body, message }
  const [naming, setNaming] = useState(null);

  async function saveName(name) {
    const { path, method, body, message } = naming;
    await api(path, { method, body: { ...body, name } });
    reload();
    showToast(message);
  }

  const renameSubject = ({ id, name }) =>
    setNaming({ title: 'Đổi tên môn', label: 'Tên môn', value: name, button: 'Đổi tên', path: `/admin/subjects/${id}`, method: 'PATCH', message: 'Đã đổi tên môn' });
  const addTopic = ({ id, name }) =>
    setNaming({ title: `Thêm chủ đề cho ${name}`, label: 'Tên chủ đề', value: '', button: 'Thêm chủ đề', path: '/admin/topics', method: 'POST', body: { subjectId: id }, message: 'Đã thêm chủ đề' });
  const renameTopic = ({ id, name }) =>
    setNaming({ title: 'Đổi tên chủ đề', label: 'Tên chủ đề', value: name, button: 'Đổi tên', path: `/admin/topics/${id}`, method: 'PATCH', message: 'Đã đổi tên chủ đề' });

  const askActive = ({ id, name, isActive }) =>
    ask({
      title: isActive ? `Ngừng dùng môn ${name}?` : `Dùng lại môn ${name}?`,
      text: isActive ? 'Giáo viên không chọn được môn này cho câu hỏi, bộ đề và lớp mới. Dữ liệu cũ vẫn xem được.' : 'Giáo viên sẽ chọn lại được môn này.',
      button: isActive ? 'Ngừng dùng' : 'Dùng lại',
      async onConfirm() {
        await api(`/admin/subjects/${id}`, { method: 'PATCH', body: { isActive: !isActive } });
        reload();
        showToast(isActive ? 'Đã ngừng dùng môn' : 'Đã dùng lại môn');
      },
    });

  return (
    <>
      <AddSubject onAdded={() => { reload(); showToast('Đã thêm môn học'); }} />
      {error && <ErrorState message={error} onRetry={reload} />}
      {!data && !error && <Loading />}
      {data?.length === 0 && <EmptyState text="Chưa có môn học nào." />}
      {data?.map((subject) => (
        <article key={subject.id} className="panel">
          <div className="section-head">
            <h2>{subject.name} {!subject.isActive && <span className="tag tag-closed">Ngừng dùng</span>}</h2>
            <div className="actions">
              <button type="button" className="secondary" aria-label={`Đổi tên môn ${subject.name}`} onClick={() => renameSubject(subject)}>Đổi tên</button>
              <button type="button" className="secondary" aria-label={`${subject.isActive ? 'Ngừng dùng' : 'Dùng lại'} môn ${subject.name}`} onClick={() => askActive(subject)}>{subject.isActive ? 'Ngừng dùng' : 'Dùng lại'}</button>
            </div>
          </div>
          <p className="muted">{subject.topics.length ? 'Chủ đề, bấm vào tên để đổi:' : 'Chưa có chủ đề.'}</p>
          {subject.topics.length > 0 && (
            <div className="chips" role="group" aria-label={`Chủ đề của ${subject.name}`}>
              {subject.topics.map((topic) => <button type="button" key={topic.id} aria-label={`Đổi tên chủ đề ${topic.name}`} onClick={() => renameTopic(topic)}>{topic.name}</button>)}
            </div>
          )}
          <button type="button" className="link" aria-label={`Thêm chủ đề cho ${subject.name}`} onClick={() => addTopic(subject)}>Thêm chủ đề</button>
        </article>
      ))}
      {naming && <NameDialog {...naming} onSave={saveName} onClose={() => setNaming(null)} />}
      {dialog}
    </>
  );
}

function AddSubject({ onAdded }) {
  const input = useRef(null);
  const { submit, loading, error, fields } = useSubmit(async ({ name }) => {
    failFields({ name: name.trim() ? '' : 'Nhập tên môn.' });
    await api('/admin/subjects', { method: 'POST', body: { name } });
    input.current.value = '';
    onAdded();
  });
  return (
    <form className="panel" onSubmit={submit} noValidate>
      <h2>Thêm môn học</h2>
      <label>
        Tên môn
        <input ref={input} name="name" maxLength={100} autoComplete="off" aria-invalid={Boolean(fields.name)} />
        <FieldError text={fields.name} />
      </label>
      <FieldError text={error} />
      <button disabled={loading}>{loading ? 'Đang thêm...' : 'Thêm môn'}</button>
    </form>
  );
}
