// Hình minh họa của hai thẻ ở trang chọn chế độ.
export function PracticeArt() {
  return (
    <svg viewBox="0 0 320 170" aria-hidden="true">
      <ellipse cx="160" cy="154" rx="128" ry="9" fill="currentColor" opacity="0.12" />
      <path d="M160 52C132 32 92 28 46 34v102c46-6 86-2 114 16 28-18 68-22 114-16V34c-46-6-86-2-114 18z" fill="var(--c)" />
      <path d="M160 46C134 27 98 23 56 28v98c42-5 78-1 104 17z" fill="var(--on-dark)" />
      <path d="M160 46c26-19 62-23 104-18v98c-42-5-78-1-104 17z" fill="var(--art-paper)" />
      <path d="M74 50c22-2 44 1 64 9M74 68c22-2 44 1 64 9M74 86c22-2 38 0 48 4" fill="none" stroke="var(--art-line)" strokeWidth="4" strokeLinecap="round" />
      <path d="M184 84l16 16 40-42" fill="none" stroke="var(--art-good)" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M226 24v44l10-9 10 9V26z" fill="var(--gold)" />
    </svg>
  );
}

// Ô được tô ở mỗi hàng của phiếu trả lời
const FILLED = [1, 3, 0, 2];

export function TestArt() {
  return (
    <svg viewBox="0 0 320 170" aria-hidden="true">
      <ellipse cx="160" cy="154" rx="122" ry="9" fill="var(--art-ink)" opacity="0.22" />
      <rect x="70" y="14" width="124" height="138" rx="8" fill="var(--on-dark)" />
      <path d="M78 14h108a8 8 0 0 1 8 8v16H70V22a8 8 0 0 1 8-8z" fill="var(--gold)" />
      {FILLED.map((filled, row) =>
        [0, 1, 2, 3].map((col) => (
          <circle
            key={`${row}-${col}`}
            cx={94 + col * 25}
            cy={58 + row * 24}
            r="8"
            fill={filled === col ? 'var(--c)' : 'none'}
            stroke={filled === col ? 'none' : 'var(--art-line)'}
            strokeWidth="2.5"
          />
        ))
      )}
      <circle cx="222" cy="98" r="44" fill="var(--gold)" />
      <circle cx="222" cy="98" r="34" fill="var(--on-dark)" />
      <path d="M222 76v24l15 10" fill="none" stroke="var(--art-ink)" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="214" y="42" width="16" height="12" rx="3" fill="var(--gold)" />
    </svg>
  );
}
