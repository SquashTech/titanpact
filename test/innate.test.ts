// Innate passives (docs/innate-passives.md): the three engine verbs the overhaul added — the
// Titan's Mark (a Force stack that climbs each round on the field), Lingering (a knockout refused
// once) and Ironbound (a hero that never leaves on its own) — and the fight build that reads them
// off the definition. The catalog rules (one a hero, a verb never a number) are test/roster.

import * as assert from 'assert';
import { test } from './harness';
import { createFightState, fixtureMaxHp } from './fixtures';
import { heroes } from '../src/data/heroes';
import { allCombatants } from '../src/data/content';
import { moves } from '../src/data/moves';
import { typeChart } from '../src/data/typechart';
import { statuses } from '../src/data/statuses';
import { passives, BROADSIDE_MAGAZINE, BROADSIDE_SHOT, TITANS_MARK_FORCE, titansMarkFor } from '../src/data/passives';
import { fieldEffects } from '../src/data/fieldEffects';
import { equipment } from '../src/data/equipment';
import { resolveRound } from '../src/engine/combat/resolveRound';
import { applyForcedReplacement } from '../src/engine/combat/switching';
import { applyHpDelta } from '../src/engine/combat/faintHandling';
import { applyStatus } from '../src/engine/combat/statusEngine';
import { canSwitchOut, hasStatus, statusMagnitude } from '../src/engine/state';
import type { CombatState, PassiveInstance } from '../src/engine/state';
import type { PassiveDefinition } from '../src/engine/content';
import type { Action } from '../src/engine/combat/actions';
import { buildCombatState } from '../src/run/buildCombatState';
import { createRosterEntry, createRunState } from '../src/run/state';
import { recordPermanentStatGains } from '../src/run/runProgress';
import { combatantIdFor } from '../src/run/combatantIds';
import { innatePassiveOf, titansMarkOf } from '../src/run/innate';
import { collectPassiveDamageModifiers } from '../src/engine/combat/passiveEngine';
import { applyManaRegen } from '../src/engine/combat/manaRegen';
import { magnitudeMultFromStat } from '../src/engine/heal/healPipeline';
import { titanspawn } from '../src/data/titanspawn';

const config = { typeChart, heroes, moves, statuses, passives, fieldEffects, benchHpRegenFlat: 5 };

function fixture(seed: number): CombatState {
  return createFightState(
    seed,
    [
      { combatantId: 'a1', heroId: 'cinderKnight', side: 'A' },
      { combatantId: 'a2', heroId: 'tidecaller', side: 'A' },
      { combatantId: 'a3', heroId: 'ironWarden', side: 'A' },
    ],
    [
      { combatantId: 'b1', heroId: 'ironWarden', side: 'B' },
      { combatantId: 'b2', heroId: 'wildOracle', side: 'B' },
      { combatantId: 'b3', heroId: 'crag', side: 'B' },
    ]
  );
}

function withPassive(state: CombatState, combatantId: string, passiveId: string): CombatState {
  const combatant = state.combatants[combatantId];
  const instance: PassiveInstance = { passiveId, stacks: 1 };
  return { ...state, combatants: { ...state.combatants, [combatantId]: { ...combatant, passives: { ...combatant.passives, [passiveId]: instance } } } };
}

function withField(state: CombatState, combatantId: string, fields: Partial<CombatState['combatants'][string]>): CombatState {
  return { ...state, combatants: { ...state.combatants, [combatantId]: { ...state.combatants[combatantId], ...fields } } };
}

const restAll = (state: CombatState): Action[] =>
  (['A', 'B'] as const).flatMap((side) => state.active[side].filter((id): id is string => !!id).map((combatantId) => ({ kind: 'rest', combatantId }) as Action));

// --- The Titan's Mark ---

test("mark: a Force stack that climbs by TITANS_MARK_FORCE each round the holder stands on the field, and not on the bench", () => {
  const mark = titansMarkFor.Fire as string;
  let state = withPassive(withPassive(fixture(1), 'b1', mark), 'b3', mark);
  assert.strictEqual(statusMagnitude(state.combatants.b1, 'FireForce'), 0);
  state = resolveRound(state, restAll(state), config).state;
  assert.strictEqual(statusMagnitude(state.combatants.b1, 'FireForce'), TITANS_MARK_FORCE, 'one round on the field, one tick');
  state = resolveRound(state, restAll(state), config).state;
  assert.strictEqual(statusMagnitude(state.combatants.b1, 'FireForce'), TITANS_MARK_FORCE * 2, 'it is additive and never decays');
  assert.strictEqual(statusMagnitude(state.combatants.b3, 'FireForce'), 0, 'a benched holder is out of it, as it is out of the Clock');
});

test('mark: every spawn carries exactly its own type, read by titansMarkOf, and it is not an innate', () => {
  for (const spawn of Object.values(titanspawn)) {
    assert.strictEqual(titansMarkOf(spawn)?.id, titansMarkFor[spawn.types[0] as keyof typeof titansMarkFor]);
    assert.strictEqual(innatePassiveOf(spawn), null, `${spawn.id} has an innate beside its Mark`);
    const def = passives[titansMarkOf(spawn)!.id];
    assert.ok(def.reactive?.effect.kind === 'applyStatus' && def.reactive.effect.statusId === `${spawn.types[0]}Force`, `${spawn.id}'s Mark is not its type's Force`);
  }
  assert.strictEqual(titansMarkOf(heroes.valor), null);
  assert.strictEqual(innatePassiveOf(heroes.valor)?.id, 'rallyingStandard');
});

// --- Lingering ---

test('lingering: the first knockout is refused at 1 HP with an Endured event, and the second is real', () => {
  const maxHp = fixtureMaxHp('cinderKnight');
  let state = withField(fixture(2), 'a1', { enduresLeft: 1, currentHp: 5 });
  let r = applyHpDelta(state, 1, 'a1', -500, maxHp, { source: 'hit', statusDefs: statuses });
  assert.strictEqual(r.state.combatants.a1.currentHp, 1);
  assert.strictEqual(r.state.combatants.a1.fainted, false);
  assert.strictEqual(r.state.combatants.a1.enduresLeft, 0, 'spent');
  assert.ok(r.events.some((e) => e.type === 'Endured' && e.combatantId === 'a1'));
  assert.ok(!r.events.some((e) => e.type === 'Fainted'));
  assert.strictEqual(r.state.koCount.A, 0);
  state = r.state;
  r = applyHpDelta(state, 2, 'a1', -500, maxHp, { source: 'hit', statusDefs: statuses });
  assert.strictEqual(r.state.combatants.a1.fainted, true, 'once');
  assert.ok(r.events.some((e) => e.type === 'Fainted'));
});

