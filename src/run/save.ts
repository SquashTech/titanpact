// Run persistence: the save file's shape, and the validation a load has to pass.
//
// A run otherwise lives only in React state (src/app/App.tsx), so an OS-killed tab
// destroys one. This module is the pure half — encode, decode, validate. It imports
// no content and touches no storage; src/app/saveStorage.ts owns localStorage and
// feeds the real catalogs in through SaveContentIndex.
//
// Loading is deliberately ALL-OR-NOTHING. A save referencing content this build no
// longer ships (a removed move, a renamed relic) is rejected, never repaired: a run
// patched back to life keeps playing with stat grants that quietly vanished, and the
// player has no way to see that it happened. A refused save says so once and costs
// one run; a silently broken one poisons every fight after it.

import { patrons } from '../data/patrons';
import { CAPSTONE_TRUST, SEAT_COUNT, createPatronState, type PatronState } from './patrons';
import type { GrowthStatKey, PassiveId, StatKey, StatusId, TypeId } from '../engine/content';
import { STAT_ORDER } from '../engine/content';
import type { EquipmentLoadout } from './equipment';
import { MAX_SEAT_ITEMS } from './equipment';
import type { MapNode, MapNodeType, RunMap } from './map';
import { MAP_NODE_TYPES, generateMap } from './map';
import type { ProgressionTable } from './progression';
import type { BrokenSeal, RosterEntry, RunState } from './state';
import { FINALE_ACT, ROSTER_CAP, TOTAL_ACTS } from './state';
import { CONSUMABLE_HOLD_CAP, CONSUMABLE_KINDS, type ConsumablePurse } from './consumables';
import { MAX_XP, xpForLevel } from './growth';
import { MASTERY_CAP, MAX_COPIES, copiesForMastery } from './mastery';
import { GEM_ORDER, type Gem } from './gems';
import { curses } from '../data/curses';
import { spawnPosition } from '../data/titanspawn';

