import { useState } from 'react';
import { api } from '../../api.js';
import { DIFFICULTY, QUESTION_TYPE } from '../../labels.js';
import { failFields, useSubmit } from '../../lib/useSubmit.js';
import { FieldError } from '../Feedback.jsx';
import { SelectField } from '../SelectField.jsx';

const SOURCES = [['text', 'Dán văn bản'], ['file', 'Tải tệp PDF, DOCX']];

function checkSettings({ text, count, subjectId }) {
  const length = text.trim().length;
  return {
    text: length < 100 ? 'Nội dung cần ít nhất 100 ký tự.' : length > 30000 ? 'Nội dung dài quá 30.000 ký tự, bạn chọn ngắn lại.' : '',
    count: Number.isInteger(Number(count)) && count >= 5 && count <= 20 ? '' : 'Chọn từ 5 đến 20 câu.',
    subjectId: subjectId ? '' : 'Bạn hãy chọn môn học.',
  };
}

// settings nằm ở trang ngoài nên AI lỗi thì tài liệu và cài đặt vẫn còn.
export function GenerateForm({ settings, onChange, subjects, disabled, onGenerate }) {
  const { source, text, subjectId, count, type, difficulty } = settings;
  const [reading, setReading] = useState(false);
  const [fileError, setFileError] = useState('');
  const { submit, loading, error, fields } = useSubmit(async () => {
    failFields(checkSettings(settings));
    await onGenerate();
  });

  async function readFile(event) {
    const [file] = event.target.files;
    event.target.value = '';
    if (!file) return;
    if (!/\.(pdf|docx)$/i.test(file.name)) return setFileError('Chỉ nhận tệp PDF hoặc DOCX.');
    if (file.size > 10 * 1024 * 1024) return setFileError('Tệp lớn quá 10 MB.');
    setFileError('');
    setReading(true);
    const body = new FormData();
    body.append('file', file);
    try {
      onChange({ text: (await api('/documents', { method: 'POST', body })).text });
    } catch (err) {
      setFileError(err.message);
    }
    setReading(false);
  }

  return (
    <form onSubmit={submit} noValidate>
      <fieldset>
        <legend>Tài liệu</legend>
        <div className="inline-choices">
          {SOURCES.map(([key, name]) => (
            <label className="check" key={key}>
              <input type="radio" name="source" checked={source === key} onChange={() => onChange({ source: key })} />
              {name}
            </label>
          ))}
        </div>
      </fieldset>
      {source === 'file' && (
        <label>
          Chọn tệp, tối đa 10 MB
          <input type="file" accept=".pdf,.docx" disabled={reading} onChange={readFile} />
          <FieldError text={fileError} />
          {reading && <small role="status">Đang đọc tệp...</small>}
        </label>
      )}
      <label>
        {source === 'file' ? 'Phần chữ đọc được, giữ lại đoạn cần dùng' : 'Nội dung, 100 đến 30.000 ký tự'}
        <textarea className="long-text" value={text} onChange={(e) => onChange({ text: e.target.value })} aria-invalid={Boolean(fields.text)} />
        <small>{text.trim().length.toLocaleString('vi-VN')} ký tự. Không dán dữ liệu cá nhân. Nội dung sẽ được gửi đến Gemini.</small>
        <FieldError text={fields.text} />
      </label>
      <div className="row">
        <SelectField label="Môn học" value={subjectId} onChange={(id) => onChange({ subjectId: Number(id) })} options={subjects.map((s) => [s.id, s.name])} error={fields.subjectId} />
        <label>
          Số câu, 5 đến 20
          <input type="number" min={5} max={20} value={count} onChange={(e) => onChange({ count: e.target.value })} aria-invalid={Boolean(fields.count)} />
          <FieldError text={fields.count} />
        </label>
        <SelectField label="Loại câu" value={type} onChange={(value) => onChange({ type: value })} options={Object.entries(QUESTION_TYPE)} />
        <SelectField label="Độ khó" value={difficulty} onChange={(value) => onChange({ difficulty: value })} options={Object.entries(DIFFICULTY)} />
      </div>
      <FieldError text={error} />
      <div className="actions">
        <button disabled={loading || reading || disabled}>Sinh câu hỏi</button>
      </div>
    </form>
  );
}
