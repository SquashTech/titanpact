// Enemy action selection. Deliberately not a search: no lookahead, no
// optimal play. It aims (type matchup pulls the move pick and target) and it
// does not throw turns away (a move whose every payload would be a no-op on
// the current board is filtered out; anything that still does something —
// a Renew on a full-HP ally — stays in).
//
// `random` is injected, and is NOT the engine's seeded stream: declaration
// happens outside resolution, and drawing from `state.rngState` here would
// shift the AI's choices with every damage roll that preceded them.

import { statusApplicationsOf, type HeroDefinition, type MoveDefinition, type PassiveDefinition, type PassiveId, type StatusApplication, type StatusDefinition, type TargetMode, type FieldEffectDefinition } from '../engine/content';
import type { Action } from '../engine/combat/actions';
import type { CombatState, Side } from '../engine/state';
import {
  applyStageDelta,
  effectiveTypes,
  getMaxHp,
  hasAffordableMoveInFight,
  isMoveUsable,
  hasStatus,
  moveForHero,
  resolveManaCost,
  declarationTargetMode,
  resolveTargetMode,
  statusMagnitude,
} from '../engine/state';
import { restSetOff, selectableTargets, setOffOutcome, stacksHeld, statusGatedTargets, timedRemainingAmount } from '../engine/combat/statusEngine';
import { replacementCandidates } from '../engine/combat/switching';
import { resolveTypeMult, TYPE_MULT_FLOOR, type TypeChart } from '../engine/damage/typeMult';
import { kitForRound } from './metamorphic';
import { passives as passiveCatalog } from '../data/passives';
import { fieldEffects } from '../data/fieldEffects';
import { fieldTypeMultFloor } from '../engine/damage/damagePipeline';
import { ROLE_PROFILES, type RoleMoveTrait, type RoleRule } from '../data/doodleRoles';

export interface AiContext {
  /** Every combatant on the board, both sides. */
  heroes: Record<string, HeroDefinition>;
  moves: Record<string, MoveDefinition>;
  statuses: Record<string, StatusDefinition>;
  typeChart: TypeChart;
  /** The moves a combatant may declare — a function because this module does not know what a RosterEntry is. */
  moveIdsFor: (combatantId: string) => readonly string[];
  /** Defaults to Math.random. */
  random?: () => number;
  /** Omitted = no ward is read at targeting (statusEngine.ts selectableTargets). */
  passives?: Record<PassiveId, PassiveDefinition>;
  /**
   * A Gathering's enemy plays its warband's engine (docs/cycles.md §3, Cycle IV): a payoff while its
   * field or status is up, a setter while it is not and a teammate holds the payoff. Off, the AI
   * weighs only the type chart, as it does in every earlier Cycle.
   */
  playsEngines?: boolean;
  /** A Reader's gym (docs/readers.md §3): the field its team is built on, set again whenever it is down. */
  keepsField?: string;
}

// The "sharpness" dial: a super-effective option is 3x as likely as neutral,
// not certain — an enemy that always reaches for its best matchup is as
// readable as one that never does. Useful non-damage moves sit at neutral.
const WEIGHT_QUAD_SUPER = 12;
const WEIGHT_SUPER = 6;
const WEIGHT_NEUTRAL = 2;
const WEIGHT_RESIST = 1;
const WEIGHT_QUAD_RESIST = 0.5;
// A status-gated move with its gate open outranks the move that opened it (the Titan's Regard
// after its Gaze, docs/titan-eyes.md §5): the same ratio a super-effective pick has over a
// neutral one, so it is usually the strike and not always — an Eye that always fires is as
// readable as one that never does.
const WEIGHT_GATE_OPEN = WEIGHT_SUPER / WEIGHT_NEUTRAL;
// An engine's move at its moment (AiContext.playsEngines): the same ratio again, so a warband
// usually plays its combo and not always.
const WEIGHT_ENGINE = WEIGHT_SUPER / WEIGHT_NEUTRAL;
const WEIGHT_ROLE = WEIGHT_QUAD_SUPER / WEIGHT_NEUTRAL;

function aliveActiveIdsOn(state: CombatState, side: Side): string[] {
  return state.active[side].filter((id): id is string => id !== null && !state.combatants[id]?.fainted);
}

function otherSide(side: Side): Side {
  return side === 'A' ? 'B' : 'A';
}

