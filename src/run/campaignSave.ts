// The campaign's save: one JSON object, its heroes checked by the run save's roster decoder.

import { EMPTY_CAMP, GROWTH_RULE, OPENING_DUNGEON_ID, seeded, joinHero, STARTER_IDS, STARTING_LEVEL, STARTERS_FREED_BY, finaleLast, FIRST_ITEM_ID, INTERLUDES, restock, spineStops, type CampaignState, type CampGift, type CampVisit, type Expedition, type FreedHero, type PaletteOffer, type PlaceMemory, type ShopShelf, type Stop, type StopKind, type Walk } from './campaign';
import type { RosterEntry } from './state';
import { DUNGEON_ORDER, dungeons } from '../data/dungeons';
import { maps } from '../data/maps';
import { CHAMPION_IDS } from '../data/enemies';
import { locations } from '../data/locations';
import { looks } from '../data/looks';
import { campVisitors } from '../data/campVisitors';
import { decodeRosterEntry, isInt, isObject, isStringArray, reject, type SaveContentIndex } from './save';
import { campaignProgression, rosterHeroes } from '../data/content';
import { moves } from '../data/moves';
import { FIRST_RESCUE_ID, holdsHero, rankKey } from './campaignRescue';
import type { TypeId } from '../engine/content';
import { essenceTypeOf, learnMoves, legacyPourRefund, legacySpent, startingMoves, treeFor } from './moveBoard';
import { SPHERE_PRICE } from './moveTree';
import { withPaletteBuffs } from './campaignShop';
import { EMPTY_HOARD, withTreasures, type Hoard } from './treasures';
import { rerolledGrowth } from './growth';
import { REPLACED_FORMS } from '../data/forms';
import { formsFor, wearForm } from './campaignForms';
import { pathsOf } from './campaignMap';

/** What an eraser cost when essence still bought stats: a held one is paid back at it. */
const LEGACY_ERASER_PRICE = 150;
const LEGACY_DROP_WORTH = 5;

export const CAMPAIGN_SAVE_VERSION = 1;

/** `savedAt` tells two copies of one campaign apart (run/campaignStore.ts). */
export function encodeCampaign(state: CampaignState, savedAt?: number): string {
  return JSON.stringify(savedAt === undefined ? state : { savedAt, ...state });
}

export type CampaignRead = { ok: true; state: CampaignState } | { ok: false; reason: string };

export function decodeCampaign(raw: string, index: SaveContentIndex, dungeonIds: ReadonlySet<string>): CampaignRead {
  try {
    return { ok: true, state: decode(JSON.parse(raw), index, dungeonIds) };
  } catch (error) {
    return { ok: false, reason: error instanceof Error ? error.message : String(error) };
  }
}

