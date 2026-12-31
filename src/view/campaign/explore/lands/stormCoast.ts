import { stormCoastMap as map } from '../../../../data/maps/stormCoast';
import { pathsOf, type Point } from '../../../../run/campaignMap';
import { props, ROAD_PLACES, type RoadLook } from '../../../run/roadScenery';
import type { AreaLand, GateArt, Land, Standing } from '../land';

const W = map.width;
const { INK } = props;
const K = `stroke="${INK}" stroke-linejoin="round" stroke-linecap="round"`;
/** Before everything else that stands, so it lies over the paths and under the props. */
const FLAT = -1e6;

type Pair = readonly [number, number];
const spot = (id: string) => map.spots[id];
const path = (key: string) => pathsOf(map).find((p) => p.key === key)!.points;
const pick = (rnd: () => number, ...of: readonly string[]) => of[Math.floor(rnd() * of.length)];

// --- Water.

/** A closed outline rounded off through the middle of each side. */
const rounded = (at: readonly Pair[]) => {
  const mid = (i: number): Pair => [(at[i % at.length][0] + at[(i + 1) % at.length][0]) / 2, (at[i % at.length][1] + at[(i + 1) % at.length][1]) / 2];
  return `M${mid(0).join(' ')}${at.map((_, i) => `Q${at[(i + 1) % at.length].join(' ')} ${mid(i + 1).join(' ')}`).join('')}Z`;
};
const within = (at: readonly Pair[], x: number, y: number) =>
  at.reduce((inside, [ax, ay], i) => {
    const [bx, by] = at[(i + 1) % at.length];
    return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !inside : inside;
  }, false);
/** Circles down a waterline, so nothing stands half in it. */
const waterline = (at: readonly Pair[], r = 22) =>
  at.flatMap(([ax, ay], i) => {
    const [bx, by] = at[(i + 1) % at.length];
    const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 24);
    return Array.from({ length: n }, (_, k) => ({ x: ax + ((bx - ax) * k) / n, y: ay + ((by - ay) * k) / n, r }));
  });

interface Sea {
  water: string;
  shallow: string;
  wet: string;
}
const sea = (id: string, d: string, { water, shallow, wet }: Sea) =>
  `<path d="${d}" fill="none" stroke="${wet}" stroke-width="46" opacity="0.55"/><clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${water}"/><g clip-path="url(#${id})" fill="none"><path d="${d}" stroke="${shallow}" stroke-width="58" opacity="0.55"/><path d="${d}" stroke="#fff" stroke-width="13"/><path d="${d}" stroke="#fff" stroke-width="3" stroke-dasharray="26 18" stroke-linecap="round" opacity="0.75" transform="translate(-6 -16)"/></g><path d="${d}" fill="none" ${K} stroke-width="3"/>`;
const patch = (x: number, y: number, rx: number, ry: number, c: string) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" opacity="0.5"/>`;
const wave = (x: number, y: number, c: string) => `<path d="M${x - 13} ${y} q6 -7 13 0 q6 -7 13 0" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;

/** Ground standing up out of the water, foam round its foot. */
const isle = ([x, y]: Pair, rx: number, ry: number, h: number, top: string, face: string) =>
  `<ellipse cx="${x}" cy="${y + h}" rx="${rx + 13}" ry="${ry + 11}" fill="#fff" opacity="0.85"/><path d="M${x - rx} ${y} V${y + h} A${rx} ${ry} 0 0 0 ${x + rx} ${y + h} V${y} Z" fill="${face}" ${K} stroke-width="3"/><path d="M${x - rx * 0.6} ${y + ry * 0.84 + 4} v${h - 5} M${x - rx * 0.1} ${y + ry + 4} v${h - 6} M${x + rx * 0.5} ${y + ry * 0.9 + 4} v${h - 7}" ${K} stroke-width="2.4" opacity="0.35"/><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${top}" ${K} stroke-width="3"/><path d="M${x - rx * 0.7} ${y - ry * 0.42} Q${x - rx * 0.3} ${y - ry * 0.8} ${x + rx * 0.2} ${y - ry * 0.76}" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity="0.4"/>`;

