import { emberSavannaMap as map } from '../../../../data/maps/emberSavanna';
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
/** A gate's drawing given in the land's own coordinates. */
const on = (id: string, svg: string) => {
  const { x, y } = pathsOf(map).find((p) => p.gate?.id === id)!.barAt!;
  return `<g transform="translate(${60 - x} ${90 - y})">${svg}</g>`;
};
/** Drawn about its own foot, and set down at one. */
const put = (x: number, y: number, s: number, svg: string) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(2)})">${svg}</g>`;

// --- What stands about a savanna.

const acacia = (x: number, y: number, s: number, leaf = '#8fae4a', hi = '#bdd070') =>
  put(x, y, s, `${props.shadow(0, 2, 34)}<path d="M-6 2 Q-3 -22 -14 -44 L-30 -60 L-24 -64 L-8 -50 L-3 -36 L4 -54 L-2 -70 L6 -72 L12 -56 L30 -68 L34 -63 L14 -44 Q5 -22 7 2 Z" fill="#7a4f38" ${K} stroke-width="3"/><path d="M-60 -60 Q-62 -72 -44 -74 Q-36 -88 -14 -84 Q2 -96 24 -86 Q46 -88 50 -74 Q66 -70 60 -58 Q30 -66 0 -62 Q-34 -66 -60 -60 Z" fill="${leaf}" ${K} stroke-width="3.2"/><path d="M-40 -74 Q-28 -82 -12 -78 M4 -84 Q18 -88 30 -80" fill="none" stroke="${hi}" stroke-width="5" stroke-linecap="round"/>`);
const BLADES = 'M-19 2 Q-22 -14 -27 -22 Q-16 -14 -13 -4 Q-14 -24 -19 -35 Q-6 -22 -4 -5 Q-2 -28 3 -41 Q8 -24 5 -5 Q9 -22 19 -33 Q15 -18 13 -4 Q17 -14 27 -20 Q21 -8 19 2 Q0 8 -19 2 Z';
const grass = (x: number, y: number, s: number, c = '#f2cf62', hi = '#fff0a8') =>
  put(x, y, s, `<path d="${BLADES}" fill="${c}" ${K} stroke-width="2.8"/><path d="M-13 -8 L-16 -22 M1 -8 L2 -26 M12 -8 L15 -20" stroke="${hi}" stroke-width="3" stroke-linecap="round"/>`);
const baobab = (x: number, y: number, s: number) =>
  put(x, y, s, `${props.shadow(0, 2, 44)}<path d="M-34 4 Q-24 -30 -28 -78 L-54 -104 L-48 -110 L-24 -94 L-22 -116 L-14 -117 L-10 -94 L4 -122 L12 -118 L6 -92 L30 -112 L36 -106 L20 -78 Q18 -30 32 4 Q0 12 -34 4 Z" fill="#a57a62" ${K} stroke-width="3.6"/><path d="M-16 -4 Q-10 -36 -14 -72 M6 -2 Q4 -30 8 -66" fill="none" ${K} stroke-width="2.4" opacity="0.35"/><path d="M-22 -28 Q-18 -50 -20 -72" fill="none" stroke="#d3a98c" stroke-width="5" stroke-linecap="round"/>${[[-58, -110, 20], [-20, -126, 22], [12, -130, 20], [40, -114, 21]].map(([cx, cy, r]) => `<ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="${r * 0.62}" fill="#8fae4a" ${K} stroke-width="3"/><path d="M${cx - r * 0.5} ${cy - 3} q${r * 0.4} -6 ${r * 0.8} -2" fill="none" stroke="#bdd070" stroke-width="4" stroke-linecap="round"/>`).join('')}`);
const termites = (x: number, y: number, s: number, c = '#b9683f', hi = '#e09a68') =>
  put(x, y, s, `${props.shadow(0, 2, 28)}<path d="M-28 3 Q-26 -14 -20 -20 Q-22 -38 -12 -40 Q-10 -66 0 -72 Q9 -64 9 -44 Q20 -44 18 -24 Q28 -16 28 3 Q0 10 -28 3 Z" fill="${c}" ${K} stroke-width="3.2"/><path d="M-13 -16 Q-13 -30 -7 -36 M-3 -44 Q-3 -56 0 -62" fill="none" stroke="${hi}" stroke-width="5" stroke-linecap="round"/><ellipse cx="6" cy="-26" rx="4" ry="5" fill="${INK}"/><ellipse cx="-6" cy="-6" rx="4.6" ry="5" fill="${INK}"/><ellipse cx="14" cy="-7" rx="3.4" ry="4" fill="${INK}"/>`);
const boulders = (x: number, y: number, s: number, c: string, hi: string) =>
  put(x, y, s, `${props.shadow(0, 2, 40)}<path d="M-42 2 Q-48 -22 -26 -28 Q-6 -28 -2 -6 V2 Z" fill="${c}" ${K} stroke-width="3.2"/><path d="M-6 2 Q-12 -30 14 -34 Q42 -32 40 2 Z" fill="${c}" ${K} stroke-width="3.2"/><path d="M-22 -26 Q-24 -50 0 -54 Q24 -52 22 -32 Q8 -34 -2 -20 Q-10 -28 -22 -26 Z" fill="${c}" ${K} stroke-width="3.2"/><path d="M-32 -18 q4 -6 10 -6 M4 -20 q4 -8 12 -8 M-10 -42 q4 -6 12 -6" fill="none" stroke="${hi}" stroke-width="5" stroke-linecap="round"/>`);
