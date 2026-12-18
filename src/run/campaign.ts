// The campaign (docs/campaign.md): heroes kept for good, a party of up to six set at the base and
// locked in for an expedition, a dungeon walked floor by floor, XP for every fight, and coins
// banked at a Rest or the exit. Pure state; the view and the save sit on top.

import type { HeroDefinition, MoveDefinition } from '../engine/content';
import type { CombatState, HeroLookup } from '../engine/state';
import type { LocationDefinition } from '../data/locations';
import { DUNGEON_ORDER, type DungeonDefinition, type DungeonRank, type FloorKind } from '../data/dungeons';
import { createRosterEntry, createRunState, type RosterEntry } from './state';
import { gapScaledXp, grantXp, levelOf, xpForLevel } from './growth';
import { MOVE_CAP, type ProgressionTable } from './progression';
import { learnsetFor, movesLearnedBetween } from './learnset';
import { createRng, nextFloat } from '../engine/rng/seededRng';
import { openingSquad } from './squad';
import { mendRoster, recordWounds, standingRoster } from './wounds';
import { hallwayEncounter } from './spawn';
import { appendFinalEnemy, buildRivalEntry, type Encounter } from './enemyGen';
import { rivalFor } from './rival';
import { APPRENTICE_ROSTER_ID, apprentices } from '../data/apprentice';
import { addSigil, bossSigil, type Sigil } from './campaignForms';

export const PARTY_SIZE = 6;
export const STARTING_LEVEL = 5;

/** Temporary until phase 6's starter: one of each element of the first triangle. */
export const STARTER_IDS: readonly string[] = ['cinderKnight', 'rime', 'crag'];
/** Off the triangle, so the starter alone decides the first dungeon's matchup. */
export const COMPANION_IDS: readonly string[] = ['dawnwarden', 'dread'];

/** XP an enemy pays each hero who fought it, a point a level, before the gap scales it; a boss twice. */
export const XP_PER_ENEMY_LEVEL = 4;
export const BOSS_XP_MULTIPLIER = 2;

export interface Expedition {
  dungeonId: string;
  rank: number;
  floor: number;
  /** Coins found since the last Rest: lost with the fight that ends the expedition. */
  unsecuredCoins: number;
  seed: number;
}

export interface CampaignState {
  version: 1;
  roster: RosterEntry[];
  /** Roster ids, leads first: who goes on the next expedition. */
  party: string[];
  coins: number;
  /** Highest rank cleared, per dungeon. */
  cleared: Record<string, number>;
  /** Boss clears, by `dungeonId:rank`: what turns the sigil a boss drops. */
  clears: Record<string, number>;
  expedition: Expedition | null;
  /** Grows with each expedition, so every walk draws its own fights. */
  expeditions: number;
  /** Evolution forms each hero has opened, in the order opened (campaignForms.ts). */
  forms: Record<string, string[]>;
  /** Sigils held, by `type:tier`. */
  sigils: Record<string, number>;
}

export interface CampaignContent {
  heroes: Record<string, HeroDefinition>;
  moves: Record<string, MoveDefinition>;
  progression: ProgressionTable;
}

function seeded(seed: number): () => number {
  let state = createRng(seed);
  return () => {
    const { value, nextState } = nextFloat(state);
    state = nextState;
    return value;
  };
}

/** A move learned off the learnset: into the kit while it has room, otherwise spare. */
function learn(entry: RosterEntry, moveIds: readonly string[]): RosterEntry {
  let unlocked = [...entry.unlockedMoveIds];
  let spare = [...entry.spareMoveIds];
  for (const id of moveIds) {
    if (unlocked.includes(id) || spare.includes(id)) continue;
    if (unlocked.length < MOVE_CAP) unlocked = [...unlocked, id];
    else spare = [...spare, id];
  }
  return { ...entry, unlockedMoveIds: unlocked, spareMoveIds: spare };
}

/** A hero joining at `level`: its growth rolled level by level and every move its learnset has reached. */
export function campaignHero(content: CampaignContent, heroId: string, rosterId: string, level: number, random: () => number): RosterEntry {
  const hero = content.heroes[heroId];
  const fresh = createRosterEntry(rosterId, heroId, hero.moveIds);
  const grown = grantXp(fresh, hero, xpForLevel(level) - fresh.xp, random).entry;
  return learn(grown, movesLearnedBetween(learnsetFor(hero, content.progression, content.moves), 1, level));
}

