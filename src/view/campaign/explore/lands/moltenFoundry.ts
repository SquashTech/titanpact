import { moltenFoundryMap as map } from '../../../../data/maps/moltenFoundry';
import { pathsOf } from '../../../../run/campaignMap';
import { props as P, ROAD_PLACES, type RoadLook } from '../../../run/roadScenery';
import { gateArt } from '../gateArt';
import { groundOver, type AreaLand, type GateArt, type Land } from '../land';

const LOOK = ROAD_PLACES.moltenFoundry.look;
const K = `stroke="${P.INK}" stroke-linejoin="round" stroke-linecap="round"`;
const LAVA = '#ff7a2a';
const LAVA_HI = '#ffc24a';
const CRUST = '#4a3f50';
const CRUST_HI = '#7a6c80';
const IRON = '#6e6a7e';
const IRON_HI = '#a8a2ba';
const BRICK = '#b85a4a';

// --- Lava: a channel is drawn along a line, a pool as an oval.
const channel = (d: string, w = 40) =>
  `<g fill="none" stroke-linecap="round"><path d="${d}" stroke="${P.INK}" stroke-width="${w + 14}"/><path d="${d}" stroke="${CRUST_HI}" stroke-width="${w + 8}"/><path d="${d}" stroke="${LAVA}" stroke-width="${w - 2}"/><path d="${d}" stroke="${LAVA_HI}" stroke-width="${w * 0.42}" opacity="0.75"/><path d="${d}" stroke="#fff0b0" stroke-width="3.4" stroke-dasharray="14 30" transform="translate(0 -6)"/></g>`;
