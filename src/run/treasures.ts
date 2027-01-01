// Treasures (docs/exploration.md §3): what the player owns, what fights pay toward the next, and what it all
// gives the heroes. Every figure is first-pass.

import type { HeroDefinition, StatKey } from '../engine/content';
import { CRAFTED_TREASURES, FOUND_TREASURES, GOLD_LEAF_ID, MATERIALS, type CraftedTreasure } from '../data/treasures';
import type { CampaignState } from './campaign';
import type { RosterEntry } from './state';

export interface Hoard {
  /** Treasures found on a map, in the order found. */
  found: string[];
  /** Steps made of each crafted one. */
  made: Record<string, number>;
  materials: Record<string, number>;
  /** Hard fights won since the last Gold Leaf. */
  missed: number;
}

export const EMPTY_HOARD: Hoard = { found: [], made: {}, materials: {}, missed: 0 };
export const CRAFT_STEPS = 3;
/** What each step takes: of its own place's, of the second place's, and Gold Leaf. */
const COSTS: readonly (readonly [number, number, number])[] = [[4, 0, 0], [6, 4, 0], [8, 6, 3]];
/** An ordinary fight pays its place's material this often; a nest and a hard fight always do. */
export const MATERIAL_CHANCE = 0.5;
const BOSS_MATERIALS = 2;
/** Gold Leaf off a hard fight: this, and as much again for every one that paid none. */
export const GOLD_LEAF_CHANCE = 0.1;
/** Paint for one material nothing is left to make from. */
export const SPARE_PAINT = 5;

export function materialOf(dungeonId: string): string | null {
  return MATERIALS.find((m) => m.dungeonId === dungeonId)?.id ?? null;
}

/** Kept with the lessons once Quill has shown the bench. */
export const BENCH_LESSON = 'bench';

/** The workbench stands at camp from the first time something can be made on it, once any visitor has been seen to. */
export function benchBuilt({ hoard, lessons, camp }: CampaignState): boolean {
  return lessons.includes(BENCH_LESSON) || Object.keys(hoard.made).length > 0 || (makeable(hoard).length > 0 && !camp.gift && !camp.homecoming);
}

export function madeSteps(hoard: Hoard, id: string): number {
  return hoard.made[id] ?? 0;
}

function costOf(treasure: CraftedTreasure, step: number): Record<string, number> {
  const [lead, second, leaf] = COSTS[step];
  return { [treasure.lead]: lead, ...(second && { [treasure.second]: second }), ...(leaf && { [GOLD_LEAF_ID]: leaf }) };
}

/** What the next step takes, by material; null once finished. */
export function nextCost(hoard: Hoard, treasure: CraftedTreasure): Record<string, number> | null {
  const step = madeSteps(hoard, treasure.id);
  return step < CRAFT_STEPS ? costOf(treasure, step) : null;
}

export function canMake(hoard: Hoard, treasure: CraftedTreasure): boolean {
  const cost = nextCost(hoard, treasure);
  return !!cost && Object.entries(cost).every(([id, n]) => (hoard.materials[id] ?? 0) >= n);
}

export function makeable(hoard: Hoard): CraftedTreasure[] {
  return CRAFTED_TREASURES.filter((t) => canMake(hoard, t));
}

export function makeTreasure(state: CampaignState, heroes: Record<string, HeroDefinition>, id: string): CampaignState {
  const treasure = CRAFTED_TREASURES.find((t) => t.id === id);
  if (!treasure || !canMake(state.hoard, treasure)) return state;
  const materials = { ...state.hoard.materials };
  for (const [key, n] of Object.entries(nextCost(state.hoard, treasure)!)) materials[key] -= n;
  return withTreasures({ ...state, hoard: { ...state.hoard, materials, made: { ...state.hoard.made, [id]: madeSteps(state.hoard, id) + 1 } } }, heroes);
}

export function findTreasure(state: CampaignState, heroes: Record<string, HeroDefinition>, id: string): CampaignState {
  if (state.hoard.found.includes(id)) return state;
  return withTreasures({ ...state, hoard: { ...state.hoard, found: [...state.hoard.found, id] } }, heroes);
}

