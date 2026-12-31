import { holySanctumMap as map } from '../../../../data/maps/holySanctum';
import { pathsOf } from '../../../../run/campaignMap';
import { props as P, ROAD_PLACES, type RoadLook } from '../../../run/roadScenery';
import { groundOver, type AreaLand, type GateArt, type Land, type Standing } from '../land';

const W = map.width;
const K = `stroke="${P.INK}" stroke-linejoin="round" stroke-linecap="round"`;
const LOOK: RoadLook = { ...ROAD_PLACES.holySanctum.look, rock: '#efe3cc', rockHi: '#ffffff', leaf: ['#74b85c', '#62a650'], leafHi: '#a4dc80' };
const STONE = '#f5e9cd';
const STONE_LO = '#d6bd8e';
const GOLD = '#f2bc42';
const GOLD_HI = '#ffeaa0';
const GOLD_LO = '#c08530';
const WHITE = '#fffaf0';
const FLAME = '#ff9a3a';
const WOOD = '#a86c48';
const WOOD_HI = '#cf9468';
const GLASS = ['#e8788c', '#6fb4e8', '#ffd05a', '#8fcf8a', '#b490e0'];
/** Before everything else that stands, so it lies over the paths and under the props. */
const FLAT = -1e6;

type Pair = readonly [number, number];
const spot = (id: string) => map.spots[id];
const n1 = (v: number) => v.toFixed(1);
const oval = (x: number, y: number, rx: number, ry: number, fill: string, more = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;
const box = (x: number, y: number, w: number, h: number, fill: string, r = 3, w0 = 3) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${K} stroke-width="${w0}"/>`;
const stroke = (d: string, w: number, c: string) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const shape = (d: string, fill: string, w0 = 3) => `<path d="${d}" fill="${fill}" ${K} stroke-width="${w0}"/>`;
const room = (...at: readonly (readonly [number, number, number])[]) => at.map(([x, y, r]) => ({ x, y: y - r * 0.5, r }));
/** Room for the sprites: a fight stands three abreast, a Guardian's side wider still, and a tent goes up beside a camp. */
const crowd = (area: number) =>
  Object.values(map.spots).flatMap((s) => {
    if (s.area !== area) return [];
    if (s.kind === 'camp') return [{ x: s.x - 80, y: s.y - 30, r: 56 }];
    const wide = s.kind === 'boss' ? [-210, -120, 120, 210] : s.kind === 'fight' ? [-80, 80] : [];
    return wide.map((dx) => ({ x: s.x + dx, y: s.y - 26, r: s.kind === 'boss' ? 64 : 42 }));
  });
const flags = (from: number, to: number, w: number, h: number, c: string) => {
  let d = '';
  for (let y = from, row = 0; y > to; y -= h, row++) {
    d += `M0 ${y} H${W}`;
    for (let x = row % 2 ? w * 0.5 : w; x < W; x += w) d += `M${x} ${y} V${Math.max(to, y - h)}`;
  }
  return `<path d="${d}" stroke="${c}" stroke-width="2.4" opacity="0.3" fill="none"/>`;
};

// --- What stands about.
const flame = (x: number, y: number, s = 1) => `<path d="M${x} ${n1(y - 15 * s)} Q${n1(x + 8 * s)} ${n1(y - 4 * s)} ${x} ${y} Q${n1(x - 8 * s)} ${n1(y - 4 * s)} ${x} ${n1(y - 15 * s)} Z" fill="${FLAME}" ${K} stroke-width="${n1(1.4 + s)}"/>${oval(x, y - 4 * s, 2 * s, 3.4 * s, '#fff0b0')}`;
const candle = (x: number, y: number, h: number, lit = true, w = 9) => `${box(x - w / 2, y - h, w, h, WHITE, 2, 2.4)}${lit ? flame(x, y - h - 1, w / 11) : stroke(`M${x} ${y - h} v-5`, 2.4, P.INK)}`;
const candles = (x: number, y: number) => P.shadow(x, y + 1, 18) + candle(x + 1, y - 5, 30) + candle(x - 11, y, 18) + candle(x + 12, y, 22);
const candelabra = (x: number, y: number) =>
  `${P.shadow(x, y + 1, 16)}${P.inked(`M${x} ${y - 3} V${y - 44} M${x - 18} ${y - 46} Q${x - 18} ${y - 32} ${x} ${y - 32} Q${x + 18} ${y - 32} ${x + 18} ${y - 46}`, 4, GOLD)}${shape(`M${x - 12} ${y} Q${x} ${y - 12} ${x + 12} ${y} Z`, GOLD, 2.6)}${[-18, 0, 18].map((d) => candle(x + d, y - 46, 12, true, 7)).join('')}`;
const cypress = (x: number, y: number, s = 1) =>
  `${P.shadow(x, y + 1, 13 * s)}${box(x - 3, y - 9, 6, 10, '#8a5a3a', 1, 2.2)}${shape(`M${x} ${n1(y - 78 * s)} Q${n1(x + 17 * s)} ${n1(y - 34 * s)} ${n1(x + 11 * s)} ${y - 9} Q${x} ${y - 3} ${n1(x - 11 * s)} ${y - 9} Q${n1(x - 17 * s)} ${n1(y - 34 * s)} ${x} ${n1(y - 78 * s)} Z`, '#4f9a5e')}${stroke(`M${n1(x - 5 * s)} ${n1(y - 24 * s)} Q${n1(x - 7 * s)} ${n1(y - 42 * s)} ${n1(x - 2 * s)} ${n1(y - 56 * s)}`, 3.4 * s, '#86c888')}`;
const topiary = (x: number, y: number) => `${P.shadow(x, y + 1, 13)}${box(x - 9, y - 12, 18, 12, '#d98a6a', 2, 2.4)}${box(x - 2.5, y - 20, 5, 9, '#8a5a3a', 1, 2)}<circle cx="${x}" cy="${y - 30}" r="13" fill="${LOOK.leaf[0]}" ${K} stroke-width="2.6"/><circle cx="${x}" cy="${y - 49}" r="8.6" fill="${LOOK.leaf[0]}" ${K} stroke-width="2.6"/>${stroke(`M${x - 7} ${y - 33} q3 -6 8 -6`, 3, LOOK.leafHi)}`;
const angel = (x: number, y: number, s = 1) =>
  `${P.shadow(x, y + 1, 22 * s)}<g transform="translate(${x} ${y}) scale(${s})">${box(-19, -14, 38, 15, STONE_LO)}${[-1, 1].map((k) => shape(`M${k * 7} -44 Q${k * 20} -76 ${k * 38} -72 Q${k * 36} -58 ${k * 31} -54 Q${k * 32} -44 ${k * 24} -40 Q${k * 22} -30 ${k * 7} -28 Z`, WHITE)).join('')}${shape('M-14 -14 Q-10 -46 0 -52 Q10 -46 14 -14 Z', STONE)}${stroke('M-4 -18 Q-3 -32 0 -38 M6 -18 Q5 -28 3 -33', 2, STONE_LO)}<circle cx="0" cy="-60" r="9.6" fill="${STONE}" ${K} stroke-width="3"/>${oval(0, -75, 11, 3.4, 'none', `${K} stroke-width="6"`)}${oval(0, -75, 11, 3.4, 'none', `stroke="${GOLD}" stroke-width="3"`)}</g>`;
const bench = (x: number, y: number, w = 60) => `${P.shadow(x, y + 1, w * 0.5)}${box(x - w / 2 + 4, y - 12, 8, 13, STONE_LO, 1, 2.4)}${box(x + w / 2 - 12, y - 12, 8, 13, STONE_LO, 1, 2.4)}${box(x - w / 2, y - 19, w, 9, STONE)}`;
const pew = (x: number, y: number, w = 76) => `${P.shadow(x, y + 1, w * 0.5)}${box(x - w / 2, y - 30, w, 20, WOOD)}${stroke(`M${x - w / 2 + 8} ${y - 23} H${x + w / 2 - 8}`, 3, WOOD_HI)}${box(x - w / 2 - 3, y - 14, w + 6, 9, WOOD_HI)}${box(x - w / 2 - 4, y - 32, 9, 33, WOOD, 3)}${box(x + w / 2 - 5, y - 32, 9, 33, WOOD, 3)}`;
const bell = (x: number, y: number, s = 1) =>
  `<g transform="translate(${n1(x)} ${n1(y)}) scale(${s})"><circle cx="0" cy="54" r="7" fill="${GOLD_LO}" ${K} stroke-width="3"/>${shape('M-32 52 Q-22 40 -21 20 Q-20 0 0 0 Q20 0 21 20 Q22 40 32 52 Z', GOLD, 3.4)}${stroke('M-25 43 H25', 3, GOLD_LO)}${stroke('M-12 32 Q-12 12 -4 8', 5, GOLD_HI)}</g>`;
const bellFrame = (x: number, y: number, s = 1) => {
  const p = 34 * s;
  return `${P.shadow(x, y + 1, 40 * s)}${bell(x, y - 74 * s, 0.86 * s)}${[-p, p].map((d) => box(x + d - 5, y - 82 * s, 10, 82 * s, WOOD)).join('')}${box(x - p - 12, y - 90 * s, p * 2 + 24, 12, WOOD_HI)}`;
};
const dove = (x: number, y: number, k: 1 | -1 = 1, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${k * s} ${s})">${shape('M-17 -4 Q-24 -6 -25 -12 L-13 -11 Q-6 -20 4 -17 Q6 -27 14 -25 Q20 -23 18 -15 Q18 -1 2 1 Q-12 2 -17 -4 Z', WHITE, 2.6)}${stroke('M-10 -7 Q-2 -3 6 -9', 2.4, '#c9c2d8')}<path d="M19 -20 l7 2 l-7 3 Z" fill="${GOLD}" ${K} stroke-width="1.8"/><circle cx="14" cy="-20" r="1.8" fill="${P.INK}"/></g>`;
const hive = (x: number, y: number) => `${P.shadow(x, y + 1, 18)}${shape(`M${x - 18} ${y} Q${x - 21} ${y - 38} ${x} ${y - 42} Q${x + 21} ${y - 38} ${x + 18} ${y} Z`, '#e8b850')}${stroke(`M${x - 18} ${y - 12} H${x + 18} M${x - 17} ${y - 23} H${x + 17} M${x - 11} ${y - 34} H${x + 11}`, 2.4, GOLD_LO)}${oval(x, y - 8, 5, 5.6, P.INK)}`;
const windowAt = (x: number, y: number, w: number, h: number, seed = 0, frame = STONE_LO) => {
  const d = `M${x - w / 2} ${y} V${y - h + w / 2} A${w / 2} ${w / 2} 0 0 1 ${x + w / 2} ${y - h + w / 2} V${y} Z`;
  const rows = Math.max(2, Math.round(h / (w * 0.62)));
  const id = `hsw${Math.round(x)}_${Math.round(-y)}`;
  const panes = Array.from({ length: rows * 2 }, (_, i) => `<rect x="${x - w / 2 + (i % 2) * (w / 2)}" y="${n1(y - h + (Math.floor(i / 2) * h) / rows)}" width="${w / 2}" height="${n1(h / rows)}" fill="${GLASS[(i * 2 + seed + Math.floor(i / 2)) % 5]}" stroke="${P.INK}" stroke-width="2.2"/>`).join('');
  return `<path d="${d}" fill="${frame}" stroke="${P.INK}" stroke-width="13"/><path d="${d}" fill="${frame}" stroke="${frame}" stroke-width="7"/><clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${panes}</g><path d="${d}" fill="none" ${K} stroke-width="2.6"/>`;
};
/** Coloured light lying on the floor, slanting away from its window. */
const lightPool = (x: number, y: number, w: number, h: number, lean: number, seed: number) => {
  const at = (u: number, v: number) => `${n1(x + (u - 0.5) * w + lean * v)} ${n1(y - v * h)}`;
  const rows = 3;
  return `<g opacity="0.62">${Array.from({ length: rows * 2 }, (_, i) => {
    const [u, v] = [(i % 2) / 2, Math.floor(i / 2) / rows];
    const top = v + 1 / rows;
    const last = Math.floor(i / 2) === rows - 1;
    return `<path d="M${at(u, v)} L${at(u + 0.5, v)} ${last ? (i % 2 ? `Q${at(1, top)} ${at(0.5, top + 0.1)}` : `L${at(0.5, top + 0.1)} Q${at(0, top)} ${at(0, v)}`) : `L${at(u + 0.5, top)} L${at(u, top)}`} Z" fill="${GLASS[(i * 2 + seed + Math.floor(i / 2)) % 5]}" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>`;
  }).join('')}</g>`;
};
const chapelAt = (x: number, y: number, seed: number) =>
  `${P.shadow(x, y + 1, 62)}${box(x - 52, y - 74, 104, 75, STONE, 2, 3.4)}${stroke(`M${x - 44} ${y - 18} h16 M${x + 26} ${y - 30} h18 M${x - 40} ${y - 52} h12`, 2, STONE_LO)}${shape(`M${x - 64} ${y - 70} L${x} ${y - 126} L${x + 64} ${y - 70} Z`, '#8296cc', 3.6)}${stroke(`M${x - 36} ${y - 80} L${x} ${y - 111} L${x + 12} ${y - 101}`, 4, '#b4c4ea')}${P.inked(`M${x} ${y - 128} v-20 M${x - 8} ${y - 141} h16`, 3.4, GOLD)}<circle cx="${x}" cy="${y - 48}" r="16" fill="${GLASS[seed]}" ${K} stroke-width="3.4"/>${stroke(`M${x} ${y - 63} v30 M${x - 15} ${y - 48} h30`, 2.6, P.INK)}`;
const tower = (x: number, y: number) =>
  `${P.shadow(x, y + 2, 58)}${box(x - 44, y - 118, 88, 119, STONE, 2, 3.6)}${stroke(`M${x - 34} ${y - 22} h18 M${x + 12} ${y - 40} h20 M${x - 32} ${y - 62} h14 M${x + 14} ${y - 12} h16`, 2.2, STONE_LO)}${shape(`M${x - 13} ${y} V${y - 30} Q${x} ${y - 48} ${x + 13} ${y - 30} V${y} Z`, WOOD)}${shape(`M${x - 27} ${y - 54} V${y - 90} Q${x} ${y - 124} ${x + 27} ${y - 90} V${y - 54} Z`, '#6a5a7a')}${bell(x, y - 100, 0.66)}${box(x - 50, y - 126, 100, 12, STONE_LO)}${shape(`M${x - 52} ${y - 124} L${x} ${y - 182} L${x + 52} ${y - 124} Z`, '#8296cc', 3.6)}${stroke(`M${x - 26} ${y - 136} L${x} ${y - 166}`, 4, '#b4c4ea')}${P.inked(`M${x} ${y - 184} v-18 M${x - 7} ${y - 196} h14`, 3.4, GOLD)}`;

// --- The Cloister.
const LAWN = '#b7d488';
const WALK = { x0: 58, x1: 702, y0: 782, y1: 1356 };
const LAWN_IN = { x0: 204, x1: 556, y0: 892, y1: 1246 };
const HEDGE_GAP = 52;
const arcade = (x0: number, x1: number, y: number): Standing => {
  const n = Math.max(1, Math.round((x1 - x0) / 48));
  const w = (x1 - x0) / n;
  return [y, `${box(x0, y - 74, x1 - x0, 75, STONE, 0, 3.4)}${Array.from({ length: n }, (_, i) => x0 + (i + 0.5) * w).map((x) => shape(`M${n1(x - 15)} ${y} V${y - 38} A15 15 0 0 1 ${n1(x + 15)} ${y - 38} V${y} Z`, '#b79a72', 2.6)).join('')}${shape(`M${x0 - 6} ${y - 72} L${x0 + 4} ${y - 90} H${x1 - 4} L${x1 + 6} ${y - 72} Z`, '#8296cc', 3.4)}`];
};
const rail = (x0: number, x1: number, y: number): Standing => {
  const n = Math.max(1, Math.round((x1 - x0) / 20));
  return [y, `${Array.from({ length: n + 1 }, (_, i) => box(n1Num(x0 + ((x1 - x0) * i) / n) - 3, y - 16, 6, 16, STONE, 1, 2.2)).join('')}${box(x0 - 7, y - 22, x1 - x0 + 14, 8, STONE, 2, 2.8)}`];
};
const n1Num = (v: number) => Math.round(v * 10) / 10;
const sideRail = (x: number) => box(x - 5, LAWN_IN.y0 - 14, 10, LAWN_IN.y1 - LAWN_IN.y0, STONE, 2, 2.8);
const bed = (x: number, y: number) => `${box(x - 46, y - 24, 92, 48, '#8a6a4a', 16)}${box(x - 40, y - 20, 80, 38, '#7ab860', 13, 2)}`;
const BEDS: readonly Pair[] = [[266, 950], [494, 950], [266, 1190], [494, 1190]];

const cloister: AreaLand = {
  look: LOOK,
  ground: LAWN,
  under: () => [
    `<rect y="${map.areas[0].top}" width="${W}" height="${map.bottom - map.areas[0].top}" fill="${LAWN}"/>`,
    ...([[150, 1640, 220, 110], [640, 1560, 180, 120], [380, 620, 200, 90], [110, 470, 150, 120], [650, 460, 150, 120]] as const).map(([x, y, rx, ry]) => oval(x, y, rx, ry, '#c9e29c', 'opacity="0.8"')),
    oval(380, 420, 220, 90, '#f0e6ac', 'opacity="0.7"'),
    box(WALK.x0, WALK.y0, WALK.x1 - WALK.x0, WALK.y1 - WALK.y0, '#e6d2a4', 6, 3.6),
    `<clipPath id="hsWalk"><rect x="${WALK.x0}" y="${WALK.y0}" width="${WALK.x1 - WALK.x0}" height="${WALK.y1 - WALK.y0}"/></clipPath><g clip-path="url(#hsWalk)">${flags(WALK.y1, WALK.y0, 72, 48, '#a88450')}</g>`,
    box(LAWN_IN.x0, LAWN_IN.y0, LAWN_IN.x1 - LAWN_IN.x0, LAWN_IN.y1 - LAWN_IN.y0, '#94c86e', 4, 3.4),
    oval(380, 1040, 104, 76, '#e6d2a4', `${K} stroke-width="3"`), ...BEDS.map(([x, y]) => bed(x, y)), sideRail(LAWN_IN.x0), sideRail(LAWN_IN.x1),
  ],
  standing: () => [
    arcade(WALK.x0, 92, WALK.y0), arcade(166, 340, WALK.y0), arcade(420, 566, WALK.y0),
    rail(LAWN_IN.x0, LAWN_IN.x1, LAWN_IN.y0), rail(LAWN_IN.x0, 380 - HEDGE_GAP, LAWN_IN.y1), rail(380 + HEDGE_GAP, LAWN_IN.x1, LAWN_IN.y1),
    [1010, P.fountain(380, 1005)],
    ...BEDS.flatMap(([x, y], i): Standing[] => [[y + 12, P.flowers(x - 24, y + 4, 5, i) + P.flowers(x + 24, y + 4, 5, i + 3)], [y + 13, topiary(x, y + 10)]]),
    [622, chapelAt(125, 622, 2)], [590, chapelAt(666, 590, 1)], [398, chapelAt(115, 398, 0)], [358, chapelAt(645, 358, 4)],
    [330, angel(232, 330, 1.05)], [331, angel(528, 330, 1.05)],
    [1420, bench(176, 1408, 60)], [1540, angel(250, 1560, 0.9)], [1541, angel(510, 1560, 0.9)],
    [560, candles(300, 560)], [561, candles(462, 560)],
  ],
  scatter: [
    { n: 26, r: 19, draw: (_, x, y, rnd) => cypress(x, y, 0.85 + rnd() * 0.35) },
    { n: 10, r: 18, draw: (_, x, y) => topiary(x, y) },
    { n: 8, r: 28, draw: (kit, x, y, rnd) => kit.oak(x, y, 0.8, rnd() < 0.5 ? 1 : 0) },
    { n: 10, r: 18, draw: (_, x, y) => candles(x, y) },
    { n: 34, r: 12, draw: (kit, x, y, rnd) => kit.flowers(x, y, 5, Math.floor(rnd() * 9)) },
    { n: 40, r: 6, draw: (kit, x, y) => kit.tuft(x, y) },
  ],
  keepOff: [
    ...crowd(1),
    ...Array.from({ length: 9 }, (_, i) => Array.from({ length: 8 }, (_, k) => ({ x: 60 + i * 80, y: 760 + k * 84, r: 62 }))).flat(),
    ...([[125, 622], [666, 590], [115, 398], [645, 358]] as const).flatMap(([x, y]) => [{ x: x - 30, y: y - 40, r: 56 }, { x: x + 30, y: y - 40, r: 56 }]),
    ...room([232, 330, 34], [528, 330, 34], [176, 1408, 36], [250, 1560, 30], [510, 1560, 30], [300, 560, 20], [462, 560, 20]),
  ],
};

// --- The Bell Yard: three terraces, each lighter than the one below.
const YARD = '#dcb67c';
const LEDGES = [{ foot: 22, up: '#e4c48c' }, { foot: -316, up: '#ecd29c' }, { foot: -572, up: '#f3deae' }] as const;
const RISE = 44;
const crossAt = (key: string, y: number) => pathsOf(map).find((p) => p.key === key)!.points.reduce((a, b) => (Math.abs(b.y - y) < Math.abs(a.y - y) ? b : a)).x;
const stair = (x: number, foot: number, w = 84) =>
  `${box(x - w / 2, foot - RISE - 3, w, RISE + 8, STONE, 2, 3.2)}${[1, 2, 3, 4].map((i) => stroke(`M${n1(x - w / 2 + 3)} ${n1(foot + 5 - i * 10)} h${w - 6}`, 2.6, '#b8925e')).join('')}${[-1, 1].map((k) => box(x + (k * w) / 2 - 6, foot - RISE - 8, 12, RISE + 16, STONE_LO, 2, 3)).join('')}`;
const ledge = ({ foot, up }: (typeof LEDGES)[number], i: number) => {
  const end = i < 2 ? LEDGES[i + 1].foot - RISE : map.areas[1].top;
  return `<rect x="-6" y="${end}" width="${W + 12}" height="${foot - RISE - end}" fill="${up}"/>${box(-10, foot - RISE, W + 20, RISE, '#c69a62', 0, 3.4)}${stroke(Array.from({ length: 14 }, (_, k) => `M${k * 58 + (i % 2) * 20} ${foot - RISE + 14} v10 M${k * 58 + 30} ${foot - 16} v10`).join(''), 2.4, '#9a7040')}${stroke(`M0 ${foot - 18} H${W}`, 2, '#9a7040')}${box(-10, foot - RISE - 5, W + 20, 11, STONE, 0, 3)}`;
};
const bellYard: AreaLand = {
  look: LOOK,
  ground: '#ecd29c',
  under: () => [
    groundOver(map, 216, map.areas[1].top, YARD), ...LEDGES.map(ledge), flags(208, map.areas[1].top, 118, 72, '#a87c46'),
    ...([[370, -975, 220, 84], [380, -430, 120, 50], [370, -160, 150, 50]] as const).map(([x, y, rx, ry]) => oval(x, y, rx, ry, '#fff2c8', 'opacity="0.6"')),
  ],
  standing: () => [
    [FLAT, stair(crossAt('ropes>firstStair', 0), 22) + stair(crossAt('westTerrace>fire2', -338), -316) + stair(crossAt('peals>roost', -594), -572) + stair(crossAt('peals>great', -594), -572, 96)],
    [-262, bellFrame(505, -262, 1.15)], [-536, tower(232, -536)], [-61, bellFrame(230, -40, 0.85)],
    [-1000, bellFrame(172, -985, 1.1)], [-1060, bellFrame(560, -1060, 1.1)], [-640, bellFrame(510, -640, 0.8)],
    [40, angel(712, 0, 0.8)], [-1001, angel(62, -950, 0.9)], [-90, hive(180, -66)],
  ],
  scatter: [
    { n: 9, r: 36, draw: (_, x, y, rnd) => bellFrame(x, y, 0.75 + rnd() * 0.25) },
    { n: 16, r: 19, draw: (_, x, y, rnd) => cypress(x, y, 0.8 + rnd() * 0.3) },
    { n: 12, r: 17, draw: (_, x, y) => topiary(x, y) },
    { n: 10, r: 18, draw: (_, x, y) => candles(x, y) },
    { n: 26, r: 14, draw: (_, x, y, rnd) => dove(x, y, rnd() < 0.5 ? 1 : -1, 0.8) },
    { n: 20, r: 12, draw: (kit, x, y, rnd) => kit.flowers(x, y, 4, Math.floor(rnd() * 9)) },
  ],
  keepOff: [
    ...crowd(2), ...LEDGES.flatMap(({ foot }) => Array.from({ length: 15 }, (_, i) => ({ x: i * 54, y: foot - 22, r: 32 }))),
    ...[-560, -620, -680].map((y) => ({ x: 232, y, r: 54 })),
    ...room([505, -262, 48], [230, -40, 38], [172, -985, 48], [560, -1060, 48], [510, -640, 36], [712, 0, 28], [62, -950, 32], [180, -66, 22]),
  ],
};

// --- The Choir: a church floor in the shape of a cross, with a round chapel off every corner.
const DUSK = '#8d7ba6';
const FLOOR = '#eadbc6';
const NAVE = { x0: 222, x1: 538 };
const ARMS = { y0: -1800, y1: -1590 };
const CHAPELS = ['pilgrim', 'collection', 'fresco', 'guardroom', 'organLoft', 'lastWindow'];
const crossFloor = (more: string) =>
  `<g ${more}><rect x="${NAVE.x0}" y="-2560" width="${NAVE.x1 - NAVE.x0}" height="1318"/><rect x="24" y="${ARMS.y0}" width="${W - 48}" height="${ARMS.y1 - ARMS.y0}"/><rect x="150" y="-2215" width="460" height="90"/><rect x="180" y="-2262" width="400" height="100"/><ellipse cx="380" cy="-2390" rx="262" ry="150"/>${CHAPELS.map((id) => `<ellipse cx="${spot(id).x}" cy="${spot(id).y - 6}" rx="92" ry="74"/><rect x="${spot(id).x - 44}" y="${spot(id).y > -1700 ? -1600 : id === 'organLoft' || id === 'lastWindow' ? -2220 : -1900}" width="88" height="${id === 'organLoft' || id === 'lastWindow' ? 40 : 110}"/>`).join('')}</g>`;
const END = -2520;
const choir: AreaLand = {
  turned: true,
  look: LOOK,
  ground: FLOOR,
  under: () => [
    groundOver(map, map.areas[1].top + 12, map.areas[2].top, DUSK), flags(-1200, map.areas[2].top, 96, 96, '#4e3f68'),
    crossFloor(`fill="${P.INK}" stroke="${P.INK}" stroke-width="22" stroke-linejoin="round"`), crossFloor(`fill="${GOLD}" stroke="${GOLD}" stroke-width="15" stroke-linejoin="round"`), crossFloor(`fill="${P.INK}" stroke="${P.INK}" stroke-width="5"`), crossFloor(`fill="${FLOOR}"`),
    `<clipPath id="hsCross">${crossFloor('').replace(/<\/?g[^>]*>/g, '')}</clipPath><g clip-path="url(#hsCross)">${flags(-1240, -2560, 64, 64, '#a88a6a')}</g>`,
    ...([[280, -1560, 62, 120, 26, 0], [478, -1560, 62, 120, 26, 2], [80, -1610, 60, 110, 24, 3], [238, -1700, 58, 90, 22, 1], [500, -1700, 58, 90, 22, 4], [680, -1610, 58, 110, 24, 2], [270, -1960, 62, 100, 24, 4], [470, -1960, 62, 100, 24, 1], [262, -2290, 66, 120, 22, 2], [478, -2290, 66, 120, 22, 3]] as const).map(([x, y, w, h, lean, seed]) => lightPool(x, y, w, h, lean, seed)),
    `${box(-10, map.areas[2].top - 10, W + 20, END - map.areas[2].top - 6, '#cdb9c8', 0, 3.4)}${box(-10, END - 20, W + 20, 14, GOLD, 0)}`,
    ...[60, 166, 272, 380, 488, 594, 700].map((x, i) => windowAt(x, END - 32, i === 3 ? 74 : 54, 112, i)),
  ],
  standing: () => [
    ...([[278, -1585], [482, -1585], [278, -1735], [482, -1735]] as const).map(([x, y]): Standing => [y, pew(x, y)]),
    ...([[250, -2035], [510, -2035], [252, -2240], [508, -2240], [246, -1430], [514, -1430]] as const).map(([x, y]): Standing => [y, candelabra(x, y)]),
    [-2460, angel(186, -2440, 1)], [-2461, angel(574, -2440, 1)],
  ],
  scatter: [
    { n: 16, r: 24, draw: (kit, x, y) => kit.column(x, y, 1) },
    { n: 8, r: 28, draw: (_, x, y) => angel(x, y, 0.85) },
    { n: 14, r: 19, draw: (_, x, y) => candelabra(x, y) },
    { n: 26, r: 18, draw: (_, x, y) => candles(x, y) },
  ],
  keepOff: [
    ...crowd(3),
    ...Array.from({ length: 24 }, (_, i) => [270, 380, 490].map((x) => ({ x, y: -1250 - i * 55, r: 64 }))).flat(),
    ...Array.from({ length: 10 }, (_, i) => [ARMS.y0 + 40, ARMS.y1 - 40].map((y) => ({ x: i * 84, y, r: 70 }))).flat(),
    ...CHAPELS.map((id) => ({ x: spot(id).x, y: spot(id).y - 6, r: 104 })), { x: 200, y: -2170, r: 60 }, { x: 560, y: -2170, r: 60 },
    ...[170, 590].map((x) => ({ x, y: -2390, r: 96 })), ...Array.from({ length: 12 }, (_, i) => ({ x: i * 70, y: END - 80, r: 90 })),
  ],
};

// --- What bars the way, each from a foot at (60, 90).
const goldGates = (open: boolean) => {
  const bars = (x: number, k: number) => `<g transform="translate(${x} 0) scale(${open ? 0.42 * k : k} 1)">${P.inked('M3 94 V34 Q20 14 47 6 V94 M18 94 V26 M33 94 V16 M3 60 H47 M3 88 H47', 4.4, GOLD)}<circle cx="25" cy="60" r="8" fill="${GOLD_HI}" ${K} stroke-width="2.6"/></g>`;
  return `${bars(10, 1)}${bars(110, -1)}${[0, 120].map((x) => `${box(x - 13, 14, 26, 82, STONE)}${box(x - 17, 4, 34, 13, STONE_LO)}<circle cx="${x}" cy="-6" r="10" fill="${GOLD}" ${K} stroke-width="3"/>`).join('')}`;
};
const bushes = (at: readonly (readonly [number, number, number])[]) => `${at.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r + 3}" fill="${P.INK}"/>`).join('')}${at.map(([x, y, r], i) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${LOOK.leaf[i % 2]}"/>`).join('')}${at.map(([x, y, r]) => stroke(`M${n1(x - r * 0.5)} ${n1(y - r * 0.25)} q${n1(r * 0.2)} ${n1(-r * 0.4)} ${n1(r * 0.6)} ${n1(-r * 0.4)}`, 4, LOOK.leafHi)).join('')}`;
const blooms = (at: readonly Pair[]) => at.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="5.4" fill="${i % 2 ? '#ffb3c8' : WHITE}" ${K} stroke-width="2"/><circle cx="${x}" cy="${y}" r="1.8" fill="#ffb020"/>`).join('');
const bank = (lit: boolean) => {
  const row = (y: number, at: readonly number[], h: number) => at.map((x, i) => candle(x, y, h + (i % 3) * 7, lit, 11)).join('');
  return lit
    ? `${box(2, 20, 116, 12, GOLD)}${row(20, [12, 28, 44, 60, 76, 92, 108], 12)}${box(-4, 54, 128, 12, GOLD)}${row(54, [6, 24, 42, 60, 78, 96, 114], 14)}${box(-10, 86, 140, 12, GOLD)}${row(86, [0, 20, 40, 60, 80, 100, 120], 13)}`
    : `${[-14, 100].map((x) => `${box(x, 86, 34, 12, GOLD)}${candle(x + 9, 86, 20, false, 11)}${candle(x + 25, 86, 12, false, 11)}`).join('')}`;
};
const heap = `<g transform="rotate(-9 60 70)">${pew(60, 96, 104)}</g><g transform="rotate(14 60 50)">${pew(64, 66, 96)}</g><g transform="rotate(-38 40 30)">${pew(46, 38, 80)}</g>`;
const cell = (lit: boolean) =>
  `${shape('M6 94 V26 Q60 -30 114 26 V94 H98 V34 Q60 -8 22 34 V94 Z', STONE, 3.8)}${lit ? '' : `${shape('M22 94 V34 Q60 -8 98 34 V94 Z', '#5a4c6c', 3.4)}${stroke('M36 94 V28 M84 94 V28', 3, P.INK)}`}<g transform="translate(${lit ? -46 : 0} ${lit ? 4 : 0})">${oval(60, 94, 27, 9, GOLD, `${K} stroke-width="3.2"`)}${shape('M44 92 V30 Q50 24 60 27 Q70 23 76 30 V92 Q60 98 44 92 Z', WHITE, 3.6)}${stroke('M51 38 V56 M69 34 V48', 5, '#e8dcc4')}${lit ? flame(60, 26, 2) : stroke('M60 26 v-11 q3 -4 6 -3', 3.4, P.INK)}</g>`;
const bee = (x: number, y: number, k = 1) => `<g transform="translate(${x} ${y}) scale(${k} 1)">${oval(-2, -8, 6, 4.4, '#e6f4ff', `${K} stroke-width="2"`)}${oval(5, -8, 5, 4, '#e6f4ff', `${K} stroke-width="2"`)}${oval(0, 0, 11, 8, '#ffd040', `${K} stroke-width="2.6"`)}${stroke('M-3 -6 V6 M3 -6.4 V6.4', 3, P.INK)}</g>`;
const BEES: readonly (readonly [number, number, number])[] = [[36, 12, 1], [70, 0, -1], [88, 34, 1], [52, 40, -1], [30, 66, 1], [74, 68, -1], [98, 80, 1], [12, 38, -1], [54, 92, 1]];
const STAIR_AT = 60 + crossAt('westTerrace>lookoutStep', LEDGES[1].foot) - pathsOf(map).find((p) => p.gate?.id === 'brokenStair')!.barAt!.x;
const stairFoot = 90 + (LEDGES[1].foot - pathsOf(map).find((p) => p.gate?.id === 'brokenStair')!.barAt!.y);
const FLOCK: readonly (readonly [number, number, 1 | -1])[] = [[20, 60, 1], [50, 52, -1], [80, 56, 1], [106, 64, -1], [4, 82, 1], [36, 80, 1], [66, 78, -1], [96, 86, 1], [20, 104, -1], [52, 102, 1], [82, 106, -1]];
const guard = (x: number, k: 1 | -1, up: boolean) =>
  `<g transform="translate(${x} 0) scale(${k} 1)">${box(-20, 82, 40, 14, STONE_LO)}${shape('M-15 82 Q-19 40 -12 26 H12 Q19 40 15 82 Z', '#cfc8da', 3.4)}${shape('M-14 24 V4 Q0 -14 14 4 V24 Q0 32 -14 24 Z', '#e2dcec', 3.4)}${stroke('M-2 10 H12', 4.4, P.INK)}${stroke('M0 -8 Q-10 -22 -20 -12', 9, P.INK)}${stroke('M0 -8 Q-10 -22 -20 -12', 4.6, '#cfc8da')}${shape('M-22 44 H-2 V60 Q-6 72 -12 74 Q-20 70 -22 60 Z', '#a89cc0')}${up ? P.inked('M22 94 V-24', 4.6, GOLD) + shape('M22 -44 L29 -24 H15 Z', WHITE, 2.8) : ''}</g>`;
const spears = P.inked('M14 82 L98 2 M106 82 L22 2', 4.6, GOLD) + shape('M112 -12 L105 9 L92 -4 Z M8 -12 L15 9 L28 -4 Z', WHITE, 2.8);
const doorOnWall = (real: boolean) =>
  real
    ? `${shape('M10 94 V30 Q60 -26 110 30 V94 H94 V38 Q60 0 26 38 V94 Z', '#b490e0', 3.8)}${shape('M26 38 L6 48 V106 L26 94 Z', WOOD_HI)}<circle cx="11" cy="76" r="3.4" fill="${GOLD}" ${K} stroke-width="2"/>`
    : `${box(-8, -14, 136, 108, STONE, 2, 3.6)}<path d="M26 92 V38 Q60 0 94 38 V92 Z" fill="#dcc4f0" stroke="#8a5ac0" stroke-width="5" stroke-dasharray="11 7" stroke-linecap="round"/>${stroke('M60 24 V88 M36 56 h14 M70 56 h14', 4, '#b490e0')}<circle cx="70" cy="66" r="5" fill="#8a5ac0"/>${stroke('M104 84 L122 58', 8, P.INK)}${stroke('M104 84 L122 58', 4, WOOD_HI)}${shape('M98 94 Q94 84 104 80 L110 86 Q108 94 98 94 Z', '#8a5ac0', 2.4)}`;
const PIPES = [30, 46, 62, 76, 62, 46, 30];
const organPart = (from: number, to: number) => PIPES.slice(from, to).map((h, i) => {
  const x = 6 + (from + i) * 16;
  return `${shape(`M${x} 58 V${34 - h} q6 -7 12 0 V58 Z`, GOLD, 2.8)}${stroke(`M${x + 4} ${40 - h} V46`, 2.6, GOLD_HI)}${oval(x + 6, 48, 3.4, 2.4, P.INK)}`;
}).join('');
const organ = `${organPart(0, 7)}${box(-4, 56, 128, 40, WOOD)}${box(14, 64, 92, 11, WHITE, 2)}${stroke('M24 64 v7 M33 64 v7 M47 64 v7 M56 64 v7 M65 64 v7 M79 64 v7 M88 64 v7', 4, P.INK)}${stroke('M8 86 H112', 3, WOOD_HI)}`;
const note = (x: number, y: number) => `${stroke(`M${x} ${y} V${y - 18} L${x + 11} ${y - 21} V${y - 4}`, 3.4, P.INK)}${oval(x - 3, y, 4.6, 3.4, P.INK)}${oval(x + 8, y - 4, 4.6, 3.4, P.INK)}`;
const beams = Array.from({ length: 14 }, (_, i) => (i * Math.PI) / 7).map((a) => `M60 40 L${n1(60 + Math.cos(a - 0.12) * 84)} ${n1(40 + Math.sin(a - 0.12) * 70)} L${n1(60 + Math.cos(a + 0.12) * 84)} ${n1(40 + Math.sin(a + 0.12) * 70)} Z`).join(' ');

const gates: Record<string, GateArt> = {
  hedge: {
    shut: `${bushes([[4, 74, 22], [116, 74, 22], [32, 58, 26], [88, 58, 26], [60, 46, 27], [30, 86, 18], [90, 86, 18], [60, 82, 22]])}${stroke('M48 60 V86 M60 56 V88 M72 60 V86 M46 70 H74', 7, P.INK)}${stroke('M48 60 V86 M60 56 V88 M72 60 V86 M46 70 H74', 3, GOLD)}${blooms([[22, 48], [42, 36], [80, 40], [100, 56], [14, 78], [108, 84]])}`,
    open: `${bushes([[-2, 74, 22], [122, 74, 22], [2, 54, 17], [118, 54, 17]])}${[20, 100].map((x) => `${box(x - 5, 42, 10, 52, STONE)}<circle cx="${x}" cy="36" r="7" fill="${GOLD}" ${K} stroke-width="2.6"/>`).join('')}${blooms([[-8, 62], [8, 82], [116, 60], [130, 80]])}`, badge: 102,
  },
  candles: { shut: bank(true), open: bank(false), badge: 116 },
  pews: { shut: heap, open: `<g transform="translate(-46 -34) scale(0.8)">${heap}</g>`, badge: 104 },
  unlit: { shut: cell(false), open: cell(true), badge: -18 },
  bellYard: { shut: goldGates(false), open: goldGates(true) },
  bees: { shut: `${hive(4, 94)}${hive(116, 90)}${BEES.map(([x, y, k]) => bee(x, y, k)).join('')}`, open: `${hive(4, 94)}${hive(116, 90)}${bee(2, 46, 1)}${bee(118, 42, -1)}${stroke('M14 28 h8 l-8 9 h8 M126 22 h7 l-7 8 h7', 3, P.INK)}`, badge: 116 },
  brokenStair: {
    shut: `<g transform="translate(${n1(STAIR_AT)} ${stairFoot})">${box(-38, -RISE - 3, 76, RISE + 8, '#8a6440', 2, 3.2)}${shape(`M-38 5 V-8 L-20 -2 L-6 5 Z M38 -${RISE} V-24 L18 -${RISE - 4} L12 -${RISE + 3} H38 Z`, STONE)}${[-1, 1].map((k) => box(k * 38 - 6, -RISE - 8, 12, RISE + 16, STONE_LO, 2, 3)).join('')}${box(-34, 12, 34, 11, STONE)}<g transform="rotate(16 18 20)">${box(4, 12, 34, 11, STONE)}</g>${box(-10, 25, 32, 11, STONE)}</g>`,
    open: `<g transform="translate(${n1(STAIR_AT)} ${stairFoot})">${stair(0, 0, 76)}${[-1, 1].map((k) => `<circle cx="${k * 38}" cy="-${RISE + 14}" r="7" fill="#b490e0" ${K} stroke-width="2.8"/>`).join('')}</g>`, badge: 84,
  },
  doves: { shut: FLOCK.map(([x, y, k]) => dove(x, y, k, 1.2)).join(''), open: dove(-12, 50, 1, 1.1) + dove(132, 60, -1, 1.1) + dove(130, 100, -1, 1.1), badge: 80 },
  fallenBell: {
    shut: `<g transform="rotate(17 60 50)">${bell(60, -18, 1.76)}</g>${stroke('M34 -26 Q50 -44 66 -20', 9, P.INK)}${stroke('M34 -26 Q50 -44 66 -20', 4.4, WOOD_HI)}`,
    open: `${bell(60, -58, 1)}${[2, 118].map((x) => box(x - 7, -60, 14, 154, WOOD)).join('')}${box(-14, -72, 148, 15, WOOD_HI)}`, badge: 128,
  },
  choirDoors: { shut: goldGates(false), open: goldGates(true) },
  paintedDoor: { shut: doorOnWall(false), open: doorOnWall(true), badge: -18 },
  stoneGuards: { shut: guard(6, 1, false) + guard(114, -1, false) + spears, open: guard(-8, 1, true) + guard(128, -1, true), badge: -18 },
  organ: { shut: organ, open: `<g transform="translate(0 -64)">${organ}</g>${note(-14, -70)}${note(126, -90)}`, badge: 128 },
  glare: {
    shut: `<path d="${beams}" fill="#fff3b0" opacity="0.85"/>${oval(60, 44, 56, 50, '#ffe680', 'opacity="0.85"')}${oval(60, 44, 44, 40, '#fff6cc')}${oval(60, 44, 28, 26, '#ffffff')}`,
    open: `${box(-8, -24, 136, 11, GOLD)}<circle cx="-10" cy="-18" r="8" fill="${GOLD}" ${K} stroke-width="2.8"/><circle cx="130" cy="-18" r="8" fill="${GOLD}" ${K} stroke-width="2.8"/>${shape('M-4 -14 H38 Q34 30 12 46 Q20 70 14 94 H-8 Z M124 -14 H82 Q86 30 108 46 Q100 70 106 94 H128 Z', '#5f4f86', 3.4)}${stroke('M8 -10 Q8 24 2 40 M22 -10 Q20 20 10 38 M112 -10 Q112 24 118 40 M98 -10 Q100 20 110 38', 3, '#8a78b4')}`, badge: 118,
  },
};

export const holySanctumLand: Land = {
  areas: [cloister, bellYard, choir],
  gates,
  bare: ['garden'],
  endsAt: { brokenStair: 0.32 },
};