const reed = (x: number, y: number) => put(x, y, 1, `<path d="M-7 0 Q-8 -20 -11 -30 M0 0 V-38 M6 0 Q8 -16 13 -26" fill="none" ${K} stroke-width="5.6"/><path d="M-7 0 Q-8 -20 -11 -30 M0 0 V-38 M6 0 Q8 -16 13 -26" fill="none" stroke="#7fa24a" stroke-width="2.6"/><rect x="-3.4" y="-46" width="7" height="15" rx="3.4" fill="#8a4f34" ${K} stroke-width="2"/><rect x="-14.6" y="-38" width="7" height="13" rx="3.4" fill="#8a4f34" ${K} stroke-width="2"/>`);
const flamingo = (x: number, y: number, s: number) =>
  put(x, y, Math.abs(s), `<g transform="scale(${Math.sign(s)} 1)"><path d="M-9 0 q9 -5 18 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M0 0 V-22" ${K} stroke-width="3"/><path d="M12 -30 Q24 -34 18 -46 Q12 -56 20 -62" fill="none" ${K} stroke-width="8.4"/><path d="M12 -30 Q24 -34 18 -46 Q12 -56 20 -62" fill="none" stroke="#ff9ab0" stroke-width="4.4" stroke-linecap="round"/><path d="M-20 -30 Q-8 -46 12 -36 Q18 -26 6 -21 Q-8 -18 -20 -30 Z" fill="#ff9ab0" ${K} stroke-width="2.8"/><path d="M-12 -30 q8 -6 16 -2" fill="none" stroke="#ffd0da" stroke-width="3.6" stroke-linecap="round"/><path d="M20 -66 q8 0 8 7 l-2 5 -5 -5 Z" fill="#ff9ab0" ${K} stroke-width="2.2"/><circle cx="22" cy="-62" r="1.4" fill="${INK}"/></g>`);
const sprout = (x: number, y: number) => `<path d="M${x} ${y} V${y - 9}" ${K} stroke-width="4.4"/><path d="M${x} ${y - 7} q-11 -1 -11 -10 q10 0 11 10 q1 -11 12 -12 q0 11 -12 12 Z" fill="#7cc94e" ${K} stroke-width="2"/>`;
const stubble = (x: number, y: number) => `<path d="M${x - 7} ${y} l-3 -8 M${x - 1} ${y} l1 -11 M${x + 5} ${y} l4 -7" fill="none" ${K} stroke-width="3"/>`;
const crack = (x: number, y: number, s: number) => put(x, y, s, `<path d="M-26 4 L-10 -4 L0 4 L12 -5 L27 1 M0 4 L4 14" fill="none" stroke="#4a3a40" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="M-22 3 L-10 -4 L0 4 L12 -5 L22 0" fill="none" stroke="#ff9a3a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`);
const drum = (x: number, y: number, s: number) => put(x, y, s, `${props.shadow(0, 2, 18)}<path d="M-20 -38 Q-18 -18 -8 -12 L-12 0 Q0 5 12 0 L8 -12 Q18 -18 20 -38 Z" fill="#b5543a" ${K} stroke-width="3"/><path d="M-19 -32 L-8 -14 L0 -30 L8 -14 L19 -32" fill="none" stroke="#ffd166" stroke-width="3" stroke-linejoin="round"/><ellipse cx="0" cy="-38" rx="20" ry="8" fill="#fff0cf" ${K} stroke-width="3"/>`);

// --- The Watering Hole: long gold grass, and everyone's one drink of water.

const GOLD = '#ecc25e';
const LOOK: RoadLook = { ...ROAD_PLACES.wildsEdge.look, leaf: ['#a3b04e', '#8f9e44'], leafHi: '#cdd47c', trunk: '#7a4f38', rock: '#b98a6c', rockHi: '#e6bd9c', water: '#4fb3d9', waterHi: '#b8ecf8', flowers: ['#ff7a5a', '#fffaf0', '#ff9ab0'] };
const HOLE = { x: 390, y: 1128, rx: 172, ry: 106 };
const GULLY = 'M560 838 C600 822 640 850 690 838 S760 832 800 842';
const gully = (w: number, c: string, more = '') => `<path d="${GULLY}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${more}/>`;

