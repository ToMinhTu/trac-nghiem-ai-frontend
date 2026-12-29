// Một dòng: tên, số và thanh phần trăm. tone như ở Ring.
export function LevelBar({ name, text, percent, tone = '' }) {
  return (
    <li className="level-bar">
      <span>{name}</span>
      <b>{text}</b>
      <i aria-hidden="true"><u className={tone} style={{ width: `${percent}%` }} /></i>
    </li>
  );
}