function isDamaging(move: MoveDefinition): boolean {
  return move.kind === 'damage' || move.basePower != null || move.randomBasePower != null;
}

/** Same side-and-slot reading as FightScreen's targetableIds, so the AI never aims at a pool the engine would not resolve to. */
function targetPool(state: CombatState, casterId: string, mode: TargetMode, side: Side): string[] {
  const foes = aliveActiveIdsOn(state, otherSide(side));
  const allies = aliveActiveIdsOn(state, side);
  switch (mode) {
    case 'self':
      return [casterId];
    case 'singleAlly':
    case 'bothAllies':
    case 'randomAlly':
      return allies;
    case 'allOthers':
      return [...allies, ...foes].filter((id) => id !== casterId);
    default:
      return foes;
  }
}

/** Same two narrowings in the same order as FightScreen's visibleTargets: hard status gate, then Provoke. */
function candidateTargets(state: CombatState, casterId: string, move: MoveDefinition, ctx: AiContext, mode: TargetMode): string[] {
  const side = state.combatants[casterId].side;
  const pool = targetPool(state, casterId, mode, side);
  return selectableTargets(state, mode, statusGatedTargets(state, move, pool), ctx.statuses, ctx.passives, casterId);
}

/** A status-gated SPREAD move with nobody marked resolves into an ActionBlocked and eats the turn. */
function hasLegalTarget(state: CombatState, casterId: string, move: MoveDefinition, ctx: AiContext): boolean {
  if (!move.requiresTargetStatus) return true;
  const mode = resolveTargetMode(state, move);
  const side = state.combatants[casterId].side;
  return statusGatedTargets(state, move, targetPool(state, casterId, mode, side)).length > 0;
}

/**
 * Whether an action for this move could be RESOLVED at all — a hard legality rule, unlike
 * the preferences below it. A single-target move whose candidate pool is empty (today:
 * `requiresTargetStatus` with nobody marked) has no id to put on the Action, and a cast that
 * reaches resolution with nothing to land on fizzles into a blocked action that eats the turn.
 * resolveTargets never sees the move and cannot tell that case from a caller bug, and the
 * status gate is deliberately applied last in resolveRound (a redirect onto an ungated hero
 * must fizzle), so this has to be caught here at declaration.
 */
function isDeclarable(state: CombatState, casterId: string, move: MoveDefinition, ctx: AiContext): boolean {
  const mode = declarationTargetMode(state, move);
  if (!mode) return true;
  return candidateTargets(state, casterId, move, ctx, mode).length > 0;
}

function isHurt(state: CombatState, ctx: AiContext, combatantId: string): boolean {
  const combatant = state.combatants[combatantId];
  if (!combatant) return false;
  return combatant.currentHp < getMaxHp(ctx.heroes[combatant.heroId], combatant);
}

/** Negative statuses only — Cleanse never touches Renew or Ambush. */
function hasCleansableStatus(state: CombatState, ctx: AiContext, combatantId: string): boolean {
  const combatant = state.combatants[combatantId];
  if (!combatant) return false;
  return Object.keys(combatant.statuses).some((statusId) => !ctx.statuses[statusId]?.positive);
}

/** null for the random modes — the receiver is rolled at resolution, so such a rider is never treated as redundant. */
function riderReceivers(app: StatusApplication, casterId: string, targets: readonly string[]): string[] | null {
  if (app.target === 'self') return [casterId];
  if (app.target === 'moveTarget') return [...targets];
  return null;
}

/**
 * Every receiver already holds it AND it does not stack (an additive status is never redundant)
 * — or, for a Shield, every receiver's pool is already at its max HP and can't go any
 * higher (docs/shield.md §3.6), the same clause a capped stat gets.
 */
function riderIsRedundant(state: CombatState, ctx: AiContext, app: StatusApplication, casterId: string, targets: readonly string[]): boolean {
  const def = ctx.statuses[app.statusId];
  if (!def) return false;
  const receivers = riderReceivers(app, casterId, targets);
  if (!receivers || receivers.length === 0) return false;
  if (def.pipeline === 'shield') {
    return receivers.every((id) => {
      const combatant = state.combatants[id];
      return combatant != null && statusMagnitude(combatant, app.statusId) >= getMaxHp(ctx.heroes[combatant.heroId], combatant);
    });
  }
  if (def.stacksTo) return receivers.every((id) => stacksHeld(state.combatants[id], def.id) >= def.stacksTo!);
  if (def.stacking !== 'none') return false;
  // A timed status (Burn, Renew) is reset by a re-application: redundant only on a fresh one.
  const full = def.timed?.tickPercents.length;
  return receivers.every((id) => {
    const combatant = state.combatants[id];
    if (combatant == null || !hasStatus(combatant, app.statusId)) return false;
    return full === undefined || (combatant.statuses[app.statusId]?.duration ?? 0) >= full;
  });
}

