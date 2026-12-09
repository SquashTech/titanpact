// One node, one encounter (docs/run-loop.md). The single place a map node is turned into who
// stands on the other side of the field — App.tsx, the sim and the map's own typing preview all
// call it, so the tile cannot promise a fight the node does not deliver.
//
// DETERMINISTIC by design (2026-09-13, Titanspawn overhaul phase 3): the seed is derived from the
// map's seed and the node's id, never rolled fresh, so the preview a tile shows and the fight the
// tap starts are the same draw. Nothing new is stored on the node for it.

import type { HeroLookup } from '../engine/state';
import type { HeroDefinition, TypeId } from '../engine/content';
import { createRng, nextFloat } from '../engine/rng/seededRng';
import type { LocationDefinition } from '../data/locations';
import { encountersBeforeRow, type MapNode, type MapNodeType, type RunMap } from './map';
import { heldEntries, type RunState } from './state';
import type { ProgressionTable } from './progression';
import { rosterEntryTypes } from './progression';
import { championGradeFor, encounterScaling, encounterHeroCountOverride, eliteExtraEnemiesFor, championLoadoutFor, guardianEscortCount, HERO_FIGHT_ENEMIES } from './difficulty';
import { appendFinalEnemy, generateEncounter, type Encounter, type EncounterNodeType } from './enemyGen';
import { locationBias } from './locations';
import { guardiansWake, isGathering, isLongWinter, wardensHold, wokenChampion, wokenChampionMark, wokenEscortCount } from './cycles';
import { castEscortWarband, castHeroWarband, forceWarbandMoves, learnableIn } from './warbands';
import { TITANS_WARD_ID } from '../data/passives';
import { doodleEncounterFor, guardianEscortPool, hallwayEncounter, mobEncounter, withSpawnBodies } from './spawn';
import type { DoodleEncounterDefinition } from '../data/doodleEncounters';
import { appendWarden, buildWarden, wardenAt, type Warden } from './wardens';
import { dressElite, rollEliteDressing, type EliteDressing } from './eliteAffixes';

export type EncounterMapNodeType = 'fight' | 'skirmish' | 'battle' | 'elite' | 'boss';

export function isEncounterNodeType(type: MapNodeType): type is EncounterMapNodeType {
  return type === 'fight' || type === 'skirmish' || type === 'battle' || type === 'elite' || type === 'boss';
}

