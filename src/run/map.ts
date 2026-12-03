// One act's branching map (docs/run-loop.md): a uniform per-act shape, seeded
// so a map is reproducible. `fight` draws the mob layer, `skirmish`/`elite` the
// recruitable pool, `boss` the Location's champion over mob escorts (run/encounters.ts).
// `battle` is the act's later hallway fights: the opener's shape without its item.

import { createRng, nextFloat, type RngState } from '../engine/rng/seededRng';
// Value import, but state.ts only takes `RunMap` back as a type — no runtime cycle.
import { FINALE_ACT } from './state';

/** Listed as a value, not just a union, so a loaded save can check a node type it read back (save.ts). */
export const MAP_NODE_TYPES = [
  'fight',
  'skirmish',
  'battle',
  'elite',
  'boss',
  // The Shop (run/shop.ts, docs/pages.md): the forced row before the Guardian.
  'shop',
  'equipmentReward',
  'scrollReward',
  'manaWellReward',
  'forgeReward',
  'leyLineReward',
  'restReward',
  'passiveReward',
  'blessingReward',
  'recruitReward',
  // Two copies of one hero of a type the player fields (docs/seats-and-copies.md §2.2).
  'copyReward',
  'mentorReward',
  'tutorReward',
  'scribeReward',
  'academyReward',
  // A patron seat (docs/patrons.md): off the map since the packs took its rows; an older save's map still resolves.
  'patronSeat',
  // A pack seat (run/packs.ts, docs/packs.md): one pack a tile, two tiles a seat, every copy in it taken.
  'packReward',
  'event',
  // The finale act only (docs/run-loop.md §4): the Herald and, behind it in the same fight, the
  // Titan's Eyes (docs/titan-eyes.md §10).
  'finale',
] as const;

export type MapNodeType = (typeof MAP_NODE_TYPES)[number];

export interface MapNode {
  id: string;
  type: MapNodeType;
  row: number;
  col: number;
  /** Next-row nodes reachable from this one. Empty only for the boss node. */
  nextIds: string[];
}

export interface RunMap {
  seed: number;
  nodes: Record<string, MapNode>;
  /** Row 0 = the single entry node, last row = the single boss node. */
  rows: string[][];
  startNodeIds: string[];
  bossNodeId: string;
}

// row 0 the Doodle opener, 2/4/6 hero fights (a tile a type, run/encounters.ts heroFightTypeOf), 1/5 pick-1-of-3 rewards, 3 and 7 pack seats, 8 the
// funnel, 9 boss (docs/seats-and-copies.md §2.1, per user direction 2026-11-29). `elite`, `battle`,
// `recruitReward`, `scribeReward` and the cut reward nodes (Gems, Boon, Mana Well, Forge, Ley Line)
// stay node types so an older save's map still resolves.
const ROW_WIDTHS = [1, 3, 3, 2, 3, 3, 3, 2, 1, 1] as const;

/** The act's fights before the Guardian: the Doodle opener, then a hero fight after each reward row and at the old fork. */
const HALLWAY_ROWS: readonly number[] = [0, 2, 6];

/** The first pack seat, right before the middle hero fight. */
const SPLICED_ROW = 3;

const ELITE_ROW = 4;

/** The second pack seat, right before the Shop. */
const ACADEMY_ROW = 7;

/** Won encounters before a node in `row` inside its act: the fights in the rows above it. */
export function encountersBeforeRow(row: number): number {
  return [...HALLWAY_ROWS, ELITE_ROW, ROW_WIDTHS.length - 1].filter((r) => r < row).length;
}

const LAST_MENTOR_ACT = 3;

/** The pack seats (docs/packs.md): two tiles each, a pack on each, every tile above linking to both. */
export const SEAT_ROWS: readonly number[] = [SPLICED_ROW, ACADEMY_ROW];

/** An older save's patron seats sat on the same rows. */
export const PATRON_ROWS = SEAT_ROWS;

/** The Mentor and the Tutor left their forced seat for the reward rows: the Mentor through LAST_MENTOR_ACT, the Tutor after. */
const MENTOR_WEIGHT = 25;
const TUTOR_WEIGHT = 25;

/** The copy node holds the Recruit's seat weight (docs/seats-and-copies.md §2.2). */
export const RECRUIT_WEIGHT = 75;

/** Every reward row holds a Treasure through ITEM_RICH_ACTS; after it a Treasure is only weighted (docs/active-items.md §4). */
const GUARANTEED_REWARD: MapNodeType = 'equipmentReward';

