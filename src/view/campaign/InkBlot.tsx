/** The ink over a lost hero, before it can be seen: a splat with two eyes looking out. */
export function InkBlot({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 40 40" aria-hidden="true">
      <path
        d="M20 4c4 0 5 4 8 5s7-1 8 3-3 5-2 8 4 5 1 8-6 0-8 2-1 7-5 7-3-5-6-6-7 3-10 0 2-6 1-9-6-4-4-8 6-1 9-3 4-7 8-7z"
        fill="#2b2340"
        stroke="#16102a"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="7" cy="33" r="2.4" fill="#2b2340" />
      <circle cx="35" cy="34" r="1.8" fill="#2b2340" />
      <ellipse cx="16" cy="20" rx="2.6" ry="3.4" fill="#f4ecff" />
      <ellipse cx="25" cy="20" rx="2.6" ry="3.4" fill="#f4ecff" />
    </svg>
  );
}

/** A rank's lost heroes: a star each one brought home, a blot each one still in the ink. */
export function RescuePips({ freed, lost, className = '' }: { freed: number; lost: number; className?: string }) {
  if (freed + lost === 0) return null;
  return (
    <span className={`cmp-rescue-pips ${className}`} role="img" aria-label={`${freed} heroes rescued here, ${lost} still lost`}>
      {Array.from({ length: freed }, (_, i) => (
        <span key={`f${i}`} className="is-freed">
          ★
        </span>
      ))}
      {Array.from({ length: lost }, (_, i) => (
        <InkBlot key={`l${i}`} />
      ))}
    </span>
  );
}
