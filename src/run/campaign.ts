// The campaign (docs/campaign.md): heroes kept for good, a party of up to six set at the base and
// locked in for an expedition, a dungeon walked floor by floor, XP for every fight, and Paint
// banked at the exit. Pure state; the view and the save sit on top.

import type { HeroDefinition, MoveDefinition, StatKey, TypeId } from '../engine/content';
import type { CombatState, HeroLookup } from '../engine/state';
import { locations, type LocationDefinition } from '../data/locations';
import { rosterHeroes } from '../data/content';
import { LIBRARY_HAND_IDS, libraryHands } from '../data/enemies';
import { lineOf } from './lastPage';
import { addSketches } from './sketches';
import { DUNGEON_ORDER, DUNGEON_SLOTS, dungeons, type Dungeon, type DungeonDefinition, type DungeonRank, type FloorKind } from '../data/dungeons';
import { typeChart, WHEEL_ELEMENTS } from '../data/typechart';
import { resolveTypeMult } from '../engine/damage/typeMult';
import { createRosterEntry, createRunState, type RosterEntry } from './state';
import { gapScaledXp, grantXp, levelOf, MAX_LEVEL, xpForLevel } from './growth';
import { MOVE_CAP, type ProgressionTable } from './progression';
import { learnsetFor } from './learnset';
import { learnMoves, movePool, movesOnJoining, settleOnTree } from './moveBoard';
import { createRng, nextFloat } from '../engine/rng/seededRng';
import { openingSquad } from './squad';
import { mendRoster, recordWounds } from './wounds';
import { EMPTY_HOARD, materialsWon, treasureBonus, withTreasure, type Hoard } from './treasures';
import { goalEncounter, HOLD_LEVELS, type FightGoal, type GoalKind } from './fightGoals';
import { THIRD_FOE_ID, hallwayEncounter, withSpawnBodies, withSpawnHp, withThirdFoe } from './spawn';
import { doodleAtTier, doodles } from '../data/doodles';
import { titanspawn } from '../data/titanspawn';
import { championLevel, spawnTierFor } from './difficulty';
import { appendFinalEnemy, buildRivalEntry, generateFixedEncounter, growTo, type Encounter } from './enemyGen';
import { signatureEntry } from './signature';
import { challengerFor, counterTypeOf, guideBuild, plainQuillFor, rivalFor } from './rival';
import { APPRENTICE_ROSTER_ID, apprentices, QUILL_HERO_ID } from '../data/apprentice';
import { formsFor, wearForm } from './campaignForms';
import { isReaderHero } from '../data/readerHeroes';
import { gyms, type Gym } from '../data/gyms';
import { LOOKS } from '../data/looks';
import { ITEM_CATALOG } from '../data/itemCatalog';
import { ELITE_AFFIXES } from '../data/eliteAffixes';
import { dressElite } from './eliteAffixes';
import { sablesHeroes } from './sable';
import { drawRescues, FIRST_RESCUE_ID, inked, rankKey, RESCUE_HP, RESCUE_LEVEL_BONUS, RESCUE_ROSTER_ID, spendSpot } from './campaignRescue';

export const PARTY_SIZE = 6;
export const STARTING_LEVEL = 5;

/** A lizard trio, one of each element of the first triangle (docs/campaign.md §5). */
export const STARTER_IDS: readonly string[] = ['cinderKnight', 'tidecaller', 'sprig'];

/** The opening fight's Doodles stand here; winning it pays this much Paint. */
export const TUTORIAL_LEVEL = 3;
export const TUTORIAL_PAINT = 50;

/** XP an enemy pays each hero who fought it, a point a level, before the gap scales it; a boss twice. */
export const XP_PER_ENEMY_LEVEL = 4;
export const BOSS_XP_MULTIPLIER = 2;
/** Past this level the pay grows with the square of the level, as a level's cost does (docs/campaign.md §6a). */
export const XP_SQUARE_FROM = 10;

/** What one foe pays a hero of its own level. */
export function foeXp(level: number, boss: boolean): number {
  return XP_PER_ENEMY_LEVEL * level * Math.max(1, level / XP_SQUARE_FROM) * (boss ? BOSS_XP_MULTIPLIER : 1);
}

/** From this act an ordinary fight has a third Doodle on the bench. */
export const THIRD_FOE_ACT = 3;

/** What stands at one place on a floor (docs/campaign.md §7a). */
export type StopKind = 'fight' | 'elite' | 'rescue' | 'box' | 'item' | 'rest' | 'boss' | 'pair';

export interface Stop {
  kind: StopKind;
  /** The hero the ink holds here. */
  heroId?: string;
  /** The item lying here. */
  itemId?: string;
  /** The affix an Elite or a taken hero wears. */
  affixId?: string;
  /** Two of the chapters' Guardians, fought together in the Library; unset on a floor not yet reached. */
  guardianIds?: string[];
  /** The Shop's keeper is cornered here: the win saves them. */
  keeper?: boolean;
  /** Won or lost by something else than who is left standing. */
  goal?: GoalKind;
  /** The hero here ran from Sable: met by chance, and on no rank's tally. */
  runaway?: true;
}

/** The chapter, by its place in the order, whose walk finds the Shop's keeper: Chapter 4, once there is a collection to spend on. */
export const KEEPER_PLACE = 3;
/** Quill's word on the keeper, kept with the lessons once he has said it. */
export const KEEPER_LESSON = 'keeper';

/** A Library pair stands this many levels over the floor and pays Paint twice over, with a boss's essence and XP. */
export const PAIR_PAINT_REWARD = 2;

/** An Elite stands this many levels over the floor and pays this many times its Paint and essence. */
export const ELITE_LEVEL_BONUS = 2;
export const ELITE_REWARD = 2;
/** Once any boss has fallen, the odds a fork's treat is an item rather than an Essence Box. */
export const ITEM_CHANCE = 1 / 3;
/** The same odds while the player owns fewer items than a full party has hands. */
export const SHORT_ITEM_CHANCE = 1 / 2;
/** An Essence Box opens at random: this many piles, each worth this many foes of essence, sometimes a jackpot. */
export const BOX_PILE_COUNTS: readonly number[] = [2, 2, 3, 3, 3, 4];
export const BOX_PILE_FOES: readonly number[] = [1, 2, 2, 3, 3, 4, 5];
export const BOX_JACKPOT_CHANCE = 0.08;
export const BOX_JACKPOT = 3;
/** What a box draws from: every wheel element and Basic, alike. */
export const BOX_ELEMENTS: readonly TypeId[] = [...WHEEL_ELEMENTS, 'Basic'];

/** Foes' worth of essence at which a box is blue, purple, then gold: the colour its taps work up to says how much is in it. */
export const BOX_TIERS: readonly number[] = [8, 11, 15];

export function boxTier(essence: Record<string, number>, perFoe: number): number {
  const foes = Object.values(essence).reduce((sum, n) => sum + n, 0) / perFoe;
  return BOX_TIERS.filter((from) => foes >= from).length;
}

/** The Shop's shelf: this many Palettes, rolled anew each time the party comes home or a reroll is bought. */
export const SHOP_STOCK_SIZE = 6;
/** Shelf places kept for the party, so what is on sale is mostly for heroes in use. */
export const SHOP_PARTY_SPOTS = 2;

/** A pile this big can only be a jackpot: past what any plain pile holds. */
export function boxJackpotAt(perFoe: number): number {
  return perFoe * Math.max(...BOX_PILE_FOES) + 1;
}

export interface FreedHero {
  heroId: string;
  level: number;
}

export interface Expedition {
  dungeonId: string;
  rank: number;
  floor: number;
  /** Paint found on the walk: banked by the clear, lost with the fight that ends the expedition. */
  unsecuredPaint: number;
  seed: number;
  /** The stops on each floor, drawn when the expedition sets out; a floor of two is a fork. */
  stops: Stop[][];
  /** The stop taken on each floor passed. */
  taken: number[];
  /** The hero freed on this walk and the level it joins at: kept on the clear, lost with the walk. */
  freed?: FreedHero;
  /** Set on a chapter walked as a map (campaignMap.ts), which has no floors. */
  walk?: Walk;
}

/** Where a walk on a map stands, and what it has used up; a new walk starts with none of it. */
export interface Walk {
  /** The spot last stood on. */
  at: string;
  /** Stopped part-way along a path out of there, by its key and how many points in. */
  toward: { path: string; step: number } | null;
  /** Fights won, whose Doodles are back next time. */
  beaten: string[];
  /** Campfires used. */
  rested: string[];
}

/** What a map remembers for good, by spot, path key and gate id. */
export interface PlaceMemory {
  seen: string[];
  walked: string[];
  open: string[];
  found: string[];
  freed: string[];
  /** Gates the party has stood in front of. */
  tried: string[];
}