const wateringHole: AreaLand = {
  look: LOOK,
  ground: GOLD,
  under: () => [
    `<rect y="${map.areas[0].top}" width="${W}" height="${map.bottom - map.areas[0].top}" fill="${GOLD}"/>`,
    ...patches('#f7da8a', [[240, 1560, 230, 130], [620, 1440, 170, 130], [390, 1130, 330, 230], [380, 720, 210, 130], [320, 440, 230, 110]]),
    ...patches('#dba944', [[90, 1390, 130, 120], [660, 1750, 220, 120], [90, 900, 130, 170], [660, 620, 150, 140], [120, 440, 140, 90]]),
    `<ellipse cx="${HOLE.x}" cy="${HOLE.y + 2}" rx="${HOLE.rx + 20}" ry="${HOLE.ry + 18}" fill="#c08f4c"/><ellipse cx="${HOLE.x}" cy="${HOLE.y}" rx="${HOLE.rx}" ry="${HOLE.ry}" fill="#8adcee" ${K} stroke-width="3.4"/><ellipse cx="${HOLE.x}" cy="${HOLE.y - 2}" rx="${HOLE.rx - 18}" ry="${HOLE.ry - 15}" fill="${LOOK.water}"/>`,
    ...[[-104, -34], [70, -62], [112, 14], [-72, 48], [66, 60]].map(([dx, dy]) => `<path d="M${HOLE.x + dx - 13} ${HOLE.y + dy} q13 -7 26 0" fill="none" stroke="${LOOK.waterHi}" stroke-width="3.4" stroke-linecap="round"/>`),
    `<path d="M328 1116 V1124 A62 27 0 0 0 452 1124 V1116 Z" fill="#c08f4c" ${K} stroke-width="3"/><ellipse cx="390" cy="1116" rx="62" ry="27" fill="${GOLD}" ${K} stroke-width="3"/>`,
    // The shallows where someone was having a paddle.
    `<ellipse cx="672" cy="946" rx="86" ry="36" fill="#c08f4c"/><ellipse cx="672" cy="944" rx="74" ry="27" fill="#8adcee" ${K} stroke-width="3"/>`,
  ],
  standing: (P) => [
    [FLAT, gully(76, INK) + gully(69, '#c9975a') + gully(50, '#8f6240') + gully(44, '#a87850') + `<path d="M590 832 l10 9 -5 9 M618 846 l12 -7 9 8 M716 832 l9 10 M742 846 l11 -8" fill="none" stroke="#6e4a34" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`],
    [566, baobab(112, 568, 1.15)],
    [380, acacia(120, 400, 1.15)], [382, acacia(530, 372, 1.05)],
    [560, boulders(446, 566, 0.85, LOOK.rock, LOOK.rockHi)], [640, boulders(664, 636, 0.7, LOOK.rock, LOOK.rockHi)],
    [470, `<path d="M596 474 Q600 412 660 404 Q730 404 742 474 Z" fill="${LOOK.rock}" ${K} stroke-width="3.4"/><path d="M632 474 Q632 432 664 430 Q696 432 696 474 Z" fill="#3a2636" ${K} stroke-width="3"/><path d="M612 446 q6 -20 24 -28" fill="none" stroke="${LOOK.rockHi}" stroke-width="5" stroke-linecap="round"/>`],
    [1298, `${P.fence(52, 168, 1306, '#8a5a3a', '#7a4f38')}`],
    [1090, flamingo(280, 1096, 0.9)], [1128, flamingo(314, 1150, -0.8)], [1096, flamingo(504, 1104, -0.95)], [1190, flamingo(486, 1186, 0.8)],
    ...([[236, 1066], [226, 1194], [300, 1228], [556, 1144], [500, 1034], [592, 926], [744, 922]] as const).map(([x, y]) => [y, reed(x, y)] as const),
    [1094, grass(364, 1108, 0.5)], [1094, grass(420, 1106, 0.55)],
    [1452, acacia(650, 1470, 1.2)], [1500, boulders(560, 1510, 0.8, LOOK.rock, LOOK.rockHi)], [1420, termites(708, 1400, 0.95)],
    [1594, P.sign(318, 1592)],
  ],
  scatter: [
    { n: 15, r: 40, draw: (_, x, y, rnd) => acacia(x, y, 0.8 + rnd() * 0.3) },
    { n: 60, r: 21, draw: (_, x, y, rnd) => grass(x, y, 0.75 + rnd() * 0.35, rnd() < 0.5 ? '#f2cf62' : '#e0b048') },
    { n: 8, r: 24, draw: (_, x, y, rnd) => termites(x, y, 0.6 + rnd() * 0.2) },
    { n: 18, r: 14, draw: (P, x, y, rnd) => (rnd() < 0.5 ? P.rock(x, y, 0.75) : P.bush(x, y, 0.7)) },
    { n: 46, r: 12, draw: (_, x, y) => grass(x, y, 0.45, '#f2cf62') },
    { n: 18, r: 11, draw: (P, x, y, rnd) => P.flowers(x, y, 4, Math.floor(rnd() * 9)) },
  ],
  keepOff: [...room([HOLE.x, HOLE.y, 120], [HOLE.x - 90, HOLE.y, 110], [HOLE.x + 90, HOLE.y, 110], [672, 940, 92], [112, 560, 66], [112, 480, 60], [670, 440, 86], [446, 550, 44], [650, 1450, 60], [560, 1494, 40], [708, 1380, 30], [664, 620, 40], [570, 640, 40]), ...[560, 600, 640, 680, 720, 760].map((x) => ({ x, y: 838, r: 46 }))],
};

// --- The Burnt Ground: ash and stubble, with the first green coming through.

const ASH = '#a08a80';
const CHAR = '#7f6a68';
const BURNT: RoadLook = { ...LOOK, trunk: '#4a3a40', rock: '#8a7a80', rockHi: '#b8a8ac', flowers: ['#fffaf0', '#ff9ab0', '#ffe066'] };
const strip = (d: string) => `<path d="${d}" fill="${GOLD}"/><path d="${d}" fill="none" stroke="#5e4c4e" stroke-width="7" stroke-linejoin="round" stroke-dasharray="16 11" stroke-linecap="round"/>`;
const green = (x: number, y: number, rx: number, ry: number) => `<ellipse cx="${x}" cy="${y}" rx="${rx + 9}" ry="${ry + 8}" fill="#5e4c4e"/><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#8fc45a"/><ellipse cx="${x - rx * 0.2}" cy="${y - ry * 0.25}" rx="${rx * 0.6}" ry="${ry * 0.5}" fill="#aad870"/>`;

const burntGround: AreaLand = {
  look: BURNT,
  ground: ASH,
  under: () => [
    groundOver(map, 240, map.areas[1].top, ASH),
    ...patches('#b9a59a', [[210, 60, 200, 110], [560, -240, 210, 110], [200, -560, 220, 100], [540, -740, 200, 100], [400, -1070, 230, 120]]),
    ...patches(CHAR, [[130, -330, 170, 140], [440, -110, 170, 80], [640, -560, 160, 190], [380, -470, 150, 80], [110, -880, 160, 150], [650, -1080, 150, 120]]),
    strip('M590 130 Q660 96 790 110 V-90 Q720 -70 640 -84 Q560 -20 590 130 Z'),
    strip('M620 -870 Q700 -850 790 -870 V-1050 Q700 -1030 626 -1010 Q590 -940 620 -870 Z'),
    green(spot('lastGreen').x, spot('lastGreen').y, 92, 46),
    green(spot('regrown').x + 4, spot('regrown').y, 100, 52),
  ],
  standing: (P) => [
    [-376, acacia(52, -372, 0.72, '#7cb84a', '#b8e078')], [-330, P.flowers(152, -330, 5, 3)], [-318, P.flowers(56, -316, 4, 1)],
    [-1056, acacia(166, -1054, 0.6, '#7cb84a', '#b8e078')], [-1000, P.flowers(48, -1000, 5, 2)], [-990, P.flowers(150, -990, 5, 5)], [-1044, sprout(44, -1040)],
    [-300, termites(690, -286, 1.05)], [-330, termites(486, -326, 0.85)], [-168, termites(700, -170, 0.75)], [-520, termites(742, -520, 0.85)], [-530, termites(598, -520, 0.75)],
    [-830, put(48, -820, 1, `${props.shadow(0, 2, 16)}<path d="M-13 2 L-10 -26 L-3 -20 L3 -30 L11 -22 L13 2 Z" fill="#4a3a40" ${K} stroke-width="3"/><path d="M-8 -24 Q-14 -42 -2 -58 Q0 -46 6 -50 Q14 -38 8 -24 Z" fill="#ff8a3a" ${K} stroke-width="3"/><path d="M-3 -24 Q-5 -36 1 -42 Q6 -34 4 -24 Z" fill="#ffe066"/>`)],
    ...([[640, 40], [706, 60], [620, -40], [734, -50], [742, -900], [610, -1000], [738, -1006]] as const).map(([x, y]) => [y, grass(x, y, 0.85)] as const),
    [-1100, P.deadTree(228, -1096, 1.2)], [-1096, P.deadTree(612, -1100, 1.2)],
  ],
  scatter: [
    { n: 20, r: 25, draw: (P, x, y, rnd) => P.deadTree(x, y, 0.85 + rnd() * 0.35) },
    { n: 13, r: 26, draw: (_, x, y, rnd) => termites(x, y, 0.65 + rnd() * 0.3, '#9c5e44', '#c98a64') },
    { n: 13, r: 24, draw: (_, x, y, rnd) => crack(x, y, 0.8 + rnd() * 0.3) },
    { n: 14, r: 14, draw: (P, x, y) => P.rock(x, y, 0.75) },
    { n: 46, r: 11, draw: (_, x, y) => sprout(x, y) },
    { n: 60, r: 8, draw: (_, x, y) => stubble(x, y) },
  ],
  keepOff: room([100, -345, 100], [104, -1020, 108], [690, 20, 90], [700, -950, 90], [48, -836, 30], [690, -310, 34], [486, -350, 34], [435, -500, 70]),
};

