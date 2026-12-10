// Round resolution — the main orchestrator (docs/combat.md turn/round model,
// docs/conditions.md status timing). Declare-then-resolve: actions resolve in
// priority/speed order, then the round-boundary ticks run in a fixed order.

import type { FieldEffectDefinition, MoveDefinition, PassiveDefinition, PassiveId, StatDelta, StatKey, StatusDefinition, StatusId } from '../content';
import { statusApplicationsOf } from '../content';
import type { CombatState, HeroLookup } from '../state';
import { activePartnerTypes, chargeRidersOn, chargesLeft, faceLockFor, hitCountFor, isMoveUsable, getMaxHp, getMaxMana, getEffectiveStat, resolveManaCost, resolveCastBasePower, resolveTargetMode, effectiveTypes, hasStatus, moveForHero, applyStatModifierDelta, applyStageDelta, itemFull } from '../state';
import type { CombatEvent } from '../events';
import type { Action, ItemPayoff } from './actions';
import { settleItems } from './itemTriggers';
import { orderActions } from './priority';
import { resolveTargets, resolveTargetsRolled, rollRiderTarget, slotOfActiveCombatant, TargetNoLongerValidError } from './targeting';
import { applyVoluntarySwitch, applyBenchHpRegen, SwitchBlockedError } from './switching';
import { applyManaRegen } from './manaRegen';
import { setFieldEffect, tickFieldEffect, tickFieldEffectDrain } from './fieldEffectEngine';
import {
  resolveStatRatio,
  rollDamage,
  resolveElementalForceBonus,
  resolveConditionalPowerMultiplier,
  statKeysForMove,
  fieldTypeMultFloor,
  type DamageModifier,
} from '../damage/damagePipeline';
import type { TypeChart } from '../damage/typeMult';
import { resolveHeal } from '../heal/healPipeline';
import { scaleStatusMagnitude } from '../status/statusMagnitude';
import { applyHpDelta } from './faintHandling';
import {
  detonateTriggeredStatuses,
  detonateStatusNow,
  applyStatus,
  applyProvokeRedirect,
  cleanseStatuses,
  consumeStatus,
  statusGatedTargets,
  blockingStatusId,
  expandSpreadTargets,
  passFaintedStatuses,
  tickEndOfRound,
  resolveShieldBrokenRiders,
  healBlocked,
  clearOnRest,
} from './statusEngine';
import { collectPassiveDamageModifiers, resolvePassiveReactions } from './passiveEngine';
import { restoreCharges } from './charges';
import { shunnedBy, wardOn } from './ward';
import { nextFloat, nextInt } from '../rng/seededRng';
import { DEFAULT_INKMASTER, tickInkmaster, type InkmasterConfig } from './inkmaster';

/** The active Field Effect's definition, or undefined with none up. */
function activeFieldDef(state: CombatState, fieldEffects: Record<string, FieldEffectDefinition>): FieldEffectDefinition | undefined {
  return state.activeFieldEffect ? fieldEffects[state.activeFieldEffect.fieldEffectId] : undefined;
}

export interface RoundConfig {
  typeChart: TypeChart;
  heroes: HeroLookup;
  moves: Record<string, MoveDefinition>;
  statuses: Record<string, StatusDefinition>;
  passives: Record<string, PassiveDefinition>;
  fieldEffects: Record<string, FieldEffectDefinition>;
  /** Untuned placeholder — see switching.ts applyBenchHpRegen. */
  benchHpRegenFlat: number;
  /** The sides the Inkmaster presses (inkmaster.ts); defaults to the AI's. */
  inkmaster?: InkmasterConfig;
}

export interface RoundResult {
  state: CombatState;
  events: CombatEvent[];
}

// Called only where a combatant actually TAKES a turn (paid move, Rest,
// completed switch). A blocked/fizzled action keeps banking.
function resetDamageTaken(state: CombatState, combatantId: string): CombatState {
  const combatant = state.combatants[combatantId];
  if (!combatant || combatant.damageTakenSinceLastTurn === 0) return state;
  return {
    ...state,
    combatants: { ...state.combatants, [combatantId]: { ...combatant, damageTakenSinceLastTurn: 0 } },
  };
}

