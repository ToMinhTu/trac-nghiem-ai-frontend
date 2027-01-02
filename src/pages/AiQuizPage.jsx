import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useOutletContext } from 'react-router';
import { api } from '../api.js';
import { AiLock, AiOut } from '../components/AiLock.jsx';
import { QuizChat } from '../components/ai-quiz/QuizChat.jsx';
import { QuizForm } from '../components/ai-quiz/QuizForm.jsx';
import { QuizResult } from '../components/ai-quiz/QuizResult.jsx';
import { ErrorState, Loading } from '../components/Feedback.jsx';
import { LinkTabs } from '../components/LinkTabs.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { formatDateTime, formatNumber } from '../lib/format.js';
import { useApi } from '../lib/useApi.js';
import { useQuizSession } from '../lib/useQuizSession.js';
import { AI_TABS } from '../menu.js';

export function AiQuizPage({ user }) {
  const quota = useApi('/ai/quota');
  const saved = useApi('/ai/quiz-sessions');
  const isTeacher = user.role === 'teacher';
  // Tải lại số lượt mà lỗi thì vẫn dùng số cũ, không xóa phần đang soạn
  const known = useRef(null);
  if (quota.data) known.current = quota.data;
  const failed = [!known.current && quota, saved].find((x) => x.error);
  const { remaining, limit, lockedBy } = known.current ?? {};
  const isReady = known.current && saved.data;

  return (
    <>
      <PageHeader title="AI tìm trên mạng và tạo đề" description={limit > 0 && !lockedBy && `Hôm nay bạn còn ${remaining}/${limit} lượt AI.`} />
      {isTeacher && <LinkTabs label="Cách sinh câu hỏi" tabs={AI_TABS} />}
      {failed && <ErrorState message={failed.error} onRetry={failed.reload} />}
      {!failed && !isReady && <Loading />}
      {isReady && <AiLock lock={lockedBy} />}
      {isReady && !lockedBy && (
        <>
          {saved.data.mock && <p className="notice">Đang dùng dữ liệu mẫu, chưa tìm trên mạng thật. Câu hỏi do nhóm soạn sẵn theo chủ đề của trang nguồn.</p>}
          <AiOut quota={known.current} />
          <Workspace user={user} saved={saved.data} isOut={remaining === 0} onSettled={quota.reload} />
          {saved.data.quizzes.length > 0 && <MyQuizzes quizzes={saved.data.quizzes} />}
        </>
      )}
    </>
  );
}

const placeOf = ({ level, majorId }) => ({ level, majorId });

// Các ô của biểu mẫu theo một yêu cầu đã gửi, hoặc theo môn gợi ý
function toForm(config, course, user) {
  return {
    // Chỉ lấy bậc và ngành của người dùng khi đủ cả hai, tránh majorId bị thiếu
    place: course ? placeOf(course) : user.level && user.majorId ? placeOf(user) : null,
    courseTermId: course?.id ?? null,
    count: config?.count ?? 10,
    difficulty: config?.difficulty ?? 'mix',
  };
}

function Workspace({ user, saved, isOut, onSettled }) {
  const navigate = useNavigate();
  const { showToast } = useOutletContext();
  const { state } = useLocation();
  const [firstRequest] = useState(state?.request);
  const isTeacher = user.role === 'teacher';
  const resultRef = useRef(null);
  const wasRunning = useRef(false);
  const [form, setForm] = useState(() => ({ ...toForm(saved.current?.config, saved.current?.config.courseTerm ?? saved.suggestedCourse, user), version: 0 }));
  const quiz = useQuizSession(saved.current, {
    // Cho thấy AI hiểu yêu cầu thế nào: các ô ở trên đổi theo
    onRunning: (config) => setForm((old) => ({ ...toForm(config, config.courseTerm, user), version: old.version + 1 })),
    onSettled,
  });
  const { session, isRunning } = quiz;

  // Yêu cầu chỉ gửi một lần, tải lại trang không gửi nữa
  useEffect(() => {
    if (firstRequest) navigate('.', { replace: true, state: null, preventScrollReset: true });
  }, []);

  // Trên điện thoại bộ đề nằm dưới khung chat, soạn xong thì cuộn tới
  useEffect(() => {
    if (wasRunning.current && !isRunning && window.innerWidth <= 900) resultRef.current.scrollIntoView({ block: 'start' });
    wasRunning.current = isRunning;
  }, [isRunning]);

  async function openSaved(result) {
    if (isTeacher) {
      const { draft } = result;
      showToast(`Đã lưu ${draft.questions.length} câu vào ngân hàng. Bạn đặt tên rồi lưu bộ đề.`);
      navigate('/sets/new', { state: { draft } });
      return;
    }
    const { id } = await api('/attempts', { method: 'POST', body: { assignmentId: result.assignmentId } });
    navigate(`/attempts/${id}`);
  }

  return (
    <>
      <QuizForm form={form} onChange={(change) => setForm((old) => ({ ...old, ...change }))} disabled={isRunning || isOut} onSend={quiz.send} />
      <div className="quiz-side">
        <QuizChat
          firstRequest={firstRequest}
          greeting={`Chào ${user.fullName}. Bạn chọn môn ở trên rồi bấm Tạo đề, hoặc nhắn yêu cầu cho mình ở đây.`}
          messages={session?.messages ?? []}
          hasQuestions={Boolean(session?.questions?.length)}
          isRunning={isRunning}
          onSend={(content) => quiz.send({ content, courseTermId: form.courseTermId })}
        />
        <section ref={resultRef} aria-label="Bộ đề">
          <QuizResult quiz={quiz} isTeacher={isTeacher} onSave={openSaved} showToast={showToast} />
        </section>
      </div>
    </>
  );
}

function MyQuizzes({ quizzes }) {
  return (
    <>
      <h2>Đề AI bạn đã tạo</h2>
      <ul className="list">
        {quizzes.map(({ id, title, questionCount, durationMinutes, opensAt, bestScore, doingAttemptId }) => (
          <li key={id}>
            <div className="grow"><strong>{title}</strong><small>{questionCount} câu, {durationMinutes} phút, tạo lúc {formatDateTime(opensAt)}</small></div>
            {bestScore !== null && <strong>{formatNumber(bestScore)} điểm</strong>}
            <Link className="button secondary" to={`/tests/${id}`}>{doingAttemptId ? 'Làm tiếp' : bestScore !== null ? 'Làm lại' : 'Mở đề'}</Link>
          </li>
        ))}
      </ul>
    </>
  );
}
