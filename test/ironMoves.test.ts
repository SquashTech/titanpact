// Iron slate: conditionalManaCost.requiresAnyEnemyStatus, the permanent Attack ramp, Rune detonation with zero planting. Hand-off findings: docs/authoring-moves.md §10.

import { firstStatusApplication } from '../src/engine/content';
import { inLegacySlate } from './legacySlates';
import * as assert from 'assert';
import { test } from './harness';
import { createFightState, fixtureMaxHp, landedDelta, withFullPools, stagesOf, stagesRecordOf } from './fixtures';
import { heroes } from '../src/data/heroes';
import { moves } from '../src/data/moves';
import { signatureMoves } from '../src/data/signatures';
import { itemMoves } from '../src/data/itemMoves';
import { typeChart } from '../src/data/typechart';
import { statuses } from '../src/data/statuses';
import { passives } from '../src/data/passives';
import { fieldEffects } from '../src/data/fieldEffects';
import { resolveRound } from '../src/engine/combat/resolveRound';
import { resolveManaCost, effectiveManaCost, hasStatus, getMaxHp, statusMagnitude } from '../src/engine/state';
import { scaleStatusMagnitude } from '../src/engine/status/statusMagnitude';
import type { CombatState } from '../src/engine/state';
import type { Action } from '../src/engine/combat/actions';

const config = { typeChart, heroes, moves, statuses, passives, fieldEffects, benchHpRegenFlat: 5 };

/** Gallant and Valor attack; Warden and Sentinel defend. */
function ironFixture(seed: number) {
  return createFightState(
    seed,
    [
      { combatantId: 'a1', heroId: 'gallant', side: 'A' },
      { combatantId: 'a2', heroId: 'valor', side: 'A' },
    ],
    [
      { combatantId: 'b1', heroId: 'ironWarden', side: 'B' },
      { combatantId: 'b2', heroId: 'sentinel', side: 'B' },
    ]
  );
}

/** Deep mana and HP so no test is gated on the mana curve or turned into a KO test; the hp modifier moves with currentHp because getMaxHp reads both. */
function withDeepPools(state: CombatState): CombatState {
  const combatants = Object.fromEntries(
    Object.entries(state.combatants).map(([id, c]) => [
      id,
      withFullPools({ ...c, statModifiers: { ...c.statModifiers, manaPool: 999, hp: 1200 } }),
    ])
  );
  return { ...state, combatants } as CombatState;
}

function withStatus(state: CombatState, combatantId: string, statusId: string): CombatState {
  const c = state.combatants[combatantId];
  return {
    ...state,
    combatants: {
      ...state.combatants,
      [combatantId]: { ...c, statuses: { ...c.statuses, [statusId]: { statusId } } },
    },
  } as CombatState;
}

function modifiersOf(state: CombatState, combatantId: string) {
  return (state.combatants[combatantId].statStages ?? {}) as Record<string, number>;
}


test('iron: every conditionalManaCost in the game authors exactly one side', () => {
  // Both fields are optional; a move authoring neither is a silent dud.
  const conditional = Object.values(moves).filter((m) => m.conditionalManaCost);
  assert.ok(conditional.length >= 2, 'expected Overcharge and Pack Leader');
  for (const move of conditional) {
    const c = move.conditionalManaCost!;
    const sides = [c.requiresAllEnemiesStatus, c.requiresAnyEnemyStatus, c.requiresPartnerType].filter((s) => s != null);
    assert.strictEqual(sides.length, 1, `${move.id} authors ${sides.length} sides of conditionalManaCost, not 1`);
  }
});

// --- The Attack ramp: five rows, all permanent ---

