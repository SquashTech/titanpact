import { blightedShrineMap as map } from '../../../../data/maps/blightedShrine';
import { pathsOf, type Point } from '../../../../run/campaignMap';
import { props as P, ROAD_PLACES, type RoadLook } from '../../../run/roadScenery';
import { groundOver, type AreaLand, type GateArt, type Land, type Standing } from '../land';

const W = map.width;
const K = `stroke="${P.INK}" stroke-linejoin="round" stroke-linecap="round"`;
/** Before everything else that stands, so it lies over the paths and under the props. */
const FLAT = -1e6;
const STONE = '#9d93b4';
const STONE_HI = '#cbc2de';
const STONE_LO = '#756a90';
const RED = '#a8436a';
const RED_HI = '#d8749a';
const WAX = '#3b3054';
const FLAME = '#c58bff';

type Pair = readonly [number, number];
const spot = (id: string) => map.spots[id];
const path = (key: string) => pathsOf(map).find((p) => p.key === key)!.points;
const bar = (id: string) => pathsOf(map).find((p) => p.gate?.id === id)!.barAt!;
/** A gate drawn where it stands on the land. */
const on = (id: string, svg: string) => `<g transform="translate(${(60 - bar(id).x).toFixed(1)} ${(90 - bar(id).y).toFixed(1)})">${svg}</g>`;
const oval = (x: number, y: number, rx: number, ry: number, fill: string, more = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;
const patches = (at: readonly (readonly [number, number, number, number])[], colour: string) => at.map(([x, y, rx, ry]) => oval(x, y, rx, ry, colour, 'opacity="0.55"'));
const room = (...at: readonly (readonly [number, number, number])[]) => at.map(([x, y, r]) => ({ x, y: y - r * 0.5, r }));
const lineOf = (at: readonly Point[]) => `M${at.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L')}`;
/** The road into the next area, drawn again over its ground. */
const roadIn = (key: string) => {
  const d = lineOf(path(key));
  return `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="${P.INK}" stroke-width="30"/><path d="${d}" stroke="#f6e6bd" stroke-width="23"/><path d="${d}" stroke="#e2c88c" stroke-width="4" stroke-dasharray="2 14"/></g>`;
};

// --- What stands about.
const torii = (x: number, y: number, s = 1) =>
  `${P.shadow(x - 40 * s, y + 1, 12 * s)}${P.shadow(x + 40 * s, y + 1, 12 * s)}<g transform="translate(${x} ${y}) scale(${s})"><path d="M-45 0 L-41 -84 H-31 L-33 0 Z M45 0 L41 -84 H31 L33 0 Z" fill="${RED}" ${K} stroke-width="3.2"/><path d="M-47 0 V-13 H-31 V0 Z M47 0 V-13 H31 V0 Z" fill="${WAX}" ${K} stroke-width="3"/><path d="M-48 -62 H48 V-52 H-48 Z" fill="${RED}" ${K} stroke-width="3.2"/><rect x="-7" y="-80" width="14" height="19" fill="${STONE_HI}" ${K} stroke-width="2.8"/><path d="M-62 -98 Q0 -84 62 -98 L57 -80 Q0 -70 -57 -80 Z" fill="${WAX}" ${K} stroke-width="3.4"/><path d="M-50 -80 Q0 -70 50 -80" fill="none" stroke="${RED_HI}" stroke-width="4" stroke-linecap="round"/></g>`;
const flame = (x: number, y: number, s = 1, c = FLAME) => `<path d="M${x} ${y} C${x - 9 * s} ${y - 3 * s} ${x - 8 * s} ${y - 13 * s} ${x - 1 * s} ${y - 22 * s} C${x + 1 * s} ${y - 14 * s} ${x + 9 * s} ${y - 12 * s} ${x} ${y} Z" fill="${c}" ${K} stroke-width="2.6"/><path d="M${x} ${y - 3 * s} q${-3 * s} ${-4 * s} 0 ${-9 * s} q${3 * s} ${5 * s} 0 ${9 * s}" fill="#fff"/>`;
const candle = (x: number, y: number, h: number, lit = true, w = 9) =>
  `<path d="M${x - w} ${y} V${y - h} H${x + w} V${y} Q${x} ${y + 4} ${x - w} ${y} Z" fill="${WAX}" ${K} stroke-width="2.8"/><path d="M${x - w} ${y - h} q${w * 0.4} ${h * 0.5} ${w * 0.8} 3 q${w * 0.3} ${h * 0.32} ${w * 0.6} 0 q${w * 0.3} ${h * 0.2} ${w * 0.6} -3" fill="#6d5c92" ${K} stroke-width="2.2"/>${lit ? flame(x, y - h - 2, w / 9) : `<path d="M${x} ${y - h} v-6" ${K} stroke-width="3"/>`}`;
const candles = (x: number, y: number) => `${P.shadow(x, y + 1, 22)}${candle(x - 12, y - 3, 17)}${candle(x + 12, y - 2, 24)}${candle(x, y + 2, 11)}`;
const CAPS = ['#8f6ad0', '#c65f96', '#5fa58c'];
const toadstool = (x: number, y: number, s: number, n = 0, lean = 0) =>
  `${P.shadow(x, y + 1, 18 * s)}<g transform="translate(${x} ${y}) rotate(${lean}) scale(${s})"><path d="M-9 1 Q-5 -20 -7 -40 H7 Q5 -20 10 1 Q0 5 -9 1 Z" fill="#efe4f4" ${K} stroke-width="3"/><path d="M-32 -36 C-32 -66 -14 -76 0 -76 S32 -66 32 -36 Q0 -26 -32 -36 Z" fill="${CAPS[n % 3]}" ${K} stroke-width="3.2"/><path d="M-22 -48 Q-19 -62 -7 -67" fill="none" stroke="#fff" stroke-width="4.4" stroke-linecap="round" opacity="0.55"/>${oval(8, -58, 6, 5, '#d8f58a')}${oval(-10, -45, 5, 4, '#d8f58a')}${oval(20, -44, 4.4, 4, '#d8f58a')}</g>`;
/** A bare tree, its branches wound up at the ends. */
const curlTree = (x: number, y: number, s: number, flip = 1) => {
  const limbs = 'M-2 -48 C-10 -72 -36 -66 -36 -84 C-36 -98 -18 -98 -18 -86 C-18 -79 -27 -79 -27 -85 M3 -52 C8 -84 40 -76 38 -98 C36 -112 18 -110 20 -98 C21 -91 30 -92 29 -98 M0 -56 C-2 -84 4 -100 -6 -112 C-14 -120 -22 -108 -14 -105';
  return `${P.shadow(x, y + 2, 20 * s)}<g transform="translate(${x} ${y}) scale(${s * flip} ${s})"><path d="${limbs}" fill="none" ${K} stroke-width="11"/><path d="M-15 2 Q-6 -12 -7 -34 L-6 -58 H7 Q5 -30 9 -14 Q11 -4 18 2 Q0 8 -15 2 Z" fill="#6b4a78" ${K} stroke-width="3.2"/><path d="${limbs}" fill="none" stroke="#6b4a78" stroke-width="5.6" stroke-linecap="round"/><path d="M-2 -8 Q1 -28 -1 -46" fill="none" stroke="#96709f" stroke-width="3.4" stroke-linecap="round"/></g>`;
};
/** A small stone figure in a bib. */
const jizo = (x: number, y: number, c = '#d8547a') =>
  `${P.shadow(x, y + 1, 13)}<path d="M${x - 11} ${y} L${x - 9} ${y - 20} H${x + 9} L${x + 11} ${y} Q${x} ${y + 4} ${x - 11} ${y} Z" fill="${STONE}" ${K} stroke-width="2.6"/><circle cx="${x}" cy="${y - 27}" r="10" fill="${STONE_HI}" ${K} stroke-width="2.6"/><path d="M${x - 9} ${y - 19} Q${x} ${y - 14} ${x + 9} ${y - 19} L${x + 6} ${y - 7} Q${x} ${y - 4} ${x - 6} ${y - 7} Z" fill="${c}" ${K} stroke-width="2.4"/><path d="M${x - 6} ${y - 27} q2 2 4 0 M${x + 2} ${y - 27} q2 2 4 0" fill="none" ${K} stroke-width="1.8"/>`;
const hut = (x: number, y: number, s = 1) =>
  `${P.shadow(x, y + 2, 40 * s)}<g transform="translate(${x} ${y}) scale(${s})"><path d="M-32 0 V-12 H32 V0 Z" fill="${STONE}" ${K} stroke-width="3"/><path d="M-25 -12 V-50 H25 V-12 Z" fill="#7d5a78" ${K} stroke-width="3.2"/><path d="M-11 -12 V-42 H11 V-12 Z" fill="#241c3a" ${K} stroke-width="2.8"/><circle cx="-4" cy="-28" r="2.4" fill="#d8f58a"/><circle cx="5" cy="-28" r="2.4" fill="#d8f58a"/><path d="M-46 -44 Q-22 -58 0 -84 Q22 -58 46 -44 Q0 -56 -46 -44 Z" fill="${WAX}" ${K} stroke-width="3.4"/><path d="M-24 -56 Q-10 -66 -3 -74" fill="none" stroke="#6d5c92" stroke-width="4" stroke-linecap="round"/></g>`;
/** Stone treads laid along a path. */
const treads = (key: string, from = 0, to = 1) => {
  const at = path(key);
  const cut = at.slice(Math.round(at.length * from), Math.round(at.length * to));
  return cut
    .flatMap((p, i) => {
      if (i % 3 || i + 1 >= cut.length) return [];
      const turn = (Math.atan2(cut[i + 1].y - p.y, cut[i + 1].x - p.x) * 180) / Math.PI;
      return [`<rect x="-9" y="-25" width="18" height="50" rx="3" transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${turn.toFixed(1)})" fill="${(i / 3) % 2 ? STONE_HI : '#b9afce'}" ${K} stroke-width="2.6"/>`];
    })
    .reverse()
    .join('');
};

// --- The Lychgate Steps.
const LOOK: RoadLook = { ...ROAD_PLACES.blightedShrine.look, rock: STONE, rockHi: STONE_HI };
const MOSS = '#8fae84';
const steps: AreaLand = {
  turned: true,
  look: LOOK,
  ground: MOSS,
  under: () => [
    `<rect y="${map.areas[0].top}" width="${W}" height="${map.bottom - map.areas[0].top}" fill="${MOSS}"/>`,
    ...patches([[120, 1180, 170, 170], [640, 1160, 180, 190], [640, 1620, 170, 160], [130, 760, 170, 150], [640, 640, 170, 140], [120, 430, 170, 120], [600, 330, 170, 110]], '#76967a'),
    ...patches([[380, 1250, 140, 70], [230, 1640, 170, 80], [450, 820, 160, 70], [420, 400, 210, 100]], '#aec79a'),
    // The bog the box stands in.
    `${oval(spot('bog').x, spot('bog').y + 6, 92, 52, P.INK)}${oval(spot('bog').x, spot('bog').y + 6, 88, 48, LOOK.water)}${oval(spot('bog').x, spot('bog').y + 4, 46, 20, MOSS, `${K} stroke-width="3"`)}<path d="M592 878 h20 M706 902 h22 M626 918 h18 M690 846 h16" stroke="${LOOK.waterHi}" stroke-width="3.4" stroke-linecap="round"/>`,
    // The outlook: a shelf over the steps.
    `<path d="M20 526 V572 Q100 606 180 572 V526 Z" fill="${STONE_LO}" ${K} stroke-width="3"/><path d="M52 556 v20 M92 564 v22 M140 560 v18" ${K} stroke-width="2.4" opacity="0.4"/>${oval(100, 524, 80, 32, '#aec79a', `${K} stroke-width="3"`)}`,
    oval(spot('ringed').x, spot('ringed').y, 84, 40, '#76967a', `${K} stroke-width="3" stroke-dasharray="2 12"`),
  ],
  standing: () => [
    [FLAT, treads('camp>lychgate', 0.24, 0.84) + treads('lychgate>landing', 0.12, 0.92) + treads('landing>avenue', 0.1, 0.9) + treads('avenue>fire', 0.12, 0.84) + treads('statues>porch', 0.12, 0.74)],
    [1530, torii(287, 1536, 0.95)], [1340, torii(376, 1344, 1)], [1140, torii(386, 1146, 1)], [905, torii(442, 912, 0.95)], [530, torii(360, 532, 1)],
    [840, `<g transform="translate(128 838)"><path d="M-62 0 V-76 M62 0 V-76" ${K} stroke-width="15"/><path d="M-62 -2 V-76 M62 -2 V-76" stroke="#7d5a78" stroke-width="8.4" stroke-linecap="round"/><path d="M-82 -72 Q-36 -84 0 -112 Q36 -84 82 -72 Q0 -90 -82 -72 Z" fill="${WAX}" ${K} stroke-width="3.4"/></g>`],
    [1290, `${P.shadow(712, 1302, 28)}<path d="M682 1300 L690 1262 Q712 1252 732 1264 L742 1300 Q712 1312 682 1300 Z" fill="#7d5a78" ${K} stroke-width="3"/>${oval(711, 1263, 21, 8, '#c8a8b8', `${K} stroke-width="3"`)}${oval(711, 1263, 10, 3.6, 'none', 'stroke="#7d5a78" stroke-width="2.4"')}`],
    ...([[590, 590, 0.9, 0], [718, 586, 1, 1], [654, 560, 1.15, 2]] as const).map(([x, y, s, n]): Standing => [y, toadstool(x, y, s, n)]),
    [1596, P.sign(300, 1660)], [1400, jizo(470, 1440)], [1402, jizo(502, 1398, '#7a8fe0')],
    [1190, P.lantern(300, 1262, 0.9)], [1192, P.lantern(468, 1266, 0.9)],
    [330, P.lantern(236, 352, 1.3)], [330, P.lantern(616, 352, 1.3)], [440, candles(214, 440)], [440, candles(630, 440)],
    [960, toadstool(590, 950, 0.7, 1)], [905, toadstool(738, 940, 0.8, 0)],
  ],
  scatter: [
    { n: 26, r: 30, draw: (_, x, y, rnd) => curlTree(x, y, 0.8 + rnd() * 0.3, rnd() < 0.5 ? 1 : -1) },
    { n: 16, r: 26, draw: (_, x, y, rnd) => toadstool(x, y, 0.62 + rnd() * 0.35, Math.floor(rnd() * 3)) },
    { n: 5, r: 34, draw: (_, x, y) => hut(x, y, 0.8) },
    { n: 9, r: 17, draw: (_, x, y, rnd) => jizo(x, y, ['#d8547a', '#7a8fe0', '#e0a84a'][Math.floor(rnd() * 3)]) },
    { n: 10, r: 18, draw: (kit, x, y, rnd) => (rnd() < 0.5 ? kit.lantern(x, y, 0.85) : kit.tombstone(x, y, 0.9)) },
    { n: 16, r: 16, draw: (kit, x, y, rnd) => (rnd() < 0.5 ? kit.rock(x, y, 0.8) : kit.bush(x, y, 0.75)) },
    { n: 22, r: 12, draw: (kit, x, y, rnd) => kit.flowers(x, y, 4, Math.floor(rnd() * 9)) },
    { n: 60, r: 6, draw: (kit, x, y) => kit.tuft(x, y) },
  ],
  keepOff: [
    ...room([287, 1536, 60], [376, 1344, 60], [386, 1146, 60], [442, 912, 60], [360, 532, 60], [712, 1300, 30], [590, 590, 30], [718, 586, 34], [654, 560, 38], [300, 1660, 16], [470, 1440, 15], [502, 1398, 15], [300, 1262, 16], [468, 1266, 16], [236, 352, 20], [616, 352, 20], [214, 440, 26], [630, 440, 26], [590, 950, 24], [738, 940, 26]),
    { x: 100, y: 548, r: 94 }, { x: 662, y: 886, r: 104 }, { x: 128, y: 790, r: 96 },
  ],
};

// --- The Moonlit Pond.
const NIGHT = '#6d92a4';
const POND = { x: 380, y: -492, rx: 146, ry: 172 };
const WATER = '#3c4f94';
const pondRim = (grow: number) => Array.from({ length: 18 }, (_, i) => (i / 18) * Math.PI * 2).map((a) => ({ x: POND.x + Math.cos(a) * (POND.rx + grow), y: POND.y + Math.sin(a) * (POND.ry + grow), a }));
const lily = (x: number, y: number, r: number, bloom = false) =>
  `<path d="M${x} ${y} L${x + r} ${y - r * 0.2} A${r} ${r * 0.5} 0 1 1 ${x + r * 0.8} ${y - r * 0.36} Z" fill="#5fa58c" ${K} stroke-width="2.6"/>${bloom ? `<path d="M${x - 9} ${y - 4} Q${x - 10} ${y - 14} ${x - 3} ${y - 10} Q${x} ${y - 20} ${x + 4} ${y - 10} Q${x + 11} ${y - 14} ${x + 9} ${y - 4} Q${x} ${y + 1} ${x - 9} ${y - 4} Z" fill="#ffb3dc" ${K} stroke-width="2.4"/>` : ''}`;
const cattail = (x: number, y: number) => `<path d="M${x - 7} ${y} Q${x - 8} ${y - 24} ${x - 11} ${y - 38} M${x} ${y} V${y - 46} M${x + 7} ${y} Q${x + 8} ${y - 20} ${x + 13} ${y - 33}" fill="none" stroke="#3f6b66" stroke-width="3.4" stroke-linecap="round"/>${[[-11, -40], [0, -48], [13, -35]].map(([dx, dy]) => `<rect x="${x + dx - 3.6}" y="${y + dy - 12}" width="7.2" height="16" rx="3.6" fill="#7d5a58" ${K} stroke-width="2.2"/>`).join('')}`;
const willow = (x: number, y: number, s: number) =>
  `${P.shadow(x, y + 2, 26 * s)}<g transform="translate(${x} ${y}) scale(${s})"><path d="M-8 2 Q-3 -24 -7 -52 H7 Q3 -24 9 2 Z" fill="#5f4a70" ${K} stroke-width="3"/><path d="M-44 -30 C-52 -78 -26 -104 0 -104 S52 -78 44 -30 L37 -42 L31 -20 L23 -44 L15 -26 L6 -48 L-3 -28 L-12 -46 L-20 -20 L-28 -44 L-36 -24 Z" fill="#7a86c0" ${K} stroke-width="3.2"/><path d="M-30 -66 Q-24 -88 -6 -92 M-22 -50 V-66 M2 -54 V-74 M24 -52 V-68" fill="none" stroke="#a9b4e6" stroke-width="4" stroke-linecap="round"/></g>`;
const pondArea: AreaLand = {
  look: { ...LOOK, leaf: ['#6f7fb8', '#6072a8'], leafHi: '#9aa8dc', pine: ['#4e6a86', '#435c78'], pineHi: '#7490ac' },
  ground: NIGHT,
  under: () => [
    groundOver(map, 188, map.areas[1].top, NIGHT),
    roadIn('porch>camp2'),
    ...patches([[110, -260, 150, 130], [650, -230, 150, 120], [120, -720, 150, 160], [650, -760, 160, 180], [120, -1080, 170, 110], [640, -1090, 160, 90]], '#587c94'),
    ...patches([[230, 50, 170, 80], [380, -200, 120, 50], [380, -790, 170, 60], [450, -1030, 220, 90]], '#8fb0bc'),
    `${oval(POND.x, POND.y + 8, POND.rx + 22, POND.ry + 18, P.INK)}${oval(POND.x, POND.y + 4, POND.rx + 19, POND.ry + 16, STONE)}${pondRim(10).map(({ x, y, a }) => `<path d="M${x.toFixed(1)} ${(y + 3).toFixed(1)} l${(Math.cos(a) * 14).toFixed(1)} ${(Math.sin(a) * 14).toFixed(1)}" ${K} stroke-width="3" opacity="0.6"/>`).join('')}${oval(POND.x, POND.y, POND.rx, POND.ry, WATER, `${K} stroke-width="3.4"`)}${oval(POND.x, POND.y + 14, POND.rx - 22, POND.ry - 30, '#4a62ac')}`,
    `<path d="M262 -560 h26 M470 -590 h24 M300 -640 h18 M486 -420 h20 M256 -430 h16" stroke="#8ea4e6" stroke-width="4" stroke-linecap="round"/>`,
    lily(280, -506, 17, true), lily(306, -596, 14), lily(478, -540, 18), lily(452, -622, 15, true), lily(484, -470, 13), lily(290, -404, 14),
    `${oval(380, -486, 70, 32, P.INK)}<path d="M314 -500 V-488 A66 28 0 0 0 446 -488 V-500 Z" fill="${STONE_LO}" ${K} stroke-width="3"/>${oval(380, -502, 66, 28, '#8fb0bc', `${K} stroke-width="3.2"`)}`,
  ],
  standing: () => [
    [-524, torii(380, -520, 0.86)],
    ...([[232, -352], [528, -352], [214, -628], [546, -628]] as const).map(([x, y]): Standing => [y, P.lantern(x, y, 0.95)]),
    ...([[250, -300], [506, -684], [262, -688]] as const).map(([x, y]): Standing => [y, cattail(x, y)]),
    [-90, `<g transform="translate(645 -64)">${P.shadow(0, 2, 70)}<path d="M-64 0 V-12 H64 V0 Z" fill="${STONE}" ${K} stroke-width="3"/><path d="M-54 -12 V-66 H54 V-12 Z" fill="#e8dcc8" ${K} stroke-width="3.2"/><path d="M-54 -40 H54 M-27 -66 V-12 M0 -66 V-12 M27 -66 V-12" stroke="#7d5a78" stroke-width="3.4"/><path d="M-82 -58 Q-44 -72 0 -104 Q44 -72 82 -58 Q0 -76 -82 -58 Z" fill="${WAX}" ${K} stroke-width="3.6"/></g>`],
    [80, P.lantern(330, 96, 0.9)],
    [-1060, P.lantern(262, -1040, 1.2)], [-1060, P.lantern(662, -1040, 1.2)], [-960, candles(640, -1000)],
    [-938, `${oval(700, -930, 40, 17, WATER, `${K} stroke-width="3"`)}<path d="M682 -934 h16 M702 -924 h14" stroke="#8ea4e6" stroke-width="3" stroke-linecap="round"/>`],
  ],
  scatter: [
    { n: 15, r: 32, draw: (_, x, y, rnd) => willow(x, y, 0.8 + rnd() * 0.25) },
    { n: 12, r: 29, draw: (_, x, y, rnd) => curlTree(x, y, 0.8 + rnd() * 0.2, rnd() < 0.5 ? 1 : -1) },
    { n: 12, r: 24, draw: (_, x, y, rnd) => toadstool(x, y, 0.6 + rnd() * 0.3, Math.floor(rnd() * 3)) },
    { n: 14, r: 17, draw: (_, x, y) => cattail(x, y) },
    { n: 8, r: 18, draw: (kit, x, y) => kit.lantern(x, y, 0.85) },
    { n: 10, r: 16, draw: (_, x, y, rnd) => jizo(x, y, ['#d8547a', '#e0a84a'][Math.floor(rnd() * 2)]) },
    { n: 20, r: 15, draw: (kit, x, y, rnd) => (rnd() < 0.6 ? kit.rock(x, y, 0.8) : kit.bush(x, y, 0.75)) },
    { n: 20, r: 12, draw: (kit, x, y, rnd) => kit.flowers(x, y, 4, Math.floor(rnd() * 9)) },
    { n: 50, r: 6, draw: (kit, x, y) => kit.tuft(x, y) },
  ],
  keepOff: [...pondRim(-20).map(({ x, y }) => ({ x, y, r: 62 })), { ...POND, r: 100 }, ...room([250, -300, 18], [506, -684, 18], [262, -688, 18], [330, 96, 16], [262, -1040, 20], [662, -1040, 20], [640, -1000, 26]), { x: 645, y: -110, r: 88 }, { x: 700, y: -930, r: 48 }, ...Array.from({ length: 20 }, (_, i) => ({ x: i * 40, y: -1226, r: 46 }))],
};

// --- The Hollow Halls: a floor plan, rooms and the passages between them.
const VOID = '#332a52';
const FLOOR = '#8a7eae';
const WALL = '#5f5488';
interface Box { x0: number; y0: number; x1: number; y1: number }
const ROOMS: Record<string, readonly [number, number]> = { camp3: [104, 0], den3: [106, 0], store: [92, 0], matting: [112, 0], crossing: [74, 0], screens: [112, 0], study: [98, 0], court: [116, 0], fire3: [106, 0], chapel: [92, 0], nave: [78, 0], kennel: [92, 0], cell: [92, 0], threshold: [118, 0], altar: [92, 0], porch3: [318, 118] };
const boxOf = (id: string): Box => {
  const [half, more] = ROOMS[id];
  const { x, y } = spot(id);
  return { x0: Math.max(16, x - half), x1: Math.min(W - 16, x + half), y0: y - 84 - more, y1: y + 46 + more * 0.2 };
};
const HALLS = () =>
  pathsOf(map).filter((p) => spot(p.from).area === 3).map((p): Box => {
    const [a, b] = [spot(p.from), spot(p.to)];
    return Math.abs(a.x - b.x) > Math.abs(a.y - b.y) ? { x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), y0: a.y - 34, y1: a.y + 32 } : { x0: a.x - 34 + (b.x - a.x) / 2, x1: a.x + 34 + (b.x - a.x) / 2, y0: Math.min(a.y, b.y), y1: Math.max(a.y, b.y) };
  });
