import { useState } from 'react';
import { useOutletContext } from 'react-router';
import { api } from '../../api.js';
import { formatDateTime, formatNumber } from '../../lib/format.js';
import { useApi } from '../../lib/useApi.js';
import { useConfirm } from '../../lib/useConfirm.jsx';
import { usePages } from '../../lib/usePages.jsx';
import { failFields, useSubmit } from '../../lib/useSubmit.js';
import { ErrorState, FieldError, Loading } from '../Feedback.jsx';

// onChanged: tải lại đề sau khi chấm sao hoặc thêm, xóa nhận xét
export function SetReviews({ set, onChanged }) {
  return (
    <div className="side">
      <Comments set={set} onChanged={onChanged} />
      <Stars set={set} onChanged={onChanged} />
    </div>
  );
}

function Comments({ set, onChanged }) {
  const { showToast } = useOutletContext();
  const { data, error, reload } = useApi(`/sets/${set.id}/comments`);
  const [dialog, ask] = useConfirm();
  const [rows, pages] = usePages(data, 'Các trang nhận xét');
  const refresh = () => { reload(); onChanged(); };

  const remove = (comment) =>
    ask({
      title: 'Xóa nhận xét này?',
      text: 'Nhận xét đã xóa không lấy lại được.',
      button: 'Xóa',
      async onConfirm() {
        await api(`/sets/${set.id}/comments/${comment.id}`, { method: 'DELETE' });
        showToast('Đã xóa nhận xét');
        refresh();
      },
    });

  return (
    <section>
      <h2>Nhận xét</h2>
      {(set.canReview || set.isOwner) && <CommentForm set={set} onSent={refresh} />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {!data && !error && <Loading />}
      {data?.length === 0 && <p>Chưa có nhận xét nào.</p>}
      {data?.length > 0 && (
        <ul className="list">
          {rows.map((comment) => (
            <li key={comment.id}>
              <div className="grow">
                <strong>{comment.authorName}</strong>{' '}
                {comment.isOwner ? <span className="tag tag-open">Chủ đề</span> : comment.stars && <span className="muted">{comment.stars} sao</span>}
                <p className="comment">{comment.content}</p>
                <small>{formatDateTime(comment.createdAt)}</small>
              </div>
              {comment.isMine && <button type="button" className="link" onClick={() => remove(comment)}>Xóa</button>}
            </li>
          ))}
        </ul>
      )}
      {pages}
      {dialog}
    </section>
  );
}

function CommentForm({ set, onSent }) {
  const { showToast } = useOutletContext();
  const [content, setContent] = useState('');
  const { submit, loading, error, fields } = useSubmit(async () => {
    failFields({ content: content.trim() ? '' : 'Nhập nội dung nhận xét.' });
    await api(`/sets/${set.id}/comments`, { method: 'POST', body: { content } });
    setContent('');
    showToast('Đã gửi nhận xét');
    onSent();
  });
  return (
    <form noValidate onSubmit={submit}>
      <label>
        {set.isOwner ? 'Trả lời người dùng' : 'Nhận xét của bạn'}
        <textarea name="content" value={content} onChange={(e) => setContent(e.target.value)} maxLength={1000} aria-invalid={Boolean(fields.content)} />
        <FieldError text={fields.content || error} />
      </label>
      <div className="field-block"><button disabled={loading}>{loading ? 'Đang gửi...' : 'Gửi nhận xét'}</button></div>
    </form>
  );
}

function rateText({ isOwner, canReview, myStars }) {
  if (isOwner) return 'Bạn không chấm được đề của mình.';
  if (!canReview) return 'Làm xong một lượt để đánh giá.';
  return myStars ? 'Bạn đã chấm, bấm để đổi' : 'Chấm sao cho đề này';
}

function Stars({ set, onChanged }) {
  const { showToast } = useOutletContext();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { rating, starCounts, myStars } = set;

  async function rate(stars) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await api(`/sets/${set.id}/rating`, { method: 'PUT', body: { stars } });
      showToast(`Bạn đã chấm ${stars} sao`);
      onChanged();
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  }

  return (
    <aside className="panel">
      <h2>Đánh giá</h2>
      <p><span className="number">{rating.count ? formatNumber(Math.round(rating.average * 10) / 10) : '-'}</span> / 5 sao</p>
      <p className="muted">{rating.count} người chấm{rating.count > 0 && rating.count < 3 && ', còn ít đánh giá'}</p>
      <div className="star-counts">
        {starCounts.map(({ stars, count }) => (
          <div className="bar" key={stars}>
            <span>{stars} sao</span>
            <i aria-hidden="true"><b style={{ width: `${rating.count ? (count / rating.count) * 100 : 0}%` }} /></i>
            <span>{count}</span>
          </div>
        ))}
      </div>
      <p><strong>{rateText(set)}</strong></p>
      {set.canReview && (
        <div className="star-input" role="group" aria-label="Chấm sao">
          {[1, 2, 3, 4, 5].map((n) => (
            <button type="button" key={n} className={n <= myStars ? 'on' : undefined} aria-pressed={n === myStars} aria-label={`${n} sao`} onClick={() => rate(n)}>★</button>
          ))}
        </div>
      )}
      <FieldError text={error} />
    </aside>
  );
}
