import { useRef, useState } from 'react';

// Gửi biểu mẫu: chặn bấm hai lần, giữ lỗi chung và lỗi của từng ô.
export function useSubmit(send) {
  const busy = useRef(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fields, setFields] = useState({});

  async function submit(event) {
    event.preventDefault();
    if (busy.current) return;
    const element = event.currentTarget;
    const form = Object.fromEntries(new FormData(element));
    busy.current = true;
    setLoading(true);
    setError('');
    setFields({});
    try {
      await send(form);
    } catch (err) {
      const fieldErrors = err.fields ?? {};
      setFields(fieldErrors);
      if (Object.keys(fieldErrors).length === 0) setError(err.message);
      // Sửa ô nào thì lỗi của ô đó biến mất. Chờ một nhịp để onChange của ô chạy trước, nếu không chữ vừa gõ bị mất.
      element.oninput = ({ target: { name } }) =>
        setTimeout(() => setFields((old) => (old[name] ? { ...old, [name]: '' } : old)));
      // Đưa con trỏ về ô sai đầu tiên, sau khi lỗi đã hiện
      setTimeout(() => element.querySelector('[aria-invalid="true"]')?.focus());
    }
    busy.current = false;
    setLoading(false);
  }

  return { submit, loading, error, fields };
}

export function failFields(fields) {
  const found = Object.entries(fields).filter(([, message]) => message);
  if (found.length) throw Object.assign(new Error(found[0][1]), { fields: Object.fromEntries(found) });
}

export const emailError = (email) => (/^\S+@\S+\.\S+$/.test(email.trim()) ? '' : 'Email chưa đúng.');

export function passwordError(password) {
  if (password.length < 8) return 'Mật khẩu cần ít nhất 8 ký tự.';
  // bcrypt ở backend chỉ dùng 72 byte đầu
  if (new TextEncoder().encode(password).length > 72) return 'Mật khẩu quá dài.';
  return '';
}
