// The fire, drawn in the old camp painting's pixels: logs and stones, flames over them in four frames.
const FIRE_X = 84;
const FIRE_BASE = 256;
const FLAME_FRAMES = [
  ['......r.....', '.....ro.....', '.....ro..r..', '....roor.r..', '....royor...', '...royyor...', '..rroyyoor..', '..royywyor..', '.royywwyor..', '.royywwyyor.', 'roywwwwwyyor', 'royywwwwyyor', '.ryyyyyyyyr.'],
  ['.....r......', '....or......', '..r.oor.....', '..r.ryo.....', '...royor..r.', '...royyor.r.', '..rooyyorr..', '..roywyyor..', '.royywwyor..', '.royywwyyor.', 'roywwwwwyyor', 'royywwwwyyor', '.ryyyyyyyyr.'],
  ['.......r....', '......or....', '..r...ro....', '..r..royr...', '...rroyor...', '...royyor...', '..royyyoor..', '..royywyor..', '.rooywwyyor.', '.royywwyyor.', 'roywwwwwyyor', 'royywwwwyyor', '.ryyyyyyyyr.'],
  ['............', '......r.....', '.....ror....', '.r...ror....', '.r..royor...', '..rroyyor...', '..royyyyor..', '..royywyor..', '.royywwyor..', '.royywwyyor.', 'roywwwwwyyor', 'royywwwwyyor', '.ryyyyyyyyr.'],
];
const LOGS = ['.s..LL..LL..s.', 'ssLLLLLLLLLLss', 'sdLLLLLLLLLLds', '.sdddLLLLddds.'];
const FIRE_COLOURS: Record<string, string> = { r: '#ff4e58', o: '#ff9a2e', y: '#fbf936', w: '#fffbe0', L: '#9a6a3c', d: '#5e3a22', s: '#8f88a0' };

function pixels(rows: readonly string[], x0: number, y0: number) {
  return rows.flatMap((row, y) => [...row].map((c, x) => (c === '.' ? null : <rect key={`${x}:${y}`} x={x0 + x} y={y0 + y} width="1" height="1" fill={FIRE_COLOURS[c]} />)));
}

export function CampFire({ className = '', viewBox = '0 0 200 400' }: { className?: string; viewBox?: string }) {
  return (
    <svg className={`cmp-fire ${className}`} viewBox={viewBox} aria-hidden="true">
      <defs>
        <radialGradient id="cmp-fire-glow">
          <stop offset="0" stopColor="#ffd36b" stopOpacity="0.85" />
          <stop offset="1" stopColor="#ff9a2e" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse className="cmp-fire-glow" cx={FIRE_X} cy={FIRE_BASE - 3} rx="26" ry="13" fill="url(#cmp-fire-glow)" />
      <g shapeRendering="crispEdges">{pixels(LOGS, FIRE_X - 7, FIRE_BASE - 3)}</g>
      {FLAME_FRAMES.map((rows, f) => (
        <g key={f} className="cmp-fire-frame" style={{ animationDelay: `${-f * 0.15}s` }} shapeRendering="crispEdges">
          {pixels(rows, FIRE_X - 6, FIRE_BASE - 13)}
        </g>
      ))}
      {[-2, 2, -1, 1].map((dx, i) => (
        <rect key={`s${i}`} className="cmp-fire-spark" x={FIRE_X + dx} y={FIRE_BASE - 13} width="1" height="1" fill="#ffd36b" style={{ animationDelay: `${i * 0.45}s` }} shapeRendering="crispEdges" />
      ))}
      {[0, 1, 2].map((i) => (
        <rect key={`k${i}`} className="cmp-fire-smoke" x={FIRE_X - 1} y={FIRE_BASE - 16} width="3" height="3" fill="#d8d4cc" style={{ animationDelay: `${i * 1.1}s` }} shapeRendering="crispEdges" />
      ))}
    </svg>
  );
}
