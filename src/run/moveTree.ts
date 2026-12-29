// The move tree (docs/campaign.md §15, 2026-12-22): a hero's pool laid out as a short trunk, a fork of two
// roads that each end at a form, a meeting at the signature and a crown of Late moves closing at the mastered
// innate. Pure: a tree is built from a pool, the forms and an optional authored row; moveBoard.ts holds the state.

import type { HeroDefinition, MoveDefinition, StatKey } from '../engine/content';
import type { FormDefinition } from '../data/forms';
import type { MoveTreeRow } from '../data/moveTrees';
import type { BoardMove, BoardTier } from './moveBoard';
import { fightingShares, gradesFor, FIGHTING_STATS } from './growth';

/** Essence a move costs off the roads, by tier: first-pass, flagged. */
export const MOVE_PRICE: Record<BoardTier, number> = { early: 30, mid: 80, late: 200 };
/** A stat sphere off the roads, a third of the move above it. */
export const SPHERE_PRICE: Record<BoardTier, number> = { early: 10, mid: 25, late: 60 };
/** Essence a whole road costs from the starting kit, the same for every road of every hero: the first form's pace. */
export const ROAD_PRICE = 400;
/** A road's move against its gem, and how much dearer each step is than the one below it. */
const ROAD_MOVE_SHARE = 3;
const ROAD_CLIMB = 0.35;

/** A road's price split over the steps the starting kit leaves to buy, dearer toward the form, in fives. */
function roadPrices(ids: readonly string[], kit: readonly string[]): Map<string, number> {
  const steps = ids.flatMap((id, i) => {
    const climb = 1 + i * ROAD_CLIMB;
    const gem = { id: sphereNodeId(id), weight: climb };
    return kit.includes(id) ? [gem] : [gem, { id: moveNodeId(id), weight: ROAD_MOVE_SHARE * climb }];
  });
  const total = steps.reduce((sum, s) => sum + s.weight, 0);
  const out = new Map<string, number>();
  let spent = 0;
  let share = 0;
  for (const step of steps) {
    share += step.weight;
    const upTo = Math.round((ROAD_PRICE * share) / total / 5) * 5;
    out.set(step.id, Math.max(5, upTo - spent));
    spent = upTo;
  }
  return out;
}

/** Points a stat sphere grants, bought on the way to a move. */
export const SPHERE_POINTS = 2;

export type TreeZone = 'trunk' | 'spur' | 'road0' | 'road1' | 'meet' | 'crown0' | 'crown1';

export type TreeNode =
  | { id: 'root'; kind: 'root'; parents: readonly string[] }
  | { id: string; kind: 'move'; moveId: string; tier: BoardTier; price: number; signature: boolean; zone: TreeZone; parents: readonly string[] }
  | { id: string; kind: 'sphere'; stat: StatKey; tier: BoardTier; price: number; zone: TreeZone; parents: readonly string[] }
  | { id: string; kind: 'form'; formIndex: 0 | 1; formId: string; parents: readonly string[] }
  | { id: 'cap'; kind: 'cap'; parents: readonly string[] };

export interface MoveTree {
  nodes: readonly TreeNode[];
  /** The move ids on each road, in walking order: all known opens that road's form. */
  roads: readonly [readonly string[], readonly string[]];
  /** Every move on the tree. */
  moveIds: readonly string[];
}

export const moveNodeId = (moveId: string) => `m:${moveId}`;
/** The sphere on the way into a move. */
export const sphereNodeId = (moveId: string) => `s:${moveId}`;

/** Whether the move above a sphere is still to learn. */
export const leadsOn = (sphereId: string, known: ReadonlySet<string>) => !known.has(sphereId.slice(2));

/** What a hero has of its tree: the moves known, the spheres bought, the forms taken. */
export interface TreeProgress {
  known: ReadonlySet<string>;
  spheres: ReadonlySet<string>;
  forms: readonly string[];
}
export const formNodeId = (i: 0 | 1) => `form${i}`;

const OFFENSE: Record<'physical' | 'magical', StatKey> = { physical: 'attack', magical: 'intelligence' };

/** The fighting stats a road's spheres cycle through: its form's grants, largest first, HP and Mana read as their guard. */
function roadStats(form: FormDefinition | undefined, fallback: readonly StatKey[]): StatKey[] {
  if (!form) return [...fallback];
  const mapped = Object.entries(form.statGrants)
    .sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))
    .map(([stat]) => (stat === 'hp' ? 'defense' : stat === 'manaPool' ? 'wisdom' : (stat as StatKey)))
    .filter((s) => (FIGHTING_STATS as readonly string[]).includes(s));
  const unique = [...new Set(mapped)];
  return unique.length > 0 ? unique : [...fallback];
}