test('iron: the Attack ramp compounds across casts and is never spent', () => {
  let state = withDeepPools(ironFixture(610));
  const casts = ['sharpen', 'momentumSwing', 'ironFist'];
  // The running total is DERIVED from what each row authors, because the claim here is that the
  // grants compound and are never spent — not that they add up to any particular number.
  // Each row's base lands scaled off the caster's Wisdom (docs/stat-scaling.md §2), which no cast here moves.
  let running = 0;
  const expected = casts.map(
    (moveId) => (running += landedDelta(state, 'a1', moves[moveId], 'attack', moves[moveId].statDeltas!.find((d) => d.stat === 'attack')!.stages, 'a1'))
  );

  casts.forEach((moveId, i) => {
    const declaredTarget = moves[moveId].target === 'self' ? undefined : 'b1';
    const action = { kind: 'move', combatantId: 'a1', moveId, declaredTarget } as Action;
    state = resolveRound(state, [action], config).state;
    assert.strictEqual(modifiersOf(state, 'a1').attack ?? 0, expected[i], `after ${moveId}`);
  });
});

test('iron: a damage row\'s stat delta lands AFTER its own hit, so Opening Strike shapes the next swing', () => {
  const state = withDeepPools(ironFixture(611));
  const twice = (moveId: string) =>
    resolveRound(
      resolveRound(state, [{ kind: 'move', combatantId: 'a1', moveId, declaredTarget: 'b1' }], config).state,
      [{ kind: 'move', combatantId: 'a1', moveId, declaredTarget: 'b1' }],
      config
    );

  const first = resolveRound(
    state,
    [{ kind: 'move', combatantId: 'a1', moveId: 'openingStrike', declaredTarget: 'b1' }],
    config
  );
  const drop = landedDelta(state, 'a1', moves.openingStrike, 'defense', stagesOf(moves.openingStrike, 'defense' as any), 'b1');
  assert.strictEqual(modifiersOf(first.state, 'b1').defense ?? 0, drop);

  const second = twice('openingStrike');
  assert.strictEqual(modifiersOf(second.state, 'b1').defense ?? 0, drop * 2);
});

test('iron: Pin Down is a debuff — a buff-kind move with a negative payload aimed at an enemy', () => {
  const state = withDeepPools(ironFixture(612));
  const { state: next, events } = resolveRound(
    state,
    [{ kind: 'move', combatantId: 'a1', moveId: 'pinDown', declaredTarget: 'b1' }],
    config
  );

  assert.strictEqual(moves.pinDown.kind, 'buff');
  assert.strictEqual(moves.pinDown.target, 'singleEnemy');
  assert.strictEqual(stagesRecordOf(next, 'b1').defense, landedDelta(state, 'a1', moves.pinDown, 'defense', stagesOf(moves.pinDown, 'defense' as any), 'b1'));
  assert.strictEqual(stagesRecordOf(next, 'b1').speed, landedDelta(state, 'a1', moves.pinDown, 'speed', stagesOf(moves.pinDown, 'speed' as any), 'b1'));
  assert.strictEqual(events.some((e) => e.type === 'DamageDealt'), false, 'no damage body');
});

test('iron: Reinforce pays BOTH allies, including the caster', () => {
  const state = withDeepPools(ironFixture(613));
  const { state: next } = resolveRound(
    state,
    [{ kind: 'move', combatantId: 'a1', moveId: 'reinforce' }],
    config
  );
  for (const id of ['a1', 'a2']) {
    assert.strictEqual(stagesRecordOf(next, id).attack, landedDelta(state, 'a1', moves.reinforce, 'attack', stagesOf(moves.reinforce, 'attack' as any), id), `${id} attack`);
    assert.strictEqual(stagesRecordOf(next, id).defense, landedDelta(state, 'a1', moves.reinforce, 'defense', stagesOf(moves.reinforce, 'defense' as any), id), `${id} defense`);
  }
  assert.strictEqual(modifiersOf(next, 'b1').attack ?? 0, 0, 'and nothing on the enemy side');
});

// --- Rune: Iron cashes, never plants ---

// --- What the slate does NOT have ---