const ENTRY: Box = { x0: 206, x1: 350, y0: -1330, y1: -1200 };
const rect = ({ x0, y0, x1, y1 }: Box, fill: string, grow = 0, more = '') => `<rect x="${x0 - grow}" y="${y0 - grow}" width="${x1 - x0 + grow * 2}" height="${y1 - y0 + grow * 2}" fill="${fill}" ${more}/>`;
const plan = () => {
  const rooms = Object.keys(ROOMS).map(boxOf);
  const walks = [...HALLS(), ENTRY];
  const all = [...rooms, ...walks];
  const walls = rooms.map(({ x0, x1, y0 }) => ({ x0, x1, y0: y0 - 34, y1: y0 }));
  const tiles = `<defs><pattern id="bsTiles" width="46" height="46" patternUnits="userSpaceOnUse"><rect width="46" height="46" fill="${FLOOR}"/><path d="M0 0 H46 M0 0 V46" stroke="${P.INK}" stroke-width="2" opacity="0.2"/><rect x="23" y="23" width="23" height="23" fill="#fff" opacity="0.05"/></pattern></defs>`;
  return [
    tiles,
    ...[...all, ...walls].map((b) => rect(b, '#544a7c', 13)),
    ...[...all, ...walls].map((b) => rect(b, P.INK, 4)),
    ...walls.map((b) => `${rect(b, WALL)}<path d="M${b.x0} ${b.y1 - 9} H${b.x1}" stroke="#453b68" stroke-width="7"/><path d="M${b.x0} ${b.y0 + 4} H${b.x1}" stroke="#8d81b8" stroke-width="5"/>${Array.from({ length: Math.floor((b.x1 - b.x0) / 46) }, (_, i) => `<path d="M${b.x0 + 34 + i * 46} ${b.y0 + 9} V${b.y1 - 13}" stroke="${P.INK}" stroke-width="2.4" opacity="0.4"/>`).join('')}<path d="M${b.x0} ${b.y1} H${b.x1}" ${K} stroke-width="3"/>`),
    ...all.map((b) => rect(b, 'url(#bsTiles)')),
  ].join('');
};
const rug = (id: string, c: string, hi: string) => `${oval(spot(id).x, spot(id).y + 2, ROOMS[id][0] * 0.8, 34, c, `${K} stroke-width="3"`)}${oval(spot(id).x, spot(id).y + 2, ROOMS[id][0] * 0.8 - 9, 27, 'none', `stroke="${hi}" stroke-width="3" stroke-dasharray="7 7"`)}`;
/** Stands on a room's floor against its back wall. */
const inRoom = (id: string, dx: number, dy: number): Pair => [spot(id).x + dx, spot(id).y + dy];
const shelf = (x: number, y: number) =>
  `<rect x="${x - 22}" y="${y - 58}" width="44" height="58" rx="2" fill="#7d5a58" ${K} stroke-width="3"/><path d="M${x - 22} ${y - 30} H${x + 22}" ${K} stroke-width="3"/>${[-15, -8, 0, 8, 15].map((dx, i) => `<rect x="${x + dx - 3.4}" y="${y - 52 + (i % 2) * 4}" width="7" height="${21 - (i % 2) * 4}" fill="${['#c65f96', '#5fa58c', '#e0a84a', '#7a8fe0', '#c65f96'][i]}" ${K} stroke-width="1.8"/><rect x="${x + dx - 3.4}" y="${y - 24 + ((i + 1) % 2) * 4}" width="7" height="${21 - ((i + 1) % 2) * 4}" fill="${['#e0a84a', '#7a8fe0', '#c65f96', '#5fa58c', '#7a8fe0'][i]}" ${K} stroke-width="1.8"/>`).join('')}`;
