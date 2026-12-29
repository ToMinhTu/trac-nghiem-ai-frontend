import { Link } from 'react-router';

// items: [số, chữ, đường dẫn]. Không có đường dẫn thì là ô chỉ để xem.
export function StatCards({ items }) {
  return (
    <div className="stats">
      {items.map(([number, text, to]) => {
        const content = <><span className="number">{number}</span><span>{text}</span></>;
        return to ? <Link key={text} to={to}>{content}</Link> : <div key={text}>{content}</div>;
      })}
    </div>
  );
}
