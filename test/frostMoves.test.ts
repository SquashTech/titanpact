// Frost's movepool: requiresTargetStatus, conditionalPower.consumesStatus. Hand-off findings for this slate: docs/authoring-moves.md §10.

import { firstStatusApplication } from '../src/engine/content';
import { inLegacySlate } from './legacySlates';
import { statusApplicationsOf } from '../src/engine/content';
import * as assert from 'assert';
import { test } from './harness';
import { createFightState } from './fixtures';
import { heroes } from '../src/data/heroes';
import { moves } from '../src/data/moves';
import { signatureMoves } from '../src/data/signatures';
import { itemMoves } from '../src/data/itemMoves';
import { typeChart } from '../src/data/typechart';
import { statuses } from '../src/data/statuses';
import { passives } from '../src/data/passives';
import { fieldEffects } from '../src/data/fieldEffects';
import { resolveRound } from '../src/engine/combat/resolveRound';
import { applyStatus, statusGatedTargets } from '../src/engine/combat/statusEngine';
import type { Action } from '../src/engine/combat/actions';
import type { CombatState } from '../src/engine/state';
import { hasStatus, statusMagnitude } from '../src/engine/state';
import { scaleStatusMagnitude } from '../src/engine/status/statusMagnitude';

const config = { typeChart, heroes, moves, statuses, passives, fieldEffects, benchHpRegenFlat: 5 };

/** glacialWarden (Int) and rime (Atk) attack; ironWarden/wildOracle defend. */
function frostFixture(seed: number) {
  return createFightState(
    seed,
    [
      { combatantId: 'a1', heroId: 'glacialWarden', side: 'A' },
      { combatantId: 'a2', heroId: 'rime', side: 'A' },
    ],
    [
      { combatantId: 'b1', heroId: 'ironWarden', side: 'B' },
      { combatantId: 'b2', heroId: 'wildOracle', side: 'B' },
    ]
  );
}

/** Unlimited mana for everyone and 1200 HP for side B, so riders resolve instead of KOs (hp modifier moves with currentHp because getMaxHp reads both). */
function withDeepPools(state: CombatState): CombatState {
  const combatants = Object.fromEntries(
    Object.entries(state.combatants).map(([id, c]) => [
      id,
      {
        ...c,
        currentMana: 999,
        currentHp: c.side === 'B' ? 1200 : c.currentHp,
        statModifiers: { ...c.statModifiers, manaPool: 999, ...(c.side === 'B' ? { hp: 1200 } : {}) },
      },
    ])
  );
  return { ...state, combatants } as CombatState;
}

function afflict(state: CombatState, combatantId: string, statusId: string, magnitude?: number): CombatState {
  return applyStatus(state, 1, combatantId, statuses[statusId], magnitude !== undefined ? { magnitude } : {}).state;
}

/** Provoke lasts the round it lands in, which is all a same-round redirect needs. */
function provoke(state: CombatState, combatantId: string): CombatState {
  return applyStatus(state, 1, combatantId, statuses.Provoke, { duration: 1 }).state;
}

/** Forces `combatantId` to act first within its bracket. */
function outspeeds(state: CombatState, combatantId: string): CombatState {
  const c = state.combatants[combatantId];
  return {
    ...state,
    combatants: { ...state.combatants, [combatantId]: { ...c, statModifiers: { ...c.statModifiers, speed: 500 } } },
  };
}

// --- The pool itself ---

test('frost: the authored pool is the fifteen designed moves plus Snowball, Rime\'s Evolution move, Ice Shell, Rime Coat and the two 2026-09-15 additions, all Frost-typed', () => {
  const frost = Object.values(moves).filter((m) => inLegacySlate('Frost', m.id) && !(signatureMoves[m.id] || itemMoves[m.id]));
  assert.deepStrictEqual(
    frost.map((m) => m.id).sort(),
    [
      'absoluteZero', 'avalanche', 'blindingSnow', 'coldSnap', 'deepChill', 'frigidAir', 'frostArmor', 'frostBolt', 'frostWall',
      'glaciate', 'hoarfrostEdge', 'iceShard', 'iceShatter', 'iceShell', 'icicleThrust', 'permafrost', 'quickFreeze', 'rimeCoat', 'rimeWind',
      'snowBlast', 'snowball',
    ]
  );
});