export interface CampaignState {
  version: 1;
  roster: RosterEntry[];
  /** Roster ids, leads first: who goes on the next expedition. */
  party: string[];
  /** Dungeon ids in campaign order: the opening, then the two the player picks between (`chapterChoice`). */
  order: string[];
  /** Highest rank cleared, per dungeon. */
  cleared: Record<string, number>;
  /** Boss clears, by `dungeonId:rank`. */
  clears: Record<string, number>;
  expedition: Expedition | null;
  /** Grows with each expedition, so every walk draws its own fights. */
  expeditions: number;
  /** Mixed into every walk's draws, so two campaigns don't meet the same heroes. */
  seed: number;
  /** Evolution forms each hero has opened, in the order opened (campaignForms.ts). */
  forms: Record<string, string[]>;
  /** Essence ever earned, by element: a pool that never falls, which every hero of it spends in full (docs/campaign.md §15). */
  essence: Record<string, number>;
  /** Heroes rescued so far. */
  rescued: number;
  /** Freed for good and still inked, waiting to be cleaned (campaignCleaning.ts). */
  inked: FreedHero[];
  /** Rescue spots spent, by `dungeonId:rank`: the element each gave (campaignRescue.ts). */
  rescues: Record<string, TypeId[]>;
  /** What each chapter walked as a map remembers, by dungeon id. */
  maps: Record<string, PlaceMemory>;
  /** Essence a first clear paid that waits on the player's pick of element. */
  bounty: number;
  /** The opening fight is still to win. */
  tutorial: boolean;
  /** Lessons already taught, by id (campaignLessons.ts). */
  lessons: string[];
  /** Interlude bosses beaten, by id (docs/campaign.md §17). */
  interludes: string[];
  /** Heroes who stood with Sable in the road: three while one is still to be taken, then those who ran and are not yet caught (sable.ts). */
  sable: string[];
  /** Items owned and held by nobody (docs/campaign.md §14); a held one is on its hero's `equipment`. */
  items: string[];
  /** Looks owned, by hero id (src/data/looks.ts). */
  looks: Record<string, string[]>;
  /** The look each hero wears, by hero id; absent wears its own colours. */
  wearing: Record<string, string>;
  /** The Shop's keeper has been saved, and trades at camp. */
  shopkeeper: boolean;
  /** The Shop's rotating shelf (campaignShop.ts). */
  shop: ShopShelf;
  /** Paint held: the one currency, spent at the Shop (docs/campaign.md §8d). */
  paint: number;
  /** Exp. Candy held: a level each, up to the highest hero's. */
  candy: number;
  /** Who is at camp between expeditions (campaignCamp.ts). */
  camp: CampVisit;
  /** Foes sketched in the Sketchbook, by line (sketches.ts). */
  sketched: string[];
  /** Sketchbook pages and notes already paid (sketchbook.ts). */
  claimed: string[];
  /** Treasures owned, and what the next is made of (treasures.ts). */
  hoard: Hoard;
  /** Which level roll the roster grew under; a save on an older one is re-rolled when read. */
  growthRule: number;
}

/** The fighting stats' fixed budget a level (2026-12-22). */
export const GROWTH_RULE = 2;

export type CampGift =
  | { kind: 'box'; essence: Record<string, number> }
  | { kind: 'candy' | 'paint'; count: number };

export interface CampVisit {
  /** The party is home and nobody has come to meet it yet. */
  homecoming: boolean;
  /** Who is at camp now, by visitor id (src/data/campVisitors.ts). */
  visitor: string | null;
  /** What the visitor brought, until the player takes it. */
  gift: CampGift | null;
  /** This visitor moved in this visit, and says hello rather than a usual line. */
  hello: boolean;
  /** Residents who have moved in and said hello. */
  welcomed: string[];
  /** Visits so far: every one draws its own visitor and gift. */
  visits: number;
}

export const EMPTY_CAMP: CampVisit = { homecoming: false, visitor: null, gift: null, hello: false, welcomed: [], visits: 0 };

/** One Palette for one hero the player holds. */
export interface PaletteOffer {
  heroId: string;
  lookId: string;
}

export interface ShopShelf {
  /** Palettes on the shelf now; one bought leaves its gap until the next roll. */
  stock: PaletteOffer[];
  /** Times rolled: every roll draws its own shelf. 0 is a shelf never rolled. */
  rotation: number;
  /** Rerolls bought since the party last came home: what the next one costs. */
  rerolls: number;
  /** Essence Boxes bought: every one opens to its own draw. */
  boxes: number;
}

export interface CampaignContent {
  heroes: Record<string, HeroDefinition>;
  moves: Record<string, MoveDefinition>;
  progression: ProgressionTable;
}

export function seeded(seed: number): () => number {
  let state = createRng(seed);
  return () => {
    const { value, nextState } = nextFloat(state);
    state = nextState;
    return value;
  };
}

/** A hero at `level`: its growth rolled level by level, with the pool moves its learnset had reached. */
export function campaignHero(content: CampaignContent, heroId: string, rosterId: string, level: number, random: () => number): RosterEntry {
  const hero = content.heroes[heroId];
  const fresh = createRosterEntry(rosterId, heroId, hero.moveIds);
  const grown = grantXp(fresh, hero, xpForLevel(level) - fresh.xp, random).entry;
  const learnset = learnsetFor(hero, content.progression, content.moves);
  return learnMoves(grown, movesOnJoining(learnset, movePool(hero, content.progression, content.moves), level));
}

export function createCampaign(content: CampaignContent, starterId: string, seed = Date.now()): CampaignState {
  const random = seeded(seed);
  const roster = [settleOnTree(campaignHero(content, starterId, starterId, STARTING_LEVEL, random))];
  const order = dungeonOrderFor(content.heroes[starterId].types[0]);
  return { version: 1, roster, party: [starterId], order, cleared: {}, clears: {}, expedition: null, expeditions: 0, seed: seed >>> 0, forms: {}, essence: {}, rescued: 0, inked: [], rescues: {}, maps: {}, bounty: 0, tutorial: true, lessons: [], interludes: [], sable: [], items: [], looks: {}, wearing: {}, shopkeeper: false, shop: { stock: [], rotation: 0, rerolls: 0, boxes: 0 }, paint: 0, candy: 0, camp: EMPTY_CAMP, sketched: [], claimed: [], hoard: EMPTY_HOARD, growthRule: GROWTH_RULE };
}

/** The opening, then the dungeon whose element the starter beats, then the one that pays its own; the rest keep their order. */
export function dungeonOrderFor(starterType: TypeId): string[] {
  const first = DUNGEON_ORDER.find((id) => dungeons[id].drops.length > 0 && resolveTypeMult(typeChart, starterType, [dungeons[id].drops[0]]) >= 2);
  const own = DUNGEON_ORDER.find((id) => id !== first && dungeons[id].drops.includes(starterType));
  const lead = [OPENING_DUNGEON_ID, first, own].filter((id): id is string => !!id);
  return finaleLast([...lead, ...DUNGEON_ORDER.filter((id) => !lead.includes(id))]);
}

/** The book's end stays the last chapter, whatever order the rest arrive in. */
export function finaleLast(order: readonly string[]): string[] {
  return [...order.filter((id) => !dungeons[id]?.finale), ...order.filter((id) => dungeons[id]?.finale)];
}

/** The chapters the Inkmaster writes back at the end: all between the opening and the Library, in the order they were met. */
function bookChapters(state: CampaignState): string[] {
  return state.order.filter((id) => dungeons[id] && !dungeons[id].finale && !dungeons[id].opening);
}

/** The Guardians the Library re-inks. */
export function gauntletPool(state: CampaignState): string[] {
  return bookChapters(state).flatMap((id) => {
    const guardian = locations[dungeons[id].locationId]?.guardianFinalEnemyId;
    return guardian ? [guardian] : [];
  });
}

/** Guardians already beaten on this walk, by the pairs taken. */
function foughtOnWalk(expedition: Expedition): string[] {
  return expedition.taken.flatMap((i, f) => expedition.stops[f]?.[i]?.guardianIds ?? []);
}

/** A Library floor as it is reached: two pairs of the Guardians not yet fought, sharing one when only three are left. */
export function gauntletFloor(pool: readonly string[], fought: readonly string[], seed: number): Stop[] {
  const random = seeded(seed);
  const left = pool.filter((id) => !fought.includes(id));
  for (let i = left.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [left[i], left[j]] = [left[j], left[i]];
  }
  if (left.length < 3) return [{ kind: 'pair', guardianIds: left.slice(0, 2) }];
  return [
    { kind: 'pair', guardianIds: [left[0], left[1]] },
    { kind: 'pair', guardianIds: left.length >= 4 ? [left[2], left[3]] : [left[2], left[0]] },
  ];
}

/** The Library's floors past the one the party stands on stay unread until it gets there. */
function stockGauntlet(state: CampaignState, expedition: Expedition): Expedition {
  const floor = expedition.floor;
  if (!expedition.stops[floor]?.every((stop) => stop.kind === 'pair' && !stop.guardianIds)) return expedition;
  const stops = expedition.stops.slice();
  stops[floor] = gauntletFloor(gauntletPool(state), foughtOnWalk(expedition), expedition.seed + floor * 13);
  return { ...expedition, stops };
}