/**
 * Bump whenever a change to RunState or RunMap makes older files unreadable. Older versions
 * are refused, not migrated — the same all-or-nothing stance as the content checks below.
 * v2 (2026-09-04): RunState gained `encountersWon`.
 * v3 (2026-09-05): the finale act — RunState gained `brokenSeals`, TOTAL_ACTS went 5 -> 6,
 * and an itinerary gained its sixth entry. A v2 run would arrive at Act 6 with no ledger
 * to field and no location to stand in.
 * v4 (2026-09-05): the scripted first run — RunState gained `tutorial` and
 * `tutorialSeenBeatIds`. A v3 file has no way to say which half of Act 1 it is in.
 * v5 (2026-09-06): the item rework — equipment went from a weapon/armor/accessory
 * record to a flat held-item list, entries gained `bonusItemSlots`, and the three
 * slot-cache node types became `forgeReward`. Nothing in a v4 file survives that.
 * v6 (2026-09-07): the family rework — all 106 hand-authored item ids were replaced by
 * composite `family.tier[.enchant]` ids (docs/equipment.md). Every id in a v5 file names
 * an item this build no longer ships, so a v5 run cannot be repaired, only refused.
 * v7 (2026-09-09): Gems went per-hero — RunState gained `gemsEarned` and entries gained
 * `gemAllocation`. A v6 file's Gems are relic ids in `run.relics` this build no longer ships.
 * v8 (2026-09-10): the Growth Overhaul's first phase — Gems are gone entirely, and with them
 * both those fields and the two stat-shrine node types a v7 map may hold
 * (docs/growth-overhaul.md §7).
 * v9 (2026-09-10): its second — Mastery Scrolls. RunState gained `masteryScrolls` and entries
 * gained `masteryScrollsSpent`, which is the whole of a hero's Mastery Rank. A v8 file's moves
 * were gated on level, so its heroes would all read rank 1 and lose their ceiling.
 * v10 (2026-09-10): its third — levels went automatic and roster-wide. `levelUpPool` and
 * `levelUpDeferred` are gone, `masteryStatGrants` became `growthStatGrants`, and MAX_LEVEL went
 * 10 -> 30. A v9 file's levels mean something else entirely.
 * v11 (2026-09-12): the Scroll price curve. `masteryScrollsSpent` became a cumulative price
 * (1 + 2 + 3 ...) rather than a rung count, and RunState gained `masteryDeferred`. A v10 file's
 * spent counts would read as rungs never climbed.
 * v12 (2026-09-13): the XP Overhaul's first phase — entries store `xp` and level is derived
 * from it (docs/xp-overhaul.md §2). A v11 file's `level` has no XP under it.
 * v13 (2026-09-13): its second — the two Scroll reward nodes became `ichorReward` and
 * `ichorDropReward`, so a v12 map may hold node types this build does not have.
 * v14 (2026-09-13): its third — the Scroll ladder is gone. `masteryScrolls` and
 * `masteryDeferred` left RunState, and an entry's `masteryScrollsSpent` became `scheduleTaken`.
 * v15 (2026-09-14): Mastery pips (docs/mastery.md). An entry stores `mastery`, the Evolution
 * reads it rather than a schedule level, and a v14 map may hold no `scribeReward` row.
 * v16 (2026-09-14): Mastery phase 2 — Ichor retired. `ichorReward` and `ichorDropReward` are gone
 * and `scrollReward` sits where the first was, so a v15 map may hold node types this build lacks.
 * v18 (2026-09-15): gear absorption (docs/gear-absorption.md) — the bag is gone (`stash`,
 * `unseenItemIds`), entries lost `bonusItemSlots`, and a v17 map may hold `forgeReward`.
 * v19 (2026-09-17): the Forge and the Ley Line (docs/run-loop.md) — an entry stores
 * `bonusStatusGrants`, and a map may hold `forgeReward` and `leyLineReward`.
 * (2026-09-24, no bump): the scripted first run is gone, and with it `tutorial` and
 * `tutorialSeenBeatIds`. A file still carrying them decodes — the two fields are ignored — so
 * removing them costs nobody a run.
 * v20 (2026-10-02): four acts (docs/xp-overhaul.md §5) — `actNumber` runs 1-5, so a v19 run in
 * its fifth act or the finale has no honest reading; and RunState gained `lastMvpRosterId`.
 * v21 (2026-10-03): a save on every screen (docs/save-system.md) — the file carries the screen it
 * was written on (`resume`, run/resume.ts) and the last map or act-intro state to fall back to.
 * RunState did not change, so a v20 file is still read, as its checkpoint (LEGACY_VERSIONS).
 * (2026-11-09, no bump): the companion is deleted — an older file's `companion` is ignored, and a
 * spawn on its roster is dropped.
 */
export const SAVE_VERSION = 21;

/** Older versions whose run still decodes: read as their checkpoint and nothing more (D4). */
export const LEGACY_VERSIONS: readonly number[] = [20];

/**
 * Where a restored run resumes. Both are settled points: every reward is banked, the
 * node is marked visited, and nothing is mid-roll — so re-entering costs the player
 * nothing and can hand out nothing twice. Screens that hold a rolled-but-unclaimed
 * offer (a shop's stock, a fight's encounter, an equip queue) are deliberately NOT
 * checkpoints; interrupting one rewinds to the map.
 */
export type SaveCheckpoint = 'map' | 'actIntro';

export interface SavedRun {
  version: number;
  /** ms epoch. Feeds the title screen's "saved ..." line and nothing mechanical. */
  savedAt: number;
  /** Where the run falls back to when the screen it was saved on cannot be restored. */
  checkpoint: SaveCheckpoint;
  /** The run as it stood when written — on the screen `resume` names, else at `checkpoint`. */
  run: RunState;
  /** The run at `checkpoint`, when the save was written off it; absent = `run` is that state. */
  fallbackRun?: RunState;
  /** The screen it was written on, still raw: run/resume.ts decodes it against `run`. */
  resume?: unknown;
}

/**
 * The id sets a load is checked against. Passed in rather than imported so this module
 * stays data-free and a test can validate against a trimmed catalog.
 */
export interface SaveContentIndex {
  heroIds: ReadonlySet<string>;
  moveIds: ReadonlySet<string>;
  equipmentIds: ReadonlySet<string>;
  relicIds: ReadonlySet<string>;
  passiveIds: ReadonlySet<PassiveId>;
  classIds: ReadonlySet<string>;
  /** classId -> the passive it grants, or null for a move-Class (classes.ts). */
  classPassiveIds: ReadonlyMap<string, PassiveId | null>;
  locationIds: ReadonlySet<string>;
  championIds: ReadonlySet<string>;
  typeIds: ReadonlySet<TypeId>;
  evolutionPathIds: ReadonlySet<string>;
  /** Every body a fight can field, spawn and Guardians included — what a saved enemy party names. */
  combatantIds: ReadonlySet<string>;
  eventIds: ReadonlySet<string>;
}

