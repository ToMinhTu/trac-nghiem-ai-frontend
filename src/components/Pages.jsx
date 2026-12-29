// Nút chuyển trang của danh sách dài. Chỉ có một trang thì không hiện.
export const Pages = ({ label, page, pageCount, onChange }) => pageCount > 1 && (
  <nav className="pages" aria-label={label}>
    <button type="button" className="secondary" disabled={page === 1} onClick={() => onChange(page - 1)}>Trang trước</button>
    <span>Trang {page}/{pageCount}</span>
    <button type="button" className="secondary" disabled={page === pageCount} onClick={() => onChange(page + 1)}>Trang sau</button>
  </nav>
);
