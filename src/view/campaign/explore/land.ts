// Draws a map's ground (docs/exploration.md §5): one drawing an area, from the trail's own props, with the
// paths laid over it and everything else kept clear of them. What makes a place itself is in lands/.

import type { LocationMap } from '../../../data/maps/types';
import { pathsOf, type Point } from '../../../run/campaignMap';
import { mulberry } from '../../run/MapRoad';
import { props as P, wear, type RoadLook } from '../../run/roadScenery';

export type Kit = typeof P;
type Circle = Point & { r: number };
/** Its foot's y, for what stands in front of what, and the drawing. */
export type Standing = readonly [number, string];

export interface AreaLand {
  look: RoadLook;
  /** Its ground, laid over the area before it; none wears the painting's colour. */
  ground?: string;
  /** Flat on the ground, under the paths. */
  under: (kit: Kit) => string[];
  /** Placed by hand. */
  standing: (kit: Kit) => Standing[];
  /** How many of each to strew about, and the room each keeps. */
  scatter: readonly { n: number; r: number; draw: (kit: Kit, x: number, y: number, rnd: () => number) => string }[];
  /** Ground no prop may stand on, past the spots and paths. */
  keepOff?: readonly Circle[];
}

export interface GateArt {
  /** Drawn from a foot at (60, 90) in a 120 by 100 box. */
  shut: string;
  open: string;
  /** How high its badge sits. */
  badge?: number;
}

export interface Land {
  areas: readonly AreaLand[];
  gates: Record<string, GateArt>;
  /** The gate that is a leaning trunk: it falls across the gap in its path. */
  trunk?: string;
  /** Spots with ground of their own, so none is drawn under them. */
  bare?: readonly string[];
  /** Paths drawn only so far, by gate id: past there it is water or a climb. */
  endsAt?: Record<string, number>;
}

const TRUNK_GAP = 34;
const line = (points: readonly Point[]) => (points.length > 1 ? `M${points.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L')}` : '');

export interface DrawnArea {
  top: number;
  height: number;
  svg: string;
}

export function drawArea(map: LocationMap, land: Land, area: number): DrawnArea {
  const { top } = map.areas[area - 1];
  const bottom = area === 1 ? map.bottom : map.areas[area - 2].top;
  const own = land.areas[area - 1];
  const rnd = mulberry(area * 7919 + map.dungeonId.length);
  wear(own.look);

  const paths = pathsOf(map).filter((p) => map.spots[p.from].area === area);
  const roads = paths
    .flatMap((p) => {
      if (p.gate && p.gate.id === land.trunk) return [p.points.filter((q) => q.y > p.barAt!.y + TRUNK_GAP), p.points.filter((q) => q.y < p.barAt!.y - TRUNK_GAP)];
      const end = p.gate && land.endsAt?.[p.gate.id];
      return [end ? p.points.slice(0, Math.round(p.points.length * end)) : p.points];
    })
    .map(line)
    .join('');
  const road = `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${roads}" stroke="${P.INK}" stroke-width="30"/><path d="${roads}" stroke="#f6e6bd" stroke-width="23"/><path d="${roads}" stroke="#e2c88c" stroke-width="4" stroke-dasharray="2 14"/></g>`;

  const here = Object.entries(map.spots).filter(([, s]) => s.area === area);
  const mounds = here
    .filter(([id, s]) => s.kind !== 'turn' && !land.bare?.includes(id))
    .map(([, s]) => `<ellipse cx="${s.x}" cy="${s.y + 4}" rx="${s.kind === 'boss' ? 104 : 58}" ry="${s.kind === 'boss' ? 38 : 22}" style="fill:${own.ground ?? 'var(--road-ground-light)'}" ${P.R()}/>${own.ground ? `<ellipse cx="${s.x}" cy="${s.y + 4}" rx="${s.kind === 'boss' ? 102 : 56}" ry="${s.kind === 'boss' ? 36 : 20}" fill="#fff" opacity="0.22"/>` : ''}`)
    .join('');

  // Paths of both areas are kept clear: the one that leaves this area starts in it.
  const taken: Circle[] = [
    ...Object.values(map.spots).map((s) => ({ x: s.x, y: s.y, r: s.kind === 'boss' ? 118 : s.kind === 'camp' ? 92 : s.kind === 'turn' ? 34 : 66 })),
    ...pathsOf(map).flatMap((p) => p.points.filter((_, i) => i % 3 === 0).map((q) => ({ ...q, r: 24 }))),
    ...pathsOf(map).flatMap((p) => (p.barAt ? [{ ...p.barAt, r: 46 }] : [])),
    ...Object.values(map.spots).flatMap((s) => (s.kind === 'rest' ? [{ x: s.x - 70, y: s.y - 14, r: 52 }] : [])),
    ...(own.keepOff ?? []),
  ];
  const clear = (x: number, y: number, r: number) => [0, 1.2, 2.4].every((h) => taken.every((t) => Math.hypot(t.x - x, t.y - (y - r * h)) > r + t.r));
  const standing: Standing[] = [...own.standing(P)];
  for (const { n, r, draw } of own.scatter) {
    for (let tries = 0, put = 0; tries < n * 30 && put < n; tries++) {
      const x = rnd() * map.width;
      const y = top + 40 + rnd() * (bottom - top - 50);
      if (!clear(x, y, r)) continue;
      taken.push({ x, y, r });
      standing.push([y, draw(P, x, y, rnd)]);
      put++;
    }
  }
  standing.sort((a, b) => a[0] - b[0]);
  const height = bottom - top;
  return { top, height, svg: `<svg width="${map.width}" height="${height}" viewBox="0 ${top} ${map.width} ${height}">${own.under(P).join('')}${road}${mounds}${standing.map((s) => s[1]).join('')}</svg>` };
}

/** An area's ground, its foot wandering over the end of the one before. */
export const groundOver = (map: { width: number }, foot: number, top: number, colour: string) => {
  const w = map.width;
  return `<path d="M0 ${top} H${w} V${foot + 14} C${w * 0.84} ${foot + 64} ${w * 0.74} ${foot} ${w * 0.62} ${foot + 26} S${w * 0.39} ${foot + 64} ${w * 0.28} ${foot + 20} S${w * 0.09} ${foot + 56} 0 ${foot + 14} Z" fill="${colour}"/>`;
};
