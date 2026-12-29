// The Forest's layout: spots, the paths between them, and the land drawn round both.
import * as P from './props.ts';

export const W = 760;
export const H = 1800;
/** The Old Wood lies north of the first Forest, so it runs up into negative y. */
export const TOP = -1160;
const RIVER = 1030;
export const LAKE = { x: 600, y: 1030, rx: 104, ry: 62 };

const LOOK = {
  leaf: ['#3f8a4a', '#2f7a44'], leafHi: '#5fae55', pine: ['#2f7a4a', '#256a42'], pineHi: '#4f9a5a', trunk: '#8a5a3a',
  rock: '#b9b3c6', rockHi: '#e2dded', water: '#4fb0c8', waterHi: '#9be6f0', bridge: ['#c98a4a', '#a0603a'],
  flowers: ['#ffe066', '#9df3ff', '#ff8fb1'], crystal: ['#c9a4ff', '#8fd8ff', '#ff9be0'],
};
P.wear(LOOK);

/** kind: home, turn (nothing but a way on), fight, nest (a fight that never runs out), rescue, boss, find, rest, talk. */
export const SPOTS = {
  home: { x: 380, y: 1530, kind: 'home' },
  fork: { x: 380, y: 1400, kind: 'turn' },
  westBank: { x: 150, y: 1215, kind: 'fight', foes: ['flashbug', 'flashbug'], level: 8, base: 45 },
  pocket: { x: 92, y: 1445, kind: 'find', item: 'briarSpear' },
  ford: { x: 380, y: 1200, kind: 'fight', foes: ['seedsower', 'sproutling'], level: 8, base: 45 },
  ring: { x: 625, y: 1385, kind: 'find', paint: 30 },
  eastBank: { x: 655, y: 1195, kind: 'fight', foes: ['burrfox', 'cubling'], level: 9, base: 50 },
  island: { x: 600, y: 1036, kind: 'find', item: 'heartLocket', landmark: true },
  fire: { x: 380, y: 880, kind: 'rest' },
  crag: { x: 140, y: 770, kind: 'rescue', hero: 'crag', level: 9, base: 75, landmark: true },
  logTop: { x: 150, y: 930, kind: 'turn' },
  carillon: { x: 625, y: 800, kind: 'rescue', hero: 'carillon', level: 9, base: 75, landmark: true },
  hollow: { x: 670, y: 600, kind: 'find', item: 'dawnbell' },
  thicket: { x: 380, y: 680, kind: 'fight', foes: ['brambleback', 'burrfox'], level: 10, base: 80, tough: true },
  ledge: { x: 140, y: 520, kind: 'find', item: 'bow', lookout: true },
  dawn: { x: 575, y: 455, kind: 'talk', who: 'dawn' },
  boss: { x: 380, y: 400, kind: 'boss', foes: ['elderBough'], level: 11, base: 230, landmark: true },
  camp2: { x: 380, y: 150, kind: 'home', area: 2 },
  tinker: { x: 530, y: 80, kind: 'talk', who: 'tinker', area: 2 },
  nest: { x: 235, y: 45, kind: 'nest', foes: ['lampkin', 'edelweiss'], level: 13, base: 90, area: 2 },
  moss: { x: 380, y: -95, kind: 'fight', foes: ['lampkin', 'mothlight'], level: 14, base: 110, area: 2 },
  glade: { x: 380, y: -225, kind: 'turn', area: 2 },
  spring: { x: 145, y: -330, kind: 'fight', foes: ['slabback', 'edelweiss'], level: 15, base: 150, area: 2 },
  webs: { x: 620, y: -330, kind: 'fight', foes: ['mothlight', 'gloomspring'], level: 15, base: 150, area: 2 },
  falls: { x: 115, y: -600, kind: 'find', treasure: 'giantsHeart', landmark: true, area: 2 },
  burrow: { x: 650, y: -590, kind: 'rescue', hero: 'sylva', level: 16, base: 170, landmark: true, area: 2 },
  fire2: { x: 380, y: -520, kind: 'rest', area: 2 },
  elder: { x: 380, y: -715, kind: 'fight', foes: ['wildwood', 'gnubble'], level: 17, base: 260, tough: true, area: 2 },
  hush: { x: 640, y: -850, kind: 'find', treasure: 'firstAcorn', landmark: true, area: 2 },
  lone: { x: 115, y: -840, kind: 'find', mats: { gold: 1 }, area: 2 },
  boss2: { x: 380, y: -955, kind: 'boss', foes: ['monolith'], level: 18, base: 420, landmark: true, area: 2 },
};

