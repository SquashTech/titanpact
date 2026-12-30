import { necropolisMap as map } from '../../../../data/maps/necropolis';
import { pathsOf, type Point } from '../../../../run/campaignMap';
import { props, ROAD_PLACES, type RoadLook } from '../../../run/roadScenery';
import { groundOver, type AreaLand, type GateArt, type Land, type Standing } from '../land';

const W = map.width;
const { INK } = props;
const K = `stroke="${INK}" stroke-linejoin="round" stroke-linecap="round"`;
/** Before everything else that stands, so it lies over the paths and under the props. */
const FLAT = -1e6;

const spot = (id: string) => map.spots[id];
const path = (key: string) => pathsOf(map).find((p) => p.key === key)!.points;
const patches = (colour: string, at: readonly (readonly [number, number, number, number])[]) => at.map(([x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${colour}" opacity="0.6"/>`);
const room = (...at: readonly (readonly [number, number, number])[]) => at.map(([x, y, r]) => ({ x, y, r }));
/** Drawn about its own foot, and set down at one. */
const put = (x: number, y: number, s: number, svg: string) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(2)})">${svg}</g>`;
const stand = (x: number, y: number, svg: string): Standing => [y, svg];
/** A gate's drawing given in the land's own coordinates. */
const on = (id: string, svg: string) => {
  const { x, y } = pathsOf(map).find((p) => p.gate?.id === id)!.barAt!;
  return `<g transform="translate(${60 - x} ${90 - y})">${svg}</g>`;
};
/** Slabs laid across a path. */
const slabs = (at: readonly Point[], wide: number, a: string, b: string) =>
  at.flatMap((p, i) => {
    if (i % 2 || i === at.length - 1) return [];
    const q = at[i + 1];
    return [`<rect x="-6.5" y="${-wide / 2}" width="13" height="${wide}" rx="2.5" transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${((Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI).toFixed(1)})" fill="${i % 4 ? a : b}" ${K} stroke-width="2.4"/>`];
  }).join('');

// --- What stands about a city of the dead.

const STONE = '#a7a9c6';
const STONE_HI = '#dcdff0';
const ROOF = '#6a6796';
const SNOW = '#fbfdff';
const GLOW = '#ffd166';
const grave = (x: number, y: number, s: number, kind: number) =>
  put(x, y, s, `${props.shadow(0, 2, 17)}${[
    `<path d="M-13 1 V-24 Q-13 -38 0 -38 Q13 -38 13 -24 V1 Z" fill="${STONE}" ${K} stroke-width="3"/><path d="M-13 -23 Q-14 -39 0 -39 Q14 -39 13 -23 Q8 -30 3 -26 Q-3 -32 -7 -25 Z" fill="${SNOW}" ${K} stroke-width="2.4"/><path d="M-6 -15 H6 M-6 -8 H3" ${K} stroke-width="2" opacity="0.5"/>`,
    `<path d="M-5 1 V-22 H-14 V-32 H-5 V-42 H5 V-32 H14 V-22 H5 V1 Z" fill="${STONE}" ${K} stroke-width="3"/><path d="M-6 -39 Q0 -48 6 -39 Z M-15 -30 q5 -6 9 -1 Z M6 -31 q5 -5 9 1 Z" fill="${SNOW}" ${K} stroke-width="2.4"/>`,
    `<path d="M-15 1 V-20 L0 -32 L15 -20 V1 Z" fill="${STONE}" ${K} stroke-width="3"/><path d="M-17 -18 L0 -35 L17 -18 Q9 -20 6 -16 Q0 -24 -5 -17 Q-11 -20 -17 -18 Z" fill="${SNOW}" ${K} stroke-width="2.4"/><circle cx="-4" cy="-10" r="2" fill="${INK}"/><circle cx="4" cy="-10" r="2" fill="${INK}"/><path d="M-3 -4 q3 2.4 6 0" fill="none" ${K} stroke-width="2"/>`,
  ][kind % 3]}<path d="M-19 3 q8 -7 17 -3 q10 -6 20 3 Z" fill="${SNOW}"/>`);
const flameAt = (x: number, y: number, s = 1) => put(x, y, s, `<circle cx="0" cy="-7" r="13" fill="${GLOW}" opacity="0.35"/><path d="M-4.4 0 Q-7 -8 0 -16 Q7 -8 4.4 0 Z" fill="#ff9a3a" ${K} stroke-width="2"/><path d="M-1.6 -1 Q-2.6 -5 0 -9 Q2.6 -5 1.6 -1 Z" fill="#fff0b0"/>`);
const stick = (x: number, y: number, h: number, lit: boolean, w = 12) => `<path d="M${x - w / 2} ${y} V${y - h} q${w / 2} -4 ${w} 0 V${y} Z" fill="#fff3da" ${K} stroke-width="2.6"/><path d="M${x - w / 2} ${y - h + 2} v7 M${x + w / 4} ${y - h + 1} v11" stroke="#e8cfa0" stroke-width="3" stroke-linecap="round"/><path d="M${x} ${y - h - 1} v-5" ${K} stroke-width="2.2"/>${lit ? flameAt(x, y - h - 4) : ''}`;
const candles = (x: number, y: number, s: number, lit = true) => put(x, y, s, `<ellipse cx="0" cy="1" rx="22" ry="7" fill="#efe0c0" ${K} stroke-width="2.6"/>${stick(1, -2, 34, lit)}${stick(-11, 1, 18, lit)}${stick(12, 2, 24, lit)}`);
const pumpkin = (x: number, y: number, s: number) => put(x, y, s, `${props.shadow(0, 2, 20)}<path d="M-20 -14 Q-20 -30 -6 -28 Q0 -32 6 -28 Q20 -30 20 -14 Q20 2 0 2 Q-20 2 -20 -14 Z" fill="#ff9a3a" ${K} stroke-width="3"/><path d="M-1 -29 q-1 -8 6 -9" fill="none" ${K} stroke-width="5"/><path d="M-12 -16 l5 -7 5 7 Z M2 -16 l5 -7 5 7 Z M-11 -9 q11 9 22 0 l-3 0 -3 3 -3 -3 -4 0 -3 3 -3 -3 Z" fill="#fff0a8" ${K} stroke-width="1.8"/><path d="M-18 -22 Q-10 -33 0 -29 Q12 -33 18 -22 Q10 -26 4 -23 Q-4 -28 -9 -22 Z" fill="${SNOW}" ${K} stroke-width="2.2"/>`);
const bareTree = (x: number, y: number, s: number) =>
  put(x, y, s, `${props.shadow(0, 2, 20)}<path d="M-9 3 Q-4 -24 -8 -40 L-26 -58 L-22 -62 L-7 -50 L-5 -70 L-14 -86 L-9 -88 L0 -74 L8 -90 L13 -87 L5 -66 L6 -50 L22 -66 L27 -62 L9 -38 Q4 -22 10 3 Q0 7 -9 3 Z" fill="#6a5a78" ${K} stroke-width="3"/><path d="M-26 -60 q4 -7 9 -1 Z M-14 -88 q4 -6 8 1 Z M6 -90 q5 -6 9 1 Z M18 -65 q6 -7 11 1 Z" fill="${SNOW}" ${K} stroke-width="2.4"/><path d="M-4 -10 q2 -14 0 -26" fill="none" stroke="#9a8aa8" stroke-width="3.6" stroke-linecap="round"/><path d="M-19 4 q9 -8 19 -3 q10 -5 19 3 Z" fill="${SNOW}"/>`);
const icicles = (x: number, y: number, n: number) => Array.from({ length: n }, (_, i) => `<path d="M${x + i * 9} ${y} l4.5 ${i % 2 ? 13 : 9} l4.5 ${i % 2 ? -13 : -9} Z" fill="#d6f0ff" ${K} stroke-width="1.8"/>`).join('');
/** A house for the dead: columns, a door, and somebody at home. */
const mausoleum = (x: number, y: number, s: number, lit = true) =>
  put(x, y, s, `${props.shadow(0, 3, 54)}<rect x="-50" y="-8" width="100" height="12" rx="2" fill="${STONE_HI}" ${K} stroke-width="3.2"/><rect x="-42" y="-62" width="84" height="54" fill="${STONE}" ${K} stroke-width="3.2"/><path d="M-14 -8 V-34 Q0 -50 14 -34 V-8 Z" fill="${lit ? '#ffcf6a' : '#3a355c'}" ${K} stroke-width="3"/>${lit ? '' : '<circle cx="-4" cy="-26" r="2.4" fill="#ffe9a0"/><circle cx="5" cy="-26" r="2.4" fill="#ffe9a0"/>'}${[-34, 34].map((dx) => `<rect x="${dx - 6}" y="-58" width="12" height="50" fill="${STONE_HI}" ${K} stroke-width="2.8"/>`).join('')}<path d="M-54 -62 L0 -94 L54 -62 Z" fill="${ROOF}" ${K} stroke-width="3.2"/><path d="M-60 -60 L0 -100 L60 -60 Q46 -64 36 -70 Q26 -66 18 -80 Q6 -78 0 -86 Q-10 -76 -20 -78 Q-28 -66 -38 -68 Q-48 -62 -60 -60 Z" fill="${SNOW}" ${K} stroke-width="3"/>${icicles(-44, -61, 3)}${icicles(20, -61, 2)}`);
/** A tall thin house, leaning a little on its neighbour. */
const house = (x: number, y: number, s: number, wall: string, lean = 0) =>
  put(x, y, s, `<g transform="skewX(${lean})">${props.shadow(0, 3, 40)}<path d="M-30 3 V-84 H30 V3 Z" fill="${wall}" ${K} stroke-width="3.2"/><path d="M-9 3 V-18 Q0 -28 9 -18 V3 Z" fill="#4a4272" ${K} stroke-width="2.8"/>${[[-14, -44], [14, -44], [-14, -70], [14, -70]].map(([a, b], i) => `<path d="M${a - 7} ${b + 9} V${b - 3} Q${a} ${b - 11} ${a + 7} ${b - 3} V${b + 9} Z" fill="${i % 3 ? '#4a4272' : GLOW}" ${K} stroke-width="2.6"/><path d="M${a} ${b - 6} V${b + 9}" ${K} stroke-width="1.8"/>`).join('')}<path d="M-38 -82 L0 -136 L38 -82 Z" fill="${ROOF}" ${K} stroke-width="3.2"/><path d="M-43 -80 L0 -143 L43 -80 Q32 -86 28 -96 Q18 -94 14 -110 Q4 -108 -2 -118 Q-10 -104 -18 -104 Q-24 -90 -32 -90 Q-36 -82 -43 -80 Z" fill="${SNOW}" ${K} stroke-width="3"/>${icicles(-26, -80, 3)}</g>`);
const railing = (x1: number, x2: number, y: number) => {
  const n = Math.round((x2 - x1) / 15);
  return `${Array.from({ length: n + 1 }, (_, i) => `<path d="M${x1 + i * 15} ${y} V${y - 26} l-3.4 -5 3.4 -7 3.4 7 -3.4 5" fill="#5e5a86" ${K} stroke-width="3"/>`).join('')}<path d="M${x1 - 4} ${y - 19} H${x2 + 4} M${x1 - 4} ${y - 6} H${x2 + 4}" ${K} stroke-width="6.4"/><path d="M${x1 - 4} ${y - 19} H${x2 + 4} M${x1 - 4} ${y - 6} H${x2 + 4}" stroke="#8d88b6" stroke-width="2.6"/>`;
};
const lampPost = (x: number, y: number) => put(x, y, 1, `${props.shadow(0, 2, 10)}<path d="M0 0 V-52" ${K} stroke-width="8"/><path d="M0 -1 V-52" stroke="#6a6796" stroke-width="3.4"/><circle cx="0" cy="-64" r="22" fill="${GLOW}" opacity="0.28"/><path d="M-9 -52 L-11 -72 H11 L9 -52 Z" fill="#ffe9a0" ${K} stroke-width="2.8"/><path d="M-14 -71 Q0 -90 14 -71 Z" fill="${SNOW}" ${K} stroke-width="2.8"/>`);
const drift = (x: number, y: number, s: number) => put(x, y, s, `<path d="M-34 4 Q-26 -14 -8 -10 Q4 -22 18 -9 Q32 -10 36 4 Z" fill="${SNOW}" ${K} stroke-width="2.6"/><path d="M-20 -3 q8 -6 16 -2" fill="none" stroke="#c6d6ea" stroke-width="3.4" stroke-linecap="round"/>`);

// --- The Quiet Rows: fresh snow, and everybody tucked in.

const WHITE = '#dfe8f3';
const LOOK: RoadLook = { ...ROAD_PLACES.necropolis.look, pine: ['#4f7a80', '#446c74'], pineHi: '#7aa6a8', leaf: ['#7a9a98', '#6a8a8a'], leafHi: '#b4d0cc', rock: STONE, rockHi: SNOW, flowers: ['#8fb4ff', '#fff', '#c9a4ff'], snow: true };
/** Graves in rows, wherever no path or spot is. */
const PLOTS = ([[185, 330, 830, 1070], [440, 580, 830, 1070], [185, 330, 560, 680], [440, 590, 600, 680], [30, 330, 1530, 1540], [180, 320, 1262, 1330], [440, 580, 1262, 1330]] as const).flatMap(([x0, x1, y0, y1]) => {
  const at: Point[] = [];
  for (let y = y0; y <= y1; y += 76) for (let x = x0 + 12; x <= x1; x += 58) at.push({ x, y });
  return at;
}).filter((g) => pathsOf(map).every((p) => p.points.every((q) => Math.hypot(q.x - g.x, q.y - g.y + 12) > 38)) && Object.values(map.spots).every((s) => s.kind === 'turn' || Math.hypot(s.x - g.x, s.y - g.y) > 84));
const FIRE = spot('fire');

const quietRows: AreaLand = {
  look: LOOK,
  ground: WHITE,
  under: () => [
    `<rect y="${map.areas[0].top}" width="${W}" height="${map.bottom - map.areas[0].top}" fill="${WHITE}"/>`,
    ...patches('#f4f8fd', [[380, 1620, 250, 130], [250, 960, 120, 170], [520, 960, 120, 170], [380, 740, 260, 70], [340, 350, 230, 110], [640, 1400, 130, 80]]),
    ...patches('#c6d5e8', [[80, 1800, 200, 120], [700, 1560, 130, 90], [60, 1200, 110, 80], [710, 900, 80, 160], [50, 640, 90, 90], [560, 230, 190, 70]]),
  ],
  standing: () => [
    ...PLOTS.filter((g) => Math.hypot(g.x - FIRE.x + 70, g.y - FIRE.y) > 78).map((g, i) => stand(g.x, g.y, grave(g.x, g.y, 0.95, (i * 7) % 5))),
    // The lychgate every path starts under.
    stand(330, 1548, `<path d="M318 1548 V1452 M442 1548 V1452" ${K} stroke-width="15"/><path d="M318 1546 V1452 M442 1546 V1452" stroke="#8a6a7c" stroke-width="8"/><path d="M318 1490 L342 1462 M442 1490 L418 1462" ${K} stroke-width="9"/><path d="M286 1462 L320 1410 H440 L474 1462 Z" fill="${ROOF}" ${K} stroke-width="3.6"/><path d="M280 1462 L318 1402 H442 L480 1462 Q462 1452 448 1440 Q430 1448 414 1430 Q392 1444 376 1430 Q356 1446 340 1434 Q318 1448 306 1446 Q294 1460 280 1462 Z" fill="${SNOW}" ${K} stroke-width="3.2"/><path d="M380 1462 v12" ${K} stroke-width="3"/><path d="M371 1474 h18 l-3 18 h-12 Z" fill="${GLOW}" ${K} stroke-width="2.8"/><circle cx="380" cy="1483" r="19" fill="${GLOW}" opacity="0.3"/>`),
    stand(180, 1548, railing(30, 296, 1552)), stand(600, 1548, railing(466, 736, 1552)),
    stand(76, 1195, put(62, 1209, 1, `${props.shadow(0, 2, 34)}<path d="M-26 2 V-34 L4 -58 L34 -34 V2 Z" fill="#8a6a7c" ${K} stroke-width="3.2"/><path d="M-32 -32 L4 -64 L40 -32 Q26 -38 20 -44 Q8 -42 4 -52 Q-8 -42 -16 -42 Q-22 -34 -32 -32 Z" fill="${SNOW}" ${K} stroke-width="3"/><path d="M-10 2 V-20 Q4 -34 18 -20 V2 Z" fill="#3a355c" ${K} stroke-width="3"/><path d="M-6 -36 h20 m-20 -3 v6 m20 -6 v6" ${K} stroke-width="7"/><path d="M-6 -36 h20 m-20 -3 v6 m20 -6 v6" stroke="#fff6e4" stroke-width="3"/>`)),
    stand(700, 1330, put(716, 1348, 1, `${grave(0, 0, 1.25, 0)}`)), stand(604, 1336, props.flowers(690, 1420, 5, 2)), stand(620, 1420, props.flowers(622, 1424, 4, 4)),
    stand(115, 424, mausoleum(104, 424, 1.15, false)), stand(645, 480, mausoleum(676, 486, 1)),
    stand(500, 250, bareTree(500, 268, 1.2)), stand(170, 250, bareTree(160, 262, 1.2)),
    stand(712, 330, grave(722, 318, 1.1, 1)), stand(600, 300, props.flowers(712, 352, 5, 1)),
    stand(454, 1610, lampPost(456, 1622)), stand(60, 760, lampPost(66, 742)), stand(700, 760, lampPost(716, 742)),
    stand(48, 1072, pumpkin(44, 1010, 0.9)), stand(262, 520, pumpkin(250, 516, 0.9)),
  ],
  scatter: [
    { n: 15, r: 27, draw: (_, x, y, rnd) => bareTree(x, y, 0.8 + rnd() * 0.3) },
    { n: 26, r: 22, draw: (P, x, y, rnd) => P.pine(x, y, 0.8 + rnd() * 0.35, rnd() < 0.5 ? 1 : 0) },
    { n: 26, r: 21, draw: (_, x, y, rnd) => grave(x, y, 0.95, Math.floor(rnd() * 6)) },
    { n: 8, r: 18, draw: (_, x, y) => pumpkin(x, y, 0.75) },
    { n: 26, r: 20, draw: (_, x, y, rnd) => drift(x, y, 0.6 + rnd() * 0.3) },
    { n: 12, r: 14, draw: (P, x, y) => P.rock(x, y, 0.7) },
    { n: 16, r: 11, draw: (P, x, y, rnd) => P.flowers(x, y, 3, Math.floor(rnd() * 9)) },
  ],
  keepOff: [...PLOTS.map((g) => ({ x: g.x, y: g.y - 12, r: 22 })), ...[40, 90, 140, 190, 240, 290, 340, 420, 470, 520, 570, 620, 670, 720].map((x) => ({ x, y: 1536, r: 28 })), ...room([380, 1470, 100], [62, 1185, 46], [104, 380, 74], [676, 444, 66], [500, 220, 44], [160, 214, 44], [456, 1590, 24], [66, 712, 24], [716, 712, 24], [44, 1000, 24], [250, 506, 24], [722, 300, 30])],
};

// --- The Frozen Canal: a street down each bank, blue with evening.

const DUSK = '#b9c6e2';
const QUAY = '#9aa3c6';
const ICE = '#cdeafa';
const CANAL: readonly (readonly [number, number])[] = [[312, -112], [448, -112], [470, -220], [462, -310], [522, -380], [520, -480], [460, -545], [448, -640], [410, -694], [320, -694], [292, -640], [284, -540], [246, -480], [250, -380], [302, -300], [296, -210]];
const canal = (() => {
  const mid = (i: number) => [(CANAL[i % CANAL.length][0] + CANAL[(i + 1) % CANAL.length][0]) / 2, (CANAL[i % CANAL.length][1] + CANAL[(i + 1) % CANAL.length][1]) / 2];
  return `M${mid(0).join(' ')}${CANAL.map((_, i) => `Q${CANAL[(i + 1) % CANAL.length].join(' ')} ${mid(i + 1).join(' ')}`).join('')}Z`;
})();
const inCanal = (p: Point) =>
  CANAL.reduce((inside, [ax, ay], i) => {
    const [bx, by] = CANAL[(i + 1) % CANAL.length];
    return ay > p.y !== by > p.y && p.x < ((bx - ax) * (p.y - ay)) / (by - ay) + ax ? !inside : inside;
  }, false);
const skate = (x: number, y: number, s: number) => put(x, y, s, '<path d="M-26 6 Q0 -10 26 4 M-14 14 Q4 4 18 12" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>');
const crossing = (key: string): Standing => {
  const at = path(key);
  const [from, to] = [at.findIndex(inCanal), at.length - 1 - [...at].reverse().findIndex(inCanal)];
  const over = at.slice(Math.max(0, from - 3), to + 4);
  const rail = (dy: number) => {
    const d = `M${over.map((p, i) => `${p.x.toFixed(1)} ${(p.y + dy - Math.sin((i / (over.length - 1)) * Math.PI) * 9).toFixed(1)}`).join('L')}`;
    return `<path d="${d}" fill="none" ${K} stroke-width="14"/><path d="${d}" fill="none" stroke="${STONE_HI}" stroke-width="7.5" stroke-linecap="round"/>`;
  };
  return [FLAT, `<path d="M${over.map((p) => `${p.x.toFixed(1)} ${(p.y + 14).toFixed(1)}`).join('L')}" fill="none" stroke="#5e6a96" stroke-width="44" opacity="0.4"/>${rail(-24)}${slabs(over, 46, '#c4c8e0', '#d6d9ec')}${rail(24)}`];
};
const BARGE = spot('barge');
const PIER = spot('pier');
const DUSK_LOOK: RoadLook = { ...LOOK, pine: ['#456c7c', '#3b5f70'], pineHi: '#6f98a6', rock: '#8f96bc' };
const WALLS = ['#9d97c4', '#a9b3d6', '#b39cc0', '#8f9cc8'];

const frozenCanal: AreaLand = {
  look: DUSK_LOOK,
  ground: DUSK,
  under: () => [
    groundOver(map, 130, map.areas[1].top, DUSK),
    ...patches('#d2dcf0', [[210, -20, 190, 100], [150, -420, 100, 190], [640, -300, 130, 130], [390, -850, 250, 80], [330, -1210, 240, 110], [660, -1000, 120, 80]]),
    ...patches('#9fafd2', [[640, 60, 160, 90], [60, -760, 110, 60], [600, -780, 170, 90], [90, -1120, 150, 120], [650, -1260, 160, 100]]),
    `<path d="${canal}" fill="none" stroke="${INK}" stroke-width="40" stroke-linejoin="round"/><path d="${canal}" fill="none" stroke="${QUAY}" stroke-width="33" stroke-linejoin="round"/><path d="${canal}" fill="none" stroke="${STONE_HI}" stroke-width="7" stroke-dasharray="26 8" transform="translate(0 -1)" opacity="0.8"/><path d="${canal}" fill="${ICE}" ${K} stroke-width="3.4"/>`,
    skate(376, -150, 1), skate(420, -330, 0.9), skate(310, -350, 1), skate(302, -470, 0.9), skate(464, -470, 1), skate(382, -540, 1),
    '<path d="M330 -300 l16 10 -4 14 18 8 M440 -190 l-14 12 6 12 M352 -668 l14 8 16 -6" fill="none" stroke="#8fc2de" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
    // The barge, stuck fast, and what is left of the old pier.
    `<ellipse cx="${BARGE.x}" cy="${BARGE.y + 20}" rx="112" ry="32" fill="#fff" opacity="0.8"/><path d="M${BARGE.x - 98} ${BARGE.y - 16} Q${BARGE.x} ${BARGE.y - 46} ${BARGE.x + 98} ${BARGE.y - 16} L${BARGE.x + 82} ${BARGE.y + 28} Q${BARGE.x} ${BARGE.y + 44} ${BARGE.x - 82} ${BARGE.y + 28} Z" fill="#6a5a8a" ${K} stroke-width="3.6"/><path d="M${BARGE.x - 98} ${BARGE.y - 16} Q${BARGE.x} ${BARGE.y - 46} ${BARGE.x + 98} ${BARGE.y - 16} Q${BARGE.x} ${BARGE.y + 26} ${BARGE.x - 98} ${BARGE.y - 16} Z" fill="#b8a0b8" ${K} stroke-width="3.2"/><path d="M${BARGE.x - 60} ${BARGE.y - 14} H${BARGE.x + 60} M${BARGE.x - 40} ${BARGE.y - 4} H${BARGE.x + 40}" ${K} stroke-width="2" opacity="0.4"/>`,
    `<ellipse cx="${PIER.x}" cy="${PIER.y + 15}" rx="54" ry="22" fill="#fff" opacity="0.8"/><path d="M${PIER.x - 44} ${PIER.y} V${PIER.y + 15} A44 19 0 0 0 ${PIER.x + 44} ${PIER.y + 15} V${PIER.y} Z" fill="${QUAY}" ${K} stroke-width="3.2"/><ellipse cx="${PIER.x}" cy="${PIER.y}" rx="44" ry="19" fill="${STONE_HI}" ${K} stroke-width="3.2"/>`,
  ],
  standing: () => [
    crossing('westQuay>eastQuay'),
    ...([[60, -330, 1, 0, 2], [52, -470, 1.05, 1, -2], [566, -66, 0.9, 2, 0], [716, -770, 1, 3, 2], [640, -772, 0.95, 0, -2], [566, -770, 0.9, 1, 1], [44, -100, 0.95, 3, 0], [230, -1000, 0.9, 2, 0]] as const).map(([x, y, s, c, lean]) => stand(x, y, house(x, y, s, WALLS[c], lean))),
    stand(710, -626, mausoleum(704, -622, 0.85)),
    stand(80, -930, put(74, -930, 1.25, `${props.shadow(0, 2, 44)}<path d="M-44 4 Q-44 -52 0 -54 Q44 -52 44 4 Z" fill="#d8f0fc" ${K} stroke-width="3.4"/><path d="M-41 -18 H-16 M16 -18 H41 M-32 -38 H32 M-24 -18 V-38 M22 -18 V-38 M0 -38 V-54" ${K} stroke-width="2" opacity="0.4"/><path d="M-15 4 V-10 Q0 -28 15 -10 V4 Z" fill="#4a5a8a" ${K} stroke-width="3"/>`)),
    ...([[250, -262], [526, -110], [226, -560], [476, -712], [236, -40], [282, -806], [500, -846]] as const).map(([x, y]) => stand(x, y, lampPost(x, y))),
    stand(704, -20, props.crate(718, -34)), stand(622, -70, props.crate(716, -88)),
    stand(80, -1250, bareTree(170, -1290, 1.2)), stand(500, -1290, bareTree(496, -1296, 1.2)),
    stand(600, 60, props.snowman(608, 48)), stand(436, -1060, pumpkin(262, -1062, 0.8)),
  ],
  scatter: [
    { n: 7, r: 36, draw: (_, x, y, rnd) => house(x, y, 0.85 + rnd() * 0.15, WALLS[Math.floor(rnd() * 4)], rnd() * 4 - 2) },
    { n: 12, r: 27, draw: (_, x, y, rnd) => bareTree(x, y, 0.8 + rnd() * 0.3) },
    { n: 20, r: 22, draw: (P, x, y, rnd) => P.pine(x, y, 0.8 + rnd() * 0.3, rnd() < 0.5 ? 1 : 0) },
    { n: 12, r: 21, draw: (_, x, y, rnd) => grave(x, y, 0.9, Math.floor(rnd() * 6)) },
    { n: 28, r: 20, draw: (_, x, y, rnd) => drift(x, y, 0.55 + rnd() * 0.35) },
    { n: 14, r: 13, draw: (P, x, y) => P.rock(x, y, 0.7) },
    { n: 8, r: 18, draw: (_, x, y) => pumpkin(x, y, 0.7) },
  ],
  keepOff: [
    ...CANAL.map(([x, y]) => ({ x, y, r: 48 })), ...room([380, -160, 90], [385, -260, 90], [385, -400, 130], [385, -500, 120], [375, -610, 100]),
    ...room([60, -370, 50], [52, -520, 50], [566, -116, 48], [716, -820, 50], [640, -820, 50], [566, -820, 46], [44, -150, 46], [230, -1050, 44], [704, -660, 58], [74, -950, 70], [170, -1330, 44], [496, -1340, 44], [608, 34, 24], [718, -60, 44], [262, -1070, 22], [520, -1080, 74]),
    ...([[250, -262], [526, -110], [226, -560], [476, -712], [236, -40], [282, -806], [500, -846]] as const).map(([x, y]) => ({ x, y: y - 30, r: 24 })),
  ],
};

// --- The Candle Avenue: one straight street, lit to the end, and the throne at the end of it.

const VIOLET = '#a79fcc';
const PAVE = '#cfc8e6';
const FLOOR = '#6f659c';
const AVENUE_LOOK: RoadLook = { ...LOOK, pine: ['#5a6a94', '#4e5d86'], pineHi: '#8494bc', rock: '#9088b8', leaf: ['#7c82b0', '#6c72a0'], leafHi: '#a8aed4' };
const HALL = { top: map.areas[2].top - 20, foot: -2545 };
const THRONE = spot('crown3');
const AVENUE_ENDS = [-1420, HALL.foot] as const;
const sideStreets = map.paths.filter((p) => spot(p.from).area === 3 && spot(p.from).x === 380 && spot(p.to).x !== 380).flatMap((p) => path(`${p.from}>${p.to}`));
const avenueLights = Array.from({ length: 16 }, (_, i) => AVENUE_ENDS[0] - 50 - i * 72).filter((y) => y > HALL.foot + 30).flatMap((y) => [292, 468].map((x) => ({ x, y }))).filter((c) => sideStreets.every((q) => Math.hypot(q.x - c.x, q.y - c.y + 8) > 36) && Math.hypot(spot('camp3').x - 70 - c.x, spot('camp3').y - c.y) > 60 && Math.hypot(spot('fire3').x - 70 - c.x, spot('fire3').y - c.y) > 44);
const pillar = (x: number, y: number) => put(x, y, 1, `${props.shadow(0, 3, 26)}<rect x="-16" y="-104" width="32" height="100" fill="${STONE}" ${K} stroke-width="3.4"/><path d="M-6 -96 V-14 M6 -96 V-14" ${K} stroke-width="2.2" opacity="0.35"/><path d="M-11 -94 V-20" stroke="${STONE_HI}" stroke-width="4" stroke-linecap="round"/><rect x="-23" y="-10" width="46" height="13" rx="3" fill="${STONE_HI}" ${K} stroke-width="3.2"/><rect x="-23" y="-116" width="46" height="13" rx="3" fill="${STONE_HI}" ${K} stroke-width="3.2"/><path d="M-13 -98 H13 V-54 L0 -44 L-13 -54 Z" fill="#c2455a" ${K} stroke-width="3"/><circle cx="0" cy="-74" r="7" fill="#fff6e4" ${K} stroke-width="2.2"/><circle cx="-2.6" cy="-75" r="1.6" fill="${INK}"/><circle cx="2.6" cy="-75" r="1.6" fill="${INK}"/>`);
const throne = put(THRONE.x, THRONE.y - 74, 1, `<path d="M-72 40 V-86 L-58 -128 L-40 -96 L-20 -146 L0 -108 L20 -146 L40 -96 L58 -128 L72 -86 V40 Z" fill="#8a7fc0" ${K} stroke-width="4"/><path d="M-50 40 V-72 Q0 -104 50 -72 V40 Z" fill="#c2455a" ${K} stroke-width="3.4"/>${[[-58, -130], [-20, -148], [20, -148], [58, -130]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="${GLOW}" ${K} stroke-width="3"/>`).join('')}`);

const candleAvenue: AreaLand = {
  look: AVENUE_LOOK,
  ground: VIOLET,
  under: () => [
    groundOver(map, map.areas[1].top + 12, map.areas[2].top, VIOLET),
    ...patches('#beb7de', [[120, -1800, 130, 150], [650, -1860, 130, 190], [120, -2300, 120, 190], [650, -2330, 130, 180], [580, -1470, 170, 70]]),
    ...patches('#8f87b8', [[90, -1500, 130, 80], [60, -2030, 90, 70], [700, -2100, 90, 60]]),
    `<path d="M284 ${AVENUE_ENDS[0]} V${AVENUE_ENDS[1]} H476 V${AVENUE_ENDS[0]} Q380 ${AVENUE_ENDS[0] + 34} 284 ${AVENUE_ENDS[0]} Z" fill="${PAVE}" ${K} stroke-width="3.4"/><path d="${Array.from({ length: 19 }, (_, i) => `M286 ${-1470 - i * 58} H474 M${i % 2 ? 330 : 350} ${-1470 - i * 58} v-58 M${i % 2 ? 430 : 410} ${-1470 - i * 58} v-58`).join('')}" stroke="${INK}" stroke-width="2.2" opacity="0.16" fill="none"/>`,
    `<path d="M36 ${HALL.top} V${HALL.foot} H${W - 36} V${HALL.top} Z" fill="${FLOOR}" ${K} stroke-width="4"/><clipPath id="necroHall"><path d="M38 ${HALL.top} V${HALL.foot - 2} H${W - 38} V${HALL.top} Z"/></clipPath><g clip-path="url(#necroHall)" fill="#7d73ac">${Array.from({ length: 60 }, (_, i) => `<path d="M${38 + (i % 6) * 128 + (Math.floor(i / 6) % 2) * 64} ${HALL.foot - 23 - Math.floor(i / 6) * 46} l64 -23 64 23 -64 23 Z" transform="translate(-64 0)"/>`).join('')}</g><path d="M36 ${HALL.foot} H${W - 36} V${HALL.foot + 18} H36 Z" fill="${STONE_HI}" ${K} stroke-width="3.6"/>`,
    `<path d="M${THRONE.x - 168} ${THRONE.y} V${THRONE.y + 16} A168 62 0 0 0 ${THRONE.x + 168} ${THRONE.y + 16} V${THRONE.y} Z" fill="#8a7fc0" ${K} stroke-width="3.6"/><ellipse cx="${THRONE.x}" cy="${THRONE.y}" rx="168" ry="62" fill="${PAVE}" ${K} stroke-width="3.6"/>`,
  ],
  standing: () => [
    [FLAT, (() => {
      const [a, b] = [spot('honourGuard').y - 16, THRONE.y + 8];
      return `<rect x="352" y="${b}" width="56" height="${a - b}" fill="#c2455a" ${K} stroke-width="3.4"/><path d="M361 ${a - 4} V${b + 4} M399 ${a - 4} V${b + 4}" stroke="${GLOW}" stroke-width="4"/>`;
    })()],
    stand(THRONE.x, THRONE.y - 60, throne),
    ...[[96, -2590], [664, -2590], [96, -2740], [664, -2740], [96, -2890], [664, -2890]].map(([x, y]) => stand(x, y, pillar(x, y))),
    ...[[196, -2610], [564, -2610], [206, -2800], [554, -2800]].map(([x, y]) => stand(x, y, candles(x, y, 1.25))),
    ...avenueLights.map((c) => stand(c.x, c.y, candles(c.x, c.y, 0.8))),
    ...([[56, -1640, 1, 0, 2], [180, -1640, 0.95, 1, -2], [706, -1560, 1, 3, -1], [44, -2010, 0.95, 2, 1], [722, -1832, 0.9, 1, 2], [562, -1818, 0.95, 0, -2], [214, -2310, 0.95, 0, 1], [722, -2080, 0.95, 0, -1], [556, -2308, 0.95, 3, 2]] as const).map(([x, y, s, c, lean]) => stand(x, y, house(x, y, s, WALLS[c], lean))),
    stand(60, -2130, candles(58, -2160, 1.2)), stand(150, -2120, candles(146, -2164, 0.9)), stand(140, -2090, candles(150, -2100, 0.7)),
    stand(700, -2250, put(690, -2262, 1, `${props.shadow(0, 2, 44)}<path d="M-44 2 V-34 H44 V2 H36 V-8 H-36 V2 Z" fill="#8a6a7c" ${K} stroke-width="3.2"/><path d="M-44 -14 H44" ${K} stroke-width="8"/><path d="M-44 -14 H44" stroke="#b08ea0" stroke-width="3.6"/>`)),
    stand(80, -2490, mausoleum(84, -2492, 0.72, false)),
    ...[[606, -2496], [716, -2500], [700, -2424]].map(([x, y]) => stand(x, y, lampPost(x, y))),
    stand(500, -1530, lampPost(500, -1400)),
  ],
  scatter: [
    { n: 8, r: 27, draw: (_, x, y, rnd) => bareTree(x, y, 0.75 + rnd() * 0.25) },
    { n: 16, r: 21, draw: (_, x, y, rnd) => grave(x, y, 0.9, Math.floor(rnd() * 6)) },
    { n: 12, r: 20, draw: (P, x, y, rnd) => P.pine(x, y, 0.7 + rnd() * 0.25, rnd() < 0.5 ? 1 : 0) },
    { n: 14, r: 17, draw: (_, x, y) => pumpkin(x, y, 0.7) },
    { n: 26, r: 18, draw: (_, x, y, rnd) => drift(x, y, 0.5 + rnd() * 0.3) },
    { n: 14, r: 12, draw: (_, x, y) => candles(x, y, 0.55) },
  ],
  keepOff: [
    ...Array.from({ length: 24 }, (_, i) => ({ x: 380, y: -1430 - i * 48, r: 112 })), ...Array.from({ length: 11 }, (_, i) => i * 76).flatMap((x) => [0, 1, 2, 3, 4, 5].map((k) => ({ x, y: HALL.foot + 10 - k * 82, r: 60 }))),
    ...([[56, -1640], [180, -1640], [706, -1560], [44, -2010], [722, -1832], [562, -1818], [214, -2310], [722, -2080], [556, -2308]] as const).flatMap(([x, y]) => [{ x, y: y - 20, r: 40 }, { x, y: y - 84, r: 40 }]),
    ...room([90, -2150, 60], [690, -2270, 50], [84, -2520, 50], [716, -2520, 40], [500, -1430, 26]),
  ],
};

// --- What bars the way, each from a foot at (60, 90).

const skull = (x: number, y: number, s: number) => put(x, y, s, `<path d="M-14 -4 Q-16 -24 0 -24 Q16 -24 14 -4 L8 0 V7 H-8 V0 Z" fill="#fff6e4" ${K} stroke-width="3"/><circle cx="-5.6" cy="-9" r="4" fill="${INK}"/><circle cx="5.6" cy="-9" r="4" fill="${INK}"/><path d="M-3 7 V2 M3 7 V2" ${K} stroke-width="2"/>`);
const skullGate = (open: boolean) => {
  const post = (x: number) => `<path d="M${x - 16} 96 V22 H${x + 16} V96 Z" fill="${STONE}" ${K} stroke-width="4"/><path d="M${x - 16} 48 H${x + 16} M${x - 16} 72 H${x + 16}" ${K} stroke-width="2.2" opacity="0.4"/><path d="M${x - 21} 22 Q${x} 8 ${x + 21} 22 Z" fill="${SNOW}" ${K} stroke-width="3.4"/>${skull(x, 6, 1)}`;
  const xs = [20, 36, 52, 68, 84, 100];
  const bars = open ? '' : `<path d="${xs.map((x) => `M${x} 96 V${26 - Math.sin(((x - 10) / 100) * Math.PI) * 16}`).join('')} M10 52 H110 M10 82 H110"`;
  return `${open ? '' : `${bars} fill="none" ${K} stroke-width="9"/>${bars} fill="none" stroke="#8d88b6" stroke-width="4" stroke-linecap="round"/><rect x="47" y="54" width="26" height="22" rx="4" fill="#ffc93f" ${K} stroke-width="3.4"/><circle cx="60" cy="65" r="3.4" fill="${INK}"/>`}${post(-6)}${post(126)}`;
};
const BONE = '#fff6e4';
const boneDog = `${props.shadow(60, 94, 40)}<path d="M92 76 Q112 70 108 48" fill="none" ${K} stroke-width="10"/><path d="M92 76 Q112 70 108 48" fill="none" stroke="${BONE}" stroke-width="5" stroke-linecap="round" stroke-dasharray="6 5"/><path d="M42 60 Q74 46 92 72 L94 92 H80 L76 80 M44 62 L40 92 H54 L58 74" fill="none" ${K} stroke-width="13"/><path d="M42 60 Q74 46 92 72 L94 91 H82 L76 78 M44 62 L41 91 H52 L58 72" fill="none" stroke="${BONE}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M58 60 q-2 14 4 18 M68 58 q-1 14 5 19 M78 62 q0 10 5 14" fill="none" ${K} stroke-width="7"/><path d="M58 60 q-2 14 4 18 M68 58 q-1 14 5 19 M78 62 q0 10 5 14" fill="none" stroke="${BONE}" stroke-width="3" stroke-linecap="round"/><path d="M20 28 L16 6 L32 18 Q42 14 52 18 L66 8 L62 32 Q66 46 52 52 L34 62 Q14 62 10 50 Q8 38 20 28 Z" fill="${BONE}" ${K} stroke-width="3.4"/><circle cx="30" cy="34" r="5.4" fill="${INK}"/><circle cx="50" cy="32" r="5.4" fill="${INK}"/><circle cx="31" cy="33" r="1.8" fill="#9dffe0"/><circle cx="51" cy="31" r="1.8" fill="#9dffe0"/><ellipse cx="18" cy="46" rx="4.4" ry="3.4" fill="${INK}"/><path d="M20 55 Q30 58 38 52" fill="none" ${K} stroke-width="2.6"/>`;
const toy = (x: number, y: number) => `<path d="M${x - 14} ${y + 5} L${x + 14} ${y - 5} m-26 5 v0 m2 9 v0 m22 -19 v0 m5 8 v0" ${K} stroke-width="13"/><path d="M${x - 14} ${y + 5} L${x + 14} ${y - 5} m-26 5 v0 m2 9 v0 m22 -19 v0 m5 8 v0" stroke="${BONE}" stroke-width="7.4" stroke-linecap="round"/>`;
const IVY = 'M10 94 C22 70 6 52 26 34 S64 22 58 6 M112 94 C96 74 116 54 94 38 S56 34 66 14 M30 92 C50 70 34 54 60 48 S90 66 92 90';
const ivyGate = (alive: boolean) => {
  const [stem, leaf] = alive ? ['#4f9a4a', '#7fd06a'] : ['#8a7a80', '#b8a48c'];
  const at = alive ? [[8, 78], [4, 52], [18, 26], [40, 10], [80, 10], [102, 26], [116, 50], [112, 78]] : [[14, 72], [16, 46], [36, 28], [58, 18], [50, 52], [76, 56], [98, 48], [108, 70], [84, 30], [90, 80], [38, 74]];
  const bars = alive ? '' : `<path d="M24 92 V30 M42 92 V22 M60 92 V18 M78 92 V22 M96 92 V30 M14 60 H106" fill="none" ${K} stroke-width="8.6"/><path d="M24 92 V30 M42 92 V22 M60 92 V18 M78 92 V22 M96 92 V30 M14 60 H106" fill="none" stroke="#8d88b6" stroke-width="3.8" stroke-linecap="round"/>`;
  const vine = alive ? 'M6 94 C-4 60 0 20 40 8 Q60 2 80 8 C120 20 124 60 114 94' : IVY;
  return `<path d="M6 94 V40 Q60 -14 114 40 V94" fill="none" ${K} stroke-width="16"/><path d="M6 94 V40 Q60 -14 114 40 V94" fill="none" stroke="${STONE}" stroke-width="9" stroke-linecap="round"/>${bars}<path d="${vine}" fill="none" ${K} stroke-width="8.6"/><path d="${vine}" fill="none" stroke="${stem}" stroke-width="4.4" stroke-linecap="round"/>${at.map(([x, y]) => `<path d="M${x} ${y + 8} q-12 -4 -8 -15 l8 4 8 -4 q4 11 -8 15 Z" fill="${leaf}" ${K} stroke-width="2.2"/>`).join('')}`;
};
const puddle = (x: number, y: number, rx: number) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${rx * 0.42}" fill="#9fd4f0" ${K} stroke-width="2.6"/>`;
const HAT = 'M60 132 Q18 118 26 88 Q30 70 42 62 L40 44 Q40 30 52 28 L50 6 L22 2 L24 -8 L46 -6 L46 -38 L78 -36 L76 -4 L98 -2 L98 8 L72 7 L70 28 Q82 32 80 46 L78 62 Q92 72 94 90 Q100 120 60 132 Z';
const statue = (happy: boolean) =>
  `<g transform="translate(108 74)">${props.shadow(0, 4, 32)}<rect x="-27" y="-20" width="54" height="24" rx="3" fill="${STONE_HI}" ${K} stroke-width="3.4"/><path d="M-12 -84 Q-46 -108 -40 -62 Q-34 -44 -14 -52 Z M12 -84 Q46 -108 40 -62 Q34 -44 14 -52 Z" fill="${STONE_HI}" ${K} stroke-width="3.2"/><path d="M-20 -20 Q-18 -70 0 -76 Q18 -70 20 -20 Z" fill="${STONE}" ${K} stroke-width="3.4"/><path d="M-6 -26 Q-8 -46 -4 -56 M8 -26 Q8 -42 5 -52" fill="none" ${K} stroke-width="2.2" opacity="0.4"/><circle cx="0" cy="-90" r="17" fill="${STONE}" ${K} stroke-width="3.4"/><path d="M-18 -90 Q-18 -112 0 -112 Q18 -112 18 -90 Q10 -102 0 -101 Q-10 -102 -18 -90 Z" fill="${SNOW}" ${K} stroke-width="2.8"/>${happy ? `<path d="M-9 -90 q3.4 -4 7 0 M3 -90 q3.4 -4 7 0 M-5 -82 q5 5 10 0" fill="none" ${K} stroke-width="2.6"/>` : `<path d="M-9 -91 q3.4 4 7 0 M3 -91 q3.4 4 7 0 M-4 -80 q4 -4 8 0" fill="none" ${K} stroke-width="2.6"/><path d="M-6 -87 V-22 M7 -87 V-22" ${K} stroke-width="8"/><path d="M-6 -87 V-22 M7 -87 V-22" stroke="#9fe0ff" stroke-width="4.4" stroke-linecap="round"/>`}</g>`;