test('iron: every priority row is a POSITIVE bracket, and the slate has no heal, cleanse or field effect', () => {
  const ironMoves = Object.values(moves).filter((m) => inLegacySlate('Iron', m.id) && !(signatureMoves[m.id] || itemMoves[m.id]));
  const bracketed = ironMoves.filter((m) => m.priority !== 0);
  // Two rows now, not one: Opening Strike traded 30 BP for 25 and a bracket (2026-09-10), which is
  // a deliberate jab rather than a slip. What the type must never do is swing SLOW — so the
  // assertion is the sign of the bracket, not how many rows hold one.
  assert.deepStrictEqual(bracketed.map((m) => m.id).sort(), ['openingStrike']);
  for (const move of bracketed) {
    assert.ok((move.priority ?? 0) > 0, `${move.id} swings slow — Iron never does`);
  }

  for (const move of ironMoves) {
    assert.notStrictEqual(move.kind, 'heal', `${move.id} is heal-kind`);
    assert.ok(!move.cleanses, `${move.id} cleanses`);
    assert.ok(!move.fieldEffectApplication, `${move.id} sets a field effect`);
  }
  // Seven riders, all named: the type still does not scatter statuses.
  const riders = ironMoves.filter((m) => firstStatusApplication(m));
  assert.deepStrictEqual(riders.map((m) => m.id).sort(), ['fortify', 'hone', 'ironSkin', 'livingWall', 'metallicBlade', 'parry', 'serratedSlice', 'shieldBash']);
  assert.strictEqual(firstStatusApplication(moves.ironSkin)?.statusId, 'Shield');
  assert.strictEqual(firstStatusApplication(moves.livingWall)?.statusId, 'Shield');
  assert.strictEqual(firstStatusApplication(moves.serratedSlice)?.statusId, 'Sunder');
  assert.strictEqual(firstStatusApplication(moves.serratedSlice)?.chance, 0.5);
  // Fortify's is the Ambush the guard turn now pays (docs/conditions.md "Ambush").
  assert.strictEqual(firstStatusApplication(moves.fortify)?.statusId, 'Ambush');
  assert.strictEqual(firstStatusApplication(moves.fortify)?.target, 'self');
});

test('iron: the re-authored Fortify is a guard buff only, and Wisdom is grantable off-Mind only by Overdrive', () => {
  // Off-Mind Wisdom grants are a pinned list: Overdrive (safe by price — one fifth of a 100-mana capstone)
  // and Archon Blast (safe by reach — enemy-only, held by no hero kit or pool). A new one is a decision.
  assert.deepStrictEqual(moves.fortify.statDeltas, [{ stat: 'defense', stages: 1 }]);
  assert.strictEqual(moves.fortify.target, 'self');
  // statDeltaTarget 'self' on a self-target move is a no-op the label renders as "(Self) — Self".
  assert.strictEqual(moves.fortify.statDeltaTarget, undefined);

  const wisdomGrants = Object.values(moves).filter((m) =>
    m.statDeltas?.some((d) => d.stat === 'wisdom' && d.stages > 0)
  );
  assert.deepStrictEqual(wisdomGrants.map((m) => m.id).sort(), ['archonBlast', 'brainWard', 'mentalFortress', 'overdrive', 'stasis']);
  for (const move of wisdomGrants) {
    assert.ok(
      move.type === 'Spirit' || move.id === 'overdrive' || move.id === 'archonBlast',
      `${move.id} grants Wisdom off-Mind — a third type reaching Wisdom is a decision, not a rounding`
    );
  }
  assert.strictEqual(moves.overdrive.manaCost, 100);
  assert.strictEqual(moves.overdrive.statDeltas?.length, 5);

  const { progressionTable } = require('../src/data/progression') as typeof import('../src/data/progression');
  assert.ok(
    !Object.values(heroes).some((h) => h.moveIds.includes('archonBlast')),
    'Archon Blast is in a recruitable hero\'s starting kit — it is a Wisdom grant a player can now hold'
  );
  assert.ok(
    !Object.values(progressionTable.moveTiers).some((pool) => pool.includes('archonBlast')),
    'Archon Blast is in a level-up pool — it is a Wisdom grant a player can now learn'
  );
});

