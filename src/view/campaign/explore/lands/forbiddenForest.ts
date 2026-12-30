import { forbiddenForestMap as map } from '../../../../data/maps/forbiddenForest';
import { ROAD_PLACES, type RoadLook } from '../../../run/roadScenery';
import { gateArt } from '../gateArt';
import { groundOver, type AreaLand, type Kit, type Land } from '../land';

const W = map.width;
const LOOK = ROAD_PLACES.forbiddenForest.look;
const RIVER = 1030;
const LAKE = { x: map.spots.island.x, y: 1030, rx: 104, ry: 62 };
const tone = (rnd: () => number) => (rnd() < 0.5 ? 1 : 0);
const patches = (at: readonly (readonly [number, number, number, number])[], colour: string) => at.map(([x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${colour}" opacity="0.55"/>`);
const waterY = Array.from({ length: 40 }, (_, i) => i * 20);

const water = `M-20 ${RIVER} C${W * 0.15} ${RIVER - 24} ${W * 0.3} ${RIVER + 22} ${W / 2} ${RIVER} C${W * 0.7} ${RIVER - 22} ${W * 0.85} ${RIVER + 24} ${W + 20} ${RIVER}`;
const lake = (grow: number, colour: string) => `<ellipse cx="${LAKE.x}" cy="${LAKE.y}" rx="${LAKE.rx + grow}" ry="${LAKE.ry + grow}" fill="${colour}"/>`;

const forest: AreaLand = {
  look: LOOK,
  under: (P: Kit) => [
    P.blob(120, 1380, 210, 230, 'mid'), P.blob(660, 1300, 190, 210, 'mid'), P.blob(380, 880, 170, 90, 'light'), P.blob(625, 1385, 110, 64, 'light'),
    P.blob(130, 780, 150, 120, 'mid'), P.blob(650, 720, 160, 190, 'mid'), P.blob(380, 420, 190, 110, 'pale'), P.blob(590, 455, 100, 58, 'light'),
    `<path d="${water}" fill="none" stroke="${P.INK}" stroke-width="46"/>${lake(3, P.INK)}<path d="${water}" fill="none" stroke="${LOOK.water}" stroke-width="39"/>${lake(0, LOOK.water)}`,
    `<path d="${water}" fill="none" stroke="${LOOK.waterHi}" stroke-width="3" stroke-dasharray="10 26" stroke-linecap="round" transform="translate(0 -7)"/>`,
    ...[[-60, -26], [44, -34], [60, 22], [-40, 34]].map(([dx, dy]) => `<path d="M${LAKE.x + dx - 12} ${LAKE.y + dy} h24" stroke="${LOOK.waterHi}" stroke-width="3" stroke-linecap="round"/>`),
    `<ellipse cx="${LAKE.x}" cy="${LAKE.y + 6}" rx="42" ry="21" fill="#e9d6a0" ${P.R()}/><ellipse cx="${LAKE.x}" cy="${LAKE.y + 2}" rx="34" ry="15" style="fill:var(--road-ground-light)"/>`,
    // The ledge: a stone shelf with a face too steep to climb.
    `<path d="M40 540 V590 Q140 636 240 590 V540 Z" fill="${LOOK.rock}" ${P.R()}/><path d="M74 572 v22 M118 586 v26 M168 588 v20 M212 574 v18" stroke="${P.INK}" stroke-width="2.4" opacity="0.35" stroke-linecap="round"/><ellipse cx="140" cy="536" rx="100" ry="40" style="fill:var(--road-ground-light)" ${P.R()}/>`,
  ],
  standing: (P) => [
    [RIVER - 30, P.bridge(380, RIVER)],
    ...Array.from({ length: 6 }, (_, i) => (i / 6) * Math.PI * 2).map((a) => [1385 + Math.sin(a) * 26 + 6, P.mushroom(625 + Math.cos(a) * 58, 1389 + Math.sin(a) * 26, 1.3)] as const),
    ...([[262, false], [286, true], [500, false], [474, true]] as const).map(([x, broken]) => [330, P.column(x, 372, 1, broken)] as const),
    [1398, P.sign(420, 1396)],
  ],
  scatter: [
    { n: 80, r: 27, draw: (P, x, y, rnd) => P.oak(x, y, 0.85 + rnd() * 0.35, tone(rnd)) },
    { n: 44, r: 21, draw: (P, x, y, rnd) => P.pine(x, y, 0.85 + rnd() * 0.3, tone(rnd)) },
    { n: 26, r: 18, draw: (P, x, y, rnd) => P.bush(x, y, 0.8, rnd() < 0.35) },
    { n: 14, r: 13, draw: (P, x, y) => P.rock(x, y, 0.7) },
    { n: 10, r: 12, draw: (P, x, y) => P.stump(x, y) },
    { n: 18, r: 9, draw: (P, x, y) => P.mushroom(x, y, 1.1) },
    { n: 26, r: 12, draw: (P, x, y, rnd) => P.flowers(x, y, 5, Math.floor(rnd() * 9)) },
    { n: 40, r: 6, draw: (P, x, y) => P.tuft(x, y) },
  ],
  keepOff: [{ x: 140, y: 555, r: 112 }, { x: LAKE.x, y: LAKE.y, r: 112 }, { x: LAKE.x - 70, y: LAKE.y, r: 66 }, { x: LAKE.x + 70, y: LAKE.y, r: 66 }, ...waterY.map((x) => ({ x, y: RIVER, r: 34 }))],
};

const OLD: RoadLook = { ...LOOK, leaf: ['#2c6b62', '#255a58'], leafHi: '#3f8f7c', pine: ['#235a58', '#1e4c50'], pineHi: '#3a8076', trunk: '#5f4452', rock: '#9a98b4', rockHi: '#c8c6de' };
const STREAM = 'M-20 -494 C50 -462 110 -496 188 -478';
const oldWood: AreaLand = {
  look: OLD,
  ground: '#5fa57c',
  under: (P) => [
    groundOver(map, 236, map.areas[1].top, '#5fa57c'),
    ...patches([[140, -60, 190, 150], [640, -120, 170, 200], [380, -520, 230, 110], [130, -760, 180, 200], [640, -720, 170, 230], [380, -960, 220, 110]], '#4b8c6b'),
    `<ellipse cx="196" cy="-476" rx="35" ry="20" fill="${P.INK}"/><path d="${STREAM}" fill="none" stroke="${P.INK}" stroke-width="46"/><path d="${STREAM}" fill="none" stroke="#3f97b8" stroke-width="39"/><ellipse cx="196" cy="-476" rx="32" ry="17" fill="#3f97b8"/><path d="${STREAM}" fill="none" stroke="${LOOK.waterHi}" stroke-width="3" stroke-dasharray="12 18" stroke-linecap="round" transform="translate(0 -8)"/>`,
  ],
  standing: (P) => [[-1000, P.column(268, -995, 1.1)], [-1000, P.column(492, -995, 1.1, true)], [-590, P.lantern(318, -590, 0.9)], [-590, P.lantern(442, -590, 0.9)]],
  scatter: [
    { n: 58, r: 27, draw: (P, x, y, rnd) => P.oak(x, y, 0.95 + rnd() * 0.4, tone(rnd)) },
    { n: 60, r: 21, draw: (P, x, y, rnd) => P.pine(x, y, 0.95 + rnd() * 0.4, tone(rnd)) },
    { n: 20, r: 18, draw: (P, x, y) => P.bush(x, y, 0.8) },
    { n: 16, r: 13, draw: (P, x, y) => P.rock(x, y, 0.8) },
    { n: 34, r: 9, draw: (P, x, y) => P.mushroom(x, y, 1.3) },
    { n: 16, r: 12, draw: (P, x, y, rnd) => P.flowers(x, y, 4, Math.floor(rnd() * 9)) },
    { n: 30, r: 6, draw: (P, x, y) => P.tuft(x, y) },
  ],
  keepOff: Array.from({ length: 13 }, (_, i) => ({ x: i * 18, y: -478, r: 32 })),
};

const HEART: RoadLook = { ...LOOK, leaf: ['#e0913a', '#cb7a30'], leafHi: '#ffc766', pine: ['#2d6660', '#265653'], pineHi: '#468f80', trunk: '#5a3a44', rock: '#a08fa8', rockHi: '#cfc0d6', flowers: ['#ffe066', '#ffb84a', '#fff3c0'] };
/** Roots of the one great tree, running under everything. */
const ROOTS = ['M-20 -1240 C120 -1180 250 -1300 330 -1330', 'M780 -1480 C640 -1440 560 -1530 470 -1500', 'M-20 -1770 C90 -1740 190 -1800 270 -1770', 'M780 -1780 C670 -1720 560 -1800 480 -1760', 'M-20 -2060 C90 -2010 200 -2090 290 -2110', 'M780 -2040 C680 -2010 560 -2080 470 -2130', 'M180 -2540 C230 -2470 210 -2420 262 -2380', 'M580 -2540 C530 -2470 550 -2420 498 -2380'];
const heartwood: AreaLand = {
  look: HEART,
  ground: '#6f9a5e',
  under: (P) => [
    groundOver(map, map.areas[1].top + 14, map.areas[2].top, '#6f9a5e'),
    ...patches([[150, -1330, 190, 130], [620, -1600, 180, 160], [130, -1860, 190, 190], [640, -1880, 180, 170], [380, -1840, 190, 90], [150, -2170, 190, 150], [630, -2180, 180, 140]], '#5a8450'),
    `<ellipse cx="380" cy="-2290" rx="230" ry="130" fill="#ffcf6a" opacity="0.4"/>`,
    ...ROOTS.map((d) => `<path d="${d}" fill="none" stroke="${P.INK}" stroke-width="30" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#7a5348" stroke-width="22" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#a87c62" stroke-width="4" stroke-linecap="round" transform="translate(0 -5)"/>`),
  ],
  standing: (P) => [
    [-2330, P.crystal(250, -2322, 1.3, '#ffb84a')], [-2330, P.crystal(512, -2322, 1.3, '#ffb84a')],
    [-1900, P.crystal(306, -1900, 0.8, '#ffb84a')], [-1900, P.crystal(456, -1900, 0.8, '#ffb84a')],
  ],
  scatter: [
    { n: 62, r: 29, draw: (P, x, y, rnd) => P.oak(x, y, 1.05 + rnd() * 0.45, tone(rnd)) },
    { n: 40, r: 21, draw: (P, x, y, rnd) => P.pine(x, y, 1 + rnd() * 0.4, tone(rnd)) },
    { n: 14, r: 16, draw: (P, x, y) => P.crystal(x, y, 0.7, '#ffb84a') },
    { n: 18, r: 18, draw: (P, x, y) => P.bush(x, y, 0.85) },
    { n: 14, r: 13, draw: (P, x, y) => P.rock(x, y, 0.85) },
    { n: 26, r: 12, draw: (P, x, y, rnd) => P.flowers(x, y, 5, Math.floor(rnd() * 9)) },
    { n: 34, r: 6, draw: (P, x, y) => P.tuft(x, y) },
  ],
};

export const forbiddenForestLand: Land = {
  areas: [forest, oldWood, heartwood],
  trunk: 'log',
  bare: ['island'],
  endsAt: { deep: 0.4, vine: 0.7 },
  gates: {
    brambles: gateArt.brambles,
    deep: gateArt.water,
    log: gateArt.trunk,
    dark: gateArt.dark,
    vine: gateArt.vine,
    knot: gateArt.root,
    oldWood: gateArt.arch,
    torrent: gateArt.torrent,
    thorns: gateArt.thorns,
    root: { ...gateArt.root, badge: 34 },
    gloom: gateArt.gloom,
    heartwood: gateArt.arch,
    pitch: gateArt.gloom,
    stones: { ...gateArt.stones, badge: 26 },
    ironwood: gateArt.ironwood,
  },
};