test('frost: every "Spread" move in the design table targets both enemies, and the two "all other heroes" moves catch the partner', () => {
  const byTarget = (target: string) =>
    Object.values(moves)
      .filter((m) => inLegacySlate('Frost', m.id) && !(signatureMoves[m.id] || itemMoves[m.id]) && m.target === target)
      .map((m) => m.id)
      .sort();
  assert.deepStrictEqual(byTarget('bothEnemies'), ['avalanche', 'blindingSnow', 'permafrost', 'rimeWind']);
  assert.deepStrictEqual(byTarget('allOthers'), ['frigidAir', 'snowBlast']);
});

test('frost: no Frost move applies a status the catalog does not define, or gates on one', () => {
  for (const move of Object.values(moves)) {
    if (!inLegacySlate('Frost', move.id) || (signatureMoves[move.id] || itemMoves[move.id])) continue;
    for (const app of statusApplicationsOf(move)) {
      assert.ok(statuses[app.statusId], `${move.id} applies unknown status ${app.statusId}`);
    }
    if (move.requiresTargetStatus) {
      assert.ok(statuses[move.requiresTargetStatus], `${move.id} gates on unknown status ${move.requiresTargetStatus}`);
    }
    if (move.conditionalPower) {
      const scalesOff = move.conditionalPower.requiresTargetStatus ?? move.conditionalPower.requiresUserStatus;
      assert.ok(scalesOff && statuses[scalesOff], `${move.id} scales off unknown status`);
    }
  }
});

test('frost: Quick Freeze and Blinding Snow are the pool\'s only bracket plays — everything else resolves at priority 0', () => {
  for (const move of Object.values(moves)) {
    if (!inLegacySlate('Frost', move.id) || (signatureMoves[move.id] || itemMoves[move.id])) continue;
    assert.strictEqual(move.priority, move.id === 'quickFreeze' || move.id === 'blindingSnow' ? 1 : 0, `${move.id} has an unexpected priority bracket`);
  }
});

// --- MoveDefinition.requiresTargetStatus (Glaciate, Absolute Zero) ---

test('frost: statusGatedTargets keeps only the marked candidates, and passes an ungated move straight through', () => {
  const state = afflict(withDeepPools(frostFixture(400)), 'b1', 'Freeze');
  assert.deepStrictEqual(statusGatedTargets(state, moves.glaciate, ['b1', 'b2']), ['b1']);
  assert.deepStrictEqual(statusGatedTargets(state, moves.glaciate, ['b2']), [], 'an empty result is the correct answer, not a fallback');
  assert.deepStrictEqual(statusGatedTargets(state, moves.snowBlast, ['b1', 'b2']), ['b1', 'b2']);
});

test('frost: Glaciate lands on a Frozen foe', () => {
  const state = afflict(withDeepPools(frostFixture(401)), 'b1', 'Freeze');
  const result = resolveRound(state, [{ kind: 'move', combatantId: 'a1', moveId: 'glaciate', declaredTarget: 'b1' }], config);

  const hit = result.events.find((e) => e.type === 'DamageDealt');
  assert.ok(hit && hit.type === 'DamageDealt' && hit.targetCombatantId === 'b1');
  assert.strictEqual(
    result.events.some((e) => e.type === 'ActionBlocked'),
    false
  );
});

