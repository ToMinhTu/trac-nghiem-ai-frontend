import { formatDateTime, formatNumber } from '../lib/format.js';

// Biểu đồ cột. items: [{ key, value, height (0 đến 100), caption }]
export function ColumnChart({ label, items }) {
  return (
    <ol className="score-chart" aria-label={label}>
      {items.map(({ key, value, height, caption }) => (
        <li key={key}>
          <div><b>{value}</b><i style={{ height: `${height * 0.8}%` }} /></div>
          <small>{caption}</small>
        </li>
      ))}
    </ol>
  );
}

// Mỗi lượt làm một cột, theo thang 10
export const scoreColumns = (scores) =>
  scores.map(({ attemptId, score, submittedAt }) => ({ key: attemptId, value: formatNumber(score), height: score * 10, caption: formatDateTime(submittedAt).slice(-5) }));
