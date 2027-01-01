// Walking a Location's map (docs/exploration.md §5): what stands where, what bars a path, and the way
// between two spots. What the place remembers outlives a walk; beaten Doodles and a used campfire do not.

import { findTreasure } from './treasures';
import type { HeroDefinition, TypeId } from '../engine/content';
import type { CombatState, HeroLookup } from '../engine/state';
import type { LocationDefinition } from '../data/locations';
import type { Dungeon } from '../data/dungeons';
import { ELITE_AFFIXES } from '../data/eliteAffixes';
import { ITEM_CATALOG } from '../data/itemCatalog';
import { maps } from '../data/maps';
import type { LocationMap, MapGate, MapPath, MapSpot } from '../data/maps/types';
import {
  FIRST_ITEM_ID,
  goHome,
  isGuided,
  itemsOwned,
  KEEPER_PLACE,
  MID_ITEM_ACT,
  rankOf,
  rankOpen,
  rollBox,
  seeded,
  stopEncounter,
  type CampaignContent,
  type CampaignState,
  type Expedition,
  type FloorEncounter,
  type PlaceMemory,
  type Stop,
  type Walk,
} from './campaign';
import { lostHeroes, rankKey } from './campaignRescue';
import { levelOf, MAX_LEVEL } from './growth';
import { rosterEntryTypes } from './progression';
import { sableStep } from './sable';
import { createRunState, type RosterEntry } from './state';
import { mendRoster, recordWounds } from './wounds';

export interface Point {
  x: number;
  y: number;
}

export interface TracedPath extends MapPath {
  key: string;
  /** From `from` to `to`, a point every few pixels. */
  points: Point[];
  /** Where its gate stands. */
  barAt?: Point;
}

/** Paint a find pays, in fights' worth of its area. First-pass. */
export const FIND_PAINT_FIGHTS = 3;
/** How far over its area's hardest fight a hero left for a later visit stands, and the roadblock before them. First-pass. */
export const LATER_LEVELS = 6;

const POINT_GAP = 6;
const GATE_STOP = 58;
/** How far short of what stands at a spot the party stops. */
const STOP_SHORT: Partial<Record<MapSpot['kind'], number>> = { fight: 78, nest: 84, rescue: 78, boss: 132, find: 50 };
/** A spot this near a path walked has been seen in passing. */
const PASSING = 77;

const emptyMemory: PlaceMemory = { seen: [], walked: [], open: [], found: [], freed: [], tried: [] };

export const mapOf = (dungeonId: string): LocationMap | null => maps[dungeonId] ?? null;

const traced = new WeakMap<LocationMap, TracedPath[]>();

/** Every path as points, bowed off the straight line by its bend. */
export function pathsOf(map: LocationMap): TracedPath[] {
  const held = traced.get(map);
  if (held) return held;
  const paths = map.paths.map((path): TracedPath => {
    const a = map.spots[path.from];
    const b = map.spots[path.to];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const length = Math.hypot(dx, dy);
    const mid = { x: (a.x + b.x) / 2 - (dy / length) * path.bend * 2, y: (a.y + b.y) / 2 + (dx / length) * path.bend * 2 };
    const n = Math.ceil(length / POINT_GAP);
    const points = Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n;
      return { x: (1 - t) ** 2 * a.x + 2 * t * (1 - t) * mid.x + t * t * b.x, y: (1 - t) ** 2 * a.y + 2 * t * (1 - t) * mid.y + t * t * b.y };
    });
    return { ...path, key: `${path.from}>${path.to}`, points, ...(path.gate ? { barAt: points[Math.round(path.gate.at * n)] } : {}) };
  });
  traced.set(map, paths);
  return paths;
}