test('iron: Conjured Sword is the one magical row, and no Iron hero holds it', () => {
  // Every Iron hero is Int 40 or below; the row lives on casters only.
  const { progressionTable } = require('../src/data/progression') as typeof import('../src/data/progression');
  const magical = Object.values(moves).filter((m) => inLegacySlate('Iron', m.id) && !(signatureMoves[m.id] || itemMoves[m.id]) && m.category === 'magical');
  assert.deepStrictEqual(magical.map((m) => m.id), ['conjuredSword']);

  for (const [heroId, hero] of Object.entries(heroes)) {
    if (!hero.types.includes('Steel')) continue;
    const reachable = [...hero.moveIds, ...(progressionTable.moveTiers[heroId] ?? [])];
    assert.ok(!reachable.includes('conjuredSword'), `${heroId} is an Iron hero and can learn Conjured Sword`);
  }

  // Hero pools only: a spawn's pool is its type's whole slate by construction (data/titanspawn.ts spawnSlate).
  const holders = Object.entries(progressionTable.moveTiers).filter(([id, pool]) => id in heroes && pool.includes('conjuredSword'));
  assert.ok(holders.length > 0, 'nothing points at Conjured Sword at all');
  for (const [heroId] of holders) {
    const hero = heroes[heroId];
    assert.ok(
      hero.baseStats.intelligence > hero.baseStats.attack,
      `${heroId} holds Conjured Sword but is not a caster`
    );
  }
});

// --- Distribution and roster checks ---

test('iron: every move id in a kit, an enemy kit or a level-up pool resolves', () => {
  const { progressionTable } = require('../src/data/progression') as typeof import('../src/data/progression');
  const { enemies } = require('../src/data/enemies') as typeof import('../src/data/enemies');
  for (const [heroId, hero] of Object.entries({ ...heroes, ...enemies })) {
    for (const moveId of hero.moveIds) assert.ok(moves[moveId], `${heroId} kit points at missing move ${moveId}`);
  }
  for (const [heroId, pool] of Object.entries(progressionTable.moveTiers)) {
    for (const moveId of pool) assert.ok(moves[moveId], `${heroId} pool points at missing move ${moveId}`);
  }
});

test('iron: no hero or enemy starts with a move it cannot pay for, or has a starter in its own pool', () => {
  const { progressionTable } = require('../src/data/progression') as typeof import('../src/data/progression');
  const { enemies } = require('../src/data/enemies') as typeof import('../src/data/enemies');
  for (const [heroId, hero] of Object.entries({ ...heroes, ...enemies })) {
    for (const moveId of hero.moveIds) {
      assert.ok(
        moves[moveId].manaCost <= hero.baseStats.manaPool,
        `${heroId} cannot afford its own starting move ${moveId} (${moves[moveId].manaCost} vs ${hero.baseStats.manaPool})`
      );
    }
    for (const moveId of progressionTable.moveTiers[heroId] ?? []) {
      assert.ok(!hero.moveIds.includes(moveId), `${heroId}'s pool lists its own starting move ${moveId}`);
    }
  }
});

test('iron: no hero attacks off its weaker stat — the three Iron heroes are all physical', () => {
  const { progressionTable } = require('../src/data/progression') as typeof import('../src/data/progression');
  for (const [heroId, hero] of Object.entries(heroes)) {
    if (!hero.types.includes('Steel')) continue;
    const reachable = [...hero.moveIds, ...(progressionTable.moveTiers[heroId] ?? [])].map((id) => moves[id]);
    const damage = reachable.filter((m) => m.kind === 'damage');
    const wants = hero.baseStats.attack >= hero.baseStats.intelligence ? 'physical' : 'magical';
    assert.ok(damage.length > 0, `${heroId} has no damage move at all`);
    assert.ok(damage.some((m) => m.category === wants), `${heroId} attacks only off its weaker stat`);
  }
});

