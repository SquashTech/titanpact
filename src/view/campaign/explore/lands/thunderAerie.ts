import { thunderAerieMap as map } from '../../../../data/maps/thunderAerie';
import { pathsOf, type Point } from '../../../../run/campaignMap';
import { props as P, ROAD_PLACES, type RoadLook } from '../../../run/roadScenery';
import { groundOver, type AreaLand, type GateArt, type Land, type Standing } from '../land';

const W = map.width;
const K = `stroke="${P.INK}" stroke-linejoin="round" stroke-linecap="round"`;
/** Before everything else that stands, so it lies over the paths and under the props. */
const FLAT = -1e6;
const STONE = '#a49cc0';
const STONE_HI = '#d3cbe6';
const FACE = '#8a81a8';
const LIT = '#fff0a0';

type Pair = readonly [number, number];
const spot = (id: string) => map.spots[id];
const path = (key: string) => pathsOf(map).find((p) => p.key === key)!;
const bar = (id: string) => pathsOf(map).find((p) => p.gate?.id === id)!.barAt!;
/** A gate drawn where it stands on the land. */
const on = (id: string, svg: string) => `<g transform="translate(${(60 - bar(id).x).toFixed(1)} ${(90 - bar(id).y).toFixed(1)})">${svg}</g>`;
const oval = (x: number, y: number, rx: number, ry: number, fill: string, more = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;
const patches = (at: readonly (readonly [number, number, number, number])[], colour: string) => at.map(([x, y, rx, ry]) => oval(x, y, rx, ry, colour, 'opacity="0.55"'));
const room = (...at: readonly (readonly [number, number, number])[]) => at.map(([x, y, r]) => ({ x, y: y - r * 0.5, r }));
const lineOf = (at: readonly Point[]) => `M${at.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L')}`;
/** The road into the next area, drawn again over its ground. */
const roadIn = (key: string) => {
  const d = lineOf(path(key).points);
  return `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="${P.INK}" stroke-width="30"/><path d="${d}" stroke="#f6e6bd" stroke-width="23"/><path d="${d}" stroke="#e2c88c" stroke-width="4" stroke-dasharray="2 14"/></g>`;
};

// --- Carved stones.
const RUNES = ['M-5 9 V-9 L5 -2 L-5 4', 'M0 10 V-10 M-6 -4 L0 2 L6 -4', 'M-5 -9 L5 0 L-5 9', 'M-6 9 V-9 L6 9 V-9', 'M0 -10 L7 0 L0 10 L-7 0 Z'];
const rune = (x: number, y: number, n: number, s = 1, colour = LIT) => `<path d="${RUNES[n % RUNES.length]}" transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${colour}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
const CARVED = '#6a6288';
const menhir = (x: number, y: number, h: number, n: number, lit = false) =>
  `${P.shadow(x, y + 1, 19)}<path d="M${x - 17} ${y} L${x - 14} ${y - h + 10} Q${x - 3} ${y - h - 9} ${x + 13} ${y - h + 6} L${x + 17} ${y} Q${x} ${y + 6} ${x - 17} ${y} Z" fill="${STONE}" ${K} stroke-width="3"/><path d="M${x - 9} ${y - h + 12} Q${x - 3} ${y - h + 1} ${x + 5} ${y - h + 3}" fill="none" stroke="${STONE_HI}" stroke-width="4" stroke-linecap="round"/>${rune(x + 1, y - h * 0.48, n, 1, lit ? LIT : CARVED)}`;
/** A finished stone, up off the ground with its shadow under it. */
const floater = (x: number, y: number, s: number, n: number, low = true) =>
  `${low ? P.shadow(x, y, 20 * s) : ''}<g transform="translate(${x} ${y - 44 * s}) scale(${s})"><path d="M-24 -6 L-12 -22 L10 -24 L25 -8 L14 12 L2 28 L-10 14 Z" fill="${STONE}" ${K} stroke-width="3"/><path d="M-24 -6 L-12 -22 L10 -24 L25 -8 Q0 2 -24 -6 Z" fill="#8cc46a" ${K} stroke-width="3"/>${rune(1, 8, n, 0.72)}</g>`;
const sheep = (x: number, y: number, flip = 1) =>
  `${P.shadow(x, y + 1, 17)}<g transform="translate(${x} ${y}) scale(${flip} 1)"><path d="M-8 0 V-8 M7 0 V-8" ${K} stroke-width="5"/><path d="M-15 -8 C-24 -10 -20 -23 -12 -21 C-10 -30 4 -30 6 -23 C16 -25 19 -11 11 -8 C6 -3 -10 -3 -15 -8 Z" fill="#fffaf0" ${K} stroke-width="2.8"/><path d="M9 -22 Q20 -27 24 -17 Q25 -9 17 -9 Q9 -11 9 -22 Z" fill="#4a4060" ${K} stroke-width="2.6"/><circle cx="18" cy="-17" r="1.7" fill="#fff"/><path d="M9 -20 l-6 3" ${K} stroke-width="4"/></g>`;
const edelweiss = (x: number, y: number) => `<path d="M${x} ${y} V${y - 8}" stroke="#4f9a3e" stroke-width="2"/><path d="M${x} ${y - 18} l3 6 7 0 -5 5 2 6 -7 -4 -7 4 2 -6 -5 -5 7 0 Z" fill="#fffaf0" ${K} stroke-width="1.8"/><circle cx="${x}" cy="${y - 9}" r="2.4" fill="#ffc93f"/>`;

// --- The Carved Meadow.
const LOOK: RoadLook = { ...ROAD_PLACES.thunderAerie.look, leafHi: '#8cc46a', flowers: ['#ffe066', '#fffaf0', '#c9a4ff', '#ff8fb1'] };
const MEADOW = '#8fcb68';
const MEADOW_DARK = '#78b659';
const BROOK = 'M-20 992 C40 984 90 978 140 980 S290 916 400 908 S560 978 650 990 S740 998 790 984';
const brookAt: readonly Pair[] = [[0, 988], [45, 983], [92, 979], [140, 979], [190, 970], [235, 950], [280, 932], [330, 916], [370, 910], [430, 910], [480, 924], [530, 946], [580, 968], [620, 984], [690, 992], [735, 992]];
const RING = spot('ring');
const ringStones: readonly Pair[] = [[-74, -92], [44, -92], [122, -36], [58, 94], [-34, 108]];
const GULLY = 'M262 1176 C246 1214 266 1240 250 1270 S266 1330 246 1366';
const gully = `<g fill="none" stroke-linecap="round"><path d="${GULLY}" stroke="${P.INK}" stroke-width="58"/><path d="${GULLY}" stroke="${FACE}" stroke-width="51"/><path d="${GULLY}" stroke="#4d4470" stroke-width="34"/></g><path d="M232 1220 l10 4 M236 1300 l10 -3 M274 1250 l-10 3 M272 1316 l-9 -4" ${K} stroke-width="2.6" opacity="0.5"/>`;
/** The barrow: a green mound with its back to the hill, the lost one before its door. */
const mound = (x: number, y: number) =>
  `<path d="M${x - 88} ${y} C${x - 90} ${y - 84} ${x - 46} ${y - 122} ${x} ${y - 122} S${x + 90} ${y - 84} ${x + 88} ${y} Z" fill="#6aa850" ${K} stroke-width="3.4"/><path d="M${x - 64} ${y - 50} Q${x - 48} ${y - 98} ${x - 6} ${y - 106}" fill="none" stroke="#9ad27a" stroke-width="7" stroke-linecap="round"/><path d="M${x - 34} ${y} V${y - 58} H${x + 34} V${y} Z" fill="#3a3158" ${K} stroke-width="3"/><path d="M${x - 46} ${y} V${y - 60} H${x - 28} V${y} Z M${x + 28} ${y} V${y - 60} H${x + 46} V${y} Z M${x - 54} ${y - 58} L${x - 50} ${y - 80} H${x + 50} L${x + 54} ${y - 58} Z" fill="${STONE}" ${K} stroke-width="3"/>${rune(x, y - 69, 2, 0.7, CARVED)}`;
const meadow: AreaLand = {
  look: LOOK,
  ground: MEADOW,
  under: () => [
    `<rect y="${map.areas[0].top}" width="${W}" height="${map.bottom - map.areas[0].top}" fill="${MEADOW}"/>`,
    ...patches([[140, 1660, 200, 130], [650, 1440, 170, 120], [110, 1170, 160, 90], [600, 760, 210, 130], [130, 540, 180, 150], [640, 430, 160, 150]], MEADOW_DARK),
    ...patches([[420, 1240, 190, 130], [380, 1620, 170, 90], [400, 800, 170, 80], [380, 390, 220, 120]], '#a9dc80'),
    `<ellipse cx="${RING.x}" cy="${RING.y}" rx="86" ry="58" fill="none" stroke="#f6e6bd" stroke-width="9" opacity="0.75"/>`,
    `<g fill="none" stroke-linecap="round"><path d="${BROOK}" stroke="${P.INK}" stroke-width="44"/><path d="${BROOK}" stroke="${LOOK.water}" stroke-width="37"/><path d="${BROOK}" stroke="${LOOK.waterHi}" stroke-width="3" stroke-dasharray="12 24" transform="translate(0 -8)"/></g>`,
    // The crag: a shelf of rock standing over the meadow.
    `<path d="M48 662 V706 Q135 742 222 706 V662 Z" fill="${FACE}" ${K} stroke-width="3"/><path d="M80 690 v20 M122 700 v22 M176 698 v18" ${K} stroke-width="2.4" opacity="0.4"/>${oval(135, 660, 87, 34, '#a9dc80', `${K} stroke-width="3"`)}`,
  ],
  standing: () => [
    [FLAT, gully],
    [FLAT, P.bridge(400, 909)], [FLAT, P.bridge(137, 980)],
    ...ringStones.map(([dx, dy], i): Standing => [RING.y + dy, menhir(RING.x + dx, RING.y + dy, [66, 70, 68, 54, 54][i], i, i % 2 === 0)]),
    [650, mound(spot('barrow').x, spot('barrow').y - 34)],
    [1540, `${P.fence(66, 220, 1540)}${P.fence(66, 220, 1660)}`], [1580, sheep(110, 1590)], [1610, sheep(176, 1622, -1)], [1625, sheep(100, 1640)],
    [1490, sheep(560, 1476)], [1450, sheep(630, 1500, -1)], [1430, sheep(520, 1424, -1)],
    [1610, P.sign(300, 1592)],
    [330, menhir(210, 352, 92, 0, true)], [330, menhir(560, 352, 92, 4, true)], [420, menhir(178, 440, 74, 3, true)], [420, menhir(596, 440, 74, 1, true)],
    [260, floater(120, 300, 1.2, 2)], [260, floater(664, 290, 1.3, 1)],
  ],
  scatter: [
    { n: 18, r: 25, draw: (kit, x, y, rnd) => kit.pine(x, y, 0.9 + rnd() * 0.4, rnd() < 0.5 ? 1 : 0) },
    { n: 8, r: 28, draw: (kit, x, y, rnd) => kit.oak(x, y, 0.85 + rnd() * 0.25) },
    { n: 7, r: 24, draw: (_, x, y, rnd) => floater(x, y, 0.75 + rnd() * 0.3, Math.floor(rnd() * 5)) },
    { n: 9, r: 20, draw: (_, x, y, rnd) => sheep(x, y, rnd() < 0.5 ? 1 : -1) },
    { n: 14, r: 15, draw: (kit, x, y, rnd) => kit.rock(x, y, 0.7 + rnd() * 0.3) },
    { n: 46, r: 13, draw: (kit, x, y, rnd) => kit.flowers(x, y, 5, Math.floor(rnd() * 9)) },
    { n: 30, r: 9, draw: (_, x, y) => edelweiss(x, y) },
    { n: 70, r: 6, draw: (kit, x, y) => kit.tuft(x, y) },
  ],
  keepOff: [
    ...brookAt.map(([x, y]) => ({ x, y, r: 32 })), ...ringStones.map(([dx, dy]) => ({ x: RING.x + dx, y: RING.y + dy - 20, r: 34 })),
    ...[1180, 1220, 1260, 1300, 1340, 1370].map((y) => ({ x: 254, y, r: 38 })),
    ...room([143, 1540, 80], [143, 1660, 80], [143, 1610, 60], [560, 1476, 22], [630, 1500, 22], [520, 1424, 22], [300, 1592, 16], [210, 352, 24], [560, 352, 24], [178, 440, 24], [596, 440, 24], [120, 300, 34], [664, 290, 36]),
    { x: 135, y: 680, r: 98 }, { x: spot('barrow').x, y: spot('barrow').y - 70, r: 96 },
  ],
};

// --- The Switchbacks: a cliff in steps, each leg of the road along the top of one.
const HILL = '#c9c58a';
const CLIFFS: readonly (readonly [string, string, number, number])[] = [
  ['camp2', 'firstBend', 0.12, 0.86],
  ['firstBend', 'secondBend', 0.14, 1.9],
  ['secondBend', 'thirdBend', 0.14, 1.9],
  ['thirdBend', 'lastBend', 0.14, 1.9],
];
const legAt = (a: string, b: string, t: number): Pair => [spot(a).x + (spot(b).x - spot(a).x) * t, spot(a).y + (spot(b).y - spot(a).y) * t];
/** The drop below a leg of the road: nothing where it turns, tall where it runs off the map. */
const cliff = ([a, b, from, to]: (typeof CLIFFS)[number]) => {
  const ts = Array.from({ length: 9 }, (_, i) => from + ((to - from) * i) / 8);
  const lip = ts.map((t, i): Pair => [legAt(a, b, t)[0], legAt(a, b, t)[1] + 42 + (i % 2 ? 5 : -3)]);
  const tall = (i: number) => (a === 'camp2' ? 44 * Math.sin((i / 8) * Math.PI) : 10 + i * 9);
  const foot = lip.map(([x, y], i): Pair => [x, y + tall(i) + (i % 2 ? 7 : 0)]);
  const d = (at: readonly Pair[]) => at.map((p) => p.join(' ')).join('L');
  return `<path d="M${d(lip)}L${d([...foot].reverse())}Z" fill="${FACE}" ${K} stroke-width="3.4"/>${lip.slice(1, -1).map(([x, y], i) => `<path d="M${x} ${y + 12} v${Math.max(4, tall(i + 1) - 18)}" ${K} stroke-width="2.6" opacity="0.35"/><path d="M${x + 16} ${y + 13} l10 ${Math.min(12, tall(i + 1) * 0.3)}" fill="none" stroke="${STONE_HI}" stroke-width="4" stroke-linecap="round" opacity="0.7"/>`).join('')}<path d="M${d(lip)}" fill="none" ${K} stroke-width="15"/><path d="M${d(lip)}" fill="none" stroke="#8cc46a" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`;
};
const cliffRoom = CLIFFS.flatMap(([a, b, from, to]) => Array.from({ length: 14 }, (_, i) => from + ((to - from) * i) / 13).map((t) => ({ x: legAt(a, b, t)[0], y: legAt(a, b, t)[1] + 66 + 18 * t, r: 40 + 12 * t })));
/** A block of cliff with someone up on top of it. */
const tower = (x: number, y: number, rx: number, h: number) =>
  `<path d="M${x - rx} ${y} L${x - rx + 7} ${y + h} Q${x} ${y + h + 22} ${x + rx - 7} ${y + h} L${x + rx} ${y} Z" fill="${FACE}" ${K} stroke-width="3.4"/><path d="M${x - rx * 0.6} ${y + 30} v${h - 26} M${x - rx * 0.1} ${y + 34} v${h - 30} M${x + rx * 0.5} ${y + 30} v${h - 32}" ${K} stroke-width="2.6" opacity="0.35"/>${oval(x, y, rx, rx * 0.4, '#8cc46a', `${K} stroke-width="3.4"`)}`;
const goat = (x: number, y: number, flip = 1) =>
  `${P.shadow(x, y + 1, 15)}<g transform="translate(${x} ${y}) scale(${flip} 1)"><path d="M-9 0 V-10 M7 0 V-10" ${K} stroke-width="5"/><path d="M-14 -10 Q-15 -22 -4 -21 H8 Q13 -16 11 -9 Q0 -5 -14 -10 Z" fill="#e8dcc8" ${K} stroke-width="2.6"/><path d="M7 -20 L10 -31 Q19 -33 23 -23 Q18 -17 12 -17 Z" fill="#e8dcc8" ${K} stroke-width="2.6"/><path d="M12 -31 Q8 -42 -1 -41" fill="none" ${K} stroke-width="5"/><path d="M12 -31 Q8 -42 -1 -41" fill="none" stroke="#b08a5a" stroke-width="2"/><circle cx="16" cy="-26" r="1.6" fill="${P.INK}"/><path d="M19 -20 v6" ${K} stroke-width="3"/></g>`;
const chime = (x: number, y: number) =>
  `${P.shadow(x, y + 1, 30)}${P.inked(`M${x - 26} ${y} V${y - 62} M${x + 26} ${y} V${y - 62} M${x - 34} ${y - 62} H${x + 34}`, 5, '#a0703a')}${[-15, 0, 15].map((dx, i) => `<path d="M${x + dx} ${y - 60} v${12 + i * 3}" ${K} stroke-width="2.4"/><rect x="${x + dx - 5}" y="${y - 48 + i * 3}" width="10" height="20" rx="3" fill="${STONE}" ${K} stroke-width="2.4"/><path d="M${x + dx} ${y - 43 + i * 3} v9" stroke="${LIT}" stroke-width="2.6" stroke-linecap="round"/>`).join('')}`;
const CLIMB: RoadLook = { ...LOOK, rock: STONE, rockHi: STONE_HI };
const switchbacks: AreaLand = {
  look: CLIMB,
  ground: HILL,
  under: () => [
    groundOver(map, 158, map.areas[1].top, HILL),
    roadIn('eyrie>camp2'),
    ...patches([[620, 30, 170, 80], [150, -120, 170, 110], [600, -330, 170, 90], [140, -540, 160, 90], [620, -740, 160, 90], [140, -960, 190, 130]], '#b3b274'),
    ...patches([[170, 40, 150, 60], [560, -1010, 220, 110], [385, -455, 150, 56]], '#dcd8a4'),
    tower(spot('clifftop').x, spot('clifftop').y + 2, 74, 56),
    `<path d="M612 -374 Q660 -402 720 -374 L726 -330 Q662 -308 606 -332 Z" fill="#b8e4f8" opacity="0.7"/>`,
  ],
  standing: () => [
    ...CLIFFS.map((c): Standing => [FLAT, cliff(c)]),
    [92, chime(478, 92)], [-714, chime(520, -714)],
    [80, P.crate(700, 78)], [82, P.crate(728, 92)], [90, P.lamp(628, 92)],
    [-690, goat(700, -668, -1)], [-250, goat(260, -200)],
    [-1070, menhir(420, -1010, 88, 0, true)], [-1070, menhir(700, -1010, 88, 2, true)],
    [-1062, menhir(196, -1062, 52, 1)], [-1040, menhir(330, -1070, 40, 3)],
    [-1090, floater(560, -1118, 1.1, 4)],
  ],
  scatter: [
    { n: 13, r: 24, draw: (kit, x, y, rnd) => kit.pine(x, y, 0.85 + rnd() * 0.35, rnd() < 0.5 ? 1 : 0) },
    { n: 10, r: 22, draw: (_, x, y, rnd) => (rnd() < 0.5 ? floater(x, y, 0.8, Math.floor(rnd() * 5)) : menhir(x, y, 46 + rnd() * 20, Math.floor(rnd() * 5))) },
    { n: 7, r: 19, draw: (_, x, y, rnd) => goat(x, y, rnd() < 0.5 ? 1 : -1) },
    { n: 26, r: 15, draw: (kit, x, y, rnd) => kit.rock(x, y, 0.7 + rnd() * 0.4) },
    { n: 16, r: 14, draw: (kit, x, y) => kit.bush(x, y, 0.7) },
    { n: 30, r: 9, draw: (_, x, y) => edelweiss(x, y) },
    { n: 60, r: 6, draw: (kit, x, y) => kit.tuft(x, y) },
  ],
  keepOff: [...cliffRoom, { x: 105, y: -915, r: 92 }, ...room([478, 92, 38], [520, -714, 38], [700, 78, 18], [728, 92, 18], [628, 92, 14], [700, -668, 20], [260, -200, 20], [420, -1010, 24], [700, -1010, 24], [196, -1062, 22], [330, -1070, 22], [560, -1118, 30], [660, -370, 60])],
};

// --- Above the Clouds: rocks afloat, a figure eight of them, the nest on the last.
const SKY = '#8fbcec';
const TURF = '#8fd07a';
const ISLES: Record<string, number> = { camp3: 98, den3: 74, steps: 52, shelf: 62, drift: 84, pillars: 84, cloudtop: 56, sunrock: 72, basin: 72, fire3: 98, updraft: 84, feathers: 84, lonely: 62, crater: 72, eyrie3: 206 };
const flatten = (rx: number) => rx * 0.42;
/** The Guardian stands to the left of its spot, and its rock with it. */
const midOf = (id: string) => spot(id).x - (id === 'eyrie3' ? 22 : 0);
const isle = (id: string) => {
  const [x, y] = [midOf(id), spot(id).y];
  const rx = ISLES[id];
  const at = (dx: number, dy: number) => `${(x + rx * dx).toFixed(1)} ${(y + rx * dy).toFixed(1)}`;
  const deep = id === 'eyrie3' ? 0.66 : 0.95;
  return `<path d="M${at(-1, 0)} L${at(-0.78, 0.44)} L${at(-0.5, 0.5)} L${at(-0.3, 0.74)} L${at(-0.02, deep)} L${at(0.26, 0.66)} L${at(0.52, 0.56)} L${at(0.82, 0.4)} L${at(1, 0)} Z" fill="${FACE}" ${K} stroke-width="3.4"/><path d="M${at(-0.52, 0.4)} L${at(-0.3, 0.6)} M${at(0.1, 0.48)} L${at(0.02, 0.72)} M${at(0.56, 0.4)} L${at(0.4, 0.5)}" ${K} stroke-width="2.6" opacity="0.4"/>${oval(x, y, rx, flatten(rx), id === 'eyrie3' ? '#e6e2f2' : TURF, `${K} stroke-width="3.4"`)}<path d="M${at(-0.72, -0.17)} Q${at(-0.35, -0.35)} ${at(0.15, -0.34)}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity="0.45"/>`;
};
const inIsle = (p: Point, id: string) => ((p.x - midOf(id)) / ISLES[id]) ** 2 + ((p.y - spot(id).y) / flatten(ISLES[id])) ** 2 < 1.12;
const stepStone = (x: number, y: number, n = 0) => `<path d="M${x - 19} ${y} L${x - 8} ${y + 15} L${x + 3} ${y + 20} L${x + 11} ${y + 13} L${x + 19} ${y} Z" fill="${FACE}" ${K} stroke-width="2.8"/>${oval(x, y, 19, 9.5, STONE_HI, `${K} stroke-width="2.8"`)}<path d="${['M-5 2 L0 -4 L5 2', 'M-6 0 H6 M0 -4 V4', 'M-5 -3 L5 3 M5 -3 L-5 3'][n % 3]}" transform="translate(${x} ${y})" fill="none" stroke="#8d6ad0" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>`;
/** Stones along a crossing, from one rock to the next. */
const crossing = (key: string, from = 0, to = 1) => {
  const { points, from: a, to: b } = path(key);
  const open = points.filter((p) => !(a in ISLES && inIsle(p, a)) && !(b in ISLES && inIsle(p, b)));
  const n = Math.max(2, Math.round((open.length * 6) / 33));
  return Array.from({ length: n }, (_, i) => (i + 0.5) / n)
    .filter((t) => t >= from && t <= to)
    .map((t) => open[Math.min(open.length - 1, Math.floor(t * open.length))])
    .sort((p, q) => p.y - q.y)
    .map((p, i) => stepStone(+p.x.toFixed(1), +p.y.toFixed(1), i))
    .join('');
};
const BARRED: Record<string, number> = { thinCloud: 0, bean: 0 };
const crossings = () => pathsOf(map).filter((p) => spot(p.from).area === 3).map((p) => crossing(p.key, 0, BARRED[p.gate?.id ?? ''] ?? 1)).join('');
/** On each rock the road shows again, as far as its edge. */
const worn = () =>
  pathsOf(map)
    .filter((p) => spot(p.from).area === 3)
    .flatMap((p) => [p.from, p.to].map((id) => p.points.filter((q) => ((q.x - midOf(id)) / ISLES[id]) ** 2 + ((q.y - spot(id).y) / flatten(ISLES[id])) ** 2 < (id === 'eyrie3' ? 0.86 : 0.6))))
    .filter((at) => at.length > 1)
    .map((at) => `<path d="${lineOf(at)}" fill="none" ${K} stroke-width="22"/><path d="${lineOf(at)}" fill="none" stroke="#f6e6bd" stroke-width="16" stroke-linecap="round"/>`)
    .join('');