const gap = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const otherEnd = (path: MapPath, id: string) => (path.from === id ? path.to : path.from);
/** The path's points as walked out of `id`. */
const outOf = (path: TracedPath, id: string) => (path.from === id ? path.points : [...path.points].reverse());
/** The way from a spot to its area's camp or Guardian on foot, past no gate; just the spot where there is none. */
export function roadFrom(map: LocationMap, spotId: string, kind: 'boss' | 'camp'): Point[] {
  const { area, x, y } = map.spots[spotId];
  const roads = new Map<string, Point[]>([[spotId, [{ x, y }]]]);
  for (const [id, road] of roads) {
    if (map.spots[id].kind === kind) return road;
    for (const path of pathsOf(map)) {
      if (path.gate || (path.from !== id && path.to !== id)) continue;
      const next = otherEnd(path, id);
      if (map.spots[next].area === area && !roads.has(next)) roads.set(next, [...road, ...outOf(path, id).slice(1)]);
    }
  }
  return [{ x, y }];
}
const indexOf = (map: LocationMap, spotId: string) => Object.keys(map.spots).indexOf(spotId);

/** What the party knows of a place. One cleared as ranks before it had a map has its rescues spent and nothing seen. */
export function memoryOf(state: CampaignState, map: LocationMap): PlaceMemory {
  const held = state.maps[map.dungeonId];
  if (held) return held;
  const freed: string[] = [];
  map.areas.forEach((_, i) => {
    for (const type of state.rescues[rankKey(map.dungeonId, i + 1)] ?? []) {
      const spot = Object.entries(map.spots).find(([id, s]) => s.kind === 'rescue' && s.area === i + 1 && s.element === type && !freed.includes(id));
      if (spot) freed.push(spot[0]);
    }
  });
  return { ...emptyMemory, freed };
}

export const areaBeaten = (state: CampaignState, map: LocationMap, area: number) => (state.cleared[map.dungeonId] ?? 0) >= area;