const clockTower = (open: boolean) =>
  `<g transform="translate(60 110)">${props.shadow(0, 4, 62)}<path d="M-46 4 V-150 H46 V4 Z" fill="#9d97c4" ${K} stroke-width="4"/><path d="M-46 -66 H46 M-46 -140 H46" ${K} stroke-width="3"/><path d="M-27 4 V-32 Q0 -62 27 -32 V4 Z" fill="${open ? '#ffe3a0' : '#3a355c'}" ${K} stroke-width="3.6"/>${open ? '<path d="M-21 -36 v10 M-7 -46 v14 M7 -46 v14 M21 -36 v10"' : '<path d="M-14 4 V-40 M0 4 V-47 M14 4 V-40 M-26 -12 H26 M-26 -28 H26"'} fill="none" ${K} stroke-width="8"/>${open ? '' : '<path d="M-14 3 V-40 M0 3 V-47 M14 3 V-40 M-26 -12 H26 M-26 -28 H26" stroke="#8d88b6" stroke-width="3.6"/>'}<circle cx="0" cy="-103" r="29" fill="${open ? '#ffe9a0' : '#fff6e4'}" ${K} stroke-width="4"/><path d="M0 -127 v5 M0 -84 v5 M-24 -103 h5 M19 -103 h5" ${K} stroke-width="3"/><path d="${open ? 'M0 -103 V-121 M0 -103 V-117' : 'M0 -103 L-10 -120 M0 -103 L-2 -116'}" ${K} stroke-width="4"/><circle cx="0" cy="-103" r="3.4" fill="${INK}"/><path d="M-56 -148 L0 -206 L56 -148 Z" fill="${ROOF}" ${K} stroke-width="4"/><path d="M-62 -146 L0 -212 L62 -146 Q44 -152 38 -164 Q22 -160 14 -178 Q0 -172 -8 -184 Q-18 -166 -30 -168 Q-40 -150 -62 -146 Z" fill="${SNOW}" ${K} stroke-width="3.4"/></g>`;