export type LoadResult = { ok: true; save: SavedRun } | { ok: false; reason: string };

/**
 * The catalogs an index is built from. Typed by their KEYS only (`Record<string, unknown>`)
 * because that is all validation reads — which also keeps this module from importing the
 * five definition types it would otherwise need purely for decoration.
 */
export interface SaveCatalogs {
  heroes: Record<string, unknown>;
  moves: Record<string, unknown>;
  equipment: Record<string, unknown>;
  relics: Record<string, unknown>;
  passives: Record<string, unknown>;
  classes: Record<string, { grantsPassiveId?: PassiveId }>;
  locations: Record<string, unknown>;
  /** Faction champion ids (enemies.ts CHAMPION_IDS) — a broken seal names one, and it is never a hero. */
  championIds: readonly string[];
  types: readonly string[];
  progression: ProgressionTable;
  /** Every fieldable body; omitted, a saved fight's enemy party is checked against `heroes`. */
  combatants?: Record<string, unknown>;
  events?: Record<string, unknown>;
}

/**
 * Lives here rather than beside the data imports so the node test build — which does not
 * include src/app — can validate against the shipping catalogs too.
 */
export function buildContentIndex(catalogs: SaveCatalogs): SaveContentIndex {
  const evolutionPathIds = new Set<string>();
  for (const nodes of Object.values(catalogs.progression.evolutions)) {
    for (const node of nodes) for (const path of node.paths) evolutionPathIds.add(path.id);
  }
  return {
    heroIds: new Set(Object.keys(catalogs.heroes)),
    moveIds: new Set(Object.keys(catalogs.moves)),
    equipmentIds: new Set(Object.keys(catalogs.equipment)),
    relicIds: new Set(Object.keys(catalogs.relics)),
    passiveIds: new Set(Object.keys(catalogs.passives)),
    // Narrow on purpose: `passives` folds the Class passives in, but a classId must name a Class.
    classIds: new Set(Object.keys(catalogs.classes)),
    classPassiveIds: new Map(Object.entries(catalogs.classes).map(([id, cls]) => [id, cls.grantsPassiveId ?? null])),
    locationIds: new Set(Object.keys(catalogs.locations)),
    championIds: new Set(catalogs.championIds),
    typeIds: new Set<string>(catalogs.types),
    evolutionPathIds,
    combatantIds: new Set(Object.keys(catalogs.combatants ?? catalogs.heroes)),
    eventIds: new Set(Object.keys(catalogs.events ?? {})),
  };
}

/** What the title screen needs to describe a save without loading it into a run. */
export interface SaveSummary {
  actNumber: number;
  rosterSize: number;
  savedAt: number;
  /** The act's location, for the Continue card's art. Null on a run whose itinerary is empty. */
  locationId: string | null;
}

// --- Encoding ---

export function encodeSave(
  run: RunState,
  checkpoint: SaveCheckpoint,
  now = Date.now(),
  extras: { fallbackRun?: RunState; resume?: unknown } = {}
): SavedRun {
  return {
    version: SAVE_VERSION,
    savedAt: now,
    checkpoint,
    run,
    ...(extras.fallbackRun && extras.fallbackRun !== run ? { fallbackRun: extras.fallbackRun } : {}),
    ...(extras.resume !== undefined ? { resume: extras.resume } : {}),
  };
}

export function saveSummary(save: SavedRun): SaveSummary {
  return {
    actNumber: save.run.actNumber,
    rosterSize: save.run.roster.length,
    savedAt: save.savedAt,
    locationId: save.run.locationIds[save.run.actNumber - 1] ?? null,
  };
}

// --- Decoding ---

/** Internal control flow only: every rejection carries the reason the caller reports. */
export class Rejected extends Error {}

export function reject(reason: string): never {
  throw new Rejected(reason);
}

type Json = Record<string, unknown>;

export function isObject(value: unknown): value is Json {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isInt(value: unknown, min: number, max = Number.MAX_SAFE_INTEGER): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;
}