/** Attack and Intelligence this close at base are kept even on purpose (Reverie, Motley). */
const EVEN_HANDS = 5;

/** The attack stat a hero's gems never raise: the one its attacks hardly swing with, three to one or worse. Null for a hero that uses both. */
export function idleHand(hero: HeroDefinition, moveIds: readonly string[], moves: Record<string, MoveDefinition>): StatKey | null {
  const hits = moveIds.filter((id) => moves[id]?.kind === 'damage').map((id) => leanOf(moves[id]));
  const physical = hits.filter((s) => s === 'attack').length;
  const magical = hits.length - physical;
  if (physical === magical || Math.abs(hero.baseStats.attack - hero.baseStats.intelligence) <= EVEN_HANDS) return null;
  const [idle, few, many]: [StatKey, number, number] = physical > magical ? ['intelligence', magical, physical] : ['attack', physical, magical];
  return few * 3 <= many ? idle : null;
}

/** Gem stats with the idle hand swapped for the hero's next best. */
function usefulStats(stats: readonly StatKey[], idle: StatKey | null, next: readonly StatKey[]): StatKey[] {
  const kept = stats.filter((stat) => stat !== idle);
  if (kept.length === stats.length) return [...stats];
  return [...new Set([...kept, ...next.filter((stat) => stat !== idle)])].slice(0, 2);
}

/** What a move leans toward, for splitting a pool between two forms: its offence for a hit, its guard otherwise. */
function leanOf(move: MoveDefinition): StatKey {
  if (move.kind === 'damage') return OFFENSE[move.category === 'magical' ? 'magical' : 'physical'];
  return move.kind === 'heal' ? 'wisdom' : 'defense';
}

/** How well a move suits a form: the form's own element first, then how much of what the move leans on the form grants. */
function fit(move: MoveDefinition, hero: HeroDefinition, form: FormDefinition | undefined): number {
  if (!form) return 0;
  const added = form.types.filter((t) => !hero.types.includes(t));
  if (added.includes(move.type)) return 100;
  return form.statGrants[leanOf(move)] ?? 0;
}

/** Moves split between two sides by which form suits each, strongest preference first, neither side more than `slack` longer. */
function splitByFit(ids: readonly string[], hero: HeroDefinition, forms: readonly FormDefinition[], moves: Record<string, MoveDefinition>, slack: number): [string[], string[]] {
  const sides: [string[], string[]] = [[], []];
  const cap = Math.ceil((ids.length + slack) / 2);
  const ranked = ids
    .map((id) => ({ id, d: fit(moves[id], hero, forms[0]) - fit(moves[id], hero, forms[1]) }))
    .sort((x, y) => Math.abs(y.d) - Math.abs(x.d));
  for (const { id, d } of ranked) {
    const want = d > 0 ? 0 : d < 0 ? 1 : sides[0].length <= sides[1].length ? 0 : 1;
    const side = sides[want].length < cap ? want : ((1 - want) as 0 | 1);
    sides[side].push(id);
  }
  return sides;
}

const statusesOf = (move: MoveDefinition) => [move.statusApplication ?? [], move.randomStatusApplication ?? []].flat().map((a) => a.statusId as string);

/** Whether `setter` gives `move` what it waits on: the status or field it pays off, or for an Elemental Force an attack to use it. */
export function setsUp(setter: MoveDefinition, move: MoveDefinition): boolean {
  const wants = [move.requiresTargetStatus, move.conditionalPower?.requiresTargetStatus, move.detonatesStatus].filter((s): s is string => s !== undefined);
  if (wants.some((s) => statusesOf(setter).includes(s))) return true;
  const field = move.conditionalPower?.requiresFieldEffect ?? move.advancesField;
  if (field !== undefined && setter.fieldEffectApplication === field) return true;
  return setter.kind === 'damage' && statusesOf(move).includes(`${setter.type}Force`);
}

/** The hardest hit a road brings forward to open a new element. */
const OPENING_POWER = 55;

/** A road in the order it makes sense to learn: an element new to the hero opens on an attack, and a payoff waits for what sets it up. */
function sensibleOrder(ids: readonly string[], hero: HeroDefinition, moves: Record<string, MoveDefinition>): string[] {
  const out = [...ids];
  for (const type of new Set(ids.map((id) => moves[id].type))) {
    if (hero.types.includes(type)) continue;
    const first = out.findIndex((id) => moves[id].type === type);
    const attack = out.findIndex((id) => moves[id].type === type && moves[id].kind === 'damage');
    if (attack > first && (moves[out[attack]].basePower ?? 0) <= OPENING_POWER) out.splice(first, 0, ...out.splice(attack, 1));
  }
  for (const id of ids) {
    const at = out.indexOf(id);
    if (at === 0 && moves[id].kind === 'damage') continue;
    if (out.slice(0, at).some((s) => setsUp(moves[s], moves[id])) || setsUp(moves[id], moves[id])) continue;
    const setter = out.findIndex((s, i) => i > at && setsUp(moves[s], moves[id]));
    if (setter > at) out.splice(setter, 0, ...out.splice(at, 1));
  }
  return out;
}