test('frost: an unmet gate fizzles the action for NO mana rather than landing a weaker hit', () => {
  const state = withDeepPools(frostFixture(402)); // nobody is Frozen
  const result = resolveRound(state, [{ kind: 'move', combatantId: 'a1', moveId: 'glaciate', declaredTarget: 'b1' }], config);
  // Compared against an idle round, not pre-round mana: the regen tick moves the number either way.
  const idle = resolveRound(state, [], config);

  assert.ok(
    result.events.some((e) => e.type === 'ActionBlocked' && e.combatantId === 'a1' && e.reason === 'targetStatusMissing'),
    'the gate must name itself in the log rather than reusing noValidTarget'
  );
  assert.strictEqual(
    result.events.some((e) => e.type === 'DamageDealt'),
    false,
    'a gate is legality, not a damage penalty'
  );
  assert.strictEqual(
    result.events.some((e) => e.type === 'MoveUsed'),
    false
  );
  assert.strictEqual(result.state.combatants.a1.currentMana, idle.state.combatants.a1.currentMana, 'a fizzle costs the turn and nothing else');
});

test('frost: the gate reads the mark LIVE, so a Freeze applied earlier in the same round already counts', () => {
  const state = outspeeds(withDeepPools(frostFixture(403)), 'a2');
  const actions: Action[] = [
    { kind: 'move', combatantId: 'a2', moveId: 'deepChill', declaredTarget: 'b1' },
    { kind: 'move', combatantId: 'a1', moveId: 'glaciate', declaredTarget: 'b1' },
  ];
  const result = resolveRound(state, actions, config);

  assert.strictEqual(
    result.events.some((e) => e.type === 'ActionBlocked'),
    false,
    'the mark was on the target by the time the gated move came up'
  );
  const hit = result.events.find((e) => e.type === 'DamageDealt' && e.moveId === 'glaciate');
  assert.ok(hit, 'Glaciate should have landed');
});

test('frost: a redirect pulling a gated strike onto an unmarked hero fizzles it rather than letting it land', () => {
  // Frozen b1 is the legal target; b2 taunts, so the move is pulled onto a hero the gate refuses.
  const pulled = provoke(afflict(withDeepPools(frostFixture(404)), 'b1', 'Freeze'), 'b2');
  const result = resolveRound(pulled, [{ kind: 'move', combatantId: 'a1', moveId: 'glaciate', declaredTarget: 'b1' }], config);

  assert.ok(result.events.some((e) => e.type === 'ActionBlocked' && e.reason === 'targetStatusMissing'));
  assert.strictEqual(
    result.events.some((e) => e.type === 'DamageDealt'),
    false,
    'the redirect must not sneak a Frozen-only hit onto an unfrozen hero'
  );
});

// --- conditionalPower.consumesStatus (Cold Snap) ---

test('frost: Cold Snap doubles into a Frozen foe and spends the mark, and is a plain hit into a clean one', () => {
  const clean = withDeepPools(frostFixture(405));
  const frozen = afflict(clean, 'b1', 'Freeze');
  const action: Action[] = [{ kind: 'move', combatantId: 'a2', moveId: 'coldSnap', declaredTarget: 'b1' }];

  const plain = resolveRound(clean, action, config);
  const cashed = resolveRound(frozen, action, config);

  const plainHit = plain.events.find((e) => e.type === 'DamageDealt');
  const cashedHit = cashed.events.find((e) => e.type === 'DamageDealt');
  assert.ok(plainHit && plainHit.type === 'DamageDealt');
  assert.ok(cashedHit && cashedHit.type === 'DamageDealt');

  assert.strictEqual(plainHit.basePowerMultiplier, 1);
  assert.strictEqual(cashedHit.basePowerMultiplier, 2);
  // Same seed, same roll: the ONLY difference is the BasePower input.
  assert.ok(Math.abs(cashedHit.amount - plainHit.amount * 2) <= 1, `${cashedHit.amount} should be about double ${plainHit.amount}`);

  assert.ok(
    cashed.events.some((e) => e.type === 'StatusRemoved' && e.combatantId === 'b1' && e.statusId === 'Freeze' && e.reason === 'consumed'),
    'the double is paid for with the mark'
  );
  assert.strictEqual(hasStatus(cashed.state.combatants.b1, 'Freeze'), false);
  assert.strictEqual(
    plain.events.some((e) => e.type === 'StatusRemoved'),
    false,
    'a hit that got no multiplier consumes nothing'
  );
});

