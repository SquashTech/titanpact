// Charges (docs/charges.md): a move's per-fight count, spent per cast, kept through a switch, never
// refilled by Rest or the bench, and binding on both sides.

import * as assert from 'assert';
import { test } from './harness';
import { createFightState, withFullPools } from './fixtures';
import { heroes } from '../src/data/heroes';
import { moves } from '../src/data/moves';
import { typeChart } from '../src/data/typechart';
import { statuses } from '../src/data/statuses';
import { passives } from '../src/data/passives';
import { fieldEffects } from '../src/data/fieldEffects';
import { resolveRound } from '../src/engine/combat/resolveRound';
import type { Action } from '../src/engine/combat/actions';
import { chargesLeft, isMoveUsable } from '../src/engine/state';
import { chargeBoonPassives } from '../src/data/passives';
import { boonPool } from '../src/run/boons';
import { createRosterEntry } from '../src/run/state';
import { resolveConditionalPowerMultiplier } from '../src/engine/damage/damagePipeline';
import type { CombatState } from '../src/engine/state';

const config = { typeChart, heroes, moves, statuses, passives, fieldEffects, benchHpRegenFlat: 5 };

/** Two Barrier holders a side, a third on A's bench. */
function fixture(seed: number): CombatState {
  const state = createFightState(
    seed,
    [
      { combatantId: 'a1', heroId: 'cinderKnight', side: 'A' },
      { combatantId: 'a2', heroId: 'tidecaller', side: 'A' },
      { combatantId: 'a3', heroId: 'ironWarden', side: 'A' },
    ],
    [
      { combatantId: 'b1', heroId: 'ironWarden', side: 'B' },
      { combatantId: 'b2', heroId: 'packAlpha', side: 'B' },
    ]
  );
  const combatants = Object.fromEntries(
    Object.entries(state.combatants).map(([id, c]) => [id, withFullPools({ ...c, statModifiers: { ...c.statModifiers, manaPool: 999, hp: 1200 } })])
  );
  return { ...state, combatants };
}

const barrier = (combatantId: string): Action => ({ kind: 'move', combatantId, moveId: 'barrier', declaredTarget: combatantId }) as Action;

test('charges: a fight opens full, and a move without Charges reads as unlimited', () => {
  const state = fixture(1);
  assert.strictEqual(chargesLeft(state.combatants.a1, moves.barrier), 2);
  assert.strictEqual(chargesLeft(state.combatants.a1, moves[heroes.cinderKnight.moveIds[0]]), null);
});

test('charges: each cast spends one, and at none the move is refused without spending mana', () => {
  let state = fixture(2);
  state = resolveRound(state, [barrier('a1')], config).state;
  assert.strictEqual(chargesLeft(state.combatants.a1, moves.barrier), 1);
  state = resolveRound(state, [barrier('a1')], config).state;
  assert.strictEqual(chargesLeft(state.combatants.a1, moves.barrier), 0);
  assert.ok(!isMoveUsable(state, 'a1', moves.barrier));

  const before = state.combatants.a1.currentMana;
  const refused = resolveRound(state, [barrier('a1')], config);
  assert.ok(refused.events.some((e) => e.type === 'ActionBlocked' && e.combatantId === 'a1' && e.reason === 'moveUnavailable'));
  assert.ok(!refused.events.some((e) => e.type === 'MoveUsed' && e.combatantId === 'a1'));
  assert.ok(refused.state.combatants.a1.currentMana >= before, 'no mana paid for a refused cast');
});

test('charges: spent Charges stay spent through a switch out and back in', () => {
  let state = fixture(3);
  state = resolveRound(state, [barrier('a1')], config).state;
  state = resolveRound(state, [{ kind: 'switch', combatantId: 'a1', benchedCombatantId: 'a3' } as Action], config).state;
  assert.ok(state.bench.A.includes('a1'));
  state = resolveRound(state, [{ kind: 'switch', combatantId: 'a3', benchedCombatantId: 'a1' } as Action], config).state;
  assert.strictEqual(chargesLeft(state.combatants.a1, moves.barrier), 1, 'the bench refilled nothing');
});