// --- The Lion's Rise: three shelves of red rock, warm right through.

const ROCK = '#dc9560';
const FACE = '#b0603f';
const LIP = '#f4bd88';
const RISE: RoadLook = { ...LOOK, leaf: ['#8fae4a', '#7a9a40'], leafHi: '#bdd070', rock: '#c47850', rockHi: '#f0b080', flowers: ['#ffe066', '#fffaf0', '#ff7a5a'] };
const CLIFFS = [-1655, -2112, -2420] as const;
const FACE_DEEP = 54;
const cliffWave = (y: number, side: number) => `C${W * 0.16} ${y - 16 * side} ${W * 0.3} ${y + 12 * side} ${W * 0.5} ${y} S${W * 0.86} ${y - 12 * side} ${W + 20} ${y + 4} H${W + 260}`;
const cliff = (y: number, side: number): Standing => {
  const seams = Array.from({ length: 15 }, (_, i) => 24 + i * 52 + ((i * 17) % 23));
  return [FLAT, `<path d="M-260 ${y + 4} H-20 ${cliffWave(y, side)} V${y + FACE_DEEP + 4} H-260 Z" fill="${FACE}"/><path d="M-260 ${y + FACE_DEEP + 4} H${W + 260}" ${K} stroke-width="3.4"/><path d="${seams.map((x, i) => `M${x} ${y + 20} v${18 + (i % 3) * 8}`).join('')}" ${K} stroke-width="2.6" opacity="0.4"/><path d="M-260 ${y + 5} H-20 ${cliffWave(y + 1, side)}" fill="none" stroke="${INK}" stroke-width="17"/><path d="M-260 ${y + 5} H-20 ${cliffWave(y + 1, side)}" fill="none" stroke="${LIP}" stroke-width="10.5"/>`];
};
/** Stairs cut along a path where it climbs a cliff. */
const stairs = (key: string, y: number): Standing => {
  const at = path(key).filter((p) => p.y < y + FACE_DEEP + 18 && p.y > y - 20);
  const steps = at.flatMap((p, i) => {
    if (i % 2 || i === at.length - 1) return [];
    const q = at[i + 1];
    return [`<rect x="-7" y="-25" width="14" height="50" rx="3" transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${((Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI).toFixed(1)})" fill="${i % 4 ? '#f0c08c' : '#fbdcae'}" ${K} stroke-width="2.6"/>`];
  });
  return [FLAT + 1, steps.join('')];
};
const spire = (x: number, y: number, s: number) =>
  put(x, y, s, `${props.shadow(0, 2, 60)}<path d="M-62 4 Q-66 -50 -44 -70 L-36 -128 Q-10 -150 14 -132 L26 -84 Q58 -70 62 4 Q0 14 -62 4 Z" fill="${RISE.rock}" ${K} stroke-width="3.6"/><path d="M-44 -70 Q-10 -60 26 -84 M-20 -30 Q10 -24 40 -38" fill="none" ${K} stroke-width="2.6" opacity="0.4"/><path d="M-28 -118 Q-8 -132 6 -124 M-48 -44 q0 -14 8 -20" fill="none" stroke="${RISE.rockHi}" stroke-width="7" stroke-linecap="round"/>`);
const goldPost = (x: number, y: number) => put(x, y, 1, `${props.shadow(0, 2, 13)}<rect x="-8" y="-46" width="16" height="44" fill="#f5b83a" ${K} stroke-width="3"/><path d="M-3 -40 V-10" stroke="#fff0a8" stroke-width="3.4" stroke-linecap="round"/><rect x="-12" y="-7" width="24" height="8" rx="2" fill="#d98f28" ${K} stroke-width="2.8"/><circle cx="0" cy="-54" r="10" fill="#ffd95a" ${K} stroke-width="3"/>`);
const THRONE = spot('mane3');
const HALL = spot('sunHall');