/**
 * The row a hero walks when none is authored: what its trunk holds, moves outside both forms'
 * elements as spurs (two at most), every other Early and Mid split between the roads by which form suits it, the
 * Mid that suits both forms most evenly as the meeting, the Late moves split the same way into the crown.
 */
export function derivedRow(hero: HeroDefinition, pool: readonly BoardMove[], forms: readonly FormDefinition[], moves: Record<string, MoveDefinition>, start: readonly string[]): MoveTreeRow {
  const kit = start.filter((id) => pool.some((m) => m.moveId === id));
  const rest = pool.filter((m) => !kit.includes(m.moveId) && !m.signature);
  const late = rest.filter((m) => m.tier === 'late').map((m) => m.moveId);
  const body = rest.filter((m) => m.tier !== 'late');
  const formTypes = new Set(forms.flatMap((f) => f.types));
  const spurs = body.filter((m) => !formTypes.has(moves[m.moveId].type) && !hero.types.includes(moves[m.moveId].type)).slice(0, 2).map((m) => m.moveId);
  const walk = body.filter((m) => !spurs.includes(m.moveId));
  const lean = (id: string) => Math.abs(fit(moves[id], hero, forms[0]) - fit(moves[id], hero, forms[1]));
  const meet = walk
    .filter((m) => m.tier === 'mid' && hero.types.includes(moves[m.moveId].type))
    .sort((x, y) => lean(x.moveId) - lean(y.moveId))
    .slice(0, 1)
    .map((m) => m.moveId);
  let between = walk.filter((m) => !meet.includes(m.moveId)).map((m) => m.moveId);
  // An odd move out joins the meeting, so the two roads are always the same length.
  if (between.length % 2 === 1) {
    const even = [...between].sort((x, y) => lean(x) - lean(y) || (moves[x].tier === 'mid' ? -1 : 1))[0];
    meet.push(even);
    between = between.filter((id) => id !== even);
  }
  const roads = splitByFit(between, hero, forms, moves, 0);
  const order = (ids: string[]) => pool.filter((m) => ids.includes(m.moveId)).map((m) => m.moveId);
  const crown = splitByFit(late, hero, forms, moves, 1);
  return {
    trunk: kit,
    spurs,
    roads: [sensibleOrder(order(roads[0]), hero, moves), sensibleOrder(order(roads[1]), hero, moves)],
    meet: order(meet),
    crown: [order(crown[0]), order(crown[1])],
  };
}