/** Planks laid along a path. */
const deck = (at: readonly Point[], plank = '#c98a4a', rope = '#8a5a3a'): Standing => {
  const planks = at.flatMap((p, i) => {
    if (i % 2 || i === at.length - 1) return [];
    const q = at[i + 1];
    const turn = (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI;
    return [`<rect x="-5" y="-18" width="10" height="36" rx="2" transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${turn.toFixed(1)})" fill="${plank}" ${K} stroke-width="2.2"/>`];
  });
  const line = `M${at.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L')}`;
  return [FLAT, `<path d="${line}" fill="none" stroke="${INK}" stroke-width="40" opacity="0.18" transform="translate(0 9)"/>${planks.join('')}<path d="${line}" fill="none" stroke="${rope}" stroke-width="3" stroke-dasharray="9 5" opacity="0.6"/>`];
};
const slice = (key: string, from: number, to: number) => {
  const at = path(key);
  return at.slice(Math.round(at.length * from), Math.round(at.length * to));
};

// --- What stands about.

const palm = (x: number, y: number, s: number) => {
  const p = (dx: number, dy: number) => `${(x + dx * s).toFixed(1)} ${(y + dy * s).toFixed(1)}`;
  const leaf = (dx: number, dy: number, bow: number, c: string) => `<path d="M${p(8, -58)} Q${p(8 + dx * 0.5, -58 + dy * 0.5 - bow)} ${p(8 + dx, -58 + dy)} Q${p(8 + dx * 0.45, -58 + dy * 0.5 - bow * 0.2)} ${p(8, -58)} Z" fill="${c}" ${K} stroke-width="2.6"/>`;
  return `${props.shadow(x, y + 2, 20 * s)}<path d="M${p(-6, 2)} Q${p(-2, -30)} ${p(5, -58)} L${p(11, -57)} Q${p(6, -28)} ${p(6, 2)} Z" fill="#b8804a" ${K} stroke-width="2.6"/><path d="M${p(-3, -14)} L${p(5, -16)} M${p(-1, -28)} L${p(6, -30)} M${p(2, -42)} L${p(8, -44)}" ${K} stroke-width="2" opacity="0.4"/>${leaf(-34, 16, 26, '#3f9a5e')}${leaf(36, 14, 26, '#3f9a5e')}${leaf(-30, -8, 18, '#5fb86a')}${leaf(30, -12, 18, '#5fb86a')}${leaf(-6, 26, 6, '#4fa862')}<circle cx="${x + 4 * s}" cy="${y - 54 * s}" r="${4.6 * s}" fill="#8a5a3a" ${K} stroke-width="2"/><circle cx="${x + 13 * s}" cy="${y - 53 * s}" r="${4.6 * s}" fill="#8a5a3a" ${K} stroke-width="2"/>`;
};
const starfish = (x: number, y: number) => `<path d="M${x} ${y - 9} l3 6 7 0 -5 5 2 7 -7 -4 -7 4 2 -7 -5 -5 7 0 Z" fill="#ff9a5a" ${K} stroke-width="2"/>`;
const tidePool = (x: number, y: number, rx: number) => `<ellipse cx="${x}" cy="${y + 2}" rx="${rx + 7}" ry="${rx * 0.5 + 6}" fill="#a58a78" ${K} stroke-width="3"/><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${rx * 0.5}" fill="#5cc8e0" ${K} stroke-width="2.6"/><path d="M${x - rx * 0.6} ${y - rx * 0.12} q${rx * 0.3} ${-rx * 0.24} ${rx * 0.7} ${-rx * 0.14}" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cx="${x + rx * 0.35}" cy="${y + rx * 0.14}" r="4" fill="#ff8fb1" ${K} stroke-width="1.8"/>`;
const seaRock = (x: number, y: number, s: number, c: string, hi: string) =>
  `<ellipse cx="${x}" cy="${y + 1}" rx="${21 * s}" ry="${8 * s}" fill="#fff" opacity="0.85"/><path d="M${x - 15 * s} ${y} L${x - 13 * s} ${y - 18 * s} L${x - 4 * s} ${y - 34 * s} L${x + 5 * s} ${y - 29 * s} L${x + 14 * s} ${y - 10 * s} L${x + 15 * s} ${y} Q${x} ${y + 6 * s} ${x - 15 * s} ${y} Z" fill="${c}" ${K} stroke-width="2.8"/><path d="M${x - 8 * s} ${y - 18 * s} L${x - 3 * s} ${y - 28 * s}" stroke="${hi}" stroke-width="${4 * s}" stroke-linecap="round"/>`;
const barrel = (x: number, y: number) => `${props.shadow(x, y + 1, 12)}<path d="M${x - 10} ${y} Q${x - 14} ${y - 13} ${x - 10} ${y - 26} H${x + 10} Q${x + 14} ${y - 13} ${x + 10} ${y} Z" fill="#b8743a" ${K} stroke-width="2.6"/><path d="M${x - 12} ${y - 8} H${x + 12} M${x - 12} ${y - 19} H${x + 12}" stroke="#5e5a6a" stroke-width="3.4"/><ellipse cx="${x}" cy="${y - 26}" rx="10" ry="3.6" fill="#e2b26a" ${K} stroke-width="2.4"/>`;
const anchor = (x: number, y: number) => {
  const d = `M${x} ${y - 42} V${y - 4} M${x - 12} ${y - 34} H${x + 12} M${x - 20} ${y - 18} Q${x - 16} ${y - 2} ${x} ${y - 3} Q${x + 16} ${y - 2} ${x + 20} ${y - 18}`;
  return `${props.shadow(x, y + 1, 22)}<circle cx="${x}" cy="${y - 48}" r="6" fill="none" ${K} stroke-width="8"/><circle cx="${x}" cy="${y - 48}" r="6" fill="none" stroke="#7a8098" stroke-width="3.6"/>${props.inked(d, 5, '#7a8098')}`;
};
/** A snapped mast with a rag of sail left on it. */
const mast = (x: number, y: number, s: number, sail: string) =>
  `${props.shadow(x, y + 2, 18 * s)}${props.inked(`M${x} ${y} L${x + 7 * s} ${y - 92 * s} M${x - 24 * s} ${y - 62 * s} L${x + 36 * s} ${y - 70 * s}`, 6 * s, '#9a6a44')}<path d="M${x - 20 * s} ${y - 60 * s} L${x + 34 * s} ${y - 67 * s} Q${x + 28 * s} ${y - 44 * s} ${x + 33 * s} ${y - 28 * s} L${x + 22 * s} ${y - 36 * s} L${x + 14 * s} ${y - 20 * s} L${x + 4 * s} ${y - 34 * s} L${x - 10 * s} ${y - 22 * s} Q${x - 12 * s} ${y - 44 * s} ${x - 20 * s} ${y - 60 * s} Z" fill="${sail}" ${K} stroke-width="2.8"/>`;
/** A hull's ribs, picked clean. */
const ribs = (x: number, y: number, s: number) =>
  `${props.shadow(x, y + 2, 44 * s)}${[-34, -17, 0, 17, 34].map((dx, i) => props.inked(`M${x + dx * s} ${y} Q${x + (dx - 13) * s} ${y - 26 * s} ${x + (dx + 3) * s} ${y - (i % 2 ? 50 : 42) * s}`, 5.4 * s, '#a87c5a')).join('')}${props.inked(`M${x - 48 * s} ${y} H${x + 48 * s}`, 7 * s, '#8a6248')}`;

/** A hull lying on its keel: the deck seen from above and its near side below. */
const hull = ([x, y]: Pair, w: number, h: number, deep: number, wood: string, side: string, id: string) => {
  const top = `M${x - w} ${y - h * 0.1} C${x - w * 0.6} ${y - h * 1.1} ${x + w * 0.5} ${y - h * 1.1} ${x + w} ${y - h * 0.34}`;
  const foot = (dy: number) => `C${x + w * 0.72} ${y + h * 0.95 + dy} ${x - w * 0.5} ${y + h * 1.1 + dy} ${x - w} ${y - h * 0.1 + dy * 0.3}`;
  const line = `${top} ${foot(0)} Z`;
  return `<path d="${top} L${x + w * 0.96} ${y - h * 0.34 + deep * 0.5} ${foot(deep)} Z" fill="${side}" ${K} stroke-width="3.4"/><clipPath id="${id}"><path d="${line}"/></clipPath><path d="${line}" fill="${wood}" ${K} stroke-width="3.4"/><g clip-path="url(#${id})"><path d="${Array.from({ length: 12 }, (_, i) => `M${x - w} ${y - h + i * h * 0.18} H${x + w}`).join('')}" stroke="${INK}" stroke-width="1.8" opacity="0.3"/><path d="${line}" fill="none" stroke="${side}" stroke-width="13"/></g><path d="${line}" fill="none" ${K} stroke-width="3.4"/>`;
};

// --- The Tide Flats: pale sand, the sea all down the west.

const LOOK: RoadLook = { ...ROAD_PLACES.stormCoast.look, leaf: ['#7fae5a', '#6c9c50'], leafHi: '#a8cc76', rock: '#a99aa4', rockHi: '#d8ccd2' };
const SAND = '#f2d694';
const BEACH = '#eecb88';
const FLATS_SEA: Sea = { water: '#3fa6dc', shallow: '#86dcec', wet: '#c99f5e' };
const COAST: readonly Pair[] = [[-60, 1860], [215, 1860], [235, 1720], [300, 1610], [245, 1500], [120, 1400], [110, 1290], [225, 1205], [215, 1090], [120, 1000], [20, 950], [30, 830], [120, 770], [190, 680], [170, 560], [240, 490], [175, 400], [110, 330], [20, 280], [-60, 300]];
const CREEK = 'M150 1160 C230 1140 300 1186 380 1168 S500 1150 556 1176';
const creekXs = Array.from({ length: 24 }, (_, i) => 150 + i * 18);
const CLIFF = 1010;
const cliff = `M500 ${CLIFF + 6} C560 ${CLIFF - 16} 620 ${CLIFF + 10} 680 ${CLIFF} S740 ${CLIFF - 8} ${W + 10} ${CLIFF} H${W + 260} V${CLIFF + 42} H${W + 10} C700 ${CLIFF + 56} 640 ${CLIFF + 38} 590 ${CLIFF + 48} S520 ${CLIFF + 40} 500 ${CLIFF + 6} Z`;
const wetFlats = (x: number, y: number) => within(COAST, x, y);

const tideFlats: AreaLand = {
  look: LOOK,
  ground: BEACH,
  under: () => [
    `<rect y="${map.areas[0].top}" width="${W}" height="${map.bottom - map.areas[0].top}" fill="${BEACH}"/>`,
    ...([[600, 1560, 200, 170], [430, 1330, 190, 90], [420, 1010, 180, 90], [420, 720, 150, 90], [600, 480, 190, 130]] as const).map(([x, y, rx, ry]) => patch(x, y, rx, ry, '#f8e2ae')),
    ...([[640, 1280, 130, 170], [660, 800, 160, 200], [420, 300, 200, 90]] as const).map(([x, y, rx, ry]) => patch(x, y, rx, ry, '#dcb673')),
    `<clipPath id="coastLand"><rect width="${W}" height="${map.bottom}"/></clipPath><g clip-path="url(#coastLand)">${sea('coastFlats', rounded(COAST), FLATS_SEA)}</g>`,
    isle([spot('bar').x, spot('bar').y], 62, 27, 9, SAND, '#c99f5e'),
    isle([spot('stack').x, spot('stack').y], 62, 27, 30, '#8cc06a', LOOK.rock),
    // The lagoon.
    `<ellipse cx="${spot('lagoon').x + 6}" cy="${spot('lagoon').y - 12}" rx="112" ry="62" fill="${FLATS_SEA.wet}" opacity="0.55"/><ellipse cx="${spot('lagoon').x + 6}" cy="${spot('lagoon').y - 12}" rx="98" ry="50" fill="#fff" ${K} stroke-width="3"/><ellipse cx="${spot('lagoon').x + 6}" cy="${spot('lagoon').y - 12}" rx="91" ry="43" fill="#86dcec"/><ellipse cx="${spot('lagoon').x + 6}" cy="${spot('lagoon').y - 14}" rx="70" ry="29" fill="${FLATS_SEA.water}"/>`,
  ],
  standing: (P) => [
    [FLAT, `<g fill="none" stroke-linecap="round"><path d="${CREEK}" stroke="${FLATS_SEA.wet}" stroke-width="66" opacity="0.55"/><path d="${CREEK}" stroke="${INK}" stroke-width="50"/><path d="${CREEK}" stroke="#fff" stroke-width="44"/><path d="${CREEK}" stroke="${FLATS_SEA.water}" stroke-width="35"/><path d="${CREEK}" stroke="#a8e6f4" stroke-width="3" stroke-dasharray="12 24" transform="translate(0 -7)"/><path d="M122 1166 L196 1152" stroke="#5fbce2" stroke-width="54"/></g>`],
    deck(slice('pools>fire', 0.22, 0.66)),
    deck(slice('dunes>pier', 0.6, 0.93)),
    deck(Array.from({ length: 17 }, (_, i) => ({ x: 82 + i * 6, y: 1556 }))),
    deck(Array.from({ length: 17 }, (_, i) => ({ x: 82 + i * 6, y: 1588 }))),
    [FLAT, `<path d="${cliff}" fill="${LOOK.rock}" ${K} stroke-width="3.4"/><path d="M546 ${CLIFF + 18} v18 M590 ${CLIFF + 14} v22 M700 ${CLIFF + 14} v26 M735 ${CLIFF + 16} v20" ${K} stroke-width="2.4" opacity="0.35"/><path d="M512 ${CLIFF + 8} C566 ${CLIFF - 8} 620 ${CLIFF + 16} 680 ${CLIFF + 7} S740 ${CLIFF} ${W + 10} ${CLIFF + 7} H${W + 260}" fill="none" stroke="#8cc06a" stroke-width="9" stroke-linecap="round"/>`],
    // The sea cave behind the first rescue.
    [810, `<g transform="translate(-14 206) scale(0.75)"><path d="M52 842 Q46 776 92 764 Q124 742 158 762 Q212 774 206 842 Z" fill="${LOOK.rock}" ${K} stroke-width="3.4"/><path d="M88 842 Q88 794 128 792 Q168 794 168 842 Z" fill="#2e2a4a" ${K} stroke-width="3"/><path d="M70 806 q4 -20 18 -28" fill="none" stroke="${LOOK.rockHi}" stroke-width="5" stroke-linecap="round"/></g>`],
    [846, P.crystal(588, 846, 1.1, '#ffe066')], [852, P.crystal(716, 852, 1.2, '#ffe066')], [655, P.crystal(738, 655, 0.9, '#8fd8ff')], [650, P.crystal(618, 650, 0.8, '#ffe066')],
    [1392, ribs(620, 1400, 0.9)], [1330, P.crate(728, 1328)], [1412, barrel(742, 1420)],
    [1544, props.lamp(78, 1548)],
    [1585, P.sign(642, 1560)],
    [1236, tidePool(272, 1326, 24)], [1214, tidePool(300, 1236, 18)],
  ],
  scatter: [
    { n: 34, r: 26, draw: (_, x, y, rnd) => (wetFlats(x, y) ? seaRock(x, y, 0.7 + rnd() * 0.4, LOOK.rock, LOOK.rockHi) : palm(x, y, 0.85 + rnd() * 0.35)) },
    { n: 26, r: 22, draw: (P, x, y, rnd) => (wetFlats(x, y) ? wave(x, y, '#c8f0fa') : rnd() < 0.5 ? tidePool(x, y, 14 + rnd() * 8) : P.driftwood(x, y)) },
    { n: 34, r: 17, draw: (P, x, y, rnd) => (wetFlats(x, y) ? wave(x, y, '#c8f0fa') : rnd() < 0.6 ? P.bush(x, y, 0.75) : P.rock(x, y, 0.75)) },
    { n: 60, r: 10, draw: (P, x, y, rnd) => (wetFlats(x, y) ? wave(x, y, '#a8e6f4') : rnd() < 0.5 ? P.shell(x, y) : starfish(x, y)) },
    { n: 50, r: 6, draw: (P, x, y) => (wetFlats(x, y) ? '' : P.tuft(x, y)) },
  ],
  keepOff: [...waterline(COAST), ...creekXs.map((x) => ({ x, y: 1166, r: 40 })), ...[510, 550, 590, 630, 670, 710, 750].map((x) => ({ x, y: CLIFF + 24, r: 40 })), { x: 82, y: 800, r: 74 }, { x: 105, y: 695, r: 82 }, { x: 105, y: 1090, r: 78 }, { x: 641, y: 498, r: 116 }, { x: 620, y: 1385, r: 50 }],
};

// --- The Wreck Shore: grey shingle, a great ship across the middle of it.

const WRECK: RoadLook = { ...LOOK, leaf: ['#6f9484', '#5f8476'], leafHi: '#94b4a4', pine: ['#4f7a74', '#446c68'], pineHi: '#6c988e', rock: '#7d809a', rockHi: '#b0b4cc' };
const SHINGLE = '#aab0bd';
const WRECK_SEA: Sea = { water: '#357fae', shallow: '#6fb8d0', wet: '#7d8698' };
const WEST: readonly Pair[] = [[-60, -430], [60, -440], [150, -445], [186, -520], [172, -610], [192, -700], [120, -735], [40, -760], [-60, -740]];
const EAST: readonly Pair[] = [[820, -430], [740, -440], [650, -432], [628, -500], [634, -590], [606, -680], [680, -735], [760, -725], [820, -740]];
const wetWreck = (x: number, y: number) => within(WEST, x, y) || within(EAST, x, y);
const SHIP: Pair = [398, -492];

/** The next area's ground, ending in a wandering line over the one before, and the road coming up through it. */
const nextGround = (foot: number, top: number, colour: string) => {
  const d = `M-20 ${top - 20} H${W + 20} V${foot + 14} C${W * 0.84} ${foot + 60} ${W * 0.74} ${foot} ${W * 0.62} ${foot + 26} S${W * 0.39} ${foot + 60} ${W * 0.28} ${foot + 20} S${W * 0.09} ${foot + 50} -20 ${foot + 14} Z`;
  return { d, svg: `<path d="${d}" fill="${colour}"/>` };
};
const roadIn = (key: string) => {
  const d = `M${path(key).map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L')}`;
  return `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="${INK}" stroke-width="30"/><path d="${d}" stroke="#f6e6bd" stroke-width="23"/><path d="${d}" stroke="#e2c88c" stroke-width="4" stroke-dasharray="2 14"/></g>`;
};

const wreckShore: AreaLand = {
  look: WRECK,
  ground: SHINGLE,
  under: () => [
    nextGround(226, map.areas[1].top, SHINGLE).svg,
    ...([[600, 40, 170, 130], [170, -40, 180, 150], [380, -230, 200, 80], [420, -730, 210, 90], [170, -900, 190, 120], [560, -960, 210, 110]] as const).map(([x, y, rx, ry]) => patch(x, y, rx, ry, '#c3c8d2')),
    ...([[380, -20, 160, 90], [400, -500, 250, 150], [650, -240, 130, 90]] as const).map(([x, y, rx, ry]) => patch(x, y, rx, ry, '#8d94a6')),
    roadIn('maw>camp2'),
    sea('coastWest', rounded(WEST), WRECK_SEA),
    sea('coastEast', rounded(EAST), WRECK_SEA),
    isle([spot('chest').x, spot('chest').y], 58, 25, 16, SHINGLE, WRECK.rock),
    hull([spot('brig').x + 2, spot('brig').y + 2], 84, 36, 22, '#b58a62', '#6e4a3c', 'coastBrig'),
  ],
  standing: () => [
    [FLAT, hull(SHIP, 156, 78, 40, '#b58a62', '#6e4a3c', 'coastShip')],
    [FLAT, `<path d="M345 -404 L352 -440 L366 -428 L380 -452 L400 -434 L416 -454 L430 -430 L446 -440 L452 -404 Z" fill="#2e2438" ${K} stroke-width="3"/><path d="M380 -586 L384 -548 H420 L424 -588 Z" fill="#8a6248" ${K} stroke-width="3"/>`],
    [-470, mast(306, -486, 1.25, '#e6dcc8')],
    [-472, mast(498, -494, 0.95, '#e6dcc8')],
    [-452, barrel(336, -452)],
    [-590, mast(726, -606, 0.7, '#e6dcc8')],
    [-168, `<path d="M52 -176 Q70 -236 118 -250 Q176 -252 224 -214 L206 -172 Z" fill="#8a5a44" ${K} stroke-width="3.4"/><path d="M70 -196 Q130 -222 214 -196 M84 -216 Q134 -236 204 -212" fill="none" ${K} stroke-width="2.2" opacity="0.4"/>${props.inked('M150 -246 L196 -286', 7, '#a87c5a')}<path d="M196 -304 l5 11 12 1 -9 8 3 12 -11 -6 -11 6 3 -12 -9 -8 12 -1 Z" fill="#ffc93f" ${K} stroke-width="3"/>`],
    [20, props.crate(82, 14)], [22, barrel(166, 20)], [96, props.crate(66, 96)],
    [-816, anchor(404, -816)], [-60, anchor(505, -40)],
    [-1000, ribs(610, -1004, 1.05)],
    [130, props.lamp(656, 128)],
  ],
  scatter: [
    { n: 16, r: 40, draw: (_, x, y, rnd) => (wetWreck(x, y) ? seaRock(x, y, 0.9, WRECK.rock, WRECK.rockHi) : rnd() < 0.55 ? ribs(x, y, 0.75) : mast(x, y, 0.8, '#d8d0c4')) },
    { n: 34, r: 22, draw: (P, x, y, rnd) => (wetWreck(x, y) ? seaRock(x, y, 0.7, WRECK.rock, WRECK.rockHi) : rnd() < 0.62 ? P.pine(x, y, 0.75 + rnd() * 0.3, rnd() < 0.5 ? 1 : 0) : P.bush(x, y, 0.95)) },
    { n: 60, r: 16, draw: (P, x, y, rnd) => (wetWreck(x, y) ? wave(x, y, '#9fd4e6') : pick(rnd, P.rock(x, y, 0.85), P.rock(x, y, 0.7), barrel(x, y), P.crate(x, y), P.driftwood(x, y), P.bush(x, y, 0.7))) },
    { n: 60, r: 9, draw: (P, x, y, rnd) => (wetWreck(x, y) ? wave(x, y, '#7fbcd4') : rnd() < 0.4 ? P.shell(x, y) : `<ellipse cx="${x}" cy="${y}" rx="7" ry="4" fill="#8d94a6" ${K} stroke-width="1.8"/>`) },
  ],
  keepOff: [...waterline(WEST), ...waterline(EAST), ...[250, 290, 330, 370, 410, 450, 490, 530].map((x) => ({ x, y: -490, r: 92 })), { x: 105, y: -600, r: 78 }, { x: 692, y: -620, r: 96 }, { x: 138, y: -210, r: 96 }, { x: 610, y: -1010, r: 58 }],
};

// --- The Sea Stacks: open water, rock to rock.

const STACK: RoadLook = { ...LOOK, rock: '#6f7596', rockHi: '#a6aecb', pine: ['#4a8a7c', '#3f7a6e'], pineHi: '#6cae9c' };
const DEEP = '#2b6590';
const TURF = '#7fb98a';
/** Each island's half-width, by the spot on it. */
const ISLES: Record<string, number> = { camp3: 110, den3: 72, skerry: 72, cairn: 50, drowned: 50, perch: 76, oysters: 58, arch: 76, blowhole: 66, roost: 66, fire3: 92, gale: 78, reef: 58, grotto: 66 };
const flatten = (rx: number) => rx * 0.46;
const inIsle = (p: Point, id: string) => ((p.x - spot(id).x) / ISLES[id]) ** 2 + ((p.y - spot(id).y) / flatten(ISLES[id])) ** 2 < 0.9;
const BARRED = new Set(['ghostShip', 'sunken', 'lamp']);
/** Bridges over every crossing but the ones a gate has to make. */
const spans = () =>
  pathsOf(map)
    .filter((p) => spot(p.from).area === 3 && !BARRED.has(p.gate?.id ?? ''))
    .map((p) => p.points.filter((q) => !(p.from in ISLES && inIsle(q, p.from)) && !(p.to in ISLES && inIsle(q, p.to)) && Math.hypot(q.x - spot('maw3').x, q.y - spot('maw3').y) > 122));
const MAW = spot('maw3');
const spiral = (r: number, turns: number, at: number) =>
  `M${Array.from({ length: 60 }, (_, i) => {
    const k = i / 59;
    const a = at + k * turns * Math.PI * 2;
    return `${(MAW.x + Math.cos(a) * r * (1 - k * 0.86)).toFixed(1)} ${(MAW.y + Math.sin(a) * r * 0.5 * (1 - k * 0.86)).toFixed(1)}`;
  }).join('L')}`;
const cloud = (x: number, y: number, s: number) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-46 0 C-66 -4 -62 -30 -42 -28 C-40 -50 -8 -54 0 -38 C14 -52 42 -44 40 -24 C62 -26 64 0 46 0 Z" fill="#59608a" ${K} stroke-width="3.4"/><path d="M-40 -20 C-36 -36 -14 -40 -6 -30" fill="none" stroke="#8e97c0" stroke-width="5" stroke-linecap="round"/><path d="M4 -4 L-10 18 H0 L-6 38 L18 10 H8 L16 -4 Z" fill="#ffe066" ${K} stroke-width="3"/></g>`;
const GHOST: Pair = [spot('ghost').x + 2, spot('ghost').y + 2];

const seaStacks: AreaLand = {
  turned: true,
  look: STACK,
  ground: TURF,
  under: () => {
    const open = nextGround(-1104, map.areas[2].top, DEEP);
    return [
      `<path d="${open.d}" fill="none" stroke="#7d8698" stroke-width="40" opacity="0.5"/>${open.svg}<path d="${open.d}" fill="none" stroke="#fff" stroke-width="12"/><path d="${open.d}" fill="none" ${K} stroke-width="3" transform="translate(0 7)"/>`,
      ...([[620, -1300, 190, 110], [140, -1570, 170, 80], [520, -1730, 200, 80], [380, -2010, 170, 70], [660, -2280, 160, 110]] as const).map(([x, y, rx, ry]) => patch(x, y, rx, ry, '#3a7ba6')),
      hull(GHOST, 104, 42, 24, '#9fc4bc', '#4c6e74', 'coastGhost'),
      ...Object.entries(ISLES).sort(([a], [b]) => spot(a).y - spot(b).y).map(([id, rx]) => isle([spot(id).x, spot(id).y + 2], rx, flatten(rx), id === 'reef' || id === 'oysters' ? 8 : 26, id === 'reef' || id === 'oysters' ? '#c9b98a' : TURF, STACK.rock)),
      isle([432, -2046], 44, 20, 20, STACK.rockHi, STACK.rock),
    ];
  },
  standing: (P) => [
    deck(slice('maw2>camp3', 0.46, 0.78)),
    [FLAT, [
      `<ellipse cx="${MAW.x}" cy="${MAW.y}" rx="196" ry="104" fill="#245478"/><ellipse cx="${MAW.x}" cy="${MAW.y}" rx="150" ry="76" fill="#1c4261"/><ellipse cx="${MAW.x}" cy="${MAW.y}" rx="96" ry="46" fill="#142f4a"/>`,
      ...[0, 2.1, 4.2].map((at) => `<path d="${spiral(192, 1.1, at)}" fill="none" stroke="#d8f2fa" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" opacity="0.8"/>`),
    ].join('')],
    ...spans().map((at) => deck(at, '#b58a62', '#6e4a3c')),
    [-1462, mast(424, -1450, 1, '#c8f0e4')], [-1466, mast(536, -1456, 0.8, '#c8f0e4')],
    ...[[466, -1836], [318, -1834]].map(([x, y]) => [y, P.pine(x, y, 0.7)] as const),
    [-1590, P.rock(318, -1588, 0.6)],
    ...([[250, -1212], [140, -1258], [420, -1246], [212, -1412], [664, -1636], [74, -1722], [64, -1922], [446, -1898], [212, -2054], [298, -2078], [706, -1846], [142, -2226]] as const).map(([x, y], i) => [y, i % 3 ? P.flowers(x, y, 4, i) : P.bush(x, y, 0.6)] as const),
    [-1262, P.lamp(268, -1262)],
    [-1960, `<path d="M84 -1962 Q72 -2010 86 -2036 Q106 -2004 104 -1962 Z M104 -1962 Q112 -2016 142 -2024 Q134 -1992 122 -1962 Z" fill="#d8f2fa" ${K} stroke-width="3"/>`],
    [-2272, `<path d="M42 -2264 Q36 -2330 84 -2344 Q142 -2350 158 -2264 Z" fill="${STACK.rock}" ${K} stroke-width="3.4"/><path d="M70 -2264 Q70 -2308 100 -2310 Q130 -2308 130 -2264 Z" fill="#241f3e" ${K} stroke-width="3"/>`],
    [-1892, P.crystal(622, -1884, 0.7, '#ffe066')], [-1890, P.crystal(702, -1882, 0.8, '#ffe066')],
    [-2100, cloud(560, -2470, 1.2)], [-2100, cloud(300, -2480, 0.95)],
  ],
  scatter: [
    { n: 34, r: 28, draw: (_, x, y, rnd) => seaRock(x, y, 0.8 + rnd() * 0.6, STACK.rock, STACK.rockHi) },
    { n: 120, r: 17, draw: (_, x, y, rnd) => wave(x, y, rnd() < 0.5 ? '#7fbcd4' : '#5a9cc0') },
  ],
  keepOff: [...Object.entries(ISLES).map(([id, rx]) => ({ x: spot(id).x, y: spot(id).y + 8, r: rx + 14 })), { x: MAW.x, y: MAW.y, r: 190 }, { x: GHOST[0], y: GHOST[1], r: 116 }, { x: 432, y: -2060, r: 62 }, { x: 100, y: -2300, r: 74 }, { x: 560, y: -2490, r: 74 }, { x: 300, y: -2500, r: 66 }, ...Array.from({ length: 20 }, (_, i) => ({ x: i * 40, y: -1096, r: 34 }))],
};

// --- What bars the way, each from a foot at (60, 90).

/** Flat things in a row through a gate's foot, along its path. */
const steps = ([dx, dy]: Pair, at: readonly number[], draw: (x: number, y: number) => string) => at.map((k) => draw(60 + dx * k, 90 + dy * k)).join('');
const NET = 'M4 88 Q8 44 34 40 T84 36 T116 88 M20 90 Q34 60 26 44 M42 92 Q56 62 50 38 M66 92 Q74 60 76 36 M92 90 Q96 62 98 48 M10 72 Q60 56 112 74 M14 58 Q60 42 106 58';
const VINES = ['M44 124 C36 98 48 78 42 56', 'M76 124 C86 100 72 80 80 56'];
const cork = (x: number, y: number) => `<circle cx="${x}" cy="${y}" r="7" fill="#ff8a5a" ${K} stroke-width="2.6"/><path d="M${x - 6} ${y} h12" stroke="#fff" stroke-width="3"/>`;
const seaGate = (open: boolean) => {
  const post = (x: number) => `<path d="M${x - 17} 94 V22 H${x + 17} V94 Z" fill="#8d92ac" ${K} stroke-width="4"/><path d="M${x - 17} 46 H${x + 17} M${x - 17} 70 H${x + 17} M${x} 22 V46 M${x} 70 V94" ${K} stroke-width="2.2" opacity="0.4"/><path d="M${x - 21} 22 H${x + 21} V12 H${x - 21} Z" fill="#b8bdd2" ${K} stroke-width="3.6"/><circle cx="${x}" cy="4" r="7" fill="#ffd166" ${K} stroke-width="3"/>`;
  const bars = open ? '<path d="M16 24 V38 M34 24 V38 M52 24 V38 M70 24 V38 M88 24 V38 M106 24 V38"' : '<path d="M16 24 V92 M34 24 V96 M52 24 V96 M70 24 V96 M88 24 V96 M106 24 V92 M8 44 H112 M8 70 H112"';
  return `${bars} fill="none" ${K} stroke-width="10"/>${bars} fill="none" stroke="#5e647e" stroke-width="5" stroke-linecap="round"/>${open ? '' : `<rect x="47" y="48" width="26" height="21" rx="4" fill="#ffc93f" ${K} stroke-width="3.4"/><circle cx="60" cy="58" r="3.4" fill="${INK}"/>`}${post(-8)}${post(128)}`;
};
const ladder = (y: number, foot: number) =>
  `${props.inked(`M49 ${y} V${foot} M71 ${y} V${foot}`, 4.5, '#c8a06a')}${Array.from({ length: Math.floor((foot - y) / 11) }, (_, i) => props.inked(`M49 ${y + 7 + i * 11} H71`, 3.6, '#e2b26a')).join('')}`;
const WHIRL = 'M60 90 q9 -5 13 1 q3 9 -13 11 q-24 0 -25 -13 q2 -17 29 -18 q36 1 37 20 q-3 22 -42 23 q-47 -2 -48 -26 q4 -27 52 -29';
const spout = `<path d="M22 -34 Q60 -50 98 -34 Q92 0 78 22 Q88 48 72 88 Q60 96 48 88 Q34 54 46 24 Q28 0 22 -34 Z" fill="#8fd0e8" ${K} stroke-width="4"/><path d="M30 -20 Q60 -6 92 -22 M40 4 Q62 16 82 2 M46 28 Q62 38 78 26 M44 52 Q62 62 80 50 M48 74 Q60 80 74 72" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><ellipse cx="60" cy="92" rx="42" ry="12" fill="none" stroke="#fff" stroke-width="6"/><ellipse cx="60" cy="92" rx="48" ry="16" fill="none" ${K} stroke-width="2.6" opacity="0.5"/>`;
const FOG_PUFFS = [[14, 72, 30], [104, 70, 32], [60, 84, 34], [38, 44, 32], [84, 40, 33], [60, 18, 26], [-14, 90, 20], [134, 90, 20]] as const;
const fog = `${FOG_PUFFS.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r + 3}" fill="#6b7290"/>`).join('')}${FOG_PUFFS.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#dfe4ee"/>`).join('')}<path d="M12 50 h44 M52 70 h52 M34 28 h40 M4 88 h40 M76 92 h40" stroke="#b4bccf" stroke-width="5" stroke-linecap="round"/>`;
const ferry = (lit: boolean) =>
  `<ellipse cx="60" cy="96" rx="66" ry="12" fill="#fff" opacity="0.5"/><path d="M4 66 Q60 86 116 66 Q108 98 88 100 H32 Q12 98 4 66 Z" fill="#5e6e8a" ${K} stroke-width="4"/><path d="M12 76 Q60 94 108 76" fill="none" stroke="#8ea2be" stroke-width="4" stroke-linecap="round"/><path d="M36 74 Q32 20 56 14 Q80 20 76 74 Q56 82 36 74 Z" fill="#3c3658" ${K} stroke-width="4"/><path d="M45 40 Q45 25 56 24 Q68 25 68 40 Q56 48 45 40 Z" fill="#171328"/><circle cx="51" cy="35" r="2.8" fill="${lit ? '#9dffe0' : '#ffe9a0'}"/><circle cx="62" cy="35" r="2.8" fill="${lit ? '#9dffe0' : '#ffe9a0'}"/>${props.inked('M90 88 L98 6', 4.5, '#a87c5a')}<circle cx="98" cy="22" r="${lit ? 20 : 11}" fill="#9dffe0" opacity="0.4"/><rect x="91" y="13" width="14" height="18" rx="4" fill="${lit ? '#9dffe0' : '#6a8a98'}" ${K} stroke-width="3"/>`;
const wisp = (x: number, y: number) => `<ellipse cx="${x}" cy="${y}" rx="21" ry="11" fill="#9dffe0" opacity="0.45"/><ellipse cx="${x}" cy="${y}" rx="14" ry="7" fill="#d8fff2" ${K} stroke-width="2.4"/>`;
const KELP = ['M6 96 C-8 60 30 50 14 14', 'M30 98 C14 66 52 48 34 2', 'M56 98 C40 64 78 44 60 -6', 'M82 98 C68 66 104 48 88 4', 'M108 96 C96 64 126 52 112 18', 'M-6 86 C30 62 84 96 126 70'];
const kelp = `${KELP.map((d) => `<path d="${d}" fill="none" ${K} stroke-width="17"/>`).join('')}${KELP.map((d, i) => `<path d="${d}" fill="none" stroke="${i % 2 ? '#4f9a5e' : '#3d8456'}" stroke-width="10" stroke-linecap="round"/>`).join('')}${[[20, 46], [46, 28], [70, 30], [96, 44], [30, 76], [84, 78]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#d8b04a" ${K} stroke-width="2.2"/>`).join('')}`;
const slab = (x: number, y: number) => `<path d="M${x - 24} ${y} V${y + 9} Q${x} ${y + 20} ${x + 24} ${y + 9} V${y} Z" fill="#7a70a4" ${K} stroke-width="3"/><ellipse cx="${x}" cy="${y}" rx="24" ry="11" fill="#b9a8e0" ${K} stroke-width="3"/><path d="M${x - 6} ${y + 3} L${x} ${y - 5} L${x + 6} ${y + 3}" fill="none" stroke="#fff3a0" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>`;
const sunk = (x: number, y: number) => `<ellipse cx="${x}" cy="${y}" rx="22" ry="9" fill="#8d8ac0" opacity="0.4"/><path d="M${x - 24} ${y - 4} q12 -7 24 0 t24 0" fill="none" stroke="#a8d8ea" stroke-width="3" stroke-linecap="round"/>`;
const cairn = (x: number, y: number, h: number, lit: boolean) =>
  `<path d="M${x - 14} ${y} L${x - 12} ${y - h + 6} Q${x} ${y - h - 8} ${x + 12} ${y - h + 6} L${x + 14} ${y} Z" fill="${lit ? '#b9a8e0' : '#7d809a'}" ${K} stroke-width="3.4"/><path d="M${x - 5} ${y - h / 2 + 8} V${y - h / 2 - 8} L${x + 6} ${y - h / 2}" fill="none" stroke="${lit ? '#fff3a0' : '#4c4f6a'}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
