import { useState } from 'react';
import { useOutletContext } from 'react-router';
import { api } from '../../api.js';
import { useApi } from '../../lib/useApi.js';
import { useConfirm } from '../../lib/useConfirm.jsx';
import { failFields, useSubmit } from '../../lib/useSubmit.js';
import { ErrorState, FieldError, Loading } from '../Feedback.jsx';
import { PostList } from './PostList.jsx';

export function ClassPosts({ group }) {
  const { showToast } = useOutletContext();
  const path = `/classes/${group.id}/posts`;
  const { data, error: loadError, reload } = useApi(path);
  const [content, setContent] = useState('');
  const [dialog, ask] = useConfirm();
  const { submit, loading, error, fields } = useSubmit(async () => {
    failFields({ content: content.trim() ? '' : 'Viết nội dung trước khi đăng.' });
    await api(path, { method: 'POST', body: { content: content.trim() } });
    setContent('');
    reload();
    showToast(`Đã gửi thông báo cho ${group.memberCount} sinh viên`);
  });

  const askDelete = (post) =>
    ask({
      title: 'Xóa thông báo?',
      text: 'Sinh viên sẽ không thấy thông báo này trong lớp nữa.',
      button: 'Xóa',
      async onConfirm() {
        await api(`${path}/${post.id}`, { method: 'DELETE' });
        reload();
        showToast('Đã xóa thông báo');
      },
    });

  return (
    <section>
      <h2>Thông báo</h2>
      {!group.isArchived && (
        <form className="field-block" onSubmit={submit} noValidate>
          <label>
            Nội dung gửi cả lớp
            <textarea name="content" maxLength={1000} value={content} onChange={(e) => setContent(e.target.value)} aria-invalid={Boolean(fields.content)} />
            <FieldError text={fields.content} />
          </label>
          <FieldError text={error} />
          <button disabled={loading}>{loading ? 'Đang đăng...' : 'Đăng thông báo'}</button>
        </form>
      )}
      {!data && (loadError ? <ErrorState message={loadError} onRetry={reload} /> : <Loading />)}
      {data && <PostList posts={data} onDelete={askDelete} />}
      {dialog}
    </section>
  );
}