function decode(value: unknown, index: SaveContentIndex, dungeonIds: ReadonlySet<string>): CampaignState {
  if (!isObject(value)) reject('the campaign is not an object');
  if (value.version !== CAMPAIGN_SAVE_VERSION) reject(`campaign version ${String(value.version)} is not ${CAMPAIGN_SAVE_VERSION}`);
  if (!Array.isArray(value.roster) || value.roster.length === 0) reject('the campaign holds no heroes');
  const read = value.roster.map((entry, i) => withCurrentForm(withSpheres(decodeRosterEntry(entry, index, `roster[${i}]`), entry)));
  // A file grown under an older level roll: every hero re-rolled from level 1 under this one.
  const regrow = value.growthRule !== GROWTH_RULE;
  const random = seeded((isInt(value.seed, 0) ? (value.seed as number) : 0) * 31 + 7);
  // A hero whose starting kit changed since the file was written knows the new one too.
  const known = (regrow ? read.map((e) => ({ ...e, growthStatGrants: rerolledGrowth(e, rosterHeroes[e.heroId], random) })) : read).map((e) => learnMoves(e, startingMoves(e.heroId)));
  // A file written while a buy drained the element for everyone: each hero's buys are its own, and the pool gets them all back.
  const pooled = value.roster.some((e) => isObject(e) && e.essenceSpent !== undefined);
  const roster = pooled ? known : known.map((e, i) => ({ ...e, essenceSpent: legacySpent(e, i === 0) }));
  const ids = new Set(roster.map((e) => e.rosterId));
  if (!isStringArray(value.party) || value.party.some((id) => !ids.has(id))) reject('the party names a hero the campaign does not hold');
  if (!isInt(value.expeditions, 0)) reject('expeditions is not a count');
  if (!isObject(value.cleared)) reject('cleared is not an object');
  const cleared: Record<string, number> = {};
  for (const [id, rank] of Object.entries(value.cleared)) {
    if (!dungeonIds.has(id) || !isInt(rank, 1)) reject(`cleared.${id} is not a known dungeon's rank`);
    cleared[id] = rank as number;
  }
  // Absent on a file written before the starter chose the first dungeon: the Forest first.
  const order = decodeOrder(value.order, dungeonIds);
  // A file written before the opening map: a party past its first chapter has it behind them, one that isn't comes home to start there.
  const beforeOpening = dungeonIds.has(OPENING_DUNGEON_ID) && !(isStringArray(value.order) && value.order.includes(OPENING_DUNGEON_ID));
  const past = Object.keys(cleared).length > 0;
  const skips = beforeOpening && past;
  const state: CampaignState = {
    version: 1,
    roster,
    party: value.party as string[],
    order,
    cleared: skips ? { [OPENING_DUNGEON_ID]: 1, ...cleared } : cleared,
    // Absent on a file written before the second dungeon: no clear counted.
    clears: { ...(skips ? { [rankKey(OPENING_DUNGEON_ID, 1)]: 1 } : {}), ...decodeCounts(value.clears, 'clears') },
    expedition: beforeOpening && !past ? null : decodeExpedition(value.expedition, dungeonIds, index),
    expeditions: value.expeditions as number,
    seed: isInt(value.seed, 0) ? (value.seed as number) : 0,
    tutorial: value.tutorial === true,
    // Absent on a file written before forms: nothing opened.
    forms: decodeForms(value.forms, ids, index),
    // Absent on a file written before essence: none held.
    essence: pooled ? decodeCounts(value.essence, 'essence') : poolBack(refundPours(decodeCounts(value.essence, 'essence'), value.roster), roster),
    // Absent on a file written before rescues: the heroes it hired.
    rescued: isInt(value.rescued, 0) ? (value.rescued as number) : isInt(value.hires, 0) ? (value.hires as number) : 0,
    // Absent on a file written before freed heroes were cleaned: everyone freed has joined.
    inked: decodeInked(value.inked, roster, index),
    rescues: decodeRescues(value.rescues, index),
    // Absent on a file written before the maps: every map unseen.
    maps: decodeMaps(value.maps),
    // Absent on a file written before first clears paid essence: none owed.
    bounty: isInt(value.bounty, 0) ? (value.bounty as number) : 0,
    // Absent on a file written before lessons: none taught.
    lessons: value.lessons === undefined ? [] : isStringArray(value.lessons) ? [...value.lessons] : reject('lessons is not a list'),
    interludes: decodeInterludes(value.interludes, order, cleared),
    // Absent on a file written before Sable: not met yet.
    sable: value.sable === undefined ? [] : isStringArray(value.sable) && value.sable.every((id) => index.heroIds.has(id)) ? value.sable.filter((id) => !roster.some((e) => e.heroId === id)) : reject('sable is not a list of heroes'),
    items: decodeItems(value.items, roster, cleared, index),
    // Absent on a file written before looks: none owned, none worn.
    ...decodeLooks(value.looks, value.wearing, index),
    // Absent on a file written before the keeper needed saving: a Shop already open stays open.
    shopkeeper: typeof value.shopkeeper === 'boolean' ? value.shopkeeper : Object.keys(cleared).length > 0,
    shop: decodeShop(value.shop, index),
    paint: decodePaint(value),
    // Absent on a file written before the living camp: no candy, nobody visiting.
    candy: value.candy === undefined ? 0 : isInt(value.candy, 0) ? (value.candy as number) : reject('candy is not a count'),
    camp: decodeCamp(value.camp),
    // Absent on a file written before the Sketchbook: every cleared chapter's Guardian sketched, nothing paid.
    sketched: value.sketched === undefined ? clearedGuardians(cleared) : isStringArray(value.sketched) ? [...value.sketched] : reject('sketched is not a list'),
    claimed: value.claimed === undefined ? [] : isStringArray(value.claimed) ? [...value.claimed] : reject('claimed is not a list'),
    hoard: decodeHoard(value.hoard, decodeMaps(value.maps)),
    growthRule: GROWTH_RULE,
  };
  const board = withTreasures(withPaletteBuffs(welcomeFang(welcomeMet(state, decodeMet(value.met, index)))), rosterHeroes);
  // A file written before the shelf sold Palettes: its first shelf is rolled now.
  return !isObject(value.shop) || 'coins' in value ? restock(board) : board;
}