test('frost: the conditional multiplier lands on BasePower and never leaks into multiplierTerm', () => {
  const frozen = afflict(withDeepPools(frostFixture(406)), 'b1', 'Freeze');
  const result = resolveRound(frozen, [{ kind: 'move', combatantId: 'a2', moveId: 'coldSnap', declaredTarget: 'b1' }], config);

  const hit = result.events.find((e) => e.type === 'DamageDealt');
  assert.ok(hit && hit.type === 'DamageDealt');
  assert.strictEqual(hit.basePowerMultiplier, 2);
  assert.strictEqual(hit.multiplierTerm, 1, 'the conditional must not become a damage-pipeline modifier');
  assert.strictEqual(hit.basePower, 55, 'the event carries the AUTHORED base power, with the multiplier beside it');
});

test('frost: a conditional move that does not author consumesStatus leaves the mark exactly where it found it', () => {
  // Fire's Immolate is the control case: same conditionalPower shape, no consumption.
  assert.strictEqual(moves.immolate.conditionalPower?.consumesStatus, undefined);
  const burned = afflict(withDeepPools(frostFixture(407)), 'b1', 'Burn', 40);
  const result = resolveRound(burned, [{ kind: 'move', combatantId: 'a1', moveId: 'immolate', declaredTarget: 'b1' }], config);

  const hit = result.events.find((e) => e.type === 'DamageDealt');
  assert.ok(hit && hit.type === 'DamageDealt' && hit.basePowerMultiplier === 3);
  assert.strictEqual(
    result.events.some((e) => e.type === 'StatusRemoved' && e.reason === 'consumed'),
    false
  );
  assert.strictEqual(hasStatus(result.state.combatants.b1, 'Burn'), true);
});

// --- Distribution ---

test('frost: every move id a hero or level-up pool points at actually exists', () => {
  const { progressionTable } = require('../src/data/progression') as typeof import('../src/data/progression');
  const { enemies } = require('../src/data/enemies') as typeof import('../src/data/enemies');
  for (const [heroId, hero] of Object.entries({ ...heroes, ...enemies })) {
    for (const moveId of hero.moveIds) assert.ok(moves[moveId], `${heroId}'s kit points at missing move ${moveId}`);
  }
  for (const [heroId, pool] of Object.entries(progressionTable.moveTiers)) {
    for (const moveId of pool) assert.ok(moves[moveId], `${heroId}'s level-up pool points at missing move ${moveId}`);
  }
});

test('frost: no Frost hero starts with a move it cannot pay for, or has a starter listed in its own pool', () => {
  const { progressionTable } = require('../src/data/progression') as typeof import('../src/data/progression');
  for (const heroId of ['glacialWarden', 'rime', 'cube']) {
    const hero = heroes[heroId];
    const cheapest = Math.min(...hero.moveIds.map((id) => moves[id].manaCost));
    assert.ok(cheapest <= hero.baseStats.manaPool, `${heroId} cannot afford its own cheapest starting move`);
    for (const moveId of progressionTable.moveTiers[heroId] ?? []) {
      // levelUpMovePool filters unlocked moves out, so a starter in the pool can never be offered.
      assert.ok(!hero.moveIds.includes(moveId), `${heroId}'s pool lists its own starting move ${moveId}`);
    }
  }
});

test('frost: every hero that can be offered a gated move can also reach a Freeze — the key and the lock ship together', () => {
  const { progressionTable } = require('../src/data/progression') as typeof import('../src/data/progression');
  const marks = (moveId: string) => firstStatusApplication(moves[moveId])?.statusId === 'Freeze';
  for (const [heroId, hero] of Object.entries(heroes)) {
    const reachable = [...hero.moveIds, ...(progressionTable.moveTiers[heroId] ?? [])];
    if (!reachable.some((id) => moves[id].requiresTargetStatus)) continue;
    assert.ok(reachable.some(marks), `${heroId} can be offered a Frozen-only move but can never apply Freeze`);
  }
});