const MOON = path('longQuay>pier').filter((p) => p.x > 262 && p.x < PIER.x - 34);
const COLD = path('firstLights>snuffed').filter((p) => p.x > 478 && p.x < 582);
const coldRow = (lit: boolean) => COLD.filter((_, i) => i % 5 === 0).map((p, i) => candles(p.x + (i % 2 ? 6 : 0), p.y + 32, 0.62, lit) + candles(p.x, p.y - 22, 0.62, lit)).join('');
const knight = (awake: boolean) =>
  `<g transform="translate(${awake ? '4 60' : '60 98'})">${props.shadow(0, 3, 32)}<path d="M-17 2 V-34 H-2 V2 Z M2 2 V-34 H17 V2 Z" fill="#8f96b4" ${K} stroke-width="3.2"/><path d="M-24 -32 Q-28 -72 0 -76 Q28 -72 24 -32 Q0 -24 -24 -32 Z" fill="#a9b0cc" ${K} stroke-width="3.6"/><path d="M-10 -66 V-36 M-16 -50 H-4" stroke="${awake ? '#fff' : '#c4744a'}" stroke-width="4" stroke-linecap="round"/><path d="M-18 -74 V-100 Q0 -120 18 -100 V-74 Q0 -66 -18 -74 Z" fill="#a9b0cc" ${K} stroke-width="3.6"/><path d="M-12 -92 H12" ${K} stroke-width="8"/><circle cx="-5" cy="-92" r="2.4" fill="${awake ? '#9dffe0' : '#5e6a96'}"/><circle cx="6" cy="-92" r="2.4" fill="${awake ? '#9dffe0' : '#5e6a96'}"/><path d="M0 -112 Q8 -136 26 -126 Q18 -118 6 -110 Z" fill="#c2455a" ${K} stroke-width="3"/>${awake ? '' : '<path d="M14 -60 l8 9 M10 -22 l6 10 M-14 -84 l7 5" stroke="#c4744a" stroke-width="5" stroke-linecap="round"/>'}${awake ? `<path d="M30 6 V-116" ${K} stroke-width="9"/><path d="M30 5 V-100" stroke="#b08a6a" stroke-width="4"/><path d="M30 -134 L40 -106 L30 -98 L20 -106 Z" fill="${STONE_HI}" ${K} stroke-width="3"/>` : `<path d="M-66 -28 L60 -54" ${K} stroke-width="10"/><path d="M-66 -28 L48 -51.5" stroke="#b08a6a" stroke-width="5"/><path d="M78 -58 L52 -66 L46 -51 L58 -42 Z" fill="${STONE_HI}" ${K} stroke-width="3"/>`}<circle cx="24" cy="-48" r="9" fill="#a9b0cc" ${K} stroke-width="3"/></g>`;
