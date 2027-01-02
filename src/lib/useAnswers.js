import { useEffect, useRef, useState } from 'react';
import { getPending, keepPending, sendPending } from './pendingAnswers.js';

const RETRY_MS = 5000;

// Đáp án của lượt đang làm. Chọn là giữ trên máy rồi gửi ngay, gửi lỗi thì tự gửi lại khi có mạng.
// state: 'saved' | 'saving' | 'offline' | 'failed'. waitingIds là các câu chưa gửi được.
// onSaved nhận số giây còn lại, onClosed được gọi khi máy chủ báo lượt đã kết thúc.
export function useAnswers(attempt, { isStopped, onSaved, onClosed }) {
  const { id } = attempt;
  const [answers, setAnswers] = useState(() =>
    Object.fromEntries(attempt.questions.map((q) => [q.versionQuestionId, { selected: q.selected, isFlagged: q.isFlagged }]))
  );
  const [state, setState] = useState(navigator.onLine ? 'saved' : 'offline');
  const [savedAt, setSavedAt] = useState(null);
  const [waitingIds, setWaitingIds] = useState([]);
  const latest = useRef(answers);
  const sending = useRef(null);
  const isWaiting = state === 'offline' || state === 'failed';
  const showWaiting = () => setWaitingIds(getPending(id).map((x) => x.questionId));

  async function sendAll() {
    // Đang báo lỗi thì giữ nguyên lời báo cho đến khi gửi được
    setState((old) => (old === 'saved' ? 'saving' : old));
    try {
      await sendPending(id, (remainingSeconds) => {
        setSavedAt(new Date());
        showWaiting();
        onSaved(remainingSeconds);
      });
      showWaiting();
      setState(navigator.onLine ? 'saved' : 'offline');
    } catch (err) {
      if (err.status !== 409) setState(err.status ? 'failed' : 'offline');
      showWaiting();
      throw err;
    }
  }

  // Các lần gửi chạy nối tiếp nên lựa chọn cũ không ghi đè lựa chọn mới
  function save() {
    sending.current ??= sendAll().finally(() => { sending.current = null; });
    return sending.current;
  }

  const saveQuietly = () => save().catch((err) => err.status === 409 && onClosed());

  function change(questionId, part) {
    latest.current = { ...latest.current, [questionId]: { ...latest.current[questionId], ...part } };
    setAnswers(latest.current);
    keepPending(id, { questionId, ...latest.current[questionId], isChosen: 'selected' in part });
    if (isWaiting) showWaiting();
    saveQuietly();
  }

  useEffect(() => {
    const goOffline = () => setState('offline');
    window.addEventListener('offline', goOffline);
    return () => window.removeEventListener('offline', goOffline);
  }, []);

  useEffect(() => {
    if (!isWaiting || isStopped) return undefined;
    const timer = setInterval(() => navigator.onLine && saveQuietly(), RETRY_MS);
    window.addEventListener('online', saveQuietly);
    return () => {
      clearInterval(timer);
      window.removeEventListener('online', saveQuietly);
    };
  }, [isWaiting, isStopped]);

  return { answers, change, save, state, savedAt, waitingIds };
}