export function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

export function requireIds(value: unknown, known: ReadonlySet<string>, label: string): string[] {
  if (!isStringArray(value)) reject(`${label} is not a list of ids`);
  for (const id of value) if (!known.has(id)) reject(`${label} references unknown content "${id}"`);
  return [...value];
}

const STAT_KEYS: ReadonlySet<string> = new Set<string>(STAT_ORDER);
const NODE_TYPES: ReadonlySet<string> = new Set<string>(MAP_NODE_TYPES);

function decodeGems(value: unknown, label: string): Gem[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) reject(`${label} is not a list`);
  return value.map((gem, i) => {
    if (!isObject(gem) || !GEM_ORDER.includes(gem.stat as GrowthStatKey) || typeof gem.points !== 'number') reject(`${label}[${i}] is not a Gem`);
    return { stat: gem.stat as GrowthStatKey, points: gem.points as number };
  });
}

function decodeStatGrants(value: unknown, label: string): Partial<Record<StatKey, number>> {
  if (value === undefined || value === null) return {};
  if (!isObject(value)) reject(`${label} is not a stat map`);
  const out: Partial<Record<StatKey, number>> = {};
  for (const [key, amount] of Object.entries(value)) {
    if (!STAT_KEYS.has(key)) reject(`${label} names unknown stat "${key}"`);
    if (typeof amount !== 'number' || !Number.isFinite(amount)) reject(`${label}.${key} is not a number`);
    out[key as StatKey] = amount;
  }
  return out;
}

/** Hero-carried status magnitudes: today only Elemental Force, one `${type}Force` a type (statuses.ts). */
function decodeStatusGrants(value: unknown, index: SaveContentIndex, label: string): Record<StatusId, number> {
  if (value === undefined || value === null) return {};
  if (!isObject(value)) reject(`${label} is not a status map`);
  const out: Record<StatusId, number> = {};
  for (const [key, amount] of Object.entries(value)) {
    const type = key.endsWith('Force') ? key.slice(0, -'Force'.length) : null;
    if (type === null || !index.typeIds.has(type as TypeId)) reject(`${label} names unknown status "${key}"`);
    if (!isInt(amount, 0)) reject(`${label}.${key} is not a magnitude`);
    out[key] = amount;
  }
  return out;
}

/** A seat's items, checked against the largest cap: the same item twice is allowed (docs/seats-and-copies.md §3). */
function decodeLoadout(value: unknown, index: SaveContentIndex, label: string): EquipmentLoadout {
  if (!isStringArray(value)) reject(`${label} is not a list of item ids`);
  if (value.length > MAX_SEAT_ITEMS) reject(`${label} holds ${value.length} items, past the ${MAX_SEAT_ITEMS}-item cap`);
  for (const id of value) if (!index.equipmentIds.has(id)) reject(`${label} references unknown equipment "${id}"`);
  return [...value];
}