const banner = (x: number, y: number, c: string) => `<path d="M${x - 12} ${y} H${x + 12} V${y + 44} L${x} ${y + 34} L${x - 12} ${y + 44} Z" fill="${c}" ${K} stroke-width="2.8"/><circle cx="${x}" cy="${y + 16}" r="6" fill="${FLAME}" ${K} stroke-width="2.2"/><circle cx="${x}" cy="${y + 16}" r="2" fill="${P.INK}"/>`;
const pillar = (x: number, y: number) => P.column(x, y, 1.25);
const halls: AreaLand = {
  look: { ...LOOK, rock: '#a79cc6', rockHi: '#d8d0ec' },
  ground: FLOOR,
  under: () => [
    `<rect y="${map.areas[2].top}" width="${W}" height="${map.areas[1].top - map.areas[2].top + 8}" fill="${VOID}"/>`,
    ...Array.from({ length: 60 }, (_, i): Pair => [(i * 173) % W, map.areas[2].top + 20 + ((i * 397) % 1480)]).map(([x, y]) => `<path d="M${x} ${y} h26 v14" fill="none" stroke="#443a68" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`),
    // The front of the shrine, and its foot.
    `<rect x="-10" y="-1262" width="${W + 20}" height="60" fill="${WALL}" ${K} stroke-width="3.4"/><path d="M-10 -1240 H${W + 10}" stroke="#8d81b8" stroke-width="5"/><path d="${Array.from({ length: 13 }, (_, i) => `M${26 + i * 60} -1236 V-1208`).join('')}" stroke="${P.INK}" stroke-width="2.6" opacity="0.4"/><rect x="-10" y="-1208" width="${W + 20}" height="14" fill="${STONE_HI}" ${K} stroke-width="3.4"/>`,
    plan(),
    roadIn('porch2>camp3'),
    rug('camp3', '#7a4a78', RED_HI), rug('fire3', '#7a4a78', RED_HI), rug('court', '#5c4f90', '#a99ae0'), rug('threshold', '#5c4f90', '#a99ae0'),
    oval(spot('porch3').x, spot('porch3').y + 8, 218, 62, '#7a4a78', `${K} stroke-width="3.4"`) + oval(spot('porch3').x, spot('porch3').y + 8, 204, 53, 'none', `stroke="${RED_HI}" stroke-width="4" stroke-dasharray="10 10"`),
  ],
  standing: () => {
    const at = (id: string, dx: number, dy: number, draw: (x: number, y: number) => string): Standing => [spot(id).y + dy, draw(...inRoom(id, dx, dy))];
    return [
      at('store', -52, -58, P.crate), at('store', -24, -60, P.crate), at('store', 62, -48, shelf),
      at('study', -66, -56, shelf), at('study', 68, -56, shelf),
      at('matting', -78, -58, candles), at('screens', 80, -58, candles), at('court', -92, -60, candles), at('court', 92, -60, candles),
      at('crossing', -48, -56, (x, y) => jizo(x, y)), at('crossing', 48, -56, (x, y) => jizo(x, y, '#7a8fe0')),
      at('nave', -54, -56, (x, y) => jizo(x, y, '#e0a84a')), at('nave', 54, -56, (x, y) => jizo(x, y)),
      at('fire3', 76, -54, (x, y) => P.lantern(x, y, 0.9)), at('threshold', -96, -58, candles), at('threshold', 96, -58, candles),
      at('chapel', 60, -58, candles), at('chapel', -66, -58, shelf), at('cell', -66, -60, (x, y) => P.tombstone(x, y, 0.9)), at('cell', 66, -60, (x, y) => P.tombstone(x, y, 0.9)),
      at('kennel', 64, -56, (x, y) => `${P.shadow(x, y, 16)}<path d="M${x - 15} ${y - 10} L${x - 10} ${y} H${x + 10} L${x + 15} ${y - 10} Z" fill="${RED}" ${K} stroke-width="2.6"/><path d="M${x - 8} ${y - 12} q8 -10 16 0" fill="#fff" ${K} stroke-width="2.4"/>`),
      at('altar', -62, -54, candles), at('altar', 62, -54, candles),
      ...[-240, 240].map((dx) => at('porch3', dx, -110, pillar)), ...[-276, 276].map((dx) => at('porch3', dx, 40, pillar)), ...[-150, 150].map((dx) => at('porch3', dx, 58, candles)),
      ...[-170, -60, 60, 170].map((dx, i): Standing => [-2720, banner(spot('porch3').x + dx, -2742, i % 2 ? '#5c4f90' : RED)]),
    ];
  },
  scatter: [],
};

