import { DIFFICULTY, QUESTION_TYPE } from '../../labels.js';
import { Answers, QuestionImage, SourceNote } from '../questions/QuestionView.jsx';

// Các câu của một đề công khai. Máy chủ không gửi đáp án khi sinh viên chưa nộp lượt nào.
export function SetQuestions({ set }) {
  return (
    <>
      {!set.answersVisible && <p className="notice">Đáp án hiện sau khi bạn nộp ít nhất một lượt.</p>}
      <ol className="list question-list">
        {set.questions.map((q, i) => (
          <li key={q.id}>
            <strong>Câu {i + 1}. {q.content}</strong>
            <QuestionImage url={q.imageUrl} />
            <Answers options={q.options} />
            {q.explanation && <p className="muted explanation">Lời giải: {q.explanation}</p>}
            <SourceNote question={q} />
            <small>{q.topicName}, {DIFFICULTY[q.difficulty].toLowerCase()}, {QUESTION_TYPE[q.type].toLowerCase()}</small>
          </li>
        ))}
      </ol>
    </>
  );
}