/** A move whose only stat payload is plain deltas — the one kind the band can make a no-op. */
function isPureStatMove(move: MoveDefinition): boolean {
  return !!move.statDeltas?.length && !move.conditionalStatDeltas && !move.randomStatDeltas && !move.doublesStages && !move.stagesPerManaHeld;
}

/** Would every one of this move's deltas land 0 on this target — is it at ±5 on every stat the move touches? */
function deltasAllHeld(state: CombatState, move: MoveDefinition, targetId: string): boolean {
  const target = state.combatants[targetId];
  if (!target) return false;
  return move.statDeltas!.every((d) => applyStageDelta(target, d.stat, d.stages).landed === 0);
}

/**
 * Would this move do literally nothing? Conservative: a payload this function
 * cannot evaluate counts as doing something, so a new field never silently
 * disables content. Inert only if EVERY payload is checkable and currently a no-op.
 */
function isInertOnBoard(state: CombatState, casterId: string, move: MoveDefinition, ctx: AiContext): boolean {
  if (isDamaging(move)) return false;
  if (
    (move.statDeltas && !isPureStatMove(move)) ||
    move.conditionalStatDeltas ||
    move.randomStatDeltas ||
    move.clearsRaisedStages ||
    move.doublesStages ||
    move.stagesPerManaHeld ||
    move.manaGrant != null ||
    move.detonatesStatus ||
    move.switchesUserOut ||
    move.randomStatusApplication
  ) {
    return false;
  }

  const mode = resolveTargetMode(state, move);
  const targets = candidateTargets(state, casterId, move, ctx, mode);
  let sawCheckablePayload = false;

  // A stat move into targets that can't go any lower (or higher) is a wasted turn (docs/stat-scaling.md §3, §6).
  if (isPureStatMove(move)) {
    const receivers = move.statDeltaTarget === 'self' ? [casterId] : move.statDeltaTarget === 'bothAllies' ? aliveActiveIdsOn(state, state.combatants[casterId].side) : targets;
    if (!receivers.every((id) => deltasAllHeld(state, move, id))) return false;
    sawCheckablePayload = true;
  }

  if (move.healPower != null) {
    if (targets.some((id) => isHurt(state, ctx, id))) return false;
    sawCheckablePayload = true;
  }
  if (move.cleanses) {
    if (targets.some((id) => hasCleansableStatus(state, ctx, id))) return false;
    sawCheckablePayload = true;
  }
  if (move.fieldEffectApplication) {
    if (state.activeFieldEffect?.fieldEffectId !== move.fieldEffectApplication) return false;
    sawCheckablePayload = true;
  }
  const riders = statusApplicationsOf(move);
  if (riders.length > 0) {
    if (!riders.every((app) => riderIsRedundant(state, ctx, app, casterId, targets))) return false;
    sawCheckablePayload = true;
  }

  return sawCheckablePayload;
}

function effectivenessAgainst(state: CombatState, ctx: AiContext, move: MoveDefinition, defenderId: string): number {
  const defender = state.combatants[defenderId];
  if (!defender) return 1;
  const floor = fieldTypeMultFloor(move.type, { active: state.activeFieldEffect, defs: fieldEffects });
  return Math.max(floor, resolveTypeMult(ctx.typeChart, move.type, effectiveTypes(ctx.heroes[defender.heroId], defender)));
}

function bestEffectiveness(state: CombatState, casterId: string, move: MoveDefinition, ctx: AiContext): number {
  const mode = resolveTargetMode(state, move);
  const targets = candidateTargets(state, casterId, move, ctx, mode);
  if (targets.length === 0) return 1;
  return Math.max(...targets.map((id) => effectivenessAgainst(state, ctx, move, id)));
}