const puff = (x: number, y: number, s: number, fill = '#fffaff', shade = '#d8def6') =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-58 0 C-80 -2 -78 -30 -52 -28 C-50 -54 -12 -58 -2 -40 C14 -58 50 -48 46 -26 C74 -30 80 0 56 0 Z" fill="${fill}" ${K} stroke-width="${3 / s}"/><path d="M-50 -7 H46" stroke="${shade}" stroke-width="8" stroke-linecap="round"/></g>`;
const wisp = (x: number, y: number, w: number) => `<path d="M${x - w} ${y} H${x + w * 0.5} M${x - w * 0.4} ${y + 12} H${x + w}" stroke="#c4dcf8" stroke-width="7" stroke-linecap="round" opacity="0.8"/>`;
const NEST = { x: midOf('eyrie3'), y: spot('eyrie3').y };
const twigs = Array.from({ length: 40 }, (_, i) => {
  const a = (i / 40) * Math.PI * 2;
  const [x, y] = [NEST.x + Math.cos(a) * 164, NEST.y - 6 + Math.sin(a) * 60];
  const turn = (Math.atan2(Math.cos(a) * 60, -Math.sin(a) * 164) * 180) / Math.PI + (i % 3) * 16 - 16;
  return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(0)})"><rect x="-26" y="-5" width="52" height="10" rx="4" fill="${['#a0703a', '#c08a4a', '#8a5a34'][i % 3]}" ${K} stroke-width="2.6"/></g>`;
}).join('');
const bigEgg = (x: number, y: number, s: number, n: number) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-24 -20 C-24 -46 -10 -62 0 -62 S24 -46 24 -20 C24 -4 12 0 0 0 S-24 -4 -24 -20 Z" fill="#fff3da" ${K} stroke-width="${3.4 / s}"/><path d="M-14 -34 Q-11 -48 -3 -53" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>${oval(9, -40, 4, 5, '#b9a0e8')}${oval(-9, -18, 5, 6, '#b9a0e8')}${rune(5, -18, n, 0.7, '#8d6ad0')}</g>`;
const clouds: AreaLand = {
  look: { ...LOOK, leaf: ['#63b36a', '#53a35c'], leafHi: '#a4e08a' },
  ground: TURF,
  under: () => [`<rect y="${map.areas[2].top}" width="${W}" height="${map.areas[1].top - map.areas[2].top}" fill="${SKY}"/>`],
  standing: (kit) => [
    [
      FLAT,
      [
        groundOver(map, map.areas[1].top - 4, map.areas[2].top, SKY),
        ...patches([[600, -1290, 190, 90], [130, -1430, 170, 60], [390, -1660, 230, 60], [620, -1840, 170, 60], [130, -2010, 170, 70], [420, -2330, 330, 90]], '#a9cff4'),
        ...([[90, -1435, 50], [690, -1450, 40], [270, -1660, 40], [520, -1650, 40], [280, -1860, 36], [500, -2040, 36], [690, -2080, 36], [260, -2080, 40], [90, -2250, 50], [670, -2290, 50]] as const).map(([x, y, w]) => wisp(x, y, w)),
        kit.cloudBank([[20, -1132, 40], [84, -1144, 46], [160, -1130, 40], [232, -1142, 44], [306, -1130, 38], [560, -1136, 40], [628, -1146, 46], [700, -1132, 42], [758, -1142, 40]]),
        ...Object.keys(ISLES).sort((a, b) => spot(a).y - spot(b).y).map(isle),
        worn(),
        crossings(),
        // The way up out of the last area.
        [0.5, 0.62, 0.74].map((t, i) => path('eyrie2>camp3').points[Math.round(path('eyrie2>camp3').points.length * t)]).map((p, i) => stepStone(p.x, p.y, i)).join(''),
        twigs,
        oval(NEST.x, NEST.y - 6, 138, 45, '#d9b878', `${K} stroke-width="2.6"`),
      ].join(''),
    ],
    [-2220, bigEgg(322, -2150, 0.72, 1)], [-2222, bigEgg(462, -2152, 0.78, 3)],
    [-1290, kit.lamp(292, -1318)], [-1290, kit.pine(168, -1312, 0.6)], [-1548, menhir(108, -1552, 44, 0, true)], [-1548, menhir(666, -1546, 58, 2, true)], [-1552, menhir(538, -1556, 48, 1, true)],
    [-1750, `<circle cx="100" cy="-1795" r="30" fill="#ffe066" ${K} stroke-width="3"/>${Array.from({ length: 10 }, (_, i) => `<path d="M100 -1833 v-13" stroke="#ffb84a" stroke-width="6" stroke-linecap="round" transform="rotate(${i * 36} 100 -1795)"/>`).join('')}<path d="M94 -1766 V-1742 M106 -1766 V-1742" ${K} stroke-width="8"/>`],
    [-1752, `${oval(662, -1748, 56, 17, '#5cb8f0', `${K} stroke-width="3"`)}<path d="M630 -1752 h20 M676 -1744 h16" stroke="#d4f0ff" stroke-width="3" stroke-linecap="round"/>`],
    [-1776, kit.bush(452, -1760, 0.7)],
    [-1925, menhir(652, -1922, 56, 4, true)], [-1925, kit.pine(536, -1922, 0.65)], [-1912, kit.pine(236, -1908, 0.65)],
    ...([[196, -1278], [136, -1396], [676, -1346], [216, -1528], [560, -1528], [630, -1900], [140, -1892], [130, -1722], [344, -1946]] as const).map(([x, y], i): Standing => [y, kit.flowers(x, y, 4, i)]),
    // Where it came down.
    [-2140, `${oval(spot('crater').x, spot('crater').y, 50, 18, '#6a5f86', `${K} stroke-width="3"`)}<path d="M64 -2132 l-14 -6 M80 -2140 l-6 -10 M146 -2132 l14 -6 M130 -2140 l6 -10" ${K} stroke-width="3"/>`],
    [-2090, floater(660, -2110, 2, 2, false)],
    [-2340, puff(120, -2330, 1.1)], [-2340, puff(676, -2370, 1.2)],
  ],
  scatter: [
    { n: 8, r: 58, draw: (_, x, y, rnd) => puff(x, y, 0.62 + rnd() * 0.25) },
    { n: 10, r: 32, draw: (_, x, y, rnd) => floater(x, y, 0.8 + rnd() * 0.4, Math.floor(rnd() * 5), false) },
    { n: 16, r: 24, draw: (_, x, y) => puff(x, y, 0.34) },
  ],
  keepOff: [...Object.entries(ISLES).flatMap(([id, rx]) => [{ x: spot(id).x, y: spot(id).y + rx * 0.3, r: rx + 10 }]), { x: 400, y: -2290, r: 150 }, { x: 660, y: -2160, r: 74 }, { x: 120, y: -2360, r: 80 }, { x: 676, y: -2400, r: 84 }, ...Array.from({ length: 20 }, (_, i) => ({ x: i * 40, y: -1165, r: 40 }))],
};

