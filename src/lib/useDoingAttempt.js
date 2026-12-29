import { useEffect, useState } from 'react';
import { api } from '../api.js';

// Bài chưa nộp của sinh viên, hỏi lại mỗi khi đổi trang. isOn là false thì không hỏi và không hiện.
export function useDoingAttempt(isOn, page) {
  const [doing, setDoing] = useState(null);
  const [round, setRound] = useState(0);

  useEffect(() => {
    if (!isOn) {
      setDoing(null);
      return undefined;
    }
    let isCurrent = true;
    // Lỗi mạng thì giữ thanh cũ, đổi trang sẽ hỏi lại
    api('/me/doing-attempt').then((data) => isCurrent && setDoing(data.attempt), () => {});
    return () => { isCurrent = false; };
  }, [isOn, page, round]);

  return [isOn ? doing : null, () => setRound((n) => n + 1)];
}
