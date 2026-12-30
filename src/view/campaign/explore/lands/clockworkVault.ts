import { clockworkVaultMap as map } from '../../../../data/maps/clockworkVault';
import { pathsOf } from '../../../../run/campaignMap';
import { props as P, ROAD_PLACES, type RoadLook } from '../../../run/roadScenery';
import { groundOver, type AreaLand, type GateArt, type Land, type Standing } from '../land';

const W = map.width;
const K = `stroke="${P.INK}" stroke-linejoin="round" stroke-linecap="round"`;
const LOOK: RoadLook = { ...ROAD_PLACES.wildsEdge.look, leaf: ['#5f9e6a', '#4f8e5e'], leafHi: '#8cc88a', rock: '#8a94ae', rockHi: '#c8d2e6', trunk: '#8a5540' };
const BRASS = '#e0a93e';
const BRASS_HI = '#ffe08a';
const BRASS_LO = '#a8742e';
const STEEL = '#8a94ae';
const STEEL_HI = '#c8d2e6';
const WOOD = '#8a5540';
const WOOD_HI = '#b87a55';
const TEAL = '#2f6a72';
const CREAM = '#fff6dc';
const DARK = '#2e2844';

const spot = (id: string) => map.spots[id];
const bar = (id: string) => pathsOf(map).find((p) => p.gate?.id === id)!.barAt!;
const n1 = (v: number) => v.toFixed(1);
const oval = (x: number, y: number, rx: number, ry: number, fill: string, more = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;
const box = (x: number, y: number, w: number, h: number, fill: string, r = 3, w0 = 3) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${K} stroke-width="${w0}"/>`;
const stroke = (d: string, w: number, c: string) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
/** Room for the sprites: a fight stands three abreast, a Guardian's side wider still, and a tent goes up beside a camp. */
const crowd = (area: number) =>
  Object.values(map.spots).flatMap((s) => {
    if (s.area !== area) return [];
    if (s.kind === 'camp') return [{ x: s.x - 80, y: s.y - 30, r: 56 }];
    const wide = s.kind === 'boss' ? [-210, -120, 120, 210] : s.kind === 'fight' ? [-80, 80] : [];
    return wide.map((dx) => ({ x: s.x + dx, y: s.y - 26, r: s.kind === 'boss' ? 64 : 42 }));
  });
const room = (...at: readonly (readonly [number, number, number])[]) => at.map(([x, y, r]) => ({ x, y: y - r * 0.5, r }));

// --- Gears, standing up or lying in the floor.
const cog = (x: number, y: number, r: number, teeth: number, flat = 1, turn = 0) => {
  const step = (Math.PI * 2) / teeth;
  const deep = Math.min(r * 0.2, 20);
  const at = (a: number, d: number) => `${n1(x + Math.cos(a) * d)} ${n1(y + Math.sin(a) * d * flat)}`;
  return `M${Array.from({ length: teeth }, (_, i) => {
    const a = i * step + turn;
    return `${at(a - step * 0.3, r)} L${at(a - step * 0.18, r + deep)} L${at(a + step * 0.18, r + deep)} L${at(a + step * 0.3, r)}`;
  }).join(' L')} Z`;
};
const gear = (x: number, y: number, r: number, c = BRASS, hi = BRASS_HI, turn = 0) =>
  `<path d="${cog(x, y, r, 9, 1, turn)}" fill="${c}" ${K} stroke-width="3"/>${stroke(`M${n1(x - r * 0.7)} ${n1(y - r * 0.2)} A${n1(r * 0.73)} ${n1(r * 0.73)} 0 0 1 ${n1(x)} ${n1(y - r * 0.73)}`, r * 0.13, hi)}<circle cx="${x}" cy="${y}" r="${n1(r * 0.36)}" fill="${DARK}" ${K} stroke-width="2.6"/>`;
const sunk = (x: number, y: number, r: number, c: string, turn = 0) =>
  `<path d="${cog(x, y, r, 12, 0.55, turn)}" fill="${c}" ${K} stroke-width="2.6"/>${oval(x, y, r * 0.7, r * 0.38, 'none', `stroke="${P.INK}" stroke-width="2" opacity="0.35"`)}${oval(x, y, r * 0.24, r * 0.13, DARK, `${K} stroke-width="2.4"`)}`;
const FLATNESS = 0.75;
/** One of the two great gears: a floor of its own, its holes turned out of the way of the path in. */
const greatGear = (x: number, y: number, r: number, c: string, side: string, hi: string, holes: number) => {
  const hole = (a: number) => {
    const p = (d: number, s: number) => `${n1(x + Math.cos(a + s) * r * d)} ${n1(y + Math.sin(a + s) * r * d * FLATNESS)}`;
    return `<path d="M${p(0.5, -0.36)} L${p(0.8, -0.4)} Q${p(0.9, 0)} ${p(0.8, 0.4)} L${p(0.5, 0.36)} Q${p(0.46, 0)} ${p(0.5, -0.36)} Z" fill="${DARK}" ${K} stroke-width="3"/>`;
  };
  return `<path d="${cog(x, y + 17, r, 18, FLATNESS)}" fill="${side}" ${K} stroke-width="3.4"/><path d="${cog(x, y, r, 18, FLATNESS)}" fill="${c}" ${K} stroke-width="3.4"/>${oval(x, y, r * 0.93, r * 0.93 * FLATNESS, 'none', `stroke="${hi}" stroke-width="4" opacity="0.8"`)}${[0, 1, 2, 3, 4].map((i) => hole(holes + (i * Math.PI * 2) / 5)).join('')}${oval(x, y, r * 0.42, r * 0.42 * FLATNESS, c, `${K} stroke-width="3"`)}`;
};

// --- What stands about.
const hands = (x: number, y: number, r: number, h: number, m: number, c = P.INK, w = 2.6) => stroke(`M${x} ${y} L${n1(x + Math.sin(h) * r * 0.5)} ${n1(y - Math.cos(h) * r * 0.5)} M${x} ${y} L${n1(x + Math.sin(m) * r * 0.74)} ${n1(y - Math.cos(m) * r * 0.74)}`, w, c);
const ticks = (x: number, y: number, r: number, w: number, c = P.INK) => stroke(Array.from({ length: 12 }, (_, i) => (i * Math.PI) / 6).map((a) => `M${n1(x + Math.sin(a) * r * 0.84)} ${n1(y - Math.cos(a) * r * 0.84)} L${n1(x + Math.sin(a) * r * 0.72)} ${n1(y - Math.cos(a) * r * 0.72)}`).join(''), w, c);
const face = (x: number, y: number, r: number, h: number | null, m = 0) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${BRASS}" ${K} stroke-width="3"/><circle cx="${x}" cy="${y}" r="${n1(r * 0.8)}" fill="${CREAM}" ${K} stroke-width="2.4"/>${r > 12 ? ticks(x, y, r * 0.88, r > 26 ? 3 : 1.8) : ''}${h === null ? '' : hands(x, y, r * 0.8, h, m, P.INK, r > 26 ? 4.4 : 2.4)}`;
const tallClock = (x: number, y: number, s = 1, h = 1, m = 4) =>
  `${P.shadow(x, y + 1, 20 * s)}<g transform="translate(${x} ${y}) scale(${s})">${box(-17, -8, 34, 9, WOOD)}${box(-13, -66, 26, 58, WOOD)}${box(-8, -58, 16, 42, DARK, 3, 2.4)}<path d="M0 -58 V-30" stroke="${BRASS}" stroke-width="2.6"/><circle cx="0" cy="-26" r="6" fill="${BRASS}" ${K} stroke-width="2"/><path d="M-19 -66 V-96 Q0 -118 19 -96 V-66 Z" fill="${WOOD_HI}" ${K} stroke-width="3"/>${face(0, -84, 13, h, m)}</g>`;
const coins = (x: number, y: number, s = 1) =>
  P.shadow(x, y + 1, 18 * s) + [[-10, 3], [10, 4], [0, 5]].map(([dx, n], k) => Array.from({ length: n }, (_, i) => `<path d="M${n1(x + dx * s - 9 * s)} ${n1(y + (k === 2 ? 4 : 0) - i * 5 * s)} v${-4 * s} a${9 * s} ${3.6 * s} 0 0 1 ${18 * s} 0 v${4 * s} a${9 * s} ${3.6 * s} 0 0 1 ${-18 * s} 0" fill="${i === n - 1 ? BRASS_HI : BRASS}" ${K} stroke-width="2.2"/>`).join('')).join('');
const spring = (x: number, y: number, s = 1) => {
  const d = `M${x - 9 * s} ${y - 2} ${Array.from({ length: 5 }, (_, i) => `q${9 * s} ${7 * s} ${18 * s} 0 q${-9 * s} ${-9 * s} ${-18 * s} ${i === 4 ? -4 * s : -8 * s}`).join(' ')}`;
  return P.shadow(x, y + 2, 14 * s) + stroke(d, 7.4, P.INK) + stroke(d, 3.6, STEEL_HI);
};
const bolt = (x: number, y: number) => `<path d="M${x - 8} ${y} l4 -7 h8 l4 7 l-4 7 h-8 Z" fill="${STEEL}" ${K} stroke-width="2.4"/><circle cx="${x}" cy="${y}" r="3" fill="${DARK}"/>`;
const plant = (x: number, y: number) =>
  `${P.shadow(x, y + 1, 14)}${[[-20, -40, -14], [20, -42, 14], [-9, -56, -9], [10, -54, 9], [0, -46, 0]].map(([dx, dy, b]) => `<path d="M${x} ${y - 18} Q${x + b * 1.6 - 5} ${y - 34} ${x + dx} ${y + dy} Q${x + b * 0.5 + 6} ${y - 32} ${x} ${y - 18} Z" fill="${dx > 0 ? LOOK.leaf[0] : LOOK.leafHi}" ${K} stroke-width="2.4"/>`).join('')}<path d="M${x - 13} ${y - 20} H${x + 13} L${x + 9} ${y} H${x - 9} Z" fill="${TEAL}" ${K} stroke-width="2.6"/>`;
const desk = (x: number, y: number) =>
  `${P.shadow(x, y + 1, 34)}${box(x - 32, y - 26, 64, 26, WOOD)}${box(x - 25, y - 19, 20, 12, WOOD_HI, 2, 2)}${box(x + 5, y - 19, 20, 12, WOOD_HI, 2, 2)}${box(x - 37, y - 33, 74, 9, WOOD_HI)}<path d="M${x - 24} ${y - 34} v-13 h22 v13 Z" fill="${CREAM}" ${K} stroke-width="2.4"/>${stroke(`M${x - 19} ${y - 42} h12 M${x - 19} ${y - 38} h8`, 1.8, STEEL)}${coins(x + 18, y - 33, 0.55)}`;
const piston = (x: number, y: number, h: number) =>
  `${P.shadow(x, y + 1, 20)}${box(x - 5, y - h - 22, 10, 40, STEEL_HI)}${box(x - 13, y - h - 30, 26, 11, STEEL)}${box(x - 16, y - h, 32, h, TEAL, 5)}${stroke(`M${x - 8} ${y - h + 9} V${y - 14}`, 4, '#6fb0b0')}${box(x - 20, y - 11, 40, 12, BRASS)}${box(x - 20, y - h - 3, 40, 10, BRASS)}`;
const boxes = (x: number, y: number, cols: number, rows: number) => {
  const c = (i: number, k: number) => `${box(x + i * 30, y + k * 26, 30, 26, (i + k) % 3 ? '#7f7aa6' : '#958fbc', 2, 2.4)}<circle cx="${x + i * 30 + 15}" cy="${y + k * 26 + 13}" r="4" fill="${BRASS}" ${K} stroke-width="1.8"/>`;
  return Array.from({ length: cols * rows }, (_, i) => c(i % cols, Math.floor(i / cols))).join('');
};
const conveyor = (x0: number, x1: number, y: number) =>
  `${box(x0, y, x1 - x0, 24, '#5a5470', 12, 3.4)}${stroke(`M${x0 + 12} ${y + 5} H${x1 - 12}`, 3, '#8d86a8')}${Array.from({ length: Math.floor((x1 - x0) / 34) }, (_, i) => `<circle cx="${x0 + 18 + i * 34}" cy="${y + 14}" r="6.4" fill="${BRASS}" ${K} stroke-width="2.4"/>`).join('')}`;
const parcel = (x: number, y: number, c: string) => `${box(x - 15, y - 24, 30, 24, c)}<path d="M${x} ${y - 24} V${y} M${x - 15} ${y - 13} H${x + 15}" stroke="#c4504a" stroke-width="4"/>${box(x - 15, y - 24, 30, 24, 'none')}`;
const plates = (from: number, to: number, w: number, h: number, c: string) => {
  let d = '';
  for (let y = from, row = 0; y > to; y -= h, row++) {
    d += `M0 ${y} H${W}`;
    for (let x = row % 2 ? w * 0.5 : w; x < W; x += w) d += `M${x} ${y} V${Math.max(to, y - h)}`;
  }
  return `<path d="${d}" stroke="${c}" stroke-width="2.4" opacity="0.28" fill="none"/>`;
};

// --- The Counting Hall: a red carpet, and rooms with a wall behind and a door in front.
const PARQUET = '#cfa56a';
const WALL = '#4d7f84';
const ROOMS = [
  { id: 'cloaks', door: null, x0: -10, x1: 268, floor: '#b98a92' },
  { id: 'parcels', door: 'pendulum', x0: 492, x1: W + 10, floor: '#a9b38a' },
  { id: 'letters', door: 'waxSeal', x0: -10, x1: 268, floor: '#9a94bc' },
  { id: 'deposits', door: 'waterClock', x0: -10, x1: 268, floor: '#86aeb8' },
  { id: 'parlour', door: 'grandfather', x0: 492, x1: W + 10, floor: '#c88f74' },
] as const;
const cloakDoor = (() => {
  const at = pathsOf(map).find((p) => p.key === 'firstDoors>cloaks')!.points;
  return at[Math.round(at.length * 0.68)];
})();
const doorOf = (r: (typeof ROOMS)[number]) => (r.door ? bar(r.door) : cloakDoor);
const back = (r: (typeof ROOMS)[number]) => spot(r.id).y - 62;
const chamber = (r: (typeof ROOMS)[number]) => {
  const y = back(r);
  const foot = doorOf(r).y;
  const w = r.x1 - r.x0;
  return `${box(r.x0, y, w, foot - y, r.floor, 0, 3.4)}<rect x="${r.x0}" y="${y}" width="${w}" height="12" fill="${P.INK}" opacity="0.16"/>${box(r.x0, y - 60, w, 60, WALL, 0, 3.4)}<path d="M${r.x0} ${y - 22} H${r.x1}" stroke="${P.INK}" stroke-width="2" opacity="0.4"/><path d="M${r.x0} ${y - 9} H${r.x1}" stroke="#376469" stroke-width="14"/>${box(r.x0, y - 68, w, 10, BRASS, 0)}`;
};
const front = (r: (typeof ROOMS)[number]): Standing => {
  const { x, y } = doorOf(r);
  const gap = r.door ? 44 : 32;
  const wall = (a: number, b: number) => (b - a > 6 ? `${box(a, y - 22, b - a, 24, WALL, 0, 3.4)}${box(a, y - 28, b - a, 9, BRASS, 0)}` : '');
  const posts = r.door ? '' : [x - gap, x + gap].map((p) => `${box(p - 7, y - 52, 14, 56, WOOD)}${box(p - 10, y - 60, 20, 10, BRASS)}`).join('');
  return [y, wall(r.x0, x - gap) + wall(x + gap, r.x1) + posts];
};
const wallClock = (x: number, y: number, h: number, m: number) => face(x, y, 19, h, m);
const hook = (x: number, y: number, c: string) => `<circle cx="${x}" cy="${y - 4}" r="3" fill="${BRASS_HI}" ${K} stroke-width="1.8"/><path d="M${x - 9} ${y + 34} Q${x - 11} ${y + 4} ${x} ${y} Q${x + 11} ${y + 4} ${x + 9} ${y + 34} Z" fill="${c}" ${K} stroke-width="2.4"/>`;

const countingHall: AreaLand = {
  look: LOOK,
  ground: PARQUET,
  under: () => [
    `<rect y="${map.areas[0].top}" width="${W}" height="${map.bottom - map.areas[0].top}" fill="${PARQUET}"/>`,
    plates(map.bottom, map.areas[0].top, 84, 28, '#8a5a3a'),
    oval(620, 1430, 130, 60, '#b98a52', 'opacity="0.5"'),
    `<path d="M320 330 V1560 H440 V330 Z" fill="#b8464a" ${K} stroke-width="3.4"/><path d="M332 330 V1548 H428 V330" fill="none" stroke="${BRASS}" stroke-width="4"/>${Array.from({ length: 15 }, (_, i) => `<path d="M${322 + i * 8.4} 1561 v10" ${K} stroke-width="3" stroke="${BRASS_LO}"/>`).join('')}`,
    ...ROOMS.map(chamber),
  ],
  standing: (kit) => [
    ...ROOMS.map(front),
    [1650, conveyor(-30, W + 30, 1640)], [1651, parcel(120, 1645, '#d9a066') + parcel(262, 1645, '#e2b26a') + parcel(520, 1645, '#d9a066') + parcel(668, 1645, '#c98a4a')],
    [back(ROOMS[0]), [40, 74, 176, 210].map((x, i) => hook(x, back(ROOMS[0]) - 48, ['#c4504a', '#5f7ab0', '#e0a93e', '#5f9e6a'][i])).join('')],
    [back(ROOMS[1]) + 8, [548, 582, 706, 738].map((x, i) => kit.crate(x, back(ROOMS[1]) + 12 + (i % 2) * 4)).join('') + wallClock(640, back(ROOMS[1]) - 38, 2, 5)],
    [back(ROOMS[2]), Array.from({ length: 18 }, (_, i) => box(14 + (i % 9) * 26, back(ROOMS[2]) - 52 + Math.floor(i / 9) * 22, 26, 22, i % 4 === 1 ? CREAM : WOOD_HI, 2, 2.2)).join('')],
    [back(ROOMS[3]), boxes(14, back(ROOMS[3]) - 54, 8, 2)],
    [back(ROOMS[4]), `${wallClock(560, back(ROOMS[4]) - 38, 4, 1)}${wallClock(712, back(ROOMS[4]) - 38, 1, 3)}`],
    
    [1200, desk(110, 1235)], [1240, desk(560, 1240)], [1241, coins(680, 1240)],
    [340, tallClock(240, 330, 1.25, 1, 5.6)], [341, tallClock(524, 330, 1.25, 5.2, 0.7)],
    [905, tallClock(290, 880, 0.95, 3, 1)], [720, plant(520, 700)], [600, desk(80, 605)], [606, coins(170, 606)],
  ],
  scatter: [
    { n: 9, r: 20, draw: (_, x, y) => plant(x, y) },
    { n: 8, r: 25, draw: (_, x, y, rnd) => tallClock(x, y, 0.8 + rnd() * 0.2, rnd() * 6, rnd() * 6) },
    { n: 12, r: 18, draw: (_, x, y) => coins(x, y) },
    { n: 9, r: 16, draw: (kit, x, y) => kit.crate(x, y) },
    { n: 12, r: 12, draw: (_, x, y) => bolt(x, y) },
  ],
  keepOff: [
    ...crowd(1),
    ...Array.from({ length: 24 }, (_, i) => ({ x: 380, y: 330 + i * 54, r: 66 })),
    ...ROOMS.flatMap((r) => [0.12, 0.37, 0.62, 0.88].flatMap((k) => [-80, -20, 40].map((dy) => ({ x: r.x0 + (r.x1 - r.x0) * k, y: spot(r.id).y + dy, r: 54 })))),
    ...Array.from({ length: 12 }, (_, i) => ({ x: i * 70, y: 1640, r: 40 })),
    ...room([110, 1235, 38], [560, 1240, 38], [680, 1240, 20], [240, 330, 30], [524, 330, 30], [290, 880, 26], [520, 700, 20], [80, 605, 38], [170, 606, 20]),
  ],
};

// --- The Great Works: iron plates, and the way round them like a belt.
const PLATE = '#7d9a94';
const ONE = { x: spot('hub').x, y: spot('hub').y, r: 150 };
const TWO = { x: spot('hub2').x, y: spot('hub2').y, r: 136 };
const PIT = { rx: 198, ry: 158 };
const greatWorks: AreaLand = {
  look: LOOK,
  ground: PLATE,
  under: () => [
    groundOver(map, 236, map.areas[1].top, PLATE), plates(220, map.areas[1].top, 152, 110, '#33504e'),
    ...([[150, -160, 170, 190], [620, -40, 170, 170], [200, -780, 190, 190], [520, -980, 230, 110]] as const).map(([x, y, rx, ry]) => oval(x, y, rx, ry, '#698782', 'opacity="0.6"')),
    ...([[62, -120, 46, BRASS_LO, 0], [92, -258, 40, STEEL, 0.2], [52, -330, 26, BRASS_LO, 0], [700, 40, 34, STEEL, 0.1], [690, -960, 44, BRASS_LO, 0], [350, -430, 24, BRASS_LO, 0.1], [300, 40, 26, BRASS_LO, 0], [330, -1080, 38, STEEL, 0.1], [650, -1080, 28, STEEL, 0], [60, -590, 34, BRASS_LO, 0.1]] as const).map(([x, y, r, c, t]) => sunk(x, y, r, c, t)),
    oval(TWO.x, TWO.y + 8, PIT.rx + 9, PIT.ry + 9, '#5b7772', `${K} stroke-width="3.4"`), oval(TWO.x, TWO.y + 8, PIT.rx, PIT.ry, DARK, `${K} stroke-width="3"`),
    greatGear(ONE.x, ONE.y, ONE.r, BRASS, BRASS_LO, BRASS_HI, 1.66), greatGear(TWO.x, TWO.y, TWO.r, STEEL, '#5a6480', STEEL_HI, 3.08),
  ],
  standing: () => [
    [210, piston(450, 206, 44)], [-1060, piston(270, -1040, 60)], [-1061, piston(690, -1010, 60)],
    [-240, piston(730, -230, 56)], [-520, piston(60, -500, 40)],
  ],
  scatter: [
    { n: 12, r: 24, draw: (_, x, y, rnd) => piston(x, y, 38 + rnd() * 26) },
    { n: 14, r: 22, draw: (_, x, y, rnd) => P.shadow(x, y + 1, 20) + gear(x, y - 19, 17, rnd() < 0.5 ? BRASS : STEEL, rnd() < 0.5 ? BRASS_HI : STEEL_HI, rnd()) },
    { n: 18, r: 16, draw: (_, x, y, rnd) => spring(x, y, 0.9 + rnd() * 0.4) },
    { n: 10, r: 16, draw: (kit, x, y) => kit.crate(x, y) },
    { n: 34, r: 12, draw: (_, x, y) => bolt(x, y) },
  ],
  keepOff: [
    ...crowd(2),
    { ...ONE, r: 178 }, { ...TWO, r: 170 }, { x: TWO.x - 100, y: TWO.y, r: 125 }, { x: TWO.x + 100, y: TWO.y, r: 125 },
    { x: 62, y: -120, r: 54 }, { x: 92, y: -258, r: 46 }, { x: 52, y: -330, r: 32 }, { x: 700, y: 40, r: 40 }, { x: 690, y: -960, r: 50 }, { x: 350, y: -430, r: 30 }, { x: 300, y: 40, r: 32 }, { x: 330, y: -1080, r: 44 }, { x: 650, y: -1080, r: 34 }, { x: 60, y: -590, r: 40 },
    ...room([450, 206, 24], [270, -1040, 24], [690, -1010, 24], [730, -230, 24], [60, -500, 24]),
  ],
};

// --- The Strongroom: a clock face in the floor, and the wall it all sits behind.
const VELVET = '#71618c';
const DIAL = { x: 380, y: -1790, rx: 330, ry: 278 };
const NIGHT = '#3b4478';
const VAULT_Y = -2560;
const around = (hour: number, k: number): readonly [number, number] => [DIAL.x + Math.sin((hour * Math.PI) / 6) * DIAL.rx * k, DIAL.y - Math.cos((hour * Math.PI) / 6) * DIAL.ry * k];
/** The ones a path or a spot would cover are left off. */
const NUMERALS = ['XII', '', 'II', 'III', '', 'V', '', 'VII', '', 'IX', 'X', ''];
const hand = (id: string, w: number) => {
  const d = `M${spot('fire3').x} ${spot('fire3').y} L${spot(id).x} ${spot(id).y}`;
  return stroke(d, w + 7, P.INK) + stroke(d, w, BRASS);
};
const strongroom: AreaLand = {
  look: LOOK,
  ground: VELVET,
  under: () => [
    groundOver(map, map.areas[1].top + 10, map.areas[2].top, VELVET), plates(-1200, map.areas[2].top, 126, 126, '#3a3054'),
    oval(380, -2390, 250, 110, '#8a78a8', 'opacity="0.6"'),
    oval(DIAL.x, DIAL.y + 12, DIAL.rx + 26, DIAL.ry + 24, BRASS_LO, `${K} stroke-width="3.4"`), oval(DIAL.x, DIAL.y, DIAL.rx + 26, DIAL.ry + 24, BRASS, `${K} stroke-width="3.4"`), oval(DIAL.x, DIAL.y, DIAL.rx, DIAL.ry, NIGHT, `${K} stroke-width="3.4"`),
    oval(DIAL.x, DIAL.y, DIAL.rx * 0.62, DIAL.ry * 0.62, '#4a5592', `stroke="${BRASS}" stroke-width="4"`),
    stroke(Array.from({ length: 60 }, (_, i) => i / 5).map((h) => `M${around(h, 0.97).map(n1).join(' ')} L${around(h, h % 1 ? 0.94 : 0.89).map(n1).join(' ')}`).join(''), 4, BRASS_HI),
    ...NUMERALS.map((t, i) => {
      const [x, y] = around(i, 0.77);
      return `<text x="${n1(x)}" y="${n1(y + 12)}" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="34" fill="${BRASS_HI}">${t}</text>`;
    }),
    hand('ten', 46), hand('two', 46), oval(DIAL.x, DIAL.y + 2, 74, 40, BRASS, `${K} stroke-width="3.4"`),
    // The wall at the end, its deposit boxes and its door.
    `${box(-10, -2690, W + 20, 184, '#5c5378', 0, 3.4)}${boxes(10, -2672, 7, 6)}${boxes(540, -2672, 7, 6)}${box(-10, -2512, W + 20, 12, BRASS, 0)}`,
    `<circle cx="380" cy="${VAULT_Y}" r="128" fill="${STEEL}" ${K} stroke-width="4"/><circle cx="380" cy="${VAULT_Y}" r="106" fill="${BRASS}" ${K} stroke-width="3.4"/><circle cx="380" cy="${VAULT_Y}" r="86" fill="${STEEL_HI}" ${K} stroke-width="3"/>${Array.from({ length: 12 }, (_, i) => (i * Math.PI) / 6).map((a) => `<circle cx="${n1(380 + Math.cos(a) * 117)}" cy="${n1(VAULT_Y + Math.sin(a) * 117)}" r="5" fill="${CREAM}" ${K} stroke-width="2"/>`).join('')}`,
  ],
  standing: () => [
    [-2470, coins(180, -2462, 1.3)], [-2471, coins(232, -2474, 1)], [-2472, coins(582, -2462, 1.3)], [-2473, coins(530, -2476, 1)],
    [-2440, coins(100, -2440, 1)], [-2441, coins(666, -2440, 1.1)],
  ],
  scatter: [
    { n: 11, r: 24, draw: (_, x, y, rnd) => tallClock(x, y, 0.85 + rnd() * 0.3, rnd() * 6, rnd() * 6) },
    { n: 26, r: 19, draw: (_, x, y, rnd) => coins(x, y, 0.9 + rnd() * 0.4) },
    { n: 10, r: 22, draw: (_, x, y, rnd) => P.shadow(x, y + 1, 20) + gear(x, y - 19, 17, BRASS, BRASS_HI, rnd()) },
    { n: 10, r: 20, draw: (_, x, y) => P.lamp(x, y) },
    { n: 16, r: 12, draw: (_, x, y) => bolt(x, y) },
  ],
  keepOff: [
    ...crowd(3),
    ...[0, 0.55, 0.95].flatMap((k) => Array.from({ length: 12 }, (_, i) => ({ x: around(i, k)[0], y: around(i, k)[1], r: 96 }))),
    ...Array.from({ length: 12 }, (_, i) => ({ x: i * 70, y: -2590, r: 100 })),
    ...room([180, -2462, 26], [232, -2474, 22], [582, -2462, 26], [530, -2476, 22], [100, -2440, 22], [666, -2440, 22], ),
  ],
};

// --- What bars the way, each from a foot at (60, 90).
const frame = (c = WOOD, cap = BRASS) => `<path d="M8 94 V6 H112 V94 H96 V22 H24 V94 Z" fill="${c}" ${K} stroke-width="3.6"/>${box(1, -4, 118, 12, cap)}`;
const leaves = (c: string, hi: string) => `${box(24, 22, 36, 70, c)}${box(60, 22, 36, 70, c)}${[30, 66].map((x) => `${box(x, 29, 24, 24, hi, 2, 2.2)}${box(x, 60, 24, 24, hi, 2, 2.2)}`).join('')}`;
const ajar = (c: string) => `<path d="M24 22 L10 30 V104 L24 92 Z M96 22 L110 30 V104 L96 92 Z" fill="${c}" ${K} stroke-width="3"/>`;
const bob = (turn: number) => `<g transform="rotate(${turn} 60 10)"><path d="M60 10 V52" ${K} stroke-width="11"/><path d="M60 10 V52" stroke="${STEEL_HI}" stroke-width="5"/><circle cx="60" cy="64" r="27" fill="${BRASS}" ${K} stroke-width="3.6"/><circle cx="60" cy="64" r="17" fill="none" stroke="${BRASS_LO}" stroke-width="3"/>${stroke('M42 56 Q48 46 58 44', 5, BRASS_HI)}</g>`;
const jar = (x: number, full: boolean) => `${box(x - 13, 86, 26, 10, BRASS)}<rect x="${x - 11}" y="22" width="22" height="64" rx="8" fill="#e4f4f6" ${K} stroke-width="3"/>${full ? `<path d="M${x - 9} 38 q5 -5 9 0 t9 0 V78 a6 6 0 0 1 -6 6 h-6 a6 6 0 0 1 -6 -6 Z" fill="#4fb4e0"/>` : oval(x, 81, 8, 2.6, '#4fb4e0')}${stroke(`M${x - 5} 30 V60`, 3, '#fff')}${box(x - 13, 14, 26, 10, BRASS)}`;
const grandfather = (awake: boolean) =>
  `${box(22, 78, 76, 18, WOOD)}${box(29, 14, 62, 66, WOOD)}${box(40, 24, 40, 48, DARK)}<path d="M60 24 V48" stroke="${BRASS}" stroke-width="4"/><circle cx="60" cy="54" r="11" fill="${BRASS}" ${K} stroke-width="2.6"/><path d="M16 18 V-36 Q60 -78 104 -36 V18 Z" fill="${WOOD_HI}" ${K} stroke-width="3.8"/><circle cx="60" cy="-16" r="29" fill="${BRASS}" ${K} stroke-width="3.2"/><circle cx="60" cy="-16" r="23" fill="${CREAM}" ${K} stroke-width="2.6"/>${awake ? '<circle cx="52" cy="-20" r="3.6" fill="#2b2340"/><circle cx="68" cy="-20" r="3.6" fill="#2b2340"/>' : stroke('M47 -21 q5 5 10 0 M63 -21 q5 5 10 0', 3, P.INK)}<path d="M60 -10 Q50 -14 42 -5 Q52 1 60 -6 Q68 1 78 -5 Q70 -14 60 -10 Z" fill="#fff" ${K} stroke-width="2.4"/>`;
const clockDoor = (open: boolean) =>
  `<path d="M4 94 V34 Q60 -34 116 34 V94 H100 V42 Q60 -8 20 42 V94 Z" fill="${STEEL}" ${K} stroke-width="4"/>${open ? '' : `<path d="M20 94 V42 Q60 -8 100 42 V94 Z" fill="${TEAL}" ${K} stroke-width="3.4"/><path d="M60 18 V94" ${K} stroke-width="3"/>${face(60, 56, 25, 5.4, 0)}`}${[[12, 78], [12, 56], [108, 78], [108, 56]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.4" fill="${CREAM}" ${K} stroke-width="1.8"/>`).join('')}${gear(60, -4, 11)}`;
const GREASE = 'M8 60 Q2 30 26 28 Q34 6 58 18 Q82 4 92 26 Q116 30 112 58 V74 q-5 10 -10 0 v-8 q-6 -6 -10 2 v16 q-6 10 -12 0 v-12 q-6 -8 -12 0 v24 q-7 9 -13 0 v-20 q-6 -8 -12 0 v10 q-6 9 -12 0 v-16 q-6 -7 -10 0 v8 q-7 6 -11 -4 Z';
const RAYS = [-1.3, -0.87, -0.43, 0, 0.43, 0.87, 1.3].map((a) => `M${n1(60 + Math.sin(a) * 18)} ${n1(54 - Math.cos(a) * 18)} L${n1(60 + Math.sin(a) * 30)} ${n1(54 - Math.cos(a) * 30)}`).join('');
const sundial = (lit: boolean, dy = 0) => `<g transform="translate(0 ${dy})"><path d="M22 58 A38 38 0 0 1 98 58 Z" fill="${lit ? '#ffd75e' : '#b9bccd'}" ${K} stroke-width="3.4"/>${stroke(RAYS, 4, lit ? '#fff6c8' : '#7d819a')}<path d="M60 56 L${lit ? 60 : 78} 30 L67 56 Z" fill="${lit ? '#c4504a' : '#5a5f7a'}" ${K} stroke-width="2.6"/>${box(16, 55, 88, 9, lit ? BRASS : STEEL)}</g>`;
const NO_FACE = `<circle cx="60" cy="42" r="54" fill="${BRASS}" ${K} stroke-width="4"/><circle cx="60" cy="42" r="43" fill="${CREAM}" ${K} stroke-width="3.2"/>${ticks(60, 42, 45, 5)}<circle cx="60" cy="42" r="6" fill="${P.INK}"/>`;
const pulley = (x: number, y: number) => `${box(x - 5, y, 10, 40, STEEL)}<circle cx="${x}" cy="${y}" r="17" fill="${BRASS}" ${K} stroke-width="3.2"/><circle cx="${x}" cy="${y}" r="6" fill="${DARK}" ${K} stroke-width="2.4"/>`;
const VINES = ['M14 126 C36 96 76 92 112 48', 'M34 138 C56 112 92 104 130 62'];
const watch = (awake: boolean) =>
  `${awake ? `<path d="M46 -26 L-34 96 H154 L74 -26 Z" fill="#ffe066" opacity="0.38"/>${stroke('M6 94 V66 M33 94 V60 M87 94 V60 M114 94 V66 M2 78 H118', 9, P.INK)}${stroke('M6 94 V66 M33 94 V60 M87 94 V60 M114 94 V66 M2 78 H118', 4.4, STEEL_HI)}` : stroke('M6 96 V84 M33 96 V84 M87 96 V84 M114 96 V84', 9, P.INK) + stroke('M6 96 V84 M33 96 V84 M87 96 V84 M114 96 V84', 4.4, STEEL_HI)}<g transform="translate(${awake ? '0 0' : '-34 -36'})">${box(52, 0, 16, 92, STEEL)}${box(42, 84, 36, 12, BRASS)}<circle cx="60" cy="-22" r="31" fill="${STEEL}" ${K} stroke-width="3.8"/><circle cx="60" cy="-22" r="21" fill="${awake ? '#fff3b0' : '#5a5470'}" ${K} stroke-width="3"/>${awake ? `<circle cx="60" cy="-22" r="10" fill="#c4504a" ${K} stroke-width="2.6"/><circle cx="60" cy="-22" r="4" fill="${P.INK}"/>` : stroke('M45 -22 q15 13 30 0', 4, CREAM)}</g>`;
const hourglass = (run: boolean) =>
  `<path d="M22 -34 H98 Q98 6 68 26 Q98 46 98 86 H22 Q22 46 52 26 Q22 6 22 -34 Z" fill="#cfeaf2" ${K} stroke-width="3.8"/><path d="${run ? 'M29 -20 H91 Q86 4 62 20 H58 Q34 4 29 -20 Z M46 84 Q60 66 74 84 Z' : 'M28 84 Q30 62 60 54 Q90 62 92 84 Z'}" fill="${BRASS}" ${K} stroke-width="2.4"/>${run ? stroke('M60 18 V72', 3, BRASS) : ''}${stroke('M32 -24 Q34 -4 48 10', 4.4, '#fff')}${box(10, -46, 100, 14, WOOD_HI)}${box(10, 82, 100, 14, WOOD_HI)}${stroke('M17 -30 V80 M103 -30 V80', 9, P.INK)}${stroke('M17 -30 V80 M103 -30 V80', 4.4, BRASS)}`;
const pipe = (d: string, c: string, hi: string) => P.inked(d, 14, c) + `<g transform="translate(0 -4)">${stroke(d, 3, hi)}</g>`;
const puff = (x: number, y: number, r: number) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" ${K} stroke-width="2.6"/><circle cx="${x + r}" cy="${y - r * 0.8}" r="${r * 0.7}" fill="#fff" ${K} stroke-width="2.6"/>`;
const drop = (x: number, y: number) => `<path d="M${x} ${y - 9} Q${x + 7} ${y} ${x} ${y + 4} Q${x - 7} ${y} ${x} ${y - 9} Z" fill="#4fb4e0" ${K} stroke-width="2"/>`;
const padlock = (open: boolean) =>
  `<g transform="${open ? 'rotate(-24 92 24)' : ''}">${stroke('M28 30 V2 A32 32 0 0 1 92 2 V30', 22, P.INK)}${stroke('M28 30 V2 A32 32 0 0 1 92 2 V30', 13, STEEL_HI)}</g><path d="M4 26 H116 V72 Q116 98 90 98 H30 Q4 98 4 72 Z" fill="${BRASS}" ${K} stroke-width="4"/>${stroke('M15 38 V68', 6, BRASS_HI)}<circle cx="60" cy="54" r="12" fill="${DARK}" ${K} stroke-width="3"/><path d="M54 58 L49 84 H71 L66 58 Z" fill="${DARK}" ${K} stroke-width="3"/><circle cx="60" cy="54" r="8" fill="${DARK}"/>`;

