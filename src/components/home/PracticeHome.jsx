import { Link } from 'react-router';
import { termText } from '../../lib/courseText.js';
import { formatNumber, percent } from '../../lib/format.js';
import { CodeForm } from '../CodeForm.jsx';
import { ProgressBar } from '../ProgressBar.jsx';
import { StatCards } from '../StatCards.jsx';
import { NoClassBox } from './NoClassBox.jsx';
import { SubjectCards } from '../SubjectCards.jsx';
import { WeakTopicBox } from './WeakTopicBox.jsx';

// Việc nên làm tiếp: bài đang dở, tài liệu, đề ôn, hoặc xem lại môn đã xong
function nextStep({ doing, nextItem, course }) {
  if (doing) return { title: `Bạn đang làm dở: ${doing.title}`, button: 'Làm tiếp', to: `/attempts/${doing.attemptId}` };
  if (nextItem) {
    const term = termText(nextItem).toLowerCase();
    const isSet = nextItem.type === 'set';
    return {
      title: nextItem.title,
      text: `${isSet ? 'Đề ôn' : 'Bài'} tiếp theo của môn ${course.subjectName}, ${term}`,
      button: isSet ? 'Làm đề' : 'Học tiếp',
      to: isSet ? `/tests/${nextItem.id}` : `/materials/${nextItem.id}`,
    };
  }
  if (course) return { title: `Bạn đã học xong môn ${course.subjectName}`, button: 'Xem lại', to: `/course-terms/${course.courseTermId}` };
  return {
    title: 'Ngành của bạn chưa có tài liệu',
    text: 'Trong lúc chờ, bạn xem được tài liệu của ngành khác.',
    button: 'Mở tất cả tài liệu ôn',
    to: '/library',
  };
}

export function PracticeHome({ data, user, functions }) {
  const { course, lastResult } = data;
  const step = nextStep(data);
  return (
    <>
      <section className="hero">
        <div>
          <h2>{step.title}</h2>
          {step.text && <p>{step.text}</p>}
          <Link className="button" to={step.to}>{step.button}</Link>
        </div>
        {course && (
          <div>
            <p><span className="number">{percent(course)}%</span><br />môn {course.subjectName}, xong {course.done}/{course.total} mục</p>
            <ProgressBar label={`Tiến độ ${course.subjectName}`} done={course.done} total={course.total} />
          </div>
        )}
      </section>
      <StatCards
        items={[
          lastResult
            ? [formatNumber(lastResult.score), `điểm gần nhất: ${lastResult.title}`, `/attempts/${lastResult.attemptId}`]
            : ['-', 'chưa có điểm', '/history'],
          [data.wrongCount, 'câu sai cần luyện lại', '/review-wrong'],
          [data.doneCount, 'bài đã làm', '/history'],
          [data.waitingTestCount, 'bài kiểm tra đang chờ', '/tests'],
        ]}
      />
      <NoClassBox data={data} />
      <WeakTopicBox topic={data.weakTopic} />
      {functions}
      <div className="section-head">
        <h2>Môn năm {user.studyYear} của ngành</h2>
        <Link to="/subjects">Xem cả ngành</Link>
      </div>
      <SubjectCards subjects={data.subjects} studyYear={user.studyYear} />
      <section className="banner">
        <div>
          <h2>Muốn học trước hoặc ôn lại?</h2>
          <p>Mục này có tài liệu và đề ôn của mọi ngành và học kì.</p>
        </div>
        <Link className="button" to="/library">Tất cả tài liệu ôn</Link>
      </section>
      <div className="panel"><CodeForm label="Mã ôn tập giáo viên gửi cho bạn" button="Xem đề" secondary /></div>
    </>
  );
}
