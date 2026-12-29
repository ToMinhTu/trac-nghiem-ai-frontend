// Một dòng của biểu đồ ngang: tên, thanh dài theo value/max, và chữ ghi số
export function Bar({ label, value, max, text, tone }) {
  return (
    <div className="bar">
      <span>{label}</span>
      <i aria-hidden="true"><b className={tone} style={{ width: `${max ? (value / max) * 100 : 0}%` }} /></i>
      <span>{text}</span>
    </div>
  );
}
