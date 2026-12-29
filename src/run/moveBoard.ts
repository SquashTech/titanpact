// Essence buys moves (docs/campaign.md §15, 2026-12-21): every hero's pool evened to one size, each move
// bought once in the hero's own element and kept, walked up its tree (moveTree.ts) from a move already known.

import type { HeroDefinition, MoveDefinition } from '../engine/content';
import type { ProgressionTable } from './progression';
import type { RosterEntry } from './state';
import { STARTING_LEVEL, type CampaignState } from './campaign';
import { learnsetFor, type LearnsetEntry } from './learnset';
import { MOVE_CAP } from './progression';
import { levelOf } from './growth';
import { rosterHeroes, campaignProgression } from '../data/content';
import { moves as allMoves } from '../data/moves';
import { forms } from '../data/forms';
import { moveTrees } from '../data/moveTrees';
import { buildTree, derivedRow, firstSteps, leadsOn, moveNodeId, nodeReachable, roadNodesLeft, sphereGrants, treeComplete, type MoveTree, type TreeProgress } from './moveTree';

export type BoardTier = 'early' | 'mid' | 'late';

/** Board slots a tier: 20 in all, the signature taking one of Mid's. */
export const BOARD_SLOTS: Record<BoardTier, number> = { early: 8, mid: 8, late: 4 };

export interface BoardMove {
  moveId: string;
  tier: BoardTier;
  signature: boolean;
}

/** The hero's pool evened to the board's slots: the kit first, then each tier in learnset order. */
export function movePool(hero: HeroDefinition, table: ProgressionTable, moves: Record<string, MoveDefinition>): BoardMove[] {
  const byTier: Record<BoardTier, BoardMove[]> = { early: [], mid: [], late: [] };
  for (const { moveId } of learnsetFor(hero, table, moves)) {
    const signature = moveId === hero.signatureMoveId;
    const tier: BoardTier = signature ? 'mid' : (moves[moveId]?.tier ?? 'mid');
    if (byTier[tier].some((m) => m.moveId === moveId)) continue;
    byTier[tier].push({ moveId, tier, signature });
  }
  const fit = (tier: BoardTier) => {
    const list = byTier[tier];
    const sig = list.find((m) => m.signature);
    const rest = list.filter((m) => !m.signature).slice(0, BOARD_SLOTS[tier] - (sig ? 1 : 0));
    return sig ? [...rest, sig] : rest;
  };
  return [...fit('early'), ...fit('mid'), ...fit('late')];
}

const poolCache = new Map<string, BoardMove[]>();
/** The pool off the game's own data, cached. */
export function boardFor(heroId: string): BoardMove[] {
  let pool = poolCache.get(heroId);
  if (!pool) {
    pool = movePool(rosterHeroes[heroId], campaignProgression, allMoves);
    poolCache.set(heroId, pool);
  }
  return pool;
}

export function knownMoveIds(entry: RosterEntry): string[] {
  return [...entry.unlockedMoveIds, ...entry.spareMoveIds];
}

/** Pool moves the hero knows: what opens the forms and the tiers. */
export function poolMovesKnown(entry: RosterEntry, pool: readonly BoardMove[] = boardFor(entry.heroId)): number {
  const known = new Set(knownMoveIds(entry));
  return pool.filter((m) => known.has(m.moveId)).length;
}

/** Moves up a tree's trunk, before the fork. */
const TRUNK_MOVES = 3;
/** How many of them a hero starts with: the last is every tree's first buy. */
const STARTING_MOVES = 2;

/** The moves up a hero's trunk, from the bottom. */
function trunkMoves(heroId: string): string[] {
  const hero = rosterHeroes[heroId];
  const known = [...new Set([...hero.moveIds, ...movesOnJoining(learnsetFor(hero, campaignProgression, allMoves), boardFor(heroId), STARTING_LEVEL)])];
  return known.slice(0, Math.max(TRUNK_MOVES, hero.moveIds.length));
}

/** The moves a hero knows at the starting level. */
export function startingMoves(heroId: string): string[] {
  return trunkMoves(heroId).slice(0, STARTING_MOVES);
}