/** Whether a side holds a move — active or benched, standing — whose power doubles under this field. */
function sideReadsField(state: CombatState, side: Side, fieldId: string, ctx: AiContext): boolean {
  const reads = (move: MoveDefinition | undefined) => move?.conditionalPower?.requiresFieldEffect === fieldId || move?.advancesField === fieldId;
  return Object.values(state.combatants).some((c) => c.side === side && !c.fainted && ctx.moveIdsFor(c.combatantId).some((id) => reads(ctx.moves[id])));
}

/** Whether a fresh run of this status, this many round ends long, would still be held when the active field strikes (the Witching Hour on Haunt). */
export function midnightCatches(state: CombatState, statusId: string, rounds: number): boolean {
  const strike = activeFieldEffectDef(state)?.strikesAtEnd;
  return strike?.statusId === statusId && state.activeFieldEffect!.roundsRemaining <= rounds;
}

/** Whether this combatant will be struck if nothing changes: it holds the status long enough to meet the field's end. */
export function heldToMidnight(state: CombatState, combatantId: string): boolean {
  const statusId = activeFieldEffectDef(state)?.strikesAtEnd?.statusId;
  const held = statusId ? state.combatants[combatantId]?.statuses[statusId] : undefined;
  return !!held && midnightCatches(state, statusId!, held.duration ?? 0);
}

/** A Haunt as midnight nears, or a push on the clock that brings it down on a Haunted foe before it can slip. */
function midnightWeight(state: CombatState, move: MoveDefinition, ctx: AiContext, foes: readonly string[]): number {
  const statusId = activeFieldEffectDef(state)?.strikesAtEnd?.statusId;
  if (!statusId) return 1;
  const lands = statusApplicationsOf(move).some((app) => app.statusId === statusId && app.target !== 'self');
  if (lands && midnightCatches(state, statusId, ctx.statuses[statusId]?.fixedDuration ?? 0) && foes.some((id) => !heldToMidnight(state, id))) return WEIGHT_ROLE;
  const active = state.activeFieldEffect;
  if (active && move.advancesField === active.fieldEffectId) {
    const left = active.roundsRemaining - 1;
    if (left >= 1 && foes.some((id) => (state.combatants[id].statuses[statusId]?.duration ?? 0) >= left)) return WEIGHT_ROLE;
  }
  return 1;
}

/** A move that spends stacks waits for them: held back on a bare foe, and pulled harder the more one holds. */
const SET_OFF_WEIGHTS = [0.25, 1, WEIGHT_ENGINE, WEIGHT_ROLE];

function setOffWeight(state: CombatState, casterId: string, move: MoveDefinition, ctx: AiContext): number {
  const statusId = move.setsOff?.statusId;
  if (!statusId) return 1;
  const most = Math.max(0, ...candidateTargets(state, casterId, move, ctx, resolveTargetMode(state, move)).map((id) => stacksHeld(state.combatants[id], statusId)));
  return SET_OFF_WEIGHTS[Math.min(most, SET_OFF_WEIGHTS.length - 1)];
}

/** How sure the AI is to Rest its foes' Runes off once they are worth the turn. */
const REST_SET_OFF_CHANCE = 0.6;
/** Worth the turn: this much of one foe's max HP, summed over the foes. */
const REST_SET_OFF_SHARE = 0.45;

/** What a Rest would set off on the far side: the share of max HP summed over the foes, and whether it knocks one out. */
export function restSetOffWorth(state: CombatState, casterId: string, ctx: Pick<AiContext, 'heroes' | 'statuses'>): { damage: number; share: number; lethalIds: string[] } {
  const caster = state.combatants[casterId];
  const setOff = restSetOff(effectiveTypes(ctx.heroes[caster.heroId], caster), ctx.statuses);
  const worth = { damage: 0, share: 0, lethalIds: [] as string[] };
  if (!setOff) return worth;
  for (const foeId of aliveActiveIdsOn(state, otherSide(caster.side))) {
    const foe = state.combatants[foeId];
    const maxHp = getMaxHp(ctx.heroes[foe.heroId], foe);
    const { amount } = setOffOutcome(ctx.statuses[setOff.statusId], setOff, stacksHeld(foe, setOff.statusId), maxHp, ctx.heroes[foe.heroId].boss === true);
    if (amount === 0) continue;
    worth.damage += Math.min(amount, foe.currentHp + statusMagnitude(foe, 'Shield'));
    worth.share += amount / maxHp;
    if (amount >= foe.currentHp + statusMagnitude(foe, 'Shield')) worth.lethalIds.push(foeId);
  }
  return worth;
}