test('charges: Rest restores mana, never a Charge', () => {
  let state = fixture(4);
  state = resolveRound(state, [barrier('a1')], config).state;
  state = resolveRound(state, [{ kind: 'rest', combatantId: 'a1' } as Action], config).state;
  assert.strictEqual(chargesLeft(state.combatants.a1, moves.barrier), 1);
});

test('charges: the enemy side is capped the same way', () => {
  let state = fixture(5);
  state = resolveRound(state, [barrier('b1')], config).state;
  state = resolveRound(state, [barrier('b1')], config).state;
  assert.ok(!isMoveUsable(state, 'b1', moves.barrier));
});

test('charges: every holder in the catalog holds a whole, positive count', () => {
  for (const move of Object.values(moves)) {
    if (move.chargesPerFight == null) continue;
    assert.ok(Number.isInteger(move.chargesPerFight) && move.chargesPerFight >= 1, `${move.id} holds ${move.chargesPerFight} Charges`);
  }
});

// --- Refills: Quiver's Retrieve and Retrieve+ (Restock) ---

function squall(seed: number, passiveId: string): CombatState {
  const state = fixture(seed);
  const base = createFightState(
    seed,
    [
      { combatantId: 'a1', heroId: 'stormRanger', side: 'A' },
      { combatantId: 'a2', heroId: 'tidecaller', side: 'A' },
    ],
    [
      { combatantId: 'b1', heroId: 'ironWarden', side: 'B' },
      { combatantId: 'b2', heroId: 'packAlpha', side: 'B' },
    ]
  );
  void state;
  const a1 = withFullPools({ ...base.combatants.a1, statModifiers: { ...base.combatants.a1.statModifiers, manaPool: 999 }, passives: { [passiveId]: { passiveId, stacks: 1 } } });
  return { ...base, combatants: { ...base.combatants, a1 } };
}

const arrow = (target: string): Action => ({ kind: 'move', combatantId: 'a1', moveId: 'stormArrow', declaredTarget: target }) as Action;
const setHp = (state: CombatState, id: string, hp: number): CombatState => ({ ...state, combatants: { ...state.combatants, [id]: { ...state.combatants[id], currentHp: hp } } });

test('charges: Quiver opens with Trick Arrow, holds Rune Arrow in his offers, and holds Retrieve', () => {
  assert.ok(heroes.stormRanger.moveIds.includes('quiver'));
  const { progressionTable } = require('../src/data/progression') as typeof import('../src/data/progression');
  assert.ok(progressionTable.moveTiers.stormRanger.includes('stormArrow'));
  assert.ok(moves.stormArrow.tags?.includes('arrow') && moves.stormArrow.chargesPerFight! > 0);
  assert.deepStrictEqual(heroes.stormRanger.passiveIds, ['retrieve']);
});

test('charges: Retrieve — an Arrow that knocks a foe out gets its Charge back; one that does not, does not', () => {
  let state = squall(11, 'retrieve');
  const hit = resolveRound(state, [arrow('b1')], config);
  assert.ok(!hit.state.combatants.b1.fainted);
  assert.strictEqual(chargesLeft(hit.state.combatants.a1, moves.stormArrow), moves.stormArrow.chargesPerFight! - 1, 'a hit that does not finish keeps the Charge spent');

  state = setHp(hit.state, 'b2', 1);
  const kill = resolveRound(state, [arrow('b2')], config);
  assert.ok(kill.state.combatants.b2.fainted);
  assert.ok(kill.events.some((e) => e.type === 'ChargeRestored' && e.combatantId === 'a1' && e.moveId === 'stormArrow'));
  assert.strictEqual(chargesLeft(kill.state.combatants.a1, moves.stormArrow), moves.stormArrow.chargesPerFight! - 1, 'the killing Arrow came back');
});