// --- What bars the way.
const frog = (full: boolean) =>
  `${P.shadow(60, 94, 50)}<path d="M8 92 Q-4 56 24 44 Q60 24 96 44 Q124 56 112 92 Q60 104 8 92 Z" fill="${STONE}" ${K} stroke-width="4"/><circle cx="32" cy="34" r="15" fill="${STONE_HI}" ${K} stroke-width="3.6"/><circle cx="88" cy="34" r="15" fill="${STONE_HI}" ${K} stroke-width="3.6"/>${full ? `<path d="M24 34 q8 -9 16 0 M80 34 q8 -9 16 0" fill="none" ${K} stroke-width="3.6"/>` : `<circle cx="34" cy="35" r="5" fill="${P.INK}"/><circle cx="86" cy="35" r="5" fill="${P.INK}"/>`}<path d="M22 58 Q60 46 98 58 Q94 86 60 86 Q26 86 22 58 Z" fill="${full ? '#5cb8f0' : '#3a3054'}" ${K} stroke-width="3.6"/>${full ? '<path d="M36 62 q10 -6 20 0 M66 70 q8 -5 16 0" fill="none" stroke="#d4f0ff" stroke-width="4" stroke-linecap="round"/>' : `<path d="M46 86 Q44 70 60 70 Q76 70 74 86 Z" fill="#c77a96" ${K} stroke-width="3"/>`}<path d="M4 94 q10 -12 22 0 Z M94 94 q12 -12 22 0 Z" fill="${STONE_HI}" ${K} stroke-width="3.4"/><path d="M14 66 q4 -10 10 -14" fill="none" stroke="#7fae7a" stroke-width="6" stroke-linecap="round"/>`;