export function createCampaign(content: CampaignContent, starterId: string, seed = Date.now()): CampaignState {
  const random = seeded(seed);
  const roster = [starterId, ...COMPANION_IDS].map((id) => campaignHero(content, id, id, STARTING_LEVEL, random));
  return { version: 1, roster, party: roster.map((e) => e.rosterId), coins: 0, cleared: {}, clears: {}, expedition: null, expeditions: 0, forms: {}, sigils: {} };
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

export function rankOf(dungeon: DungeonDefinition, rank: number): DungeonRank {
  const found = dungeon.ranks.find((r) => r.rank === rank);
  if (!found) throw new Error(`${dungeon.id} has no rank ${rank}`);
  return found;
}

/** The dungeon before this one in campaign order, whose Rank I clear opens it. */
export function dungeonBefore(dungeonId: string): string | null {
  const index = DUNGEON_ORDER.indexOf(dungeonId);
  return index > 0 ? DUNGEON_ORDER[index - 1] : null;
}

export function dungeonOpen(state: CampaignState, dungeonId: string): boolean {
  const before = dungeonBefore(dungeonId);
  return before === null || (state.cleared[before] ?? 0) >= 1;
}

/** A rank opens once the dungeon is open and the rank below it is cleared. */
export function rankOpen(state: CampaignState, dungeon: DungeonDefinition, rank: number): boolean {
  return dungeonOpen(state, dungeon.id) && rank <= (state.cleared[dungeon.id] ?? 0) + 1;
}

export function partyEntries(state: CampaignState): RosterEntry[] {
  return state.party.map((id) => state.roster.find((e) => e.rosterId === id)).filter((e): e is RosterEntry => !!e);
}

export function startExpedition(state: CampaignState, dungeon: DungeonDefinition, rank: number): CampaignState {
  if (state.party.length === 0 || !rankOpen(state, dungeon, rank)) return state;
  const roster = mendRoster({ ...createRunState(), roster: state.roster }).roster;
  return {
    ...state,
    roster,
    expedition: { dungeonId: dungeon.id, rank, floor: 0, unsecuredCoins: 0, seed: state.expeditions * 7919 + rank },
    expeditions: state.expeditions + 1,
  };
}

export function currentFloor(state: CampaignState, dungeon: DungeonDefinition): FloorKind | null {
  return state.expedition ? dungeon.floors[state.expedition.floor] ?? null : null;
}

/** How many fight floors stand before `floor`: the index into the rank's levels. */
function fightIndexAt(dungeon: DungeonDefinition, floor: number): number {
  return dungeon.floors.slice(0, floor).filter((f) => f === 'fight').length;
}

export interface FloorEncounter {
  player: Encounter;
  ai: Encounter;
  boss: boolean;
}

/** The fight on the expedition's current floor: the party as it stands, against Doodles or the Guardian and the Rival. */
export function floorEncounter(
  state: CampaignState,
  dungeon: DungeonDefinition,
  location: LocationDefinition,
  enemies: HeroLookup
): FloorEncounter {
  const expedition = state.expedition!;
  const rank = rankOf(dungeon, expedition.rank);
  const floor = dungeon.floors[expedition.floor];
  const seed = expedition.seed * 31 + expedition.floor;
  const party = partyEntries(state);
  const playerRun = { ...createRunState(), roster: party };
  const player: Encounter = { run: playerRun, squad: openingSquad(party) };
  if (floor === 'boss') return { player, ai: bossEncounter(rank, location, enemies, seed), boss: true };
  const level = rank.fightLevels[Math.min(fightIndexAt(dungeon, expedition.floor), rank.fightLevels.length - 1)];
  const ai = hallwayEncounter(location, rank.act, seed, 1, { level, mastery: 0 });
  return { player, ai, boss: false };
}

function bossEncounter(rank: DungeonRank, location: LocationDefinition, enemies: HeroLookup, seed: number): Encounter {
  const scaling = { level: rank.bossLevel, mastery: 0 };
  let encounter: Encounter = { run: createRunState(), squad: { activeIds: [null, null], benchIds: [] } };
  if (location.guardianFinalEnemyId) encounter = appendFinalEnemy(encounter, location.guardianFinalEnemyId, enemies, seed, scaling);
  const rival = rivalFor({ locationIds: Array.from({ length: rank.act }, () => location.id), actNumber: rank.act });
  const rivalEntry = buildRivalEntry(APPRENTICE_ROSTER_ID, rival.heroId, rival.moveIds, apprentices, seed + 1, scaling);
  const roster = rivalEntry ? [...encounter.run.roster, rivalEntry] : encounter.run.roster;
  const leads = roster.map((r) => r.rosterId);
  return { run: { ...encounter.run, roster }, squad: { activeIds: [leads[0] ?? null, leads[1] ?? null], benchIds: leads.slice(2) } };
}

export interface HeroGrowth {
  rosterId: string;
  heroId: string;
  xp: number;
  fromLevel: number;
  toLevel: number;
  learned: string[];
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
    const xp = enemyLevels.reduce(
      (sum, level) => sum + gapScaledXp(XP_PER_ENEMY_LEVEL * level * (boss ? BOSS_XP_MULTIPLIER : 1), level, fromLevel),
      0
    );
    let next = grantXp(entry, hero, xp, random).entry;
    const toLevel = levelOf(next);
    const learned = movesLearnedBetween(learnsetFor(hero, content.progression, content.moves), fromLevel, toLevel);
    next = learn(next, learned);
    report.push({ rosterId: entry.rosterId, heroId: entry.heroId, xp, fromLevel, toLevel, learned });
    return next;
  });
  return { state: { ...state, roster }, report };
}