/** The dungeon whose element the starter beats, wherever the player's pick put it. */
function preyDungeon(state: CampaignState): DungeonDefinition {
  return dungeons[dungeonOrderFor(rosterHeroes[state.roster[0].heroId].types[0])[1]];
}

/** A dungeon at its place in this campaign, with that place's ranks; the opening borrows the tutorial's Doodles from the one the starter beats. */
export function campaignDungeon(state: CampaignState, dungeonId: string): Dungeon {
  const slot = Math.max(0, state.order.indexOf(dungeonId));
  const definition = dungeons[dungeonId];
  const { tutorialDoodles, tutorialArrival } = definition.opening ? preyDungeon(state) : definition;
  return { ...definition, tutorialDoodles, tutorialArrival, ranks: DUNGEON_SLOTS[Math.min(slot, DUNGEON_SLOTS.length - 1)] };
}

/** The Rival walks beside the player until the first dungeon's Rank I falls (docs/campaign.md §16). */
export function isGuided(state: CampaignState): boolean {
  return (state.cleared[state.order[0]] ?? 0) === 0;
}

/** The opening fight: the starter and the guide against two weak Doodles of the element the starter beats. */
export function tutorialEncounter(state: CampaignState, content: CampaignContent): FloorEncounter {
  const party = [...partyEntries(state), guideEntry(state, content, state.seed + 3)];
  const player: Encounter = { run: { ...createRunState(), roster: party }, squad: openingSquad(party) };
  const ids = campaignDungeon(state, state.order[0]).tutorialDoodles.map((id) => doodleAtTier(id, spawnTierFor(1)));
  const ai = withSpawnBodies(generateFixedEncounter(state.seed + 7, ids, { ...titanspawn, ...doodles }, { level: TUTORIAL_LEVEL, mastery: 0 }), 1);
  return { player, ai, boss: false };
}

/** The opening fight won: its XP and its Paint. A loss costs nothing and is played again. */
export function winTutorial(state: CampaignState, content: CampaignContent, fight: FloorEncounter): { state: CampaignState; report: HeroGrowth[]; paint: number } {
  const levels = fight.ai.run.roster.map((entry) => levelOf(entry));
  const { state: grown, report } = awardXp(addSketches(state, foeIds(fight)), content, levels, false, state.seed + 11);
  return { state: { ...grown, paint: grown.paint + TUTORIAL_PAINT, tutorial: false }, report, paint: TUTORIAL_PAINT };
}

/** Won the opening fight and still alone with the guide: Fang is there, to be beaten and then washed clean. */
export function openingDue(state: CampaignState): boolean {
  return isGuided(state) && !state.tutorial && state.roster.length === 1;
}

/** The Doodle beside him, by starter: past its best hit, and inside that hit with the guide's splash under it. */
export const FANG_DOODLE_HP: Record<string, number> = { cinderKnight: 235, tidecaller: 185, sprig: 175 };

/** Fang in the ink and a Doodle, at his own HP where a later rescue stands at more, against the starter and the guide. */
export function fangEncounter(state: CampaignState, content: CampaignContent): FloorEncounter {
  const party = [...partyEntries(state), guideEntry(state, content, state.seed + 23)];
  const player: Encounter = { run: { ...createRunState(), roster: party }, squad: openingSquad(party) };
  const ids = campaignDungeon(state, state.order[0]).tutorialDoodles.slice(0, 1).map((id) => doodleAtTier(id, spawnTierFor(1)));
  const drawn = withSpawnBodies(generateFixedEncounter(state.seed + 29, ids, { ...titanspawn, ...doodles }, { level: TUTORIAL_LEVEL, mastery: 0 }), 1);
  const [doodle] = withSpawnHp(drawn, drawn.run.roster.map((e) => e.rosterId), FANG_DOODLE_HP[state.roster[0].heroId]).run.roster;
  const fang = campaignHero(content, FIRST_RESCUE_ID, RESCUE_ROSTER_ID, STARTING_LEVEL, seeded(state.seed + 37));
  const ai: Encounter = { run: { ...drawn.run, roster: [doodle, fang] }, squad: { activeIds: [doodle.rosterId, fang.rosterId], benchIds: [] } };
  return { player, ai, boss: false };
}

/** Fang beaten: XP, and he waits on the Paint. A loss costs nothing and is played again. */
export function winFang(state: CampaignState, content: CampaignContent, fight: FloorEncounter): { state: CampaignState; report: HeroGrowth[] } {
  const levels = fight.ai.run.roster.map((entry) => levelOf(entry));
  const { state: grown, report } = awardXp(addSketches(state, foeIds(fight)), content, levels, false, state.seed + 31);
  return { state: { ...grown, rescued: grown.rescued + 1, inked: [...grown.inked, { heroId: FIRST_RESCUE_ID, level: STARTING_LEVEL }] }, report };
}

/** A hero joins at `level`, into the party if a seat is free. */
export function joinHero(state: CampaignState, content: CampaignContent, heroId: string, level: number, seed: number): CampaignState {
  if (state.roster.some((e) => e.heroId === heroId)) return state;
  const entry = withTreasure(settleOnTree(campaignHero(content, heroId, heroId, level, seeded(seed))), state.hoard, content.heroes[heroId]);
  const party = state.party.length < PARTY_SIZE ? [...state.party, heroId] : state.party;
  return { ...state, roster: [...state.roster, entry], party };
}

export function itemsOwned(state: CampaignState): string[] {
  return [...state.items, ...state.roster.flatMap((e) => e.equipment)];
}

/** Early items of the dungeon's elements that the player holds nowhere yet; never the first clear's. */
export function itemPool(state: CampaignState, dungeon: DungeonDefinition): string[] {
  const owned = new Set([...itemsOwned(state), FIRST_ITEM_ID]);
  return ITEM_CATALOG.filter((item) => item.tier === 'early' && !!item.requiresType && dungeon.drops.includes(item.requiresType) && !owned.has(item.id)).map((item) => item.id);
}

/**
 * The walk's stops. The spine's opening fight, Rest and boss stand alone. Of the three later fight
 * floors one is a fork of a treat (a box or an item) against a hero to rescue, always the floor after
 * the Rest, or against a fight once the rank has nobody left; one an Elite beside a fight; one a
 * plain fight. Every walk keeps three fights.
 */
export function drawStops(state: CampaignState, dungeon: Dungeon, rank: number, heroes: Record<string, HeroDefinition>, seed: number): Stop[][] {
  if (dungeon.finale) {
    const pool = gauntletPool(state);
    return dungeon.floors.map((kind, i): Stop[] => (kind !== 'fight' ? [{ kind }] : i === 0 ? gauntletFloor(pool, [], seed) : [{ kind: 'pair' }, { kind: 'pair' }]));
  }
  const random = seeded(seed);
  const pick = <T>(list: readonly T[]): T => list[Math.floor(random() * list.length)];
  const lost = drawRescues(state, heroes, dungeon.id, rank, random);
  const items = Object.keys(state.cleared).length > 0 ? itemPool(state, dungeon) : [];
  const treat: Stop = items.length > 0 && random() < (itemsOwned(state).length < PARTY_SIZE ? SHORT_ITEM_CHANCE : ITEM_CHANCE) ? { kind: 'item', itemId: pick(items) } : { kind: 'box' };
  const forks = dungeon.floors.map((kind, i) => (kind === 'fight' && i > 0 ? i : -1)).filter((i) => i >= 0);
  for (let i = forks.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [forks[i], forks[j]] = [forks[j], forks[i]];
  }
  if (lost.length > 0) {
    // After the Rest, unless the Rest is the last stop before the Guardian.
    const rest = dungeon.floors.indexOf('rest');
    const rescueFloor = dungeon.floors[rest + 1] === 'fight' ? rest + 1 : rest - 2;
    forks.unshift(...forks.splice(forks.indexOf(rescueFloor), 1));
  }
  const [treatFloor, eliteFloor, plainFloor] = forks;
  const cornered = !state.shopkeeper && dungeon.id === state.order[KEEPER_PLACE];
  // The tutorial's walk has no forks: the taken hero's floor and the Elite's are their first stop alone.
  const guided = isGuided(state) && dungeon.id === state.order[0];
  const rescues = lost.map((heroId): Stop => ({ kind: 'rescue', heroId, ...(guided ? {} : { affixId: pick(ELITE_AFFIXES).id }) }));
  return dungeon.floors.map((kind, i): Stop[] => {
    if (guided && kind === 'fight') return [i === treatFloor && rescues[0] ? rescues[0] : { kind: 'fight' }];
    if (kind !== 'fight') return [{ kind }];
    if (i === treatFloor) return [rescues[0] ?? { kind: 'fight' }, treat, ...rescues.slice(1)];
    if (i === eliteFloor) return [{ kind: 'fight' }, { kind: 'elite', affixId: pick(ELITE_AFFIXES).id }];
    return [cornered && i === plainFloor ? { kind: 'fight', keeper: true } : { kind: 'fight' }];
  });
}