// --- What bars the way.
const slabUp = (n: number) => `<path d="M34 96 L38 30 Q60 14 82 30 L86 96 Z" fill="${STONE}" ${K} stroke-width="3.6"/><path d="M46 40 Q52 28 66 28" fill="none" stroke="${STONE_HI}" stroke-width="5" stroke-linecap="round"/>${n ? '' : `<path d="M50 78 V46 L62 56" fill="none" stroke="${CARVED}" stroke-width="5.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M62 56 L70 64 L58 74" fill="none" stroke="${CARVED}" stroke-width="3" stroke-dasharray="2 7" stroke-linecap="round"/>`}`;
const chisel = P.inked('M96 94 L112 74', 5, '#c8c4d8') + P.inked('M100 98 L122 98', 6, '#a0703a');
const ram = (x: number, y: number, flip: number, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${flip * s} ${s})"><path d="M-22 0 V-16 M-8 0 V-14 M12 0 V-14 M24 0 V-16" ${K} stroke-width="8.4"/><path d="M-34 -18 C-46 -26 -38 -46 -26 -44 C-22 -60 2 -60 8 -50 C24 -56 38 -40 30 -24 C22 -8 -22 -6 -34 -18 Z" fill="#fffaf0" ${K} stroke-width="3.6"/><path d="M-22 -34 q6 -6 12 0 M-4 -24 q6 -6 12 0" fill="none" stroke="#d8ccd8" stroke-width="3.6" stroke-linecap="round"/><path d="M18 -52 Q34 -62 46 -46 Q52 -30 42 -22 Q26 -20 18 -36 Z" fill="#5a4c70" ${K} stroke-width="3.4"/><path d="M24 -52 C10 -66 -4 -48 6 -38 C14 -30 24 -38 18 -46" fill="none" ${K} stroke-width="12"/><path d="M24 -52 C10 -66 -4 -48 6 -38 C14 -30 24 -38 18 -46" fill="none" stroke="#d8b070" stroke-width="6.4" stroke-linecap="round"/><path d="M32 -46 l9 3" ${K} stroke-width="3.4"/><circle cx="37" cy="-38" r="2.8" fill="#fff"/></g>`;
const millhouse = (open: boolean) => {
  const spokes = Array.from({ length: 8 }, (_, i) => `<path d="M112 62 V22" ${K} stroke-width="6" transform="rotate(${i * 45 + (open ? 22 : 0)} 112 62)"/><rect x="103" y="14" width="18" height="10" rx="2" fill="#c98a4a" ${K} stroke-width="2.6" transform="rotate(${i * 45 + (open ? 22 : 0)} 112 62)"/>`).join('');
  return `<path d="M8 100 V26 H94 V100 Z" fill="#f2e6cc" ${K} stroke-width="3.8"/><path d="M8 62 H94 M34 26 V62 M70 26 V62" stroke="#a0703a" stroke-width="5"/><path d="M-6 30 L50 -14 L108 30 Z" fill="#7a5fb0" ${K} stroke-width="3.8"/><path d="M14 22 L50 -6" stroke="#a88ad8" stroke-width="5" stroke-linecap="round"/><path d="M34 100 V70 Q50 56 66 70 V100 Z" fill="${open ? '#3a3158' : '#a0603a'}" ${K} stroke-width="3.2"/>${open ? '' : `<path d="M50 64 V100" ${K} stroke-width="2.4"/><circle cx="57" cy="84" r="2.6" fill="#ffd166"/>`}<circle cx="112" cy="62" r="33" fill="none" ${K} stroke-width="10"/><circle cx="112" cy="62" r="33" fill="none" stroke="#c98a4a" stroke-width="5"/>${spokes}<circle cx="112" cy="62" r="7" fill="${STONE}" ${K} stroke-width="3"/>${open ? '<path d="M138 84 q8 6 6 18 M84 98 q-4 -8 2 -14" fill="none" stroke="#d4f0ff" stroke-width="6" stroke-linecap="round"/>' : ''}`;
};
const BLADES = Array.from({ length: 13 }, (_, i) => -6 + i * 11);
const grass = BLADES.map((x, i) => `<path d="M${x - 8} 98 Q${x - 5} 50 ${x + (i % 2 ? 11 : -9)} ${10 + (i % 3) * 13} Q${x + 7} 56 ${x + 9} 98 Z" fill="${i % 2 ? '#5fae55' : '#4a9648'}" ${K} stroke-width="3"/>`).join('');
const sealed = (open: boolean) =>
  `${[-6, 126].map((x, i) => `<path d="M${x - 19} 96 L${x - 15} 6 Q${x} -12 ${x + 15} 6 L${x + 19} 96 Z" fill="${STONE}" ${K} stroke-width="4"/>${rune(x, 34, i, 1, open ? LIT : CARVED)}${rune(x, 66, i + 2, 1, open ? LIT : CARVED)}`).join('')}<path d="M-34 4 L-24 -22 H144 L154 4 Z" fill="${STONE_HI}" ${K} stroke-width="4"/>${rune(60, -9, 4, 0.8, open ? LIT : CARVED)}${open ? '' : `<path d="M14 96 V6 H106 V96 Z" fill="#6a5f96" ${K} stroke-width="3.6"/><path d="M60 6 V96" ${K} stroke-width="3"/><circle cx="60" cy="52" r="20" fill="#8d7ec0" ${K} stroke-width="3.4"/>${rune(60, 52, 1, 1.1, '#4d4470')}`}`;