const bell = (dy: number, s = 1) =>
  `<g transform="translate(60 ${94 + dy}) scale(${s})"><path d="M-46 0 Q-36 -14 -35 -46 Q-33 -84 0 -86 Q33 -84 35 -46 Q36 -14 46 0 Q0 12 -46 0 Z" fill="#6f9c8a" ${K} stroke-width="4"/><path d="M-39 -14 Q0 -4 39 -14 M-35 -52 Q0 -43 35 -52" fill="none" ${K} stroke-width="3"/><path d="M-24 -52 Q-22 -72 -8 -77" fill="none" stroke="#a9d0be" stroke-width="6" stroke-linecap="round"/><circle cx="0" cy="-30" r="9" fill="#a9d0be" ${K} stroke-width="3"/><path d="M-9 -86 Q-9 -100 0 -100 Q9 -100 9 -86" fill="none" ${K} stroke-width="6"/></g>`;
const belfry = `<path d="M-6 94 V-22 M126 94 V-22" ${K} stroke-width="15"/><path d="M-6 92 V-22 M126 92 V-22" stroke="#7d5a78" stroke-width="8.4" stroke-linecap="round"/><path d="M-28 -18 Q22 -30 60 -58 Q98 -30 148 -18 Q60 -36 -28 -18 Z" fill="${WAX}" ${K} stroke-width="3.6"/>`;
const bigLantern = (lit: boolean) =>
  `${lit ? '<circle cx="104" cy="34" r="62" fill="#ffe28a" opacity="0.35"/><circle cx="104" cy="34" r="38" fill="#ffe28a" opacity="0.5"/>' : '<ellipse cx="60" cy="50" rx="80" ry="54" fill="#1f1838" opacity="0.55"/><ellipse cx="60" cy="46" rx="58" ry="40" fill="#1f1838" opacity="0.5"/>'}<g transform="translate(${lit ? 44 : 0} 0)"><path d="M36 94 V84 H84 V94 Z M50 84 V60 H70 V84 Z M34 60 V52 H86 V60 Z" fill="${STONE}" ${K} stroke-width="3.6"/><rect x="38" y="20" width="44" height="32" rx="3" fill="${STONE_HI}" ${K} stroke-width="3.6"/><rect x="48" y="26" width="24" height="20" fill="${lit ? '#ffd166' : '#2a2144'}" ${K} stroke-width="3"/><path d="M24 22 Q46 14 60 -8 Q74 14 96 22 Z" fill="${STONE}" ${K} stroke-width="3.6"/><circle cx="60" cy="-10" r="6" fill="${STONE_HI}" ${K} stroke-width="3"/></g>`;