/** The tower stands on its own rock, up and to the left of the crossing it lights. */
const lighthouse = (lit: boolean) =>
  `<g transform="translate(-13 24)">${lit ? '<linearGradient id="coastBeam" gradientUnits="userSpaceOnUse" x1="6" y1="-120" x2="220" y2="-60"><stop offset="0" stop-color="#fff0a0" stop-opacity="0.75"/><stop offset="1" stop-color="#fff0a0" stop-opacity="0"/></linearGradient><path d="M6 -124 L240 -160 L190 50 Z" fill="url(#coastBeam)"/>' : ''}<path d="M-22 6 L-14 -104 H14 L22 6 Q0 14 -22 6 Z" fill="#fff6ea" ${K} stroke-width="4"/><path d="M-20.5 -16 L-18.6 -42 H18.6 L20.5 -16 Z M-16.8 -66 L-15 -90 H15 L16.8 -66 Z" fill="#e8554a"/><path d="M-22 6 L-14 -104 H14 L22 6 Q0 14 -22 6 Z" fill="none" ${K} stroke-width="4"/><path d="M-7 10 V-8 Q0 -17 7 -8 V10 Z" fill="#4a3550" ${K} stroke-width="2.6"/><rect x="-21" y="-110" width="42" height="8" rx="3" fill="#5e647e" ${K} stroke-width="3.4"/><rect x="-12" y="-134" width="24" height="24" fill="${lit ? '#ffe066' : '#3a3f5a'}" ${K} stroke-width="3.4"/><path d="M-18 -134 H18 L0 -154 Z" fill="#e8554a" ${K} stroke-width="3.4"/></g>`;