const treeCache = new Map<string, MoveTree>();
/** The hero's tree: its authored row, or the one its pool and forms derive. */
export function treeFor(heroId: string): MoveTree {
  let tree = treeCache.get(heroId);
  if (!tree) {
    const hero = rosterHeroes[heroId];
    const pool = boardFor(heroId);
    const heroForms = forms[heroId] ?? [];
    const trunk = trunkMoves(heroId);
    tree = buildTree(hero, pool, heroForms, moveTrees[heroId] ?? derivedRow(hero, pool, heroForms, allMoves, trunk), startingMoves(heroId), allMoves);
    treeCache.set(heroId, tree);
  }
  return tree;
}

/** Essence a move or a sphere costs on the hero's tree. */
export function nodePrice(heroId: string, nodeId: string): number {
  const node = treeFor(heroId).nodes.find((n) => n.id === nodeId);
  return node?.kind === 'move' || node?.kind === 'sphere' ? node.price : 0;
}
export const movePrice = (heroId: string, moveId: string) => nodePrice(heroId, moveNodeId(moveId));

/** What the hero has of its tree. */
export function progressOf(entry: RosterEntry, formsTaken: readonly string[] = []): TreeProgress {
  return { known: new Set(knownMoveIds(entry)), spheres: new Set(entry.treeSpheres ?? []), forms: formsTaken };
}

/** Moves and spheres left on a road before its form opens. */
export function roadLeft(entry: RosterEntry, road: 0 | 1): number {
  return roadNodesLeft(treeFor(entry.heroId), road, progressOf(entry));
}

/** The sphere grants and the mastered innate, read off what the hero has bought. */
export function withTree(entry: RosterEntry): RosterEntry {
  const tree = treeFor(entry.heroId);
  const got = progressOf(entry);
  return { ...entry, treeStatGrants: sphereGrants(tree, got.spheres), innateMastered: treeComplete(tree, got) };
}

/** The element a hero's moves are bought with: its own. */
export function essenceTypeOf(hero: HeroDefinition): string {
  return hero.types[0];
}

/** What the hero has still to spend: its element's whole pool, less its own buys and nobody else's. */
export function essenceLeft(state: CampaignState, entry: RosterEntry): number {
  return Math.max(0, (state.essence[essenceTypeOf(rosterHeroes[entry.heroId])] ?? 0) - (entry.essenceSpent ?? 0));
}

const spend = (entry: RosterEntry, price: number): RosterEntry => ({ ...entry, essenceSpent: (entry.essenceSpent ?? 0) + price });

export type BuyRefusal = 'known' | 'locked' | 'short' | 'notInPool';

export function buyRefusal(state: CampaignState, entry: RosterEntry, moveId: string, pool: readonly BoardMove[] = boardFor(entry.heroId)): BuyRefusal | null {
  const move = pool.find((m) => m.moveId === moveId);
  if (!move) return 'notInPool';
  if (knownMoveIds(entry).includes(moveId)) return 'known';
  const tree = treeFor(entry.heroId);
  const node = tree.nodes.find((n) => n.kind === 'move' && n.moveId === moveId);
  if (!node || !nodeReachable(tree, node, progressOf(entry, state.forms[entry.rosterId] ?? []))) return 'locked';
  if (essenceLeft(state, entry) < movePrice(entry.heroId, moveId)) return 'short';
  return null;
}

/** A move known: into the kit while it has room, otherwise spare. */
export function learnMoves(entry: RosterEntry, moveIds: readonly string[]): RosterEntry {
  let unlocked = [...entry.unlockedMoveIds];
  let spare = [...entry.spareMoveIds];
  for (const id of moveIds) {
    if (unlocked.includes(id) || spare.includes(id)) continue;
    if (unlocked.length < MOVE_CAP) unlocked = [...unlocked, id];
    else spare = [...spare, id];
  }
  return withTree({ ...entry, unlockedMoveIds: unlocked, spareMoveIds: spare });
}

/** Buys one pool move for the hero, out of its own share of the essence; the state unchanged when it can't be. */
export function buyMove(state: CampaignState, rosterId: string, moveId: string): CampaignState {
  const entry = state.roster.find((e) => e.rosterId === rosterId);
  if (!entry) return state;
  const pool = boardFor(entry.heroId);
  if (buyRefusal(state, entry, moveId, pool)) return state;
  const price = movePrice(entry.heroId, moveId);
  return { ...state, roster: state.roster.map((e) => (e === entry ? learnMoves(spend(e, price), [moveId]) : e)) };
}