/** One stop a floor, the spine as it stands: what a walk saved before forks resumes on. */
export function spineStops(floors: readonly FloorKind[], rescue: { floor: number; heroId: string } | null): Stop[][] {
  return floors.map((kind, i) => [rescue?.floor === i ? { kind: 'rescue', heroId: rescue.heroId } : { kind }]);
}

export function setParty(state: CampaignState, rosterIds: readonly string[]): CampaignState {
  const known = new Set(state.roster.map((e) => e.rosterId));
  const party = [...new Set(rosterIds)].filter((id) => known.has(id)).slice(0, PARTY_SIZE);
  return { ...state, party };
}

/** A kit move and a spare one trade places; a spare move into a kit with room just joins it. */
export function swapMove(state: CampaignState, rosterId: string, outId: string | null, inId: string): CampaignState {
  const roster = state.roster.map((entry) => {
    if (entry.rosterId !== rosterId || !entry.spareMoveIds.includes(inId)) return entry;
    if (outId === null || !entry.unlockedMoveIds.includes(outId)) {
      if (entry.unlockedMoveIds.length >= MOVE_CAP) return entry;
      return { ...entry, unlockedMoveIds: [...entry.unlockedMoveIds, inId], spareMoveIds: entry.spareMoveIds.filter((id) => id !== inId) };
    }
    return {
      ...entry,
      unlockedMoveIds: entry.unlockedMoveIds.map((id) => (id === outId ? inId : id)),
      spareMoveIds: [...entry.spareMoveIds.filter((id) => id !== inId), outId],
    };
  });
  return { ...state, roster };
}

/** The first boss clear always drops this: one heal, once a fight, that suits any hero. */
export const FIRST_ITEM_ID = 'heartLocket';

/** Gives a hero an item from the stash or off another hero, the one it held going back to the stash or, for a trade, to that hero; null takes it off. */
export function holdItem(state: CampaignState, rosterId: string, itemId: string | null): CampaignState {
  const entry = state.roster.find((e) => e.rosterId === rosterId);
  const donor = itemId === null ? undefined : state.roster.find((e) => e.rosterId !== rosterId && e.equipment.includes(itemId));
  if (!entry || state.expedition || (itemId !== null && !state.items.includes(itemId) && !donor)) return state;
  if (itemId !== null && entry.equipment.includes(itemId)) return state;
  const stash = [...state.items];
  if (itemId !== null && !donor) stash.splice(stash.indexOf(itemId), 1);
  const items = donor ? stash : [...stash, ...entry.equipment];
  const roster = state.roster.map((e) =>
    e.rosterId === rosterId ? { ...e, equipment: itemId === null ? [] : [itemId] } : e === donor ? { ...e, equipment: entry.equipment } : e,
  );
  return { ...state, roster, items };
}

/** Kept with the lessons once the player has picked which of the two comes first. */
export const CHAPTER_PICKED = 'chapterPicked';

/** The two chapters past the opening while the player has yet to pick between them; none once either is walked. */
export function chapterChoice(state: CampaignState): [string, string] | null {
  const [opening, one, other] = state.order;
  if (state.lessons.includes(CHAPTER_PICKED) || !state.cleared[opening] || state.cleared[one] || state.cleared[other]) return null;
  return [one, other];
}

/** One of the two picked: it comes next, at the next chapter's levels, and the other right after it. */
export function pickChapter(state: CampaignState, dungeonId: string): CampaignState {
  const pair = chapterChoice(state);
  if (!pair?.includes(dungeonId)) return state;
  const other = pair.find((id) => id !== dungeonId)!;
  return { ...state, order: [state.order[0], dungeonId, other, ...state.order.slice(3)], lessons: [...state.lessons, CHAPTER_PICKED] };
}

export function rankOf(dungeon: Dungeon, rank: number): DungeonRank {
  const found = dungeon.ranks.find((r) => r.rank === rank);
  if (!found) throw new Error(`${dungeon.id} has no rank ${rank}`);
  return found;
}

/** The dungeon before this one in campaign order, whose Rank I clear opens it, once its Reader is beaten too. */
export function dungeonBefore(state: CampaignState, dungeonId: string): string | null {
  const index = state.order.indexOf(dungeonId);
  return index > 0 ? state.order[index - 1] : null;
}

/** The Reader still standing between this dungeon and the one before it. */
export function gymBefore(state: CampaignState, dungeonId: string): Gym | null {
  const before = dungeonBefore(state, dungeonId);
  return gyms.find((g) => g.dungeonId === before && !state.interludes.includes(g.bouts[0].id)) ?? null;
}

/** The book's first ending has played. */
export function bookEnded(state: CampaignState): boolean {
  return !!state.clears[`${FINALE_DUNGEON_ID}:1`];
}

export function dungeonOpen(state: CampaignState, dungeonId: string): boolean {
  const place = state.order.indexOf(dungeonId);
  const walked = (state.cleared[dungeonId] ?? 0) > 0;
  if (!walked && INTERLUDES.some((interlude) => interlude.place === place && !interludeWon(state, interlude))) return false;
  if (!walked && gymBefore(state, dungeonId)) return false;
  const before = dungeonBefore(state, dungeonId);
  return before === null || (state.cleared[before] ?? 0) >= 1;
}

/** What still stands between the party and a shut chapter, in the order it falls: the rank before it, or that chapter's Reader, then Quill. */
export function chapterWaitsOn(state: CampaignState, dungeonId: string): { clear: string | null; reader: Gym | null; quill: boolean } {
  const before = dungeonBefore(state, dungeonId);
  const place = state.order.indexOf(dungeonId);
  return {
    clear: before && (state.cleared[before] ?? 0) < 1 ? before : null,
    reader: gymBefore(state, dungeonId),
    quill: INTERLUDES.some((i) => i.place === place && !interludeWon(state, i)),
  };
}

/** The rank that waits on more than the one below it: the interlude it names, or the book's first ending. */
export const GATED_RANK = 3;

/** A rank opens once the dungeon is open and the rank below it is cleared; a chapter's Rank III waits on its gate too. */
export function rankOpen(state: CampaignState, dungeon: Dungeon, rank: number): boolean {
  const gate = dungeon.ranks.find((r) => r.rank === rank)?.opensAfter;
  const shut = rank >= GATED_RANK && !dungeon.finale && !(gate ? state.interludes.includes(gate) : bookEnded(state));
  return dungeonOpen(state, dungeon.id) && rank <= (state.cleared[dungeon.id] ?? 0) + 1 && !shut;
}

export function partyEntries(state: CampaignState): RosterEntry[] {
  return state.party.map((id) => state.roster.find((e) => e.rosterId === id)).filter((e): e is RosterEntry => !!e);
}

export function startExpedition(state: CampaignState, content: CampaignContent, dungeon: Dungeon, rank: number): CampaignState {
  if (state.party.length === 0 || !rankOpen(state, dungeon, rank)) return state;
  const roster = mendRoster({ ...createRunState(), roster: state.roster }).roster;
  const seed = (state.seed + state.expeditions * 7919 + rank) >>> 0;
  return {
    ...state,
    roster,
    expedition: { dungeonId: dungeon.id, rank, floor: 0, unsecuredPaint: 0, seed, stops: drawStops(state, dungeon, rank, content.heroes, seed + 17), taken: [] },
    expeditions: state.expeditions + 1,
  };
}

export function currentFloor(state: CampaignState, dungeon: Dungeon): FloorKind | null {
  const kind = state.expedition ? currentStops(state)[0]?.kind ?? dungeon.floors[state.expedition.floor] : undefined;
  return kind === undefined ? null : kind === 'rest' || kind === 'boss' ? kind : 'fight';
}

/** The stops on the floor the party stands at. */
export function currentStops(state: CampaignState): Stop[] {
  const expedition = state.expedition;
  return expedition ? expedition.stops[expedition.floor] ?? [] : [];
}

/** Up a floor, the stop taken recorded. */
function advance(expedition: Expedition, stopIndex: number, paint: number): Expedition {
  return { ...expedition, floor: expedition.floor + 1, unsecuredPaint: expedition.unsecuredPaint + paint, taken: [...expedition.taken, stopIndex] };
}

/** How many fight floors stand before `floor`: the index into the rank's levels. */
function fightIndexAt(dungeon: Dungeon, floor: number): number {
  return dungeon.floors.slice(0, floor).filter((f) => f === 'fight').length;
}

/** The act from which a Guardian and its partner plan their turns: every rank but Rank I of the book's first four places. */
const PLANNING_ACT = 3;

export interface FloorEncounter {
  /** Its side plans its turns (run/pilot.ts) rather than drawing them: a Guardian from PLANNING_ACT. */
  plans?: boolean;
  player: Encounter;
  ai: Encounter;
  boss: boolean;
  /** The stop fought, by its place on the floor. */
  stopIndex?: number;
  /** What wins or loses it, besides a wiped side. */
  goal?: FightGoal;
  /** The spot fought on a map; one that `returns` is there again after the win. */
  spot?: { id: string; index: number; stop: Stop; level: number; returns: boolean };
}