test('iron: the enemy side can demonstrate the type end to end', () => {
  const { titanspawn } = require('../src/data/titanspawn') as typeof import('../src/data/titanspawn');
  const warrior = titanspawn.ingot;
  const kit = warrior.moveIds.map((id: string) => moves[id]);
  assert.ok(kit.every((m) => inLegacySlate('Iron', m.id) && !(signatureMoves[m.id] || itemMoves[m.id])));
  assert.ok(kit.some((m) => m.statDeltaTarget === 'self'), 'no way to show the Attack ramp');
  assert.ok(
    kit.some((m) => m.statDeltas?.some((d) => d.stat === 'defense' && d.stages < 0)),
    'no way to show the Defense debuff'
  );
  for (const move of kit) assert.ok(move.manaCost <= warrior.baseStats.manaPool);
});

// --- Iron Skin and Living Wall: the plain Shield, and the one that pivots (docs/shield.md §3.5) ---

test('iron: Iron Skin shields the user off its own Defense with Iron STAB — the tank shields itself and swings next round', () => {
  const state = withDeepPools(ironFixture(1160));
  const app = { statusId: 'Shield', magnitude: 30, target: 'self' as const };
  const expected = scaleStatusMagnitude(30, statuses.Shield, app, moves.ironSkin, heroes.gallant, state.combatants.a1);
  const { state: next } = resolveRound(state, [{ kind: 'move', combatantId: 'a1', moveId: 'ironSkin' }], config);
  assert.strictEqual(moves.ironSkin.tier, 'early');
  assert.strictEqual(moves.ironSkin.target, 'self');
  assert.strictEqual(statusMagnitude(next.combatants.a1, 'Shield'), expected);
  assert.strictEqual(statusMagnitude(next.combatants.a2, 'Shield'), 0, 'self only');
  assert.ok(next.active.A.includes('a1'), 'no pivot');
});

test('iron: Living Wall shields the user, pivots it out, and the Shield goes to the bench and comes back with it', () => {
  const state = withDeepPools(
    createFightState(
      1161,
      [
        { combatantId: 'a1', heroId: 'gallant', side: 'A' },
        { combatantId: 'a2', heroId: 'valor', side: 'A' },
        { combatantId: 'a3', heroId: 'ironWarden', side: 'A' },
      ],
      [
        { combatantId: 'b1', heroId: 'ironWarden', side: 'B' },
        { combatantId: 'b2', heroId: 'sentinel', side: 'B' },
      ]
    )
  );
  assert.strictEqual(moves.livingWall.switchesUserOut, true);
  assert.strictEqual(moves.livingWall.tier, 'mid');
  const app = { statusId: 'Shield', magnitude: 40, target: 'self' as const };
  const expected = scaleStatusMagnitude(40, statuses.Shield, app, moves.livingWall, heroes.gallant, state.combatants.a1);

  const out = resolveRound(state, [{ kind: 'move', combatantId: 'a1', moveId: 'livingWall', switchToCombatantId: 'a3' }], config);
  assert.ok(out.state.bench.A.includes('a1'), 'the user pivoted out');
  assert.ok(out.state.active.A.includes('a3'));
  assert.strictEqual(statusMagnitude(out.state.combatants.a1, 'Shield'), expected, 'the Shield left with the hero');

  const back = resolveRound({ ...out.state, round: 2 }, [{ kind: 'switch', combatantId: 'a3', benchedCombatantId: 'a1' }], config);
  assert.ok(back.state.active.A.includes('a1'));
  assert.strictEqual(statusMagnitude(back.state.combatants.a1, 'Shield'), expected, 'and came back with it');
});