/** A hero wearing a form that was replaced wears the one that took its place. */
function withCurrentForm(entry: RosterEntry): RosterEntry {
  const form = formsFor(entry.heroId).find((f) => f.id === REPLACED_FORMS[entry.formId ?? '']);
  return form ? wearForm(entry, form) : entry;
}

/** What a hero bought: the tree spheres its tree still has, and what it spent, less any sphere that is gone. */
function withSpheres(entry: RosterEntry, raw: unknown): RosterEntry {
  if (!isObject(raw)) return entry;
  if (raw.essenceSpent !== undefined) {
    if (!isInt(raw.essenceSpent, 0)) reject('essenceSpent is not a count');
    entry = { ...entry, essenceSpent: Math.max(0, (raw.essenceSpent as number) - lostSpheres(raw, entry.heroId)) };
  }
  if (!isStringArray(raw.treeSpheres)) return entry;
  const ids = new Set(treeFor(entry.heroId).nodes.filter((n) => n.kind === 'sphere').map((n) => n.id));
  return { ...entry, treeSpheres: raw.treeSpheres.filter((id) => ids.has(id)) };
}

/** Essence back for a bought sphere the hero's tree no longer has. */
function lostSpheres(entry: Record<string, unknown>, heroId: string): number {
  if (!isStringArray(entry.treeSpheres)) return 0;
  const ids = new Set(treeFor(heroId).nodes.map((n) => n.id));
  return entry.treeSpheres.filter((id) => !ids.has(id)).length * SPHERE_PRICE.early;
}

/** Every hero's own buys added back to its element's pool. */
function poolBack(essence: Record<string, number>, roster: readonly RosterEntry[]): Record<string, number> {
  const out = { ...essence };
  for (const entry of roster) {
    const type = essenceTypeOf(rosterHeroes[entry.heroId]);
    if (entry.essenceSpent) out[type] = (out[type] ?? 0) + entry.essenceSpent;
  }
  return out;
}

/** A file written before the pool: stat steps poured and spheres since dropped are handed back in the hero's own element. */
function refundPours(essence: Record<string, number>, roster: unknown[]): Record<string, number> {
  const out = { ...essence };
  for (const entry of roster) {
    if (!isObject(entry) || typeof entry.heroId !== 'string' || !rosterHeroes[entry.heroId]) continue;
    const lost = lostSpheres(entry, entry.heroId);
    if (lost > 0) out[rosterHeroes[entry.heroId].types[0]] = (out[rosterHeroes[entry.heroId].types[0]] ?? 0) + lost;
    if (!isObject(entry.essenceSteps)) continue;
    const steps = Object.values(entry.essenceSteps).reduce<number>((sum, n) => sum + (isInt(n, 0) ? (n as number) : 0), 0);
    const type = rosterHeroes[entry.heroId].types[0];
    if (steps > 0) out[type] = (out[type] ?? 0) + legacyPourRefund(steps);
  }
  return out;
}

/** The second heroes a file written before rescues could hire without beating them. */
const HIRED_FIRST: readonly string[] = ['crimson', 'kappa', 'mordax'];