/** The tree off a row: nodes with their parents and the sphere on the way into each move. `kit` is what the hero knows at the start, free on its roads. */
export function buildTree(hero: HeroDefinition, pool: readonly BoardMove[], forms: readonly FormDefinition[], row: MoveTreeRow, kit: readonly string[], moves: Record<string, MoveDefinition>): MoveTree {
  const tierOf = (id: string): BoardTier => pool.find((m) => m.moveId === id)?.tier ?? 'mid';
  const shares = fightingShares(gradesFor(hero));
  const ranked = [...FIGHTING_STATS].sort((a, b) => shares[b] - shares[a]) as StatKey[];
  const idle = idleHand(hero, pool.map((m) => m.moveId), moves);
  const best = usefulStats(ranked.slice(0, 2), idle, ranked);
  const nodes: TreeNode[] = [{ id: 'root', kind: 'root', parents: [] }];
  const onRoad = new Map([...roadPrices(row.roads[0], kit), ...roadPrices(row.roads[1], kit)]);
  const chain = (ids: readonly string[], zone: TreeZone, from: readonly string[], stats: readonly StatKey[] | null): string[] => {
    let parents = from;
    ids.forEach((moveId, i) => {
      const id = moveNodeId(moveId);
      if (stats) {
        nodes.push({ id: sphereNodeId(moveId), kind: 'sphere', stat: stats[i % stats.length], tier: tierOf(moveId), price: onRoad.get(sphereNodeId(moveId)) ?? SPHERE_PRICE[tierOf(moveId)], zone, parents });
        parents = [sphereNodeId(moveId)];
      }
      nodes.push({ id, kind: 'move', moveId, tier: tierOf(moveId), price: onRoad.get(id) ?? (zone === 'trunk' ? MOVE_PRICE.early : MOVE_PRICE[tierOf(moveId)]), signature: moveId === hero.signatureMoveId, zone, parents });
      parents = [id];
    });
    return [...parents];
  };
  // No gems on the way: the first buy is a move, and the second is the fork.
  const trunkEnd = chain(row.trunk, 'trunk', ['root'], null);
  const formEnds = ([0, 1] as const).map((i) => {
    const end = chain(row.roads[i], i === 0 ? 'road0' : 'road1', trunkEnd, usefulStats(roadStats(forms[i], best), idle, ranked));
    if (!forms[i]) return end;
    nodes.push({ id: formNodeId(i), kind: 'form', formIndex: i, formId: forms[i].id, parents: end });
    return [formNodeId(i)];
  });
  const meetIds = hero.signatureMoveId && pool.some((m) => m.moveId === hero.signatureMoveId) ? [...row.meet, hero.signatureMoveId] : [...row.meet];
  const meetEnd = chain(meetIds, 'meet', [...formEnds[0], ...formEnds[1]], best);
  const spurFrom = meetIds.length > 0 ? [moveNodeId(meetIds[0])] : meetEnd;
  for (const moveId of row.spurs) chain([moveId], 'spur', spurFrom, null);
  const crownEnds = ([0, 1] as const).flatMap((i) => chain(row.crown[i], i === 0 ? 'crown0' : 'crown1', meetEnd, i === 0 ? [best[0]] : [best[1] ?? best[0]]));
  nodes.push({ id: 'cap', kind: 'cap', parents: [...new Set(crownEnds)] });
  const moveIds = nodes.flatMap((n) => (n.kind === 'move' ? [n.moveId] : []));
  return { nodes, roads: [row.roads[0], row.roads[1]], moveIds };
}

/** The stats the bought spheres grant. */
export function sphereGrants(tree: MoveTree, spheres: ReadonlySet<string>): Partial<Record<StatKey, number>> {
  const out: Partial<Record<StatKey, number>> = {};
  for (const n of tree.nodes) {
    if (n.kind === 'sphere' && spheres.has(n.id)) out[n.stat] = (out[n.stat] ?? 0) + SPHERE_POINTS;
  }
  return out;
}

/** Every move known and every sphere bought: the crown closed and the innate mastered. */
export function treeComplete(tree: MoveTree, got: TreeProgress): boolean {
  return tree.nodes.every((n) => (n.kind === 'move' ? got.known.has(n.moveId) : n.kind === 'sphere' ? got.spheres.has(n.id) : true));
}

/** A node reached: the root always, a move known, a sphere bought, a form taken, the cap with the tree whole. */
export function nodeLit(tree: MoveTree, node: TreeNode, got: TreeProgress): boolean {
  if (node.kind === 'root') return true;
  if (node.kind === 'move') return got.known.has(node.moveId);
  if (node.kind === 'sphere') return got.spheres.has(node.id);
  if (node.kind === 'form') return got.forms.includes(node.formId);
  return treeComplete(tree, got);
}

/** A node with a lit node below it: the way to it is open. */
export function nodeReachable(tree: MoveTree, node: TreeNode, got: TreeProgress): boolean {
  return node.parents.some((p) => {
    const parent = tree.nodes.find((n) => n.id === p);
    return !!parent && nodeLit(tree, parent, got);
  });
}

/** The first few moves of a tree from the bottom, and the spheres under them: the trunk, then both roads a step at a time, each stopping short of its form's last move. */
export function firstSteps(tree: MoveTree, count: number): { moveIds: string[]; sphereIds: string[] } {
  const trunk = tree.nodes.flatMap((n) => (n.kind === 'move' && n.zone === 'trunk' ? [n.moveId] : []));
  const [a, b] = tree.roads.map((road) => road.slice(0, -1));
  const roads = Array.from({ length: Math.max(a.length, b.length) }, (_, i) => [a[i], b[i]]).flat().filter((id) => id !== undefined);
  const walked = roads.slice(0, Math.max(0, count - trunk.length));
  return { moveIds: [...trunk.slice(0, count), ...walked], sphereIds: walked.map(sphereNodeId) };
}

/** Moves and spheres left on a road before its form opens. */
export function roadNodesLeft(tree: MoveTree, road: 0 | 1, got: TreeProgress): number {
  const zone = road === 0 ? 'road0' : 'road1';
  return tree.nodes.filter((n) => (n.kind === 'move' || n.kind === 'sphere') && n.zone === zone && !nodeLit(tree, n, got)).length;
}
