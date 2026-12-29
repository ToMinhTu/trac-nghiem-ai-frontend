import { currentSeason } from '../lib/theme.js';

// [x, y, cỡ] của tuyết hoặc hoa trong sidebar
const SPOTS = [
  [20, 34, 1.4], [70, 206, 1.6], [24, 236, 1.2], [18, 420, 1.3], [72, 390, 1.4], [30, 466, 1.2], [62, 500, 2], [77, 518, 1.6],
  [60, 540, 1.5], [18, 560, 1.2], [41, 568, 1.6], [64, 610, 1.4], [39, 646, 1.2], [14, 690, 1.3], [58, 742, 1.2],
];

function Flower({ x, y, scale }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      {[0, 72, 144, 216, 288].map((angle) => <circle key={angle} r="4" cy="-5" transform={`rotate(${angle})`} fill="var(--petal)" />)}
      <circle r="2.4" fill="var(--pistil)" />
    </g>
  );
}

function Tree({ x, y, height: h }) {
  const d = `M${x} ${y - h}l${h * 0.24} ${h * 0.36}h${-h * 0.1}l${h * 0.2} ${h * 0.34}h${-h * 0.1}l${h * 0.16} ${h * 0.3}h${-h * 0.8}l${h * 0.16} ${-h * 0.3}h${-h * 0.1}l${h * 0.2} ${-h * 0.34}h${-h * 0.1}z`;
  return <path d={d} />;
}

export function HolidayDecor() {
  const season = currentSeason();
  if (!season) return null;
  const isTet = season === 'tet';
  return (
    <div className="decor" aria-hidden="true">
      <svg className="decor-sky" width="84" height="800" fill="var(--on-dark)">
        {SPOTS.map(([x, y, size]) =>
          isTet ? <Flower key={y} x={x} y={y} scale={size / 4} /> : <circle key={y} cx={x} cy={y} r={size} opacity="0.75" />
        )}
      </svg>
      <svg className="decor-ground" width="84" height="90">
        {isTet ? (
          <>
            <path d="M-2 92C20 70 40 66 82 30M34 66c4-14 2-22-4-32M56 52c10 2 18 0 28-6" fill="none" stroke="var(--branch)" strokeWidth="3" />
            {[[30, 34, 1.1], [62, 44, 1.2], [44, 62, 0.9], [78, 32, 1], [14, 78, 0.9]].map(([x, y, scale]) => <Flower key={x} x={x} y={y} scale={scale} />)}
          </>
        ) : (
          <>
            <g fill="var(--on-dark)" opacity="0.28"><Tree x={22} y={74} height={46} /><Tree x={66} y={74} height={34} /></g>
            <path d="M0 72c14-10 26-6 38-1s30 6 46-3v22H0z" fill="var(--on-dark)" />
          </>
        )}
      </svg>
    </div>
  );
}