test('charges: Retrieve never gives back a Charge for a move that is not an Arrow', () => {
  let state = squall(12, 'retrieve');
  state = { ...state, combatants: { ...state.combatants, a1: { ...state.combatants.a1, chargesSpent: { wallStrike: 1 } } } };
  state = setHp(state, 'b2', 1);
  const kill = resolveRound(state, [{ kind: 'move', combatantId: 'a1', moveId: 'wallStrike', declaredTarget: 'b2' } as Action], config);
  assert.ok(kill.state.combatants.b2.fainted);
  assert.ok(!kill.events.some((e) => e.type === 'ChargeRestored'));
  assert.strictEqual(chargesLeft(kill.state.combatants.a1, moves.wallStrike), moves.wallStrike.chargesPerFight! - 2);
});

test('charges: Retrieve+ — Restock refills every Arrow on a Rest', () => {
  let state = squall(13, 'retrievePlus');
  state = { ...state, combatants: { ...state.combatants, a1: { ...state.combatants.a1, chargesSpent: { stormArrow: 3, pinningShot: 2, blind: 1 } } } };
  const rested = resolveRound(state, [{ kind: 'rest', combatantId: 'a1' } as Action], config);
  assert.strictEqual(chargesLeft(rested.state.combatants.a1, moves.stormArrow), moves.stormArrow.chargesPerFight);
  assert.strictEqual(chargesLeft(rested.state.combatants.a1, moves.pinningShot), moves.pinningShot.chargesPerFight);
  assert.strictEqual(chargesLeft(rested.state.combatants.a1, moves.blind), 1, 'Blind is not an Arrow');
});

test('charges: no restoreCharge refills on a timer, a switch or the bench (docs/charges.md)', () => {
  const banned = new Set(['SwitchedIn', 'SwitchedOut', 'RoundEnded', 'RoundStarted', 'ManaGained']);
  for (const passive of Object.values(passives)) {
    for (const reactive of [passive.reactive, passive.alsoReactive]) {
      if (!reactive) continue;
      const refills = [reactive.effect, reactive.alsoEffect].some((e) => e?.kind === 'restoreCharge');
      if (!refills) continue;
      assert.ok(!banned.has(reactive.hook), `${passive.id} refills Charges on ${reactive.hook}`);
      assert.ok(!reactive.whileBenched, `${passive.id} refills Charges from the bench`);
    }
  }
});

// --- Phase 4: the refill Boons (Riposte, Grim Resolve, Deep Breath) ---

function holding(state: CombatState, id: string, passiveId: string, chargesSpent: Record<string, number>): CombatState {
  const c = state.combatants[id];
  return { ...state, combatants: { ...state.combatants, [id]: { ...c, chargesSpent, passives: { ...c.passives, [passiveId]: { passiveId, stacks: 1 } } } } };
}

const fist = (id: string, target: string): Action => ({ kind: 'move', combatantId: id, moveId: 'ironFist', declaredTarget: target }) as Action;

test('charges: Riposte — a move turned away by this hero\'s Barrier gives the guard its Charge back, at most twice a fight', () => {
  let state = holding(fixture(21), 'a1', 'riposte', {});
  const guarded = resolveRound(state, [barrier('a1'), fist('b1', 'a1')], config);
  assert.ok(guarded.events.some((e) => e.type === 'MoveGuarded' && e.combatantId === 'a1'));
  assert.ok(guarded.events.some((e) => e.type === 'ChargeRestored' && e.combatantId === 'a1' && e.moveId === 'barrier'));
  assert.strictEqual(chargesLeft(guarded.state.combatants.a1, moves.barrier), 2, 'the read paid for itself');

  state = guarded.state;
  for (let i = 0; i < 2; i++) state = resolveRound(state, [barrier('a1'), fist('b1', 'a1')], config).state;
  assert.strictEqual(chargesLeft(state.combatants.a1, moves.barrier), 1, 'the third block is not repaid');
});

test('charges: Riposte does not fire on a Barrier nobody tested', () => {
  const state = holding(fixture(22), 'a1', 'riposte', {});
  const quiet = resolveRound(state, [barrier('a1'), fist('b1', 'a2')], config);
  assert.ok(!quiet.events.some((e) => e.type === 'ChargeRestored'));
  assert.strictEqual(chargesLeft(quiet.state.combatants.a1, moves.barrier), 1);
});