/** Acts that fill the six seats: a Treasure in every reward row and an item on the Camp's Mend door. */
export const ITEM_RICH_ACTS = 2;

/** Act 1's first reward row always holds a copy node: a two-hero draft does not wait on the dice for its third. */
const GUARANTEED_RECRUIT = { act: 1, row: 1 } as const;

export function rewardWeightsFor(actNumber: number): readonly [MapNodeType, number][] {
  return [...REWARD_WEIGHTS, actNumber <= LAST_MENTOR_ACT ? ['mentorReward', MENTOR_WEIGHT] : ['tutorReward', TUTOR_WEIGHT]];
}

/** Every act's rows are the same width: the funnel is one Camp, forced (docs/guild-hall-overhaul.md §3). */
function rowWidthsFor(actNumber: number): number[] {
  void actNumber;
  return [...ROW_WIDTHS];
}

/** Reward-row pool, before the act's Mentor or Tutor joins it (rewardWeightsFor). Weights are a first-pass balance. */
export const REWARD_WEIGHTS: readonly [MapNodeType, number][] = [
  // Treasure: an item, picked 1 of 3, into a seat — the map is where items come from (docs/seats-and-copies.md §4).
  ['equipmentReward', 78],
  // The copy node: two copies of one hero, beside the hero fights' one (docs/seats-and-copies.md §2.2).
  ['copyReward', RECRUIT_WEIGHT],
  // 16 → 30 when the slate grew from six to twenty-six, two thirds Location-gated (docs/wild-innates-and-events.md
  // §3.4): about five events offered a run where there were three. Still an inference, not a measured figure.
  ['event', 30],
  // The Rest: the roster made whole, priced against the two rewards beside it (docs/run-loop.md "Wounds").
  ['restReward', 30],
  // The Pactwarden's Shrine (2026-10-03, per user direction): a Blessing for one hero not already
  // holding one. Very rare on purpose — the run's opening pair is the Blessing supply.
  ['blessingReward', 3],
];

/** Weighted sample WITHOUT replacement — a reward row never repeats a type. REWARD_WEIGHTS is wider than any row, so `count` is always satisfiable. */
function pickWeightedDistinct(
  rng: RngState,
  weights: readonly [MapNodeType, number][],
  count: number
): { values: MapNodeType[]; nextState: RngState } {
  const remaining = [...weights];
  const values: MapNodeType[] = [];
  let state = rng;
  while (values.length < Math.min(count, remaining.length)) {
    const total = remaining.reduce((sum, [, w]) => sum + w, 0);
    const { value: roll, nextState } = nextFloat(state);
    state = nextState;
    let threshold = roll * total;
    let index = remaining.length - 1;
    for (let i = 0; i < remaining.length; i++) {
      threshold -= remaining[i][1];
      if (threshold <= 0) {
        index = i;
        break;
      }
    }
    values.push(remaining[index][0]);
    remaining.splice(index, 1);
  }
  return { values, nextState: state };
}

function nodeId(row: number, col: number): string {
  return `r${row}-c${col}`;
}

/**
 * The finale act is not a map (docs/run-loop.md §4): one node, the one fight — the Herald, and
 * the Titan's Eyes once it falls (docs/titan-eyes.md §10). The seed is kept only so a RunMap
 * stays reproducible from it.
 */
function finaleMap(seed: number): RunMap {
  const finaleId = nodeId(0, 0);
  return {
    seed,
    nodes: { [finaleId]: { id: finaleId, type: 'finale', row: 0, col: 0, nextIds: [] } },
    rows: [[finaleId]],
    startNodeIds: [finaleId],
    bossNodeId: finaleId,
  };
}

/**
 * Rows top-down (types first), forward edges within a column window, then a
 * repair pass so every node has an incoming edge.
 */
