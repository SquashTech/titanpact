import { ELEMENT_PATHS } from '../shared/elementIcons';
import { getContrastText, getTypeColor } from '../combat/typeColors';
import './ElementChart.css';

const INK = '#22303a';
// Each beats the next, round the triangle.
const TRIANGLES = [
  ['Fire', 'Nature', 'Water'],
  ['Arcane', 'Spirit', 'Steel'],
] as const;
const PAIR = ['Light', 'Shadow'] as const;
const LIT = '#e2483d';
const R = 24;
const W = 5;

type Pt = readonly [number, number];

/** Everything but the two being talked about steps back. */
const dimmed = (types: readonly string[], beats: readonly string[]) => (types.some((t) => beats.includes(t)) ? undefined : 'elc-dim');

function Node({ type, at, labelAbove }: { type: string; at: Pt; labelAbove?: boolean }) {
  const [x, y] = at;
  const fill = getTypeColor(type);
  const glyph = getContrastText(fill);
  const s = R * 1.15;
  return (
    <g>
      <circle cx={x} cy={y + 3} r={R} fill={INK} />
      <circle cx={x} cy={y} r={R} fill={fill} stroke={INK} strokeWidth={4} />
      <svg x={x - s / 2} y={y - s / 2} width={s} height={s} viewBox="0 0 24 24" fill={glyph} color={glyph}>
        {ELEMENT_PATHS[type]}
      </svg>
      <text className="elc-label" x={x} y={labelAbove ? y - R - 7 : y + R + 15}>
        {type}
      </text>
    </g>
  );
}

function Arrow({ from, to, both, gap = R + 7, color = INK }: { from: Pt; to: Pt; both?: boolean; gap?: number; color?: string }) {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const len = Math.hypot(dx, dy);
  const ux = dx / len;
  const uy = dy / len;
  const pad = gap;
  const head = W * 2.6;
  const px = -uy * head * 0.8;
  const py = ux * head * 0.8;
  const start = both ? pad + head : pad;
  const x1 = from[0] + ux * start;
  const y1 = from[1] + uy * start;
  const x2 = to[0] - ux * (pad + head);
  const y2 = to[1] - uy * (pad + head);
  const tip = (tx: number, ty: number, bx: number, by: number) => (
    <path d={`M${tx} ${ty}L${bx + px} ${by + py}L${bx - px} ${by - py}Z`} fill={color} stroke={color} strokeWidth={2} strokeLinejoin="round" />
  );
  return (
    <g>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={W} strokeLinecap="round" />
      {tip(to[0] - ux * pad, to[1] - uy * pad, x2, y2)}
      {both && tip(from[0] + ux * pad, from[1] + uy * pad, x1, y1)}
    </g>
  );
}

function Triangle({ types, cx, cy, beats }: { types: readonly string[]; cx: number; cy: number; beats: readonly string[] }) {
  const side = 62;
  const pts: Pt[] = [
    [cx, cy - side],
    [cx + side * 0.87, cy + side * 0.5],
    [cx - side * 0.87, cy + side * 0.5],
  ];
  return (
    <g className={dimmed(types, beats)}>
      {pts.map((p, i) => (
        <Arrow key={`a${i}`} from={p} to={pts[(i + 1) % 3]} color={types[i] === beats[0] && types[(i + 1) % 3] === beats[1] ? LIT : INK} />
      ))}
      {types.map((t, i) => (
        <Node key={t} type={t} at={pts[i]} labelAbove={i === 0} />
      ))}
    </g>
  );
}

/** The wheel at a glance: two triangles of three, and Light and Shadow, each beating the other. `beats` picks out one arrow and its two; `basic` sets Basic beside them, on its own. */
export function ElementChart({ beats, basic = false }: { beats: readonly string[]; basic?: boolean }) {
  const left: Pt = [113, 244];
  const right: Pt = [233, 244];
  return (
    <div className="elc-card">
      <h2 className="elc-title">Elements</h2>
      <svg className="elc-chart" viewBox="0 0 346 312" width="100%">
        <Triangle types={TRIANGLES[0]} cx={88} cy={112} beats={beats} />
        <Triangle types={TRIANGLES[1]} cx={258} cy={112} beats={beats} />
        <g className={dimmed(PAIR, beats)}>
          <Arrow from={left} to={right} both />
          <Node type={PAIR[0]} at={left} />
          <Node type={PAIR[1]} at={right} />
        </g>
        {basic && <Node type="Basic" at={[308, 244]} />}
        <Arrow from={[130, 298]} to={[170, 298]} gap={0} />
        <text className="elc-key" x={178} y={302}>
          beats
        </text>
      </svg>
    </div>
  );
}