/** What a fight won in this place leaves behind. */
export function materialsWon(hoard: Hoard, dungeonId: string, fight: { kind: 'plain' | 'nest' | 'hard' | 'boss'; first?: boolean }, random: () => number): { hoard: Hoard; won: Record<string, number> } {
  const own = materialOf(dungeonId);
  if (!own) return { hoard, won: {} };
  const won: Record<string, number> = {};
  if (fight.kind !== 'plain' || random() < MATERIAL_CHANCE) won[own] = fight.kind === 'boss' ? BOSS_MATERIALS : 1;
  let { missed } = hoard;
  if (fight.kind === 'hard' || fight.kind === 'boss') {
    if (fight.first || random() < GOLD_LEAF_CHANCE * (missed + 1)) {
      won[GOLD_LEAF_ID] = 1;
      missed = 0;
    } else missed += 1;
  }
  const materials = { ...hoard.materials };
  for (const [id, n] of Object.entries(won)) materials[id] = (materials[id] ?? 0) + n;
  return { hoard: { ...hoard, materials, missed }, won };
}

/** Materials past everything still to be made, by id. */
export function spareMaterials(hoard: Hoard): Record<string, number> {
  const needed: Record<string, number> = {};
  for (const treasure of CRAFTED_TREASURES)
    for (let step = madeSteps(hoard, treasure.id); step < CRAFT_STEPS; step++) for (const [id, n] of Object.entries(costOf(treasure, step))) needed[id] = (needed[id] ?? 0) + n;
  return Object.fromEntries(Object.entries(hoard.materials).flatMap(([id, n]) => (n > (needed[id] ?? 0) ? [[id, n - (needed[id] ?? 0)]] : [])));
}

export function sparePaint(hoard: Hoard): number {
  return Object.values(spareMaterials(hoard)).reduce((sum, n) => sum + n * SPARE_PAINT, 0);
}

export function tradeSpares(state: CampaignState): CampaignState {
  const materials = { ...state.hoard.materials };
  for (const [id, n] of Object.entries(spareMaterials(state.hoard))) materials[id] -= n;
  return { ...state, paint: state.paint + sparePaint(state.hoard), hoard: { ...state.hoard, materials } };
}

/** What every hero gets, and what one of `types` gets on top. */
export function treasureBonus(hoard: Hoard, types: readonly string[] = []): { stats: Partial<Record<StatKey, number>>; healPower: number; xpShare: number } {
  const total = { stats: {} as Partial<Record<StatKey, number>>, healPower: 0, xpShare: 0 };
  const add = (bonus: CraftedTreasure['step'], times: number) => {
    for (const [stat, n] of Object.entries(bonus.stats ?? {}) as [StatKey, number][]) total.stats[stat] = (total.stats[stat] ?? 0) + n * times;
    total.healPower += (bonus.healPower ?? 0) * times;
    total.xpShare += (bonus.xpShare ?? 0) * times;
  };
  for (const treasure of CRAFTED_TREASURES) if (madeSteps(hoard, treasure.id)) add(treasure.step, madeSteps(hoard, treasure.id));
  for (const treasure of FOUND_TREASURES) if (hoard.found.includes(treasure.id) && types.includes(treasure.element)) add(treasure.bonus, 1);
  return total;
}

export function withTreasure(entry: RosterEntry, hoard: Hoard, hero: HeroDefinition): RosterEntry {
  const { stats, healPower } = treasureBonus(hoard, hero.types);
  const { Grace: _, ...others } = entry.bonusStatusGrants;
  const { treasureStatGrants: _old, ...rest } = entry;
  return { ...rest, ...(Object.keys(stats).length > 0 && { treasureStatGrants: stats }), bonusStatusGrants: healPower ? { ...others, Grace: healPower } : others };
}

/** Every hero owned given what the hoard gives now; worked out again on every change and never saved. */
export function withTreasures(state: CampaignState, heroes: Record<string, HeroDefinition>): CampaignState {
  return { ...state, roster: state.roster.map((e) => withTreasure(e, state.hoard, heroes[e.heroId])) };
}