/** The engine multiplier for a move at this moment: a payoff armed, or a setter for a teammate's payoff. 1 otherwise. */
function engineWeight(state: CombatState, casterId: string, move: MoveDefinition, ctx: AiContext): number {
  const midnight = midnightWeight(state, move, ctx, aliveActiveIdsOn(state, otherSide(state.combatants[casterId].side)));
  if (midnight > 1) return midnight;
  if (ctx.keepsField && move.fieldEffectApplication === ctx.keepsField && state.activeFieldEffect?.fieldEffectId !== ctx.keepsField) return WEIGHT_ROLE;
  if (!ctx.playsEngines) return 1;
  const caster = state.combatants[casterId];
  const foes = Object.values(state.combatants).filter((c) => c.side !== caster.side && !c.fainted && state.active[c.side].includes(c.combatantId));
  const field = move.conditionalPower?.requiresFieldEffect;
  if (field && state.activeFieldEffect?.fieldEffectId === field) return WEIGHT_ENGINE;
  const status = move.conditionalPower?.requiresTargetStatus ?? move.detonatesStatus;
  if (status && foes.some((f) => hasStatus(f, status))) return WEIGHT_ENGINE;
  if (move.fieldEffectApplication && state.activeFieldEffect?.fieldEffectId !== move.fieldEffectApplication && sideReadsField(state, caster.side, move.fieldEffectApplication, ctx)) {
    return WEIGHT_ENGINE;
  }
  return 1;
}

function hpShare(state: CombatState, ctx: AiContext, combatantId: string): number {
  const c = state.combatants[combatantId];
  return c.currentHp / getMaxHp(ctx.heroes[c.heroId], c);
}

/** Whether a move is the kind a role rule prefers, here and now. */
function hasTrait(state: CombatState, casterId: string, move: MoveDefinition, ctx: AiContext, trait: RoleMoveTrait): boolean {
  const apps = statusApplicationsOf(move);
  switch (trait) {
    case 'setsField':
      return !!move.fieldEffectApplication && state.activeFieldEffect?.fieldEffectId !== move.fieldEffectApplication;
    case 'redirects':
      return apps.some((app) => ctx.statuses[app.statusId]?.redirectsSingleTargetEnemyMoves);
    case 'heals':
      return move.kind === 'heal';
    case 'shields':
      return apps.some((app) => app.statusId === 'Shield');
    case 'hexes':
      return isDamaging(move) ? false : apps.some((app) => (app.target === 'moveTarget' || app.target === 'randomEnemy') && !ctx.statuses[app.statusId]?.positive);
    case 'detonates': {
      const status = move.setsOff?.statusId ?? move.conditionalPower?.requiresTargetStatus ?? move.detonatesStatus;
      const side = state.combatants[casterId].side;
      return !!status && aliveActiveIdsOn(state, otherSide(side)).some((id) => hasStatus(state.combatants[id], status));
    }
    case 'inkHit':
      return move.type === 'Ink' && isDamaging(move);
  }
}

/** A Doodle's role at its moment (data/doodleRoles.ts): a quad hit's pull over a neutral one, so the plan is usually played and readable on the intent track. */
function roleWeight(state: CombatState, casterId: string, move: MoveDefinition, ctx: AiContext): number {
  const caster = state.combatants[casterId];
  const role = ctx.heroes[caster.heroId]?.role;
  if (!role) return 1;
  const partner = aliveActiveIdsOn(state, caster.side).find((id) => id !== casterId);
  const holds = (rule: RoleRule) =>
    (rule.partnerHpBelow === undefined || (!!partner && hpShare(state, ctx, partner) < rule.partnerHpBelow)) &&
    (rule.selfHpBelow === undefined || hpShare(state, ctx, casterId) < rule.selfHpBelow) &&
    hasTrait(state, casterId, move, ctx, rule.prefer);
  return ROLE_PROFILES[role].some(holds) ? WEIGHT_ROLE : 1;
}