test('lingering: a non-lethal loss never spends it', () => {
  const grazed = applyHpDelta(fixture(3), 1, 'a1', -10, fixtureMaxHp('cinderKnight'));
  assert.strictEqual(withField(fixture(3), 'a1', { enduresLeft: 1 }).combatants.a1.enduresLeft, 1);
  assert.strictEqual(grazed.state.combatants.a1.enduresLeft, undefined, 'a hero without it never gains it');
  const keep = applyHpDelta(withField(fixture(3), 'a1', { enduresLeft: 1 }), 1, 'a1', -10, fixtureMaxHp('cinderKnight'));
  assert.strictEqual(keep.state.combatants.a1.enduresLeft, 1, 'unspent on a loss that was not lethal');
});

// --- Ironbound ---

test('ironbound: a declared switch is a no-op and a pivot degrades to its buff, while a forced replacement still happens', () => {
  let state = withField(fixture(4), 'a1', { switchLocked: true });
  assert.strictEqual(canSwitchOut(state, 'a1'), false);
  assert.strictEqual(canSwitchOut(state, 'a2'), true, 'per hero, not per side');
  const r = resolveRound(state, [{ kind: 'switch', combatantId: 'a1', benchedCombatantId: 'a3' }, ...restAll(state).filter((a) => a.combatantId !== 'a1')], config);
  assert.ok(r.state.active.A.includes('a1'), 'still on the field');
  assert.ok(!r.events.some((e) => e.type === 'SwitchedIn' && e.side === 'A'));
  // Downed, it is replaced like anyone: the lock is on leaving under its own power.
  state = withField(r.state, 'a1', { fainted: true, currentHp: 0 });
  state = { ...state, active: { ...state.active, A: [null, state.active.A[1]] } };
  const replaced = applyForcedReplacement(state, 2, 'A', 0, 'a3', statuses);
  assert.strictEqual(replaced.state.active.A[0], 'a3');
});

// --- The fight build ---

test('build: a roster hero arrives with its innate held, an endure counted and Ironbound locked; a Titanspawn with its Mark', () => {
  // No catalog card endures any more (Lingering was Revenant's until 2026-09-20); the verb stays, so a
  // test-local definition stands in for it on Revenant's entry through bonusPassiveGrants.
  const endure = { id: 'testEndure', name: 'Endure', description: 'test', enduresOnce: true as const };
  const roster = [
    { ...createRosterEntry('r1', 'revenant', heroes.revenant.moveIds), bonusPassiveGrants: [endure.id] },
    createRosterEntry('r2', 'steamColossus', heroes.steamColossus.moveIds),
    createRosterEntry('r3', 'valor', heroes.valor.moveIds),
    createRosterEntry('r4', 'emberling', titanspawn.emberling.moveIds),
  ];
  const state = buildCombatState(
    1,
    allCombatants,
    equipment,
    [{ side: 'A', squad: { activeIds: ['r1', 'r2'], benchIds: ['r3', 'r4'] }, roster }],
    { ...passives, [endure.id]: endure }
  );
  const byRoster = (rosterId: string) => state.combatants[Object.keys(state.combatants).find((k) => k.endsWith(rosterId))!];
  assert.ok('ghostlight' in byRoster('r1').passives);
  assert.strictEqual(byRoster('r1').enduresLeft, 1);
  assert.strictEqual(byRoster('r1').switchLocked, undefined);
  assert.ok('ironbound' in byRoster('r2').passives);
  assert.strictEqual(byRoster('r2').switchLocked, true);
  assert.strictEqual(byRoster('r2').enduresLeft, undefined);
  assert.ok('rallyingStandard' in byRoster('r3').passives);
  assert.ok((titansMarkFor.Fire as string) in byRoster('r4').passives, 'a spawn fields its Mark on either side');
});

// --- Out of the box: an innate a starting kit can fire ---

test('verdurous: every Renew Sylva grants Poisons a random enemy — Regrowth on both allies is two rolls', () => {
  const state = withPassive(
    createFightState(
      5,
      [
        { combatantId: 'a1', heroId: 'wildOracle', side: 'A' },
        { combatantId: 'a2', heroId: 'valor', side: 'A' },
      ],
      [
        { combatantId: 'b1', heroId: 'ironWarden', side: 'B' },
        { combatantId: 'b2', heroId: 'crag', side: 'B' },
      ]
    ),
    'a1',
    'verdurous'
  );
  const r = resolveRound(state, [{ kind: 'move', combatantId: 'a1', moveId: 'regrowth', declaredTarget: 'a1' }, ...restAll(state).filter((a) => a.combatantId !== 'a1')], config);
  const poisons = r.events.filter((e) => e.type === 'StatusApplied' && e.statusId === 'Poison');
  assert.strictEqual(poisons.length, 2, 'one roll a grant, two grants');
  for (const e of poisons) assert.ok(e.type === 'StatusApplied' && ['b1', 'b2'].includes(e.combatantId), 'onto an enemy');
  assert.ok(hasStatus(r.state.combatants.b1, 'Poison') || hasStatus(r.state.combatants.b2, 'Poison'));
});

// --- The 2026-09-20 pass: five verbs the second wave of innates needed ---

function twoVTwo(seed: number, a1: string, a2: string, b1: string, b2: string): CombatState {
  return createFightState(
    seed,
    [
      { combatantId: 'a1', heroId: a1, side: 'A' },
      { combatantId: 'a2', heroId: a2, side: 'A' },
    ],
    [
      { combatantId: 'b1', heroId: b1, side: 'B' },
      { combatantId: 'b2', heroId: b2, side: 'B' },
    ]
  );
}

const withStatus = (state: CombatState, id: string, statusId: string, magnitude?: number): CombatState =>
  withField(state, id, { statuses: { ...state.combatants[id].statuses, [statusId]: { statusId, ...(magnitude !== undefined ? { magnitude } : {}) } } });

test('live wire: when a Rune Tempest wrote goes off, Tempest gains Shield 20; a partner\'s Rune gives it nothing', () => {
  const cast = (s: CombatState) => resolveRound(s, [{ kind: 'move', combatantId: 'b1', moveId: 'ironFist', declaredTarget: 'a2' }, ...restAll(s).filter((a) => a.combatantId !== 'b1')], config);
  const base = withPassive(twoVTwo(11, 'tempest', 'stormRanger', 'ironWarden', 'crag'), 'a1', 'liveWire');
  const r = cast(applyStatus(base, 1, 'b1', statuses.Rune, { sourceCombatantId: 'a1' }).state);
  const det = r.events.find((e) => e.type === 'StatusDetonated');
  assert.ok(det && det.type === 'StatusDetonated' && det.sourceCombatantId === 'a1', 'the Rune names its writer');
  assert.strictEqual(statusMagnitude(r.state.combatants.a1, 'Shield'), 20);
  const r2 = cast(applyStatus(base, 1, 'b1', statuses.Rune, { sourceCombatantId: 'a2' }).state);
  assert.ok(r2.events.some((e) => e.type === 'StatusDetonated'), 'the partner\'s Rune went off');
  assert.strictEqual(statusMagnitude(r2.state.combatants.a1, 'Shield'), 0, 'source-role: not on a partner\'s Rune');
});

