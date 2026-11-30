import * as assert from 'assert';
import { test } from './harness';
import { heroes } from '../src/data/heroes';
import { equipment } from '../src/data/equipment';
import { createRunState, createRosterEntry, addRosterEntry, type RunState } from '../src/run/state';
import { generateMap } from '../src/run/map';
import { seatCapForAct } from '../src/run/equipment';
import { CONSUMABLE_HOLD_CAP } from '../src/run/consumables';
import {
  anyoneCanReceive,
  liftTarget,
  itemReceiptFor,
  seatItem,
  reachableNodeIds,
  advanceToNode,
  grantRelicReward,
  forgeItem,
  forgeable,
  leaveItem,
  RunProgressError,
} from '../src/run/runProgress';

function seedRoster(heroIds: string[]) {
  let run = createRunState();
  for (const heroId of heroIds) {
    run = addRosterEntry(run, createRosterEntry(heroId, heroId, heroes[heroId].moveIds));
  }
  return run;
}

/** Roster of one or two heroes, each already holding the listed item ids. rosterId === heroId. */
function gearedRun(heroA: string, itemsA: string[], heroB?: string, itemsB: string[] = []): RunState {
  const run = seedRoster(heroB ? [heroA, heroB] : [heroA]);
  const held: Record<string, string[]> = { [heroA]: itemsA, ...(heroB ? { [heroB]: itemsB } : {}) };
  return { ...run, roster: run.roster.map((r) => ({ ...r, equipment: held[r.rosterId] ?? [] })) };
}

// --- Reachability / advancing ---

test('runProgress: a run with no map has no reachable nodes', () => {
  const run = seedRoster(['cinderKnight']);
  assert.deepStrictEqual(reachableNodeIds(run), []);
});

test('runProgress: before entering the map, the start row is reachable', () => {
  const map = generateMap(1);
  const run = { ...seedRoster(['cinderKnight']), map };
  assert.deepStrictEqual(reachableNodeIds(run), map.startNodeIds);
});

test('runProgress: advanceToNode moves onto a reachable node and marks it visited', () => {
  const map = generateMap(1);
  const run = { ...seedRoster(['cinderKnight']), map };
  const firstNode = map.startNodeIds[0];

  const next = advanceToNode(run, firstNode);
  assert.strictEqual(next.currentNodeId, firstNode);
  assert.deepStrictEqual(next.visitedNodeIds, [firstNode]);
  assert.deepStrictEqual(reachableNodeIds(next), map.nodes[firstNode].nextIds);
});

test('runProgress: advanceToNode rejects an unreachable node, an unknown node, and a mapless run', () => {
  const map = generateMap(1);
  const run = { ...seedRoster(['cinderKnight']), map };
  assert.throws(() => advanceToNode(run, 'not-a-real-node'), RunProgressError);
  assert.throws(() => advanceToNode(seedRoster(['cinderKnight']), map.startNodeIds[0]), RunProgressError);

  const farNode = map.bossNodeId;
  if (!map.startNodeIds.includes(farNode)) {
    assert.throws(() => advanceToNode(run, farNode), RunProgressError);
  }
});

// --- Reward grants ---

test('runProgress: grantRelicReward appends a relic id, duplicates allowed', () => {
  const run = seedRoster(['cinderKnight']);
  const next = grantRelicReward(grantRelicReward(run, 'ironStandard'), 'ironStandard');
  assert.deepStrictEqual(next.relics, ['ironStandard', 'ironStandard']);
});

// --- Seats (docs/seats-and-copies.md §3) ---

test('runProgress: a seat takes items up to the act cap, the same item twice included, and never replaces one', () => {
  let run = seedRoster(['cinderKnight']);
  assert.strictEqual(seatCapForAct(run.actNumber), 2);
  run = seatItem(run, 'cinderKnight', 'sword.common', equipment);
  run = seatItem(run, 'cinderKnight', 'sword.common', equipment);
  assert.deepStrictEqual(run.roster[0].equipment, ['sword.common', 'sword.common'], 'no merge, two of one');
  assert.deepStrictEqual(itemReceiptFor(run, run.roster[0]), { kind: 'none', reason: 'full' });
  assert.ok(!anyoneCanReceive(run));
  assert.throws(() => seatItem(run, 'cinderKnight', 'spear.rare', equipment), RunProgressError);
  const later = { ...run, actNumber: 2 };
  assert.deepStrictEqual(itemReceiptFor(later, later.roster[0]), { kind: 'take' }, 'the cap opens by act');
});

test('runProgress: seatItem rejects a hero not seated and an unknown item', () => {
  const run = seedRoster(['cinderKnight']);
  assert.throws(() => seatItem(run, 'nobody', 'sword.common', equipment), RunProgressError);
  assert.throws(() => seatItem(run, 'cinderKnight', 'nothing', equipment), RunProgressError);
});