/** FNV-1a over the id, folded into the map seed. `salt` is the fork's re-roll (below). */
export function encounterSeedFor(map: RunMap, nodeId: string, salt = 0): number {
  let h = 0x811c9dc5 ^ map.seed;
  for (let i = 0; i < nodeId.length; i++) {
    h ^= nodeId.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  h = (h + salt * 0x9e3779b1) >>> 0;
  // One draw, so a seed that happens to be 0 or tiny is as well-mixed as any other.
  return Math.floor(nextFloat(createRng(h)).value * 0x7fffffff);
}

export interface EncounterContext {
  run: RunState;
  location: LocationDefinition;
  /** The run's deck (run/deck.ts `encounterPools`): the Location's bias reads it. */
  heroes: HeroLookup;
  /** The rest of the catalog, drawn beside the deck (docs/collection.md §3). */
  strangers?: HeroLookup;
  /** Every combatant, for reading a drawn squad's types — `allCombatants`. */
  allCombatants: HeroLookup;
  /** The authored enemies, for the Guardian's champion. */
  enemies: HeroLookup;
  progression: ProgressionTable;
  /** The account's Wardens (run/wardens.ts); from Cycle II the one holding this seal joins its Guardian. */
  wardens?: readonly Warden[];
}

/** `skirmish` and `battle` are mechanically plain `fight` encounters. */
export function encounterKindOf(type: EncounterMapNodeType): EncounterNodeType {
  return type === 'skirmish' || type === 'battle' ? 'fight' : type;
}

/**
 * The bodies a hero-pool node fields, drawn at `seed`. Split from `nodeEncounter` so the fork
 * can compare two draws before committing to one.
 */
function heroPoolEncounter(node: MapNode, type: EncounterMapNodeType, ctx: EncounterContext, seed: number, fieldsHeld = false): Encounter {
  const { run, location, heroes, strangers, enemies, progression } = ctx;
  const encounterKind = encounterKindOf(type);
  // Act 1's Skirmish is a deliberately lighter 2v2.
  const actOneSkirmish = encounterKind === 'fight' && run.actNumber <= 1;
  const scaling = encounterScaling(type, run.actNumber, encountersBeforeRow(node.row));
  // A Guardian's escorts are the act's tier of the Location's spawn.
  const pool = type === 'boss' ? guardianEscortPool(location, run.actNumber) : heroes;
  // A hero the player holds stands on the other side only in a hero fight, where its copy is the pay.
  const excludeHeroIds = fieldsHeld ? [] : heldEntries(run).map((r) => r.heroId);
  // From Cycle II the Guardians wake (run/cycles.ts): the escorts climb with the act, the champion wears its Mark.
  const woken = type === 'boss' && guardiansWake(run);
  const standardCount = encounterKind === 'boss' ? (woken ? wokenEscortCount(run.actNumber) : guardianEscortCount(run.actNumber)) : HERO_FIGHT_ENEMIES;
  // The enemy count is capped at the roster.
  const heroCountOverride =
    type === 'fight' || actOneSkirmish ? 2 : encounterHeroCountOverride(type, run.actNumber, run.roster.length, standardCount);
  const heroCount = (heroCountOverride ?? standardCount) + (type === 'elite' ? eliteExtraEnemiesFor(run.actNumber) : 0);
  // Location affinity bias applies to the recruitable pool only (docs/locations.md §2).
  const bias = pool === heroes ? locationBias(location, heroes, heroCount) : undefined;
  // A Gathering's hero fight is cast around a warband from the deck (run/warbands.ts); the rest is drawn as ever.
  const heroWarband =
    pool === heroes && isGathering(run) ? castHeroWarband(seed, Object.keys(heroes).filter((id) => !excludeHeroIds.includes(id)), heroCount, learnableIn(heroes, progression)) : null;
  let encounter = generateEncounter(encounterKind, seed, pool, {
    forcedHeroIds: heroWarband ? [...heroWarband.cast.keys()] : undefined,
    heroCount,
    bias,
    excludeHeroIds,
    scaling,
    // A spawn has no progression data; only the hero pool cashes a level in.
    progression: pool === heroes ? progression : undefined,
    strangers: pool === heroes ? strangers : undefined,
  });
  if (type === 'boss') encounter = withSpawnBodies(encounter, run.actNumber);
  // The Location's held-back champion arrives benched, so the first enemy KO brings him in.
  const finalEnemyId = type === 'boss' ? location.guardianFinalEnemyId : null;
  if (finalEnemyId && enemies[finalEnemyId]) {
    const champion = woken ? wokenChampion(enemies[finalEnemyId]) : grownOnActGrade(enemies[finalEnemyId], run.actNumber);
    encounter = appendFinalEnemy(encounter, finalEnemyId, { ...enemies, [finalEnemyId]: champion }, encounterSeedFor(ctx.run.map!, `${node.id}:champion`), scaling, championLoadoutFor('boss', run.actNumber));
    const mark = woken ? wokenChampionMark(enemies[finalEnemyId]) : null;
    if (mark) encounter = grantPassive(encounter, finalEnemyId, mark);
    // A Long Winter wards the champion while its company stands — the Herald's rule (docs/cycles.md §3).
    if (isLongWinter(run)) encounter = grantPassive(encounter, finalEnemyId, TITANS_WARD_ID);
  }
  if (heroWarband) encounter = forceWarbandMoves(encounter, heroWarband.cast);
  // A Gathering's Guardian fields its escorts as one engine: a warband fitted to the bodies drawn.
  if (type === 'boss' && isGathering(run)) {
    const escorts = encounter.run.roster.map((r) => r.rosterId).filter((id) => id !== finalEnemyId);
    const escortWarband = castEscortWarband(encounterSeedFor(ctx.run.map!, `${node.id}:warband`), escorts, learnableIn(pool, progression));
    if (escortWarband) encounter = forceWarbandMoves(encounter, escortWarband.cast);
  }
  // From Cycle II the seal's Warden stands beside its beast, an extra body (docs/cycles.md §2).
  const warden = type === 'boss' && wardensHold(run) ? wardenAt(ctx.wardens, location.id) : null;
  if (warden) {
    const entry = buildWarden(warden, ctx.allCombatants, progression, {
      level: scaling.level,
      mastery: scaling.mastery,
      actNumber: run.actNumber,
      seed: encounterSeedFor(ctx.run.map!, `${node.id}:warden`),
    });
    if (entry) encounter = appendWarden(encounter, entry);
  }
  return encounter;
}

/** The champion on its act's grade (difficulty.ts CHAMPION_GRADE_BY_ACT) — its own E grades until Act 4. */
function grownOnActGrade(definition: HeroDefinition, actNumber: number): HeroDefinition {
  const grade = championGradeFor(actNumber);
  if (grade === 'E') return definition;
  const growthGrades = Object.fromEntries(Object.keys(definition.growthGrades ?? {}).map((stat) => [stat, grade])) as HeroDefinition['growthGrades'];
  return { ...definition, growthGrades };
}

/** One passive onto one enemy, beside whatever it already holds. */
function grantPassive(encounter: Encounter, rosterId: string, passiveId: string): Encounter {
  const roster = encounter.run.roster.map((entry) => (entry.rosterId === rosterId ? { ...entry, bonusPassiveGrants: [...entry.bonusPassiveGrants, passiveId] } : entry));
  return { ...encounter, run: { ...encounter.run, roster } };
}

/** A woken champion wears its Mark and takes the second lead slot from round one; the escort it displaces waits on the bench. */
function wakeChampion(encounter: Encounter, championId: string, markId: string | null): Encounter {
  const roster = markId
    ? encounter.run.roster.map((entry) => (entry.rosterId === championId ? { ...entry, bonusPassiveGrants: [...entry.bonusPassiveGrants, markId] } : entry))
    : encounter.run.roster;
  const { activeIds, benchIds } = encounter.squad;
  const displaced = activeIds[1];
  const squad = {
    ...encounter.squad,
    activeIds: [activeIds[0], championId] as typeof activeIds,
    benchIds: [...benchIds.filter((id) => id !== championId), ...(displaced ? [displaced] : [])],
  };
  return { run: { ...encounter.run, roster }, squad };
}

/** The types the enemy side shows, in field order (active first), each hero's effective types deduped. */
export function scoutedTypes(encounter: Encounter, combatants: HeroLookup): TypeId[] {
  const order = [...encounter.squad.activeIds.filter((id): id is string => id !== null), ...encounter.squad.benchIds];
  const seen = new Set<TypeId>();
  for (const rosterId of order) {
    const entry = encounter.run.roster.find((r) => r.rosterId === rosterId);
    const hero = entry && combatants[entry.heroId];
    if (!entry || !hero) continue;
    for (const type of rosterEntryTypes(hero, entry)) seen.add(type);
  }
  return [...seen];
}

/** Each enemy's own typing, leads first then the bench — what the map's preview card sets the roster against. */
export function scoutedParty(encounter: Encounter, combatants: HeroLookup): (readonly TypeId[])[] {
  const order = [...encounter.squad.activeIds.filter((id): id is string => id !== null), ...encounter.squad.benchIds];
  return order.flatMap((rosterId) => {
    const entry = encounter.run.roster.find((r) => r.rosterId === rosterId);
    const hero = entry && combatants[entry.heroId];
    return entry && hero ? [rosterEntryTypes(hero, entry)] : [];
  });
}

/** The fork's other option: the `elite` on the same row as a `skirmish`, or null off the fork. */
function forkPartner(map: RunMap, node: MapNode): MapNode | null {
  if (node.type !== 'skirmish') return null;
  const partnerId = map.rows[node.row]?.find((id) => map.nodes[id]?.type === 'elite');
  return partnerId ? map.nodes[partnerId] : null;
}

/** Bounded: the pool is 42 heroes over 14 types, so two identical type sets in a row are rare and eight tries is generous. */
const FORK_REROLLS = 8;

// --- Hero fights (docs/seats-and-copies.md §2.1) ---

/** How many enemy types a hero fight's tile offers. */
export const HERO_FIGHT_TYPE_COUNT = 3;

/** Heroes of `type` a hero fight can field: any whose typing holds it — the player's own included, since a copy of a held hero is how it evolves. */
function poolOfType<T extends HeroLookup | undefined>(pool: T, type: TypeId): T {
  if (!pool) return pool;
  return Object.fromEntries(Object.entries(pool).filter(([, hero]) => hero.types.includes(type))) as T;
}

/**
 * The types a hero fight offers, in chart order and fixed by the map: one the player fields, one
 * of the Location's, the rest from any type with two heroes to field.
 */
export function heroFightTypes(node: MapNode, ctx: Pick<EncounterContext, 'run' | 'location' | 'heroes' | 'strangers'>, chart: readonly TypeId[]): TypeId[] {
  const { run, location } = ctx;
  const catalog = { ...(ctx.strangers ?? {}), ...ctx.heroes };
  const open = chart.filter((type) => Object.keys(poolOfType(catalog, type)).length >= 2);
  // Seeded off the row's first tile, so every tile of a row reads the same offer.
  let state = createRng(encounterSeedFor(run.map!, `r${node.row}-c0:types`));
  const draw = (from: TypeId[]): TypeId | null => {
    if (from.length === 0) return null;
    const { value, nextState } = nextFloat(state);
    state = nextState;
    return from[Math.floor(value * from.length)];
  };
  const fielded = new Set(run.roster.flatMap((r) => (catalog[r.heroId] ? rosterEntryTypes(catalog[r.heroId], r) : [])));
  const picked: TypeId[] = [];
  const add = (type: TypeId | null) => type && !picked.includes(type) && picked.push(type);
  add(draw(open.filter((t) => fielded.has(t))));
  add(draw(open.filter((t) => (location.spawnTypes ?? []).includes(t) && !picked.includes(t))));
  while (picked.length < HERO_FIGHT_TYPE_COUNT) {
    const rest = open.filter((t) => !picked.includes(t));
    if (rest.length === 0) break;
    add(draw(rest));
  }
  return chart.filter((t) => picked.includes(t));
}

/** A hero fight tile's own type when its row lays one tile a type; null for an older save's lone tile, which asks on entering. */
export function heroFightTypeOf(node: MapNode, ctx: Pick<EncounterContext, 'run' | 'location' | 'heroes' | 'strangers'>, chart: readonly TypeId[]): TypeId | null {
  if (node.type !== 'skirmish') return null;
  const map = ctx.run.map!;
  if ((map.rows[node.row] ?? []).filter((id) => map.nodes[id]?.type === 'skirmish').length < 2) return null;
  const types = heroFightTypes(node, ctx, chart);
  return types.length > 0 ? types[node.col % types.length] : null;
}

/**
 * The encounter a node fields. A hero fight fields `pickedType`'s heroes; without one (an old
 * save's Skirmish, a preview) it draws as the fork did. The fork's Skirmish is drawn against its
 * Elite: the generator guarantees the two differ in at least one type, re-rolling until they do.
 */
/** Levels over the fight's own that each of the Inkmaster's reinforcements arrives at, in the order drawn. */
export const REINFORCEMENT_LEVEL_STEPS = [3, 6, 9] as const;

/**
 * The Inkmaster's reinforcements for a normal fight (engine/combat/inkmaster.ts): the Location's
 * own Doodles, a few levels up each, drawn off the map's seed. A Guardian fight takes none.
 */
export function reinforcementsFor(node: MapNode, ctx: EncounterContext): Encounter['squad']['reinforcements'] {
  const map = ctx.run.map!;
  const type = node.type as EncounterMapNodeType;
  const scaling = encounterScaling(type, ctx.run.actNumber, encountersBeforeRow(node.row));
  return REINFORCEMENT_LEVEL_STEPS.flatMap((step, k) => {
    const drawn = mobEncounter(ctx.location, ctx.run.actNumber, encounterSeedFor(map, `${node.id}:ink${k}`), { level: scaling.level + step, mastery: scaling.mastery }).run.roster[0];
    return drawn ? [{ ...drawn, rosterId: `ink${k + 1}-${drawn.heroId}` }] : [];
  });
}

export function nodeEncounter(node: MapNode, ctx: EncounterContext, pickedType?: TypeId): Encounter {
  const encounter = baseNodeEncounter(node, ctx, pickedType);
  if (node.type === 'boss') return encounter;
  return { ...encounter, squad: { ...encounter.squad, reinforcements: reinforcementsFor(node, ctx) } };
}

/** The authored encounter a hallway node fields, for its tap card; null for any other node, or a hallway with none. */
export function hallwayEncounterOf(node: MapNode, run: RunState, location: LocationDefinition): DoodleEncounterDefinition | null {
  if (node.type !== 'fight' && node.type !== 'battle') return null;
  return doodleEncounterFor(location, run.actNumber, encounterSeedFor(run.map!, node.id), encountersBeforeRow(node.row));
}

function baseNodeEncounter(node: MapNode, ctx: EncounterContext, pickedType?: TypeId): Encounter {
  const type = node.type;
  if (!isEncounterNodeType(type)) throw new Error(`${node.id} is a ${type} node, which fields no encounter`);
  const map = ctx.run.map!;
  const { location, run } = ctx;
  if (pickedType && type === 'skirmish') {
    const typed = { ...ctx, heroes: poolOfType(ctx.heroes, pickedType), strangers: poolOfType(ctx.strangers, pickedType) };
    return heroPoolEncounter(node, type, typed, encounterSeedFor(map, `${node.id}:${pickedType}`), true);
  }
  if (type === 'fight' || type === 'battle') {
    return hallwayEncounter(location, run.actNumber, encounterSeedFor(map, node.id), encountersBeforeRow(node.row), encounterScaling(type, run.actNumber, encountersBeforeRow(node.row)));
  }
  if (type === 'elite') {
    const encounter = heroPoolEncounter(node, type, ctx, encounterSeedFor(map, node.id));
    return dressElite(encounter, eliteDressingFor(map, node.id, run.actNumber, encounter, ctx.allCombatants), ctx.allCombatants);
  }
  const partner = forkPartner(map, node);
  if (!partner) return heroPoolEncounter(node, type, ctx, encounterSeedFor(map, node.id));

  const eliteTypes = new Set(scoutedTypes(heroPoolEncounter(partner, 'elite', ctx, encounterSeedFor(map, partner.id)), ctx.allCombatants));
  let encounter = heroPoolEncounter(node, type, ctx, encounterSeedFor(map, node.id));
  for (let salt = 1; salt <= FORK_REROLLS; salt++) {
    const types = scoutedTypes(encounter, ctx.allCombatants);
    if (types.length !== eliteTypes.size || types.some((t) => !eliteTypes.has(t))) break;
    encounter = heroPoolEncounter(node, type, ctx, encounterSeedFor(map, node.id, salt));
  }
  return encounter;
}

/** An Elite's affixes and opening field, off the map's seed and the types it fields — the tap card's read and the fight's. */
export function eliteDressingFor(map: RunMap, nodeId: string, actNumber: number, encounter: Encounter, combatants: HeroLookup): EliteDressing {
  return rollEliteDressing(encounterSeedFor(map, `${nodeId}:affixes`), actNumber, scoutedTypes(encounter, combatants));
}
