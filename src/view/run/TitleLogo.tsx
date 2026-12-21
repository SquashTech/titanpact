// The wordmark (2026-12-21, per user direction, art/concepts/opening-polish/logo.html A): Twofold in
// gold letters set on an arch, HEROES on a red ribbon beneath.

const WORD = 'Twofold';
// Each letter's tilt (deg) and drop (em) along the arch, the ends lowest.
const ARCH = [
  [-8, 0.13],
  [-5, 0.05],
  [-2, 0.013],
  [0, 0],
  [2, 0.013],
  [5, 0.05],
  [8, 0.13],
] as const;

export function TitleLogo() {
  return (
    <div className="book-logo" role="img" aria-label="Twofold Heroes">
      <span className="book-logo-big" aria-hidden="true">
        {[...WORD].map((ch, i) => (
          <span key={i} className="book-logo-letter" style={{ transform: `translateY(${ARCH[i][1]}em) rotate(${ARCH[i][0]}deg)` }}>
            {ch}
          </span>
        ))}
      </span>
      <span className="book-logo-small" aria-hidden="true">
        <span className="book-logo-band">HEROES</span>
      </span>
    </div>
  );
}
