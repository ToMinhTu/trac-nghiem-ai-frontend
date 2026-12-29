import { DIFFICULTY, QUESTION_TYPE } from '../../labels.js';
import { diffWords } from '../../lib/diff.js';
import { answerLetters, changedParts, LETTERS } from '../../lib/question.js';
import { Answers, QuestionImage } from '../questions/QuestionView.jsx';

// Một câu đầy đủ: nội dung, ảnh, đáp án, lời giải
export function FullQuestion({ question, isRemoved }) {
  return (
    <>
      <p className="question-text">{isRemoved ? <del>{question.content}</del> : question.content}</p>
      <QuestionImage url={question.imageUrl} />
      <Answers options={question.options} />
      {question.explanation && <p className="muted explanation">Lời giải: {question.explanation}</p>}
    </>
  );
}

const infoText = (q) => `${q.topicName}, ${DIFFICULTY[q.difficulty].toLowerCase()}, ${QUESTION_TYPE[q.type].toLowerCase()}`;

// Một bên của phần so sánh. side: 'before' gạch ngang phần bỏ đi, 'after' tô nền phần thêm vào.
function Side({ title, side, oldQuestion, newQuestion }) {
  const Mark = side === 'before' ? 'del' : 'ins';
  const question = side === 'before' ? oldQuestion : newQuestion;
  const words = (a, b) => diffWords(a, b)[side].map(({ text, isChanged }, i) => (isChanged ? <Mark key={i}>{text}</Mark> : text));
  const whole = (read) => (read(oldQuestion) === read(newQuestion) ? read(question) : <Mark>{read(question)}</Mark>);
  return (
    <section>
      <h3>{title}</h3>
      <p className="question-text">{words(oldQuestion.content, newQuestion.content)}</p>
      <QuestionImage url={question.imageUrl} />
      <ul className="answers">
        {question.options.map((_, i) => (
          <li key={i}>{LETTERS[i]}. {words(oldQuestion.options[i]?.content, newQuestion.options[i]?.content)}</li>
        ))}
      </ul>
      <p>Đáp án: {whole(answerLetters)}</p>
      {question.explanation && <p className="muted explanation">Lời giải: {words(oldQuestion.explanation, newQuestion.explanation)}</p>}
      <p className="muted">{whole(infoText)}</p>
    </section>
  );
}

// change: { type: 'add' | 'edit' | 'delete', oldQuestion, newQuestion }
export function ChangeDiff({ change }) {
  const { type, oldQuestion, newQuestion } = change;
  if (type !== 'edit') return <FullQuestion question={newQuestion ?? oldQuestion} isRemoved={type === 'delete'} />;
  return (
    <>
      <p><strong>Đã đổi:</strong> {changedParts(oldQuestion, newQuestion).join(', ')}</p>
      <div className="compare">
        <Side title="Trước khi sửa" side="before" oldQuestion={oldQuestion} newQuestion={newQuestion} />
        <Side title="Sau khi sửa" side="after" oldQuestion={oldQuestion} newQuestion={newQuestion} />
      </div>
    </>
  );
}