export interface FloorWon {
  state: CampaignState;
  report: HeroGrowth[];
  coins: number;
  /** The dungeon is cleared: every coin found is banked and the party is home. */
  cleared: boolean;
  /** The boss's drop. */
  sigil: Sigil | null;
}

export function winFloor(state: CampaignState, content: CampaignContent, dungeon: DungeonDefinition, fight: FloorEncounter, combat: CombatState, heroes: HeroLookup): FloorWon {
  const expedition = state.expedition!;
  const rank = rankOf(dungeon, expedition.rank);
  const wounded = recordWounds({ ...createRunState(), roster: state.roster }, combat, 'A', heroes).roster;
  const levels = fight.ai.run.roster.map((entry) => levelOf(entry));
  const { state: grown, report } = awardXp({ ...state, roster: wounded }, content, levels, fight.boss, expedition.seed + expedition.floor * 101);
  const coins = fight.boss ? rank.bossCoins : rank.coinsPerFight;
  if (fight.boss) {
    const banked = grown.coins + expedition.unsecuredCoins + coins;
    const cleared = { ...grown.cleared, [dungeon.id]: Math.max(grown.cleared[dungeon.id] ?? 0, rank.rank) };
    const key = `${dungeon.id}:${rank.rank}`;
    const clearsBefore = grown.clears[key] ?? 0;
    const sigil = bossSigil(dungeon.drops, rank.rank, clearsBefore);
    const home = goHome({ ...grown, coins: banked, cleared, clears: { ...grown.clears, [key]: clearsBefore + 1 } });
    return { state: sigil ? addSigil(home, sigil) : home, report, coins, cleared: true, sigil };
  }
  return { state: { ...grown, expedition: { ...expedition, floor: expedition.floor + 1, unsecuredCoins: expedition.unsecuredCoins + coins } }, report, coins, cleared: false, sigil: null };
}

/** A Rest heals the party and banks what was found. */
export function restFloor(state: CampaignState): { state: CampaignState; banked: number } {
  const expedition = state.expedition!;
  const roster = mendRoster({ ...createRunState(), roster: state.roster }).roster;
  return {
    state: { ...state, roster, coins: state.coins + expedition.unsecuredCoins, expedition: { ...expedition, floor: expedition.floor + 1, unsecuredCoins: 0 } },
    banked: expedition.unsecuredCoins,
  };
}

export interface Defeat {
  state: CampaignState;
  /** Found since the last Rest, and dropped. */
  unsecuredLost: number;
  /** Paid out of the bank, the rank's share. */
  bankLost: number;
}

/** A lost fight ends the expedition: XP stays, the unbanked coins go, and the bank pays the rank's share. */
export function loseExpedition(state: CampaignState, dungeon: DungeonDefinition): Defeat {
  const expedition = state.expedition!;
  const rank = rankOf(dungeon, expedition.rank);
  const bankLost = Math.floor(state.coins * rank.lossShare);
  return { state: goHome({ ...state, coins: state.coins - bankLost }), unsecuredLost: expedition.unsecuredCoins, bankLost };
}

function goHome(state: CampaignState): CampaignState {
  return { ...state, roster: mendRoster({ ...createRunState(), roster: state.roster }).roster, expedition: null };
}

/** Whether anyone in the party can still stand up to fight. */
export function partyStanding(state: CampaignState): boolean {
  return standingRoster(partyEntries(state)).length > 0;
}