export function sphereRefusal(state: CampaignState, entry: RosterEntry, sphereId: string): BuyRefusal | null {
  const tree = treeFor(entry.heroId);
  const node = tree.nodes.find((n) => n.id === sphereId);
  if (!node || node.kind !== 'sphere') return 'notInPool';
  if ((entry.treeSpheres ?? []).includes(sphereId)) return 'known';
  if (!nodeReachable(tree, node, progressOf(entry, state.forms[entry.rosterId] ?? []))) return 'locked';
  if (essenceLeft(state, entry) < node.price) return 'short';
  return null;
}

/** Buys one stat sphere for the hero, out of its own share of the essence; the state unchanged when it can't be. */
export function buySphere(state: CampaignState, rosterId: string, sphereId: string): CampaignState {
  const entry = state.roster.find((e) => e.rosterId === rosterId);
  if (!entry || sphereRefusal(state, entry, sphereId)) return state;
  const price = nodePrice(entry.heroId, sphereId);
  return { ...state, roster: state.roster.map((e) => (e === entry ? withTree({ ...spend(e, price), treeSpheres: [...(e.treeSpheres ?? []), sphereId] }) : e)) };
}

/** A hero with a move or a sphere it can buy now. */
export function canBuyAny(state: CampaignState, entry: RosterEntry): boolean {
  const pool = boardFor(entry.heroId);
  if (pool.some((m) => buyRefusal(state, entry, m.moveId, pool) === null)) return true;
  return treeFor(entry.heroId).nodes.some((n) => n.kind === 'sphere' && sphereRefusal(state, entry, n.id) === null);
}

/** A hero with a buy that leads on up its tree: a move, or a sphere below a move not yet known. */
export function canClimb(state: CampaignState, entry: RosterEntry): boolean {
  const pool = boardFor(entry.heroId);
  const known = new Set(knownMoveIds(entry));
  if (pool.some((m) => buyRefusal(state, entry, m.moveId, pool) === null)) return true;
  return treeFor(entry.heroId).nodes.some((n) => n.kind === 'sphere' && leadsOn(n.id, known) && sphereRefusal(state, entry, n.id) === null);
}

/** The pool moves a hero joining at `level` arrives knowing: what its learnset had reached, trained on the way. */
export function movesOnJoining(learnset: readonly LearnsetEntry[], pool: readonly BoardMove[], level: number): string[] {
  const inPool = new Set(pool.map((m) => m.moveId));
  return learnset.filter((e) => e.level <= level && inPool.has(e.moveId)).map((e) => e.moveId);
}

/** A hero joining the camp: as many moves as its level had reached, laid from the bottom of its tree so nothing it knows sits past a step it lacks. */
export function settleOnTree(entry: RosterEntry): RosterEntry {
  const reached = levelOf(entry) <= STARTING_LEVEL ? 0 : knownMoveIds(entry).length;
  const steps = firstSteps(treeFor(entry.heroId), levelOf(entry) <= STARTING_LEVEL ? STARTING_MOVES : Math.max(TRUNK_MOVES, reached));
  return learnMoves({ ...entry, unlockedMoveIds: [], spareMoveIds: [], treeSpheres: steps.sphereIds, essenceSpent: 0 }, steps.moveIds);
}

/** What a hero saved before the pool had paid for its tree: every step past those it would have joined with at its level, a starter past its starting moves. */
export function legacySpent(entry: RosterEntry, starter: boolean): number {
  const hero = rosterHeroes[entry.heroId];
  const level = starter ? STARTING_LEVEL : levelOf(entry);
  const reached = movesOnJoining(learnsetFor(hero, campaignProgression, allMoves), boardFor(entry.heroId), level).length;
  const free = firstSteps(treeFor(entry.heroId), level <= STARTING_LEVEL ? STARTING_MOVES : Math.max(TRUNK_MOVES, reached));
  const had = new Set([...knownMoveIds(entry).map(moveNodeId), ...(entry.treeSpheres ?? [])]);
  for (const id of [...free.moveIds.map(moveNodeId), ...free.sphereIds]) had.delete(id);
  return [...had].reduce((sum, id) => sum + nodePrice(entry.heroId, id), 0);
}

/** Essence the old stat pours cost a hero, by step count: what a save refunds. */
export function legacyPourRefund(steps: number): number {
  return 10 * steps + (5 * steps * (steps - 1)) / 2;
}