/** `label` names the entry in a refusal. An enemy party passes an index whose heroIds are every combatant. */
export function decodeRosterEntry(value: unknown, index: SaveContentIndex, label: string): RosterEntry {
  if (!isObject(value)) reject(`${label} is not an object`);
  if (typeof value.rosterId !== 'string' || value.rosterId.length === 0) reject(`${label}.rosterId is missing`);
  if (typeof value.heroId !== 'string') reject(`${label}.heroId is missing`);
  if (!index.heroIds.has(value.heroId)) reject(`${label} references unknown hero "${value.heroId}"`);
  if (!isInt(value.xp, xpForLevel(1), MAX_XP)) reject(`${label}.xp is not on the curve`);

  const classId = value.classId ?? null;
  if (classId !== null) {
    if (typeof classId !== 'string') reject(`${label}.classId is not an id`);
    if (!index.classIds.has(classId)) reject(`${label} references unknown class "${classId}"`);
  }
  // Derived from the Class rather than trusted: a Class's passive is fixed content, and an older
  // save wrote no such field.
  const classPassiveId = classId !== null ? (index.classPassiveIds.get(classId) ?? null) : null;

  if (!isInt(value.scheduleTaken, 0)) reject(`${label}.scheduleTaken is not a count`);
  if (!isInt(value.mastery, 0, MASTERY_CAP)) reject(`${label}.mastery is not a pip count`);
  // Absent on a file written before wounds persisted; whole is the honest default.
  const wounds = value.wounds ?? 0;
  if (!isInt(wounds, 0)) reject(`${label}.wounds is not an HP count`);
  // Absent on a file written before Mana carried; a full pool is the honest default.
  const manaSpent = value.manaSpent ?? 0;
  if (!isInt(manaSpent, 0)) reject(`${label}.manaSpent is not a Mana count`);
  // Absent on a file written before knockouts persisted; standing is the honest default.
  const down = value.down === true;
  // Absent on a file written before Blessings; unblessed is the honest default.
  const blessed = value.blessed === true;

  const graft = value.evolutionTypeGraft ?? null;
  if (graft !== null) {
    if (typeof graft !== 'string') reject(`${label}.evolutionTypeGraft is not a type`);
    if (!index.typeIds.has(graft)) reject(`${label} references unknown type "${graft}"`);
  }

  // Absent on a file written before curses; an uncursed hero is the honest default.
  const curseId = value.curseId ?? null;
  if (curseId !== null && (typeof curseId !== 'string' || !curses[curseId])) reject(`${label} carries unknown curse "${String(curseId)}"`);
  const curseTurned = curseId !== null && value.curseTurned === true;

  return {
    rosterId: value.rosterId,
    heroId: value.heroId,
    equipment: decodeLoadout(value.equipment, index, `${label}.equipment`),
    unlockedMoveIds: requireIds(value.unlockedMoveIds, index.moveIds, `${label}.unlockedMoveIds`),
    // Absent on a file written before the known list: nothing was kept spare.
    spareMoveIds: requireIds(value.spareMoveIds ?? [], index.moveIds, `${label}.spareMoveIds`),
    newMoveIds: requireIds(value.newMoveIds ?? [], index.moveIds, `${label}.newMoveIds`),
    // Absent on saves written before the offer pool existed; an empty list is the honest default.
    offeredMoveIds: requireIds(value.offeredMoveIds ?? [], index.moveIds, `${label}.offeredMoveIds`),
    xp: value.xp,
    chosenPathIds: requireIds(value.chosenPathIds, index.evolutionPathIds, `${label}.chosenPathIds`),
    evolutionStatGrants: decodeStatGrants(value.evolutionStatGrants, `${label}.evolutionStatGrants`),
    evolutionPassiveGrants: requireIds(value.evolutionPassiveGrants, index.passiveIds, `${label}.evolutionPassiveGrants`),
    bonusPassiveGrants: requireIds(value.bonusPassiveGrants, index.passiveIds, `${label}.bonusPassiveGrants`),
    bonusStatGrants: decodeStatGrants(value.bonusStatGrants, `${label}.bonusStatGrants`),
    bonusStatusGrants: decodeStatusGrants(value.bonusStatusGrants, index, `${label}.bonusStatusGrants`),
    growthStatGrants: decodeStatGrants(value.growthStatGrants, `${label}.growthStatGrants`),
    scheduleTaken: value.scheduleTaken,
    mastery: value.mastery,
    // Absent on a file written before copies: what its pips had opened stays open.
    copies: isInt(value.copies, 1, MAX_COPIES) ? value.copies : copiesForMastery(value.mastery),
    // Absent on a file written before Gems: its pips are filled by fit (gems.ts gemStatModifiers).
    gems: decodeGems(value.gems, `${label}.gems`),
    // Absent on a file written before rewire paths; nothing was traded.
    offenseSwapped: value.offenseSwapped === true,
    evolutionTypeGraft: graft as TypeId | null,
    curseId: curseId as string | null,
    curseTurned,
    classId: classId as string | null,
    classPassiveId,
    wounds,
    manaSpent,
    down,
    blessed,
  };
}

