import { useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { api } from '../api.js';

// Bắt đầu một lượt làm. Còn lượt chưa nộp thì máy chủ trả lại đúng lượt đó.
export function useStartAttempt(assignmentId) {
  const navigate = useNavigate();
  const busy = useRef(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');

  async function start() {
    if (busy.current) return;
    busy.current = true;
    setStarting(true);
    setError('');
    try {
      const { id } = await api('/attempts', { method: 'POST', body: { assignmentId } });
      navigate(`/attempts/${id}`);
    } catch (err) {
      setError(err.message);
    }
    busy.current = false;
    setStarting(false);
  }

  return { start, starting, error };
}
