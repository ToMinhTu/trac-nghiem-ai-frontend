import { LETTERS } from '../../lib/question.js';
import { QuestionImage, SourceNote } from '../questions/QuestionView.jsx';

// Một câu đã làm, kèm đáp án đúng. chosenText: "Đã chọn" với giáo viên, "Bạn chọn" với sinh viên.
export function AttemptReview({ number, question, chosenText, children }) {
  const { content, imageUrl, options, selected, correctKeys, isCorrect } = question;
  return (
    <article className="panel">
      <h2>Câu {number}. {content}</h2>
      <p className={isCorrect ? 'is-good' : 'error'}><strong>{isCorrect ? 'Đúng' : selected.length ? 'Sai' : 'Bỏ trống'}</strong></p>
      <QuestionImage url={imageUrl} />
      <ul className="review">
        {options.map(({ key, content: text }, i) => {
          const isChosen = selected.includes(key);
          const isRight = correctKeys.includes(key);
          const notes = [isChosen && chosenText, isRight && 'Đáp án đúng'].filter(Boolean);
          return (
            <li key={key} className={isRight ? 'good' : isChosen ? 'wrong' : undefined}>
              <b>{LETTERS[i]}</b><span>{text}</span>{notes.length > 0 && <em>{notes.join(', ')}</em>}
            </li>
          );
        })}
      </ul>
      <SourceNote question={question} />
      {children}
    </article>
  );
}