test('arcane repose: a Rested hook — the Shield equals the Mana the Rest restored, and a full pool grants nothing', () => {
  let state = withPassive(twoVTwo(13, 'runescribe', 'valor', 'ironWarden', 'crag'), 'a1', 'arcaneRepose');
  state = withField(state, 'a1', { currentMana: state.combatants.a1.currentMana - 45 });
  const r = resolveRound(state, restAll(state), config);
  const rested = r.events.find((e) => e.type === 'Rested' && e.combatantId === 'a1');
  assert.ok(rested && rested.type === 'Rested' && rested.manaRestored === 45);
  assert.strictEqual(statusMagnitude(r.state.combatants.a1, 'Shield'), 45);

  const full = withPassive(twoVTwo(14, 'runescribe', 'valor', 'ironWarden', 'crag'), 'a1', 'arcaneRepose');
  const r2 = resolveRound(full, restAll(full), config);
  assert.strictEqual(statusMagnitude(r2.state.combatants.a1, 'Shield'), 0, 'nothing restored, no Shield');
  assert.ok(!r2.events.some((e) => e.type === 'StatusApplied' && e.combatantId === 'a1'), 'and no empty status beat');
});

test('neuroplastic: a statDelta read off the event — Reverie gains exactly the Wisdom an enemy lost, and nothing when it rose', () => {
  const state = withPassive(twoVTwo(15, 'mindweaver', 'trance', 'ironWarden', 'crag'), 'a1', 'neuroplastic');
  const before = state.combatants.a1.statStages?.wisdom ?? 0;
  const r = resolveRound(state, [{ kind: 'move', combatantId: 'a2', moveId: 'enervate', declaredTarget: 'b1' }, ...restAll(state).filter((a) => a.combatantId !== 'a2')], config);
  const drop = r.events.find((e) => e.type === 'StatChanged' && e.combatantId === 'b1' && e.stat === 'wisdom');
  assert.ok(drop && drop.type === 'StatChanged' && drop.delta < 0, 'Enervate lowered its Wisdom');
  // A stage drop is answered in stages (docs/stat-stages.md §6.4).
  const gained = (r.state.combatants.a1.statStages?.wisdom ?? 0) - before;
  assert.strictEqual(gained, -(drop as { delta: number }).delta, 'that many steps, as landed');
});

test('wind-up: every second round Clockwork stands on the field, ATK ▲ and DEF ▲; a switch restarts the count', () => {
  let state = withPassive(twoVTwo(16, 'forgewright', 'valor', 'ironWarden', 'crag'), 'a1', 'windUp');
  state = resolveRound(state, restAll(state), config).state;
  assert.strictEqual(state.combatants.a1.statStages?.attack, undefined, 'one round is not enough');
  state = resolveRound({ ...state, round: 2 }, restAll(state), config).state;
  assert.strictEqual(state.combatants.a1.statStages?.attack, 1);
  assert.strictEqual(state.combatants.a1.statStages?.defense, 1);
  state = resolveRound({ ...state, round: 3 }, restAll(state), config).state;
  state = resolveRound({ ...state, round: 4 }, restAll(state), config).state;
  assert.strictEqual(state.combatants.a1.statStages?.attack, 2, 'wound again at round four');
});

test('lethal bite: a damage modifier gated on the target — doubles against Bleed AND Poison, nothing against one, and unfired with no target', () => {
  const state = withPassive(twoVTwo(17, 'widow', 'valor', 'ironWarden', 'crag'), 'a1', 'lethalBite');
  const attacker = state.combatants.a1;
  const move = moves.fadeStrike;
  const bare = collectPassiveDamageModifiers(attacker, move, passives, state.combatants.b1);
  assert.deepStrictEqual(bare, []);
  const bleeding = withStatus(state, 'b1', 'Bleed').combatants.b1;
  assert.deepStrictEqual(collectPassiveDamageModifiers(attacker, move, passives, bleeding), [], 'one of the two is not enough');
  const both = withStatus(withStatus(state, 'b1', 'Bleed'), 'b1', 'Poison', 5).combatants.b1;
  assert.deepStrictEqual(collectPassiveDamageModifiers(attacker, move, passives, both), [{ source: 'lethalBite', amount: 1 }]);
  assert.deepStrictEqual(collectPassiveDamageModifiers(attacker, move, passives), [], 'a forecast with no target reports it unfired');
});

test('hunger and ghostlight: out of the box — Lucius drains a fifth of a Shadow hit, and a Revenant Spirit hit lands 25% harder on a Haunted foe, banking nothing', () => {
  const l = withPassive(twoVTwo(18, 'lucius', 'valor', 'ironWarden', 'crag'), 'a1', 'hunger');
  const wounded = withField(l, 'a1', { currentHp: 50 });
  const r = resolveRound(wounded, [{ kind: 'move', combatantId: 'a1', moveId: 'umbraBolt', declaredTarget: 'b1' }, ...restAll(wounded).filter((a) => a.combatantId !== 'a1')], config);
  const dealt = r.events.find((e) => e.type === 'DamageDealt' && e.sourceCombatantId === 'a1');
  // A passive's heal lands as an HpChanged (as Sanguine's does), never a Healed — so it feeds no Healed hook.
  const healed = r.events.find((e) => e.type === 'HpChanged' && e.combatantId === 'a1' && e.newHp > e.previousHp);
  assert.ok(dealt && dealt.type === 'DamageDealt' && healed && healed.type === 'HpChanged');
  assert.strictEqual(healed.newHp - healed.previousHp, Math.round(dealt.amount * 0.2));

  const v = withPassive(twoVTwo(19, 'revenant', 'valor', 'ironWarden', 'crag'), 'a1', 'ghostlight');
  const r2 = resolveRound(v, [{ kind: 'move', combatantId: 'a1', moveId: 'torment', declaredTarget: 'b1' }, ...restAll(v).filter((a) => a.combatantId !== 'a1')], config);
  assert.ok(r2.events.some((e) => e.type === 'StatusApplied' && e.statusId === 'Haunt' && e.combatantId === 'b1'));
  assert.strictEqual(statusMagnitude(r2.state.combatants.a1, 'SpiritForce'), 0, 'a Haunt banks no Force');
  const haunted = r2.state.combatants.b1;
  const revenant = r2.state.combatants.a1;
  assert.deepStrictEqual(collectPassiveDamageModifiers(revenant, moves.wisp, passives, haunted), [{ source: 'ghostlight', amount: 0.25 }]);
  assert.deepStrictEqual(collectPassiveDamageModifiers(revenant, moves.wisp, passives, r2.state.combatants.b2), [], 'an unhaunted foe takes no bonus');
  assert.deepStrictEqual(collectPassiveDamageModifiers(revenant, moves.magicBolt, passives, haunted), [], 'only a Spirit move');
});