export function generateMap(seed: number, actNumber: number = 1): RunMap {
  if (actNumber >= FINALE_ACT) return finaleMap(seed);
  const rowWidths = rowWidthsFor(actNumber);
  const bossRow = rowWidths.length - 1;
  const funnelRow = bossRow - 1;
  const eliteRow = ELITE_ROW;

  function isRewardRow(row: number): boolean {
    return !HALLWAY_ROWS.includes(row) && !SEAT_ROWS.includes(row) && row !== eliteRow && row !== funnelRow && row !== bossRow;
  }

  function fixedNodeType(row: number, col: number): MapNodeType {
    if (row === 0) return 'fight';
    // A hero fight: the player picks the enemy type, and takes a copy of a hero beaten.
    if (HALLWAY_ROWS.includes(row) || row === eliteRow) return 'skirmish';
    if (SEAT_ROWS.includes(row)) return 'packReward';
    if (row === funnelRow) return 'shop';
    return 'boss';
  }

  let rng = createRng(seed);

  const nodes: Record<string, MapNode> = {};
  const rows: string[][] = [];

  for (let row = 0; row < rowWidths.length; row++) {
    const rowIds: string[] = [];
    // Reward rows roll a whole row at once (distinct sample); fixed rows never touch the RNG.
    const rewardRow = isRewardRow(row);
    let rewardTypes: MapNodeType[] = [];
    if (rewardRow) {
      const fixed: MapNodeType[] = actNumber <= ITEM_RICH_ACTS ? [GUARANTEED_REWARD] : [];
      if (actNumber === GUARANTEED_RECRUIT.act && row === GUARANTEED_RECRUIT.row) fixed.push('copyReward');
      const weights = rewardWeightsFor(actNumber).filter(([type]) => !fixed.includes(type));
      const picked = pickWeightedDistinct(rng, weights, rowWidths[row] - fixed.length);
      rewardTypes = picked.values;
      rng = picked.nextState;
      for (const type of fixed) {
        const { value, nextState } = nextFloat(rng);
        rng = nextState;
        rewardTypes.splice(Math.floor(value * (rewardTypes.length + 1)), 0, type);
      }
    }
    for (let col = 0; col < rowWidths[row]; col++) {
      const type = rewardRow ? rewardTypes[col] : fixedNodeType(row, col);
      const id = nodeId(row, col);
      nodes[id] = { id, type, row, col, nextIds: [] };
      rowIds.push(id);
    }
    rows.push(rowIds);
  }

  for (let row = 0; row < rowWidths.length - 1; row++) {
    const from = rows[row];
    const to = rows[row + 1];

    // The two forks every path arrives at holding BOTH options.
    //
    // The funnel has always been one: the Camp, the last stop before the Guardian, so a map that
    // decided it would be deciding the run.
    //
    // Elite-or-Battle joined it on 2026-09-08 (per user direction). It used to STEER — the reward
    // row above it sent left to the Elite, right to the Battle and middle to both — which priced
    // the choice rather than removing it, and read correctly while the whole act was on screen to
    // be read. It does not survive the map becoming a scene: with only the row in front of you
    // visible, a reward two steps back quietly closing an encounter is a rule the player is asked
    // to hold in their head rather than see. The choice is now simply always there.
    // Both fork options lead to the whole reward row after it, so the fight taken never narrows the reward.
    if ((row + 1 === funnelRow || HALLWAY_ROWS.includes(row + 1) || HALLWAY_ROWS.includes(row) || row + 1 === eliteRow || row === eliteRow || SEAT_ROWS.includes(row + 1) || SEAT_ROWS.includes(row)) && to.length > 1) {
      for (const fromId of from) nodes[fromId].nextIds = [...to];
      continue;
    }

    for (const fromId of from) {
      // Clamp into the TARGET row's width first, or a narrow `to` yields an empty window and strands the node.
      const targetCol = Math.min(nodes[fromId].col, to.length - 1);
      const windowLo = Math.max(0, targetCol - 1);
      const windowHi = Math.min(to.length - 1, targetCol + 1);
      const candidates = to.slice(windowLo, windowHi + 1);

      const { value: edgeRoll, nextState: s1 } = nextFloat(rng);
      rng = s1;
      const edgeCount = candidates.length > 1 && edgeRoll < 0.4 ? 2 : 1;

      const picked = new Set<string>();
      while (picked.size < Math.min(edgeCount, candidates.length)) {
        const { value: idx, nextState: s2 } = nextFloat(rng);
        rng = s2;
        picked.add(candidates[Math.floor(idx * candidates.length)]);
      }
      nodes[fromId].nextIds = [...picked];
    }

    // Repair pass: every node in the next row gets an incoming edge.
    const reached = new Set(from.flatMap((id) => nodes[id].nextIds));
    for (const toId of to) {
      if (reached.has(toId)) continue;
      const toCol = nodes[toId].col;
      let nearest = from[0];
      let bestDist = Infinity;
      for (const fromId of from) {
        const dist = Math.abs(nodes[fromId].col - toCol);
        if (dist < bestDist) {
          bestDist = dist;
          nearest = fromId;
        }
      }
      nodes[nearest].nextIds.push(toId);
    }
  }

  return {
    seed,
    nodes,
    rows,
    startNodeIds: rows[0],
    bossNodeId: rows[bossRow][0],
  };
}

/** The reward node that opens on the road's chest (NodeRewardScreen). */
export type RewardNodeType = 'equipmentReward';
