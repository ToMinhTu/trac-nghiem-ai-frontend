import { Link, useOutletContext } from 'react-router';
import { api } from '../../api.js';
import { useApi } from '../../lib/useApi.js';
import { useConfirm } from '../../lib/useConfirm.jsx';
import { failFields, useSubmit } from '../../lib/useSubmit.js';
import { ErrorState, FieldError, Loading } from '../Feedback.jsx';

export function ClassMaterials({ group }) {
  const { showToast } = useOutletContext();
  const path = `/classes/${group.id}/materials`;
  const added = useApi(path);
  const mine = useApi('/materials');
  const [dialog, ask] = useConfirm();
  const failed = [added, mine].filter((x) => x.error);

  const askRemove = ({ id, title }) =>
    ask({
      title: 'Bỏ tài liệu khỏi lớp?',
      text: `"${title}" vẫn còn trong kho ôn tập và không mất tiến độ đọc của sinh viên.`,
      button: 'Bỏ khỏi lớp',
      async onConfirm() {
        await api(`${path}/${id}`, { method: 'DELETE' });
        added.reload();
        showToast('Đã bỏ tài liệu khỏi lớp');
      },
    });

  function sent() {
    added.reload();
    showToast('Đã thêm tài liệu cho lớp');
  }

  return (
    <section>
      <h2>Tài liệu của lớp</h2>
      {failed.length > 0 && <ErrorState message={failed[0].error} onRetry={() => failed.forEach((x) => x.reload())} />}
      {!failed.length && !(added.data && mine.data) && <Loading />}
      {!failed.length && added.data && mine.data && (
        <>
          {!group.isArchived && <AddMaterial path={path} choices={mine.data.filter((m) => !added.data.some((x) => x.id === m.id))} hasAny={mine.data.length > 0} onAdded={sent} />}
          <ul className="list">
            {added.data.map((m) => (
              <li key={m.id}>
                <div className="grow"><strong>{m.title}</strong><small>{m.readCount}/{group.memberCount} sinh viên đã đọc</small></div>
                <Link className="button secondary" to={`/materials/${m.id}`} aria-label={`Xem ${m.title}`}>Xem</Link>
                <button type="button" className="link" aria-label={`Bỏ ${m.title} khỏi lớp`} onClick={() => askRemove(m)}>Bỏ khỏi lớp</button>
              </li>
            ))}
            {added.data.length === 0 && <li>Lớp chưa có tài liệu.</li>}
          </ul>
          <Link to="/my-materials/new">Đăng tài liệu mới</Link>
        </>
      )}
      {dialog}
    </section>
  );
}

function AddMaterial({ path, choices, hasAny, onAdded }) {
  const { submit, loading, error, fields } = useSubmit(async ({ materialId }) => {
    failFields({ materialId: materialId ? '' : 'Bạn hãy chọn một tài liệu.' });
    await api(path, { method: 'POST', body: { materialId: Number(materialId) } });
    onAdded();
  });

  if (!hasAny) return <p>Bạn chưa đăng tài liệu ôn nào nên chưa có gì để thêm.</p>;
  if (!choices.length) return <p>Mọi tài liệu của bạn đã ở trong lớp.</p>;
  return (
    <form className="field-block" onSubmit={submit} noValidate>
      <label>
        Thêm từ tài liệu của bạn
        <select name="materialId" defaultValue="" aria-invalid={Boolean(fields.materialId)}>
          <option value="">Chọn tài liệu</option>
          {choices.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
        </select>
        <FieldError text={fields.materialId} />
      </label>
      <FieldError text={error} />
      <button className="secondary" disabled={loading}>{loading ? 'Đang thêm...' : 'Thêm vào lớp'}</button>
    </form>
  );
}
