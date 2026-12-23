// A Field Effect's rules as rows rather than as its sentence (2026-09-11, per user direction):
// each engine flag the definition sets, then the clock and the override rule every field shares
// (fieldEffectEngine.ts). Read off the fields, so the readout says what the engine will do.

import type { FieldEffectDefinition } from '../../engine/content';
import { FIELD_EFFECT_DURATION_ROUNDS } from '../../engine/combat/fieldEffectEngine';
import { statuses } from '../../data/statuses';
import { STAT_LABELS } from './moveKind';
import { STAT_FULL_LABELS } from './relicStacks';

export interface FieldEffectFact {
  /** The row's register word. */
  label: string;
  text: string;
}

function statusNames(ids: readonly string[]): string {
  return ids.map((id) => statuses[id]?.name ?? id).join(', ');
}

/** The rows the definition's own flags produce — what the field DOES. */
function effectFacts(def: FieldEffectDefinition): FieldEffectFact[] {
  const rows: FieldEffectFact[] = [];
  if (def.mpRegenMultiplier != null) rows.push({ label: 'MP Regen', text: `×${def.mpRegenMultiplier}, every hero on both sides` });
  if (def.holdsTimedStatusAtFirst) {
    const held = def.holdsTimedStatusAtFirst.map((id) => statuses[id]).filter((s) => s?.timed);
    for (const s of held) rows.push({ label: 'No fade', text: `${s.name} ticks ${s.timed!.tickPercents[0]}% every round it lasts` });
  }
  if (def.blocksHealingWhile) rows.push({ label: 'Healing', text: `None for a ${statuses[def.blocksHealingWhile]?.adjective ?? statusNames([def.blocksHealingWhile])} hero` });
  if (def.lifestealAgainst) {
    const { statusId, percent } = def.lifestealAgainst;
    rows.push({ label: 'Lifesteal', text: `A hit on a ${statuses[statusId]?.adjective ?? statusNames([statusId])} hero heals the attacker ${Math.round(percent * 100)}% of the damage` });
  }
  if (def.unresistedTypes) rows.push({ label: 'Chart', text: `${def.unresistedTypes.join(' and ')} attacks never land below ×1` });
  if (def.addsStacks) rows.push({ label: 'Two at a time', text: `A move that writes a ${statusNames([def.addsStacks.statusId])} writes ${1 + def.addsStacks.amount === 2 ? 'two' : 1 + def.addsStacks.amount}` });
  if (def.damageTakenWhile) {
    const { statusId, percent } = def.damageTakenWhile;
    rows.push({ label: 'Damage', text: `+${Math.round(percent * 100)}% on hits against a ${statuses[statusId]?.adjective ?? statusId} hero` });
  }
  if (def.raisesOnStatusHeal) {
    const { statusId, stats, stages } = def.raisesOnStatusHeal;
    rows.push({ label: 'Each round', text: `A hero on the field with ${statusNames([statusId])} gains ${stats.map((s) => `${STAT_LABELS[s]} ${'▲'.repeat(stages)}`).join(' and ')}` });
  }
  if (def.strikesAtEnd) {
    const { statusId, bossShare } = def.strikesAtEnd;
    const who = statuses[statusId]?.adjective ?? statusId;
    rows.push({ label: 'Midnight', text: `When it runs out, every ${who} hero is knocked out` });
    rows.push({ label: 'Bosses', text: `A ${who} Guardian loses ${bossShare === 0.5 ? 'half' : `${Math.round(bossShare * 100)}%`} of its max HP instead` });
    rows.push({ label: 'Save it', text: `Switching out clears ${statusNames([statusId])}` });
  }
  if (def.locksSettersWith) rows.push({ label: 'Held', text: `A ${statuses[def.locksSettersWith]?.adjective ?? def.locksSettersWith} hero can't set another field` });
  if (def.reversesSpeedOrder) rows.push({ label: 'Order', text: 'Slowest acts first within a priority bracket' });
  if (def.healPriorityBonus != null) {
    rows.push({ label: 'Priority', text: `${def.healPriorityBonus > 0 ? '+' : ''}${def.healPriorityBonus} on every healing move` });
  }
  if (def.healMultiplier != null) rows.push({ label: 'Healing', text: `×${def.healMultiplier} on every healing move, both sides` });
  if (def.statBonusEqualToStatusMagnitude) {
    const { statusId, stats } = def.statBonusEqualToStatusMagnitude;
    rows.push({
      label: 'Stats',
      text: `+${stats.map((s) => STAT_FULL_LABELS[s]).join(' & ')} equal to a hero’s own ${statuses[statusId]?.name ?? statusId}`,
    });
  }
  return rows;
}

/** The dossier's rows: only what the field does — the clock is the strip above them. */
export function fieldEffectFacts(def: FieldEffectDefinition): FieldEffectFact[] {
  return effectFacts(def);
}

/** The rules as one dim line, for the field row on a move card. */
export function fieldEffectFactsLine(def: FieldEffectDefinition): string {
  const rows = effectFacts(def);
  const core = rows.length > 0 ? rows.map((r) => r.text) : def.description ? [def.description] : [];
  return [...core, `${FIELD_EFFECT_DURATION_ROUNDS} rounds`].join(' · ');
}