const sealed = (open: boolean) =>
  `${open ? '' : `<path d="M12 96 V14 H108 V96 Z" fill="#7d5a78" ${K} stroke-width="3.8"/><path d="M60 14 V96" ${K} stroke-width="3"/><path d="M36 14 V96 M84 14 V96" ${K} stroke-width="2.2" opacity="0.4"/>`}<g transform="translate(60 96) scale(1.42)">${torii(0, 0, 1)}</g>${open ? '' : `<path d="M8 40 Q60 58 112 40" fill="none" ${K} stroke-width="13"/><path d="M8 40 Q60 58 112 40" fill="none" stroke="#f0dfb0" stroke-width="7.5" stroke-dasharray="9 3"/>${[30, 60, 90].map((x) => `<path d="M${x} ${x === 60 ? 52 : 48} l-7 9 h9 l-8 11 h9 l-6 10" fill="none" ${K} stroke-width="6.4"/><path d="M${x} ${x === 60 ? 52 : 48} l-7 9 h9 l-8 11 h9 l-6 10" fill="none" stroke="#fff" stroke-width="3.2"/>`).join('')}`}`;
const MOON: Pair = [380, -372];
const glint = (x: number, y: number, rx: number) => oval(x, y, rx + 9, rx * 0.36 + 7, '#fff6c0', 'opacity="0.4"') + oval(x, y, rx, rx * 0.36, '#fff3b0', `${K} stroke-width="2.8"`);
const web = [[-2, 4], [60, -8], [122, 4], [126, 52], [120, 96], [60, 98], [0, 96], [-6, 52]] as const;
const webRing = (k: number) => `M${web.map(([x, y]) => `${(60 + (x - 60) * k).toFixed(1)} ${(46 + (y - 46) * k).toFixed(1)}`).join('L')}Z`;
const webDraw = web.map(([x, y]) => `M60 46 L${x} ${y}`).join('') + [0.3, 0.56, 0.82].map(webRing).join('');
const gatePosts = `<path d="M-10 96 V-6 M130 96 V-6" ${K} stroke-width="17"/><path d="M-10 94 V-6 M130 94 V-6" stroke="${STONE}" stroke-width="10" stroke-linecap="round"/><path d="M-26 -8 H146 V-24 H-26 Z" fill="${STONE_HI}" ${K} stroke-width="3.8"/>`;
const chalk = (faint: boolean) =>
  `<g fill="none" stroke="${faint ? '#cbd8e6' : '#fff'}" stroke-linecap="round" stroke-linejoin="round" ${faint ? 'stroke-dasharray="5 22" opacity="0.7"' : ''}><ellipse cx="60" cy="88" rx="66" ry="34" stroke="${P.INK}" stroke-width="${faint ? 0 : 10}" opacity="0.5"/><ellipse cx="60" cy="88" rx="66" ry="34" stroke-width="5"/><ellipse cx="60" cy="88" rx="48" ry="24" stroke-width="4"/><path d="M60 64 L100 100 L14 82 H106 L20 100 Z" stroke-width="4"/></g>${faint ? '' : [[-6, 88], [126, 88], [60, 54], [60, 122]].map(([x, y]) => flame(x, y + 4, 0.9)).join('')}`;
