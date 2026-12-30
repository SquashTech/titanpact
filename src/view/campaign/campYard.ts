// The camp's ground from above, in its painting's 200×400 grid: what stands on it, and how a hero walks round that.

export interface Spot {
  x: number;
  y: number;
}
export type Way = 'south' | 'east' | 'west' | 'north';

export const FIRE: Spot = { x: 101, y: 220 };
export const TENT: Spot = { x: 48, y: 176 };
/** Out of sight up the road, and where that road meets the grass. */
export const ROAD_END: Spot = { x: 102, y: -20 };
export const VISITOR_SPOT: Spot = { x: 152, y: 266 };
/** Where the party stands, in seat order. */
export const PARTY_SPOTS: readonly Spot[] = [{ x: 64, y: 214 }, { x: 104, y: 256 }, { x: 66, y: 286 }, { x: 100, y: 304 }, { x: 32, y: 248 }, { x: 142, y: 300 }];
/** Where the freed wait to be cleaned, back by the trees; any more of them are met through these two. */
export const INKED_SPOTS: readonly Spot[] = [{ x: 126, y: 168 }, { x: 84, y: 158 }];
/** Tinker and his one stall, across the fire from the tent. */
export const STALL_SPOT: Spot = { x: 168, y: 214 };
export const TINKER_SPOT: Spot = { x: 146, y: 226 };
const BY_FIRE: readonly Spot[] = [{ x: 68, y: 222 }, { x: 84, y: 254 }, { x: 118, y: 254 }];

const CELL = 8;
const COLS = 25;
/** x, y, width, height of what cannot be walked through. */
const WALLS = [
  [TENT.x - 34, 140, 68, 42],
  [FIRE.x - 15, FIRE.y - 12, 30, 20],
  [STALL_SPOT.x - 36, STALL_SPOT.y - 16, 60, 30],
  [VISITOR_SPOT.x - 14, VISITOR_SPOT.y - 10, 28, 18],
];

function open(cx: number, cy: number): boolean {
  const x = cx * CELL + 4;
  const y = cy * CELL + 4;
  if (cx < 0 || cx >= COLS || cy < -4) return false;
  const road = x > 88 && x < 116 && y < 150;
  const grass = ((x - 100) / 86) ** 2 + ((y - 222) / 82) ** 2 < 1;
  return (road || grass) && !WALLS.some(([a, b, w, h]) => x > a && x < a + w && y > b && y < b + h);
}

const STEPS = [[0, 1], [1, 0], [0, -1], [-1, 0]];
const cellOf = (p: Spot) => [Math.floor(p.x / CELL), Math.floor(p.y / CELL)];
const key = (cx: number, cy: number) => (cy + 4) * COLS + cx;

/** The corners of the shortest walk, straight for as long as it can be; null where there is none. */
export function route(from: Spot, to: Spot): Spot[] | null {
  const goal = cellOf(to);
  const start = cellOf(from);
  if (!open(goal[0], goal[1])) return null;
  const startKey = key(start[0], start[1]);
  const far = new Map([[key(goal[0], goal[1]), 0]]);
  const queue = [goal];
  while (queue.length > 0 && !far.has(startKey)) {
    const [cx, cy] = queue.shift()!;
    for (const [dx, dy] of STEPS) {
      const k = key(cx + dx, cy + dy);
      if (far.has(k) || !(open(cx + dx, cy + dy) || k === startKey)) continue;
      far.set(k, far.get(key(cx, cy))! + 1);
      queue.push([cx + dx, cy + dy]);
    }
  }
  if (!far.has(startKey)) return null;
  const corners: Spot[] = [];
  let [cx, cy] = start;
  let last = -1;
  while (key(cx, cy) !== key(goal[0], goal[1])) {
    const left = far.get(key(cx, cy))!;
    const ways = [0, 1, 2, 3].filter((d) => far.get(key(cx + STEPS[d][0], cy + STEPS[d][1])) === left - 1);
    const d = ways.includes(last) ? last : ways[0];
    if (d !== last) corners.push({ x: 0, y: 0 });
    cx += STEPS[d][0];
    cy += STEPS[d][1];
    corners[corners.length - 1] = { x: cx * CELL + 4, y: cy * CELL + 4 };
    last = d;
  }
  return corners;
}

export const wayTo = (from: Spot, to: Spot): Way => {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'east' : 'west') : dy > 0 ? 'south' : 'north';
};
export const gap = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.y - b.y);

/** Somewhere to stroll to, clear of everyone else; null when nothing free turned up. */
export function strollSpot(others: readonly Spot[], random: () => number): Spot | null {
  const crowd = others.filter((o) => gap(o, FIRE) < 44).length;
  for (let n = 0; n < 12; n++) {
    const to = random() < 0.3 && crowd < 2 ? BY_FIRE[Math.floor(random() * BY_FIRE.length)] : { x: 24 + random() * 152, y: 200 + random() * 100 };
    if (others.every((o) => gap(o, to) > (n < 9 ? 42 : 34))) return to;
  }
  return null;
}