export function resolveRound(state: CombatState, actions: readonly Action[], config: RoundConfig): RoundResult {
  const { heroes, moves, typeChart, statuses, passives, fieldEffects } = config;
  const round = state.round;
  const events: CombatEvent[] = [{ type: 'RoundStarted', round }];

  let working: CombatState = state;

  const maxHpOf = (id: string) => getMaxHp(heroes[working.combatants[id].heroId], working.combatants[id]);
  const maxManaOf = (id: string) => getMaxMana(heroes[working.combatants[id].heroId], working.combatants[id]);

  // The round's start is a hook too, read before the first action.
  const roundStartReactions = resolvePassiveReactions(working, round, [events[0]], heroes, statuses, passives, fieldEffects, moves);
  working = roundStartReactions.state;
  events.push(...roundStartReactions.events);

  // Haunt passing on a knockout (passesOnFaint), swept between actions and after each round-end
  // step that can knock someone out; the pass is a StatusApplied, so it feeds the reaction pass.
  const sweepPassing = () => {
    const passed = passFaintedStatuses(working, round, statuses);
    if (passed.events.length === 0) return;
    working = passed.state;
    events.push(...passed.events);
    const reactions = resolvePassiveReactions(working, round, passed.events, heroes, statuses, passives, fieldEffects, moves);
    working = reactions.state;
    events.push(...reactions.events);
  };

  const { ordered, keys, reversedSpeed, nextRngState } = orderActions(working, heroes, actions, moves, working.rngState, fieldEffects, passives, statuses);
  working = { ...working, rngState: nextRngState };
  if (keys.length > 0) {
    events.push({
      type: 'RoundOrdered',
      round,
      order: keys.map((k) => ({ combatantId: k.action.combatantId, kind: k.action.kind, priority: k.priority, speed: k.speed })),
      reversedSpeed,
    });
  }

  // An item fires once a round; marked when its payoff is queued, so two full items queue once each.
  const itemsFired = new Set<string>();
  const queue: (Action | ItemPayoff)[] = [...ordered];
  // After each action resumes, its events settle every item and a full one's payoff goes next.
  function* walk(): Generator<Action | ItemPayoff> {
    for (let i = 0; i < queue.length; i++) {
      const start = events.length;
      yield queue[i];
      const settled = settleItems(working, round, events.slice(start), queue[i].kind === 'item', itemsFired, moves);
      working = settled.state;
      events.push(...settled.events);
      settled.payoffs.forEach((p) => itemsFired.add(p.combatantId));
      queue.splice(i + 1, 0, ...settled.payoffs);
    }
  }

  for (const action of walk()) {
    sweepPassing();
    const actor = working.combatants[action.combatantId];
    if (!actor || actor.fainted) continue;

    // Captured before anything this action does, so a move cannot count its own recoil.
    const damageTakenBeforeTurn = actor.damageTakenSinceLastTurn;

    if (action.kind === 'switch') {
      try {
        const result = applyVoluntarySwitch(working, round, action.combatantId, action.benchedCombatantId, statuses);
        working = result.state;
        events.push(...result.events);
        // Every resolvePassiveReactions call site feeds its own new slice, never the round's log.
        const entry = resolvePassiveReactions(working, round, result.events, heroes, statuses, passives, fieldEffects, moves);
        working = entry.state;
        events.push(...entry.events);
        working = resetDamageTaken(working, action.combatantId);
      } catch (err) {
        if (err instanceof SwitchBlockedError) continue; // illegal declared action (lock-in): no-op
        throw err;
      }
      continue;
    }

    if (action.kind === 'rest') {
      // Rest bypasses Daze: it must always be a legal fallback (softlock fix).
      events.push({ type: 'TurnStarted', round, combatantId: action.combatantId });
      const previousMana = actor.currentMana;
      const maxMana = maxManaOf(action.combatantId);
      // Never below what the hero already holds — overflow is not refunded down (docs/mana.md "Overflow").
      const restedMana = Math.max(previousMana, maxMana);
      working = {
        ...working,
        combatants: { ...working.combatants, [action.combatantId]: { ...actor, currentMana: restedMana } },
      };
      working = resetDamageTaken(working, action.combatantId);
      const rested: CombatEvent = { type: 'Rested', round, combatantId: action.combatantId, manaRestored: restedMana - previousMana };
      events.push(rested);
      events.push({ type: 'ManaChanged', round, combatantId: action.combatantId, previousMana, newMana: restedMana, maxMana });
      // A Rest puts out a Burn (docs/status-ladders-and-fields.md §1) — the turn spent is the price.
      const doused = clearOnRest(working, round, action.combatantId, statuses);
      working = doused.state;
      events.push(...doused.events);
      // A Rest is a hook of its own (Mana Ward's Shield off what it restored); the reaction reads only the Rested slice.
      const restReactions = resolvePassiveReactions(working, round, [rested], heroes, statuses, passives, fieldEffects, moves);
      working = restReactions.state;
      events.push(...restReactions.events);
      continue;
    }

    // A move, or an item's payoff: the payoff is not the hero's turn, so Daze does not stop it and
    // it resets nothing the turn resets. A holder gone from the field keeps the item full.
    const isItem = action.kind === 'item';
    const item = actor.item;
    if (isItem && (!item || !itemFull(item) || !working.active[actor.side].includes(action.combatantId))) continue;

    // Resolved for the actor once, here: a typeFollowsUser move is the
    // actor's type for every read below — STAB, the chart, Force, Conduct, the events' moveType.
    const move = moveForHero(moves[action.kind === 'move' ? action.moveId : item!.moveId], heroes[actor.heroId]);

    if (!isItem && hasStatus(actor, 'Daze')) {
      events.push({ type: 'ActionBlocked', round, combatantId: action.combatantId, reason: 'dazed' });
      continue;
    }

    if (!isItem) events.push({ type: 'TurnStarted', round, combatantId: action.combatantId });

    // A once-a-fight move already cast, or a first-turn move past its turn: the view must prevent it, so this is the backstop.
    if (!isMoveUsable(working, action.combatantId, move)) {
      events.push({ type: 'ActionBlocked', round, combatantId: action.combatantId, reason: 'moveUnavailable' });
      continue;
    }

    // Live cost and live target mode, read off `working` so a faster action this round already counts.
    const manaCost = isItem ? 0 : resolveManaCost(working, action.combatantId, move, heroes);
    if (actor.currentMana < manaCost) continue; // engine-level legality guard; view must already prevent this

    const castMode = resolveTargetMode(working, move);
    // A payoff with nothing touched to aim at picks the way a random move does.
    const targetMode = isItem && !action.declaredTarget ? (castMode === 'singleEnemy' ? 'randomEnemy' : castMode === 'singleAlly' ? 'randomAlly' : castMode) : castMode;

    let targetIds: string[];
    try {
      // Slot looked up against the pre-round snapshot so a switched-out target retargets onto its slot.
      const declaredTargetSlot = action.declaredTarget ? slotOfActiveCombatant(state, action.declaredTarget) : null;
      const resolved = resolveTargetsRolled(
        working,
        action.combatantId,
        targetMode,
        working.rngState,
        action.declaredTarget ?? null,
        declaredTargetSlot
      );
      working = { ...working, rngState: resolved.nextRngState };
      targetIds = resolved.targetIds.filter((id) => !working.combatants[id]?.fainted);
    } catch (err) {
      if (err instanceof TargetNoLongerValidError) {
        // Mid-round race (target KO'd by an earlier action): fizzle, no mana spent.
        if (!isItem) events.push({ type: 'ActionBlocked', round, combatantId: action.combatantId, reason: 'noValidTarget' });
        continue;
      }
      throw err;
    }
    // A payoff with nobody standing to take it holds full, and fires next round.
    if (isItem && targetIds.length === 0) continue;

    let spreadVia: Record<string, string> = {};

    // Retargeting layers in fixed order: Provoke (pull toward, every kind) →
    // Haunt (spread, damage only).
    const beforeRedirect = targetIds;
    targetIds = applyProvokeRedirect(working, action.combatantId, targetMode, targetIds, statuses);
    const pulledByTaunt = targetIds.length !== beforeRedirect.length || targetIds.some((id, i) => id !== beforeRedirect[i]);
    if (move.kind === 'damage') {
      const spread = expandSpreadTargets(working, move.type, targetMode, targetIds, statuses);
      targetIds = spread.targetIds;
      spreadVia = spread.spreadVia;
    }

    // Status gate applied LAST (a redirect onto an ungated hero must fizzle) and BEFORE the mana spend.
    // A guard is read AFTER every redirect, so a move pulled onto a guarded hero by Provoke fizzles
    // against it — the same ordering reason the status gate below is applied last. Only the opposing
    // side is stopped: a partner heals through it, which is what keeps a guard defensive rather than
    // isolating. A move whose every target guarded still spends its mana and simply reaches nobody.
    // A ward (the Herald's, read live off the board) guards on exactly the same terms as a status.
    const guardOn = (targetId: string): { statusId?: StatusId; passiveId?: PassiveId } | null => {
      if (working.combatants[targetId]?.side === actor.side) return null;
      const statusId = blockingStatusId(working, targetId, statuses);
      if (statusId) return { statusId };
      const passiveId = wardOn(working, targetId, passives) ?? (targetMode === 'singleEnemy' ? shunnedBy(working, targetId, action.combatantId, passives) : null);
      return passiveId ? { passiveId } : null;
    };
    const guarded: CombatEvent[] = [];
    for (const targetId of targetIds) {
      const guard = guardOn(targetId);
      if (guard) guarded.push({ type: 'MoveGuarded', round, combatantId: targetId, sourceCombatantId: action.combatantId, moveId: move.id, ...guard });
    }
    targetIds = targetIds.filter((id) => guardOn(id) === null);
    if (guarded.length > 0) {
      events.push(...guarded);
      // A turned-away move is a trigger (Riposte).
      const guardReactions = resolvePassiveReactions(working, round, guarded, heroes, statuses, passives, fieldEffects, moves);
      working = guardReactions.state;
      events.push(...guardReactions.events);
    }

    // A move whose gate yields to a taunt keeps the taunter it was pulled onto (content.ts).
    if (!(move.gateYieldsToRedirect && pulledByTaunt)) targetIds = statusGatedTargets(working, move, targetIds);
    if (move.requiresTargetStatus && targetIds.length === 0) {
      events.push({ type: 'ActionBlocked', round, combatantId: action.combatantId, reason: 'targetStatusMissing' });
      continue;
    }

    events.push({ type: 'MoveDeclared', round, combatantId: action.combatantId, moveId: move.id, targetCombatantIds: targetIds });

    let chargeMoved: CombatEvent | null = null;
    if (isItem) {
      working = {
        ...working,
        combatants: { ...working.combatants, [action.combatantId]: { ...working.combatants[action.combatantId], item: { ...item!, filled: 0 } } },
      };
      chargeMoved = { type: 'ItemChargeChanged', round, combatantId: action.combatantId, itemId: item!.itemId, previous: item!.filled, next: 0, charge: item!.trigger.count };
    }
    const previousMana = actor.currentMana;
    const newMana = previousMana - manaCost;
    const nextDiscounts = move.manaDiscountOnUse
      ? { ...actor.moveManaDiscounts, [move.id]: (actor.moveManaDiscounts[move.id] ?? 0) + move.manaDiscountOnUse }
      : actor.moveManaDiscounts;
    // Banked on the actor BEFORE the hit rolls, so this cast lands at the pre-increment power.
    const nextBasePowerBonuses = move.basePowerGainOnUse
      ? { ...actor.moveBasePowerBonuses, [move.id]: (actor.moveBasePowerBonuses[move.id] ?? 0) + move.basePowerGainOnUse.amount }
      : actor.moveBasePowerBonuses;
    if (!isItem) working = {
      ...working,
      combatants: {
        ...working.combatants,
        [action.combatantId]: {
          ...actor,
          currentMana: newMana,
          moveManaDiscounts: nextDiscounts,
          moveBasePowerBonuses: nextBasePowerBonuses,
          ...(move.chargesPerFight != null
            ? { chargesSpent: { ...actor.chargesSpent, [move.id]: (actor.chargesSpent?.[move.id] ?? 0) + 1 } }
            : {}),
          ...(faceLockFor(actor, move, moves) ? { lockedFaces: { ...actor.lockedFaces, [faceLockFor(actor, move, moves)!]: move.id } } : {}),
          damageTakenSinceLastTurn: 0,
        },
      },
    };
    const moveUsed: CombatEvent = isItem
      ? { type: 'ItemFired', round, combatantId: action.combatantId, itemId: item!.itemId, moveId: move.id, damaging: move.kind === 'damage' }
      : {
      type: 'MoveUsed',
      round,
      combatantId: action.combatantId,
      moveId: move.id,
      manaSpent: manaCost,
      ...(manaCost !== move.manaCost ? { manaDiscount: move.manaCost - manaCost } : {}),
      damaging: move.kind === 'damage',
    };
    events.push(moveUsed);
    if (!isItem) {
      events.push({
        type: 'ManaChanged',
        round,
        combatantId: action.combatantId,
        previousMana,
        newMana,
        maxMana: maxManaOf(action.combatantId),
      });
    }
    if (chargeMoved) events.push(chargeMoved);

    const attackerHero = heroes[actor.heroId];
    const attackerTypes = effectiveTypes(attackerHero, actor);

    // Asked once per cast so a spread Pack Hunt is doubled against both foes or neither.
    const partnerTypes = activePartnerTypes(working, action.combatantId, heroes);

    switch (move.kind) {
      case 'damage': {
        // Retribution is FIXED damage: the formula never runs and no RNG is drawn.
        const retribution =
          move.retributionPercent != null ? { damageTaken: damageTakenBeforeTurn, percent: move.retributionPercent } : null;

        // Recoil is summed and paid once after the loop (it can faint the user).
        let recoilBase = 0;

        // A move that reaches nobody spends no Ambush.
        let hitsResolved = 0;

        // Rolled BasePower is derived, not drawn — costs no RNG (state.ts resolveRandomBasePower).
        // A ramping move substitutes its own figure through the same override slot; `actor` is the
        // pre-cast snapshot, so this hit lands at the power the button showed.
        const rolledBasePower = resolveCastBasePower(working, action.combatantId, move, actor.moveBasePowerBonuses);

        // Snapshot so requiresUserHpBelow is all-or-nothing across a spread that also drains.
        const attackerAtCast = working.combatants[action.combatantId];
        const attackerHpAtCast = { currentHp: attackerAtCast.currentHp, maxHp: getMaxHp(attackerHero, attackerAtCast) };

        for (const targetId of targetIds) {
          const initialTarget = working.combatants[targetId];
          if (!initialTarget || initialTarget.fainted) continue;
          const defenderHero = heroes[initialTarget.heroId];

          // hitCount (Thousand Cuts): the WHOLE per-target body repeats, so every hit rolls its own
          // variance and crit and re-reads every flat BasePower bonus — which is what makes a
          // multi-hit move multiply an Ambush rather than merely spend it. Stops on a mid-sequence KO.
          const hitCount = hitCountFor(move, attackerAtCast, passives);
          for (let hit = 0; hit < hitCount; hit++) {
            const target = working.combatants[targetId];
            if (!target || target.fainted) break;
            hitsResolved += 1;
            const maxHp = getMaxHp(defenderHero, target);

            // Read fresh per hit: a field effect / conditional passive a faster action changed this round must count.
            const attackerNow = working.combatants[action.combatantId];
            const fieldEffectCtx = { active: working.activeFieldEffect, defs: fieldEffects, board: { state: working, passives } };
            // offStatOverride changes WHICH stat is read — pipeline 1, not a multiplier.
            const ratio = resolveStatRatio(move.category, attackerHero, attackerNow, defenderHero, target, fieldEffectCtx, move.offStatOverride);

            const modifiers: DamageModifier[] = collectPassiveDamageModifiers(attackerNow, move, passives, target, maxHp);
            const elementalForceBonus = resolveElementalForceBonus(attackerNow, move, statuses);
            // maxHp read here, BEFORE applyHpDelta, so an execute never doubles against HP this hit removes.
            const basePowerMultiplier = resolveConditionalPowerMultiplier(
              move,
              target,
              attackerNow,
              fieldEffectCtx,
              maxHp,
              attackerHpAtCast,
              partnerTypes,
              chargesLeft(actor, move)
            );

            const rolled = retribution
              ? {
                  damage: retribution.damageTaken * retribution.percent,
                  ratio: 1,
                  stab: 1,
                  typeMult: 1,
                  variance: 1,
                  isCrit: false,
                  critMultiplier: 1,
                  multiplierTerm: 1,
                  basePowerBonus: 0,
                  basePowerMultiplier: 1,
                  nextRngState: working.rngState,
                }
              : rollDamage(
                  move,
                  ratio,
                  attackerTypes,
                  effectiveTypes(defenderHero, target),
                  typeChart,
                  working.rngState,
                  modifiers,
                  move.critChance,
                  elementalForceBonus,
                  basePowerMultiplier,
                  rolledBasePower,
                  fieldTypeMultFloor(move.type, fieldEffectCtx),
                  working.fixedRolls === true
                );
            working = { ...working, rngState: rolled.nextRngState };

            const rolledAmount = Math.round(rolled.damage);

            // The hit is computed in full, THEN taken from a Shield (docs/shield.md §4): the event's
            // formula terms describe the roll, `amount` what reached HP, `absorbed` the difference.
            const hpBefore = working.combatants[targetId].currentHp;
            // Shieldbreaker: a 'hit' given no status defs finds no Shield, so it lands straight on HP.
            const pierces = Object.values(attackerNow.passives).some((p) => passives[p.passiveId]?.piercesShield);
            const hpResult = applyHpDelta(working, round, targetId, -rolledAmount, maxHp, {
              source: 'hit',
              statusDefs: pierces ? undefined : statuses,
              sourceCombatantId: action.combatantId,
            });
            const amount = rolledAmount - hpResult.absorbed;
            const finishing = hpResult.events.some((e) => e.type === 'Fainted' && e.combatantId === targetId);

            const [, defKey] = statKeysForMove(move);
            const damageDealtEvent: CombatEvent = {
              type: 'DamageDealt',
              round,
              sourceCombatantId: action.combatantId,
              targetCombatantId: targetId,
              moveId: move.id,
              ...(finishing ? { finishing: true } : {}),
              amount,
              ...(hpResult.absorbed > 0 ? { absorbed: hpResult.absorbed } : {}),
              category: move.category,
              moveType: move.type,
              typeMult: rolled.typeMult,
              isCrit: rolled.isCrit,
              variance: rolled.variance,
              basePower: rolledBasePower ?? move.basePower ?? 0,
              elementalForceBonus: rolled.basePowerBonus,
              basePowerMultiplier: rolled.basePowerMultiplier,
              // The numerator the ratio actually read — Bedrock may have swung a physical hit with Defense.
              offStat: Math.round(ratio * getEffectiveStat(defenderHero, target, defKey, fieldEffectCtx)),
              defStat: getEffectiveStat(defenderHero, target, defKey, fieldEffectCtx),
              ratio: rolled.ratio,
              stab: rolled.stab,
              critMultiplier: rolled.critMultiplier,
              multiplierTerm: rolled.multiplierTerm,
              modifiers: retribution ? [] : modifiers,
              ...(spreadVia[targetId] ? { viaStatusId: spreadVia[targetId] } : {}),
              ...(retribution ? { retribution } : {}),
            };
            events.push(damageDealtEvent);
            working = hpResult.state;
            events.push(...hpResult.events);

            // Ice Shell: the hit that breaks the Shield pays the striker (onShieldBroken), once.
            if (hpResult.shieldBroken) {
              const broken = resolveShieldBrokenRiders(working, round, targetId, action.combatantId, statuses, maxHpOf, passives);
              working = broken.state;
              events.push(...broken.events);
            }

            // consumesStatus keyed off the multiplier ACTUALLY applied, so on a spread only the doubled target pays.
            if (move.conditionalPower?.consumesStatus && basePowerMultiplier !== 1) {
              const cond = move.conditionalPower;
              const holderId = cond.requiresTargetStatus ? targetId : action.combatantId;
              const heldStatus = cond.requiresTargetStatus ?? cond.requiresUserStatus;
              if (heldStatus && !working.combatants[holderId]?.fainted) {
                const spent = consumeStatus(working, round, holderId, heldStatus);
                working = spent.state;
                events.push(...spent.events);
              }
            }

            // HP ACTUALLY removed (not the rolled amount) — what drain and recoil scale, read before Conduct's detonation.
            const removed = hpBefore - working.combatants[targetId].currentHp;
            recoilBase += removed;

            // Blood Moon's lifesteal rides the drain: a hit on a holder of its status feeds the striker as a drain does.
            const fieldDef = activeFieldDef(working, fieldEffects);
            const lifesteal = fieldDef?.lifestealAgainst && hasStatus(target, fieldDef.lifestealAgainst.statusId) ? fieldDef.lifestealAgainst.percent : 0;
            const drainPercent = (move.drainPercent ?? 0) + lifesteal;
            if (drainPercent > 0 && !healBlocked(working, action.combatantId, fieldDef)) {
              const drained = Math.round(removed * drainPercent);
              const drainer = working.combatants[action.combatantId];
              if (drained > 0 && drainer && !drainer.fainted) {
                const drainerMaxHp = getMaxHp(attackerHero, drainer);
                const drainHealed: CombatEvent = {
                  type: 'Healed',
                  round,
                  sourceCombatantId: action.combatantId,
                  targetCombatantId: action.combatantId,
                  moveId: move.id,
                  amount: drained,
                  drain: { fromCombatantId: targetId, damageDealt: removed, percent: drainPercent },
                };
                events.push(drainHealed);
                const drainResult = applyHpDelta(working, round, action.combatantId, drained, drainerMaxHp);
                working = drainResult.state;
                events.push(...drainResult.events);

                // A drain IS a heal, so it feeds the Healed hook like any other — without this the
                // hook would silently cover only heal-kind moves.
                const drainReactions = resolvePassiveReactions(working, round, [drainHealed], heroes, statuses, passives, fieldEffects, moves);
                working = drainReactions.state;
                events.push(...drainReactions.events);
              }
            }

            // A knockout this hit refused is read after the hit itself (the Endured hook).
            const endured = hpResult.events.filter((e) => e.type === 'Endured');
            // A Shield this hit emptied is read too (Shell Shards).
            const broken = hpResult.events.filter((e) => e.type === 'StatusRemoved' && e.reason === 'broken');
            // The HP move itself is read too (Pack Hunter: a foe dropping below half).
            const hpMoved = hpResult.events.filter((e) => e.type === 'HpChanged');
            const fell = hpResult.events.filter((e) => e.type === 'Fainted');
            const damageReactions = resolvePassiveReactions(working, round, [damageDealtEvent, ...endured, ...broken, ...hpMoved, ...fell], heroes, statuses, passives, fieldEffects, moves);
            working = damageReactions.state;
            events.push(...damageReactions.events);

            // Conduct detonation: its own beat after the base hit, never folded into DamageDealt.
            const extraTriggers = new Set(
              Object.keys(working.combatants[action.combatantId]?.passives ?? {})
                .map((id) => passives[id]?.setsOffStatus)
                .filter((s): s is NonNullable<typeof s> => !!s && s.moveTypes.includes(move.type))
                .map((s) => s.statusId)
            );
            const triggered = detonateTriggeredStatuses(working, round, targetId, move.type, maxHp, statuses, action.combatantId, extraTriggers);
            working = triggered.state;

            if (triggered.bonusDamage > 0) {
              // The burst rides the hit, so a Shield takes it too (docs/shield.md §3.2); the beat carries what it took.
              const bonusHpResult = applyHpDelta(working, round, targetId, -triggered.bonusDamage, maxHp, {
                source: 'hit',
                statusDefs: pierces ? undefined : statuses,
                sourceCombatantId: action.combatantId,
              });
              events.push(
                ...triggered.events.map((e) =>
                  e.type === 'StatusDetonated' && bonusHpResult.absorbed > 0 ? { ...e, absorbed: bonusHpResult.absorbed } : e
                )
              );
              working = bonusHpResult.state;
              events.push(...bonusHpResult.events);
              if (bonusHpResult.shieldBroken) {
                const broken = resolveShieldBrokenRiders(working, round, targetId, action.combatantId, statuses, maxHpOf);
                working = broken.state;
                events.push(...broken.events);
              }
            } else {
              events.push(...triggered.events);
            }
            // A mark cashed in is a hook of its own (Live Wire): the reaction reads the detonation beats alone.
            if (triggered.events.length > 0) {
              const detonationReactions = resolvePassiveReactions(working, round, triggered.events, heroes, statuses, passives, fieldEffects, moves);
              working = detonationReactions.state;
              events.push(...detonationReactions.events);
            }
          }
        }

        // Ambush (consumedOnDamage): spent AFTER the loop, so a spread reads it on every
        // target and still pays once. Retribution never runs the formula, so it reads no
        // BasePower and owes nothing.
        if (!retribution && hitsResolved > 0) {
          for (const def of Object.values(statuses)) {
            if (!def.consumedOnDamage || !hasStatus(working.combatants[action.combatantId], def.id)) continue;
            if (def.priorityBonusTag && !move.tags?.includes(def.priorityBonusTag)) continue;
            const spent = consumeStatus(working, round, action.combatantId, def.id);
            working = spent.state;
            events.push(...spent.events);
          }
        }

        // Recoil: no 1 HP floor; a self-KO goes through applyHpDelta like any other, lock-in included.
        if (move.recoilPercent && recoilBase > 0) {
          const recoilAmount = Math.round(recoilBase * move.recoilPercent);
          const user = working.combatants[action.combatantId];
          if (recoilAmount > 0 && user && !user.fainted) {
            const userMaxHp = getMaxHp(attackerHero, user);
            events.push({
              type: 'DamageDealt',
              round,
              sourceCombatantId: action.combatantId,
              targetCombatantId: action.combatantId,
              moveId: move.id,
              amount: recoilAmount,
              category: move.category,
              moveType: move.type,
              typeMult: 1,
              isCrit: false,
              variance: 1,
              basePower: 0,
              elementalForceBonus: 0,
              basePowerMultiplier: 1,
              offStat: 0,
              defStat: 0,
              ratio: 1,
              stab: 1,
              critMultiplier: 1,
              multiplierTerm: 1,
              modifiers: [],
              recoil: { damageDealt: recoilBase, percent: move.recoilPercent },
            });
            const recoilResult = applyHpDelta(working, round, action.combatantId, -recoilAmount, userMaxHp, { source: 'cost' });
            working = recoilResult.state;
            events.push(...recoilResult.events);
          }
        }
        break;
      }

      case 'heal': {
        // Target-independent (healPipeline.ts): one resolve covers every ally.
        const casterNow = working.combatants[action.combatantId];
        const healFieldCtx = { active: working.activeFieldEffect, defs: fieldEffects };
        const healed = resolveHeal(move, attackerHero, casterNow, healFieldCtx, statuses);

        for (const targetId of targetIds) {
          const target = working.combatants[targetId];
          if (!target || target.fainted) continue;
          const maxHp = getMaxHp(heroes[target.heroId], target);
          const blocked = healBlocked(working, targetId, activeFieldDef(working, fieldEffects));

          const healedEvent: CombatEvent = {
            type: 'Healed',
            round,
            sourceCombatantId: action.combatantId,
            targetCombatantId: targetId,
            moveId: move.id,
            amount: blocked ? 0 : healed.heal,
            healPower: healed.healPower,
            wisdomMult: healed.wisdomMult,
            stab: healed.stab,
            fieldMult: healed.fieldMult,
            ...(blocked ? { blocked: true as const } : {}),
          };
          events.push(healedEvent);
          if (blocked) continue;

          const hpResult = applyHpDelta(working, round, targetId, healed.heal, maxHp);
          working = hpResult.state;
          events.push(...hpResult.events);

          // Per target, after the HP lands, mirroring the DamageDealt checkpoint. Renew's own tick
          // emits StatusTicked and never Healed, so a heal-reactive passive cannot feed itself.
          const healReactions = resolvePassiveReactions(working, round, [healedEvent], heroes, statuses, passives, fieldEffects, moves);
          working = healReactions.state;
          events.push(...healReactions.events);
        }
        break;
      }

      case 'buff':
        // A buff's body is its statDeltas, applied below with every other rider.
        break;
    }

    // Mana grants are UNCAPPED (docs/mana.md "Overflow") — no clamp helper exists for mana on purpose.
    if (move.manaGrant) {
      const granted: CombatEvent[] = [];
      for (const targetId of targetIds) {
        const target = working.combatants[targetId];
        if (!target || target.fainted) continue;
        const previousTargetMana = target.currentMana;
        const newTargetMana = previousTargetMana + move.manaGrant;
        const targetMaxMana = getMaxMana(heroes[target.heroId], target);
        working = {
          ...working,
          combatants: { ...working.combatants, [targetId]: { ...target, currentMana: newTargetMana } },
        };
        events.push({
          type: 'ManaGranted',
          round,
          sourceCombatantId: action.combatantId,
          targetCombatantId: targetId,
          moveId: move.id,
          amount: move.manaGrant,
          previousMana: previousTargetMana,
          newMana: newTargetMana,
          maxMana: targetMaxMana,
          overflow: Math.max(0, newTargetMana - targetMaxMana),
        });
        granted.push(events[events.length - 1]);
      }
      // Mana gained is a trigger (Zenith's Surging Intellect).
      const grantReactions = resolvePassiveReactions(working, round, granted, heroes, statuses, passives, fieldEffects, moves);
      working = grantReactions.state;
      events.push(...grantReactions.events);
    }

    // Collected across both stat-writing blocks and fed to one reaction pass below (Frozen Stone).
    const statChangedEvents: CombatEvent[] = [];

    // Stat deltas resolve AFTER the damage/heal body: the debuff shapes the next hit, not this one.
    // MP Regen is the one flat grant a move makes (docs/stat-stages.md §1).
    const flatDeltas: { stat: StatKey; amount: number }[] = move.mpRegenGrant ? [{ stat: 'mpRegen', amount: move.mpRegenGrant }] : [];
    // stagesPerManaHeld reads the mana held BEFORE the cost (`previousMana`), overflow included.
    const manaReel = move.stagesPerManaHeld;
    const manaSteps = manaReel ? Math.min(manaReel.max, Math.floor(previousMana / manaReel.per)) : 0;
    const manaDeltas: StatDelta[] = manaSteps > 0 ? manaReel!.stats.map((stat) => ({ stat, stages: manaSteps })) : [];
    // conditionalStatDeltas scales the STAGES (one ▲▲, not two ▲s) and never touches the flat grants.
    const packMultiplier =
      move.conditionalStatDeltas && partnerTypes?.includes(move.conditionalStatDeltas.requiresPartnerType)
        ? move.conditionalStatDeltas.multiplier
        : 1;
    const authoredDeltas: readonly StatDelta[] = [
      ...(packMultiplier === 1 ? (move.statDeltas ?? []) : (move.statDeltas ?? []).map(({ stat, stages }) => ({ stat, stages: stages * packMultiplier }))),
      ...manaDeltas,
    ];

    // A randomStatDeltas move may author no statDeltas at all, so the emptiness guard asks about both.
    const statDeltaTargets = !authoredDeltas.length && !flatDeltas.length && !move.randomStatDeltas && !move.clearsRaisedStages && !move.doublesStages
      ? []
      : move.statDeltaTarget === 'self'
        ? [action.combatantId]
        : move.statDeltaTarget === 'bothAllies'
          ? working.active[actor.side].filter(
              (id): id is string => id !== null && !working.combatants[id]?.fainted
            )
          : targetIds;

    for (const targetId of statDeltaTargets) {
      if (!working.combatants[targetId] || working.combatants[targetId].fainted) continue;
      // statDeltaChance: rolled once PER TARGET, gating only the deltas; absent draws nothing.
      if (move.statDeltaChance !== undefined) {
        const roll = nextFloat(working.rngState);
        working = { ...working, rngState: roll.nextState };
        if (roll.value >= move.statDeltaChance) continue;
      }
      // randomStatDeltas: rolled INSIDE the target loop (independent per ally), drawn without replacement.
      const rolledDeltas: StatDelta[] = [];
      const reel = move.randomStatDeltas;
      if (reel) {
        const pool = [...reel.from];
        const draws = Math.min(reel.count, pool.length);
        for (let i = 0; i < draws; i++) {
          const pick = nextInt(working.rngState, 0, pool.length);
          working = { ...working, rngState: pick.nextState };
          rolledDeltas.push({ stat: pool.splice(pick.value, 1)[0], stages: reel.stages });
        }
      }

      // clearsRaisedStages: the target's raised stages go first, so the move's own drops land from 0.
      if (move.clearsRaisedStages) {
        const current = working.combatants[targetId];
        const raised = Object.entries(current.statStages ?? {}).filter(([, n]) => (n ?? 0) > 0) as [StatKey, number][];
        if (raised.length) {
          working = {
            ...working,
            combatants: { ...working.combatants, [targetId]: { ...current, statStages: { ...current.statStages, ...Object.fromEntries(raised.map(([stat]) => [stat, 0])) } } },
          };
          for (const [stat, n] of raised) {
            const cleared: CombatEvent = { type: 'StatChanged', round, combatantId: targetId, sourceCombatantId: action.combatantId, stat, delta: -n, stages: true, newValue: 0 };
            events.push(cleared);
            statChangedEvents.push(cleared);
          }
        }
      }
      // doublesStages (Apex Predator): each stat's current steps again, or ▲▲ from none or below.
      const doubled: StatDelta[] = (move.doublesStages ?? []).map((stat) => {
        const held = working.combatants[targetId].statStages?.[stat] ?? 0;
        return { stat, stages: held >= 1 ? held : 2 };
      });
      const staged = [...authoredDeltas, ...rolledDeltas, ...doubled];
      // A stage is a stage, whoever casts it; held at ±5, and a change the limit swallowed whole still emits, so the player sees why nothing moved.
      for (const delta of staged) {
        const current = working.combatants[targetId];
        const { newValue, landed, capped, refused } = applyStageDelta(current, delta.stat, delta.stages);
        if (refused) {
          events.push({ type: 'StatRefused', round, combatantId: targetId, stat: delta.stat, passiveId: current.refusesStatDrops! });
          continue;
        }
        working = {
          ...working,
          combatants: { ...working.combatants, [targetId]: { ...current, statStages: { ...current.statStages, [delta.stat]: newValue } } },
        };
        const statChanged: CombatEvent = {
          type: 'StatChanged',
          round,
          combatantId: targetId,
          sourceCombatantId: action.combatantId,
          stat: delta.stat,
          delta: landed,
          stages: true,
          ...(capped ? { capped: true } : {}),
          newValue,
        };
        events.push(statChanged);
        statChangedEvents.push(statChanged);
      }
      for (const delta of flatDeltas) {
        const current = working.combatants[targetId];
        const { newValue, landed, capped, refused } = applyStatModifierDelta(heroes[current.heroId], current, delta.stat, delta.amount);
        if (refused) {
          events.push({ type: 'StatRefused', round, combatantId: targetId, stat: delta.stat, passiveId: current.refusesStatDrops! });
          continue;
        }
        working = {
          ...working,
          combatants: { ...working.combatants, [targetId]: { ...current, statModifiers: { ...current.statModifiers, [delta.stat]: newValue } } },
        };
        const statChanged: CombatEvent = {
          type: 'StatChanged',
          round,
          combatantId: targetId,
          sourceCombatantId: action.combatantId,
          stat: delta.stat,
          delta: landed,
          ...(capped ? { capped: true } : {}),
          newValue,
        };
        events.push(statChanged);
        statChangedEvents.push(statChanged);
      }
    }

    // One checkpoint for the whole move's stat changes, after the block that produces them and
    // before the riders — the buff lands, the passive answers it, then the move's own riders resolve.
    if (statChangedEvents.length > 0) {
      const statReactions = resolvePassiveReactions(working, round, statChangedEvents, heroes, statuses, passives, fieldEffects, moves);
      working = statReactions.state;
      events.push(...statReactions.events);
    }

    if (move.fieldEffectApplication && fieldEffects[move.fieldEffectApplication]) {
      const result = setFieldEffect(working, round, move.fieldEffectApplication);
      working = result.state;
      events.push(...result.events);
      const fieldReactions = resolvePassiveReactions(working, round, result.events, heroes, statuses, passives, fieldEffects, moves);
      working = fieldReactions.state;
      events.push(...fieldReactions.events);
    }

    // Status riders: each resolves its own targets, rolls its own chance and feeds its own
    // passive reactions in authored order. randomStatusApplication draws ONE candidate per CAST
    // (each carries its own target) and appends it to the authored list.
    let riders = statusApplicationsOf(move);
    // A Charge rider (Windshear) adds its status on the hit's target, by the Charges the move held as the cast began.
    for (const rider of chargeRidersOn(actor, move, passives)) if (rider.statusId) riders = [...riders, { statusId: rider.statusId, target: 'moveTarget' }];
    if (move.randomStatusApplication?.length) {
      const pick = nextInt(working.rngState, 0, move.randomStatusApplication.length);
      working = { ...working, rngState: pick.nextState };
      riders = [...riders, move.randomStatusApplication[pick.value]];
    }

    for (const app of riders) {
      const def = statuses[app.statusId];
      if (def) {
        let applyTargets: string[];
        if (app.target === 'self') {
          applyTargets = [action.combatantId];
        } else if (app.target === 'randomAlly' || app.target === 'randomEnemy') {
          const rolledRider = rollRiderTarget(working, action.combatantId, app.target, working.rngState);
          working = { ...working, rngState: rolledRider.nextRngState };
          applyTargets = rolledRider.targetIds;
        } else if (app.target === 'bothAllies') {
          // Relative to the CASTER, like the random ally mode — a damage move can hit a foe and mend its own side.
          applyTargets = resolveTargets(working, action.combatantId, 'bothAllies');
        } else {
          applyTargets = targetIds;
        }
        // DoT/HoT magnitude snapshots the CASTER's stat + STAB once here (status/statusMagnitude.ts).
        const magnitude = scaleStatusMagnitude(app.magnitude, def, app, move, attackerHero, working.combatants[action.combatantId], {
          active: working.activeFieldEffect,
          defs: fieldEffects,
        });
        const statusAppliedEvents: CombatEvent[] = [];
        for (const applyTargetId of applyTargets) {
          if (!working.combatants[applyTargetId] || working.combatants[applyTargetId].fainted) continue;
          // Chance rolled once PER TARGET; an unchanced rider draws nothing (docs/architecture.md "Determinism & RNG").
          if (app.chance !== undefined) {
            const roll = nextFloat(working.rngState);
            working = { ...working, rngState: roll.nextState };
            if (roll.value >= app.chance) continue;
          }
          const result = applyStatus(working, round, applyTargetId, def, {
            magnitude,
            duration: app.duration,
            sourceCombatantId: action.combatantId,
            holderMaxHp: maxHpOf(applyTargetId),
            fieldEffect: working.activeFieldEffect ? fieldEffects[working.activeFieldEffect.fieldEffectId] : undefined,
            statusDefs: statuses,
          });
          working = result.state;
          events.push(...result.events);
          statusAppliedEvents.push(...result.events);
        }
        const statusReactions = resolvePassiveReactions(working, round, statusAppliedEvents, heroes, statuses, passives, fieldEffects, moves);
        working = statusReactions.state;
        events.push(...statusReactions.events);
      }
    }

    // Forced detonation runs AFTER the riders so "apply Poison 5, THEN detonate" includes the 5 just planted.
    if (move.detonatesStatus) {
      for (const targetId of targetIds) {
        const target = working.combatants[targetId];
        if (!target || target.fainted) continue;
        const blast = detonateStatusNow(
          working,
          round,
          targetId,
          move.detonatesStatus,
          statuses,
          getMaxHp(heroes[target.heroId], target),
          action.combatantId
        );
        working = blast.state;
        events.push(...blast.events);
        const blastReactions = resolvePassiveReactions(working, round, blast.events, heroes, statuses, passives, fieldEffects, moves);
        working = blastReactions.state;
        events.push(...blastReactions.events);
      }
    }

    if (move.restoresCharges) {
      for (const targetId of targetIds) {
        const result = restoreCharges(working, round, targetId, moves, move.restoresCharges);
        working = result.state;
        events.push(...result.events);
      }
    }

    if (move.cleanses) {
      for (const targetId of targetIds) {
        if (!working.combatants[targetId]) continue;
        const result = cleanseStatuses(working, round, targetId, statuses, move.cleanseCount);
        working = result.state;
        events.push(...result.events);
      }
    }

    // Self HP cost is paid after the whole payload lands and before the pivot; it can faint the user (no floor).
    if (move.selfHpCost) {
      const user = working.combatants[action.combatantId];
      if (user && !user.fainted) {
        const userMaxHp = getMaxHp(attackerHero, user);
        // reduceToHp is a Math.max, never a heal.
        const cost =
          move.selfHpCost.mode === 'percentMaxHp'
            ? Math.round(userMaxHp * move.selfHpCost.amount)
            : Math.max(0, user.currentHp - move.selfHpCost.amount);
        if (cost > 0) {
          events.push({
            type: 'DamageDealt',
            round,
            sourceCombatantId: action.combatantId,
            targetCombatantId: action.combatantId,
            moveId: move.id,
            amount: cost,
            category: move.category,
            moveType: move.type,
            typeMult: 1,
            isCrit: false,
            variance: 1,
            basePower: 0,
            elementalForceBonus: 0,
            basePowerMultiplier: 1,
            offStat: 0,
            defStat: 0,
            ratio: 1,
            stab: 1,
            critMultiplier: 1,
            multiplierTerm: 1,
            modifiers: [],
            selfCost: { mode: move.selfHpCost.mode, amount: move.selfHpCost.amount },
          });
          const costResult = applyHpDelta(working, round, action.combatantId, -cost, userMaxHp, { source: 'cost' });
          working = costResult.state;
          events.push(...costResult.events);
        }
      }
    }

    // The cast, read as a whole once its payload has landed and before any pivot (Poised).
    if (working.combatants[action.combatantId] && !working.combatants[action.combatantId].fainted) {
      const castReactions = resolvePassiveReactions(working, round, [moveUsed], heroes, statuses, passives, fieldEffects, moves);
      working = castReactions.state;
      events.push(...castReactions.events);
    }

    // The pivot runs dead last and through applyVoluntarySwitch so lock-in applies.
    // A block does not fizzle the move — payload and mana are already spent.
    if (move.switchesUserOut && action.kind === 'move') {
      const incoming = action.switchToCombatantId;
      const stillStanding = working.combatants[action.combatantId];
      const incomingOk =
        incoming != null &&
        working.bench[stillStanding.side].includes(incoming) &&
        !working.combatants[incoming]?.fainted;
      if (stillStanding && !stillStanding.fainted && incomingOk) {
        try {
          const pivot = applyVoluntarySwitch(working, round, action.combatantId, incoming as string, statuses);
          working = pivot.state;
          events.push(...pivot.events);
          const pivotEntry = resolvePassiveReactions(working, round, pivot.events, heroes, statuses, passives, fieldEffects, moves);
          working = pivotEntry.state;
          events.push(...pivotEntry.events);
        } catch (err) {
          if (!(err instanceof SwitchBlockedError)) throw err;
          events.push({ type: 'ActionBlocked', round, combatantId: action.combatantId, reason: 'switchBlocked' });
        }
      } else if (stillStanding && !stillStanding.fainted) {
        events.push({ type: 'ActionBlocked', round, combatantId: action.combatantId, reason: 'switchBlocked' });
      }
    }
  }

  sweepPassing();

  // Round-boundary steps, in this fixed order.
  const regen = applyBenchHpRegen(working, round, config.benchHpRegenFlat, maxHpOf);
  working = regen.state;
  events.push(...regen.events);

  const manaRegen = applyManaRegen(working, round, heroes, fieldEffects, passives);
  working = manaRegen.state;
  events.push(...manaRegen.events);
  const regenReactions = resolvePassiveReactions(working, round, manaRegen.events, heroes, statuses, passives, fieldEffects, moves);
  working = regenReactions.state;
  events.push(...regenReactions.events);

  const statusTicks = tickEndOfRound(working, round, statuses, fieldEffects, maxHpOf);
  working = statusTicks.state;
  events.push(...statusTicks.events);

  const tickReactions = resolvePassiveReactions(working, round, statusTicks.events, heroes, statuses, passives, fieldEffects, moves);
  working = tickReactions.state;
  events.push(...tickReactions.events);
  sweepPassing();

  // A draining field presses on the Clock's terms — no reaction pass — then the field counts down.
  const drain = tickFieldEffectDrain(working, round, fieldEffects, heroes, maxHpOf);
  working = drain.state;
  events.push(...drain.events);

  const fieldEffectTick = tickFieldEffect(working, round);
  working = fieldEffectTick.state;
  events.push(...fieldEffectTick.events);

  // The Inkmaster last, and with no passive-reaction pass (the terminator is not a trigger source).
  const ink = tickInkmaster(working, round, config.inkmaster ?? DEFAULT_INKMASTER, maxHpOf);
  working = ink.state;
  events.push(...ink.events);

  // The round's end is itself a hook (the Eyes' Withering Gaze returning): the one pass after the Inkmaster.
  const ended: CombatEvent = { type: 'RoundEnded', round };
  events.push(ended);
  const roundEndReactions = resolvePassiveReactions(working, round, [ended], heroes, statuses, passives, fieldEffects, moves);
  working = roundEndReactions.state;
  events.push(...roundEndReactions.events);

  sweepPassing();

  return { state: { ...working, round: working.round + 1 }, events };
}