/** The level of a fight floor. */
export function floorLevel(dungeon: Dungeon, rank: DungeonRank, floor: number): number {
  return rank.fightLevels[Math.min(fightIndexAt(dungeon, floor), rank.fightLevels.length - 1)];
}

/** Quill as the starter's guide: a Basic body at the starter's level, earning nothing and carrying nothing. */
export function guideEntry(state: CampaignState, content: CampaignContent, seed: number): RosterEntry {
  const starter = state.roster[0];
  const build = guideBuild();
  return growTo(createRosterEntry(APPRENTICE_ROSTER_ID, build.heroId, build.moveIds), apprentices[build.heroId], levelOf(starter), createRng(seed)).entry;
}

/** The fight at a stop on the expedition's current floor: the party (and the guide) against Doodles, an Elite, a taken hero beside one, or the boss. */
export function floorEncounter(
  state: CampaignState,
  content: CampaignContent,
  dungeon: Dungeon,
  location: LocationDefinition,
  enemies: HeroLookup,
  stopIndex = 0
): FloorEncounter {
  const expedition = state.expedition!;
  const rank = rankOf(dungeon, expedition.rank);
  const stop = expedition.stops[expedition.floor]?.[stopIndex] ?? { kind: dungeon.floors[expedition.floor] };
  // The fork's first stop keeps the floor's old seed, so a plain fight draws what it always drew.
  const seed = expedition.seed * 31 + expedition.floor + stopIndex * 7;
  return stopEncounter(state, content, dungeon, location, enemies, { stop, rank, level: floorLevel(dungeon, rank, expedition.floor), seed, stopIndex });
}

/** The fight a stop holds, at the level and seed of the ground it stands on. */
export function stopEncounter(
  state: CampaignState,
  content: CampaignContent,
  dungeon: Dungeon,
  location: LocationDefinition,
  enemies: HeroLookup,
  at: { stop: Stop; rank: DungeonRank; level: number; seed: number; stopIndex?: number }
): FloorEncounter {
  const expedition = state.expedition!;
  const { stop, rank, seed, stopIndex = 0 } = at;
  const guided = isGuided(state);
  const party = guided ? [...partyEntries(state), guideEntry(state, content, seed + 3)] : partyEntries(state);
  const playerRun = { ...createRunState(), roster: party };
  const player: Encounter = { run: playerRun, squad: openingSquad(party) };
  if (stop.kind === 'boss' && dungeon.finale) return { player, ai: lastPageEncounter(state, content, rank, enemies, seed), boss: true, stopIndex };
  if (stop.kind === 'boss') return { player, ai: bossEncounter(content, dungeon, rank, location, enemies, seed, rank.rival && !guided), boss: true, plans: rank.act >= PLANNING_ACT, stopIndex };
  if (stop.kind === 'pair') {
    const pair = stop.guardianIds ?? gauntletFloor(gauntletPool(state), foughtOnWalk(expedition), expedition.seed + expedition.floor * 13)[stopIndex]?.guardianIds ?? [];
    return { player, ai: pairEncounter(pair, enemies, seed, at.level), boss: false, stopIndex };
  }
  const level = at.level + (stop.kind === 'elite' ? ELITE_LEVEL_BONUS : 0);
  const ground = dungeon.opening ? { ...location, spawnTypes: [preyDungeon(state).drops[0]] } : location;
  const ai = hallwayEncounter(ground, rank.act, seed, 1, { level, mastery: 0 });
  if (stop.kind === 'elite') return { player, ai: dressElite(ai, { affixIds: stop.affixId ? [stop.affixId] : [], fieldEffectId: '' }, enemies), boss: false, stopIndex };
  if (stop.goal) return { ...goalEncounter(stop.goal, player, ground, { act: rank.act, level, seed }), boss: false, stopIndex };
  if (stop.kind !== 'rescue' || !stop.heroId) {
    const third = rank.act >= THIRD_FOE_ACT && !guided;
    return { player, ai: third ? withThirdFoe(ai, hallwayEncounter(ground, rank.act, seed + 900, 1, { level, mastery: 0 })) : ai, boss: false, stopIndex };
  }
  const taken = campaignHero(content, stop.heroId, RESCUE_ROSTER_ID, level + (guided ? 0 : RESCUE_LEVEL_BONUS), seeded(seed + 5));
  const roster = guided ? [taken] : [taken, ...ai.run.roster.slice(0, 1)];
  const side: Encounter = { run: { ...ai.run, roster }, squad: { activeIds: [roster[0].rosterId, roster[1]?.rosterId ?? null], benchIds: [] } };
  const dressed = stop.affixId ? dressElite(side, { affixIds: [stop.affixId], fieldEffectId: '' }, { ...enemies, ...content.heroes }) : side;
  return { player, ai: inked(dressed, content.heroes, RESCUE_HP), boss: false, stopIndex };
}

/** Fights' worth of Paint and essence a stop pays. */
export const rewardFor = (stop: Stop): number => (stop.kind === 'elite' || stop.goal ? ELITE_REWARD : 1);

/** The Guardian's unpaid bench (DungeonRank.bench): no XP and no essence, so a harder boss speeds nothing up. */
const BENCH_ID = 'bossBench';
const isBench = (e: RosterEntry) => e.rosterId.startsWith(BENCH_ID);

/** The foes that leave essence: all but a third Doodle, so a longer fight fills no tree faster. */
export function essenceFoes(side: readonly RosterEntry[]): string[] {
  return side.filter((e) => e.rosterId !== THIRD_FOE_ID && !isBench(e)).map((e) => e.heroId);
}

/** Two Guardians from the chapters behind, at the Library's floor level, both on the field. */
function pairEncounter(guardianIds: readonly string[], enemies: HeroLookup, seed: number, level: number): Encounter {
  let encounter: Encounter = { run: createRunState(), squad: { activeIds: [null, null], benchIds: [] } };
  guardianIds.forEach((id, i) => (encounter = appendFinalEnemy(encounter, id, enemies, seed + i * 3, { level, mastery: 0 })));
  const ids = encounter.run.roster.map((r) => r.rosterId);
  return { run: encounter.run, squad: { activeIds: [ids[0] ?? null, ids[1] ?? null], benchIds: ids.slice(2) } };
}

/**
 * The book's last fight (docs/campaign.md §13): the Inkmaster's Hands, writing every chapter of this
 * campaign back at the party, and Quill behind them, written in against the starter one last time.
 */
function lastPageEncounter(state: CampaignState, content: CampaignContent, rank: DungeonRank, enemies: HeroLookup, seed: number): Encounter {
  const scaling = { level: rank.bossLevel, mastery: 0 };
  const lines = bookChapters(state).flatMap((id) => {
    const location = locations[dungeons[id].locationId];
    const type = location?.guardianFinalEnemyId ? enemies[location.guardianFinalEnemyId]?.types[0] : undefined;
    return type ? [lineOf(type, location.name)] : [];
  });
  let encounter: Encounter = { run: createRunState(), squad: { activeIds: [null, null], benchIds: [] } };
  LIBRARY_HAND_IDS.forEach((id, i) => (encounter = appendFinalEnemy(encounter, id, libraryHands, seed + i * 3, scaling)));
  const hands = encounter.run.roster.map((e) => ({ ...e, inkLines: lines }));
  const quill = challengerFor(content.heroes[state.roster[0].heroId].types[0], rank.act);
  // Once written into the margin he stands with the party, and the book has no part left for him.
  const written = state.roster.some((e) => e.heroId === QUILL_HERO_ID);
  const quillEntry = written ? null : buildRivalEntry(APPRENTICE_ROSTER_ID, quill.heroId, quill.moveIds, apprentices, seed + 7, scaling);
  const roster = quillEntry ? [...hands, quillEntry] : hands;
  const ids = roster.map((r) => r.rosterId);
  return { run: { ...encounter.run, roster }, squad: { activeIds: [ids[0] ?? null, ids[1] ?? null], benchIds: ids.slice(2) } };
}

