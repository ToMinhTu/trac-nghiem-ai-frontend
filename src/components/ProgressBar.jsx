import { percent } from '../lib/format.js';

export function ProgressBar({ label, done, total }) {
  const value = percent({ done, total });
  return (
    <div className="progress" role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <i style={{ width: `${value}%` }} />
    </div>
  );
}