const faceDoor = (sad: boolean) =>
  `<path d="M22 96 V22 Q60 -14 98 22 V96 Z" fill="#7a86c0" ${K} stroke-width="4"/><path d="M42 12 V96 M78 12 V96" ${K} stroke-width="2.4" opacity="0.4"/><path d="M36 ${sad ? 38 : 42} ${sad ? 'l14 -6' : 'q7 -8 14 0'} M84 ${sad ? 38 : 42} ${sad ? 'l-14 -6' : 'q-7 -8 -14 0'}" fill="none" ${K} stroke-width="4"/>${sad ? `<circle cx="44" cy="48" r="5" fill="${P.INK}"/><circle cx="76" cy="48" r="5" fill="${P.INK}"/>${oval(60, 70, 12, 14, '#2a2144', `${K} stroke-width="3.4"`)}<path d="M40 56 Q32 74 38 94 M80 56 Q88 74 82 94" fill="none" ${K} stroke-width="9"/><path d="M40 56 Q32 74 38 94 M80 56 Q88 74 82 94" fill="none" stroke="#a8defc" stroke-width="5" stroke-linecap="round"/>` : `<path d="M44 62 Q60 80 76 62" fill="none" ${K} stroke-width="4.4"/>`}`;
const row = [[-8, 34, 10], [18, 56, 12], [46, 40, 10], [74, 62, 12], [102, 44, 11], [128, 30, 10]] as const;
const padlock = (x: number, y: number, s: number, c = '#e0b04a') => `<path d="M${x - 6 * s} ${y - 6 * s} v${-5 * s} a${6 * s} ${6 * s} 0 0 1 ${12 * s} 0 v${5 * s}" fill="none" ${K} stroke-width="${3.6 * s}"/><rect x="${x - 9 * s}" y="${y - 7 * s}" width="${18 * s}" height="${15 * s}" rx="${3 * s}" fill="${c}" ${K} stroke-width="2.8"/><circle cx="${x}" cy="${y}" r="${2.2 * s}" fill="${P.INK}"/>`;
const frame = `<path d="M4 96 V8 H116 V96" fill="none" ${K} stroke-width="17"/><path d="M4 94 V8 H116 V94" fill="none" stroke="${STONE}" stroke-width="10" stroke-linejoin="round"/>`;
const guard = (tame: boolean) =>
  `${P.shadow(60, 96, 46)}<path d="M18 98 V82 H102 V98 Z" fill="${STONE_LO}" ${K} stroke-width="3.6"/><path d="M92 74 Q122 62 112 34 Q104 ${tame ? 18 : 26} 98 38 Q104 52 88 58 Z" fill="${STONE_HI}" ${K} stroke-width="3.4"/><path d="M30 82 Q24 46 44 34 H78 Q98 50 92 82 Z" fill="${STONE}" ${K} stroke-width="3.8"/><path d="M36 84 V62 M56 84 V66" ${K} stroke-width="3"/><path d="M18 34 C6 20 14 4 26 8 C28 -8 46 -10 50 -2 C60 -14 80 -6 76 8 C90 10 90 30 78 36 C74 52 26 52 18 34 Z" fill="${STONE_HI}" ${K} stroke-width="3.6"/><circle cx="36" cy="18" r="${tame ? 0 : 4.4}" fill="${P.INK}"/><circle cx="60" cy="18" r="${tame ? 0 : 4.4}" fill="${P.INK}"/>${tame ? `<path d="M30 20 q6 -8 12 0 M54 20 q6 -8 12 0" fill="none" ${K} stroke-width="3.6"/><path d="M40 34 Q48 40 56 34 V42 Q48 54 40 42 Z" fill="#e87a9a" ${K} stroke-width="3"/>` : `<path d="M28 10 l12 5 M68 10 l-12 5" ${K} stroke-width="4"/><path d="M32 34 H64 L60 42 L54 35 L48 42 L42 35 L36 42 Z" fill="#fff" ${K} stroke-width="3"/>`}<path d="M42 26 h12 l-6 6 Z" fill="${P.INK}"/>`;
