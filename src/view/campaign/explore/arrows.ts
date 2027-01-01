// The one-step ways out of where the party stands, each an arrow beside it.
import type { Dungeon } from '../../../data/dungeons';
import type { LocationMap } from '../../../data/maps/types';
import type { CampaignState } from '../../../run/campaign';
import { facing, gateShut, memoryOf, pathsOf, standing, type Point } from '../../../run/campaignMap';

export interface WayOut {
  key: string;
  target: { spot: string } | { gate: string };
  /** Radians, east 0 and south a quarter turn on. */
  angle: number;
}

/** How far along a path its way is read. */
const LOOK = 72;
/** How far from the party an arrow stands. */
const REACH = { x: 88, y: 76 };
/** Arrows never stand closer round the party than this. */
const APART = (36 * Math.PI) / 180;

/** Stopped short of something, the only way is back: what is ahead has its own key. */
export function waysOut(state: CampaignState, dungeon: Dungeon, map: LocationMap, openArea: number): WayOut[] {
  const walk = state.expedition!.walk!;
  const from = standing(state, map);
  const ahead = facing(state, dungeon, map);
  if (ahead) {
    const line = ahead.path.from === walk.at ? ahead.path.points : [...ahead.path.points].reverse();
    const to = line.slice(0, walk.toward!.step).reverse().find((p) => away(p, from) >= LOOK) ?? line[0];
    return [{ key: 'back', target: { spot: walk.at }, angle: angleTo(from, to) }];
  }
  const { seen } = memoryOf(state, map);
  const ways = pathsOf(map).flatMap((path): WayOut[] => {
    if (path.from !== walk.at && path.to !== walk.at) return [];
    const [next, line] = path.from === walk.at ? [path.to, path.points] : [path.from, [...path.points].reverse()];
    const shut = path.gate && gateShut(state, dungeon, map, path.gate);
    if (map.spots[next].area > openArea || (!shut && !seen.includes(next))) return [];
    return [{ key: path.key, target: shut ? { gate: path.gate!.id } : { spot: next }, angle: angleTo(from, line.find((p) => away(p, from) >= LOOK) ?? line[line.length - 1]) }];
  });
  return spreadOut(ways);
}

export const arrowAt = (stands: Point, way: WayOut): Point => ({ x: stands.x + Math.cos(way.angle) * REACH.x, y: stands.y - 12 + Math.sin(way.angle) * REACH.y });

const away = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const angleTo = (a: Point, b: Point) => Math.atan2(b.y - a.y, b.x - a.x);

/** Ways close together lean apart. */
function spreadOut(ways: WayOut[]): WayOut[] {
  const out = [...ways].sort((a, b) => a.angle - b.angle);
  for (let pass = 0; pass < 40 && out.length > 1; pass++)
    out.forEach((way, i) => {
      const next = out[(i + 1) % out.length];
      const short = APART - (next.angle + (i + 1 === out.length ? Math.PI * 2 : 0) - way.angle);
      if (short <= 0.001) return;
      way.angle -= short / 2;
      next.angle += short / 2;
    });
  return out;
}