function weightFor(state: CombatState, casterId: string, move: MoveDefinition, ctx: AiContext): number {
  // Only ever reached for a declarable move, so a gated one here has its gate open.
  const gate = (move.requiresTargetStatus ? WEIGHT_GATE_OPEN : 1) * setOffWeight(state, casterId, move, ctx) * engineWeight(state, casterId, move, ctx) * roleWeight(state, casterId, move, ctx);
  if (!isDamaging(move)) return WEIGHT_NEUTRAL * gate;
  const mult = bestEffectiveness(state, casterId, move, ctx);
  if (mult >= 4) return WEIGHT_QUAD_SUPER * gate;
  if (mult > 1) return WEIGHT_SUPER * gate;
  if (mult === 1) return WEIGHT_NEUTRAL * gate;
  if (mult <= TYPE_MULT_FLOOR) return WEIGHT_QUAD_RESIST * gate;
  return WEIGHT_RESIST * gate;
}

function weightedPick<T>(items: readonly T[], weights: readonly number[], random: () => number): T {
  const total = weights.reduce((sum, w) => sum + w, 0);
  let roll = random() * total;
  for (let i = 0; i < items.length; i++) {
    roll -= weights[i];
    if (roll < 0) return items[i];
  }
  return items[items.length - 1];
}

function pickOne<T>(items: readonly T[], random: () => number): T {
  return items[Math.min(items.length - 1, Math.floor(random() * items.length))];
}

/** Candidates the move's non-stacking riders would not be wasted on; a preference, never a legality rule. */
function preferFreshRiderTargets(state: CombatState, ctx: AiContext, move: MoveDefinition, casterId: string, candidates: readonly string[]): readonly string[] {
  const riders = statusApplicationsOf(move).filter((app) => app.target === 'moveTarget' && ctx.statuses[app.statusId]?.stacking === 'none');
  if (riders.length === 0) return candidates;
  const fresh = candidates.filter((id) => riders.some((app) => !hasStatus(state.combatants[id], app.statusId) || (midnightCatches(state, app.statusId, ctx.statuses[app.statusId]?.fixedDuration ?? 0) && !heldToMidnight(state, id))));
  return fresh.length > 0 ? fresh : candidates;
}

/** Lowest HP fraction, ties broken randomly. */
function mostWounded(state: CombatState, ctx: AiContext, candidates: readonly string[], random: () => number): string {
  let worst = Infinity;
  let tied: string[] = [];
  for (const id of candidates) {
    const combatant = state.combatants[id];
    const fraction = combatant.currentHp / Math.max(1, getMaxHp(ctx.heroes[combatant.heroId], combatant));
    if (fraction < worst - 1e-9) {
      worst = fraction;
      tied = [id];
    } else if (Math.abs(fraction - worst) <= 1e-9) {
      tied.push(id);
    }
  }
  return pickOne(tied, random);
}

/**
 * Null for every mode that resolves its own targets — and an id for a conditionalTarget move
 * that only MIGHT resolve as one, since the mode is read again mid-round. An attack aims at
 * its best matchup (ties coin-flipped); a heal goes to the most wounded; anything else
 * coin-flips after preferring a target its rider is not already on.
 */
function pickTarget(state: CombatState, casterId: string, move: MoveDefinition, ctx: AiContext, random: () => number): string | null {
  const mode = declarationTargetMode(state, move);
  if (!mode) return null;
  const candidates = candidateTargets(state, casterId, move, ctx, mode);
  if (candidates.length === 0) return null;

  if (mode === 'singleAlly' && move.healPower != null) {
    const hurt = candidates.filter((id) => isHurt(state, ctx, id));
    return mostWounded(state, ctx, hurt.length > 0 ? hurt : candidates, random);
  }

  const fresh = preferFreshRiderTargets(state, ctx, move, casterId, candidates);
  const setsOffId = move.setsOff?.statusId;
  const most = setsOffId ? Math.max(...fresh.map((id) => stacksHeld(state.combatants[id], setsOffId))) : 0;
  const preferred = setsOffId && most > 0 ? fresh.filter((id) => stacksHeld(state.combatants[id], setsOffId) === most) : fresh;
  if (!isDamaging(move)) {
    // A delta aims where it still lands — the same preference a non-stacking rider gets above.
    if (isPureStatMove(move) && (move.statDeltaTarget ?? 'moveTarget') === 'moveTarget') {
      const landing = preferred.filter((id) => !deltasAllHeld(state, move, id));
      return pickOne(landing.length > 0 ? landing : preferred, random);
    }
    return pickOne(preferred, random);
  }

  let best = -Infinity;
  let tied: string[] = [];
  for (const id of preferred) {
    const mult = effectivenessAgainst(state, ctx, move, id);
    if (mult > best + 1e-9) {
      best = mult;
      tied = [id];
    } else if (Math.abs(mult - best) <= 1e-9) {
      tied.push(id);
    }
  }
  return pickOne(tied, random);
}