/** A file from when Fang waited in Wild's Edge: past the opening without him, he joins now. One still on its old trail meets him there. */
function welcomeFang(state: CampaignState): CampaignState {
  const ahead = state.expedition?.stops.some((stops) => stops.some((s) => s.heroId === FIRST_RESCUE_ID));
  if (state.roster.length < 2 || holdsHero(state, FIRST_RESCUE_ID) || ahead) return state;
  const content = { heroes: rosterHeroes, moves, progression: campaignProgression };
  return { ...joinHero(state, content, FIRST_RESCUE_ID, STARTING_LEVEL, state.seed + 43), rescued: state.rescued + 1 };
}

/** A file written before rescues: everyone beaten and waiting on a hire joins. The board's own regulars were never beaten, and the starters wait on Quill. */
function welcomeMet(state: CampaignState, met: Record<string, number>): CampaignState {
  const content = { heroes: rosterHeroes, moves, progression: campaignProgression };
  const freed = Object.entries(met).filter(([id]) => rosterHeroes[id] && !HIRED_FIRST.includes(id) && (!STARTER_IDS.includes(id) || state.interludes.includes(STARTERS_FREED_BY)));
  const home = freed.reduce((s, [id, level], i) => joinHero(s, content, id, level, state.seed + 47 + i), state);
  // A party already on a walk stays as it set out.
  return state.expedition ? { ...home, party: state.party } : home;
}

function decodeRescues(value: unknown, index: SaveContentIndex): Record<string, TypeId[]> {
  if (value === undefined) return {};
  if (!isObject(value)) reject('rescues is not an object');
  const out: Record<string, TypeId[]> = {};
  for (const [key, types] of Object.entries(value)) {
    if (!isStringArray(types) || types.some((t) => !index.typeIds.has(t as TypeId))) reject(`rescues.${key} is not a list of elements`);
    out[key] = [...types] as TypeId[];
  }
  return out;
}

function clearedGuardians(cleared: Record<string, number>): string[] {
  return Object.keys(cleared).flatMap((id) => locations[dungeons[id].locationId]?.guardianFinalEnemyId ?? []);
}

function decodeCamp(value: unknown): CampVisit {
  if (value === undefined) return EMPTY_CAMP;
  if (!isObject(value) || typeof value.homecoming !== 'boolean' || !isStringArray(value.welcomed) || !isInt(value.visits, 0)) reject('camp is not a camp');
  const visitor = typeof value.visitor === 'string' && campVisitors[value.visitor] ? value.visitor : null;
  return { homecoming: value.homecoming as boolean, visitor, gift: visitor ? decodeGift(value.gift) : null, hello: value.hello === true, welcomed: (value.welcomed as string[]).filter((id) => campVisitors[id]), visits: value.visits as number };
}

function decodeGift(value: unknown): CampGift | null {
  if (!isObject(value)) return null;
  if (value.kind === 'box' && isObject(value.essence) && Object.values(value.essence).every((n) => isInt(n, 0))) return { kind: 'box', essence: { ...(value.essence as Record<string, number>) } };
  if ((value.kind === 'candy' || value.kind === 'paint') && isInt(value.count, 1)) return { kind: value.kind, count: value.count as number };
  return null;
}

/** A file with coins was written before Paint was the one currency: coins carry over one for one, old Paint Drops at what a Palette's price rose by, held erasers at what they cost. */
function decodePaint(value: Record<string, unknown>): number {
  const count = (key: string) => (value[key] === undefined ? 0 : isInt(value[key], 0) ? (value[key] as number) : reject(`${key} is not a count`));
  if (!('coins' in value)) return count('paint');
  return count('coins') + count('paint') * LEGACY_DROP_WORTH + count('erasers') * LEGACY_ERASER_PRICE;
}

function decodeShop(value: unknown, index: SaveContentIndex): ShopShelf {
  if (value === undefined) return { stock: [], rotation: 0, rerolls: 0, boxes: 0 };
  if (!isObject(value) || !Array.isArray(value.stock) || !isInt(value.rotation, 0) || !isInt(value.rerolls, 0) || !isInt(value.boxes, 0)) reject('shop is not a shelf');
  const stock = value.stock.filter((o): o is PaletteOffer => isObject(o) && index.heroIds.has(o.heroId as string) && !!looks[o.lookId as string]);
  return { stock, rotation: value.rotation as number, rerolls: value.rerolls as number, boxes: value.boxes as number };
}