function shuffledFor<T>(state: CampaignState, map: LocationMap, list: readonly T[], salt: number): T[] {
  const random = seeded(state.seed * 13 + [...map.dungeonId].reduce((sum, c) => sum * 31 + c.charCodeAt(0), 7) + salt);
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** The hero the ink holds at a spot: the same one on every walk, until they are freed here or anywhere else. */
export function heroAt(state: CampaignState, heroes: Record<string, HeroDefinition>, map: LocationMap, spotId: string): string | null {
  const { element } = map.spots[spotId];
  const freed = memoryOf(state, map).freed;
  if (!element || freed.includes(spotId)) return null;
  const lost = new Set(lostHeroes(state, heroes, element));
  const order = shuffledFor(state, map, Object.keys(heroes).filter((id) => heroes[id].types[0] === element).sort(), 0).filter((id) => lost.has(id));
  const waiting = Object.keys(map.spots).filter((id) => map.spots[id].kind === 'rescue' && map.spots[id].element === element && !freed.includes(id));
  return order[waiting.indexOf(spotId)] ?? null;
}

/** The item lying at a spot, of its own element or the place's. Null until a first Guardian falls and once the player holds every one: a box lies there instead. */
export function itemAt(state: CampaignState, dungeon: Dungeon, map: LocationMap, spotId: string): string | null {
  if (Object.keys(state.cleared).length === 0) return null;
  const owned = new Set([...itemsOwned(state), FIRST_ITEM_ID]);
  const { element } = map.spots[spotId];
  const { found } = memoryOf(state, map);
  const deep = (area: number) => rankOf(dungeon, area).act >= MID_ITEM_ACT;
  const mine = deep(map.spots[spotId].area);
  const local = shuffledFor(state, map, ITEM_CATALOG, 1).filter((item) => !!item.requiresType && (element ? [element] : dungeon.drops).includes(item.requiresType) && !owned.has(item.id));
  const tier = local.filter((item) => item.tier === (mine ? 'mid' : 'early'));
  const waiting = Object.keys(map.spots).filter((id) => map.spots[id].find === 'item' && map.spots[id].element === element && !found.includes(id) && deep(map.spots[id].area) === mine);
  return tier[waiting.indexOf(spotId)]?.id ?? null;
}

/** How often a walk meets a hero who ran from Sable. First-pass. */
export const RUNAWAY_CHANCE = 0.15;

/** Where one of them stands this walk, in place of an area's plain Doodles or, once it is beaten, of a nest's. */
export function runawayAt(state: CampaignState, dungeon: Dungeon, map: LocationMap): { spotId: string; heroId: string } | null {
  const walk = state.expedition;
  if (!walk?.walk || state.sable.length === 0 || sableStep(state) === 'take') return null;
  const random = seeded(walk.seed + 97);
  if (random() >= RUNAWAY_CHANCE) return null;
  const kind = areaBeaten(state, map, walk.rank) ? 'nest' : 'fight';
  const spots = Object.keys(map.spots).filter((id) => {
    const s = map.spots[id];
    return s.area === walk.rank && s.kind === kind && !s.tough && !s.goal && !isKeeper(state, dungeon, s);
  });
  const spotId = spots[Math.floor(random() * spots.length)];
  const heroId = state.sable[Math.floor(random() * state.sable.length)];
  return spotId && !walk.walk.beaten.includes(spotId) ? { spotId, heroId } : null;
}

const isKeeper = (state: CampaignState, dungeon: Dungeon, spot: MapSpot) => !!spot.keeper && !state.shopkeeper && dungeon.id === state.order[KEEPER_PLACE];

/** What a spot holds, as a stop on the trail would. Null where nothing can be taken. */
export function stopAt(state: CampaignState, heroes: Record<string, HeroDefinition>, dungeon: Dungeon, map: LocationMap, spotId: string): Stop | null {
  const spot = map.spots[spotId];
  const affix = () => ELITE_AFFIXES[Math.floor(seeded((state.expedition?.seed ?? 0) + indexOf(map, spotId) * 19)() * ELITE_AFFIXES.length)].id;
  const runaway = runawayAt(state, dungeon, map);
  if (runaway?.spotId === spotId) return { kind: 'rescue', heroId: runaway.heroId, affixId: affix(), runaway: true };
  switch (spot.kind) {
    case 'fight':
      return spot.tough ? { kind: 'elite', affixId: affix() } : { kind: 'fight', ...(isKeeper(state, dungeon, spot) ? { keeper: true } : spot.goal ? { goal: spot.goal } : {}) };
    case 'nest':
      return { kind: 'fight' };
    case 'boss':
      return { kind: 'boss' };
    case 'rest':
      return { kind: 'rest' };
    case 'rescue': {
      const heroId = heroAt(state, heroes, map, spotId);
      return heroId ? { kind: 'rescue', heroId, ...(isGuided(state) ? {} : { affixId: affix() }) } : null;
    }
    case 'find': {
      const itemId = spot.find === 'item' ? itemAt(state, dungeon, map, spotId) : null;
      return itemId ? { kind: 'item', itemId } : { kind: 'box' };
    }
    default:
      return null;
  }
}

const fightClear = (state: CampaignState, map: LocationMap, spotId: string) => areaBeaten(state, map, map.spots[spotId].area) || !!state.expedition?.walk?.beaten.includes(spotId);

/** Nothing at the spot stands in the way: it was never there, is beaten, or is gone for good. */
export function isClear(state: CampaignState, heroes: Record<string, HeroDefinition>, map: LocationMap, spotId: string): boolean {
  const spot = map.spots[spotId];
  if (spot.kind === 'fight') return fightClear(state, map, spotId);
  if (spot.kind === 'boss') return areaBeaten(state, map, spot.area);
  if (spot.kind === 'rescue') return heroAt(state, heroes, map, spotId) === null;
  if (spot.kind === 'find') return memoryOf(state, map).found.includes(spotId);
  return true;
}

/** A nest wakes once its area's Guardian has fallen and the Doodles stop coming back on their own. */
export const nestAwake = (state: CampaignState, map: LocationMap, spotId: string) => map.spots[spotId].kind === 'nest' && areaBeaten(state, map, map.spots[spotId].area);

export function gateShut(state: CampaignState, dungeon: Dungeon, map: LocationMap, gate: MapGate): boolean {
  return gate.area ? !rankOpen(state, dungeon, gate.area) : !memoryOf(state, map).open.includes(gate.id);
}

const laterLevel = (fightLevels: readonly number[]) => Math.min(MAX_LEVEL, fightLevels[fightLevels.length - 1] + LATER_LEVELS);

/** The level printed on a gate; null asks for none. */
export function gateLevel(dungeon: Dungeon, map: LocationMap, path: MapPath): number | null {
  const { area, later } = map.spots[path.to];
  const { fightLevels } = rankOf(dungeon, area);
  if (later) return laterLevel(fightLevels);
  const step = path.gate?.step;
  return step === undefined ? null : fightLevels[step];
}

/** The strongest hero owned of an element, in the party or not. */
export function strongest(state: CampaignState, heroes: Record<string, HeroDefinition>, type: TypeId): RosterEntry | null {
  const of = state.roster.filter((e) => rosterEntryTypes(heroes[e.heroId], e).includes(type));
  return of.reduce<RosterEntry | null>((best, e) => (best && levelOf(best) >= levelOf(e) ? best : e), null);
}

/** Who can open a gate now. */
export function openerFor(state: CampaignState, heroes: Record<string, HeroDefinition>, dungeon: Dungeon, map: LocationMap, path: MapPath): RosterEntry | null {
  const { gate } = path;
  if (!gate || gate.area) return null;
  const best = gate.needs ? strongest(state, heroes, gate.needs) : null;
  return best && levelOf(best) >= (gateLevel(dungeon, map, path) ?? 0) ? best : null;
}

export interface WalkPlan {
  /** Every point walked, and whether that ground was known. */
  points: (Point & { known: boolean })[];
  at: string;
  toward: Walk['toward'];
  /** Paths walked from end to end. */
  walked: string[];
}

interface Leg {
  path: TracedPath;
  from: string;
}

/** What going past a foe adds to a way, in points. */
const FOE_COST = 5000;
/** More than every fight on a map together: a gate nobody can open is only walked to when there is no other way. */
const SHUT_COST = FOE_COST * 1000;

/** The cheapest legs from the party to every seen spot, past what bars the way only when there is no other. */
function legsFrom(state: CampaignState, heroes: Record<string, HeroDefinition>, dungeon: Dungeon, map: LocationMap, start: string, target: string | null): (to: string) => { legs: Leg[]; cost: number } | null {
  const seen = new Set(memoryOf(state, map).seen);
  const cost: Record<string, number> = { [start]: 0 };
  const prev: Record<string, Leg> = {};
  const left = new Set(Object.keys(map.spots));
  while (left.size > 0) {
    const id = [...left].reduce((a, b) => ((cost[a] ?? Infinity) <= (cost[b] ?? Infinity) ? a : b));
    left.delete(id);
    if (cost[id] === undefined) break;
    for (const path of pathsOf(map)) {
      if (path.from !== id && path.to !== id) continue;
      const next = otherEnd(path, id);
      if (!seen.has(next)) continue;
      const barred = path.gate && gateShut(state, dungeon, map, path.gate) && !openerFor(state, heroes, dungeon, map, path);
      const total = cost[id] + path.points.length + (barred ? SHUT_COST : 0) + (next !== target && !isClear(state, heroes, map, next) ? FOE_COST : 0);
      if (total < (cost[next] ?? Infinity)) {
        cost[next] = total;
        prev[next] = { path, from: id };
      }
    }
  }
  return (to) => {
    if (cost[to] === undefined) return null;
    const legs: Leg[] = [];
    for (let id = to; prev[id]; id = prev[id].from) legs.unshift(prev[id]);
    return { legs, cost: cost[to] };
  };
}

/** The walk to a spot, or to a gate itself: it stops short at the first thing that stands in the way. Null when there is nowhere to go. */
export function planWalk(state: CampaignState, heroes: Record<string, HeroDefinition>, dungeon: Dungeon, map: LocationMap, target: { spot: string } | { gate: string }): WalkPlan | null {
  const walk = state.expedition!.walk!;
  const known = new Set(memoryOf(state, map).walked);
  const wayTo = legsFrom(state, heroes, dungeon, map, walk.at, 'spot' in target ? target.spot : null);
  let legs: Leg[];
  if ('spot' in target) {
    const found = wayTo(target.spot);
    if (!found) return null;
    legs = found.legs;
  } else {
    const path = pathsOf(map).find((p) => p.gate?.id === target.gate)!;
    const sides = [path.from, path.to].flatMap((id) => {
      const way = wayTo(id);
      return way ? [{ id, ...way }] : [];
    });
    if (sides.length === 0) return null;
    const near = sides.sort((a, b) => a.cost - b.cost)[0];
    // Reached through its own far end, the gate is still met from this side.
    legs = near.legs.some((leg) => leg.path === path) ? near.legs : [...near.legs, { path, from: near.id }];
  }

  const points: WalkPlan['points'] = [];
  const walked: string[] = [];
  const standing = walk.toward && pathsOf(map).find((p) => p.key === walk.toward!.path);
  let skip = 0;
  if (standing) {
    if (legs[0]?.path === standing) skip = walk.toward!.step + 1;
    else points.push(...outOf(standing, walk.at).slice(0, walk.toward!.step).reverse().map((p) => ({ ...p, known: true })));
  }
  let at = walk.at;
  for (const { path, from } of legs) {
    const run = outOf(path, from);
    const next = otherEnd(path, from);
    const spot = map.spots[next];
    let stop = run.length - 1;
    if (path.gate && gateShut(state, dungeon, map, path.gate)) stop = run.findIndex((p) => gap(p, path.barAt!) < (path.gate!.stop ?? GATE_STOP));
    else if (!isClear(state, heroes, map, next) || nestAwake(state, map, next)) stop = run.findIndex((p) => gap(p, spot) < (STOP_SHORT[spot.kind] ?? 0));
    points.push(...run.slice(skip, stop + 1).map((p) => ({ ...p, known: known.has(path.key) })));
    skip = 0;
    if (stop < run.length - 1) return points.length === 0 ? null : { points, at, toward: { path: path.key, step: stop }, walked };
    walked.push(path.key);
    at = next;
  }
  return points.length === 0 ? null : { points, at, toward: null, walked };
}

const together = (held: readonly string[], more: readonly string[]) => [...new Set([...held, ...more])];

/** Spots nothing can be made out of until what hides them is open. */
export function hiddenSpots(state: CampaignState, dungeon: Dungeon, map: LocationMap): Set<string> {
  return new Set(pathsOf(map).filter((p) => p.gate?.hides && gateShut(state, dungeon, map, p.gate)).map((p) => p.to));
}

/** What can be made out from a spot: everywhere a path leads, but not past what hides it. */
function inSight(state: CampaignState, dungeon: Dungeon, map: LocationMap, spotId: string): string[] {
  return pathsOf(map)
    .filter((p) => (p.from === spotId || p.to === spotId) && !(p.gate?.hides && gateShut(state, dungeon, map, p.gate)))
    .map((p) => otherEnd(p, spotId));
}

const withMemory = (state: CampaignState, map: LocationMap, change: Partial<PlaceMemory>): CampaignState => ({ ...state, maps: { ...state.maps, [map.dungeonId]: { ...memoryOf(state, map), ...change } } });
const withWalk = (state: CampaignState, change: Partial<Walk>): CampaignState => ({ ...state, expedition: { ...state.expedition!, walk: { ...state.expedition!.walk!, ...change } } });

/** The party there, the ground it crossed known, and everything in sight of it seen. The area it stands in sets the pay. */
export function arrive(state: CampaignState, dungeon: Dungeon, map: LocationMap, plan: Pick<WalkPlan, 'at' | 'toward' | 'walked'>): CampaignState {
  const memory = memoryOf(state, map);
  const facing = plan.toward && pathsOf(map).find((p) => p.key === plan.toward!.path)!;
  const barred = facing?.gate && gateShut(state, dungeon, map, facing.gate) ? facing.gate : null;
  const ahead = facing && !barred ? otherEnd(facing, plan.at) : null;
  const crossed = pathsOf(map).filter((p) => plan.walked.includes(p.key));
  const passed = Object.keys(map.spots).filter((id) => crossed.some((p) => p.points.some((at) => gap(at, map.spots[id]) < PASSING)));
  const next = withMemory(state, map, {
    walked: together(memory.walked, plan.walked),
    seen: together(memory.seen, [plan.at, ...passed, ...(ahead ? [ahead] : []), ...(plan.toward ? [] : inSight(state, dungeon, map, plan.at))]),
    tried: barred ? together(memory.tried, [barred.id]) : memory.tried,
  });
  const area = map.spots[ahead ?? plan.at].area;
  return withWalk({ ...next, expedition: { ...next.expedition!, rank: area } }, { at: plan.at, toward: plan.toward });
}

/** What the party has stopped in front of. */
export function facing(state: CampaignState, dungeon: Dungeon, map: LocationMap): { path: TracedPath; gate: MapGate | null; spotId: string } | null {
  const walk = state.expedition?.walk;
  const path = walk?.toward ? pathsOf(map).find((p) => p.key === walk.toward!.path) : undefined;
  if (!walk || !path) return null;
  return { path, gate: path.gate && gateShut(state, dungeon, map, path.gate) ? path.gate : null, spotId: otherEnd(path, walk.at) };
}

/** Where the party stands. */
export function standing(state: CampaignState, map: LocationMap): Point {
  const walk = state.expedition!.walk!;
  const path = walk.toward && pathsOf(map).find((p) => p.key === walk.toward!.path);
  const at = map.spots[walk.at];
  return path ? outOf(path, walk.at)[walk.toward!.step] : { x: at.x, y: at.y };
}

/** Out from an area's own camp, everyone mended. */
export function startWalk(state: CampaignState, dungeon: Dungeon, map: LocationMap, area: number): CampaignState {
  const camp = Object.keys(map.spots).find((id) => map.spots[id].kind === 'camp' && map.spots[id].area === area);
  if (!camp || state.party.length === 0 || !rankOpen(state, dungeon, area)) return state;
  const roster = mendRoster({ ...createRunState(), roster: state.roster }).roster;
  const seed = (state.seed + state.expeditions * 7919 + area) >>> 0;
  const expedition: Expedition = { dungeonId: dungeon.id, rank: area, floor: 0, unsecuredPaint: 0, seed, stops: [], taken: [], walk: { at: camp, toward: null, beaten: [], rested: [] } };
  return arrive({ ...state, roster, expedition, expeditions: state.expeditions + 1 }, dungeon, map, { at: camp, toward: null, walked: [] });
}

/** Home by choice: the Paint carried is banked. */
export function leaveWalk(state: CampaignState): CampaignState {
  return goHome({ ...state, paint: state.paint + (state.expedition?.unsecuredPaint ?? 0) });
}

export function openGate(state: CampaignState, map: LocationMap, gateId: string): CampaignState {
  return withMemory(state, map, { open: together(memoryOf(state, map).open, [gateId]) });
}

/** Back from a goal missed: still in front of it, with whatever the fight cost. */
export function fallBack(state: CampaignState, combat: CombatState, heroes: HeroLookup): CampaignState {
  return { ...state, roster: recordWounds({ ...createRunState(), roster: state.roster }, combat, 'A', heroes).roster };
}

/** A campfire mends everyone, once a walk. */
export function restAt(state: CampaignState, spotId: string): CampaignState {
  const roster = mendRoster({ ...createRunState(), roster: state.roster }).roster;
  return withWalk({ ...state, roster }, { rested: together(state.expedition!.walk!.rested, [spotId]) });
}

export interface Found {
  state: CampaignState;
  itemId?: string;
  essence?: Record<string, number>;
  paint?: number;
  treasureId?: string;
}

/** Whatever lies at a spot, taken and safe at once; a lookout shows the rest of its area too. */
export function takeFind(state: CampaignState, heroes: Record<string, HeroDefinition>, dungeon: Dungeon, map: LocationMap, spotId: string): Found {
  const spot = map.spots[spotId];
  const memory = memoryOf(state, map);
  const rank = rankOf(dungeon, spot.area);
  const hidden = hiddenSpots(state, dungeon, map);
  const view = spot.lookout ? Object.keys(map.spots).filter((id) => map.spots[id].area === spot.area && !hidden.has(id)) : [];
  const next = withMemory(state, map, { found: together(memory.found, [spotId]), seen: together(memory.seen, view) });
  if (spot.treasure) return { state: findTreasure(next, heroes, spot.treasure), treasureId: spot.treasure };
  if (spot.find === 'paint') {
    const paint = rank.paintPerFight * FIND_PAINT_FIGHTS;
    return { state: { ...next, paint: next.paint + paint }, paint };
  }
  const itemId = stopAt(state, heroes, dungeon, map, spotId)?.itemId;
  if (itemId) return { state: { ...next, items: [...next.items, itemId] }, itemId };
  const essence = rollBox(state.seed * 31 + indexOf(map, spotId) * 13, rank.essencePerFoe);
  const held = { ...next.essence };
  for (const [type, n] of Object.entries(essence)) held[type] = (held[type] ?? 0) + n;
  return { state: { ...next, essence: held }, essence };
}

/** The fight at a spot, drawn anew each walk. */
export function spotEncounter(state: CampaignState, content: CampaignContent, dungeon: Dungeon, location: LocationDefinition, enemies: HeroLookup, map: LocationMap, spotId: string): FloorEncounter | null {
  const spot = map.spots[spotId];
  const stop = stopAt(state, content.heroes, dungeon, map, spotId);
  if (!stop || !['fight', 'elite', 'rescue', 'boss'].includes(stop.kind)) return null;
  const rank = rankOf(dungeon, spot.area);
  const index = indexOf(map, spotId);
  const level = spot.later ? laterLevel(rank.fightLevels) : rank.fightLevels[Math.min(spot.step ?? 0, rank.fightLevels.length - 1)];
  const fight = stopEncounter(state, content, dungeon, location, enemies, { stop, rank, level, seed: state.expedition!.seed * 31 + index * 7 });
  return { ...fight, spot: { id: spotId, index, stop, level, returns: spot.kind === 'nest' } };
}

/** The stop the party stands in front of; null at a gate, or with nothing ahead. */
export function stopAhead(state: CampaignState, heroes: Record<string, HeroDefinition>, dungeon: Dungeon): Stop | null {
  const map = mapOf(dungeon.id);
  const ahead = map && facing(state, dungeon, map);
  return ahead && !ahead.gate && !isClear(state, heroes, map, ahead.spotId) ? stopAt(state, heroes, dungeon, map, ahead.spotId) : null;
}

/** The guided walk's first fight: on the only path out of camp, until the party has once got past it. */
export function isFirstFight(state: CampaignState, map: LocationMap, spotId: string): boolean {
  if (!isGuided(state) || map.spots[spotId].kind !== 'fight') return false;
  const way = pathsOf(map).find((p) => map.spots[p.from].kind === 'camp' && p.to === spotId);
  return !!way && !memoryOf(state, map).walked.includes(way.key);
}

/** The keeper's spot, while the party stands in front of it. */
export function keeperAhead(state: CampaignState, dungeon: Dungeon): boolean {
  const map = mapOf(dungeon.id);
  const ahead = map && facing(state, dungeon, map);
  return !!ahead && !ahead.gate && isKeeper(state, dungeon, map.spots[ahead.spotId]) && !fightClear(state, map, ahead.spotId);
}

/** How much an area has given up for good, and how much is still out there. */
export function findTally(state: CampaignState, map: LocationMap, area: number): { found: number; left: number } {
  const finds = Object.keys(map.spots).filter((id) => map.spots[id].area === area && map.spots[id].kind === 'find');
  const found = finds.filter((id) => memoryOf(state, map).found.includes(id)).length;
  return { found, left: finds.length - found };
}

/** Every roadblock the party has stood at and left shut, with the hero it asks for and whether one is ready. */
export function knownGates(state: CampaignState, heroes: Record<string, HeroDefinition>, dungeon: Dungeon, map: LocationMap): { id: string; name: string; area: number; needs: TypeId; level: number | null; can: boolean }[] {
  const memory = memoryOf(state, map);
  return pathsOf(map).flatMap((path) =>
    path.gate?.needs && memory.tried.includes(path.gate.id) && !memory.open.includes(path.gate.id)
      ? [{ id: path.gate.id, name: path.gate.name, area: map.spots[path.from].area, needs: path.gate.needs, level: gateLevel(dungeon, map, path), can: !!openerFor(state, heroes, dungeon, map, path) }]
      : []
  );
}

/** Gates the party has stood at and could not open that it can now: worth a word the moment a level makes it so. */
export function newlyOpenable(before: CampaignState, after: CampaignState, heroes: Record<string, HeroDefinition>, dungeon: Dungeon, map: LocationMap): { path: TracedPath; hero: RosterEntry }[] {
  const memory = memoryOf(after, map);
  return pathsOf(map).flatMap((path) => {
    if (!path.gate?.needs || !memory.tried.includes(path.gate.id) || memory.open.includes(path.gate.id)) return [];
    const hero = openerFor(after, heroes, dungeon, map, path);
    return hero && !openerFor(before, heroes, dungeon, map, path) ? [{ path, hero }] : [];
  });
}