const reefStone = (x: number, y: number) => `<ellipse cx="${x}" cy="${y + 3}" rx="24" ry="12" fill="#fff" opacity="0.8"/><ellipse cx="${x}" cy="${y}" rx="19" ry="9" fill="#a6aecb" ${K} stroke-width="3"/>`;

const TIDE: Pair = [-0.46, -0.89];
const REEF: Pair = [0.79, -0.61];
const SUNKEN: Pair = [0.14, -0.99];

const gates: Record<string, GateArt> = {
  creek: {
    shut: [[40, 124], [80, 124], [40, 56], [80, 56]].map(([x, y]) => `<rect x="${x - 5}" y="${y - 26}" width="10" height="28" rx="2" fill="#a0703a" ${K} stroke-width="2.8"/>`).join('') + `<path d="M40 104 q10 12 22 6 M80 34 q-6 12 -16 8" fill="none" ${K} stroke-width="3.4"/>`,
    open: `<path d="M44 126 V54 H76 V126 Z" fill="#8a6a44" ${K} stroke-width="3"/>${[62, 74, 86, 98, 110].map((y) => `<path d="M42 ${y} q18 8 36 0" fill="none" ${K} stroke-width="8"/><path d="M42 ${y} q18 8 36 0" fill="none" stroke="#6cc05a" stroke-width="4.4" stroke-linecap="round"/>`).join('')}${VINES.map((d) => `<path d="${d}" fill="none" ${K} stroke-width="13"/><path d="${d}" fill="none" stroke="#4fae45" stroke-width="7.5" stroke-linecap="round"/>`).join('')}${[[40, 104], [44, 74], [80, 98], [77, 66]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="5.6" fill="${i % 2 ? '#ff8fb1' : '#fffaf0'}" ${K} stroke-width="2.2"/><circle cx="${x}" cy="${y}" r="1.8" fill="#ffb020"/>`).join('')}`,
    badge: 74,
  },
  tide: {
    shut: '<path d="M20 78 q10 -9 20 0 t20 0 t20 0 t20 0 M12 96 q10 -9 20 0 t20 0 t20 0 M30 60 q10 -9 20 0 t20 0" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>',
    open: `<g stroke-linecap="round"><path d="M${60 - TIDE[0] * 46} ${90 - TIDE[1] * 46} L${60 + TIDE[0] * 62} ${90 + TIDE[1] * 62}" stroke="#fff" stroke-width="58"/><path d="M${60 - TIDE[0] * 46} ${90 - TIDE[1] * 46} L${60 + TIDE[0] * 62} ${90 + TIDE[1] * 62}" stroke="${SAND}" stroke-width="44"/></g>${steps(TIDE, [-40, -8, 26, 56], (x, y) => `<path d="M${x - 12} ${y} q12 6 24 0" fill="none" stroke="#c99f5e" stroke-width="3" stroke-linecap="round"/>`)}${starfish(70, 74)}`,
  },
  nets: {
    shut: `<path d="M4 92 V50 M116 92 V50" ${K} stroke-width="11"/><path d="M4 90 V50 M116 90 V50" stroke="#a0703a" stroke-width="5.5" stroke-linecap="round"/><path d="${NET}" fill="none" ${K} stroke-width="8"/><path d="${NET}" fill="none" stroke="#7a6248" stroke-width="4" stroke-linecap="round"/>${cork(34, 40)}${cork(84, 37)}${cork(60, 60)}`,
    open: '<ellipse cx="60" cy="88" rx="44" ry="9" fill="#4a3a44" opacity="0.35"/>',
  },
  ladder: { shut: `<ellipse cx="60" cy="44" rx="17" ry="11" fill="#c8a06a" ${K} stroke-width="3.4"/><path d="M50 44 a10 6 0 1 1 10 6 a5 3 0 0 1 -3 -5" fill="none" ${K} stroke-width="2.6"/>`, open: ladder(42, 102), badge: 74 },
  sparks: {
    shut: `<path d="M18 92 L26 52 L40 90 Z M36 94 L50 26 L66 94 Z M60 94 L82 40 L92 94 Z M86 92 L102 58 L108 92 Z" fill="#a8e8f8" ${K} stroke-width="3.4"/><path d="M50 40 L46 82 M80 56 L78 84" stroke="#fff" stroke-width="4" stroke-linecap="round"/><g class="xp-eyes"><path d="M30 44 l8 -14 -3 11 9 -2 -10 16 3 -12 Z M92 40 l8 -16 -3 12 10 -2 -11 18 3 -13 Z M62 18 l8 -14 -3 11 9 -2 -10 16 3 -12 Z" fill="#ffe066" ${K} stroke-width="2.4"/></g>`,
    open: `<path d="M20 92 L26 78 L34 92 Z M88 92 L96 76 L104 92 Z" fill="#cfd8e4" ${K} stroke-width="3"/>`,
    badge: 104,
  },
  wreckShore: { shut: seaGate(false), open: seaGate(true) },
  hatch: {
    shut: `<path d="M26 96 V44 Q60 26 94 44 V96 Z" fill="#8a5a4a" ${K} stroke-width="4"/><path d="M26 60 H94 M26 80 H94" ${K} stroke-width="2.4" opacity="0.5"/>${[[34, 52], [86, 52], [34, 88], [86, 88]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.6" fill="#d8a08a" ${K} stroke-width="2"/>`).join('')}<circle cx="60" cy="68" r="14" fill="none" ${K} stroke-width="9"/><path d="M46 68 H74 M60 54 V82" ${K} stroke-width="8"/><circle cx="60" cy="68" r="14" fill="none" stroke="#b0b6c8" stroke-width="4.4"/><path d="M46 68 H74 M60 54 V82" stroke="#b0b6c8" stroke-width="3.6"/>`,
    open: `<path d="M26 96 V44 Q60 26 94 44 V96 Z" fill="#2e2438" ${K} stroke-width="4"/><path d="M36 114 L42 80 H78 L84 114 Z" fill="#c98a4a" ${K} stroke-width="3"/><path d="M39 98 H81 M41 88 H79" ${K} stroke-width="2" opacity="0.5"/><path d="M94 96 V44 L118 52 V104 Z" fill="#8a5a4a" ${K} stroke-width="3.6"/>`,
    badge: 84,
  },
  whirl: {
    shut: `<ellipse cx="60" cy="90" rx="57" ry="32" fill="#22567c"/><path d="${WHIRL}" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="60" cy="90" rx="9" ry="5" fill="#12283e"/>`,
    open: steps([-0.09, -1], [-46, -14, 18, 50], reefStone),
  },
  spout: {
    shut: spout,
    open: steps([0.1, -1], [-50, -18, 14, 46], (x, y) => `<rect x="${x - 24}" y="${y - 8}" width="48" height="16" rx="3" transform="rotate(${x > 60 ? 6 : -7} ${x} ${y})" fill="#b58a62" ${K} stroke-width="3"/>`),
    badge: 58,
  },
  fog: { shut: fog, open: '', badge: 112 },
  seaStacks: { shut: seaGate(false), open: seaGate(true) },
  ghostShip: { shut: ferry(false), open: steps([1, 0], [-74, -38, -2, 34, 70], (x, y) => wisp(x, y + 6)) + `<g transform="translate(10 60)">${ferry(true)}</g>`, badge: 100 },
  kelp: { shut: kelp, open: `<path d="M2 96 C-10 74 6 62 -4 44 M118 96 C130 74 114 62 124 44" fill="none" ${K} stroke-width="15"/><path d="M2 96 C-10 74 6 62 -4 44 M118 96 C130 74 114 62 124 44" fill="none" stroke="#4f9a5e" stroke-width="9" stroke-linecap="round"/>`, badge: 92 },
  sunken: { shut: steps(SUNKEN, [-52, -20, 14, 48], sunk) + cairn(14, 116, 52, false) + cairn(112, 116, 52, false), open: cairn(14, 116, 52, true) + cairn(112, 116, 52, true) + steps(SUNKEN, [70, 38, 6, -26, -58, -84], slab), badge: 22 },
  lamp: { shut: lighthouse(false) + '<ellipse cx="66" cy="86" rx="52" ry="24" fill="#12283e" opacity="0.55"/><path d="M34 82 q10 -7 20 0 t20 0 M52 96 q10 -7 20 0 t20 0" fill="none" stroke="#5a9cc0" stroke-width="4" stroke-linecap="round"/>', open: steps(REEF, [-66, -34, 0, 34, 68, 102, 136], reefStone) + lighthouse(true) },
};

export const stormCoastLand: Land = {
  areas: [tideFlats, wreckShore, seaStacks],
  gates,
  bare: ['pier', 'bar', 'stack', 'lagoon', 'chest', 'brig', 'hold', 'ghost', 'maw3', ...Object.keys(ISLES)],
  endsAt: { tide: 0.24, whirl: 0.26, spout: 0.24, ghostShip: 0.2, sunken: 0.13, lamp: 0.2 },
};
