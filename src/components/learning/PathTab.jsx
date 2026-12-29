import { Link } from 'react-router';
import { RESULT_LEVEL } from '../../labels.js';
import { chapterText } from '../../lib/courseText.js';
import { levelOf } from '../../lib/level.js';
import { reviewLink } from '../../lib/reviewLink.js';
import { useApi } from '../../lib/useApi.js';
import { ErrorState, Loading } from '../Feedback.jsx';
import { LevelBar } from '../LevelBar.jsx';
import { SelectField } from '../SelectField.jsx';
import { StudyAdvice } from './StudyAdvice.jsx';

export function PathTab({ params, onChange }) {
  const { data, error, reload } = useApi(`/me/learning-path?subjectId=${params.get('subjectId') ?? ''}`, { keepData: true });

  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return <Loading />;
  const { subjects, subjectId, topics } = data;
  return (
    <>
      <div className="row">
        <SelectField label="Môn học" value={params.get('subjectId') ?? subjectId} onChange={(id) => onChange({ subjectId: id })} options={subjects.map((s) => [s.id, s.name])} />
      </div>
      <Summary topics={topics} />
      {topics.map((topic, i) => <Chapter key={topic.name} topic={topic} subject={{ id: subjectId, name: data.subjectName }} isFirst={i === 0} />)}
      <StudyAdvice key={`advice-${subjectId}`} data={data} />
    </>
  );
}

// topics đã xếp chương yếu nhất đứng đầu
function Summary({ topics }) {
  const weak = topics.filter((t) => t.percent !== null && levelOf(t.percent) !== 'good');
  const [first, ...others] = weak;
  if (first) {
    return (
      <section className="hero">
        <div>
          <h2>Hay sai ở phần {first.name}</h2>
          <p>
            Bạn sai {first.total - first.correct}/{first.total} câu của phần này.{' '}
            {others.length ? `Xong phần này thì ôn tiếp ${others.map((t) => t.name).join(', ')}.` : 'Các phần khác chưa có kết quả hoặc đã đúng từ 80%.'}
          </p>
        </div>
        <ul className="level-bars">
          {weak.map((t) => <LevelBar key={t.name} name={t.name} text={`${t.percent}% đúng`} percent={t.percent} tone={levelOf(t.percent)} />)}
        </ul>
      </section>
    );
  }
  if (topics.some((t) => t.percent !== null)) {
    return <p className="success"><strong>Bạn làm tốt mọi phần đã học.</strong> Các phần có bài đều đúng từ 80% trở lên.</p>;
  }
  return <p className="notice">Bạn chưa có bài nào của môn này được xem đáp án. Lộ trình dưới đây xếp theo thứ tự chương.</p>;
}

function Chapter({ topic, subject, isFirst }) {
  const { name, position, percent, wrongCount, materials, set } = topic;
  const level = percent === null ? null : levelOf(percent);
  return (
    <article className="panel chapter">
      <div className="section-head">
        <h2>{chapterText(position, name)}</h2>
        <span className={`level ${level ?? ''}`}>{level ? `${RESULT_LEVEL[level]}, đúng ${percent}%` : 'Chưa có kết quả'}</span>
      </div>
      {level === 'good' && !wrongCount ? (
        <p>Phần này đã vững. Bạn chỉ cần làm lại một đề trước khi kiểm tra.</p>
      ) : (
        <ol className="list flush">
          {materials.map(({ id, title, isRead }) => (
            <Step key={id} text={`Đọc tài liệu: ${title}`} isDone={isRead}>
              <Link className="button secondary" to={`/materials/${id}`} aria-label={`${isRead ? 'Đọc lại' : 'Đọc'} ${title}`}>{isRead ? 'Đọc lại' : 'Đọc'}</Link>
            </Step>
          ))}
          {wrongCount > 0 && (
            <Step text={`Luyện lại ${wrongCount} câu từng làm sai`}>
              <Link className={isFirst ? 'button' : 'button secondary'} to={reviewLink(subject.id, name)} aria-label={`Luyện câu sai phần ${name}`}>Luyện câu sai</Link>
            </Step>
          )}
          {set ? (
            <Step text={`Làm đề ôn: ${set.title}`}>
              <Link className="button secondary" to={`/tests/${set.assignmentId}`} aria-label={`Làm đề ${set.title}`}>Làm đề</Link>
            </Step>
          ) : (
            <Step text="Làm thêm câu mới của phần này">
              {/* Trang AI tạo đề gửi luôn yêu cầu này trong khung chat */}
              <Link className="button secondary" to="/ai-quiz" state={{ request: `Tạo 5 câu trộn mức về phần ${name} môn ${subject.name}` }} aria-label={`AI tạo 5 câu phần ${name}`}>AI tạo 5 câu</Link>
            </Step>
          )}
        </ol>
      )}
    </article>
  );
}

function Step({ text, isDone, children }) {
  return (
    <li>
      <span className="grow">{isDone && <span className="tag tag-open">Xong</span>} {text}</span>
      {children}
    </li>
  );
}