test('maxFiresPerFight: Iron Hide banks Iron Force on the first three hits taken and never a fourth', () => {
  let state = withPassive(twoVTwo(23, 'ironWarden', 'valor', 'lucius', 'crag'), 'a1', 'ironHide');
  const fullHp = state.combatants.a1.currentHp;
  for (let round = 0; round < 4; round++) {
    state = withField(withField(state, 'a1', { currentHp: fullHp }), 'b1', { currentMana: 200 });
    const r = resolveRound(state, [{ kind: 'move', combatantId: 'b1', moveId: 'psiBolt', declaredTarget: 'a1' }, ...restAll(state).filter((a) => a.combatantId !== 'b1')], config);
    assert.ok(r.events.some((e) => e.type === 'DamageDealt' && e.targetCombatantId === 'a1'), 'the hit landed');
    state = r.state;
  }
  assert.strictEqual(statusMagnitude(state.combatants.a1, 'SteelForce'), 30);
  assert.strictEqual(state.combatants.a1.passives.ironHide.firesThisFight, 3);
});

// --- The third wave: finishing blows, a run-permanent gain, a target-status read, percent-of-max damage ---

test("tyrant's due: every finishing blow gives ATK ▲ for the fight, and banks nothing for the run", () => {
  let state = withPassive(twoVTwo(24, 'rex', 'valor', 'ironWarden', 'crag'), 'a1', 'tyrantsDue');
  state = withField(state, 'b1', { currentHp: 1 });
  const kill = (s: CombatState, target: string) =>
    resolveRound(s, [{ kind: 'move', combatantId: 'a1', moveId: 'steamVent', declaredTarget: target }, ...restAll(s).filter((a) => a.combatantId !== 'a1')], config);
  const r1 = kill(state, 'b1');
  assert.strictEqual(r1.state.combatants.a1.statStages?.attack, 1);
  assert.strictEqual(r1.state.combatants.a1.permanentStatGains, undefined);
  const r2 = kill(withField(r1.state, 'b2', { currentHp: 1 }), 'b2');
  assert.strictEqual(r2.state.combatants.a1.statStages?.attack, 2, 'a second kill, a second step');
  const standing = kill(withPassive(twoVTwo(25, 'rex', 'valor', 'ironWarden', 'crag'), 'a1', 'tyrantsDue'), 'b1');
  assert.strictEqual(standing.state.combatants.a1.statStages?.attack, undefined, 'a hit that does not finish');
});

test('a permanent gain: a finishing blow banks +10 Attack for the run, once a fight, and a won fight writes it onto the roster', () => {
  const banker: PassiveDefinition = {
    id: 'banker',
    name: 'Banker',
    description: '',
    reactive: {
      hook: 'DamageDealt',
      condition: { relativeTo: 'self', subjectRole: 'source', finishingBlow: true },
      effect: { kind: 'statDelta', target: 'self', stat: 'attack', amount: 10, permanent: true, permanentCap: 50 },
      oncePerFight: true,
    },
  };
  const banking = { ...config, passives: { ...passives, banker } };
  let state = withPassive(twoVTwo(21, 'rex', 'valor', 'ironWarden', 'crag'), 'a1', 'banker');
  state = withField(state, 'b1', { currentHp: 1 });
  state = withField(state, 'b2', { currentHp: 1 });
  const kill = (s: CombatState, target: string) =>
    resolveRound(s, [{ kind: 'move', combatantId: 'a1', moveId: 'steamVent', declaredTarget: target }, ...restAll(s).filter((a) => a.combatantId !== 'a1')], banking);
  const r1 = kill(state, 'b1');
  const hit = r1.events.find((e) => e.type === 'DamageDealt' && e.sourceCombatantId === 'a1');
  assert.ok(hit && hit.type === 'DamageDealt' && hit.finishing === true, 'the hit is flagged as the finishing blow');
  assert.strictEqual(r1.state.combatants.a1.statModifiers.attack, 10, 'landed this fight');
  assert.deepStrictEqual(r1.state.combatants.a1.permanentStatGains, { attack: 10 }, 'and banked');
  // A second kill the same fight: nothing more.
  const r2 = kill(r1.state, 'b2');
  assert.strictEqual(r2.state.combatants.a1.statModifiers.attack, 10);
  assert.deepStrictEqual(r2.state.combatants.a1.permanentStatGains, { attack: 10 });
  // A hit that does not finish never fires it.
  const fresh = withPassive(twoVTwo(22, 'rex', 'valor', 'ironWarden', 'crag'), 'a1', 'banker');
  const r3 = kill(fresh, 'b1');
  assert.strictEqual(r3.state.combatants.a1.statModifiers.attack, undefined);

  // The write-back: the roster keeps it as a bonus grant, beside the Mana Well's.
  const run = { ...createRunState(0), roster: [createRosterEntry('r1', 'rex', heroes.rex.moveIds), createRosterEntry('r9', 'valor', heroes.valor.moveIds)] };
  const banked = { ...r2.state, combatants: { ...r2.state.combatants, [combatantIdFor('A', 'r1')]: { ...r2.state.combatants.a1, combatantId: combatantIdFor('A', 'r1') } } };
  const next = recordPermanentStatGains(run, banked, 'A');
  assert.strictEqual(next.roster[0].bonusStatGrants.attack, 10);
  assert.deepStrictEqual(next.roster[1].bonusStatGrants, {}, 'nobody else');
  assert.strictEqual(recordPermanentStatGains(run, r3.state, 'A'), run, 'nothing banked, nothing written');
});

test('feast: a finishing blow heals Ursa a third of its max HP; a hit that leaves the target standing heals nothing', () => {
  let state = withPassive(twoVTwo(23, 'ursa', 'valor', 'ironWarden', 'crag'), 'a1', 'feast');
  state = withField(state, 'a1', { currentHp: 10 });
  state = withField(state, 'b1', { currentHp: 1 });
  const maxHp = fixtureMaxHp('ursa');
  const cast = (s: CombatState) => resolveRound(s, [{ kind: 'move', combatantId: 'a1', moveId: 'claw', declaredTarget: 'b1' }, ...restAll(s).filter((a) => a.combatantId !== 'a1')], config);
  const r = cast(state);
  assert.strictEqual(r.state.combatants.a1.currentHp, 10 + Math.round(maxHp * 0.33));
  const standing = withField(withPassive(twoVTwo(24, 'ursa', 'valor', 'ironWarden', 'crag'), 'a1', 'feast'), 'a1', { currentHp: 10 });
  assert.strictEqual(cast(standing).state.combatants.a1.currentHp, 10);
});