/** The Guardian, and beside it the chapter's Reader's own hero, or Quill where no Reader stands. */
function bossEncounter(content: CampaignContent, dungeon: Dungeon, rank: DungeonRank, location: LocationDefinition, enemies: HeroLookup, seed: number, withPartner: boolean): Encounter {
  const kit = dungeon.bossKits[rank.rank];
  const item = dungeon.bossItems?.[rank.rank];
  const grants = dungeon.bossGrants?.[rank.rank];
  const scaling = { level: rank.bossLevel, mastery: 0 };
  let encounter: Encounter = { run: createRunState(), squad: { activeIds: [null, null], benchIds: [] } };
  const guardianId = location.guardianFinalEnemyId;
  if (guardianId) encounter = appendFinalEnemy(encounter, guardianId, enemies, seed, scaling);
  if (guardianId && (kit || item || grants)) {
    const roster = encounter.run.roster.map((e) => (e.heroId === guardianId ? { ...e, ...(kit ? { unlockedMoveIds: [...kit] } : {}), ...(item ? { equipment: [item] } : {}), ...(grants ? { bonusStatGrants: grants } : {}) } : e));
    encounter = { ...encounter, run: { ...encounter.run, roster } };
  }
  if (!withPartner) {
    const leads = encounter.run.roster.map((r) => r.rosterId);
    return { run: encounter.run, squad: { activeIds: [leads[0] ?? null, leads[1] ?? null], benchIds: leads.slice(2) } };
  }
  const partner = signatureEntry(content, dungeon.id, championLevel(rank.bossLevel), seeded(seed + 1)) ?? quillBeside(rank, location, seed + 1);
  const escorts = rank.escorts ? hallwayEncounter(location, rank.act, seed + 5, 0, scaling).run.roster.slice(0, rank.escorts) : [];
  const bench = rank.bench ? hallwayEncounter(location, rank.act, seed + 5, 0, scaling).run.roster.slice(0, rank.bench).map((e, i) => ({ ...e, rosterId: `${BENCH_ID}${i}` })) : [];
  const roster = [...encounter.run.roster, ...(partner ? [partner] : []), ...escorts, ...bench];
  const leads = roster.map((r) => r.rosterId);
  return { run: { ...encounter.run, roster }, squad: { activeIds: [leads[0] ?? null, leads[1] ?? null], benchIds: leads.slice(2) } };
}

/** Quill in the Location's element. */
function quillBeside(rank: DungeonRank, location: LocationDefinition, seed: number): RosterEntry | null {
  const rival = rivalFor({ locationIds: Array.from({ length: rank.act }, () => location.id), actNumber: rank.act });
  return buildRivalEntry(APPRENTICE_ROSTER_ID, rival.heroId, rival.moveIds, apprentices, seed, { level: rank.bossLevel, mastery: 0 });
}

export interface HeroGrowth {
  rosterId: string;
  heroId: string;
  xp: number;
  fromLevel: number;
  toLevel: number;
  /** What the levels crossed rolled, stat by stat. */
  gained: Partial<Record<StatKey, number>>;
}

/** From this act a Guardian's drop is a mid-tier item, once there is one left. */
export const MID_ITEM_ACT = 4;

/**
 * The item this clear would pay: a rank's first, its Guardian's own at Rank III and one off the catalog below it.
 * A repeat pays one only while the player owns fewer items than ranks cleared, which is how an older save catches up.
 */
export function prizeFor(state: CampaignState, dungeon: Dungeon, rank: number, heroes: Record<string, HeroDefinition>): string | null {
  if (dungeon.finale) return null;
  const owned = itemsOwned(state);
  const first = (state.clears[rankKey(dungeon.id, rank)] ?? 0) === 0;
  const own = dungeon.bossItems?.[rank];
  if (own) return first && !owned.includes(own) ? own : null;
  if (!first && owned.length >= Object.keys(state.clears).length) return null;
  return catalogDrop(state, dungeon, rankOf(dungeon, rank), heroes);
}

/** One nobody holds yet, for an element the roster fights with, the chapter's own elements first. */
function catalogDrop(state: CampaignState, dungeon: Dungeon, rank: DungeonRank, heroes: Record<string, HeroDefinition>): string | null {
  const owned = new Set([...itemsOwned(state), FIRST_ITEM_ID]);
  const fielded = new Set(state.roster.flatMap((e) => heroes[e.heroId]?.types ?? []));
  const left = ITEM_CATALOG.filter((item) => item.requiresType && fielded.has(item.requiresType) && !owned.has(item.id));
  const tier = (t: string) => left.filter((item) => item.tier === t);
  const pool = [...(rank.act >= MID_ITEM_ACT ? [tier('mid')] : []), tier('early'), tier('mid')].find((list) => list.length > 0) ?? [];
  const local = pool.filter((item) => dungeon.drops.includes(item.requiresType!));
  const list = local.length > 0 ? local : pool;
  if (list.length === 0) return null;
  return list[Math.floor(seeded(state.seed + state.order.indexOf(dungeon.id) * 101 + rank.rank * 7)() * list.length)].id;
}

/** XP for one won fight, enemy by enemy on the level gap, to every party hero. */
export function awardXp(state: CampaignState, content: CampaignContent, enemyLevels: readonly number[], boss: boolean, seed: number): { state: CampaignState; report: HeroGrowth[] } {
  const random = seeded(seed);
  const party = new Set(state.party);
  const report: HeroGrowth[] = [];
  const roster = state.roster.map((entry) => {
    if (!party.has(entry.rosterId)) return entry;
    const hero = content.heroes[entry.heroId];
    const fromLevel = levelOf(entry);
    const xp = Math.round(enemyLevels.reduce(
      (sum, level) => sum + gapScaledXp(foeXp(level, boss), level, fromLevel),
      0
    ) * (1 + treasureBonus(state.hoard).xpShare));
    const { entry: next, gained } = grantXp(entry, hero, xp, random);
    report.push({ rosterId: entry.rosterId, heroId: entry.heroId, xp, fromLevel, toLevel: levelOf(next), gained });
    return next;
  });
  return { state: { ...state, roster }, report };
}

/** One Exp. Candy fed to a hero: a whole level, never past the highest hero's level. */
export function feedCandy(state: CampaignState, content: CampaignContent, rosterId: string): { state: CampaignState; growth: HeroGrowth | null } {
  const entry = state.roster.find((e) => e.rosterId === rosterId);
  if (!entry || state.candy <= 0 || levelOf(entry) >= candyCap(state)) return { state, growth: null };
  const hero = content.heroes[entry.heroId];
  const fromLevel = levelOf(entry);
  const xp = xpForLevel(fromLevel + 1) - entry.xp;
  const { entry: next, gained } = grantXp(entry, hero, xp, seeded(state.seed * 17 + entry.xp + 3));
  const roster = state.roster.map((e) => (e.rosterId === rosterId ? next : e));
  return { state: { ...state, roster, candy: state.candy - 1 }, growth: { rosterId, heroId: entry.heroId, xp, fromLevel, toLevel: levelOf(next), gained } };
}

/** How high a candy lifts: the highest hero held, so it catches a hero up and never pushes one ahead. */
export function candyCap(state: CampaignState): number {
  return Math.max(...state.roster.map(levelOf));
}

export interface FloorWon {
  state: CampaignState;
  report: HeroGrowth[];
  /** What the fight paid, a rank's first-clear Paint with it. */
  paint: number;
  /** The dungeon is cleared: all Paint found is banked and the party is home. */
  cleared: boolean;
  /** Essence the foes left, by element, banked at once. */
  essence: Record<string, number>;
  /** The hero freed on this floor, walking with the party from here. */
  freed: string | null;
  /** The hero freed for good by this win, still to be cleaned. */
  saved: string | null;
  /** This clear sent the guide on its way. */
  guideLeft: boolean;
  /** An item found, now in the stash. */
  item: string | null;
  /** What it left to make Treasures of, by material. */
  materials: Record<string, number>;
}

/** Paint a boss pays on top the first time each rank falls: first-pass (docs/campaign.md §8d). */
export const FIRST_CLEAR_PAINT = 75;
/** Essence for a rank's first clear, in the element of a party hero the player picks. The book's very first pays it in its own element, with no pick. */
export const FIRST_CLEAR_ESSENCE = 50;

/** Each foe's own element, Ink paying nothing; in the opening, every foe the opening's. */
export function foeEssence(dungeon: DungeonDefinition, foes: readonly string[], heroes: HeroLookup, perFoe: number): Record<string, number> {
  const out: Record<string, number> = {};
  for (const id of foes) {
    const type = dungeon.opening ? dungeon.drops[0] : heroes[id]?.types[0];
    if (type && type !== 'Ink') out[type] = (out[type] ?? 0) + perFoe;
  }
  return out;
}

function addCounts(held: Record<string, number>, more: Record<string, number>): Record<string, number> {
  const out = { ...held };
  for (const [key, n] of Object.entries(more)) out[key] = (out[key] ?? 0) + n;
  return out;
}

/** Every foe of a fight won, to be sketched. */
function foeIds(fight: FloorEncounter): string[] {
  return fight.ai.run.roster.map((e) => e.heroId);
}