function decodeMap(value: unknown): RunMap {
  if (!isObject(value)) reject('map is not an object');
  if (typeof value.seed !== 'number' || !Number.isFinite(value.seed)) reject('map.seed is not a number');
  if (!isObject(value.nodes)) reject('map.nodes is not an object');

  const nodes: Record<string, MapNode> = {};
  for (const [id, raw] of Object.entries(value.nodes)) {
    if (!isObject(raw)) reject(`map.nodes.${id} is not an object`);
    if (raw.id !== id) reject(`map.nodes.${id} is keyed under a different id`);
    // The Contract node stands where a Recruit now does, and the Guild Hall where the Camp does (both 2026-11-11).
    const type = raw.type === 'contractReward' ? 'recruitReward' : raw.type === 'shop' ? 'camp' : raw.type === 'currencyReward' ? 'equipmentReward' : raw.type;
    if (typeof type !== 'string' || !NODE_TYPES.has(type)) reject(`map.nodes.${id} has unknown type "${String(raw.type)}"`);
    if (!isInt(raw.row, 0)) reject(`map.nodes.${id}.row is not a row`);
    if (!isInt(raw.col, 0)) reject(`map.nodes.${id}.col is not a column`);
    if (!isStringArray(raw.nextIds)) reject(`map.nodes.${id}.nextIds is not a list of ids`);
    nodes[id] = { id, type: type as MapNodeType, row: raw.row, col: raw.col, nextIds: [...raw.nextIds] };
  }

  if (!Array.isArray(value.rows) || !value.rows.every(isStringArray)) reject('map.rows is not a list of rows');
  if (!isStringArray(value.startNodeIds)) reject('map.startNodeIds is not a list of ids');
  if (typeof value.bossNodeId !== 'string') reject('map.bossNodeId is missing');

  // Referential integrity: a dangling edge strands the player on a map with no legal move.
  const known = new Set(Object.keys(nodes));
  for (const node of Object.values(nodes)) {
    for (const next of node.nextIds) if (!known.has(next)) reject(`map.nodes.${node.id} points at missing node "${next}"`);
  }
  const rows = (value.rows as string[][]).map((row) => {
    for (const id of row) if (!known.has(id)) reject(`map.rows names missing node "${id}"`);
    return [...row];
  });
  for (const id of value.startNodeIds) if (!known.has(id)) reject(`map.startNodeIds names missing node "${id}"`);
  if (!known.has(value.bossNodeId)) reject(`map.bossNodeId names missing node "${value.bossNodeId}"`);

  return { seed: value.seed, nodes, rows, startNodeIds: [...value.startNodeIds], bossNodeId: value.bossNodeId };
}

/** The Pact Seal's filled sockets, and the finale's enemy side (docs/lore.md §6). */
function decodeBrokenSeals(value: unknown, index: SaveContentIndex): BrokenSeal[] {
  if (!Array.isArray(value)) reject('run.brokenSeals is not a list');

  const seals: BrokenSeal[] = [];
  const seenActs = new Set<number>();
  value.forEach((entry, at) => {
    const label = `brokenSeals[${at}]`;
    if (!isObject(entry)) reject(`${label} is not an object`);
    if (!isInt(entry.actNumber, 1, TOTAL_ACTS)) reject(`${label}.actNumber is not an act in 1-${TOTAL_ACTS}`);
    if (seenActs.has(entry.actNumber)) reject(`${label} repeats act ${entry.actNumber}`);
    seenActs.add(entry.actNumber);
    if (typeof entry.locationId !== 'string' || !index.locationIds.has(entry.locationId)) {
      reject(`${label} references unknown location "${String(entry.locationId)}"`);
    }
    if (typeof entry.championId !== 'string' || !index.championIds.has(entry.championId)) {
      reject(`${label} references unknown champion "${String(entry.championId)}"`);
    }
    if (!isInt(entry.level, 1)) reject(`${label}.level is not a level`);
    seals.push({
      actNumber: entry.actNumber,
      locationId: entry.locationId,
      championId: entry.championId,
      level: entry.level,
      statGrants: decodeStatGrants(entry.statGrants, `${label}.statGrants`),
      growthStatGrants: decodeStatGrants(entry.growthStatGrants, `${label}.growthStatGrants`),
    });
  });
  return seals.sort((a, b) => a.actNumber - b.actNumber);
}

export function decodeConsumables(value: unknown): ConsumablePurse {
  if (!isObject(value)) reject('run.consumables is not an object');
  const purse = {} as ConsumablePurse;
  for (const kind of CONSUMABLE_KINDS) {
    // A kind absent from an older file is none held; a retired one (the Revive) is ignored.
    const held = value[kind] ?? 0;
    if (!isInt(held, 0, CONSUMABLE_HOLD_CAP)) reject(`run.consumables.${kind} is not a count in 0-${CONSUMABLE_HOLD_CAP}`);
    purse[kind] = held;
  }
  return purse;
}