const lionsRise: AreaLand = {
  look: RISE,
  ground: ROCK,
  under: () => [
    groundOver(map, map.areas[1].top + 10, map.areas[2].top, ROCK),
    ...patches('#ecb07c', [[240, -1370, 220, 100], [380, -1800, 340, 90], [430, -2230, 300, 80], [370, -2570, 340, 150]]),
    ...patches('#c67f4e', [[640, -1370, 170, 100], [100, -1590, 160, 50], [560, -1990, 200, 70], [120, -2330, 160, 50], [90, -2700, 160, 90]]),
    `<ellipse cx="${spot('lastShade').x + 6}" cy="${spot('lastShade').y + 2}" rx="78" ry="34" fill="#8a5a5e" opacity="0.6"/>`,
    `<path d="M${THRONE.x - 184} ${THRONE.y} V${THRONE.y + 22} A184 72 0 0 0 ${THRONE.x + 184} ${THRONE.y + 22} V${THRONE.y} Z" fill="${FACE}" ${K} stroke-width="3.6"/><ellipse cx="${THRONE.x}" cy="${THRONE.y}" rx="184" ry="72" fill="${LIP}" ${K} stroke-width="3.6"/><ellipse cx="${THRONE.x}" cy="${THRONE.y - 2}" rx="146" ry="52" fill="#ffd98e"/>`,
    `<ellipse cx="${HALL.x - 6}" cy="${HALL.y + 2}" rx="76" ry="36" fill="#f5b83a" ${K} stroke-width="3.2"/><ellipse cx="${HALL.x - 6}" cy="${HALL.y}" rx="56" ry="24" fill="#ffe08a"/>`,
  ],
  standing: (P) => [
    ...CLIFFS.map((y, i) => cliff(y, i % 2 ? -1 : 1)),
    stairs('foot>firstShelf', CLIFFS[0]), stairs('drums>lionesses', CLIFFS[1]), stairs('lionesses>mane3', CLIFFS[2]),
    [THRONE.y - 60, spire(118, THRONE.y - 40, 1.1)], [THRONE.y - 60, spire(604, THRONE.y - 76, 1)],
    [HALL.y - 20, goldPost(HALL.x - 70, HALL.y - 14)], [HALL.y - 20, goldPost(HALL.x + 54, HALL.y - 14)],
    [-1546, acacia(712, -1532, 0.95)],
    [-1846, drum(520, -1850, 1)], [-1850, drum(700, -1852, 1.1)], [-1800, drum(676, -1806, 0.7)],
    [-2240, put(52, -2232, 1, `${props.shadow(0, 2, 34)}<path d="M-16 4 Q-8 -20 -12 -50 H14 Q10 -20 20 4 Q2 10 -16 4 Z" fill="#8a6248" ${K} stroke-width="3"/><path d="M-46 -50 Q-54 -78 -24 -82 Q-12 -104 14 -92 Q46 -92 42 -62 Q46 -44 16 -46 Q-16 -36 -46 -50 Z" fill="#6f9a45" ${K} stroke-width="3.2"/><path d="M-30 -66 q4 -12 18 -12 M4 -80 q10 -6 20 2" fill="none" stroke="#a8cc6a" stroke-width="5" stroke-linecap="round"/>${[[-26, -56], [6, -58], [26, -68]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="5" fill="#a0507a" ${K} stroke-width="2"/>`).join('')}`)],
    [-2200, boulders(204, -2196, 0.62, RISE.rock, RISE.rockHi)],
    [-1544, grass(44, -1506, 0.8)], [-1470, grass(150, -1468, 0.7)], [-1534, boulders(66, -1540, 0.7, RISE.rock, RISE.rockHi)],
    [-1354, P.lamp(302, -1352)],
  ],
  scatter: [
    { n: 9, r: 38, draw: (_, x, y, rnd) => acacia(x, y, 0.7 + rnd() * 0.25) },
    { n: 16, r: 34, draw: (_, x, y, rnd) => boulders(x, y, 0.65 + rnd() * 0.3, RISE.rock, RISE.rockHi) },
    { n: 34, r: 19, draw: (_, x, y, rnd) => grass(x, y, 0.65 + rnd() * 0.3) },
    { n: 22, r: 14, draw: (P, x, y, rnd) => (rnd() < 0.6 ? P.rock(x, y, 0.75) : P.bush(x, y, 0.65)) },
    { n: 16, r: 11, draw: (P, x, y, rnd) => P.flowers(x, y, 4, Math.floor(rnd() * 9)) },
    { n: 34, r: 11, draw: (_, x, y) => grass(x, y, 0.42) },
  ],
  keepOff: [
    ...CLIFFS.flatMap((y) => Array.from({ length: 20 }, (_, i) => ({ x: i * 40, y: y + 26, r: 42 }))),
    ...room([THRONE.x - 90, THRONE.y, 104], [THRONE.x + 90, THRONE.y, 104], [118, THRONE.y - 100, 76], [604, THRONE.y - 130, 72], [HALL.x, HALL.y - 10, 92], [712, -1560, 60], [610, -1840, 104], [52, -2270, 60], [204, -2210, 32], [66, -1550, 40]),
  ],
};

// --- What bars the way, each from a foot at (60, 90).

const THORNS = 'M-14 96 L18 34 M8 98 L44 28 M34 100 L70 30 M62 100 L98 28 M88 98 L122 36 M112 96 L136 50 M-16 72 L136 68 M-8 50 L128 46';
const lionGate = (open: boolean) => {
  const post = (x: number) => `<path d="M${x - 13} 96 V20 H${x + 13} V96 Z" fill="#a8623e" ${K} stroke-width="4"/><path d="M${x - 13} 74 L${x} 62 L${x + 13} 74 M${x - 13} 56 L${x} 44 L${x + 13} 56" fill="none" stroke="#ffd166" stroke-width="4" stroke-linejoin="round"/>${Array.from({ length: 8 }, (_, i) => `<path d="M${x - 5} -4 L${x} -20 L${x + 5} -4 Z" fill="#e8743a" ${K} stroke-width="2.4" transform="rotate(${i * 45} ${x} 6)"/>`).join('')}<circle cx="${x}" cy="6" r="13" fill="#ffc24a" ${K} stroke-width="3"/><circle cx="${x - 4}" cy="4" r="1.8" fill="${INK}"/><circle cx="${x + 4}" cy="4" r="1.8" fill="${INK}"/><path d="M${x - 3} 10 q3 3 6 0" fill="none" ${K} stroke-width="2"/>`;
  const log = (x: number) => `<path d="M${x - 8} 96 V36 L${x} 26 L${x + 8} 36 V96 Z" fill="#c98a4a" ${K} stroke-width="3.2"/>`;
  return `${open ? '' : `${[24, 42, 60, 78, 96].map(log).join('')}<path d="M14 54 H106 M14 80 H106" ${K} stroke-width="9"/><path d="M14 54 H106 M14 80 H106" stroke="#8a5a3a" stroke-width="4.6"/><rect x="48" y="56" width="24" height="21" rx="4" fill="#ffc93f" ${K} stroke-width="3.4"/><circle cx="60" cy="66" r="3.4" fill="${INK}"/>`}${post(-2)}${post(122)}`;
};
const HIPPO = '#9a86a8';
const hippo = `${props.shadow(60, 96, 62)}<path d="M2 92 Q-10 46 34 38 Q74 30 100 50 Q120 66 112 94 Q60 104 2 92 Z" fill="${HIPPO}" ${K} stroke-width="3.8"/><path d="M20 58 Q36 44 62 46" fill="none" stroke="#c4b0d0" stroke-width="6" stroke-linecap="round"/><path d="M-26 88 Q-30 66 -8 60 Q-6 46 10 48 Q28 46 32 62 Q40 84 24 94 Q-14 102 -26 88 Z" fill="#a894b6" ${K} stroke-width="3.6"/><circle cx="0" cy="48" r="6" fill="#a894b6" ${K} stroke-width="3"/><circle cx="24" cy="48" r="6" fill="#a894b6" ${K} stroke-width="3"/><path d="M-8 66 q5 4 10 0 M14 64 q5 4 10 0" fill="none" ${K} stroke-width="3"/><circle cx="-15" cy="80" r="3" fill="${INK}"/><circle cx="0" cy="82" r="3" fill="${INK}"/>`;
const stone = (x: number, y: number) => `<ellipse cx="${x}" cy="${y + 3}" rx="23" ry="12" fill="#fff" opacity="0.7"/><ellipse cx="${x}" cy="${y}" rx="19" ry="9.5" fill="#d8b48c" ${K} stroke-width="3"/>`;
/** Tall enough to lose somebody in: one mass, its top all blades. */
const tuftWall = (y: number, h: number, c: string, hi: string) => {
  const tips = Array.from({ length: 12 }, (_, i) => `L${-20 + i * 14 + (i - 5) * 2} ${y - h - ((i * 23) % 17) + Math.abs(i - 5.5) * 3} L${-13 + i * 14} ${y - h * 0.62}`).join(' ');
  return `<path d="M-22 ${y} L-28 ${y - h * 0.5} ${tips} L142 ${y} Q60 ${y + 14} -22 ${y} Z" fill="${c}" ${K} stroke-width="3.2"/><path d="${Array.from({ length: 9 }, (_, i) => `M${-6 + i * 16} ${y - 6} L${-8 + i * 16} ${y - h * 0.6}`).join('')}" stroke="${hi}" stroke-width="4" stroke-linecap="round"/>`;
};
const raft = (tilt: number) => `<g transform="rotate(${tilt} 60 90)">${[-20, -7, 6, 19].map((dx) => `<rect x="${54 + dx}" y="54" width="13" height="72" rx="6" fill="#c98a4a" ${K} stroke-width="3"/>`).join('')}<path d="M34 70 H86 M34 110 H86" ${K} stroke-width="8"/><path d="M34 70 H86 M34 110 H86" stroke="#f0d49a" stroke-width="3.6"/></g>`;
const roundRock = (x: number, y: number) => `${props.shadow(x, y + 4, 46)}<circle cx="${x}" cy="${y - 38}" r="44" fill="#a87c66" ${K} stroke-width="4"/><path d="M${x - 28} ${y - 50} Q${x - 20} ${y - 70} ${x} ${y - 72}" fill="none" stroke="#deb298" stroke-width="7" stroke-linecap="round"/><path d="M${x + 8} ${y - 48} l10 12 -6 12 12 10 M${x - 20} ${y - 18} l12 -6 8 6" fill="none" ${K} stroke-width="2.8" opacity="0.5"/>`;
const HOT = [[60, 92, 74, 40], [14, 74, 42, 24], [112, 108, 40, 22]] as const;
const flame = (x: number, y: number, s: number) => put(x, y, s, `<path d="M-9 0 Q-16 -16 -3 -32 Q0 -22 5 -26 Q14 -12 8 0 Z" fill="#ff8a3a" ${K} stroke-width="3"/><path d="M-3 0 Q-5 -9 1 -15 Q6 -8 4 0 Z" fill="#ffe066"/>`);
const ghost = (x: number, y: number, s: number, lead: boolean) =>
  put(x, y, s, `<g transform="scale(${lead ? 1 : -1} 1)"><path d="M-40 0 Q-50 -38 -26 -46 Q4 -56 26 -44 L34 -60 Q44 -66 54 -58 L62 -34 Q56 -26 46 -30 L38 -22 Q40 -8 34 2 Q26 -8 18 2 Q8 -8 0 2 Q-10 -8 -18 2 Q-28 -8 -40 0 Z" fill="#c8f4ec" ${K} stroke-width="3.4" opacity="0.94"/><path d="M34 -60 Q22 -66 26 -78 M48 -62 Q56 -70 50 -80" fill="none" ${K} stroke-width="7"/><path d="M34 -60 Q22 -66 26 -78 M48 -62 Q56 -70 50 -80" fill="none" stroke="#f4fffb" stroke-width="3"/><path d="M24 -44 Q30 -30 22 -18 M12 -48 Q18 -36 12 -26" fill="none" stroke="#7cc8bc" stroke-width="5" stroke-linecap="round"/><path d="M-32 -26 Q-28 -38 -12 -40" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><circle cx="47" cy="-48" r="3" fill="${INK}"/></g>`);
const cub = (x: number, y: number, s: number, asleep: boolean) =>
  put(x, y, Math.abs(s), `<g transform="scale(${Math.sign(s)} 1)">${props.shadow(0, 2, 26)}${asleep ? '' : `<path d="M-26 -12 Q-44 -18 -40 -36" fill="none" ${K} stroke-width="9"/><path d="M-26 -12 Q-44 -18 -40 -36" fill="none" stroke="#f0b04e" stroke-width="4.6"/><circle cx="-40" cy="-38" r="6" fill="#a8623e" ${K} stroke-width="2.6"/>`}<path d="M-30 2 Q-34 -28 -6 -30 Q20 -28 22 2 Q-4 8 -30 2 Z" fill="#f0b04e" ${K} stroke-width="3.2"/><g transform="translate(${asleep ? '2 14' : '4 -4'})"><circle cx="0" cy="-42" r="7" fill="#f0b04e" ${K} stroke-width="3"/><circle cx="28" cy="-42" r="7" fill="#f0b04e" ${K} stroke-width="3"/><circle cx="14" cy="-28" r="20" fill="#f7c266" ${K} stroke-width="3.2"/><path d="M6 -48 L14 -40 L22 -48 Z" fill="#a8623e" ${K} stroke-width="2.4"/><ellipse cx="14" cy="-20" rx="9" ry="6.4" fill="#fff0cf"/><path d="M11 -24 h6 l-3 4 Z" fill="${INK}"/>${asleep ? '<path d="M2 -29 q4 4 8 0 M18 -29 q4 4 8 0" fill="none" stroke="#2b2340" stroke-width="2.8" stroke-linecap="round"/>' : `<circle cx="6" cy="-30" r="3" fill="${INK}"/><circle cx="22" cy="-30" r="3" fill="${INK}"/><path d="M10 -17 q4 4 8 0" fill="none" ${K} stroke-width="2"/>`}</g></g>`);
const ROOTS = ['M44 -4 C34 22 58 42 42 74 S52 112 44 132', 'M76 -8 C88 20 66 44 80 72 S68 108 76 130', 'M60 -10 C56 20 66 60 60 126'];
const sunDisc = (lit: boolean) =>
  `${lit ? `<path d="M22 118 V34 Q60 -14 98 34 V118 Z" fill="#ffe9a0" ${K} stroke-width="4"/><path d="M36 132 L42 78 H78 L84 132 Z" fill="#fff6d0"/><path d="M98 118 V34 L120 44 V124 Z" fill="#e0a03a" ${K} stroke-width="3.6"/><path d="M22 118 V34 L0 44 V124 Z" fill="#e0a03a" ${K} stroke-width="3.6"/>` : `<path d="M22 118 V34 Q60 -14 98 34 V118 Z" fill="#a0785a" ${K} stroke-width="4"/><path d="M60 8 V118" ${K} stroke-width="3"/>`}<g transform="translate(60 ${lit ? 2 : 58})">${Array.from({ length: 10 }, (_, i) => `<path d="M-5 -19 L0 -33 L5 -19 Z" fill="${lit ? '#ffd34a' : '#8d7460'}" ${K} stroke-width="2.4" transform="rotate(${i * 36})"/>`).join('')}<circle r="21" fill="${lit ? '#ffe066' : '#a88c70'}" ${K} stroke-width="3.4"/><path d="M-8 -3 v3 M8 -3 v3 M-6 8 q6 5 12 0" fill="none" ${K} stroke-width="3"/></g>`;

const gates: Record<string, GateArt> = {
  thornFence: {
    shut: `<path d="${THORNS}" fill="none" ${K} stroke-width="10"/><path d="${THORNS}" fill="none" stroke="#9a7048" stroke-width="5" stroke-linecap="round"/>${[[4, 60], [28, 50], [50, 58], [76, 50], [104, 58], [20, 80], [60, 82], [92, 80], [120, 76]].map(([x, y]) => `<path d="M${x - 4} ${y} L${x + 2} ${y - 13} L${x + 6} ${y} Z" fill="#fff0cf" ${K} stroke-width="2.2"/>`).join('')}`,
    open: '<ellipse cx="60" cy="88" rx="50" ry="10" fill="#4a3a44" opacity="0.35"/>',
    badge: 78,
  },
  hippo: { shut: hippo, open: on('hippo', [1242, 1212, 1184, 1158].map((y, i) => stone(358 + i * 8, y)).join('')) + '<g transform="translate(-62 -14)"><ellipse cx="60" cy="72" rx="40" ry="11" fill="#fff" opacity="0.7"/><path d="M26 70 Q28 50 48 52 Q74 48 92 70 Q60 78 26 70 Z" fill="#9a86a8" stroke="#2b2340" stroke-width="3.4"/><circle cx="40" cy="50" r="5.4" fill="#a894b6" stroke="#2b2340" stroke-width="3"/><circle cx="60" cy="49" r="5.4" fill="#a894b6" stroke="#2b2340" stroke-width="3"/><circle cx="40" cy="61" r="2.6" fill="#2b2340"/><circle cx="56" cy="61" r="2.6" fill="#2b2340"/></g>', badge: 82 },
  tallGrass: { shut: tuftWall(76, 62, '#dba944', '#f2cf62') + tuftWall(98, 56, '#eabf50', '#fff0a8') + tuftWall(120, 48, '#f5d468', '#fff6c8'), open: `${grass(-8, 84, 1.3)}${grass(128, 84, 1.3)}${grass(-4, 108, 1.1, '#e0b048')}${grass(126, 110, 1.1, '#e0b048')}`, badge: 118 },
  gully: { shut: raft(64), open: on('gully', gully(50, INK) + gully(44, LOOK.water) + gully(4, LOOK.waterHi, 'stroke-dasharray="14 22" transform="translate(0 -9)"')) + raft(0), badge: 74 },
  boulder: { shut: roundRock(60, 112), open: `<path d="M60 100 Q84 124 122 140" fill="none" stroke="#c08f4c" stroke-width="26" stroke-linecap="round" opacity="0.6"/>${roundRock(132, 158)}`, badge: 40 },
  burntGround: { shut: lionGate(false), open: lionGate(true), badge: 84 },
  smoulder: {
    shut: `<ellipse cx="60" cy="90" rx="72" ry="42" fill="#4a3a40"/>${crack(24, 78, 1)}${crack(90, 84, 1.1)}${crack(52, 108, 1.1)}${crack(62, 62, 0.8)}${flame(22, 72, 0.9)}${flame(96, 76, 1.05)}${flame(58, 106, 1.15)}`,
    open: '<ellipse cx="60" cy="90" rx="68" ry="38" fill="#6f6068" opacity="0.6"/><ellipse cx="18" cy="78" rx="20" ry="8" fill="#8adcee" stroke="#2b2340" stroke-width="2.6"/><ellipse cx="102" cy="102" rx="22" ry="9" fill="#8adcee" stroke="#2b2340" stroke-width="2.6"/>',
    badge: 82,
  },
  mound: { shut: termites(24, 100, 1.1) + termites(98, 100, 1.05) + termites(60, 108, 1.65), open: `${termites(-6, 98, 1.05)}${termites(128, 98, 1.05)}<path d="M26 104 q8 -12 18 -2 q10 -10 18 0 Z M74 108 q8 -10 20 0 Z" fill="#b9683f" ${K} stroke-width="2.8"/>`, badge: 58 },
  ghostHerd: { shut: ghost(58, 62, 0.95, true) + ghost(66, 108, 1.05, true), open: ghost(28, 146, 0.6, true) + ghost(98, 152, 0.62, true), badge: 100 },
  scrub: { shut: `${put(60, 100, 1.5, `<path d="M-44 0 Q-54 -26 -30 -30 Q-22 -50 0 -42 Q22 -52 30 -30 Q54 -26 44 0 Z" fill="#b08a4e" ${K} stroke-width="3"/><path d="M-36 -4 L-20 -26 L-10 -6 L0 -36 L12 -8 L24 -28 L36 -4 M-28 -16 L-34 -34 M4 -30 L14 -44" fill="none" ${K} stroke-width="3"/><path d="M-26 -8 L-18 -20 M4 -12 L2 -26 M22 -10 L26 -20" stroke="#e8c884" stroke-width="3.4" stroke-linecap="round"/>`)}`, open: '<ellipse cx="60" cy="88" rx="54" ry="13" fill="#4a3a44" opacity="0.4"/>', badge: 92 },
  lionsRise: { shut: lionGate(false), open: lionGate(true), badge: 84 },
  glare: {
    shut: `${HOT.map(([x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y}" rx="${rx + 8}" ry="${ry + 7}" fill="#ffd36a"/>`).join('')}${HOT.map(([x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fffbe8"/>`).join('')}<path d="M18 92 q-8 -11 0 -22 t0 -22 M60 86 q-8 -11 0 -22 t0 -22 M102 92 q-8 -11 0 -22 t0 -22" fill="none" stroke="#ff9a3a" stroke-width="6" stroke-linecap="round"/>`,
    open: `<g fill="#6a4a72" opacity="0.5">${HOT.map(([x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/>`).join('')}</g>`,
    badge: 84,
  },
  cubs: { shut: cub(28, 100, 1, false) + cub(98, 104, -1.05, false), open: cub(-6, 100, 0.95, true) + cub(132, 106, -0.95, true), badge: 88 },
  figRoots: {
    shut: `<path d="M44 34 q-10 12 2 20 M76 32 q10 10 0 18" fill="none" ${K} stroke-width="9"/><path d="M44 34 q-10 12 2 20 M76 32 q10 10 0 18" fill="none" stroke="#a5806a" stroke-width="4.4" stroke-linecap="round"/>`,
    open: `${ROOTS.map((d) => `<path d="${d}" fill="none" ${K} stroke-width="13"/>`).join('')}${ROOTS.map((d) => `<path d="${d}" fill="none" stroke="#a5806a" stroke-width="7" stroke-linecap="round"/>`).join('')}${[20, 42, 64, 86, 108].map((y) => props.inked(`M40 ${y} Q60 ${y + 8} 80 ${y}`, 5, '#c4a084')).join('')}`,
    badge: 14,
  },
  mirage: {
    shut: `<ellipse cx="60" cy="88" rx="72" ry="44" fill="#a8e4f0" opacity="0.92"/><path d="M-6 74 q12 -8 24 0 t24 0 t24 0 t24 0 t24 0 M-10 92 q12 -8 24 0 t24 0 t24 0 t24 0 t24 0 M6 110 q12 -8 24 0 t24 0 t24 0 t24 0" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>${put(30, 78, 0.6, '<path d="M-5 0 Q-2 -26 4 -50 L10 -48 Q4 -24 6 0 Z M6 -50 Q-24 -60 -32 -36 Q-14 -50 6 -48 Q30 -52 38 -34 Q34 -60 6 -50 Z" fill="#6cc0c8" stroke="#4a9aa8" stroke-width="4" stroke-linejoin="round"/>')}${put(94, 86, 0.75, '<path d="M-5 0 Q-2 -26 4 -50 L10 -48 Q4 -24 6 0 Z M6 -50 Q-24 -60 -32 -36 Q-14 -50 6 -48 Q30 -52 38 -34 Q34 -60 6 -50 Z" fill="#6cc0c8" stroke="#4a9aa8" stroke-width="4" stroke-linejoin="round"/>')}`,
    open: [[4, 72], [116, 74], [2, 118], [118, 118]].map(([x, y]) => `<path d="M${x - 5} ${y} L${x - 8} ${y - 26} L${x} ${y - 36} L${x + 8} ${y - 26} L${x + 5} ${y} Z" fill="#c9a4ff" ${K} stroke-width="3"/><path d="M${x} ${y - 28} V${y - 8}" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`).join(''),
    badge: 104,
  },
  sunDoor: { shut: sunDisc(false), open: sunDisc(true), badge: 102 },
};

export const emberSavannaLand: Land = {
  areas: [wateringHole, burntGround, lionsRise],
  gates,
  bare: ['islet', 'lastGreen', 'regrown', 'sunHall', 'mane3'],
  endsAt: { hippo: 0.57 },
};