const oval = (x: number, y: number, rx: number, ry: number, fill: string, more = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;
const pool = (x: number, y: number, rx: number, ry: number) =>
  oval(x, y, rx + 7, ry + 7, P.INK) + oval(x, y, rx + 4, ry + 4, CRUST_HI) + oval(x, y, rx, ry, LAVA) + oval(x, y + 2, rx * 0.8, ry * 0.76, LAVA_HI, 'opacity="0.6"') + [[-0.62, -0.42], [0.5, -0.55], [0.66, 0.3], [-0.4, 0.62]].map(([a, b]) => `<path d="M${x + rx * a - 10} ${y + ry * b} q10 -6 20 0" fill="none" stroke="#fff0b0" stroke-width="3.4" stroke-linecap="round"/>`).join('');
const slab = (x: number, y: number, rx: number) => oval(x, y + 3, rx, rx * 0.5, P.INK) + oval(x, y, rx, rx * 0.46, CRUST, `${K} stroke-width="3"`) + `<path d="M${x - rx * 0.5} ${y - 3} l${rx * 0.4} -3 l${rx * 0.3} 5" fill="none" stroke="${CRUST_HI}" stroke-width="3" stroke-linecap="round"/>`;
const along = (d: readonly (readonly [number, number])[], r: number) => d.slice(1).flatMap(([x, y], i) => Array.from({ length: 8 }, (_, k) => ({ x: d[i][0] + ((x - d[i][0]) * k) / 8, y: d[i][1] + ((y - d[i][1]) * k) / 8, r })));

// --- What stands about a foundry.
const gear = (x: number, y: number, r: number, colour = IRON, tilt = 0, hub = CRUST) => {
  const teeth = Array.from({ length: 8 }, (_, i) => `<rect x="${x - r * 0.2}" y="${y - r * 1.24}" width="${r * 0.4}" height="${r * 0.5}" rx="${r * 0.08}" fill="${colour}" ${K} stroke-width="3" transform="rotate(${i * 45 + tilt} ${x} ${y})"/>`).join('');
  return `${teeth}<circle cx="${x}" cy="${y}" r="${r}" fill="${colour}" ${K} stroke-width="3.4"/><path d="M${x - r * 0.68} ${y - r * 0.26} A${r * 0.72} ${r * 0.72} 0 0 1 ${x + r * 0.1} ${y - r * 0.72}" fill="none" stroke="${IRON_HI}" stroke-width="${r * 0.13}" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="${r * 0.36}" fill="${hub}" ${K} stroke-width="3"/>`;
};
/** A gear lying in the ash, half sunk. */
const sunkGear = (x: number, y: number, r: number, tilt = 0) => `<g transform="translate(0 ${y * 0.45}) scale(1 0.55)">${gear(x, y, r, '#8a7f8e', tilt, '#5e5468')}</g>`;
const furnace = (x: number, y: number, s = 1, lit = true) =>
  `<g transform="translate(${x} ${y}) scale(${s})">${P.shadow(0, 2, 40)}<path d="M-34 0 L-30 -56 Q0 -74 30 -56 L34 0 Z" fill="${BRICK}" ${K} stroke-width="3.4"/><path d="M-32 -20 H-20 M20 -20 H33 M-31 -38 H-10 M8 -38 H31 M-22 -38 V-52 M18 -38 V-54 M-26 -20 V-38 M26 -20 V-38" stroke="${P.INK}" stroke-width="1.8" opacity="0.4"/><rect x="-36" y="-64" width="72" height="11" rx="4" fill="${IRON}" ${K} stroke-width="3"/><path d="M-17 0 V-18 Q0 -36 17 -18 V0 Z" fill="${lit ? '#ffb020' : '#3a3044'}" ${K} stroke-width="3"/>${lit ? '<path d="M-9 -1 Q-12 -12 -3 -20 Q-1 -12 4 -16 Q11 -8 8 -1 Z" fill="#fff0b0"/>' : ''}</g>`;
const stack = (x: number, y: number, h: number) =>
  `${P.shadow(x, y + 1, 18)}<path d="M${x - 15} ${y} L${x - 11} ${y - h} H${x + 11} L${x + 15} ${y} Z" fill="${BRICK}" ${K} stroke-width="3"/><path d="M${x - 13} ${y - h * 0.33} H${x + 13} M${x - 12} ${y - h * 0.66} H${x + 12}" stroke="${P.INK}" stroke-width="1.8" opacity="0.4"/><rect x="${x - 15}" y="${y - h - 6}" width="30" height="10" rx="3" fill="${IRON}" ${K} stroke-width="3"/><circle cx="${x + 5}" cy="${y - h - 17}" r="9" fill="#d8d2e0" ${K} stroke-width="2.4"/><circle cx="${x + 15}" cy="${y - h - 30}" r="6.4" fill="#d8d2e0" ${K} stroke-width="2.4"/>`;
const slagHeap = (x: number, y: number, s = 1) =>
  `${P.shadow(x, y + 1, 24 * s)}<path d="M${x - 26 * s} ${y} Q${x - 18 * s} ${y - 20 * s} ${x - 6 * s} ${y - 26 * s} Q${x + 4 * s} ${y - 32 * s} ${x + 12 * s} ${y - 18 * s} Q${x + 22 * s} ${y - 12 * s} ${x + 26 * s} ${y} Z" fill="${CRUST}" ${K} stroke-width="3"/><path d="M${x - 9 * s} ${y - 20 * s} l${6 * s} ${7 * s} l${-2 * s} ${8 * s} M${x + 7 * s} ${y - 16 * s} l${2 * s} ${9 * s}" fill="none" stroke="${LAVA}" stroke-width="${3 * s}" stroke-linecap="round" stroke-linejoin="round"/>`;
const ingots = (x: number, y: number, colour = '#ffc24a') =>
  P.shadow(x, y + 1, 18) + [[-9, 0], [9, 0], [0, -10]].map(([dx, dy]) => `<path d="M${x + dx - 10} ${y + dy} l3 -9 h14 l3 9 Z" fill="${colour}" ${K} stroke-width="2.6"/><path d="M${x + dx - 4} ${y + dy - 6} h8" stroke="#fff6d0" stroke-width="2" stroke-linecap="round"/>`).join('');
const barrel = (x: number, y: number) =>
  `${P.shadow(x, y + 1, 12)}<path d="M${x - 10} ${y} Q${x - 14} ${y - 13} ${x - 10} ${y - 26} H${x + 10} Q${x + 14} ${y - 13} ${x + 10} ${y} Z" fill="#8a5a4a" ${K} stroke-width="2.6"/><path d="M${x - 12} ${y - 8} H${x + 12} M${x - 12} ${y - 19} H${x + 12}" stroke="${IRON_HI}" stroke-width="3"/><ellipse cx="${x}" cy="${y - 26}" rx="10" ry="4" fill="#5a3a34" ${K} stroke-width="2.4"/>`;
const spike = (x: number, y: number, s = 1) =>
  `${P.shadow(x, y + 1, 18 * s)}<path d="M${x - 18 * s} ${y} L${x - 13 * s} ${y - 26 * s} L${x - 5 * s} ${y - 10 * s} L${x + 2 * s} ${y - 50 * s} L${x + 9 * s} ${y - 14 * s} L${x + 15 * s} ${y - 24 * s} L${x + 19 * s} ${y} Z" fill="#3c3150" ${K} stroke-width="3"/><path d="M${x + 1 * s} ${y - 38 * s} L${x - 1 * s} ${y - 12 * s} M${x - 12 * s} ${y - 17 * s} L${x - 11 * s} ${y - 6 * s}" stroke="#8a76b0" stroke-width="${3 * s}" stroke-linecap="round"/>`;
const pipe = (d: string) => P.inked(d, 15, IRON) + `<path d="${d}" fill="none" stroke="${IRON_HI}" stroke-width="3.4" stroke-linecap="round" transform="translate(0 -4)"/>`;
const rails = (d: string) => `<g fill="none"><path d="${d}" stroke="#5a3f3a" stroke-width="32" stroke-dasharray="6 13"/><path d="${d}" stroke="${P.INK}" stroke-width="22"/><path d="${d}" stroke="${IRON_HI}" stroke-width="18"/><path d="${d}" stroke="${P.INK}" stroke-width="13"/><path d="${d}" stroke="#6a5a62" stroke-width="10"/></g>`;
/** Room for what is placed by hand: each a foot and how wide it stands. */
const room = (...at: readonly (readonly [number, number, number])[]) => at.map(([x, y, r]) => ({ x, y: y - r * 0.5, r }));
const seams = (from: number, to: number) => {
  let d = '';
  for (let y = from; y > to; y -= 96) d += `M0 ${y} H${map.width}`;
  for (let y = from, row = 0; y > to; y -= 96, row++) for (let x = row % 2 ? 60 : 125; x < map.width; x += 130) d += `M${x} ${y} V${Math.max(to, y - 96)}`;
  return `<path d="${d}" stroke="${P.INK}" stroke-width="2.4" opacity="0.2" fill="none"/>`;
};

// --- Gates are drawn where they stand on the land, so what they bar can be redrawn over the path.
const bar = (id: string) => pathsOf(map).find((p) => p.gate?.id === id)!.barAt!;
const on = (id: string, svg: string) => {
  const { x, y } = bar(id);
  return `<g transform="translate(${60 - x} ${90 - y})">${svg}</g>`;
};

const YARD = 'M-20 1470 C60 1500 120 1470 190 1492 S330 1470 440 1494';
const POOL = { x: map.spots.cooler.x, y: map.spots.cooler.y + 6, rx: 100, ry: 68 };
const CRUCIBLE = { x: map.spots.skimmings.x, y: map.spots.skimmings.y + 4, rx: 142, ry: 104 };
const MOAT = { x: map.spots.lair3.x, y: map.spots.lair3.y + 6, rx: 196, ry: 168 };
const RUN = 'M300 -1478 C300 -1420 268 -1384 200 -1362 S60 -1300 -20 -1318';

/** The stretch of a channel a path crosses, laid back over it. */
const stretch = (id: string, art: string, r: number) => `<clipPath id="mf-${id}"><circle cx="${bar(id).x}" cy="${bar(id).y}" r="${r}"/></clipPath><g clip-path="url(#mf-${id})">${art}</g>`;

const deck = (x: number, y: number) =>
  `<rect x="${x - 21}" y="${y - 38}" width="42" height="76" rx="4" fill="#a86a48" ${K} stroke-width="3.4"/>${[-24, -8, 8, 24].map((d) => `<path d="M${x - 21} ${y + d} h42" stroke="${P.INK}" stroke-width="2" opacity="0.45"/>`).join('')}<path d="M${x - 21} ${y - 34} v68 M${x + 21} ${y - 34} v68" ${K} stroke-width="8"/><path d="M${x - 21} ${y - 34} v68 M${x + 21} ${y - 34} v68" stroke="${IRON_HI}" stroke-width="3.6" stroke-linecap="round"/>`;
const drawbridge = (() => {
  const { x, y } = bar('drawbridge');
  const posts = [-31, 31].map((d) => `<rect x="${x + d - 6}" y="${y - 88}" width="12" height="60" rx="3" fill="${IRON}" ${K} stroke-width="3"/>`).join('');
  return {
    shut: on('drawbridge', `${stretch('drawbridge', channel(YARD), 44)}<g transform="translate(${x} ${y - 34})"><rect x="-21" y="-70" width="42" height="70" rx="4" fill="#a86a48" ${K} stroke-width="3.4"/><path d="M-21 -52 h42 M-21 -35 h42 M-21 -18 h42" stroke="${P.INK}" stroke-width="2" opacity="0.45"/><path d="M-21 -66 v62 M21 -66 v62" stroke="${IRON_HI}" stroke-width="4" stroke-linecap="round"/></g>${posts}`),
    open: on('drawbridge', `${posts}${deck(x, y)}`),
    badge: 6,
  };
})();
const boiler = (lit: boolean) =>
  `<g transform="translate(60 90)"><rect x="-40" y="-14" width="80" height="16" rx="4" fill="${IRON}" ${K} stroke-width="3"/>${lit ? '' : `<path d="M-30 -14 V-62 Q0 -92 30 -62 V-14 Z" fill="#8a94ae" ${K} stroke-width="3.6"/><path d="M-20 -50 Q-14 -68 2 -72" fill="none" stroke="#d6e2f4" stroke-width="5" stroke-linecap="round"/><circle cx="0" cy="-54" r="9" fill="#fffaf0" ${K} stroke-width="3"/><path d="M0 -54 L-5 -50" ${K} stroke-width="2.6"/><rect x="-14" y="-36" width="28" height="20" rx="5" fill="#3a3044" ${K} stroke-width="3"/><path d="M-7 -16 V-34 M0 -16 V-34 M7 -16 V-34" stroke="${IRON}" stroke-width="2.6"/>`}</g>`;
const boilerLit = `<g transform="translate(118 84) scale(0.8)"><path d="M-30 0 V-62 Q0 -92 30 -62 V0 Z" fill="#c8705a" ${K} stroke-width="3.6"/><path d="M-20 -50 Q-14 -68 2 -72" fill="none" stroke="#ffd0b0" stroke-width="5" stroke-linecap="round"/><circle cx="0" cy="-54" r="9" fill="#fffaf0" ${K} stroke-width="3"/><path d="M0 -54 L5 -58" ${K} stroke-width="2.6"/><rect x="-14" y="-32" width="28" height="24" rx="5" fill="#ffb020" ${K} stroke-width="3"/><path d="M-7 -10 Q-8 -20 0 -27 Q8 -20 6 -10 Z" fill="#fff0b0"/><circle cx="6" cy="-92" r="10" fill="#f4eef6" ${K} stroke-width="2.6"/><circle cx="18" cy="-108" r="7" fill="#f4eef6" ${K} stroke-width="2.6"/></g>`;
const wall = (x0: number, x1: number, h: number) => `<path d="M${x0} 90 V${90 - h} H${x1} V90 Z" fill="${BRICK}" ${K} stroke-width="3.4"/><path d="M${x0} ${90 - h * 0.34} H${x1} M${x0} ${90 - h * 0.68} H${x1}" stroke="${P.INK}" stroke-width="2" opacity="0.4"/>`;
const pools = (id: string, body: string, slabs: readonly (readonly [number, number, number])[]): GateArt => ({ shut: on(id, body), open: on(id, slabs.map(([x, y, r]) => slab(x, y, r)).join('')), badge: 84 });
const CART = `<circle cx="-24" cy="-8" r="10" fill="${IRON}" ${K} stroke-width="3.4"/><circle cx="24" cy="-8" r="10" fill="${IRON}" ${K} stroke-width="3.4"/>`;
const cart = `<g transform="translate(60 92)"><path d="M-34 -46 Q-26 -70 -10 -62 Q-2 -82 14 -66 Q30 -72 35 -46 Z" fill="${CRUST}" ${K} stroke-width="3.4"/><path d="M-16 -56 l7 -5 M8 -62 l8 4 M22 -54 l5 -3" stroke="#ffc24a" stroke-width="4.4" stroke-linecap="round"/><path d="M-42 -48 H42 L33 -12 H-33 Z" fill="#a86a48" ${K} stroke-width="3.8"/><path d="M-39 -38 H39 M-14 -46 V-14 M14 -46 V-14" stroke="${P.INK}" stroke-width="2.4" opacity="0.5"/><path d="M-42 -48 H42" stroke="${IRON_HI}" stroke-width="5" stroke-linecap="round"/>${CART}</g>`;
const SLAG = 'M-2 92 Q2 58 22 52 Q30 22 54 32 Q74 8 92 38 Q116 46 122 92 Z';
const slagWall = (body: string, crack: string, hi: string) => `<path d="${SLAG}" fill="${body}" ${K} stroke-width="4"/><path d="M30 60 l12 12 l-4 14 M62 42 l-4 18 l12 12 M92 56 l-6 14 l6 14" fill="none" stroke="${crack}" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M26 56 Q34 34 50 38 M78 26 Q86 28 90 40" fill="none" stroke="${hi}" stroke-width="4" stroke-linecap="round"/>`;
const melted = `<ellipse cx="60" cy="92" rx="54" ry="12" fill="${CRUST}" opacity="0.5"/><path d="M4 90 q6 -16 16 0 Z M100 92 q8 -18 18 0 Z" fill="${CRUST}" ${K} stroke-width="3"/>`;
const pressFrame = `<rect x="2" y="-18" width="14" height="110" rx="3" fill="${IRON}" ${K} stroke-width="3.4"/><rect x="104" y="-18" width="14" height="110" rx="3" fill="${IRON}" ${K} stroke-width="3.4"/>`;
const pressHead = (y: number) => `<rect x="50" y="-14" width="20" height="${y + 16}" fill="${IRON_HI}" ${K} stroke-width="3"/><path d="M12 ${y} H108 V${y + 34} H12 Z" fill="#8a5a5a" ${K} stroke-width="3.8"/><path d="M20 ${y + 26} H100" stroke="#ffc93f" stroke-width="7" stroke-dasharray="11 9"/><path d="M20 ${y + 9} H64" stroke="#c89090" stroke-width="4" stroke-linecap="round"/>`;
const pressTop = `<rect x="-6" y="-32" width="132" height="22" rx="5" fill="${IRON}" ${K} stroke-width="3.6"/><path d="M4 -25 H70" stroke="${IRON_HI}" stroke-width="4" stroke-linecap="round"/>`;
const coil = (x: number, lit: boolean) => `<path d="M${x - 14} 90 V52 H${x + 14} V90 Z" fill="${IRON}" ${K} stroke-width="3.4"/><path d="M${x - 14} 62 h28 M${x - 14} 72 h28 M${x - 14} 82 h28" stroke="${lit ? '#ffe066' : '#a86a48'}" stroke-width="4.4"/><path d="M${x} 52 V34" ${K} stroke-width="7"/><circle cx="${x}" cy="28" r="10" fill="${lit ? '#c9a4ff' : '#5e5a6e'}" ${K} stroke-width="3.2"/>${lit ? `<circle cx="${x - 3}" cy="25" r="3" fill="#fff"/>` : ''}`;
const SPARK = 'M26 26 L42 14 L52 30 L68 12 L78 30 L94 26';
const vaultDoor = `<circle cx="60" cy="42" r="44" fill="${IRON}" ${K} stroke-width="4.4"/><circle cx="60" cy="42" r="33" fill="#c89a3a" ${K} stroke-width="3.4"/><path d="M36 30 A27 27 0 0 1 58 16" fill="none" stroke="#ffe9a0" stroke-width="5" stroke-linecap="round"/>${gear(60, 42, 14, IRON_HI, 0, '#5e5468')}${Array.from({ length: 8 }, (_, i) => `<circle cx="${60 + Math.cos(i * 0.785 + 0.39) * 38.5}" cy="${42 + Math.sin(i * 0.785 + 0.39) * 38.5}" r="2.8" fill="${P.INK}"/>`).join('')}`;

const yard: AreaLand = {
  look: LOOK,
  under: (kit) => [
    kit.blob(150, 1620, 220, 130, 'light'), kit.blob(600, 1560, 190, 190, 'mid'), kit.blob(360, 1290, 330, 100, 'mid'), kit.blob(130, 1080, 150, 170, 'mid'), kit.blob(620, 1130, 170, 120, 'light'), kit.blob(200, 760, 230, 190, 'mid'), kit.blob(420, 600, 210, 120, 'light'),
    channel(YARD), pool(470, 1494, 56, 27),
    channel(`M${POOL.x + 70} ${POOL.y - 20} C720 ${POOL.y - 60} 730 ${POOL.y - 90} 790 ${POOL.y - 100}`), pool(POOL.x, POOL.y, POOL.rx, POOL.ry),
    slab(map.spots.cooler.x, map.spots.cooler.y + 5, 48),
    pipe('M-20 1236 H60 Q84 1236 84 1258 V1284'), pipe('M790 1244 H716 Q700 1244 700 1226 V1100 Q700 1084 716 1084 H790'), pipe('M-20 742 H230 Q250 742 250 724 V480'),
    ...[[262, 1290, 30, 10], [520, 1290, 24, 0], [250, 1080, 26, 20], [520, 1040, 30, 12], [270, 680, 34, 5], [590, 640, 28, 16], [540, 1740, 30, 0]].map(([x, y, r, t]) => sunkGear(x, y, r, t)),
  ],
  standing: (kit) => [
    [1620, furnace(55, 1560, 0.8)], [1590, kit.sign(262, 1588)],
    [1290, furnace(726, 1290, 0.95)], [1100, furnace(40, 1096, 0.9, false)], [590, furnace(48, 584, 0.95)],
    [560, stack(286, 556, 84)], [560, stack(556, 556, 84)], [500, stack(262, 510, 60)], [500, stack(580, 510, 60)],
    [1022, `<g transform="translate(310 932)">${wall(-14, 134, 62)}</g>`], [1090, [300, 442].map((x) => `<rect x="${x - 8}" y="962" width="16" height="126" rx="4" fill="${BRICK}" ${K} stroke-width="3.4"/><path d="M${x} 972 V1078" stroke="#d88a74" stroke-width="4" stroke-linecap="round"/>`).join('')],
  ],
  scatter: [
    { n: 8, r: 28, draw: (_, x, y, rnd) => stack(x, y, 54 + rnd() * 26) },
    { n: 16, r: 24, draw: (_, x, y, rnd) => slagHeap(x, y, 0.8 + rnd() * 0.4) },
    { n: 12, r: 26, draw: (kit, x, y) => kit.deadTree(x, y, 0.8) },
    { n: 12, r: 15, draw: (_, x, y) => barrel(x, y) },
    { n: 9, r: 16, draw: (kit, x, y) => kit.crate(x, y) },
    { n: 8, r: 18, draw: (_, x, y) => ingots(x, y, '#c0bacc') },
    { n: 5, r: 18, draw: (kit, x, y) => kit.anvil(x, y) },
    { n: 20, r: 14, draw: (kit, x, y, rnd) => kit.rock(x, y, 0.6 + rnd() * 0.5) },
    { n: 22, r: 10, draw: (kit, x, y) => kit.embers(x, y) },
    { n: 26, r: 7, draw: (kit, x, y) => kit.tuft(x, y) },
  ],
  keepOff: [...room([55, 1560, 30], [726, 1290, 34], [40, 1096, 32], [48, 584, 34], [286, 556, 20], [556, 556, 20], [262, 510, 20], [580, 510, 20], [262, 1290, 30], [520, 1290, 24], [250, 1080, 26], [520, 1040, 30], [270, 680, 34], [590, 640, 28], [540, 1740, 30], [262, 1588, 16], [372, 1030, 66], [712, 1590, 40], [75, 1250, 26], [715, 1160, 40], [250, 700, 24], [250, 600, 24]), ...along([[-20, 1476], [190, 1488], [470, 1494]], 34), { x: 500, y: 1494, r: 40 }, { x: POOL.x, y: POOL.y, r: 86 }, { x: POOL.x - 60, y: POOL.y, r: 60 }, { x: POOL.x + 60, y: POOL.y, r: 60 }, { x: 740, y: 740, r: 40 }],
};

const HALL: RoadLook = { ...LOOK, rock: '#8a8298', rockHi: '#bcb4cc' };
const FLOOR = '#8b7f93';
const hall: AreaLand = {
  look: HALL,
  ground: FLOOR,
  under: () => [
    groundOver(map, 441, map.areas[1].top, FLOOR), seams(400, map.areas[1].top),
    oval(CRUCIBLE.x, -230, 330, 300, '#756a80', 'opacity="0.55"'), oval(330, -880, 230, 130, '#a4788a', 'opacity="0.45"'),
    // The crucible: a stone lip around the melt.
    oval(CRUCIBLE.x, CRUCIBLE.y + 16, CRUCIBLE.rx + 34, CRUCIBLE.ry + 30, P.INK), oval(CRUCIBLE.x, CRUCIBLE.y + 14, CRUCIBLE.rx + 30, CRUCIBLE.ry + 26, '#5e5670'), oval(CRUCIBLE.x, CRUCIBLE.y, CRUCIBLE.rx + 30, CRUCIBLE.ry + 26, IRON, `${K} stroke-width="3.4"`),
    ...Array.from({ length: 14 }, (_, i) => (i / 14) * Math.PI * 2 + 0.22).map((a) => `<circle cx="${CRUCIBLE.x + Math.cos(a) * (CRUCIBLE.rx + 18)}" cy="${CRUCIBLE.y + Math.sin(a) * (CRUCIBLE.ry + 15)}" r="4.4" fill="${IRON_HI}" ${K} stroke-width="2"/>`),
    pool(CRUCIBLE.x, CRUCIBLE.y, CRUCIBLE.rx, CRUCIBLE.ry), slab(CRUCIBLE.x, CRUCIBLE.y + 2, 50),
    rails('M-20 -300 H80 Q106 -300 106 -326 V-380'), pipe('M790 -290 H730 Q712 -290 712 -310 V-350'), pipe('M-20 40 H190 Q212 40 212 18 V-20'), pipe('M790 20 H590 Q568 20 568 0 V-40'),
    ...[[250, 60, 30, 8], [540, 230, 32, 14], [250, 250, 26, 0], [250, -640, 24, 12], [500, -790, 32, 6], [90, -960, 40, 9], [560, -980, 34, 0]].map(([x, y, r, t]) => sunkGear(x, y, r, t)),
  ],
  standing: () => [
    [100, furnace(56, 96, 0.95)], [-486, furnace(48, -484, 0.95, false)], [-900, furnace(722, -910, 0.95)],
    [-930, furnace(170, -930, 1.1)], [-930, furnace(490, -930, 1.1)],
    [-60, stack(186, -66, 70)], [-60, stack(574, -66, 70)], [-420, stack(226, -440, 70)], [-420, stack(534, -440, 70)],
  ],
  scatter: [
    { n: 9, r: 28, draw: (_, x, y, rnd) => stack(x, y, 60 + rnd() * 30) },
    { n: 9, r: 40, draw: (_, x, y, rnd) => furnace(x, y, 0.8, rnd() < 0.7) },
    { n: 16, r: 19, draw: (_, x, y) => ingots(x, y) },
    { n: 12, r: 18, draw: (kit, x, y) => kit.anvil(x, y) },
    { n: 14, r: 15, draw: (_, x, y) => barrel(x, y) },
    { n: 12, r: 16, draw: (kit, x, y) => kit.crate(x, y) },
    { n: 10, r: 22, draw: (_, x, y) => slagHeap(x, y, 0.8) },
    { n: 26, r: 10, draw: (kit, x, y) => kit.embers(x, y) },
  ],
  keepOff: [
    ...Array.from({ length: 16 }, (_, i) => (i / 16) * Math.PI * 2).map((a) => ({ x: CRUCIBLE.x + Math.cos(a) * 120, y: CRUCIBLE.y + Math.sin(a) * 90, r: 66 })),
    ...room([56, 96, 34], [48, -484, 34], [722, -910, 34], [170, -930, 40], [490, -930, 40], [186, -66, 20], [574, -66, 20], [226, -440, 20], [534, -440, 20], [250, 60, 30], [540, 230, 32], [250, 250, 26], [250, -640, 60], [500, -790, 32], [90, -960, 40], [560, -980, 34], [40, -300, 34], [745, -290, 34], [190, 20, 26], [590, 10, 26]),
  ],
};

const FORGE: RoadLook = { ...LOOK, rock: '#5a4c70', rockHi: '#8f7eb0' };
const ASH = '#7f4f52';
const forge: AreaLand = {
  look: FORGE,
  ground: ASH,
  under: () => [
    groundOver(map, map.areas[1].top + 14, map.areas[2].top, ASH),
    ...[[150, -1200, 200, 90], [620, -1420, 170, 190], [640, -1880, 170, 190], [130, -1720, 150, 260], [400, -2100, 300, 150], [390, -2340, 210, 110]].map(([x, y, rx, ry]) => oval(x, y, rx, ry, '#673d48', 'opacity="0.6"')),
    ...['M40 -1120 l30 -34 l-8 -30 M700 -1190 l-34 -20 l-8 -34 M520 -2060 l30 -24 l34 6 M40 -2220 l34 -22 l6 -36 M690 -2330 l-30 -30 l-40 2 M200 -2390 l-36 -12 l-14 -28'].map((d) => `<path d="${d}" fill="none" stroke="${P.INK}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${LAVA}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`),
    channel(RUN, 44),
    pool(MOAT.x, MOAT.y, MOAT.rx, MOAT.ry),
    oval(MOAT.x, MOAT.y + 14, 132, 72, P.INK), oval(MOAT.x, MOAT.y + 11, 128, 68, '#3c3150'), oval(MOAT.x, MOAT.y, 128, 66, '#54466a', `${K} stroke-width="3.4"`),
    pool(60, -2330, 46, 24), pool(700, -2420, 60, 26), pool(520, -2010, 34, 16),
  ],
  standing: () => [
    [-1720, spike(262, -1716, 1.1)], [-1730, spike(520, -1712, 1.1)], [-1540, spike(520, -1546, 0.8)], [-2380, spike(310, -2376, 1.3)], [-2380, spike(474, -2376, 1.3)],
    [-2360, ingots(330, -2322)], [-2350, ingots(456, -2316)], [-2300, ingots(440, -2378)],
  ],
  scatter: [
    { n: 34, r: 24, draw: (_, x, y, rnd) => spike(x, y, 0.8 + rnd() * 0.5) },
    { n: 16, r: 24, draw: (_, x, y, rnd) => slagHeap(x, y, 0.9 + rnd() * 0.4) },
    { n: 6, r: 28, draw: (_, x, y, rnd) => stack(x, y, 60 + rnd() * 30) },
    { n: 10, r: 19, draw: (_, x, y) => ingots(x, y) },
    { n: 18, r: 15, draw: (kit, x, y, rnd) => kit.rock(x, y, 0.7 + rnd() * 0.5) },
    { n: 34, r: 10, draw: (kit, x, y) => kit.embers(x, y) },
  ],
  keepOff: [
    ...Array.from({ length: 16 }, (_, i) => (i / 16) * Math.PI * 2).map((a) => ({ x: MOAT.x + Math.cos(a) * 150, y: MOAT.y + Math.sin(a) * 125, r: 62 })),
    ...along([[300, -1478], [268, -1390], [120, -1330], [-20, -1316]], 38),
    ...room([310, -2376, 30], [474, -2376, 30], [330, -2322, 22], [456, -2316, 22], [52, -1140, 26], [680, -1210, 28], [550, -2070, 28], [60, -2240, 28], [660, -2350, 34], [170, -2400, 30]), { x: 60, y: -2330, r: 56 }, { x: 700, y: -2420, r: 68 }, { x: 520, y: -2010, r: 42 },
  ],
};

export const moltenFoundryLand: Land = {
  areas: [yard, hall, forge],
  bare: ['cooler', 'skimmings', 'lair3'],
  endsAt: { pool: 0.5, crucible: 0.5 },
  gates: {
    drawbridge,
    boiler: { shut: boiler(false), open: boilerLit, badge: 104 },
    gear: { shut: `${wall(-14, 134, 66)}${gear(60, 48, 34, IRON, 12)}`, open: `${wall(-14, 24, 66)}${wall(96, 134, 66)}${gear(122, 62, 24, IRON, 30)}`, badge: 112 },
    crust: { shut: slagWall(CRUST, '#6a5e70', CRUST_HI), open: melted, badge: 40 },
    pool: pools('pool', '', [[652, 898, 22], [648, 872, 20]]),
    hallDoor: gateArt.arch,
    crucible: pools('crucible', '', [[382, -116, 27], [378, -146, 25], [382, -174, 24], [379, -200, 22]]),
    cart: { shut: cart, open: `<g transform="translate(-70 -4)">${cart}</g>`, badge: 100 },
    slag: { shut: slagWall(CRUST, LAVA, CRUST_HI), open: melted, badge: 100 },
    stamper: { shut: pressFrame + pressHead(56) + pressTop, open: pressFrame + pressHead(-8) + pressTop, badge: 142 },
    forgeDoor: gateArt.arch,
    channel: pools('channel', stretch('channel', channel(RUN, 44), 46), [[290, -1392, 27], [272, -1376, 27]]),
    dynamo: { shut: coil(12, false) + coil(108, false) + `<path d="M26 90 V56 H94 V90 Z" fill="#8a5a5a" ${K} stroke-width="3.4"/>${gear(60, 72, 11, IRON_HI)}`, open: `${coil(12, true)}${coil(108, true)}<path d="${SPARK}" fill="none" ${K} stroke-width="9"/><path d="${SPARK}" fill="none" stroke="#ffe066" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>`, badge: 96 },
    vault: { shut: vaultDoor, open: `<g transform="translate(74 10) scale(0.72 1)">${vaultDoor}</g>`, badge: 118 },
    blackGlass: { shut: slagWall('#3c3150', '#8a76b0', '#c4b2ea'), open: melted, badge: 100 },
  },
};
