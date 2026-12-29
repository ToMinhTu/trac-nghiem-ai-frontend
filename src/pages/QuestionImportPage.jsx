import { useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router';
import { api, download } from '../api.js';
import { DataTable } from '../components/DataTable.jsx';
import { FieldError, Loading } from '../components/Feedback.jsx';
import { PageHeader } from '../components/PageHeader.jsx';

const COLUMNS = [
  { key: 'row', title: 'Dòng', render: (r) => r.row },
  { key: 'content', title: 'Câu hỏi', render: (r) => r.content || '(trống)' },
  { key: 'answer', title: 'Đáp án', render: (r) => r.answer || '(trống)' },
  { key: 'status', title: 'Trạng thái', render: (r) => <RowStatus {...r} /> },
];

function RowStatus({ status, message }) {
  if (status === 'error') return <span className="error">{message}</span>;
  return <span className={`tag ${status === 'ok' ? 'tag-open' : ''}`}>{status === 'ok' ? 'Hợp lệ' : 'Trùng câu đã có'}</span>;
}

function formOf(file, fields = {}) {
  const form = new FormData();
  form.append('file', file);
  Object.entries(fields).forEach(([key, value]) => form.append(key, value));
  return form;
}

export function QuestionImportPage() {
  const navigate = useNavigate();
  const { showToast } = useOutletContext();
  const [file, setFile] = useState(null);
  const [rows, setRows] = useState(null);
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const count = (status) => rows.filter((r) => r.status === status).length;
  const errorCount = rows ? count('error') : 0;
  const duplicateCount = rows ? count('duplicate') : 0;
  const saveCount = rows ? count('ok') + (skipDuplicates ? 0 : duplicateCount) : 0;

  async function run(action) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  }

  function choose(event) {
    const [chosen] = event.target.files;
    // Để chọn lại đúng tệp này sau khi sửa
    event.target.value = '';
    if (!chosen) return;
    setRows(null);
    setFile(chosen);
    run(async () => {
      if (!/\.xlsx$/i.test(chosen.name)) throw new Error('Chỉ nhận tệp XLSX theo mẫu.');
      if (chosen.size > 5 * 1024 * 1024) throw new Error('Tệp lớn quá 5 MB.');
      setRows((await api('/questions/import/preview', { method: 'POST', body: formOf(chosen) })).rows);
    });
  }

  const save = () =>
    run(async () => {
      const { savedCount, skippedCount } = await api('/questions/import', { method: 'POST', body: formOf(file, { skipDuplicates }) });
      showToast(`Đã nhập ${savedCount} câu${skippedCount ? `, bỏ qua ${skippedCount} câu trùng` : ''}`);
      navigate('/questions');
    });

  return (
    <>
      <PageHeader title="Nhập câu hỏi từ Excel" description="Tệp XLSX theo mẫu, tối đa 5 MB và 500 dòng.">
        <button type="button" className="secondary" onClick={() => run(() => download('/questions/template'))}>Tải tệp mẫu</button>
      </PageHeader>
      <div className="panel">
        <label>
          Chọn tệp
          <input type="file" accept=".xlsx" disabled={busy} onChange={choose} />
        </label>
        <p className="muted">Tên môn phải có sẵn. Chủ đề chưa có sẽ được tạo mới. Đáp án đúng ghi bằng chữ cái, ví dụ B hoặc A, C.</p>
      </div>
      <FieldError text={error} />
      {busy && !rows && <Loading text="Đang đọc tệp..." />}
      {rows && (
        <>
          <h2>Xem trước {file.name}</h2>
          {errorCount > 0 && (
            <div className="problem" role="alert"><strong>{errorCount} dòng bị lỗi.</strong> Sửa tệp rồi tải lên lại. Chưa có câu nào được lưu.</div>
          )}
          <DataTable columns={COLUMNS} rows={rows} rowKey={(r) => r.row} stack />
          {duplicateCount > 0 && (
            <label className="check">
              <input type="checkbox" checked={skipDuplicates} onChange={(e) => setSkipDuplicates(e.target.checked)} />
              Bỏ qua {duplicateCount} dòng trùng
            </label>
          )}
          <div className="actions">
            <button type="button" disabled={busy || errorCount > 0 || saveCount === 0} onClick={save}>{busy ? 'Đang nhập...' : `Nhập ${saveCount} câu hỏi`}</button>
            <Link className="button secondary" to="/questions">Về ngân hàng</Link>
          </div>
        </>
      )}
    </>
  );
}
