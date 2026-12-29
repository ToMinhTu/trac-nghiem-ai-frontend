import { Link } from 'react-router';

// topic: chương hay sai nhất của môn đang học, trống thì không hiện gì
export const WeakTopicBox = ({ topic }) => topic && (
  <section className="banner">
    <div>
      <h2>Bạn hay sai ở phần {topic.name}</h2>
      <p>Sai {topic.total - topic.correct}/{topic.total} câu{topic.position && ` của chương ${topic.position}`}, môn {topic.subjectName}.</p>
    </div>
    <Link className="button" to={`/learning-path?subjectId=${topic.subjectId}`}>Xem lộ trình học</Link>
  </section>
);