const lampGhost = (going: boolean) =>
  `<g transform="translate(${going ? '18 34' : '60 100'}) scale(${going ? 0.9 : 1.1})"><ellipse cx="0" cy="2" rx="30" ry="8" fill="${INK}" opacity="0.15"/><path d="M-24 0 Q-30 -60 0 -70 Q30 -60 24 0 Q16 -10 8 0 Q0 -10 -8 0 Q-16 -10 -24 0 Z" fill="#d6fff2" ${K} stroke-width="3.6"/><path d="M-22 -58 H22 L14 -64 V-84 H-14 V-64 Z" fill="#4a4272" ${K} stroke-width="3.4"/><path d="M-14 -69 H14" stroke="#c2455a" stroke-width="5"/>${going ? `<path d="M-10 -44 q4 -5 8 0 M5 -44 q4 -5 8 0" fill="none" ${K} stroke-width="3"/>` : `<circle cx="-5" cy="-44" r="3.4" fill="${INK}"/><circle cx="9" cy="-44" r="3.4" fill="${INK}"/>`}<path d="M-4 -34 q6 5 12 0" fill="none" ${K} stroke-width="2.6"/><path d="M34 0 L40 -98 Q42 -110 54 -104" fill="none" ${K} stroke-width="8"/><path d="M34 0 L40 -98 Q42 -110 54 -104" fill="none" stroke="#b08a6a" stroke-width="3.6" stroke-linecap="round"/><circle cx="55" cy="-86" r="${going ? 26 : 18}" fill="${GLOW}" opacity="0.4"/><path d="M46 -96 h18 l3 20 h-24 Z" fill="${GLOW}" ${K} stroke-width="3"/><path d="M22 -30 Q34 -32 36 -40" fill="none" ${K} stroke-width="11"/><path d="M22 -30 Q34 -32 36 -40" fill="none" stroke="#d6fff2" stroke-width="5" stroke-linecap="round"/></g>`;