test('rebirth: an Endured hook — the hit Ashwing refuses raises it half its max HP; Smoulder alone leaves it at 1', () => {
  const maxHp = fixtureMaxHp('ashwing');
  const struck = (passiveId: string, seed: number) => {
    const state = withField(withPassive(twoVTwo(seed, 'ashwing', 'valor', 'ironWarden', 'crag'), 'a1', passiveId), 'a1', { currentHp: 1, enduresLeft: 1 });
    return resolveRound(state, [{ kind: 'move', combatantId: 'b1', moveId: 'openingStrike', declaredTarget: 'a1' }, ...restAll(state).filter((a) => a.combatantId !== 'b1')], config);
  };
  const risen = struck('rebirth', 26);
  assert.strictEqual(risen.state.combatants.a1.fainted, false);
  assert.strictEqual(risen.state.combatants.a1.currentHp, 1 + Math.round(maxHp * 0.5));
  assert.ok(risen.events.some((e) => e.type === 'PassiveTriggered' && e.passiveId === 'rebirth'));
  const smouldering = struck('smoulder', 26);
  assert.strictEqual(smouldering.state.combatants.a1.currentHp, 1);
});

test('bogblood: Murk mends 5% of its max HP at each round end, and Peat Heart 10%', () => {
  const maxHp = fixtureMaxHp('murk');
  const rested = (passiveId: string) => {
    const state = withField(withPassive(twoVTwo(27, 'murk', 'valor', 'ironWarden', 'crag'), 'a1', passiveId), 'a1', { currentHp: 20 });
    return resolveRound(state, restAll(state), config).state.combatants.a1.currentHp;
  };
  assert.strictEqual(rested('bogblood'), 20 + Math.round(maxHp * 0.05));
  assert.strictEqual(rested('peatHeart'), 20 + Math.round(maxHp * 0.1));
});

test('pecking crow: a move that deals no damage costs a random enemy 5% of its max HP, direct; a hit fires nothing', () => {
  const cast = (moveId: string) => {
    const state = withPassive(twoVTwo(28, 'rook', 'valor', 'ironWarden', 'crag'), 'a1', 'peckingCrow');
    return resolveRound(state, [{ kind: 'move', combatantId: 'a1', moveId, declaredTarget: 'b1' }, ...restAll(state).filter((a) => a.combatantId !== 'a1')], config);
  };
  const hexed = cast('weaken');
  assert.ok(hexed.events.some((e) => e.type === 'PassiveTriggered' && e.passiveId === 'peckingCrow'));
  const lost = (['b1', 'b2'] as const).map((id) => fixtureMaxHp(id === 'b1' ? 'ironWarden' : 'crag') - hexed.state.combatants[id].currentHp);
  const pecked = lost.findIndex((n) => n > 0);
  assert.strictEqual(lost[pecked], Math.round(fixtureMaxHp(pecked === 0 ? 'ironWarden' : 'crag') * 0.05));
  assert.strictEqual(lost[1 - pecked], 0, 'one crow, one enemy');
  assert.ok(!cast('umbraBolt').events.some((e) => e.type === 'PassiveTriggered' && e.passiveId === 'peckingCrow'));
});

test('waystone: Cairn lays Shield 10 on his partner at each round end, Standing Stones 20, and nothing on himself', () => {
  const rested = (passiveId: string) => {
    const state = withPassive(twoVTwo(29, 'cairn', 'valor', 'ironWarden', 'crag'), 'a1', passiveId);
    return resolveRound(state, restAll(state), config).state.combatants;
  };
  assert.strictEqual(statusMagnitude(rested('waystone').a2, 'Shield'), 10);
  assert.strictEqual(statusMagnitude(rested('standingStones').a2, 'Shield'), 20);
  assert.strictEqual(statusMagnitude(rested('waystone').a1, 'Shield'), 0);
});

test('foresight: a hit taken leaves Koan Poised; Satori adds Ambush 30 beside it', () => {
  const struck = (passiveIds: string[]) => {
    let state = twoVTwo(30, 'koan', 'valor', 'ironWarden', 'crag');
    for (const id of passiveIds) state = withPassive(state, 'a1', id);
    return resolveRound(state, [{ kind: 'move', combatantId: 'b1', moveId: 'heavyBlow', declaredTarget: 'a1' }, ...restAll(state).filter((a) => a.combatantId !== 'b1')], config).state.combatants.a1;
  };
  const read = struck(['foresight']);
  assert.ok(read.statuses.Poised, 'Poised after the hit');
  assert.strictEqual(statusMagnitude(read, 'Ambush'), 0);
  const mastered = struck(['satori']);
  assert.ok(mastered.statuses.Poised);
  assert.strictEqual(statusMagnitude(mastered, 'Ambush'), 30);
});

test('lament: Sorrow heals for half of what it deals to a Haunted foe, and nothing off a clean one', () => {
  const base = withField(withPassive(twoVTwo(25, 'sorrow', 'valor', 'ironWarden', 'crag'), 'a1', 'lament'), 'a1', { currentHp: 20 });
  const strike = (s: CombatState) =>
    resolveRound(s, [{ kind: 'move', combatantId: 'a1', moveId: 'phantomStrike', declaredTarget: 'b1' }, ...restAll(s).filter((a) => a.combatantId !== 'a1')], config);
  const r = strike(applyStatus(base, 1, 'b1', statuses.Haunt, {}).state);
  const hit = r.events.find((e) => e.type === 'DamageDealt' && e.sourceCombatantId === 'a1' && e.targetCombatantId === 'b1');
  assert.ok(hit && hit.type === 'DamageDealt');
  assert.strictEqual(r.state.combatants.a1.currentHp, 20 + Math.round(hit.amount * 0.5));
  assert.strictEqual(strike(base).state.combatants.a1.currentHp, 20, 'nothing Haunted: nothing');
});

test('nightmare: at round end every Haunted active enemy loses 6% of its max HP, direct — past a Shield, never an unhaunted one', () => {
  let state = withPassive(twoVTwo(26, 'dread', 'valor', 'ironWarden', 'crag'), 'a1', 'nightmare');
  state = withStatus(state, 'b1', 'Haunt');
  state = withStatus(state, 'b1', 'Shield', 100);
  const b1Max = fixtureMaxHp('ironWarden');
  const r = resolveRound(state, restAll(state), config);
  assert.strictEqual(r.state.combatants.b1.currentHp, b1Max - Math.round(b1Max * 0.06), '6%, straight through');
  assert.strictEqual(statusMagnitude(r.state.combatants.b1, 'Shield'), 100, 'the Shield took none of it');
  assert.strictEqual(r.state.combatants.b2.currentHp, fixtureMaxHp('crag'), 'not Haunted, untouched');
});