export function winFloor(state: CampaignState, content: CampaignContent, dungeon: Dungeon, fight: FloorEncounter, combat: CombatState, heroes: HeroLookup): FloorWon {
  state = addSketches(state, foeIds(fight));
  const expedition = state.expedition!;
  const rank = rankOf(dungeon, expedition.rank);
  const wounded = recordWounds({ ...createRunState(), roster: state.roster }, combat, 'A', heroes).roster;
  const levels = fight.ai.run.roster.filter((e) => !isBench(e)).map((entry) => levelOf(entry) - (fight.goal?.kind === 'hold' ? HOLD_LEVELS : 0));
  const stopIndex = fight.stopIndex ?? 0;
  const spot = fight.spot;
  const stop = spot?.stop ?? expedition.stops[expedition.floor]?.[stopIndex];
  const freed = stop?.kind === 'rescue' && stop.heroId && !fight.boss ? stop.heroId : null;
  const pair = stop?.kind === 'pair';
  const reward = stop ? rewardFor(stop) : 1;
  const firstEver = fight.boss && Object.keys(state.cleared).length === 0;
  const left = foeEssence(dungeon, essenceFoes(fight.ai.run.roster), heroes, fight.boss || pair ? rank.bossEssencePerFoe : rank.essencePerFoe * reward);
  const essence = firstEver && dungeon.opening ? addCounts(left, { [dungeon.drops[0]]: FIRST_CLEAR_ESSENCE }) : left;
  const first = fight.boss && !(state.clears[rankKey(dungeon.id, rank.rank)] ?? 0);
  const { hoard, won: materials } = spot ? materialsWon(state.hoard, dungeon.id, { kind: fight.boss ? 'boss' : reward > 1 ? 'hard' : spot.returns ? 'nest' : 'plain', first }, seeded(expedition.seed * 7 + spot.index * 131 + state.roster[0].xp)) : { hoard: state.hoard, won: {} };
  const { state: grown, report } = awardXp({ ...state, hoard, roster: wounded, essence: addCounts(state.essence, essence) }, content, levels, fight.boss || pair, spot ? expedition.seed + spot.index * 101 + state.roster[0].xp : expedition.seed + expedition.floor * 101);
  const pay = fight.boss ? rank.bossPaint : rank.paintPerFight * (pair ? PAIR_PAINT_REWARD : reward);
  if (fight.boss) {
    const cleared = { ...grown.cleared, [dungeon.id]: Math.max(grown.cleared[dungeon.id] ?? 0, rank.rank) };
    const key = rankKey(dungeon.id, rank.rank);
    const clearsBefore = grown.clears[key] ?? 0;
    const item = firstEver ? FIRST_ITEM_ID : prizeFor(grown, dungeon, rank.rank, content.heroes);
    const paint = pay + (clearsBefore === 0 ? FIRST_CLEAR_PAINT : 0);
    const bounty = clearsBefore === 0 && !firstEver ? FIRST_CLEAR_ESSENCE : 0;
    const written = dungeon.finale && rank.rank === TRUE_ENDING_RANK && clearsBefore === 0 ? writeQuillIn(grown, content, expedition.seed) : grown;
    const saved = expedition.freed;
    const kept = saved ? spendSpot({ ...written, inked: [...written.inked, saved] }, content.heroes, dungeon.id, rank.rank, saved.heroId) : written;
    const home = goHome({ ...kept, bounty: grown.bounty + bounty, paint: grown.paint + expedition.unsecuredPaint + paint, cleared, clears: { ...grown.clears, [key]: clearsBefore + 1 }, items: item ? [...grown.items, item] : grown.items });
    return { state: home, report, paint, cleared: true, essence, freed: null, saved: saved?.heroId ?? null, guideLeft: isGuided(state) && !isGuided(home), item, materials };
  }
  if (spot && expedition.walk) {
    const beaten = !stop?.runaway && (spot.returns || freed) ? expedition.walk.beaten : [...expedition.walk.beaten, spot.id];
    const walking = { ...grown, shopkeeper: grown.shopkeeper || !!stop?.keeper, expedition: { ...expedition, unsecuredPaint: expedition.unsecuredPaint + pay, walk: { ...expedition.walk, beaten } } };
    // Freed on a map is freed for good: nobody waits on the Guardian to come home.
    const held = freed ? { ...walking, inked: [...walking.inked, { heroId: freed, level: spot.level }] } : walking;
    const next = !freed ? held : stop?.runaway ? { ...held, rescued: held.rescued + 1, sable: held.sable.filter((id) => id !== freed) } : freeAt(spendSpot(held, content.heroes, dungeon.id, rank.rank, freed), dungeon.id, spot.id);
    return { state: next, report, paint: pay, cleared: false, essence, freed: null, saved: freed, guideLeft: false, item: null, materials };
  }
  const moved = advance(expedition, stopIndex, pay);
  const next = freed ? { ...moved, freed: { heroId: freed, level: floorLevel(dungeon, rank, expedition.floor) } } : moved;
  return { state: { ...grown, shopkeeper: grown.shopkeeper || !!stop?.keeper, expedition: stockGauntlet(grown, next) }, report, paint: pay, cleared: false, essence, freed, saved: null, guideLeft: false, item: null, materials };
}

function freeAt(state: CampaignState, dungeonId: string, spotId: string): CampaignState {
  const memory = state.maps[dungeonId];
  return { ...state, maps: { ...state.maps, [dungeonId]: { ...memory, freed: [...memory.freed, spotId] } } };
}

/** The elements the party can take a bounty in, each with its heroes. */
export function bountyChoices(state: CampaignState, heroes: HeroLookup): { type: string; rosterIds: string[] }[] {
  const out: { type: string; rosterIds: string[] }[] = [];
  for (const entry of partyEntries(state)) {
    const type = heroes[entry.heroId].types[0];
    const held = out.find((c) => c.type === type);
    if (held) held.rosterIds.push(entry.rosterId);
    else out.push({ type, rosterIds: [entry.rosterId] });
  }
  return out;
}

export function takeBounty(state: CampaignState, type: string): CampaignState {
  return state.bounty > 0 ? { ...state, bounty: 0, essence: addCounts(state.essence, { [type]: state.bounty }) } : state;
}

/** The rank of the Library whose first clear is the true ending. */
export const TRUE_ENDING_RANK = 3;

/** The book's first map: every campaign's first place. */
export const OPENING_DUNGEON_ID = DUNGEON_ORDER.find((id) => dungeons[id].opening)!;

/** The book's own id: the chapter that is always last. */
export const FINALE_DUNGEON_ID = DUNGEON_ORDER.find((id) => dungeons[id].finale)!;

/** Between the ending and the true ending Quill is gone: freed from the book, so nothing of him is left (docs/campaign.md §13). */
export function quillGone(state: CampaignState): boolean {
  return !!state.clears[`${FINALE_DUNGEON_ID}:1`] && !state.clears[`${FINALE_DUNGEON_ID}:${TRUE_ENDING_RANK}`] && !state.roster.some((e) => e.heroId === QUILL_HERO_ID);
}

/** The true ending: the player writes Quill into the margin, and he joins as a hero at the cap, into the party if a seat is free. */
function writeQuillIn(state: CampaignState, content: CampaignContent, seed: number): CampaignState {
  if (state.roster.some((e) => e.heroId === QUILL_HERO_ID)) return state;
  const entry = campaignHero(content, QUILL_HERO_ID, QUILL_HERO_ID, MAX_LEVEL, seeded(seed + 31));
  const party = state.party.length < PARTY_SIZE ? [...state.party, QUILL_HERO_ID] : state.party;
  return { ...state, roster: [...state.roster, entry], party };
}

/** A Rest heals the party. */
export function restFloor(state: CampaignState): CampaignState {
  const expedition = state.expedition!;
  const roster = mendRoster({ ...createRunState(), roster: state.roster }).roster;
  return { ...state, roster, expedition: stockGauntlet(state, advance(expedition, 0, 0)) };
}

/** A box's draw: any elements, any sizes, now and then a pile three times over. */
export function rollBox(seed: number, perFoe: number, elements: readonly TypeId[] = BOX_ELEMENTS): Record<string, number> {
  const random = seeded(seed);
  const pick = <T>(list: readonly T[]): T => list[Math.floor(random() * list.length)];
  const piles: Record<string, number> = {};
  const count = pick(BOX_PILE_COUNTS);
  for (let i = 0; i < count; i++) {
    const element = pick(elements);
    const size = perFoe * pick(BOX_PILE_FOES) * (random() < BOX_JACKPOT_CHANCE ? BOX_JACKPOT : 1);
    piles[element] = (piles[element] ?? 0) + size;
  }
  return piles;
}

/** What the Essence Box at this stop opens to: unseen until it is opened, and seeded, so a reload opens the same. */
export function boxPiles(state: CampaignState, dungeon: Dungeon, stopIndex: number): Record<string, number> {
  const expedition = state.expedition!;
  return rollBox(expedition.seed * 31 + expedition.floor * 13 + stopIndex, rankOf(dungeon, expedition.rank).essencePerFoe);
}

/** An Essence Box opened: its piles banked at once, and the party goes on up. */
export function openBox(state: CampaignState, dungeon: Dungeon, stopIndex: number): { state: CampaignState; essence: Record<string, number> } {
  const essence = boxPiles(state, dungeon, stopIndex);
  return { state: { ...state, essence: addCounts(state.essence, essence), expedition: advance(state.expedition!, stopIndex, 0) }, essence };
}