/** True for a run saved in the finale act while its map still held the Vigil (deleted 2026-11-09). */
function holdsVigil(run: unknown): boolean {
  if (!isObject(run) || run.actNumber !== FINALE_ACT || !isObject(run.map) || !isObject(run.map.nodes)) return false;
  return Object.values(run.map.nodes).some((node) => isObject(node) && node.type === 'muster');
}

function decodeRun(value: unknown, index: SaveContentIndex): RunState {
  if (!isObject(value)) reject('run is not an object');
  if (!Array.isArray(value.roster)) reject('run.roster is not a list');
  if (value.roster.length > ROSTER_CAP) reject(`run.roster holds ${value.roster.length} heroes, over the ${ROSTER_CAP} cap`);

  const decodedRoster = value.roster.map((entry, at) => decodeRosterEntry(entry, index, `roster[${at}]`));
  // A file written while the companion (deleted 2026-11-09) stood on the roster: it leaves it.
  const roster = decodedRoster.filter((entry) => !spawnPosition(entry.heroId));
  // Absent on a file written before the reserve.
  if (value.reserve !== undefined && !Array.isArray(value.reserve)) reject('run.reserve is not a list');
  const reserve = ((value.reserve ?? []) as unknown[]).map((entry, at) => decodeRosterEntry(entry, index, `reserve[${at}]`));
  // Absent on a file written before seats.
  if (value.openSeats !== undefined && !Array.isArray(value.openSeats)) reject('run.openSeats is not a list');
  const openSeats = ((value.openSeats ?? []) as unknown[]).map((items, at) => decodeLoadout(items, index, `openSeats[${at}]`));
  const seen = new Set<string>();
  for (const entry of [...roster, ...reserve]) {
    if (seen.has(entry.rosterId)) reject(`run.roster repeats rosterId "${entry.rosterId}"`);
    seen.add(entry.rosterId);
  }


  // Absent on a file written before the Recruit node; a hero this build no longer ships just drops off the list.
  if (value.departedHeroIds !== undefined && !isStringArray(value.departedHeroIds)) reject('run.departedHeroIds is not a list of ids');
  const departedHeroIds = isStringArray(value.departedHeroIds) ? value.departedHeroIds.filter((id) => index.heroIds.has(id)) : [];
  const consumables = decodeConsumables(value.consumables);
  if (!isInt(value.fightsStarted, 0)) reject('run.fightsStarted is not a count');
  if (!isInt(value.encountersWon, 0)) reject('run.encountersWon is not a count');
  if (!isInt(value.actNumber, 1, TOTAL_ACTS)) reject(`run.actNumber is not an act in 1-${TOTAL_ACTS}`);

  // A checkpoint is only ever written from the map or an act intro, both of which have one.
  if (value.map === null || value.map === undefined) reject('run.map is missing');
  // A finale saved on or before the deleted Vigil stands in front of the one fight instead.
  const vigil = holdsVigil(value);
  const map = vigil ? generateMap(isObject(value.map) && typeof value.map.seed === 'number' ? value.map.seed : 0, FINALE_ACT) : decodeMap(value.map);

  const currentNodeId = vigil ? null : value.currentNodeId ?? null;
  if (currentNodeId !== null) {
    if (typeof currentNodeId !== 'string') reject('run.currentNodeId is not an id');
    if (!map.nodes[currentNodeId]) reject(`run.currentNodeId names missing node "${currentNodeId}"`);
  }

  const visitedNodeIds = vigil ? [] : value.visitedNodeIds;
  if (!isStringArray(visitedNodeIds)) reject('run.visitedNodeIds is not a list of ids');
  for (const id of visitedNodeIds) if (!map.nodes[id]) reject(`run.visitedNodeIds names missing node "${id}"`);

  // A file written before the Cycles holds an Ascension rung (0 = Cycle I); one before the
  // ladder holds neither, and was Cycle I.
  let cycle: unknown = value.cycle;
  if (cycle === undefined) cycle = value.ascension === undefined ? 1 : isInt(value.ascension, 0) ? value.ascension + 1 : null;
  if (!isInt(cycle, 1)) reject('run.cycle is not a Cycle');
  // Absent on a file written before decks; such a run reads the owned roster whole. A hero this
  // build no longer ships just leaves the pool.
  if (value.deck !== undefined && value.deck !== null && !isStringArray(value.deck)) reject('run.deck is not a list of ids');
  const deck = isStringArray(value.deck) ? value.deck.filter((id) => index.heroIds.has(id)) : null;

  return {
    roster,
    reserve,
    openSeats,
    relics: requireIds(value.relics, index.relicIds, 'run.relics'),
    ...(departedHeroIds.length > 0 ? { departedHeroIds } : {}),
    consumables,
    map,
    currentNodeId,
    visitedNodeIds: [...visitedNodeIds],
    fightsStarted: value.fightsStarted,
    encountersWon: value.encountersWon,
    actNumber: value.actNumber,
    locationIds: requireIds(value.locationIds, index.locationIds, 'run.locationIds'),
    brokenSeals: decodeBrokenSeals(value.brokenSeals, index),
    cycle,
    deck,
    lastMvpRosterId: typeof value.lastMvpRosterId === 'string' ? value.lastMvpRosterId : null,
    patrons: decodePatrons(value.patrons),
  };
}

