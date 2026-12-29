import { useState } from 'react';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { newId } from './newId.js';

// const [dialog, ask] = useConfirm();
// ask({ title, text, button, onConfirm }) mở hộp thoại, đặt {dialog} trong trang.
// onConfirm có thể gọi ask lần nữa để hỏi tiếp.
export function useConfirm() {
  const [question, setQuestion] = useState(null);
  const ask = (next) => setQuestion({ ...next, id: newId() });
  const close = (id) => setQuestion((current) => (current?.id === id ? null : current));
  return [question && <ConfirmDialog key={question.id} {...question} onClose={() => close(question.id)} />, ask];
}
