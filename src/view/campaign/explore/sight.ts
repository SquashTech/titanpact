// What of a map the party has laid eyes on, as holes in the paper over it.
import type { LocationMap } from '../../../data/maps/types';
import { memoryOf, pathsOf, standing } from '../../../run/campaignMap';
import type { CampaignState } from '../../../run/campaign';

export interface Hole {
  x: number;
  y: number;
  r: number;
}

/** A hole is wholly clear this far out, and fades from there to its rim. */
export const CLEAR = 0.62;
export const WALKED = 135;
/** Land drawn past a map's edges, for a view pulled further out than the map is wide or tall. */
export const MARGIN = 240;

/** Paper stays only where a circle this wide fits: anything narrower reads as a scrap left behind. */
const LEAST_PAPER = 260;
/** An island of paper smaller than this, in squares, goes too unless something unseen is under it. */
const LEAST_ISLAND = 400;
const CELL = 20;
const FILL = 66;

export const isBare = (holes: readonly Hole[], { x, y }: { x: number; y: number }) => holes.some((h) => Math.hypot(h.x - x, h.y - y) <= h.r * CLEAR);

/** Spots the party has stood on: the ends of every path it has walked, and where it is. */
export function visited(state: CampaignState, map: LocationMap): Set<string> {
  const { walked } = memoryOf(state, map);
  return new Set([...pathsOf(map).flatMap((p) => (walked.includes(p.key) ? [p.from, p.to] : [])), state.expedition!.walk!.at]);
}

function sighted(state: CampaignState, map: LocationMap): Hole[] {
  const { seen, walked, tried } = memoryOf(state, map);
  const been = visited(state, map);
  const barred = pathsOf(map).filter((p) => p.gate && (tried.includes(p.gate.id) || been.has(p.from) || been.has(p.to)));
  return [
    ...seen.map((id) => ({ x: map.spots[id].x, y: map.spots[id].y - 10, r: been.has(id) ? 190 : 125 })),
    ...pathsOf(map).flatMap((p) => (walked.includes(p.key) ? p.points.filter((_, i) => i % 8 === 0).map((q) => ({ x: q.x, y: q.y, r: WALKED })) : [])),
    ...barred.map((p) => ({ x: p.barAt!.x, y: p.barAt!.y - 20, r: 100 })),
    { ...standing(state, map), r: 150 },
  ];
}

/** The scraps of paper `holes` leave, as holes of their own. The map's sides count as clear, so none hang on them. */
export function scraps(holes: readonly Hole[], hidden: readonly { x: number; y: number }[], width: number, top: number, bottom: number): Hole[] {
  const [cols, rows] = [Math.ceil(width / CELL), Math.ceil((bottom - top) / CELL)];
  const clear = new Uint8Array(cols * rows);
  for (const h of holes) {
    const [x, y, reach] = [h.x / CELL - 0.5, (h.y - top) / CELL - 0.5, (h.r * CLEAR) / CELL];
    for (let r = Math.max(0, Math.ceil(y - reach)); r <= Math.min(rows - 1, y + reach); r++)
      for (let c = Math.max(0, Math.ceil(x - reach)); c <= Math.min(cols - 1, x + reach); c++) if ((c - x) ** 2 + (r - y) ** 2 <= reach * reach) clear[r * cols + c] = 1;
  }

  const half = LEAST_PAPER / 2 / CELL;
  const disc: number[] = [];
  for (let r = -Math.floor(half); r <= half; r++) for (let c = -Math.floor(half); c <= half; c++) if (r * r + c * c <= half * half) disc.push(r * cols + c);
  const kept = new Uint8Array(cols * rows);
  const rim = Math.floor(half);
  for (let r = rim; r < rows - rim; r++)
    for (let c = rim; c < cols - rim; c++) {
      const i = r * cols + c;
      if (disc.every((by) => !clear[i + by])) for (const by of disc) kept[i + by] = 1;
    }

  /** Everything joined to `from` that `open` lets through, marked in `done`. */
  const spread = (from: number[], done: Uint8Array, open: (i: number) => boolean) => {
    for (const i of from) {
      const c = i % cols;
      for (const next of [c > 0 ? i - 1 : -1, c < cols - 1 ? i + 1 : -1, i - cols, i + cols]) {
        if (next < 0 || next >= done.length || done[next] || !open(next)) continue;
        done[next] = 1;
        from.push(next);
      }
    }
    return from;
  };
  // Only what reaches ground already clear: a far corner is left alone, though no circle fits into it.
  const bare = [...clear.keys()].filter((i) => clear[i]);
  const loose = spread(bare.slice(), clear.slice(), (i) => !kept[i]).slice(bare.length);
  for (const i of loose) clear[i] = 1;

  const under = new Set(hidden.map((s) => Math.floor((s.y - top) / CELL) * cols + Math.floor(s.x / CELL)));
  const counted = clear.slice();
  for (let i = 0; i < counted.length; i++) {
    if (counted[i]) continue;
    counted[i] = 1;
    const island = spread([i], counted, () => true);
    if (island.length < LEAST_ISLAND && !island.some((at) => under.has(at))) loose.push(...island);
  }
  return loose.map((i) => ({ x: ((i % cols) + 0.5) * CELL, y: top + (Math.floor(i / cols) + 0.5) * CELL, r: FILL }));
}

/** Ground clear right up to an edge is clear out past it, so no border of paper follows the map's own. */
function past(holes: readonly Hole[], width: number, bottom: number): Hole[] {
  const steps = [70, 150, MARGIN];
  return holes.flatMap(({ x, y }) => [
    ...(x < CELL ? steps.map((d) => ({ x: -d, y, r: 110 })) : x > width - CELL ? steps.map((d) => ({ x: width + d, y, r: 110 })) : []),
    ...(y > bottom - CELL ? steps.map((d) => ({ x, y: bottom + d, r: 110 })) : []),
    ...(y > bottom - CELL && (x < CELL || x > width - CELL) ? steps.flatMap((d) => steps.map((e) => ({ x: x < CELL ? -d : width + d, y: bottom + e, r: 110 }))) : []),
  ]);
}

/** Every hole in the paper over `map`, with no scrap left between them. */
export function holesFor(state: CampaignState, map: LocationMap): Hole[] {
  const holes = sighted(state, map);
  const { seen } = memoryOf(state, map);
  const hidden = Object.keys(map.spots).filter((id) => !seen.includes(id)).map((id) => map.spots[id]);
  const loose = scraps(holes, hidden, map.width, map.areas[map.areas.length - 1].top, map.bottom);
  return [...holes, ...loose, ...past(loose, map.width, map.bottom)];
}