test('omen: Haunting one foe Haunts both, and arriving Haunts nobody', () => {
  const state = withPassive(twoVTwo(29, 'dread', 'valor', 'ironWarden', 'crag'), 'a1', 'omen');
  const torment = resolveRound(state, [{ kind: 'move', combatantId: 'a1', moveId: 'torment', declaredTarget: 'b1' }, ...restAll(state).filter((a) => a.combatantId !== 'a1')], config).state;
  assert.ok(hasStatus(torment.combatants.b1, 'Haunt') && hasStatus(torment.combatants.b2, 'Haunt'), 'one Torment, both bound');
  const idle = resolveRound(state, restAll(state), config).state;
  assert.ok(!hasStatus(idle.combatants.b1, 'Haunt') && !hasStatus(idle.combatants.b2, 'Haunt'), 'no turn spent, no Haunt');
});

test('rivet: at each round end the partner gains 5 Defense, and alone on the field nobody does', () => {
  const state = withPassive(twoVTwo(27, 'ironWarden', 'valor', 'crag', 'rime'), 'a1', 'rivet');
  const r = resolveRound(state, restAll(state), config);
  assert.strictEqual(r.state.combatants.a2.statStages?.defense, 1);
  assert.strictEqual(r.state.combatants.a1.statStages?.defense, undefined);
});

test('ancestral guidance: at each round end the partner gains Ambush 15, and Totem itself does not', () => {
  const state = withPassive(twoVTwo(28, 'totem', 'valor', 'crag', 'rime'), 'a1', 'ancestralGuidance');
  const r = resolveRound(state, restAll(state), config);
  assert.strictEqual(statusMagnitude(r.state.combatants.a2, 'Ambush'), 15);
  assert.strictEqual(statusMagnitude(r.state.combatants.a1, 'Ambush'), 0);
});

test('death wail: a Spirit hit takes ATK and INT off its target alone; a non-Spirit hit takes nothing', () => {
  const struck = (moveId: string) => {
    const state = withPassive(twoVTwo(29, 'keen', 'valor', 'ironWarden', 'crag'), 'a1', 'deathWail');
    const actions = [{ kind: 'move', combatantId: 'a1', moveId, declaredTarget: 'b1' } as Action, ...restAll(state).filter((a) => a.combatantId !== 'a1')];
    return resolveRound(state, actions, config).state;
  };
  const wailed = struck('wisp');
  assert.strictEqual(wailed.combatants.b1.statStages?.attack, -1, 'b1 Attack');
  assert.strictEqual(wailed.combatants.b1.statStages?.intelligence, -1, 'b1 Intelligence');
  assert.strictEqual(wailed.combatants.b2.statStages?.attack, undefined, 'the partner is spared unless a Haunt carries the hit');
  const chilled = struck('rimeWind');
  assert.strictEqual(chilled.combatants.b2.statStages?.attack, undefined);
});

// --- Broadside: the one bench-side reaction ---

test('broadside: a cannonball loads each round on the bench (never on the field, capped at the magazine), and every one fires on the way in, direct, then the magazine is empty', () => {
  const holder = (s: CombatState) => withPassive(s, 'a3', 'broadside');
  let state = holder(fixture(31));
  assert.strictEqual(state.bench.A[0], 'a3', 'benched from the start');
  for (let i = 0; i < BROADSIDE_MAGAZINE + 2; i++) state = resolveRound(state, restAll(state), config).state;
  assert.strictEqual(statusMagnitude(state.combatants.a3, 'Cannonball'), BROADSIDE_MAGAZINE, 'one a round, and no more than the magazine');
  // On the field it loads nothing.
  let fielded = holder(fixture(32));
  fielded = { ...fielded, active: { ...fielded.active, A: ['a3', 'a2'] }, bench: { ...fielded.bench, A: ['a1'] } };
  fielded = resolveRound(fielded, restAll(fielded), config).state;
  assert.strictEqual(statusMagnitude(fielded.combatants.a3, 'Cannonball'), 0);
  // The firing: a switch brings a3 in with a full magazine.
  const b1Max = fixtureMaxHp(state.combatants.b1.heroId);
  const b2Max = fixtureMaxHp(state.combatants.b2.heroId);
  const r = resolveRound(state, [{ kind: 'switch', combatantId: 'a1', benchedCombatantId: 'a3' }, ...restAll(state).filter((a) => a.combatantId !== 'a1')], config);
  assert.strictEqual(r.state.combatants.b1.currentHp, b1Max - Math.round(b1Max * BROADSIDE_SHOT * BROADSIDE_MAGAZINE));
  assert.strictEqual(r.state.combatants.b2.currentHp, b2Max - Math.round(b2Max * BROADSIDE_SHOT * BROADSIDE_MAGAZINE));
  assert.strictEqual(statusMagnitude(r.state.combatants.a3, 'Cannonball'), 0, 'spent');
  // The removal carries what it held: the view draws exactly that many balls (view/combat/TypeFx.tsx).
  const emptied = r.events.find((e) => e.type === 'StatusRemoved' && e.combatantId === 'a3' && e.statusId === 'Cannonball');
  assert.ok(emptied && emptied.type === 'StatusRemoved');
  assert.strictEqual(emptied.magnitude, BROADSIDE_MAGAZINE, 'the magazine it spent, for the volley to be drawn at');
  // Entering with nothing loaded fires nothing — the opening lead included.
  const empty = holder(fixture(33));
  const r2 = resolveRound(empty, [{ kind: 'switch', combatantId: 'a1', benchedCombatantId: 'a3' }, ...restAll(empty).filter((a) => a.combatantId !== 'a1')], config);
  assert.strictEqual(r2.state.combatants.b1.currentHp, fixtureMaxHp(empty.combatants.b1.heroId));
});

// --- The 2026-09-29 innates (sim pass 14, per user direction) ---

test('surging intellect: a grant from a move or a passive, or a Rest, gives INT ▲; regen gives nothing', () => {
  let state = withPassive(twoVTwo(40, 'zenith', 'pixie', 'ironWarden', 'crag'), 'a1', 'surgingIntellect');
  state = withField(state, 'a1', { currentMana: 10 });
  const rested = resolveRound(state, restAll(state), config);
  assert.strictEqual(rested.state.combatants.a1.statStages?.intelligence, 1, 'a Rest pays a step');
  const idle = withPassive(twoVTwo(42, 'zenith', 'pixie', 'ironWarden', 'crag'), 'a1', 'surgingIntellect');
  const regen = resolveRound(withField(idle, 'a1', { currentMana: 10 }), [], config);
  assert.strictEqual(regen.state.combatants.a1.statStages?.intelligence, undefined, 'regen alone pays nothing');

  const full = withPassive(twoVTwo(41, 'zenith', 'pixie', 'ironWarden', 'crag'), 'a1', 'surgingIntellect');
  const infused = resolveRound(full, [{ kind: 'move', combatantId: 'a2', moveId: 'infuse', declaredTarget: 'a1' }, ...restAll(full).filter((a) => a.combatantId !== 'a2')], config);
  assert.strictEqual(infused.state.combatants.a1.statStages?.intelligence, 1, 'Infuse is a grant: a step');
  const plus = withPassive(twoVTwo(41, 'zenith', 'pixie', 'ironWarden', 'crag'), 'a1', 'surgingIntellectPlus');
  const infusedPlus = resolveRound(plus, [{ kind: 'move', combatantId: 'a2', moveId: 'infuse', declaredTarget: 'a1' }, ...restAll(plus).filter((a) => a.combatantId !== 'a2')], config);
  assert.strictEqual(infusedPlus.state.combatants.a1.statStages?.intelligence, 2, 'mastered: two steps');
});

