// Phiếu trả lời. Trên điện thoại thu gọn thành một nút.
// items: [{ id, isDone, isFlagged, isWaiting }]. isWaiting là chưa gửi được lên máy chủ.
export function AnswerSheet({ items, current, isOpen, onToggle, onPick }) {
  const doneCount = items.filter((item) => item.isDone).length;
  return (
    <>
      <button type="button" className="secondary sheet-toggle" aria-expanded={isOpen} onClick={onToggle}>
        Bảng số câu, đã làm {doneCount}/{items.length}
      </button>
      <div className={isOpen ? 'sheet-body open' : 'sheet-body'}>
        <h2>Phiếu trả lời</h2>
        <div className="sheet">
          {items.map(({ id, isDone, isFlagged, isWaiting }, i) => (
            <button
              type="button"
              key={id}
              className={[isDone && 'done', isFlagged && 'flagged', isWaiting && 'waiting'].filter(Boolean).join(' ')}
              aria-current={i === current ? 'true' : undefined}
              aria-label={`Câu ${i + 1}, ${isDone ? 'đã làm' : 'chưa làm'}${isWaiting ? ', chưa gửi' : ''}${isFlagged ? ', cần xem lại' : ''}`}
              onClick={() => onPick(i)}
            >
              {i + 1}
            </button>
          ))}
        </div>
        <p className="muted">Ô tô kín là đã làm, viền vàng là cần xem lại{items.some((item) => item.isWaiting) && ', viền đứt là chưa gửi'}.</p>
      </div>
    </>
  );
}