function decodeLooks(owned: unknown, wearing: unknown, index: SaveContentIndex): Pick<CampaignState, 'looks' | 'wearing'> {
  const out: Pick<CampaignState, 'looks' | 'wearing'> = { looks: {}, wearing: {} };
  if (owned !== undefined) {
    if (!isObject(owned)) reject('looks is not an object');
    for (const [heroId, ids] of Object.entries(owned)) {
      if (!index.heroIds.has(heroId) || !isStringArray(ids) || ids.some((id) => !looks[id])) reject(`looks.${heroId} is not a hero's looks`);
      out.looks[heroId] = [...(ids as string[])];
    }
  }
  if (wearing !== undefined) {
    if (!isObject(wearing)) reject('wearing is not an object');
    for (const [heroId, id] of Object.entries(wearing)) if (typeof id === 'string' && out.looks[heroId]?.includes(id)) out.wearing[heroId] = id;
  }
  return out;
}

/** Absent on a file written before items: the first clear's item, if a boss has fallen and nobody holds it. */
function decodeItems(value: unknown, roster: readonly RosterEntry[], cleared: Record<string, number>, index: SaveContentIndex): string[] {
  if (value === undefined) return Object.keys(cleared).length > 0 && !roster.some((e) => e.equipment.includes(FIRST_ITEM_ID)) ? [FIRST_ITEM_ID] : [];
  if (!isStringArray(value)) reject('items is not a list');
  for (const id of value as string[]) if (!index.equipmentIds.has(id)) reject(`items holds an unknown item ${id}`);
  return [...(value as string[])];
}

/** Absent on a file written before the interlude: counted won if the dungeon it guards was already walked. */
function decodeInterludes(value: unknown, order: readonly string[], cleared: Record<string, number>): string[] {
  if (value === undefined) return INTERLUDES.filter((i) => (cleared[order[i.place]] ?? 0) > 0).map((i) => i.id);
  if (!isStringArray(value)) reject('interludes is not a list');
  return [...(value as string[])];
}

/** Known dungeons in the saved order, any added since appended in the default order, the opening always first. */
function decodeOrder(value: unknown, dungeonIds: ReadonlySet<string>): string[] {
  if (value === undefined) return finaleLast(DUNGEON_ORDER.filter((id) => dungeonIds.has(id)));
  if (!isStringArray(value) || new Set(value).size !== value.length || value.some((id) => !dungeonIds.has(id))) reject('order is not a list of dungeons');
  const known = value as string[];
  const order = [...known, ...DUNGEON_ORDER.filter((id) => dungeonIds.has(id) && !known.includes(id))];
  return finaleLast([...order.filter((id) => dungeons[id].opening), ...order.filter((id) => !dungeons[id].opening)]);
}

function decodeMet(value: unknown, index: SaveContentIndex): Record<string, number> {
  const out = decodeCounts(value, 'met');
  for (const [id, level] of Object.entries(out)) if (!index.heroIds.has(id) || level < 1) reject(`met.${id} is not a hero met at a level`);
  return out;
}

function decodeForms(value: unknown, rosterIds: ReadonlySet<string>, index: SaveContentIndex): Record<string, string[]> {
  if (value === undefined) return {};
  if (!isObject(value)) reject('forms is not an object');
  const out: Record<string, string[]> = {};
  for (const [id, list] of Object.entries(value)) {
    if (!rosterIds.has(id) || !isStringArray(list) || list.some((f) => !index.evolutionPathIds.has(f))) reject(`forms.${id} is not a hero's forms`);
    out[id] = (list as string[]).map((f) => REPLACED_FORMS[f] ?? f);
  }
  return out;
}