/** [from, to, bend, gate]: a gate stands `at` along its path and opens to an element, to a hero of it at level `lv`, or from one side only. */
export const PATHS = [
  ['home', 'fork', 0],
  ['fork', 'westBank', 60],
  ['westBank', 'pocket', 26, { id: 'brambles', needs: 'Fire', at: 0.5 }],
  ['fork', 'ford', 0],
  ['fork', 'ring', -46],
  ['ring', 'eastBank', 34],
  ['eastBank', 'island', 0, { id: 'deep', needs: 'Water', at: 0.34 }],
  ['ford', 'fire', 0],
  ['westBank', 'logTop', 0, { id: 'log', from: 'logTop', at: 0.66 }],
  ['logTop', 'crag', -20],
  ['fire', 'crag', 44],
  ['fire', 'carillon', -44],
  ['carillon', 'hollow', 24, { id: 'dark', needs: 'Light', at: 0.42 }],
  ['fire', 'thicket', 0],
  ['thicket', 'ledge', -26, { id: 'vine', needs: 'Nature', at: 0.7 }],
  ['thicket', 'dawn', 34],
  ['thicket', 'boss', 0],
  ['boss', 'camp2', 0, { id: 'rank2', at: 0.55 }],
  ['camp2', 'tinker', -12],
  ['camp2', 'nest', 12],
  ['camp2', 'moss', 0],
  ['moss', 'glade', 0],
  ['glade', 'spring', 24],
  ['glade', 'webs', -24],
  ['spring', 'falls', 0, { id: 'torrent', needs: 'Water', lv: 14, at: 0.5 }],
  ['webs', 'burrow', 0, { id: 'thorns', needs: 'Fire', lv: 16, at: 0.5 }],
  ['glade', 'fire2', 0, { id: 'root', needs: 'Nature', lv: 15, at: 0.55 }],
  ['spring', 'fire2', 20],
  ['webs', 'fire2', -20],
  ['fire2', 'elder', 0],
  ['elder', 'hush', 24, { id: 'gloom', needs: 'Light', lv: 16, at: 0.5 }],
  ['elder', 'lone', -24],
  ['elder', 'boss2', 0],
];

/** A path as points, a bow of `bend` pixels off the straight line. */
function trace(a, b, bend) {
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy);
  const cx = (a.x + b.x) / 2 - (dy / len) * bend * 2, cy = (a.y + b.y) / 2 + (dx / len) * bend * 2;
  const n = Math.ceil(len / 6);
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    return { x: (1 - t) ** 2 * a.x + 2 * t * (1 - t) * cx + t * t * b.x, y: (1 - t) ** 2 * a.y + 2 * t * (1 - t) * cy + t * t * b.y };
  });
}
export const EDGES = PATHS.map(([from, to, bend, gate], i) => {
  const pts = trace(SPOTS[from], SPOTS[to], bend);
  const spot = gate && pts[Math.round(gate.at * (pts.length - 1))];
  return { i, from, to, pts, gate: gate && { ...gate, x: spot.x, y: spot.y } };
});
export const gateOf = (id) => EDGES.find((e) => e.gate?.id === id).gate;

const line = (pts) => `M${pts.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L')}`;

