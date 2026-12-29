import { useEffect, useRef, useState } from 'react';
import { api } from '../api.js';

const POLL_MS = 500;

// Một đề AI đang soạn. Máy chủ soạn theo ba bước nên trang hỏi lại đến khi xong.
// onRunning(config) chạy khi AI bắt đầu soạn, onSettled() chạy khi soạn xong hoặc có lỗi.
export function useQuizSession(saved, { onRunning, onSettled }) {
  const [session, setSession] = useState(saved);
  const [pollError, setPollError] = useState('');
  const queue = useRef(Promise.resolve());
  const latest = useRef(0);
  const isRunning = session?.status === 'running';

  useEffect(() => {
    if (!isRunning || pollError) return undefined;
    let isCurrent = true;
    const timer = setTimeout(async () => {
      try {
        const next = await api(`/ai/quiz-sessions/${session.id}`);
        if (!isCurrent) return;
        setSession(next);
        if (next.status !== 'running') onSettled();
      } catch (err) {
        if (isCurrent) setPollError(err.message);
      }
    }, POLL_MS);
    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [session, pollError]);

  // Gửi lần lượt từng yêu cầu. Chỉ nhận kết quả của yêu cầu cuối, để bấm nhanh nhiều câu không bị nhảy về trạng thái cũ.
  function request(path, options) {
    const round = ++latest.current;
    const run = async () => {
      try {
        const next = await api(path, options);
        if (round === latest.current) setSession(next);
        return next;
      } catch (err) {
        onSettled();
        // Lấy lại đề thật trên máy chủ, vì trang có thể đã đổi trước khi gửi
        if (session && round === latest.current) await api(`/ai/quiz-sessions/${session.id}`).then(setSession, () => {});
        throw err;
      }
    };
    const result = queue.current.then(run);
    queue.current = result.catch(() => {});
    return result;
  }

  // body: { content } từ khung chat, hoặc các ô của biểu mẫu
  async function send(body) {
    const path = session ? `/ai/quiz-sessions/${session.id}/messages` : '/ai/quiz-sessions';
    const next = await request(path, { method: 'POST', body });
    if (next.status === 'running') onRunning(next.config);
    else onSettled();
  }

  const questionPath = (id) => `/ai/quiz-sessions/${session.id}/questions/${id}`;
  return {
    session,
    isRunning,
    pollError,
    retryPoll: () => setPollError(''),
    send,
    // Đề ôn bù: tạo một phiên mới, các bước sau dùng chung
    start: (path, body) => request(path, { method: 'POST', body }),
    update: (body) => request(`/ai/quiz-sessions/${session.id}`, { method: 'PATCH', body }),
    approve(id, isApproved) {
      setSession((old) => ({ ...old, questions: old.questions.map((q) => (q.id === id ? { ...q, isApproved } : q)) }));
      return request(questionPath(id), { method: 'PATCH', body: { isApproved } });
    },
    async replace(id) {
      await request(questionPath(id), { method: 'PATCH', body: { replace: true } });
      onSettled();
    },
    remove: (id) => request(questionPath(id), { method: 'DELETE' }),
    // Chờ các yêu cầu trước xong rồi mới lưu
    save: async () => {
      await queue.current;
      return api(`/ai/quiz-sessions/${session.id}/save`, { method: 'POST' });
    },
  };
}