const ICE = 'M-2 96 L4 14 Q60 -10 116 14 L122 96 Q60 110 -2 96 Z';
const icefall = `<path d="${ICE}" fill="#a8e0f8" ${K} stroke-width="4"/><path d="M20 20 V88 M42 10 V74 M64 8 V94 M86 12 V70 M104 20 V86" stroke="#e8faff" stroke-width="8" stroke-linecap="round"/><path d="M8 96 l6 -22 8 22 Z M34 100 l8 -28 9 29 Z M74 101 l8 -26 8 25 Z M102 97 l6 -20 8 19 Z" fill="#d4f4ff" ${K} stroke-width="3"/><path d="M50 40 l8 10 -6 10 10 12" fill="none" stroke="#5aa8d0" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>`;
const blaze = (shaded: boolean) =>
  `${shaded ? '' : `<circle cx="60" cy="44" r="78" fill="#fff6c0" opacity="0.6"/><circle cx="60" cy="44" r="56" fill="#fffbe0" opacity="0.85"/>${Array.from({ length: 12 }, (_, i) => `<path d="M60 -20 L54 -46 H66 Z" fill="#ffd84a" ${K} stroke-width="2.6" transform="rotate(${i * 30} 60 44)"/>`).join('')}`}<g transform="translate(${shaded ? 46 : 0} 0)"><path d="M30 96 L36 6 Q60 -14 84 6 L90 96 Z" fill="${shaded ? '#6a6288' : '#ffe27a'}" ${K} stroke-width="4"/>${rune(60, 44, 4, 1.9, shaded ? '#a49cc0' : '#ff9a3a')}${shaded ? `<path d="M26 20 Q60 -26 94 20 L98 44 L84 34 L74 48 L60 36 L46 48 L36 34 L22 44 Z" fill="#3a3158" ${K} stroke-width="3.4"/>` : ''}</g>`;
