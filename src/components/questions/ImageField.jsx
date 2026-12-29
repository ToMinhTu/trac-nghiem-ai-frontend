import { useState } from 'react';
import { api } from '../../api.js';
import { FieldError } from '../Feedback.jsx';
import { QuestionImage } from './QuestionView.jsx';

export function ImageField({ url, onChange }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function upload(event) {
    const [file] = event.target.files;
    event.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png'].includes(file.type)) return setError('Chỉ nhận ảnh JPG hoặc PNG.');
    if (file.size > 2 * 1024 * 1024) return setError('Ảnh lớn quá 2 MB.');
    setError('');
    setLoading(true);
    const body = new FormData();
    body.append('file', file);
    try {
      onChange((await api('/questions/images', { method: 'POST', body })).imageUrl);
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  }

  return (
    <>
      <label>
        Ảnh minh họa, không bắt buộc (JPG hoặc PNG, tối đa 2 MB)
        <input type="file" accept="image/jpeg,image/png" disabled={loading} onChange={upload} />
        <FieldError text={error} />
        {loading && <small role="status">Đang tải ảnh lên...</small>}
      </label>
      {url && (
        <div className="field-block">
          <QuestionImage url={url} />
          <button type="button" className="danger" onClick={() => onChange(null)}>Bỏ ảnh</button>
        </div>
      )}
    </>
  );
}
