import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { EmptyState, ErrorState, Loading } from '../components/Feedback.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { SelectField } from '../components/SelectField.jsx';
import { formatDate } from '../lib/format.js';
import { answerLetters } from '../lib/question.js';
import { useApi } from '../lib/useApi.js';

export function SetPrintPage() {
  const { id } = useParams();
  const { data, error, status, reload } = useApi(`/sets/${id}`);
  return (
    <>
      <div className="no-print"><PageHeader title="Xem và in bộ đề" /></div>
      {status === 404 && <EmptyState text={error}><Link className="button" to="/sets">Về danh sách bộ đề</Link></EmptyState>}
      {error && status !== 404 && <ErrorState message={error} onRetry={reload} />}
      {!data && !error && <Loading />}
      {data && <Preview set={data} />}
    </>
  );
}

function Preview({ set }) {
  const [params, setParams] = useSearchParams();
  const wanted = Number(params.get('version'));
  const number = set.versions.some((v) => v.number === wanted) ? wanted : set.versionNumber;
  const { data, error, reload } = useApi(`/sets/${set.id}/versions/${number}`);
  const [title, setTitle] = useState(set.title);
  const [withAnswers, setWithAnswers] = useState(false);

  return (
    <>
      <div className="no-print">
        <div className="row">
          <SelectField
            label="Phiên bản"
            value={number}
            onChange={(version) => setParams({ version }, { replace: true })}
            options={[...set.versions].reverse().map((v) => [v.number, `Phiên bản ${v.number}, ${formatDate(v.createdAt)}`])}
          />
          <label>
            Tiêu đề bài
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} />
          </label>
        </div>
        <label className="check">
          <input type="checkbox" checked={withAnswers} onChange={(e) => setWithAnswers(e.target.checked)} />
          Kèm đáp án
        </label>
        <div className="actions print-actions">
          <button type="button" disabled={!data} onClick={() => window.print()}>In hoặc lưu PDF</button>
          <Link className="button secondary" to="/sets">Về bộ đề</Link>
        </div>
      </div>
      {error && <ErrorState message={error} onRetry={reload} />}
      {!data && !error && <Loading />}
      {data && (
        <article className="paper">
          <h2>{title}</h2>
          <p>Họ tên: ........................................ Lớp: ....................</p>
          <ol>{data.questions.map((q) => <PaperQuestion key={q.id} question={q} withAnswers={withAnswers} />)}</ol>
        </article>
      )}
    </>
  );
}

function PaperQuestion({ question, withAnswers }) {
  const { type, content, imageUrl, options } = question;
  const [imageFailed, setImageFailed] = useState(false);
  return (
    <li>
      <strong>{content}</strong>{type === 'multiple' && ' (chọn nhiều đáp án)'}
      {imageUrl && !imageFailed && <img className="question-image" src={imageUrl} alt="Ảnh minh họa của câu hỏi" onError={() => setImageFailed(true)} />}
      {imageFailed && <div className="missing-image">Không tải được ảnh</div>}
      <ol>{options.map((o) => <li key={o.key}>{o.content}</li>)}</ol>
      {withAnswers && <p><strong>Đáp án: {answerLetters(question)}</strong></p>}
    </li>
  );
}