/** The field on the board, as its definition. */
export function activeFieldEffectDef(state: CombatState): FieldEffectDefinition | undefined {
  const id = state.activeFieldEffect?.fieldEffectId;
  return id ? fieldEffects[id] : undefined;
}

/** What the Rest-cleared timed statuses (Burn) the combatant holds would still deal would knock it out — a Rest puts them out first. */
export function restOutlastsBurn(
  combatant: CombatState['combatants'][string],
  statusDefs: Record<string, StatusDefinition>,
  maxHp: number,
  fieldEffect?: FieldEffectDefinition
): boolean {
  let owed = 0;
  for (const instance of Object.values(combatant.statuses)) {
    const def = statusDefs[instance.statusId];
    if (def?.clearsOnRest && def.timed && def.pipeline === 'dot') owed += timedRemainingAmount(def, instance.duration, maxHp, fieldEffect);
  }
  return owed > 0 && owed >= combatant.currentHp;
}

/**
 * Declared against the pre-round snapshot like the player's. A cascade of
 * narrowings — affordable -> has a legal target -> not inert — each falling
 * back to the previous list; only genuine unaffordability reaches Rest.
 */
export function pickAiAction(state: CombatState, combatantId: string, ctx: AiContext): Action {
  const random = ctx.random ?? Math.random;
  const combatant = state.combatants[combatantId];
  // This round's kit: a metamorphic move (Motley's Trick) is already its face here (run/metamorphic.ts).
  const moveIds = kitForRound(state, combatantId, ctx.moveIdsFor(combatantId), ctx.moves, ctx.passives ?? passiveCatalog);
  // As this actor casts them — a typeFollowsUser move is weighed at the actor's type (state.ts).
  const moveOf = (id: string) => moveForHero(ctx.moves[id], ctx.heroes[combatant.heroId]);

  // `heroes` threaded so a currently-discounted move (state.ts resolveManaCost) prices correctly.
  if (!hasAffordableMoveInFight(state, combatantId, moveIds, ctx.moves, ctx.heroes)) {
    return { kind: 'rest', combatantId };
  }
  // A Burn that would finish this hero: Rest puts it out, and that is worth the turn.
  if (restOutlastsBurn(combatant, ctx.statuses, getMaxHp(ctx.heroes[combatant.heroId], combatant), activeFieldEffectDef(state))) {
    return { kind: 'rest', combatantId };
  }

  const burst = restSetOffWorth(state, combatantId, ctx);
  if (burst.lethalIds.length > 0 || (burst.share >= REST_SET_OFF_SHARE && random() < REST_SET_OFF_CHANCE)) return { kind: 'rest', combatantId };

  const affordable = moveIds.filter((id) => isMoveUsable(state, combatantId, moveOf(id)) && combatant.currentMana >= resolveManaCost(state, combatantId, moveOf(id), ctx.heroes));
  // The one HARD filter in the cascade — every narrowing below it falls back, this one cannot.
  const declarable = affordable.filter((id) => isDeclarable(state, combatantId, moveOf(id), ctx));
  if (declarable.length === 0) return { kind: 'rest', combatantId };

  const legal = declarable.filter((id) => hasLegalTarget(state, combatantId, moveOf(id), ctx));
  const withTargets = legal.length > 0 ? legal : declarable;
  const useful = withTargets.filter((id) => !isInertOnBoard(state, combatantId, moveOf(id), ctx));
  const pickable = useful.length > 0 ? useful : withTargets;

  const moveId = weightedPick(
    pickable,
    pickable.map((id) => weightFor(state, combatantId, moveOf(id), ctx)),
    random
  );
  const move = moveOf(moveId);

  // A switchesUserOut move with no replacement resolves into an ActionBlocked; first benched hero standing.
  const switchToCombatantId = move.switchesUserOut ? (replacementCandidates(state, combatant.side)[0] ?? null) : null;

  return {
    kind: 'move',
    combatantId,
    moveId,
    declaredTarget: pickTarget(state, combatantId, move, ctx, random),
    switchToCombatantId,
  };
}