const gates: Record<string, GateArt> = {
  pendulum: { shut: `<path d="M24 22 H96 V92 H24 Z" fill="${DARK}"/>${frame()}${bob(0)}`, open: frame() + bob(72), badge: -16 },
  waxSeal: {
    shut: `${frame()}${leaves(WOOD_HI, WOOD)}<path d="M34 40 Q44 28 62 34 Q82 28 88 46 Q94 62 82 68 V84 q-5 8 -9 0 V74 Q68 76 64 74 V92 q-6 8 -11 0 V74 Q40 74 36 64 Q26 52 34 40 Z" fill="#d8453f" ${K} stroke-width="3.4"/><circle cx="60" cy="54" r="13" fill="#b4322f" ${K} stroke-width="2.6"/>${hands(60, 54, 11, 0, 2)}${stroke('M42 44 Q47 38 54 39', 4, '#ff9a8a')}`,
    open: `${oval(60, 96, 30, 8, '#d8453f', `${K} stroke-width="2.6"`)}${frame()}${ajar(WOOD_HI)}`, badge: -16,
  },
  waterClock: {
    shut: `<path d="M24 22 H96 V92 H24 Z" fill="${DARK}"/>${stroke('M36 22 V92 M52 22 V92 M68 22 V92 M84 22 V92 M24 44 H96 M24 68 H96', 8, P.INK)}${stroke('M36 22 V92 M52 22 V92 M68 22 V92 M84 22 V92 M24 44 H96 M24 68 H96', 3.6, STEEL_HI)}${frame(TEAL)}${jar(-2, false)}${jar(122, false)}${gear(60, 0, 13)}`,
    open: `${frame(TEAL)}${jar(-2, true)}${jar(122, true)}${gear(60, 0, 13, BRASS, BRASS_HI, 0.3)}`, badge: -16,
  },
  grandfather: { shut: grandfather(false), open: `<g transform="translate(-46 -46)">${grandfather(true)}</g>`, badge: -16 },
  greatWorks: { shut: clockDoor(false), open: clockDoor(true) },
  sundial: { shut: frame('#6f7894', STEEL_HI) + leaves('#7f88a6', '#98a2be') + sundial(false), open: frame('#6f7894', STEEL_HI) + ajar('#98a2be') + sundial(true, -62), badge: -16 },
  grease: { shut: `${gear(24, 50, 30)}${gear(94, 58, 28, STEEL, STEEL_HI, 0.3)}<path d="${GREASE}" fill="#5b4a5e" ${K} stroke-width="3.4"/>${stroke('M24 44 Q32 34 44 36 M74 28 Q82 24 90 34', 5, '#8f7b92')}`, open: `${oval(60, 94, 40, 9, '#5b4a5e', 'opacity="0.55"')}${gear(2, 110, 25)}${gear(122, 44, 24, STEEL, STEEL_HI, 0.3)}`, badge: 104 },
  noHands: { shut: NO_FACE, open: `<circle cx="60" cy="42" r="49" fill="none" ${K} stroke-width="17"/><circle cx="60" cy="42" r="49" fill="none" stroke="${BRASS}" stroke-width="10"/><g transform="translate(106 8) scale(0.34 0.9)">${NO_FACE}${hands(60, 42, 46, 2.1, 0, '#a05ae0', 9)}</g>`, badge: 124 },
  belt: {
    shut: `${pulley(20, 96)}${pulley(110, 38)}${stroke('M34 86 Q48 92 46 116 M96 26 Q76 40 84 84', 14, P.INK)}${stroke('M34 86 Q48 92 46 116 M96 26 Q76 40 84 84', 7.6, '#c8794a')}`,
    open: `<path d="M10 118 L108 44 L134 66 L36 142 Z" fill="#6a8a4a" ${K} stroke-width="3"/>${[0.1, 0.3, 0.5, 0.7, 0.9].map((k) => stroke(`M${10 + 98 * k} ${118 - 74 * k} l26 23`, 4, '#4a6a38')).join('')}${VINES.map((d) => stroke(d, 13, P.INK) + stroke(d, 7.5, '#5fbf52')).join('')}${[[34, 104], [74, 84], [62, 114], [104, 88]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="5.6" fill="${i % 2 ? '#ff8fb1' : '#fffaf0'}" ${K} stroke-width="2.2"/><circle cx="${x}" cy="${y}" r="1.8" fill="#ffb020"/>`).join('')}`, badge: 84,
  },
  strongroom: { shut: clockDoor(false), open: clockDoor(true) },
  hotPipes: {
    shut: [34, 58, 82].map((y, i) => pipe(`M-8 ${y} H128`, i % 2 ? '#e2683c' : '#c4504a', '#ffb08a')).join('') + box(8, 22, 14, 74, BRASS) + box(98, 22, 14, 74, BRASS) + puff(46, 18, 10) + puff(78, 40, 8) + puff(34, 66, 7),
    open: `${[34, 58, 82].map((y) => pipe(`M-8 ${y} H8 M112 ${y} H128`, '#6fa8c8', '#d4f0ff')).join('')}${box(6, 22, 14, 74, BRASS)}${box(100, 22, 14, 74, BRASS)}${drop(28, 60)}${drop(92, 84)}`, badge: 104,
  },
  watchlight: { shut: watch(true), open: watch(false), badge: 146 },
  hourglass: { shut: hourglass(false), open: `<g transform="translate(76 8) scale(0.86)">${hourglass(true)}</g>`, badge: -18 },
  lock: { shut: padlock(false), open: `<g transform="translate(-52 26) scale(0.72)">${padlock(true)}</g>`, badge: 128 },
};

export const clockworkVaultLand: Land = {
  areas: [countingHall, greatWorks, strongroom],
  gates,
  bare: ['cloaks', 'parcels', 'letters', 'deposits', 'parlour', 'fire3'],
  endsAt: { belt: 0.42 },
};
