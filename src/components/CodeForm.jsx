import { useNavigate } from 'react-router';
import { api } from '../api.js';
import { cleanCode } from '../lib/code.js';
import { failFields, useSubmit } from '../lib/useSubmit.js';
import { FieldError } from './Feedback.jsx';

// Mã ôn tập mở danh sách đề công khai của một giáo viên. Bài kiểm tra không có mã, sinh viên mở trong lớp.
export function CodeForm({ label, button, secondary }) {
  const navigate = useNavigate();
  const { submit, loading, error, fields } = useSubmit(async (form) => {
    const code = cleanCode(form.code);
    failFields({ code: code ? '' : 'Bạn hãy nhập mã.' });
    try {
      await api(`/practice-codes/${encodeURIComponent(code)}`);
      navigate(`/public-sets?code=${encodeURIComponent(code)}`);
    } catch (err) {
      failFields({ code: err.message });
    }
  });
  const problem = fields.code || error;

  return (
    <form className="code-form" noValidate onSubmit={submit}>
      <label>
        {label}
        <input className="code" name="code" maxLength={20} autoComplete="off" autoCapitalize="characters" spellCheck={false} aria-invalid={Boolean(problem)} />
        <FieldError text={problem} />
      </label>
      <button className={secondary ? 'secondary' : undefined} disabled={loading}>{loading ? 'Đang tìm...' : button}</button>
    </form>
  );
}
