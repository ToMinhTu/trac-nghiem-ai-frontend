import { useEffect, useRef, useState } from 'react';
import { useOutletContext } from 'react-router';
import { download } from '../api.js';
import { cleanFileName, MAX_FILE_NAME, savedFileName, saveFileName } from '../lib/fileName.js';
import { useSubmit } from '../lib/useSubmit.js';
import { FieldError } from './Feedback.jsx';

// Hỏi tên tệp rồi tải. table: khóa để nhớ tên cho lần sau, name: tên gợi ý, path: API trả về tệp.
export function ExcelButton({ table, name, path }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <button type="button" className="secondary" onClick={() => setIsOpen(true)}>Tải Excel</button>
      {isOpen && <ExcelDialog table={table} name={cleanFileName(name)} path={path} onClose={() => setIsOpen(false)} />}
    </>
  );
}

function ExcelDialog({ table, name, path, onClose }) {
  const { showToast } = useOutletContext();
  const ref = useRef(null);
  const inputRef = useRef(null);
  const { submit, loading, error } = useSubmit(async (form) => {
    const fileName = cleanFileName(form.fileName) || name;
    const saved = await download(`${path}?fileName=${encodeURIComponent(fileName)}`);
    saveFileName(table, fileName);
    showToast(`Đã tải ${saved}`);
    ref.current?.close();
  });

  useEffect(() => {
    ref.current.showModal();
    inputRef.current.select();
  }, []);

  return (
    <dialog ref={ref} aria-label="Tải tệp Excel" onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <h2>Tải tệp Excel</h2>
        <label>
          Tên tệp
          <span className="file-name"><input ref={inputRef} name="fileName" maxLength={MAX_FILE_NAME} autoComplete="off" defaultValue={savedFileName(table) ?? name} /><b>.xlsx</b></span>
        </label>
        <p className="muted">Bạn sửa tên trước khi tải được. Lần sau bảng này dùng lại tên vừa đặt.</p>
        <FieldError text={error} />
        <div className="actions">
          <button disabled={loading}>{loading ? 'Đang tải...' : 'Tải về'}</button>
          <button type="button" className="secondary" onClick={() => ref.current.close()}>Quay lại</button>
        </div>
      </form>
    </dialog>
  );
}