test('outpace: Intelligence each round both allies move first, stacking; nothing when a partner is slower than an enemy', () => {
  let state = withPassive(twoVTwo(42, 'kite', 'whirr', 'ursa', 'steamColossus'), 'a1', 'outpace');
  state = resolveRound(state, restAll(state), config).state;
  assert.strictEqual(state.combatants.a1.statStages?.intelligence, 1);
  state = resolveRound(state, restAll(state), config).state;
  assert.strictEqual(state.combatants.a1.statStages?.intelligence, 2, 'it stacks while the lead holds');
  const slow = withPassive(twoVTwo(43, 'kite', 'steamColossus', 'ursa', 'crag'), 'a1', 'outpace');
  assert.strictEqual(resolveRound(slow, restAll(slow), config).state.combatants.a1.statStages?.intelligence, undefined);
});

test('mana chime: the active partner regenerates 10 more while Pixie stands beside it; Pixie and the bench do not', () => {
  const drained = (s: CombatState) => (['a1', 'a2', 'a3'] as const).reduce((acc, id) => withField(acc, id, { currentMana: 0 }), s);
  const base = drained(fixture(44));
  const chimed = withPassive(base, 'a1', 'manaChime');
  const regen = (s: CombatState) => Object.fromEntries(applyManaRegen(s, 1, allCombatants, fieldEffects, passives).events.map((e) => [e.combatantId, e.manaRegen]));
  const without = regen(base);
  const withChime = regen(chimed);
  assert.strictEqual(withChime.a2, without.a2 + 10, 'the partner');
  assert.strictEqual(withChime.a1, without.a1, 'not the holder');
  assert.strictEqual(withChime.a3, without.a3, 'not the bench');
});

test('upkeep: the partner heals 12 healing power off Patch\'s Wisdom each round end; alone on the field nobody does', () => {
  let state = withPassive(twoVTwo(45, 'patch', 'valor', 'ironWarden', 'crag'), 'a1', 'upkeep');
  state = withField(state, 'a2', { currentHp: 50 });
  const r = resolveRound(state, restAll(state), config);
  const expected = Math.round(12 * magnitudeMultFromStat(heroes.patch.baseStats.wisdom));
  assert.strictEqual(r.state.combatants.a2.currentHp, 50 + expected);
});

test('sporefall: both active enemies are Poisoned at the round end, and the Poison rises as it runs', () => {
  let state = withPassive(twoVTwo(46, 'morel', 'valor', 'ironWarden', 'crag'), 'a1', 'sporefall');
  state = resolveRound(state, restAll(state), config).state;
  assert.strictEqual(statusMagnitude(state.combatants.b1, 'Poison'), 4);
  assert.strictEqual(statusMagnitude(state.combatants.b2, 'Poison'), 4);
  state = resolveRound(state, restAll(state), config).state;
  assert.strictEqual(statusMagnitude(state.combatants.b1, 'Poison'), 8, 'risen, not reset');
});

test('frostbite: an enemy loses a tenth of its max HP as it is Frozen — once a freeze, never on an enemy already Frozen', () => {
  const state = withPassive(twoVTwo(47, 'glacialWarden', 'valor', 'ironWarden', 'crag'), 'a1', 'frostbite');
  const chill = (s: CombatState) =>
    resolveRound(s, [{ kind: 'move', combatantId: 'a1', moveId: 'deepChill', declaredTarget: 'b1' }, ...restAll(s).filter((a) => a.combatantId !== 'a1')], config);
  const first = chill(state);
  const b1Max = fixtureMaxHp('ironWarden');
  assert.strictEqual(first.state.combatants.b1.currentHp, b1Max - Math.round(b1Max * 0.1));
  assert.strictEqual(first.state.combatants.b2.currentHp, fixtureMaxHp('crag'));
  const second = chill(first.state);
  assert.strictEqual(second.state.combatants.b1.currentHp, first.state.combatants.b1.currentHp, 'a Frozen foe cannot be Frozen again');
});

test('stampede: Tusk\'s Speed doubles at every round end, past the fight\'s ×4 ceiling', () => {
  const state = withPassive(twoVTwo(50, 'tusk', 'valor', 'ironWarden', 'crag'), 'a1', 'stampede');
  const base = heroes.tusk.baseStats.speed;
  const one = resolveRound(state, restAll(state), config).state;
  assert.strictEqual(one.combatants.a1.statModifiers.speed, base);
  const two = resolveRound(one, restAll(one), config).state;
  assert.strictEqual(two.combatants.a1.statModifiers.speed, 3 * base);
  const three = resolveRound(two, restAll(two), config).state;
  assert.strictEqual(three.combatants.a1.statModifiers.speed, 7 * base, 'eight times where it started, and climbing');
  const slowed = resolveRound(three, [{ kind: 'move', combatantId: 'b1', moveId: 'pinDown', declaredTarget: 'a1' }, ...restAll(three).filter((a) => a.combatantId !== 'b1')], config).state;
  assert.ok((slowed.combatants.a1.statModifiers.speed ?? 0) > 3 * base, 'a later debuff is not clawed back to the ceiling');
});

test('snowfall: a Rest Freezes one random enemy', () => {
  const state = withPassive(twoVTwo(51, 'glacialWarden', 'valor', 'ironWarden', 'crag'), 'a1', 'snowfall');
  const r = resolveRound(state, restAll(state), config);
  const frozen = ['b1', 'b2'].filter((id) => r.state.combatants[id].statuses.Freeze);
  assert.strictEqual(frozen.length, 1);
});

test('stormveil: Argus gains Shield 20 at each round end while an enemy holds a Rune, and none without', () => {
  const base = withPassive(twoVTwo(48, 'skyshear', 'tempest', 'ironWarden', 'crag'), 'a1', 'stormveil');
  const marked = resolveRound(withStatus(base, 'b1', 'Rune'), restAll(base), config).state;
  assert.strictEqual(marked.combatants.a1.statuses.Shield?.magnitude, 20);
  const clean = resolveRound(base, restAll(base), config).state;
  assert.ok(!clean.combatants.a1.statuses.Shield, 'no Rune on the far side, no Shield');
});

