import { LETTERS } from '../../lib/question.js';
import { SOURCE } from '../../labels.js';

export const SourceTag = ({ source }) => <span className={`tag tag-${source}`}>{SOURCE[source]}</span>;

export const QuestionImage = ({ url }) => url && <img className="question-image" src={url} alt="Ảnh minh họa của câu hỏi" />;

// Trang nguồn của câu AI soạn từ trên mạng. Câu loại khác thì không hiện gì.
// isWeb: câu chắc chắn lấy từ trên mạng, thiếu nguồn cũng phải báo.
export function SourceNote({ question, isWeb }) {
  const { sourceUrl, sourceTitle, sourceChecked } = question;
  if (!sourceUrl && !isWeb) return null;
  return (
    <div className="source">
      {sourceUrl && <p>Nguồn tham khảo: <SourceLink url={sourceUrl} title={sourceTitle} /></p>}
      {(!sourceUrl || sourceChecked === false) && <p className="notice">Chưa kiểm tra được nguồn. Bạn đọc kỹ câu này trước khi dùng.</p>}
    </div>
  );
}

export function SourceLink({ url, title }) {
  // Chỉ mở địa chỉ web
  if (!/^https?:\/\//.test(url)) return title ?? url;
  const host = new URL(url).hostname.replace('www.', '');
  return <><a href={url} target="_blank" rel="noopener noreferrer">{title ?? host}</a>{title && <small> {host}</small>}</>;
}

export const Answers = ({ options }) => (
  <ul className="answers">
    {options.map((option, i) => (
      <li key={i} className={option.isCorrect ? 'is-correct' : undefined}>
        {LETTERS[i]}. {option.content}{option.isCorrect && ' (đáp án)'}
      </li>
    ))}
  </ul>
);