const door = (open: boolean) =>
  `<path d="M6 112 V22 Q60 -26 114 22 V112 Z" fill="${STONE}" ${K} stroke-width="4"/>${open ? `<path d="M22 112 V32 Q60 0 98 32 V112 Z" fill="#3a355c" ${K} stroke-width="3.6"/><path d="M34 126 L40 92 H80 L86 126 Z" fill="#f6e6bd" ${K} stroke-width="3"/><path d="M98 112 V32 L122 44 V122 Z" fill="#7c5a7c" ${K} stroke-width="3.6"/>` : `<path d="M22 112 V32 Q60 0 98 32 V112 Z" fill="#8a6488" ${K} stroke-width="3.6"/><path d="M42 20 V112 M60 12 V112 M79 20 V112" ${K} stroke-width="2.4" opacity="0.5"/><path d="M22 48 H98 M22 92 H98" ${K} stroke-width="8"/><path d="M22 48 H98 M22 92 H98" stroke="#8d88b6" stroke-width="3.6"/><g opacity="0.75"><circle cx="84" cy="70" r="9" fill="none" stroke="${INK}" stroke-width="6"/><circle cx="84" cy="60" r="4" fill="${INK}"/></g>`}<path d="M2 26 Q60 -36 118 26 Q100 14 88 12 Q74 2 60 2 Q44 0 34 10 Q18 14 2 26 Z" fill="${SNOW}" ${K} stroke-width="3.4"/>`;