const LIFT = { x: spot('clifftop').x + 22, top: spot('clifftop').y + 4 };
const basket = (x: number, y: number) => `<path d="M${x - 17} ${y - 20} L${x} ${y - 48} L${x + 17} ${y - 20}" fill="none" ${K} stroke-width="3"/><path d="M${x - 21} ${y - 22} H${x + 21} L${x + 15} ${y} H${x - 15} Z" fill="#d8a45a" ${K} stroke-width="3.2"/><path d="M${x - 18} ${y - 12} H${x + 18} M${x - 7} ${y - 21} V${y - 2} M${x + 7} ${y - 21} V${y - 2}" stroke="#8a5a34" stroke-width="2.4"/>`;
const winch = (up: boolean) => {
  const { x, y } = bar('winch');
  const crank = `<g transform="translate(${x + 44} ${y - 2})"><path d="M-14 4 L-6 -34 H8 L16 4 Z" fill="#a0703a" ${K} stroke-width="3.4"/><circle cx="0" cy="-34" r="15" fill="${up ? '#a8a2ba' : '#b86a3a'}" ${K} stroke-width="3.4"/><circle cx="0" cy="-34" r="5" fill="#5e5a6a" ${K} stroke-width="2.6"/>${P.inked(up ? 'M0 -34 L18 -48' : 'M0 -34 L16 -20', 4, '#5e5a6a')}</g>`;
  const rope = (to: number) => `<path d="M${LIFT.x} ${LIFT.top - 16} V${to} M${LIFT.x} ${LIFT.top - 16} L${x + 44} ${y - 36}" fill="none" ${K} stroke-width="3"/>`;
  const beam = P.inked(`M${LIFT.x - 20} ${LIFT.top + 6} L${LIFT.x} ${LIFT.top - 18} L${LIFT.x + 20} ${LIFT.top + 6}`, 5, '#a0703a');
  const ladder = Array.from({ length: 7 }, (_, i) => P.inked(`M${LIFT.x - 38} ${LIFT.top + 26 + i * 13} h22`, 3.4, '#e2b26a')).join('');
  return on('winch', up ? `${P.inked(`M${LIFT.x - 38} ${LIFT.top + 18} v92 M${LIFT.x - 16} ${LIFT.top + 18} v92`, 4, '#c8a06a')}${ladder}${beam}${rope(LIFT.top + 14)}${basket(LIFT.x, LIFT.top + 58)}${crank}` : `${beam}${rope(y - 40)}${basket(LIFT.x, y + 8)}${crank}`);
};
const ghost = (x: number, y: number, wave: boolean) =>
  `<g transform="translate(${x} ${y})"><path d="M-20 0 Q-28 -58 0 -62 Q28 -58 22 -2 L12 -9 L4 0 L-6 -8 L-12 1 Z" fill="#d4f4ec" ${K} stroke-width="3.6"/><path d="M-14 -34 Q-6 -8 12 -30 L10 -18 L2 -8 L-6 -14 Z" fill="#fff" ${K} stroke-width="2.4"/><circle cx="-7" cy="-42" r="3" fill="${P.INK}"/><circle cx="8" cy="-42" r="3" fill="${P.INK}"/><path d="M-20 -50 Q0 -72 22 -50 Z" fill="#a0603a" ${K} stroke-width="3"/>${P.inked(wave ? 'M20 -30 L34 -48' : 'M20 -26 L36 -22', 5, '#d4f4ec')}${wave ? '' : P.inked('M36 -34 V-10', 5, '#a0703a') + `<rect x="27" y="-42" width="18" height="11" rx="3" fill="#8a86a0" ${K} stroke-width="2.8"/>`}</g>`;
