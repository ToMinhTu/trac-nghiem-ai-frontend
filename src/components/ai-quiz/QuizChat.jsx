import { useEffect, useRef, useState } from 'react';
import { FieldError } from '../Feedback.jsx';

const FIRST_REQUESTS = ['Hãy tạo cho tôi 10 câu hỏi môn CNPM', '8 câu trộn mức về chương kiểm thử', '5 câu dễ môn CSDL'];
const NEXT_REQUESTS = ['Khó hơn', 'Thêm 5 câu', 'Đổi câu 1'];

// firstRequest: yêu cầu gửi ngay khi mở trang, ví dụ từ nút "AI tạo 5 câu" của lộ trình học
export function QuizChat({ firstRequest, greeting, messages, hasQuestions, isRunning, onSend }) {
  const [text, setText] = useState('');
  const [sending, setSending] = useState('');
  const [error, setError] = useState('');
  const logRef = useRef(null);
  const inputRef = useRef(null);
  const hasSentFirst = useRef(false);
  const isBusy = isRunning || Boolean(sending);

  useEffect(() => {
    logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [messages.length, sending, isRunning]);

  useEffect(() => {
    if (!firstRequest || hasSentFirst.current) return;
    hasSentFirst.current = true;
    // Đang soạn đề khác thì để sẵn trong ô, chờ người dùng gửi
    if (isRunning) setText(firstRequest);
    else send(firstRequest);
  }, []);

  async function send(content) {
    if (isBusy) return;
    if (!content.trim()) {
      setError('Bạn nhập yêu cầu trước khi gửi nhé.');
      inputRef.current.focus();
      return;
    }
    setError('');
    setSending(content.trim());
    try {
      await onSend(content.trim());
      setText('');
    } catch (err) {
      // Giữ lại chữ đã gõ để gửi lại
      setText(content);
      setError(err.message);
    }
    setSending('');
  }

  return (
    <section className="panel chat" aria-labelledby="chat-title">
      <h2 id="chat-title">Nhắn yêu cầu cho AI</h2>
      <div className="chat-log" role="log" tabIndex={0} aria-label="Tin nhắn" ref={logRef}>
        <p>{greeting}</p>
        {messages.map(({ id, sender, content }) => <p key={id} className={sender === 'user' ? 'mine' : undefined}>{content}</p>)}
        {sending && <p className="mine">{sending}</p>}
        {isBusy && <p>Mình đang xử lý, bạn chờ chút nhé.</p>}
      </div>
      <div className="chips" role="group" aria-label="Câu gợi ý">
        {(hasQuestions ? NEXT_REQUESTS : FIRST_REQUESTS).map((t) => <button type="button" key={t} disabled={isBusy} onClick={() => send(t)}>{t}</button>)}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); send(text); }} noValidate>
        <label>
          Yêu cầu của bạn
          <input ref={inputRef} value={text} maxLength={500} autoComplete="off" onChange={(e) => { setText(e.target.value); setError(''); }} aria-invalid={Boolean(error)} />
        </label>
        <button disabled={isBusy}>Gửi</button>
      </form>
      <FieldError text={error} />
    </section>
  );
}