/** Absent on a file written before Treasures: none owned. */
function decodeHoard(value: unknown, walked: CampaignState['maps']): Hoard {
  // A spot emptied before a Treasure lay there gives it now.
  const lying = Object.entries(walked).flatMap(([id, m]) => m.found.flatMap((spot) => maps[id]?.spots[spot]?.treasure ?? []));
  if (value === undefined) return { ...EMPTY_HOARD, found: lying };
  if (!isObject(value) || !isStringArray(value.found) || !isInt(value.missed, 0)) return reject('hoard is damaged');
  return { found: [...new Set([...value.found, ...lying])], made: decodeCounts(value.made, 'hoard.made'), materials: decodeCounts(value.materials, 'hoard.materials'), missed: value.missed as number };
}

function decodeCounts(value: unknown, name: string): Record<string, number> {
  if (value === undefined) return {};
  if (!isObject(value)) reject(`${name} is not an object`);
  const out: Record<string, number> = {};
  for (const [key, count] of Object.entries(value)) {
    if (!isInt(count, 0)) reject(`${name}.${key} is not a count`);
    out[key] = count as number;
  }
  return out;
}

const STOP_KINDS: ReadonlySet<StopKind> = new Set(['fight', 'elite', 'rescue', 'box', 'item', 'rest', 'boss', 'pair']);

function decodeExpedition(value: unknown, dungeonIds: ReadonlySet<string>, index: SaveContentIndex): Expedition | null {
  if (value === null || value === undefined) return null;
  if (!isObject(value)) reject('expedition is not an object');
  if (typeof value.dungeonId !== 'string' || !dungeonIds.has(value.dungeonId)) reject('expedition names no known dungeon');
  if (!isInt(value.rank, 1) || !isInt(value.floor, 0) || !isInt(value.unsecuredPaint ?? value.unsecuredCoins, 0) || !isInt(value.seed, 0)) reject('expedition has a bad count');
  // A walk saved before forks stands on its old line, the hero it held where it was.
  const stops = value.stops === undefined ? spineStops(dungeons[value.dungeonId].floors, decodeWanderer(value.wanderer, index)) : decodeStops(value.stops, index);
  const taken = value.taken === undefined ? Array.from({ length: value.floor as number }, () => 0) : value.taken;
  if (!Array.isArray(taken) || taken.some((i) => !isInt(i, 0))) reject('expedition.taken is not a list of stops');
  return {
    dungeonId: value.dungeonId,
    rank: value.rank as number,
    floor: value.floor as number,
    unsecuredPaint: (value.unsecuredPaint ?? value.unsecuredCoins) as number,
    seed: value.seed as number,
    stops,
    taken: taken as number[],
    ...decodeFreed(value.freed, index),
    ...decodeWalk(value.walk, value.dungeonId, value.rank as number),
  };
}

/** A walk on a map. A spot or path since redrawn puts the party back at the area's camp. */
function decodeWalk(value: unknown, dungeonId: string, area: number): Pick<Expedition, 'walk'> {
  const map = maps[dungeonId];
  if (value === undefined || !map) return {};
  if (!isObject(value) || typeof value.at !== 'string' || !isStringArray(value.beaten) || !isStringArray(value.rested)) reject('expedition.walk is not a walk');
  const spots = (ids: string[]) => ids.filter((id) => map.spots[id]);
  const used = { beaten: spots(value.beaten as string[]), rested: spots(value.rested as string[]) };
  const path = isObject(value.toward) ? pathsOf(map).find((p) => p.key === (value.toward as Record<string, unknown>).path) : undefined;
  const step = isObject(value.toward) ? value.toward.step : undefined;
  const lost = !map.spots[value.at] || (value.toward !== null && !(path && (path.from === value.at || path.to === value.at) && isInt(step, 0) && (step as number) < path.points.length));
  const camp = Object.keys(map.spots).find((id) => map.spots[id].kind === 'camp' && map.spots[id].area === area)!;
  const walk: Walk = lost ? { at: camp, toward: null, ...used } : { at: value.at, toward: path ? { path: path.key, step: step as number } : null, ...used };
  return { walk };
}