// --- basePowerGainOnUse (Snowball, Rime's Avalanche Evolution) ---

function snowball(combatantId: string, targetId: string): Action {
  return { kind: 'move', combatantId, moveId: 'snowball', declaredTarget: targetId };
}

function basePowerOf(events: readonly { type: string }[]): number {
  const hit = events.find((e) => e.type === 'DamageDealt') as { basePower: number } | undefined;
  assert.ok(hit, 'expected a DamageDealt event');
  return hit!.basePower;
}

test('frost: the first Snowball lands at its authored power, and each later one is 40 heavier', () => {
  let state = withDeepPools(frostFixture(800));
  const powers: number[] = [];
  for (let i = 0; i < 3; i++) {
    const result = resolveRound(state, [snowball('a2', 'b1')], config);
    powers.push(basePowerOf(result.events));
    state = { ...result.state, round: result.state.round + 1 };
  }
  assert.deepStrictEqual(powers, [40, 80, 120], 'the cast pays the pre-increment figure, like manaDiscountOnUse');
  assert.strictEqual(state.combatants.a2.moveBasePowerBonuses.snowball, 120);
});

test('frost: the ramp stops at its authored max and the damage stops climbing with it', () => {
  let state = withDeepPools(frostFixture(801));
  const powers: number[] = [];
  for (let i = 0; i < 7; i++) {
    const result = resolveRound(state, [snowball('a2', 'b1')], config);
    powers.push(basePowerOf(result.events));
    state = { ...result.state, round: result.state.round + 1 };
  }
  assert.deepStrictEqual(powers, [40, 80, 120, 160, 200, 200, 200]);
});

test('frost: the ramp is per hero and per move — a partner throwing its own Snowball starts at 40', () => {
  const state = withDeepPools(frostFixture(802));
  const first = resolveRound(state, [snowball('a2', 'b1')], config);
  assert.strictEqual(first.state.combatants.a2.moveBasePowerBonuses.snowball, 40);
  assert.deepStrictEqual(first.state.combatants.a1.moveBasePowerBonuses, {}, 'the partner has not thrown one');

  const second = resolveRound({ ...first.state, round: first.state.round + 1 }, [snowball('a1', 'b1')], config);
  assert.strictEqual(basePowerOf(second.events), 40);
});

test('frost: a stacked Snowball actually hits harder — the ramp reaches the damage, not just the readout', () => {
  const state = withDeepPools(frostFixture(803));
  const first = resolveRound(state, [snowball('a2', 'b1')], config);
  const firstHit = first.events.find((e) => e.type === 'DamageDealt') as any;
  // Same seed for the second round would re-roll variance anyway, so compare against the same board twice.
  const second = resolveRound({ ...first.state, round: first.state.round + 1 }, [snowball('a2', 'b1')], config);
  const secondHit = second.events.find((e) => e.type === 'DamageDealt') as any;

  assert.strictEqual(secondHit.basePower, firstHit.basePower * 2);
  assert.ok(secondHit.amount > firstHit.amount, 'a doubled BasePower cannot be swallowed by the 0.85-1.0 variance band');
});

test('frost: a move with no ramp banks nothing, so no existing move changed shape', () => {
  const state = withDeepPools(frostFixture(804));
  const { state: next } = resolveRound(state, [{ kind: 'move', combatantId: 'a2', moveId: 'iceShard', declaredTarget: 'b1' }], config);
  assert.deepStrictEqual(next.combatants.a2.moveBasePowerBonuses, {});
});

// --- Ice Shell: the Shield that punishes being broken (docs/shield.md §3.5) ---