/** An item picked up: into the stash, and the party goes on up. */
export function takeItem(state: CampaignState, stopIndex: number): { state: CampaignState; itemId: string | null } {
  const expedition = state.expedition!;
  const itemId = expedition.stops[expedition.floor]?.[stopIndex]?.itemId ?? null;
  return { state: { ...state, items: itemId ? [...state.items, itemId] : state.items, expedition: advance(expedition, stopIndex, 0) }, itemId };
}

export interface Defeat {
  state: CampaignState;
  /** Found since the last Rest, and dropped. */
  unsecuredLost: number;
  /** Paid out of the bank, the rank's share. */
  bankLost: number;
}

/** A lost fight ends the expedition: XP stays, the unbanked Paint goes, and the bank pays the rank's share. */
export function loseExpedition(state: CampaignState, dungeon: Dungeon): Defeat {
  const expedition = state.expedition!;
  const rank = rankOf(dungeon, expedition.rank);
  const bankLost = Math.floor(state.paint * rank.lossShare);
  return { state: goHome({ ...state, paint: state.paint - bankLost }), unsecuredLost: expedition.unsecuredPaint, bankLost };
}

export function goHome(state: CampaignState): CampaignState {
  return restock({ ...state, roster: mendRoster({ ...createRunState(), roster: state.roster }).roster, expedition: null, camp: { ...state.camp, homecoming: true } });
}

/** Every Palette still to buy for the heroes held. */
export function palettesLeft(state: CampaignState): PaletteOffer[] {
  return state.roster.flatMap(({ heroId }) => LOOKS.filter((l) => !state.looks[heroId]?.includes(l.id)).map((l) => ({ heroId, lookId: l.id })));
}

function shuffled<T>(list: readonly T[], random: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** A fresh shelf: up to two party heroes first, then anyone held, a hero twice only once everyone has been; rerolls bought start again from the base price. */
export function restock(state: CampaignState, paid = false): CampaignState {
  const rotation = state.shop.rotation + 1;
  const random = seeded(state.seed * 7 + rotation * 104729);
  const left = shuffled(palettesLeft(state), random);
  const inParty = new Set(state.roster.filter((e) => state.party.includes(e.rosterId)).map((e) => e.heroId));
  const stock: PaletteOffer[] = [];
  while (stock.length < SHOP_STOCK_SIZE && left.length > 0) {
    const shown = (o: PaletteOffer) => stock.filter((s) => s.heroId === o.heroId).length + (stock.length < SHOP_PARTY_SPOTS && !inParty.has(o.heroId) ? 1 : 0);
    const next = left.reduce((best, o) => (shown(o) < shown(best) ? o : best));
    stock.push(next);
    left.splice(left.indexOf(next), 1);
  }
  return { ...state, shop: { ...state.shop, stock: shuffled(stock, random), rotation, rerolls: paid ? state.shop.rerolls + 1 : 0 } };
}

/** An interlude boss (docs/campaign.md §17): Quill with a team, standing in front of the dungeon at `place`. */
export interface Interlude {
  id: string;
  /** The place in the order of the dungeon it guards. */
  place: number;
  /** It opens on this rank's clear of the dungeon before that place. */
  opensOnRank: number;
  /** Quill's team stands here; Quill two over, as at a Guardian. */
  level: number;
  /** The chapter whose slate Quill's kit is drawn from. */
  act: number;
  /** How many stand beside Quill: the starters the player doesn't hold first, then counters to the party. */
  size: number;
  /** Every one of them in a form and holding a late item of its element, Quill too; its win frees the starters, who join. */
  finest?: boolean;
  /** Quill still fights as himself, Basic; the starter's counter is on the team beside him. */
  plain?: boolean;
}

export const INTERLUDES: readonly Interlude[] = [
  { id: 'quillsChallenge', place: 4, opensOnRank: 1, level: 14, act: 3, size: 2, plain: true },
  { id: 'quillsRematch', place: 7, opensOnRank: 2, level: 30, act: 4, size: 5 },
  { id: 'quillsLastChallenge', place: 9, opensOnRank: 2, level: 60, act: 5, size: 5, finest: true },
];

export function interludeOpen(state: CampaignState, interlude: Interlude): boolean {
  const before = state.order[interlude.place - 1];
  return !!before && (state.cleared[before] ?? 0) >= interlude.opensOnRank;
}

export function interludeWon(state: CampaignState, interlude: Interlude): boolean {
  return state.interludes.includes(interlude.id);
}

/** The interlude whose win brings the passed-over starters home. */
export const STARTERS_FREED_BY = INTERLUDES.find((i) => i.finest)!.id;

/** The two starters the player passed over, who stand with Quill until his last challenge is won. */
export function unpickedStarters(state: CampaignState): string[] {
  return STARTER_IDS.filter((id) => id !== state.roster[0]?.heroId && !state.roster.some((e) => e.heroId === id));
}

/** A hero of the element that beats each of the party's, in party order, never one held or a starter; seeded so a retry meets the same team. */
export function counterTeam(state: CampaignState, content: CampaignContent, size: number): string[] {
  const random = seeded(state.seed + 31);
  const taken = new Set([...state.roster.map((e) => e.heroId), ...STARTER_IDS, ...sablesHeroes(state)]);
  const free = (h: HeroDefinition) => !taken.has(h.id) && !isReaderHero(h.id) && h.types[0] !== 'Basic' && h.types[0] !== 'Ink';
  const elements = [...new Set(partyEntries(state).map((e) => content.heroes[e.heroId].types[0]))];
  const picks: string[] = [];
  const pickFrom = (pool: HeroDefinition[]) => {
    const open = pool.filter((h) => !picks.includes(h.id)).sort((a, b) => a.id.localeCompare(b.id));
    if (open.length > 0) picks.push(open[Math.floor(random() * open.length)].id);
  };
  const heroes = Object.values(content.heroes).filter(free);
  for (let round = 0; picks.length < size && round < size; round++) {
    for (const element of elements) {
      if (picks.length >= size) break;
      pickFrom(heroes.filter((h) => h.types[0] === counterTypeOf(element)));
    }
  }
  while (picks.length < size && heroes.some((h) => !picks.includes(h.id))) pickFrom(heroes);
  return picks;
}

export function interludeTeam(state: CampaignState, content: CampaignContent, interlude: Interlude): string[] {
  const starters = unpickedStarters(state).slice(0, interlude.size);
  return [...starters, ...counterTeam(state, content, interlude.size - starters.length)];
}

export function interludeEncounter(state: CampaignState, content: CampaignContent, interlude: Interlude): FloorEncounter {
  const party = partyEntries(state);
  const player: Encounter = { run: { ...createRunState(), roster: party }, squad: openingSquad(party) };
  const build = interlude.plain ? plainQuillFor(interlude.act) : challengerFor(content.heroes[state.roster[0].heroId].types[0], interlude.act);
  const quill = buildRivalEntry(APPRENTICE_ROSTER_ID, build.heroId, build.moveIds, apprentices, state.seed + 21, { level: interlude.level, mastery: 0 });
  const random = seeded(state.seed + 23);
  const team = interludeTeam(state, content, interlude).map((id) => campaignHero(content, id, id, interlude.level, random));
  const written = quill ? [quill, ...team] : team;
  const roster = interlude.finest ? written.map((e) => finest(e, (quill && e === quill ? apprentices : content.heroes)[e.heroId].types[0], random)) : written;
  const leads = roster.map((e) => e.rosterId);
  const ai: Encounter = { run: { ...createRunState(), roster }, squad: { activeIds: [leads[0] ?? null, leads[1] ?? null], benchIds: leads.slice(2) } };
  return { player, ai, boss: true };
}

/** Quill's best: a hero in one of its forms, holding a late item of its element. */
function finest(entry: RosterEntry, element: TypeId, random: () => number): RosterEntry {
  const pick = <T>(list: readonly T[]): T | undefined => list[Math.floor(random() * list.length)];
  const form = pick(formsFor(entry.heroId));
  const item = pick(ITEM_CATALOG.filter((i) => i.tier === 'late' && i.requiresType === element));
  const dressed = form ? wearForm(entry, form) : entry;
  return item ? { ...dressed, equipment: [item.id] } : dressed;
}

/** An interlude won: boss XP, the dungeon it guarded open, and the starters home from his last. A loss costs nothing. */
export function winInterlude(state: CampaignState, content: CampaignContent, interlude: Interlude, fight: FloorEncounter): { state: CampaignState; report: HeroGrowth[]; joined: string[] } {
  const levels = fight.ai.run.roster.map((entry) => levelOf(entry));
  const { state: grown, report } = awardXp(addSketches(state, foeIds(fight)), content, levels, true, state.seed + 29);
  const joined = interlude.finest ? unpickedStarters(state) : [];
  const home = joined.reduce((s, id, i) => joinHero(s, content, id, interlude.level, state.seed + 43 + i), grown);
  return { state: goHome({ ...home, interludes: [...grown.interludes, interlude.id] }), report, joined };
}
