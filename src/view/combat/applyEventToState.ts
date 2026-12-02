// Replays one engine event onto a CombatState for sequenced playback. No game
// logic here — it only copies the values each event already carries.

import type { CombatEvent } from '../../engine/events';
import type { CombatState } from '../../engine/state';
import { FIELD_EFFECT_DURATION_ROUNDS } from '../../engine/combat/fieldEffectEngine';
import { shieldStatusDef } from '../../engine/status/shield';
import { statuses } from '../../data/statuses';

const SHIELD_ID = shieldStatusDef(statuses)?.id;

/** What a Shield took off a hit comes off its pool (docs/shield.md §4); an emptied pool is the trailing StatusRemoved 'broken'. */
function absorbShield(state: CombatState, combatantId: string, absorbed: number | undefined): CombatState {
  if (!absorbed || !SHIELD_ID) return state;
  const combatant = state.combatants[combatantId];
  const held = combatant?.statuses[SHIELD_ID];
  if (!held) return state;
  return {
    ...state,
    combatants: {
      ...state.combatants,
      [combatantId]: { ...combatant, statuses: { ...combatant.statuses, [SHIELD_ID]: { ...held, magnitude: Math.max(0, (held.magnitude ?? 0) - absorbed) } } },
    },
  };
}

export function applyEventToState(state: CombatState, event: CombatEvent): CombatState {
  switch (event.type) {
    case 'DamageDealt':
      return absorbShield(state, event.targetCombatantId, event.absorbed);

    case 'StatusDetonated':
      return absorbShield(state, event.combatantId, event.absorbed);

    case 'BlessingSpent':
      return {
        ...state,
        combatants: { ...state.combatants, [event.combatantId]: { ...state.combatants[event.combatantId], blessed: false } },
      };

    case 'HpChanged':
      return {
        ...state,
        combatants: { ...state.combatants, [event.combatantId]: { ...state.combatants[event.combatantId], currentHp: event.newHp } },
      };

    case 'ItemUsesChanged': {
      const holder = state.combatants[event.combatantId];
      if (!holder?.item) return state;
      return { ...state, combatants: { ...state.combatants, [event.combatantId]: { ...holder, item: { ...holder.item, usesLeft: event.newLeft } } } };
    }

    case 'ManaChanged':
      return {
        ...state,
        combatants: { ...state.combatants, [event.combatantId]: { ...state.combatants[event.combatantId], currentMana: event.newMana } },
      };

    case 'BenchRegenTicked':
      return {
        ...state,
        combatants: { ...state.combatants, [event.combatantId]: { ...state.combatants[event.combatantId], currentHp: event.newHp } },
      };

    case 'ManaRegenTicked':
      return {
        ...state,
        combatants: { ...state.combatants, [event.combatantId]: { ...state.combatants[event.combatantId], currentMana: event.newMana } },
      };

    // May exceed the pool — never re-clamp (docs/mana.md "Overflow"). Keyed on targetCombatantId.
    case 'ManaGranted':
      return {
        ...state,
        combatants: {
          ...state.combatants,
          [event.targetCombatantId]: { ...state.combatants[event.targetCombatantId], currentMana: event.newMana },
        },
      };

    case 'Fainted':
      return {
        ...state,
        combatants: { ...state.combatants, [event.combatantId]: { ...state.combatants[event.combatantId], fainted: true } },
        koCount: { ...state.koCount, [event.side]: event.koCount },
        active: {
          ...state.active,
          [event.side]: state.active[event.side].map((id) => (id === event.combatantId ? null : id)) as [string | null, string | null],
        },
      };

    // Mirrors switching.ts performSwitch, from the event's recorded outcome.
    // Benched first; the SwitchedIn that follows, when it takes a slot, moves it onto the field.
    case 'InkSummoned':
      return {
        ...state,
        combatants: { ...state.combatants, [event.combatantId]: event.combatant },
        bench: { ...state.bench, [event.side]: [...state.bench[event.side], event.combatantId] },
        reinforcements: { ...state.reinforcements, [event.side]: (state.reinforcements?.[event.side] ?? []).filter((c) => c.combatantId !== event.combatantId) },
      };

    case 'InkCountdown':
      return { ...state, lastStand: { ...state.lastStand, [event.side]: event.round } };

    case 'SwitchedIn': {
      const nextActive = [...state.active[event.side]] as [string | null, string | null];
      nextActive[event.slot] = event.inCombatantId;
      const nextBench = state.bench[event.side].filter((id) => id !== event.inCombatantId);
      if (event.outCombatantId) nextBench.push(event.outCombatantId);
      return {
        ...state,
        active: { ...state.active, [event.side]: nextActive },
        bench: { ...state.bench, [event.side]: nextBench },
      };
    }

    case 'StatChanged':
      return {
        ...state,
        combatants: {
          ...state.combatants,
          [event.combatantId]: {
            ...state.combatants[event.combatantId],
            ...(event.stages
              ? { statStages: { ...state.combatants[event.combatantId].statStages, [event.stat]: event.newValue } }
              : { statModifiers: { ...state.combatants[event.combatantId].statModifiers, [event.stat]: event.newValue } }),
          },
        },
      };

    case 'StatusApplied':
      return {
        ...state,
        combatants: {
          ...state.combatants,
          [event.combatantId]: {
            ...state.combatants[event.combatantId],
            statuses: {
              ...state.combatants[event.combatantId].statuses,
              [event.statusId]: { statusId: event.statusId, magnitude: event.magnitude, duration: event.duration },
            },
          },
        },
      };

    // Post-tick figures; a trailing StatusRemoved handles expiry.
    case 'StatusTicked': {
      const combatant = state.combatants[event.combatantId];
      const existing = combatant.statuses[event.statusId];
      if (!existing) return state;
      return {
        ...state,
        combatants: {
          ...state.combatants,
          [event.combatantId]: {
            ...combatant,
            statuses: {
              ...combatant.statuses,
              [event.statusId]: {
                ...existing,
                magnitude: event.newMagnitude ?? existing.magnitude,
                duration: event.newDuration ?? existing.duration,
              },
            },
          },
        },
      };
    }

    case 'StatusRemoved': {
      const combatant = state.combatants[event.combatantId];
      const nextStatuses = { ...combatant.statuses };
      delete nextStatuses[event.statusId];
      return { ...state, combatants: { ...state.combatants, [event.combatantId]: { ...combatant, statuses: nextStatuses } } };
    }

    case 'FieldEffectSet':
      return { ...state, activeFieldEffect: { fieldEffectId: event.fieldEffectId, roundsRemaining: FIELD_EFFECT_DURATION_ROUNDS } };

    case 'FieldEffectTicked':
      return { ...state, activeFieldEffect: { fieldEffectId: event.fieldEffectId, roundsRemaining: event.roundsRemaining } };

    case 'FieldEffectExpired':
      return { ...state, activeFieldEffect: null };

    // Everything else is always paired with an event above that carries the new value.
    default:
      return state;
  }
}
