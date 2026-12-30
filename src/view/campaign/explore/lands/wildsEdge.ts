import { wildsEdgeMap as map } from '../../../../data/maps/wildsEdge';
import { ROAD_PLACES } from '../../../run/roadScenery';
import { gateArt } from '../gateArt';
import type { AreaLand, Kit, Land } from '../land';

const W = map.width;
const LOOK = ROAD_PLACES.wildsEdge.look;
const RIVER = 612;
const POND = { ...map.spots.island, rx: 100, ry: 60 };
const LEDGE = map.spots.ledge;
const water = `M-20 ${RIVER - 26} C${W * 0.16} ${RIVER - 40} ${W * 0.32} ${RIVER + 14} ${W * 0.52} ${RIVER} C${W * 0.7} ${RIVER - 14} ${W * 0.84} ${RIVER + 26} ${W + 20} ${RIVER + 4}`;
const pond = (grow: number, colour: string) => `<ellipse cx="${POND.x}" cy="${POND.y}" rx="${POND.rx + grow}" ry="${POND.ry + grow}" fill="${colour}"/>`;
const duck = (P: Kit, x: number, y: number) =>
  `<g transform="translate(${x} ${y})"><path d="M-12 0 Q-14 -8 -8 -8 Q-2 -6 2 -9 Q2 -18 9 -17 Q15 -16 14 -9 Q13 2 2 3 H-6 Q-11 3 -12 0 Z" fill="#fffaf0" ${P.R(2.4)}/><path d="M14 -12 l7 2 l-7 3 Z" fill="#ff9d3a" ${P.R(1.8)}/><circle cx="10" cy="-12" r="1.5" fill="${P.INK}"/></g>`;
const tone = (rnd: () => number) => (rnd() < 0.5 ? 1 : 0);

const meadows: AreaLand = {
  look: LOOK,
  under: (P: Kit) => [
    P.blob(110, 1330, 190, 170, 'light'), P.blob(530, 1310, 170, 130, 'light'), P.blob(120, 1080, 160, 110, 'mid'), P.blob(560, 1010, 130, 90, 'mid'),
    P.blob(470, 700, 170, 90, 'light'), P.blob(120, 440, 170, 130, 'mid'), P.blob(500, 440, 170, 110, 'light'), P.blob(110, 130, 170, 150, 'mid'), P.blob(530, 170, 160, 170, 'mid'), P.blob(310, -60, 200, 110, 'light'),
    `<path d="${water}" fill="none" stroke="${P.INK}" stroke-width="46"/>${pond(3, P.INK)}<path d="${water}" fill="none" stroke="${LOOK.water}" stroke-width="39"/>${pond(0, LOOK.water)}`,
    `<path d="${water}" fill="none" stroke="${LOOK.waterHi}" stroke-width="3" stroke-dasharray="10 26" stroke-linecap="round" transform="translate(0 -7)"/>`,
    ...[[-58, -22], [40, -36], [58, 24], [-34, 36]].map(([dx, dy]) => `<path d="M${POND.x + dx - 12} ${POND.y + dy} h24" stroke="${LOOK.waterHi}" stroke-width="3" stroke-linecap="round"/>`),
    `<ellipse cx="${POND.x}" cy="${POND.y + 6}" rx="42" ry="21" fill="#e9d6a0" ${P.R()}/><ellipse cx="${POND.x}" cy="${POND.y + 2}" rx="34" ry="15" style="fill:var(--road-ground-light)"/>`,
    // The ledge: a stone shelf with a face too steep to climb.
    `<g transform="translate(${LEDGE.x} ${LEDGE.y + 6})"><path d="M-90 4 V48 Q0 90 90 48 V4 Z" fill="${LOOK.rock}" ${P.R()}/><path d="M-60 32 v20 M-20 44 v24 M26 46 v18 M64 34 v16" stroke="${P.INK}" stroke-width="2.4" opacity="0.35" stroke-linecap="round"/><ellipse rx="90" ry="36" style="fill:var(--road-ground-light)" ${P.R()}/></g>`,
  ],
  standing: (P) => [
    [RIVER - 30, P.bridge(323, RIVER)],
    [1250, P.sign(410, 1248)],
    [POND.y - 34, duck(P, POND.x - 52, POND.y - 34)], [POND.y + 46, duck(P, POND.x + 22, POND.y + 48)],
    [1290, P.wheat(56, 1290, 116, 66)], [1291, P.fence(52, 178, 1288)], [1376, P.fence(52, 178, 1374)],
    [1230, P.hay(470, 1228)], [1252, P.hay(508, 1250)],
  ],
  scatter: [
    { n: 34, r: 27, draw: (P, x, y, rnd) => P.oak(x, y, 0.8 + rnd() * 0.3, tone(rnd)) },
    { n: 16, r: 21, draw: (P, x, y, rnd) => P.pine(x, y, 0.8 + rnd() * 0.3, tone(rnd)) },
    { n: 24, r: 18, draw: (P, x, y, rnd) => P.bush(x, y, 0.8, rnd() < 0.35) },
    { n: 12, r: 13, draw: (P, x, y) => P.rock(x, y, 0.7) },
    { n: 6, r: 12, draw: (P, x, y) => P.stump(x, y) },
    { n: 36, r: 12, draw: (P, x, y, rnd) => P.flowers(x, y, 5, Math.floor(rnd() * 9)) },
    { n: 44, r: 6, draw: (P, x, y) => P.tuft(x, y) },
  ],
  keepOff: [
    { x: LEDGE.x, y: LEDGE.y + 20, r: 98 },
    { x: 114, y: 1330, r: 88 },
    { x: 490, y: 1236, r: 40 },
    ...[-62, 0, 62].map((dx) => ({ x: POND.x + dx, y: POND.y, r: dx ? 66 : 110 })),
    ...Array.from({ length: 33 }, (_, i) => ({ x: i * 20, y: RIVER - 6, r: 40 })),
  ],
};

export const wildsEdgeLand: Land = {
  areas: [meadows],
  bare: ['island'],
  endsAt: { pond: 0.52, vine: 0.62 },
  gates: {
    brambles: gateArt.brambles,
    pond: { shut: '', open: [[76, 88], [100, 80]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="13" ry="7" fill="#5fae55" stroke="#2b2340" stroke-width="3"/><path d="M${x} ${y} l10 -4" stroke="#2f7a44" stroke-width="2"/>`).join('') },
    vine: gateArt.vine,
  },
};