/** Lenient: a run saved before patrons, or a patron this build no longer ships, just starts from no Trust. */
function decodePatrons(value: unknown): PatronState {
  const state = createPatronState();
  if (!isObject(value)) return state;
  const known = (id: unknown): id is string => typeof id === 'string' && id in patrons;
  if (isObject(value.trust)) for (const [id, t] of Object.entries(value.trust)) if (known(id) && isInt(t, 0, CAPSTONE_TRUST)) state.trust[id] = t;
  if (isObject(value.students)) for (const [id, r] of Object.entries(value.students)) if (known(id) && typeof r === 'string') state.students[id] = r;
  const promise = value.promise;
  if (isObject(promise) && known(promise.patronId) && Array.isArray(promise.seats) && promise.seats.every((n) => isInt(n, 0, SEAT_COUNT - 1))) {
    state.promise = { patronId: promise.patronId, seats: [...(promise.seats as number[])] };
  }
  if (isObject(value.offers)) {
    for (const [seat, ids] of Object.entries(value.offers)) if (Array.isArray(ids) && ids.every(known)) state.offers[Number(seat)] = [...ids];
  }
  if (isObject(value.taken)) for (const [seat, id] of Object.entries(value.taken)) if (known(id)) state.taken[Number(seat)] = id;
  return state;
}

/**
 * Validates and REBUILDS the save rather than casting the parsed blob, so nothing a
 * hand-edited file smuggled in reaches the run. A newer half that fails while its fallback
 * passes comes back as the fallback at its checkpoint: a bad screen never costs the run.
 */
export function decodeSave(raw: unknown, index: SaveContentIndex): LoadResult {
  try {
    if (!isObject(raw)) reject('save is not an object');
    const legacy = LEGACY_VERSIONS.includes(raw.version as number);
    if (raw.version !== SAVE_VERSION && !legacy) reject(`save is version ${String(raw.version)}, this build reads ${SAVE_VERSION}`);
    if (raw.checkpoint !== 'map' && raw.checkpoint !== 'actIntro') reject(`save has unknown checkpoint "${String(raw.checkpoint)}"`);
    const savedAt = isInt(raw.savedAt, 0) ? raw.savedAt : 0;
    const base = { version: SAVE_VERSION, savedAt, checkpoint: raw.checkpoint as SaveCheckpoint };
    // A screen saved over the Vigil's map names nodes the rebuilt finale map does not have.
    const resume = !legacy && raw.resume !== undefined && !holdsVigil(raw.run) ? { resume: raw.resume } : {};
    if (legacy || raw.fallbackRun === undefined) return { ok: true, save: { ...base, run: decodeRun(raw.run, index), ...resume } };
    const fallbackRun = decodeRun(raw.fallbackRun, index);
    try {
      return { ok: true, save: { ...base, run: decodeRun(raw.run, index), fallbackRun, ...resume } };
    } catch (err) {
      if (!(err instanceof Rejected)) throw err;
      return { ok: true, save: { ...base, run: fallbackRun } };
    }
  } catch (err) {
    if (err instanceof Rejected) return { ok: false, reason: err.message };
    throw err;
  }
}