/** Anything a map no longer has is forgotten. */
function decodeMaps(value: unknown): Record<string, PlaceMemory> {
  if (value === undefined) return {};
  if (!isObject(value)) reject('maps is not an object');
  const out: Record<string, PlaceMemory> = {};
  for (const [id, held] of Object.entries(value)) {
    const map = maps[id];
    if (!map) continue;
    if (!isObject(held)) reject(`maps.${id} is not a place remembered`);
    const list = (key: keyof PlaceMemory, known: (id: string) => boolean): string[] => {
      const ids = held[key];
      return isStringArray(ids) ? ids.filter(known) : reject(`maps.${id}.${key} is not a list`);
    };
    const spot = (s: string) => !!map.spots[s];
    const gate = (g: string) => map.paths.some((p) => p.gate?.id === g);
    out[id] = { seen: list('seen', spot), walked: list('walked', (k) => pathsOf(map).some((p) => p.key === k)), open: list('open', gate), found: list('found', spot), freed: list('freed', spot), tried: list('tried', gate) };
  }
  return out;
}

function decodeStops(value: unknown, index: SaveContentIndex): Stop[][] {
  if (!Array.isArray(value)) reject('expedition.stops is not a list of floors');
  return value.map((floor) => {
    if (!Array.isArray(floor) || floor.length === 0) reject('expedition.stops holds an empty floor');
    return floor.map((stop): Stop => {
      if (isObject(stop) && stop.kind === 'wanderer') stop.kind = 'rescue';
      if (!isObject(stop) || typeof stop.kind !== 'string' || !STOP_KINDS.has(stop.kind as StopKind)) reject('expedition.stops holds an unknown stop');
      if (stop.heroId !== undefined && (typeof stop.heroId !== 'string' || !index.heroIds.has(stop.heroId))) reject('expedition.stops names an unknown hero');
      if (stop.itemId !== undefined && (typeof stop.itemId !== 'string' || !index.equipmentIds.has(stop.itemId))) reject('expedition.stops names an unknown item');
      if (stop.affixId !== undefined && typeof stop.affixId !== 'string') reject('expedition.stops holds a bad affix');
      const out: Stop = { kind: stop.kind as StopKind };
      if (stop.heroId !== undefined) out.heroId = stop.heroId as string;
      if (stop.itemId !== undefined) out.itemId = stop.itemId as string;
      if (stop.affixId !== undefined) out.affixId = stop.affixId as string;
      if (stop.keeper === true) out.keeper = true;
      if (stop.guardianIds !== undefined) {
        if (!isStringArray(stop.guardianIds) || stop.guardianIds.some((id) => !CHAMPION_IDS.includes(id))) reject('expedition.stops names an unknown Guardian');
        out.guardianIds = [...(stop.guardianIds as string[])];
      }
      return out;
    });
  });
}

function decodeInked(value: unknown, roster: readonly RosterEntry[], index: SaveContentIndex): FreedHero[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) reject('inked is not a list');
  const seen = new Set(roster.map((e) => e.heroId));
  return value.flatMap((hero): FreedHero[] => {
    if (!isObject(hero) || typeof hero.heroId !== 'string' || !index.heroIds.has(hero.heroId) || !isInt(hero.level, 1)) reject('inked holds something other than a hero at a level');
    if (seen.has(hero.heroId as string)) return [];
    seen.add(hero.heroId as string);
    return [{ heroId: hero.heroId as string, level: hero.level as number }];
  });
}

function decodeFreed(value: unknown, index: SaveContentIndex): Pick<Expedition, 'freed'> {
  if (value === undefined) return {};
  if (!isObject(value) || typeof value.heroId !== 'string' || !index.heroIds.has(value.heroId) || !isInt(value.level, 1)) reject('expedition.freed is not a hero at a level');
  return { freed: { heroId: value.heroId, level: value.level as number } };
}

function decodeWanderer(value: unknown, index: SaveContentIndex): { floor: number; heroId: string } | null {
  if (value === null || value === undefined) return null;
  if (!isObject(value) || !isInt(value.floor, 0) || typeof value.heroId !== 'string' || !index.heroIds.has(value.heroId)) reject('expedition.wanderer is not a hero on a floor');
  return { floor: value.floor as number, heroId: value.heroId as string };
}