test('runProgress: leaving an item pays the flask the purse holds fewer of, HP on a tie, lost at the cap', () => {
  const run = gearedRun('cinderKnight', ['sword.common']);
  const next = leaveItem(run, 'spear.rare', equipment);
  assert.strictEqual(next.consumables.hpPotion, run.consumables.hpPotion + 1, 'HP on a tie');
  assert.deepStrictEqual(next.roster[0].equipment, ['sword.common'], 'no socket touched');
  assert.strictEqual(leaveItem(next, 'spear.rare', equipment).consumables.mpPotion, run.consumables.mpPotion + 1, 'the scarcer flask');
  const full = { ...run, consumables: { hpPotion: CONSUMABLE_HOLD_CAP, mpPotion: CONSUMABLE_HOLD_CAP } };
  assert.deepStrictEqual(leaveItem(full, 'spear.rare', equipment).consumables, full.consumables, 'nothing past the cap');
  assert.throws(() => leaveItem(run, 'nothing', equipment), RunProgressError);
});

// --- The Forge, which the Forgemistress still works (run/patrons.ts) ---

/** A run in `actNumber`, its one hero wearing `worn`. Act matters: the window caps the lift. */
function shopRun(worn: string[], actNumber = 3): RunState {
  return { ...gearedRun('cinderKnight', worn), actNumber };
}

const SOCKET_0 = { rosterId: 'cinderKnight', index: 0 };

test('runProgress: a lift keeps the family and the enchant, and there is none above Mythic or on a Unique', () => {
  const lift = liftTarget(shopRun(['spear.rare.blazing']), 'spear.rare.blazing', equipment)!;
  assert.strictEqual(lift.targetId, 'spear.epic.blazing');
  assert.strictEqual(lift.targetRarity, 'epic');
  assert.strictEqual(liftTarget(shopRun([]), 'spear.mythic', equipment), null, 'nothing above Mythic');
  assert.strictEqual(liftTarget(shopRun([]), 'worldbreaker', equipment), null, 'a Unique has no ladder');
});

test('runProgress: the Forge lifts a tier AND binds the picked element, free', () => {
  const run = shopRun(['spear.rare']);
  const next = forgeItem(run, SOCKET_0, 'blazing', equipment);
  assert.deepStrictEqual(next.roster[0].equipment, ['spear.epic.blazing'], 'a tier up and bound, family kept');
  assert.deepStrictEqual(
    forgeItem(shopRun(['spear.rare.blazing']), SOCKET_0, 'tidal', equipment).roster[0].equipment,
    ['spear.epic.tidal'],
    'a rebinding overwrites'
  );
  assert.deepStrictEqual(
    forgeItem(shopRun(['spear.rare.blazing']), SOCKET_0, 'blazing', equipment).roster[0].equipment,
    ['spear.epic.blazing'],
    'the held element again is still a lift'
  );
});

test('runProgress: the Forge binds what it cannot lift, and refuses only work that changes nothing', () => {
  assert.deepStrictEqual(forgeItem(shopRun(['spear.mythic']), SOCKET_0, 'blazing', equipment).roster[0].equipment, ['spear.mythic.blazing'], 'nothing above Mythic — bound only');
  assert.deepStrictEqual(forgeItem(shopRun(['spear.epic'], 1), SOCKET_0, 'blazing', equipment).roster[0].equipment, ['spear.epic.blazing'], 'the act window caps the lift, not the binding');
  assert.throws(() => forgeItem(shopRun(['spear.mythic.blazing']), SOCKET_0, 'blazing', equipment), RunProgressError, 'no lift and the same element: nothing to do');
  assert.throws(() => forgeItem(shopRun([]), SOCKET_0, 'blazing', equipment), RunProgressError, 'an empty socket');
  assert.ok(forgeable(shopRun(['spear.mythic.blazing']), 'spear.mythic.blazing', equipment), 'another element is still work');
});

test("runProgress: the act window caps the lift, not just drops", () => {
  assert.strictEqual(liftTarget(shopRun(['spear.epic'], 1), 'spear.epic', equipment), null, 'Act 1 reaches Epic and no further');
  // Act 3 opens Mythic, so the same item is liftable there.
  assert.ok(liftTarget(shopRun(['spear.epic'], 3), 'spear.epic', equipment));
});

test('runProgress: the Forge binds a Unique even though it cannot lift it', () => {
  assert.deepStrictEqual(forgeItem(shopRun(['worldbreaker']), SOCKET_0, 'feral', equipment).roster[0].equipment, ['worldbreaker.feral']);
});