test('charges: Grim Resolve — the partner knocked out gives every charged move of this hero one back', () => {
  let state = holding(fixture(23), 'a1', 'grimResolve', { barrier: 2, blind: 1 });
  state = setHp(state, 'a2', 1);
  const r = resolveRound(state, [fist('b1', 'a2')], config);
  assert.ok(r.state.combatants.a2.fainted);
  assert.strictEqual(r.state.combatants.a1.chargesSpent?.barrier, 1);
  assert.strictEqual(r.state.combatants.a1.chargesSpent?.blind, 0);
});

test('charges: Deep Breath — a Rest gives every charged move one back', () => {
  const state = holding(fixture(24), 'a1', 'deepBreath', { barrier: 2, blind: 1 });
  const r = resolveRound(state, [{ kind: 'rest', combatantId: 'a1' } as Action], config);
  assert.deepStrictEqual(r.state.combatants.a1.chargesSpent, { barrier: 1, blind: 0 });
});

test('charges: a refill Boon is offered only to a roster that holds something it refills', () => {
  const plain = createRosterEntry('r1', 'cinderKnight', heroes.cinderKnight.moveIds);
  const guard = createRosterEntry('r2', 'thane', ['runeslash', 'barrier']);
  const archer = createRosterEntry('r3', 'stormRanger', heroes.stormRanger.moveIds);
  const charge = Object.keys(chargeBoonPassives);
  assert.deepStrictEqual(boonPool([plain], heroes).filter((id) => charge.includes(id)), []);
  assert.deepStrictEqual(boonPool([plain, guard], heroes).filter((id) => charge.includes(id)).sort(), ['deepBreath', 'grimResolve', 'riposte']);
  assert.deepStrictEqual(boonPool([archer], heroes).filter((id) => charge.includes(id)).sort(), ['deepBreath', 'grimResolve'], 'Riposte needs a guard');
});

// --- Phase 5: Last Shot (a move that reads its own Charges) ---

test('charges: Last Shot — Spellpiercer hits ×1.5 on its last Charge, read off the count as the cast began', () => {
  const m = moves.stormpiercer;
  assert.strictEqual(m.conditionalPower?.requiresLastCharge, true);
  const c = squall(31, 'retrieve').combatants.a1;
  assert.strictEqual(resolveConditionalPowerMultiplier(m, c, c, undefined, undefined, undefined, null, 2), 1);
  assert.strictEqual(resolveConditionalPowerMultiplier(m, c, c, undefined, undefined, undefined, null, 1), m.conditionalPower!.multiplier);

  const hitWith = (spent: number) => {
    const base = squall(32, 'retrieve');
    const state = { ...base, combatants: { ...base.combatants, a1: { ...base.combatants.a1, chargesSpent: { stormpiercer: spent } } } };
    const r = resolveRound(state, [{ kind: 'move', combatantId: 'a1', moveId: 'stormpiercer', declaredTarget: 'b1' } as Action], config);
    const hit = r.events.find((e) => e.type === 'DamageDealt' && e.sourceCombatantId === 'a1');
    return hit && hit.type === 'DamageDealt' ? hit.amount + (hit.absorbed ?? 0) : 0;
  };
  const first = hitWith(0);
  const last = hitWith(1);
  assert.ok(first > 0);
  assert.ok(Math.abs(last / first - 1.5) < 0.05, `last ${last} vs first ${first}`);
});

// --- Spreading Charges: the six moves of 2026-10-08 ---

test('charges: each spread Charge move holds Charges and sits in at least two heroes\' offers', () => {
  const { progressionTable } = require('../src/data/progression') as typeof import('../src/data/progression');
  for (const id of ['ironArrow', 'flashpoint', 'fullBloom', 'rocketPod', 'repairKit', 'batteryPack']) {
    assert.ok(moves[id]?.chargesPerFight, `${id} holds no Charges`);
    const holders = Object.keys(heroes).filter((h) => progressionTable.moveTiers[h]?.includes(id));
    assert.ok(holders.length >= 2, `${id} is offered to ${holders.length} hero(es)`);
  }
});