const PUFFS: readonly (readonly [number, number, number])[] = [[-2, 74, 28], [122, 72, 28], [60, 84, 34], [28, 42, 32], [94, 42, 32], [60, 20, 30]];
const storm = `${PUFFS.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r + 3.4}" fill="${P.INK}"/>`).join('')}${PUFFS.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#4d4a72"/>`).join('')}<path d="M10 40 Q22 18 44 20 M78 18 Q96 20 104 36" fill="none" stroke="#7d7aa8" stroke-width="6" stroke-linecap="round"/><path d="M42 56 L30 82 H44 L36 108 L62 74 H48 L56 56 Z M88 60 L80 78 H90 L84 96 L104 72 H94 L98 60 Z" fill="#ffe066" ${K} stroke-width="3"/>`;
const STALK = 'M60 104 C22 82 98 62 60 34 S30 -6 60 -34 S74 -58 60 -72';
const leaf = (x: number, y: number, s: number) => `<path d="M${x} ${y} q${15 * s} -19 ${31 * s} -2 q${-13 * s} 15 ${-31 * s} 2" fill="#7fd06a" ${K} stroke-width="2.8"/>`;
const pot = `<path d="M34 92 L40 118 Q60 124 80 118 L86 92 Z" fill="#c8705a" ${K} stroke-width="3.4"/>${oval(60, 92, 27, 9, '#6a4a3a', `${K} stroke-width="3.4"`)}`;

const gates: Record<string, GateArt> = {
  unfinished: { shut: `<g transform="translate(52 6)">${slabUp(0)}${chisel}</g>`, open: `<path d="M14 88 L36 70 H90 L108 88 L92 104 L60 116 L30 104 Z" fill="${FACE}" ${K} stroke-width="3.6"/><path d="M14 88 L36 70 H90 L108 88 Q60 104 14 88 Z" fill="${STONE_HI}" ${K} stroke-width="3.6"/><path d="M48 92 V76 L66 82 L50 88" fill="none" stroke="#8d6ad0" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>`, badge: 94 },
  ram: { shut: ram(58, 94, 1), open: ram(140, 128, 1, 0.8), badge: 92 },
  wheel: { shut: millhouse(false), open: millhouse(true), badge: 120 },
  grass: { shut: grass, open: `<path d="M-14 98 Q-14 60 -40 40 Q-6 52 0 98 Z M0 98 Q-2 70 -22 56 Q10 64 14 98 Z M134 98 Q134 60 160 40 Q126 52 120 98 Z M120 98 Q122 70 142 56 Q110 64 106 98 Z" fill="#5fae55" ${K} stroke-width="3"/>`, badge: 40 },
  climb: { shut: sealed(false), open: sealed(true) },
  icefall: { shut: icefall, open: `<path d="M2 98 Q60 78 118 98 Q60 116 2 98 Z" fill="#8fd4f4" opacity="0.8"/><path d="M4 92 l6 -20 8 20 Z M102 94 l6 -18 8 18 Z" fill="#d4f4ff" ${K} stroke-width="3"/>`, badge: 50 },
  glare: { shut: blaze(false), open: blaze(true), badge: 100 },
  winch: { shut: winch(false), open: winch(true), badge: 70 },
  carver: { shut: `<g transform="translate(-6 2) scale(0.9)">${slabUp(0)}</g>${ghost(98, 96, false)}`, open: `<g transform="translate(-58 0) scale(0.9)">${slabUp(1)}${rune(60, 56, 0, 1.6)}</g>${ghost(136, 92, true)}`, badge: 98 },
  skyGate: { shut: sealed(false), open: sealed(true) },
  thinCloud: { shut: on('thinCloud', `<g opacity="0.75">${puff(380, bar('thinCloud').y + 14, 0.62, '#dbe8fb', '#b4cdee')}</g>`), open: on('thinCloud', puff(380, bar('thinCloud').y + 32, 0.95)), badge: 52 },
  egg: { shut: `<g transform="translate(60 104)">${bigEgg(0, 0, 1.45, 3)}</g>`, open: `<g transform="translate(142 120) rotate(14)">${bigEgg(0, 0, 0.9, 3)}</g>`, badge: 56 },
  bean: { shut: `${pot}<path d="M60 90 q-2 -12 4 -18" fill="none" ${K} stroke-width="6"/>${oval(66, 66, 11, 8, '#b08a5a', `${K} stroke-width="3"`)}`, open: `${pot}<path d="${STALK}" fill="none" ${K} stroke-width="19"/><path d="${STALK}" fill="none" stroke="#4fae45" stroke-width="12" stroke-linecap="round"/>${[[48, 80, -1], [76, 58, 1], [46, 16, -1], [62, -24, 1]].map(([x, y, s]) => leaf(x, y, s)).join('')}`, badge: 62 },
  thunderhead: { shut: storm, open: `<g transform="translate(-44 40) scale(0.5)">${storm}</g>`, badge: 66 },
};

export const thunderAerieLand: Land = {
  areas: [meadow, switchbacks, clouds],
  gates,
  bare: ['crag', 'clifftop', ...Object.keys(ISLES)],
  endsAt: { winch: 0.54 },
};