const altarStone = (open: boolean) =>
  `<path d="M-8 98 L-2 18 H122 L128 98 Z" fill="${STONE}" ${K} stroke-width="4"/><path d="M-14 20 V2 H134 V20 Z" fill="${STONE_HI}" ${K} stroke-width="4"/><path d="M22 98 V56 Q60 14 98 56 V98 Z" fill="#1c1532" ${K} stroke-width="4"/>${open ? `<path d="M36 98 V62 Q60 34 84 62 V98 Z" fill="#6d4fae"/><path d="M46 98 V70 Q60 52 74 70 V98 Z" fill="#f6e6bd"/>` : `${oval(46, 66, 5, 7, FLAME)}${oval(74, 66, 5, 7, FLAME)}<path d="M34 98 l7 -14 7 14 7 -14 7 14 7 -14 7 14 7 -14 7 14" fill="${STONE_HI}" ${K} stroke-width="3"/>`}${candle(4, 2, 18, open)}${candle(116, 2, 24, open)}${candle(24, 2, 12, open)}`;

const gates: Record<string, GateArt> = {
  frog: { shut: frog(false), open: `<g transform="translate(74 14) scale(0.74)">${frog(true)}</g>`, badge: 92 },
  bell: { shut: bell(0, 1.12), open: `${belfry}${bell(-64, 0.6)}`, badge: 72 },
  lantern: { shut: bigLantern(false), open: bigLantern(true), badge: 112 },
  toadstools: { shut: toadstool(4, 88, 1.05, 1, -6) + toadstool(116, 88, 1.05, 2, 6) + toadstool(38, 98, 1.15, 0, -3) + toadstool(84, 99, 1.1, 1, 4), open: toadstool(-22, 72, 0.95, 1, -20) + toadstool(0, 118, 0.85, 0, -24) + toadstool(142, 82, 0.95, 2, 20), badge: 48 },
  pondGate: { shut: sealed(false), open: sealed(true) },
  moon: { shut: on('moon', `<g opacity="0.7">${oval(...MOON, 42, 22, '#c9d2f0')}${oval(MOON[0] - 12, MOON[1] - 5, 8, 4, '#a4b0dc')}${oval(MOON[0] + 14, MOON[1] + 6, 6, 3, '#a4b0dc')}</g><path d="M344 -392 h30 M396 -354 h28 M340 -360 h18" stroke="${WATER}" stroke-width="5" stroke-linecap="round"/>`), open: on('moon', [[380, -322, 26], [388, -350, 28], [374, -380, 32], [386, -412, 28], [378, -442, 25]].map(([x, y, r]) => glint(x, y, r)).join('')), badge: 0 },
  cobwebs: { shut: `${gatePosts}<path d="${webRing(1)}" fill="#e8e4f4" opacity="0.72"/><path d="${webDraw}" fill="none" ${K} stroke-width="6.4"/><path d="${webDraw}" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/><g transform="translate(94 66)"><path d="M-12 -4 l-10 -8 M-12 2 h-12 M12 -4 l10 -8 M12 2 h12" ${K} stroke-width="3"/><circle cx="0" cy="0" r="11" fill="${WAX}" ${K} stroke-width="3"/><circle cx="-4" cy="-1" r="3" fill="#d8f58a"/><circle cx="5" cy="-1" r="3" fill="#d8f58a"/></g>`, open: `${gatePosts}<path d="M0 -4 q14 10 8 30 M120 -4 q-10 12 -6 26" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/>`, badge: 100 },
  chalk: { shut: chalk(false), open: chalk(true), badge: 40 },
  wailing: { shut: faceDoor(true) + oval(60, 100, 60, 11, '#a8defc', 'opacity="0.75"'), open: `<g transform="translate(92 -4) scale(0.8 1)">${faceDoor(false)}</g>`, badge: 116 },
  hallGate: { shut: sealed(false), open: sealed(true) },
  candles: { shut: `<path d="M-20 98 H140" stroke="#1f1838" stroke-width="22" stroke-linecap="round" opacity="0.35"/>${row.map(([x, h, w]) => candle(x, 98, h, true, w)).join('')}`, open: `${[[-8, 30, 60], [128, 26, 62], [26, 40, 56], [96, 36, 58]].map(([x, h, y]) => candle(x, y, h, false, 10)).join('')}<path d="M26 8 q-6 -8 0 -16 M96 14 q6 -8 0 -16" fill="none" stroke="#e8e0f8" stroke-width="4" stroke-linecap="round"/>`, badge: 40 },
  locks: { shut: `<path d="M8 96 V10 H112 V96 Z" fill="#7d5a78" ${K} stroke-width="3.8"/>${frame}<path d="M10 26 L110 84 M110 26 L10 84 M10 55 H110" ${K} stroke-width="8"/><path d="M10 26 L110 84 M110 26 L10 84 M10 55 H110" stroke="#b8b0cc" stroke-width="4" stroke-dasharray="9 4"/>${[[30, 26, 1], [90, 28, 0.9], [60, 24, 0.8], [26, 58, 0.9], [60, 56, 1.5], [94, 58, 1], [38, 84, 1], [82, 84, 0.9]].map(([x, y, s], i) => padlock(x, y, s, i % 3 === 1 ? '#b8b0cc' : '#e0b04a')).join('')}`, open: `${frame}${[[-16, 104], [2, 112], [128, 106], [112, 114]].map(([x, y], i) => padlock(x, y, 0.8, i % 2 ? '#b8b0cc' : '#e0b04a')).join('')}`, badge: 104 },
  dog: { shut: guard(false), open: `<g transform="translate(6 -34) scale(0.82)">${guard(true)}</g>`, badge: 122 },
  hollow: { shut: altarStone(false), open: altarStone(true), badge: 104 },
};

export const blightedShrineLand: Land = {
  areas: [steps, pondArea, halls],
  gates,
  bare: ['bog', 'ringed', 'outlook', 'isle', 'porch3', ...['camp3', 'fire3', 'court', 'threshold']],
  endsAt: { moon: 0.3 },
};
