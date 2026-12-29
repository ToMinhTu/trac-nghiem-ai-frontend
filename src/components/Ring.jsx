// Vòng tròn phần trăm. tone: good, pass, weak hoặc trống là màu chủ đạo.
export function Ring({ percent, label, tone = '' }) {
  return (
    <span className={`ring ${tone}`} role="img" aria-label={`${label}: ${percent}%`}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="42" />
        {percent > 0 && <circle className="ring-value" cx="50" cy="50" r="42" pathLength="100" style={{ '--part': percent }} />}
      </svg>
      <b aria-hidden="true">{percent}%</b>
    </span>
  );
}
