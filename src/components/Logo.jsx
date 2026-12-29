import { currentSeason } from '../lib/theme.js';

export function Logo({ size = 56, decorated }) {
  return (
    <svg width={size} height={size} viewBox="0 0 56 56" aria-hidden="true">
      <circle cx="28" cy="31" r="21" fill="var(--on-dark)" />
      <circle cx="28" cy="31" r="15" fill="none" stroke="var(--c)" strokeWidth="2.5" />
      <path d="M22 38l6-15 6 15M24.2 33h7.6" fill="none" stroke="var(--c)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      {decorated && currentSeason() === 'christmas' && (
        <g>
          <path d="M16 14C20 4 32 1 42 10l-3 6z" fill="var(--hat)" />
          <rect x="13" y="12" width="29" height="6" rx="3" fill="var(--on-dark)" stroke="var(--hat-line)" />
          <circle cx="44" cy="11" r="3.5" fill="var(--on-dark)" stroke="var(--hat-line)" />
        </g>
      )}
    </svg>
  );
}