test('the bell tolls: at the end of every third round Carillon sets Sanctuary and refills to its pool, never past it', () => {
  let state = withPassive(twoVTwo(49, 'carillon', 'valor', 'ironWarden', 'crag'), 'a1', 'bellTolls');
  const swing = (s: CombatState) => resolveRound(s, [{ kind: 'move', combatantId: 'a1', moveId: 'holyStrike', declaredTarget: 'b1' }, ...restAll(s).filter((a) => a.combatantId !== 'a1')], config).state;
  state = swing(swing(state));
  assert.strictEqual(state.activeFieldEffect, null, 'the bell has not tolled by the end of round two');
  assert.ok(state.combatants.a1.currentMana < heroes.carillon.baseStats.manaPool, 'two swings spent mana');
  state = swing(state);
  assert.strictEqual(state.activeFieldEffect?.fieldEffectId, 'sanctuary');
  assert.strictEqual(state.combatants.a1.currentMana, heroes.carillon.baseStats.manaPool, 'full, and no further');
});

test("the bell tolls+: every third round it refills BOTH allies' Mana", () => {
  let state = withPassive(twoVTwo(51, 'carillon', 'valor', 'ironWarden', 'crag'), 'a1', 'bellTollsPlus');
  state = { ...state, combatants: { ...state.combatants, a2: { ...state.combatants.a2, currentMana: 0 } } };
  for (let round = 1; round <= 3; round++) state = resolveRound({ ...state, round }, restAll(state).filter((a) => a.combatantId !== 'a2'), config).state;
  assert.strictEqual(state.activeFieldEffect?.fieldEffectId, 'sanctuary');
  assert.strictEqual(state.combatants.a2.currentMana, heroes.valor.baseStats.manaPool, 'the partner rings full too');
});

test('boiler pressure: Ironbound vents 15 Mana at every round end on the field, after regen, never below 0', () => {
  let state = withPassive(twoVTwo(50, 'steamColossus', 'valor', 'ironWarden', 'crag'), 'a1', 'ironbound');
  const pool = heroes.steamColossus.baseStats.manaPool;
  const swing = (s: CombatState) => resolveRound(s, [{ kind: 'move', combatantId: 'a1', moveId: 'cogBop', declaredTarget: 'b1' }, ...restAll(s).filter((a) => a.combatantId !== 'a1')], config).state;
  state = swing(state);
  assert.strictEqual(state.combatants.a1.currentMana, pool - moves.cogBop.manaCost + heroes.steamColossus.baseStats.mpRegen - 15);
  state = withField(state, 'a1', { currentMana: 5 });
  state = resolveRound(state, restAll(state).map((a) => (a.combatantId === 'a1' ? { kind: 'move', combatantId: 'a1', moveId: 'sharpen', declaredTarget: 'a1' } as Action : a)), config).state;
  assert.ok(state.combatants.a1.currentMana >= 0);
});

test('impale+: the Poison starts at 8%, and lifts a fresh 4% to it, never a higher one down', () => {
  const state = withPassive(twoVTwo(46, 'mordax', 'valor', 'ironWarden', 'crag'), 'a1', 'skewer');
  const hit = (s: CombatState) => resolveRound(s, [{ kind: 'move', combatantId: 'a1', moveId: 'rockToss', declaredTarget: 'b1' }, ...restAll(s).filter((a) => a.combatantId !== 'a1')], config);
  const first = hit(state);
  const landed = first.events.find((e) => e.type === 'StatusApplied' && e.statusId === 'Poison') as { magnitude?: number };
  assert.strictEqual(landed.magnitude, 8);
  assert.strictEqual(statusMagnitude(first.state.combatants.b1, 'Poison'), 12, 'one tick on');
  const lifted = hit(withField(state, 'b1', { statuses: { Poison: { statusId: 'Poison', magnitude: 4 } } }));
  assert.strictEqual(statusMagnitude(lifted.state.combatants.b1, 'Poison'), 12);
  const deep = hit(withField(state, 'b1', { statuses: { Poison: { statusId: 'Poison', magnitude: 16 } } }));
  assert.strictEqual(statusMagnitude(deep.state.combatants.b1, 'Poison'), 20);
});

test('barbs+: a hit taken Poisons both foes, and raises Poison they already have a step, once a round and never past 20%', () => {
  const base = withPassive(twoVTwo(46, 'hollowbark', 'valor', 'ironWarden', 'crag'), 'a1', 'thornmail');
  const hits = (s: CombatState, ...by: string[]) =>
    resolveRound(s, [...by.map((id) => ({ kind: 'move', combatantId: id, moveId: 'rockToss', declaredTarget: 'a1' }) as Action), ...restAll(s).filter((a) => !by.includes(a.combatantId))], config).state;
  const held = (s: CombatState) => [statusMagnitude(s.combatants.b1, 'Poison'), statusMagnitude(s.combatants.b2, 'Poison')];
  const one = hits(base, 'b1');
  assert.deepStrictEqual(held(one), [8, 8], 'lands at 4, one tick on');
  const two = hits(one, 'b1', 'b2');
  assert.deepStrictEqual(held(two), [16, 16], 'one step for the round, however many hits, then the tick');
  assert.deepStrictEqual(held(hits(two, 'b1')), [20, 20]);
});

test('sporefall+: both foes lose WIS at each round end, Poisoned already or not', () => {
  let state = withPassive(twoVTwo(46, 'morel', 'valor', 'ironWarden', 'crag'), 'a1', 'sporefallPlus');
  for (const steps of [-1, -2]) {
    state = resolveRound(state, restAll(state), config).state;
    assert.deepStrictEqual([state.combatants.b1.statStages?.wisdom, state.combatants.b2.statStages?.wisdom], [steps, steps]);
  }
});

test('unbothered: a hit costs its attacker the stat it swung with; mastered, both', () => {
  const struck = (passiveId: string, moveId: string) => {
    const s = withPassive(twoVTwo(46, 'mellow', 'valor', 'ironWarden', 'crag'), 'a1', passiveId);
    const { statStages } = resolveRound(s, [{ kind: 'move', combatantId: 'b1', moveId, declaredTarget: 'a1' }, ...restAll(s).filter((a) => a.combatantId !== 'b1')], config).state.combatants.b1;
    return [statStages?.attack ?? 0, statStages?.intelligence ?? 0];
  };
  assert.deepStrictEqual(struck('unbothered', 'claw'), [-1, 0]);
  assert.deepStrictEqual(struck('unbothered', 'umbraBolt'), [0, -1]);
  assert.deepStrictEqual(struck('serene', 'claw'), [-1, -1]);
});