export function drawLand() {
  let seed = 11;
  const rnd = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const river = `M-20 ${RIVER} C${W * 0.15} ${RIVER - 24} ${W * 0.3} ${RIVER + 22} ${W / 2} ${RIVER} C${W * 0.7} ${RIVER - 22} ${W * 0.85} ${RIVER + 24} ${W + 20} ${RIVER}`;
  const lake = (grow, c) => `<ellipse cx="${LAKE.x}" cy="${LAKE.y}" rx="${LAKE.rx + grow}" ry="${LAKE.ry + grow}" fill="${c}"/>`;
  const under = [
    P.blob(120, 1380, 210, 230, 'mid'), P.blob(660, 1300, 190, 210, 'mid'), P.blob(380, 880, 170, 90, 'light'), P.blob(625, 1385, 110, 64, 'light'),
    P.blob(130, 780, 150, 120, 'mid'), P.blob(650, 720, 160, 190, 'mid'), P.blob(380, 420, 190, 110, 'pale'), P.blob(575, 455, 90, 52, 'light'), P.blob(380, 150, 420, 130, 'mid'),
    `<path d="${river}" fill="none" stroke="${P.INK}" stroke-width="46"/>${lake(3, P.INK)}<path d="${river}" fill="none" stroke="${LOOK.water}" stroke-width="39"/>${lake(0, LOOK.water)}`,
    `<path d="${river}" fill="none" stroke="${LOOK.waterHi}" stroke-width="3" stroke-dasharray="10 26" stroke-linecap="round" transform="translate(0 -7)"/>`,
    ...[[-60, -26], [44, -34], [60, 22], [-40, 34]].map(([dx, dy]) => `<path d="M${LAKE.x + dx - 12} ${LAKE.y + dy} h24" stroke="${LOOK.waterHi}" stroke-width="3" stroke-linecap="round"/>`),
    `<ellipse cx="${LAKE.x}" cy="${LAKE.y + 6}" rx="42" ry="21" fill="#e9d6a0" ${P.R()}/><ellipse cx="${LAKE.x}" cy="${LAKE.y + 2}" rx="34" ry="15" style="fill:var(--road-ground-light)"/>`,
    // The ledge: a stone shelf with a face too steep to climb.
    `<path d="M40 540 V590 Q140 636 240 590 V540 Z" fill="${LOOK.rock}" ${P.R()}/><path d="M74 572 v22 M118 586 v26 M168 588 v20 M212 574 v18" stroke="${P.INK}" stroke-width="2.4" opacity="0.35" stroke-linecap="round"/><ellipse cx="140" cy="536" rx="100" ry="40" style="fill:var(--road-ground-light)" ${P.R()}/>`,
  ];
  // The Old Wood: darker ground, and a stream too quick to wade.
  const STREAM = 'M-20 -478 C50 -446 110 -480 188 -462';
  under.unshift(`<path d="M0 ${TOP} H${W} V250 C640 300 560 236 470 262 S300 300 210 256 S70 292 0 250 Z" fill="#5fa57c"/>`);
  under.push(
    ...[[140, -60, 190, 150], [640, -120, 170, 200], [380, -520, 230, 110], [130, -760, 180, 200], [640, -720, 170, 230], [380, -960, 220, 130]].map(([x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#4b8c6b" opacity="0.55"/>`),
    `<ellipse cx="196" cy="-460" rx="35" ry="20" fill="${P.INK}"/><path d="${STREAM}" fill="none" stroke="${P.INK}" stroke-width="46"/><path d="${STREAM}" fill="none" stroke="#3f97b8" stroke-width="39"/><ellipse cx="196" cy="-460" rx="32" ry="17" fill="#3f97b8"/><path d="${STREAM}" fill="none" stroke="${LOOK.waterHi}" stroke-width="3" stroke-dasharray="12 18" stroke-linecap="round" transform="translate(0 -8)"/>`,
  );
  const roads = EDGES.flatMap((e) => {
    if (e.gate?.id === 'log') return [e.pts.filter((p) => p.y > e.gate.y + 34), e.pts.filter((p) => p.y < e.gate.y - 34)].map(line);
    // The way onto the island is open water; onto the ledge, it is the vine.
    const pts = e.gate?.id === 'deep' ? e.pts.slice(0, Math.round(e.pts.length * 0.4)) : e.gate?.id === 'vine' ? e.pts.slice(0, Math.round(e.pts.length * 0.7)) : e.pts;
    return line(pts);
  });
  const paths = `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${roads.join('')}" stroke="${P.INK}" stroke-width="30"/><path d="${roads.join('')}" stroke="#f6e6bd" stroke-width="23"/><path d="${roads.join('')}" stroke="#e2c88c" stroke-width="4" stroke-dasharray="2 14"/></g>`;
  const mounds = Object.entries(SPOTS).filter(([, s]) => s.kind !== 'turn').map(([id, s]) => (id === 'island' ? '' : `<ellipse cx="${s.x}" cy="${s.y + 4}" rx="${s.kind === 'boss' ? 104 : 58}" ry="${s.kind === 'boss' ? 38 : 22}" style="fill:var(--road-ground-light)" ${P.R()}/>`)).join('');

  const taken = [
    ...Object.values(SPOTS).map((s) => ({ x: s.x, y: s.y, r: s.kind === 'boss' ? 118 : s.kind === 'turn' ? 34 : 66 })),
    ...EDGES.flatMap((e) => e.pts.filter((_, i) => i % 3 === 0).map((p) => ({ x: p.x, y: p.y, r: 24 }))),
    { x: 140, y: 555, r: 112 }, { ...LAKE, r: 112 }, { x: LAKE.x - 70, y: LAKE.y, r: 66 }, { x: LAKE.x + 70, y: LAKE.y, r: 66 },
    ...Array.from({ length: 40 }, (_, i) => ({ x: i * 20, y: P.riverY(RIVER, i * 20, W), r: 30 })),
  ];
  const props = [[RIVER - 30, P.bridge(380, RIVER)]];
  const clear = (x, y, r) => [0, 1.2, 2.4].every((h) => taken.every((t) => Math.hypot(t.x - x, t.y - (y - r * h)) > r + t.r));
  const scatter = (n, [x0, x1, y0, y1], r, draw) => {
    for (let i = 0, put = 0; i < n * 30 && put < n; i++) {
      const x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0);
      if (!clear(x, y, r)) continue;
      taken.push({ x, y, r });
      props.push([y, draw(x, y)]);
      put++;
    }
  };
  const tone = () => (rnd() < 0.5 ? 1 : 0);
  const all = [0, W, 60, H];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    props.push([1385 + Math.sin(a) * 26 + 6, P.mushroom(625 + Math.cos(a) * 58, 1389 + Math.sin(a) * 26, 1.3)]);
  }
  for (const [x, broken] of [[262, false], [286, true], [500, false], [474, true]]) props.push([330, P.column(x, 372, 1, broken)]);
  props.push([1398, P.sign(420, 1396)], [470, P.lantern(638, 470, 0.9)], [470, P.lantern(512, 470, 0.9)]);
  scatter(70, all, 27, (x, y) => P.oak(x, y, 0.85 + rnd() * 0.35, tone()));
  scatter(40, [0, W, 60, 1000], 21, (x, y) => P.pine(x, y, 0.85 + rnd() * 0.3, tone()));
  scatter(26, all, 18, (x, y) => P.bush(x, y, 0.8, rnd() < 0.35));
  scatter(14, all, 13, (x, y) => P.rock(x, y, 0.7));
  scatter(10, all, 12, P.stump);
  scatter(18, all, 9, (x, y) => P.mushroom(x, y, 1.1));
  scatter(26, all, 12, (x, y) => P.flowers(x, y, 5, Math.floor(rnd() * 9)));
  scatter(40, all, 6, P.tuft);
  taken.push(...Array.from({ length: 13 }, (_, i) => ({ x: i * 18, y: -462, r: 32 })));
  P.wear({ ...LOOK, leaf: ['#2c6b62', '#255a58'], leafHi: '#3f8f7c', pine: ['#235a58', '#1e4c50'], pineHi: '#3a8076', trunk: '#5f4452', rock: '#9a98b4', rockHi: '#c8c6de' });
  const deep = [0, W, TOP + 40, 215];
  for (const x of [268, 492]) props.push([-1010, P.column(x, -1000, 1.1, x > 400)]);
  scatter(58, deep, 27, (x, y) => P.oak(x, y, 0.95 + rnd() * 0.4, tone()));
  scatter(60, deep, 21, (x, y) => P.pine(x, y, 0.95 + rnd() * 0.4, tone()));
  scatter(20, deep, 18, (x, y) => P.bush(x, y, 0.8, false));
  scatter(16, deep, 13, (x, y) => P.rock(x, y, 0.8));
  scatter(34, deep, 9, (x, y) => P.mushroom(x, y, 1.3));
  scatter(16, deep, 12, (x, y) => P.flowers(x, y, 4, Math.floor(rnd() * 9)));
  scatter(30, deep, 6, P.tuft);
  P.wear(LOOK);
  props.sort((a, b) => a[0] - b[0]);
  return `<svg style="position:absolute;top:${TOP}px" width="${W}" height="${H - TOP}" viewBox="0 ${TOP} ${W} ${H - TOP}">${under.join('')}${paths}${mounds}${props.map((p) => p[1]).join('')}</svg>`;
}

const K = `stroke="${P.INK}" stroke-linejoin="round" stroke-linecap="round"`;
/** What bars each gated path, shut then open, drawn from a foot at (60, 90) in a 120 by 100 box. */
export const GATE_ART = {
  brambles: [
    `<g fill="none"><path d="M10 88 C20 40 50 90 58 46 S96 40 110 88 M8 74 C34 60 44 96 66 70 S100 66 112 76 M28 90 C24 60 60 40 86 90" ${K} stroke-width="11"/><path d="M10 88 C20 40 50 90 58 46 S96 40 110 88 M8 74 C34 60 44 96 66 70 S100 66 112 76 M28 90 C24 60 60 40 86 90" stroke="#6a3f5c" stroke-width="6" stroke-linecap="round"/></g>${[[24, 60], [44, 70], [58, 46], [76, 60], [94, 58], [66, 84], [34, 84], [100, 80]].map(([x, y]) => `<path d="M${x - 5} ${y} L${x} ${y - 11} L${x + 5} ${y} Z" fill="#c9667e" ${K} stroke-width="2"/>`).join('')}`,
    `<ellipse cx="60" cy="86" rx="40" ry="9" fill="#4a3a44" opacity="0.35"/>`,
  ],
  deep: ['', [[70, 88], [48, 62], [34, 34]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="15" ry="8" fill="#5fae55" ${K} stroke-width="3"/><path d="M${x} ${y} l12 -4" stroke="#2f7a44" stroke-width="2"/>`).join('')],
  dark: [
    `<ellipse cx="60" cy="58" rx="56" ry="40" fill="#1a1230"/><ellipse cx="34" cy="40" rx="30" ry="24" fill="#1a1230"/><ellipse cx="88" cy="38" rx="28" ry="24" fill="#1a1230"/><ellipse cx="60" cy="60" rx="38" ry="24" fill="#2e2150"/><g class="eyes"><ellipse cx="48" cy="54" rx="4" ry="6" fill="#ffe9a0"/><ellipse cx="68" cy="54" rx="4" ry="6" fill="#ffe9a0"/></g>`,
    '',
  ],
  vine: [
    `<path d="M60 90 C54 78 66 72 58 62 S48 54 54 48" fill="none" ${K} stroke-width="8"/><path d="M60 90 C54 78 66 72 58 62 S48 54 54 48" fill="none" stroke="#a08a5a" stroke-width="4" stroke-linecap="round"/><path d="M58 66 q-14 -2 -14 8 q10 2 14 -8" fill="#b8a066" ${K} stroke-width="2"/>`,
    `<path d="M60 92 C40 70 74 56 52 34 S26 14 22 2" fill="none" ${K} stroke-width="14"/><path d="M60 92 C40 70 74 56 52 34 S26 14 22 2" fill="none" stroke="#4fae45" stroke-width="8" stroke-linecap="round"/>${[[52, 74, 1], [62, 56, -1], [54, 38, 1], [36, 20, -1], [28, 10, 1]].map(([x, y, s]) => `<path d="M${x} ${y} q${16 * s} -14 ${26 * s} 0 q${-12 * s} 12 ${-26 * s} 0" fill="#7fd06a" ${K} stroke-width="2.4"/>`).join('')}`,
  ],
  rank2: [`<path d="M20 90 V46 Q60 8 100 46 V90 Z" fill="#8a7f9e" ${K} stroke-width="4"/><path d="M34 90 V52 Q60 26 86 52 V90 Z" fill="#4a3f66" ${K} stroke-width="3"/><circle cx="60" cy="66" r="13" fill="#d8e0ec" ${K} stroke-width="3"/><text x="60" y="71" text-anchor="middle" font-size="14" font-weight="900" fill="${P.INK}">II</text>`, `<path d="M20 90 V46 Q60 8 100 46 V90 M34 90 V52 Q60 26 86 52 V90" fill="none" ${K} stroke-width="4"/>`],
};
// The Old Wood's gates are the same kinds of trouble, grown up.
const [thorn, ash] = GATE_ART.brambles;
GATE_ART.thorns = [`<g transform="translate(-24 -44) scale(1.4)">${thorn}</g>`, ash];
GATE_ART.gloom = [`<g transform="translate(-24 -40) scale(1.4)">${GATE_ART.dark[0]}</g>`, ''];
GATE_ART.torrent = [
  `<g fill="none" stroke-linecap="round"><path d="M2 84 q14 -26 28 -4 q14 -30 30 -4 q14 -28 30 0 q12 -20 26 2" ${K} stroke-width="16"/><path d="M2 84 q14 -26 28 -4 q14 -30 30 -4 q14 -28 30 0 q12 -20 26 2" stroke="#e8fbff" stroke-width="9"/><path d="M10 98 q16 -16 32 0 q16 -18 34 0 q14 -14 30 0" stroke="#9be6f0" stroke-width="6"/></g>`,
  [[62, 112], [58, 92], [62, 72]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="22" ry="9" fill="#d8f4ff" ${K} stroke-width="3"/>`).join(''),
];
GATE_ART.root = [
  `<g fill="none"><path d="M-34 96 C-6 40 24 84 58 48 S112 34 156 96 M0 98 C24 66 62 100 86 66 S122 70 136 98" ${K} stroke-width="26"/><path d="M-34 96 C-6 40 24 84 58 48 S112 34 156 96 M0 98 C24 66 62 100 86 66 S122 70 136 98" stroke="#7a5a4a" stroke-width="18" stroke-linecap="round"/><path d="M-22 84 C0 52 26 80 56 54 M92 54 q30 8 48 34" stroke="#a5806a" stroke-width="4" stroke-linecap="round"/></g>`,
  `<g fill="none"><path d="M-34 96 C-20 60 0 70 4 40 M156 96 C140 60 122 70 116 40" ${K} stroke-width="22"/><path d="M-34 96 C-20 60 0 70 4 40 M156 96 C140 60 122 70 116 40" stroke="#7a5a4a" stroke-width="14" stroke-linecap="round"/></g>`,
];