const iceTile = (x: number, y: number) => `<path d="M${x - 24} ${y} l10 -11 h28 l10 11 -10 11 h-28 Z" fill="#fff" ${K} stroke-width="3"/><path d="M${x - 10} ${y - 3} h14" stroke="#9fd4f0" stroke-width="3.4" stroke-linecap="round"/>`;

const gates: Record<string, GateArt> = {
  boneDog: { shut: boneDog, open: `<g transform="translate(26 84) scale(0.8)">${boneDog}</g>${toy(14, 148)}`, badge: 104 },
  ivy: { shut: ivyGate(false), open: ivyGate(true), badge: 104 },
  snowdrift: {
    shut: `<path d="M-30 104 Q-26 60 6 62 Q14 24 52 34 Q78 14 98 50 Q140 46 148 104 Q60 124 -30 104 Z" fill="${SNOW}" ${K} stroke-width="3.8"/><path d="M4 78 Q18 66 34 72 M62 50 Q78 42 90 58 M96 82 Q114 74 126 86" fill="none" stroke="#c0d3ea" stroke-width="6" stroke-linecap="round"/><circle cx="58" cy="78" r="26" fill="${GLOW}" opacity="0.35"/><circle cx="58" cy="78" r="12" fill="${GLOW}" opacity="0.6"/>`,
    open: `<path d="M-36 104 Q-32 66 -8 66 Q12 74 16 104 Z M104 104 Q108 70 130 68 Q152 78 154 104 Z" fill="${SNOW}" ${K} stroke-width="3.4"/>${puddle(24, 110, 17)}${puddle(98, 78, 14)}`,
    badge: 84,
  },
  longShadow: { shut: `<path d="${HAT}" fill="#3a2f62" opacity="0.86"/><g class="xp-eyes"><circle cx="54" cy="42" r="3.6" fill="#ffe9a0"/><circle cx="68" cy="42" r="3.6" fill="#ffe9a0"/></g>`, open: '', badge: 16 },
  frozenCanal: { shut: skullGate(false), open: skullGate(true), badge: 84 },
  thinIce: {
    shut: `<path d="M73 98 L60 90 L22 62 M60 90 L44 116 L18 118 M60 90 L70 62 M22 62 L4 74" fill="none" stroke="#3f74a0" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/>${puddle(32, 114, 16)}${puddle(18, 92, 17)}`,
    open: [[60, 90], [27, 62]].map(([x, y]) => iceTile(x, y)).join(''),
    badge: 58,
  },
  cryingStatue: {
    shut: `<path d="M8 128 Q-8 96 16 74 Q24 44 66 48 Q112 44 128 74 Q136 108 104 126 Q60 140 8 128 Z" fill="#bfe8fb" ${K} stroke-width="3.6"/><path d="M26 86 Q44 70 62 76 M42 112 Q66 100 88 108" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>${statue(false)}`,
    open: statue(true),
    badge: 60,
  },
  moonBridge: {
    shut: on('moonBridge', MOON.filter((_, i) => i % 3 === 0).map((p) => `<rect x="${p.x - 7}" y="${p.y - 20}" width="14" height="40" rx="3" fill="none" stroke="#3f74a0" stroke-width="3.2" stroke-dasharray="5 5"/>`).join('')),
    open: on('moonBridge', `<path d="M${MOON[0].x - 8} ${MOON[0].y} L${MOON[MOON.length - 1].x + 8} ${MOON[MOON.length - 1].y}" stroke="#fff6c0" stroke-width="66" opacity="0.45" stroke-linecap="round"/>${slabs(MOON, 42, '#fff3b0', '#ffe48a')}`),
    badge: 58,
  },
  stoppedClock: { shut: clockTower(false), open: clockTower(true), badge: 40 },
  candleAvenue: { shut: skullGate(false), open: skullGate(true), badge: 84 },
  coldCandles: { shut: on('coldCandles', coldRow(false)), open: on('coldCandles', `<path d="M${COLD[0].x} ${COLD[0].y} L${COLD[COLD.length - 1].x} ${COLD[COLD.length - 1].y}" stroke="#f6e6bd" stroke-width="25"/>${coldRow(true)}`), badge: 84 },
  shadowDoor: { shut: door(false), open: door(true), badge: 106 },
  rustedGuard: { shut: knight(false), open: knight(true), badge: 136 },
  lamplighter: { shut: lampGhost(false), open: lampGhost(true), badge: 134 },
};

export const necropolisLand: Land = {
  areas: [quietRows, frozenCanal, candleAvenue],
  gates,
  bare: ['barge', 'pier', 'crown3'],
  endsAt: { thinIce: 0.5, moonBridge: 0.56, coldCandles: 0.31 },
};