test('frost: Ice Shell cases one ally in a Shield 50 off the caster\'s Defense, with the shell beside it', () => {
  const state = withDeepPools(frostFixture(1360));
  const [shieldApp, shellApp] = statusApplicationsOf(moves.iceShell);
  assert.strictEqual(shieldApp.statusId, 'Shield');
  assert.strictEqual(shellApp.statusId, 'IceShell');
  assert.strictEqual(moves.iceShell.tier, 'mid');
  const expected = scaleStatusMagnitude(50, statuses.Shield, shieldApp, moves.iceShell, heroes.glacialWarden, state.combatants.a1);
  const { state: next } = resolveRound(state, [{ kind: 'move', combatantId: 'a1', moveId: 'iceShell', declaredTarget: 'a2' }], config);
  assert.strictEqual(statusMagnitude(next.combatants.a2, 'Shield'), expected);
  assert.ok(hasStatus(next.combatants.a2, 'IceShell'));
  assert.strictEqual(statuses.IceShell.onShieldBroken?.statusId, 'Freeze');
});

test('frost: the hit that breaks an Ice Shell Freezes the striker, and a hit that only dents it does not', () => {
  const cased = resolveRound(withDeepPools(frostFixture(1361)), [{ kind: 'move', combatantId: 'a1', moveId: 'iceShell', declaredTarget: 'a2' }], config).state;

  // Worn down to a sliver, so the next hit is the one that breaks it.
  const a2 = cased.combatants.a2;
  const thin: CombatState = { ...cased, round: 2, combatants: { ...cased.combatants, a2: { ...a2, statuses: { ...a2.statuses, Shield: { statusId: 'Shield', magnitude: 1 } } } } };
  const broken = resolveRound(thin, [{ kind: 'move', combatantId: 'b1', moveId: 'ironFist', declaredTarget: 'a2' }], config);
  assert.ok(broken.events.some((e) => e.type === 'StatusRemoved' && e.combatantId === 'a2' && e.statusId === 'Shield' && e.reason === 'broken'));
  assert.strictEqual(hasStatus(broken.state.combatants.b1, 'Freeze'), true, 'the striker is Frozen');
  assert.strictEqual(hasStatus(broken.state.combatants.a2, 'IceShell'), false, 'the shell is spent');

  // And thickened past anything Iron Fist can take off it, so the hit only dents.
  const thick: CombatState = { ...cased, round: 2, combatants: { ...cased.combatants, a2: { ...a2, statuses: { ...a2.statuses, Shield: { statusId: 'Shield', magnitude: 1000 } } } } };
  const dented = resolveRound(thick, [{ kind: 'move', combatantId: 'b1', moveId: 'ironFist', declaredTarget: 'a2' }], config);
  assert.strictEqual(hasStatus(dented.state.combatants.b1, 'Freeze'), false);
  assert.strictEqual(hasStatus(dented.state.combatants.a2, 'IceShell'), true);
});

test('frost: Rime Coat is the plain Early pool on one ally, off the caster\'s Defense with Frost STAB', () => {
  const state = withDeepPools(frostFixture(1362));
  const app = { statusId: 'Shield', magnitude: 30, target: 'moveTarget' as const };
  const expected = scaleStatusMagnitude(30, statuses.Shield, app, moves.rimeCoat, heroes.glacialWarden, state.combatants.a1);
  const { state: next } = resolveRound(state, [{ kind: 'move', combatantId: 'a1', moveId: 'rimeCoat', declaredTarget: 'a2' }], config);
  assert.strictEqual(moves.rimeCoat.tier, 'early');
  assert.strictEqual(moves.rimeCoat.manaCost, 20);
  assert.strictEqual(statusMagnitude(next.combatants.a2, 'Shield'), expected);
  assert.strictEqual(statusMagnitude(next.combatants.a1, 'Shield'), 0, 'single ally');
  assert.strictEqual(hasStatus(next.combatants.a2, 'IceShell'), false, 'no shell — the plain one');
});
