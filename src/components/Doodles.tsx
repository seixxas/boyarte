type P = { className?: string; style?: React.CSSProperties };

export function Smiley({ className, style }: P) {
  return (
    <svg viewBox="0 0 64 64" className={className} style={style} fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round">
      <path d="M32 6c14 0 26 11 26 26S46 58 32 58 6 46 6 31 18 6 32 6z" />
      <path d="M23 25v4M41 24v5" />
      <path d="M19 38c4 8 22 9 27-1" />
    </svg>
  );
}

export function Sparkle({ className, style }: P) {
  return (
    <svg viewBox="0 0 64 64" className={className} style={style} fill="currentColor">
      <path d="M32 2c2 16 6 26 30 30-24 4-28 14-30 30-2-16-6-26-30-30 24-4 28-14 30-30z" />
    </svg>
  );
}

export function Cursor({ className, style }: P) {
  return (
    <svg viewBox="0 0 64 64" className={className} style={style} fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinejoin="round">
      <path d="M10 6l44 20-19 6-7 20z" />
    </svg>
  );
}

export function Squiggle({ className, style }: P) {
  return (
    <svg viewBox="0 0 160 30" className={className} style={style} fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round">
      <path d="M4 18c12-14 22 10 34-2s22-12 34 0 22 12 34 0 22-12 34 0 12 6 16 2" />
    </svg>
  );
}

export function Arrow({ className, style }: P) {
  return (
    <svg viewBox="0 0 80 60" className={className} style={style} fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round">
      <path d="M6 50C20 14 48 8 70 20" />
      <path d="M58 10l13 10-15 6" />
    </svg>
  );
}
