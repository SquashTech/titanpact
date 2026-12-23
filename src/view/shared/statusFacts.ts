// A status's rules as rows rather than as its sentence (2026-09-11, per user direction): what it
// does at the tick, how it decays, how a second application stacks, what a switch and a Cleanse
// do to it — each read off the definition fields the statusEngine runs on. Only what a field says
// is here; a rule that lives in prose alone (Freeze halving Speed) stays in the description.

import type { MoveTag, SetOff, StatDelta, StatusDefinition } from '../../engine/content';
import type { StatusDetonatedEvent } from '../../engine/events';
import { statuses } from '../../data/statuses';
import { STAT_LABELS } from './moveKind';

/** What a rider ADDS, as the player reads it: its number (Shield 45). */
export function statusAmountText(_statusId: string, amount: number): string {
  return `${amount}`;
}

/** What a hero HOLDS, as the player reads it: its number, or a timed status's rounds left. */
export function statusHeldText(statusId: string, amount: number): string {
  const def = statuses[statusId];
  if (def?.timed || def?.fixedDuration) return `${amount} ${amount === 1 ? 'round' : 'rounds'} left`;
  if (def?.rising) return `${amount}% next`;
  if (def?.stacksTo) return `${amount} of ${def.stacksTo}`;
  return `${amount}`;
}

/** A timed status's rounds as one line: `15% → 8% → 4%`, or `10% for 3 rounds` when every round is alike. */
export function timedText(timed: NonNullable<StatusDefinition['timed']>): string {
  const percents = timed.tickPercents;
  if (percents.every((p) => p === percents[0])) return `${percents[0]}% of max HP for ${percents.length} rounds`;
  return `${percents.map((p) => `${p}%`).join(' → ')} of max HP`;
}

export interface StatusFact {
  /** The row's register word. */
  label: string;
  text: string;
  /** The count this row speaks for, on a status that stacks. */
  stacks?: number;
}

/** `ATK INT ▼▼▼`: stats moving by the same steps share one set of arrows. */
export function stageText(stages: readonly StatDelta[]): string {
  const steps = [...new Set(stages.map((d) => d.stages))];
  return steps.map((n) => `${stages.filter((d) => d.stages === n).map((d) => STAT_LABELS[d.stat]).join(' ')} ${(n < 0 ? '▼' : '▲').repeat(Math.abs(n))}`).join(' ');
}

const percentList = (percents: readonly number[]) => percents.map((p) => `${p}%`).join(' / ');

/** What a move's set-off does, one line a kind: `Sets off 1 / 2 / 3 Runes for 10% / 25% / 45% of max HP`. */
export function setOffLines(setOff: SetOff): string[] {
  const def = statuses[setOff.statusId];
  const name = def?.name ?? setOff.statusId;
  const lines: string[] = [];
  const percents = setOff.burst === 'full' ? def?.burst?.percents : setOff.burst;
  if (percents) lines.push(`${percents.map((_, i) => i + 1).join(' / ')} ${name}s deal ${percentList(percents)} of max HP`);
  if (setOff.stages) lines.push(`Each ${name}: ${stageText(setOff.stages)}`);
  if (setOff.manaSteal) lines.push(`Each ${name}: takes ${setOff.manaSteal} Mana from the foe`);
  return lines;
}

/** "Floe's 3 Runes go off". */
export function setOffLead(event: Pick<StatusDetonatedEvent, 'statusId' | 'stacks'>, holderName: string): string {
  const name = statuses[event.statusId]?.name ?? event.statusId;
  const n = event.stacks ?? 1;
  return n > 1 ? `${holderName}'s ${n} ${name}s go off` : `${holderName}'s ${name} goes off`;
}

/** What the set-off did there: the damage, the steps, the Mana. */
export function setOffResult(event: Pick<StatusDetonatedEvent, 'amount' | 'stages' | 'manaStolen'>): string {
  const parts: string[] = [];
  if (event.amount > 0) parts.push(`${event.amount} damage`);
  if (event.stages?.length) parts.push(stageText(event.stages));
  if (event.manaStolen) parts.push(`${event.manaStolen} Mana taken`);
  return parts.join(', ') || 'nothing left to take';
}

/** The same, short enough for a move row's clause. */
export function setOffShort(setOff: SetOff): string {
  const percents = setOff.burst === 'full' ? statuses[setOff.statusId]?.burst?.percents : setOff.burst;
  const parts: string[] = [];
  if (percents) parts.push(`${percents.join('/')}%`);
  if (setOff.stages) parts.push(`${stageText(setOff.stages)} each`);
  if (setOff.manaSteal) parts.push(`+${setOff.manaSteal} MP each`);
  return parts.join(', ');
}

/** What an item's granted Force-style status adds, at its own magnitude: `+10 Base Power on every Fire move`. */
export function statusGrantText(def: StatusDefinition, magnitude: number | undefined): string {
  const n = magnitude != null ? `+${magnitude} ` : '';
  if (def.forceType) return `${n}Base Power on every ${def.forceType} move`;
  if (def.forceTag) return `${n}Base Power on every ${moveTagLabel(def.forceTag)}`;
  if (def.forceHeal) return `${n}Heal Power on every heal`;
  if (def.forceAllTypes) return `${n}Base Power on the next hit`;
  return def.description ?? '';
}

/** A move family as the player reads it: a Slice, an Arrow. */
export function moveTagLabel(tag: MoveTag): string {
  return tag === 'slice' ? 'Slice' : tag === 'arrow' ? 'Arrow' : 'guard';
}

function typeList(types: readonly string[]): string {
  return types.length <= 1 ? types.join('') : `${types.slice(0, -1).join(', ')} or ${types[types.length - 1]}`;
}

/** What the end-of-round tick does, if the status has one. */
function tickText(def: StatusDefinition): string | null {
  if (def.flatPercentOfMaxHp != null) return `Deals ${Math.round(def.flatPercentOfMaxHp * 100)}% of max HP`;
  if (def.shape === 'timer') return 'Counts down — at 0, deals its magnitude in % of max HP';
  if (!def.ticksAtEndOfRound) return null;
  if (def.rising) return `Deals ${def.rising.stepPercent}% of max HP, ${def.rising.stepPercent}% more each round, up to ${def.rising.capPercent}%`;
  if (def.fixedDuration) return null;
  if (def.pipeline === 'dot') return def.timed ? `Deals ${timedText(def.timed)}, then goes out` : 'Deals its magnitude';
  if (def.pipeline === 'hot') return def.timed ? `Heals ${timedText(def.timed)}` : 'Heals its magnitude';
  if (def.shape === 'duration') return 'Counts down one round';
  return null;
}

/** What the status does — the rows a dossier leads with. Empty for a control status, whose rule lives in its sentence. */
function effectFacts(def: StatusDefinition): StatusFact[] {
  const rows: StatusFact[] = [];
  const tick = tickText(def);
  if (tick) rows.push({ label: 'Each round', text: tick });
  if (def.shape === 'magnitude' && def.decay === 'halve') rows.push({ label: 'Then', text: 'Halves' });
  if (def.blocksIncomingMoves) rows.push({ label: 'Guard', text: 'Enemy moves aimed here turn away' });
  // The one thing a player has to learn once about a Shield: what goes through it (docs/shield.md §3.2).
  if (def.pipeline === 'shield') {
    rows.push({ label: 'Absorbs', text: 'Hits, before HP' });
    rows.push({ label: 'Goes through', text: 'Burn, Bleed and Poison' });
  }
  if (def.onShieldBroken) rows.push({ label: 'Broken', text: `The hit that breaks this hero's Shield ${def.onShieldBroken.statusId}s the striker — then spent` });
  if (def.redirectsSingleTargetEnemyMoves) rows.push({ label: 'Pull', text: 'Single-target enemy moves at either ally land here instead' });
  if (def.burst) {
    rows.push({ label: 'Alone', text: 'Does nothing until it is set off' });
    if (def.restSetsOffFor) rows.push({ label: 'Set off', text: `An enemy ${def.restSetsOffFor} hero Rests, or uses a move that sets them off its own way` });
    def.burst.percents.forEach((p, i) => rows.push({ label: `${i + 1} ${def.name}${i > 0 ? 's' : ''}`, text: `A Rest takes ${p}% of max HP`, stacks: i + 1 }));
    rows.push({ label: 'Bosses', text: def.burst.bossShare === 0.5 ? 'Lose half as much' : `Lose ${Math.round(def.burst.bossShare * 100)}% as much` });
  }
  if (def.actsLast) rows.push({ label: 'Turn', text: 'Moves after everyone else' });
  if (def.blocksRaises) rows.push({ label: 'Shield, raises', text: 'Gone, and it can gain neither' });
  if (def.spreadTriggerTypes) rows.push({ label: 'Spread', text: `A ${typeList(def.spreadTriggerTypes)} hit here also strikes the partner` });
  if (def.passesOnFaint) rows.push({ label: 'Passes on', text: 'When this hero falls, it passes to the partner' });
  if (def.forceType) rows.push({ label: 'Base Power', text: `+magnitude on every ${def.forceType} move` });
  if (def.forceAllTypes) rows.push({ label: 'Base Power', text: `+magnitude on the next hit, any type${def.consumedOnDamage ? ' — then spent' : ''}` });
  if (def.forceHeal) rows.push({ label: 'Heal Power', text: '+magnitude on every heal move, any type' });
  if (def.forceTag) rows.push({ label: 'Base Power', text: `+magnitude on every ${moveTagLabel(def.forceTag)}, any type` });
  return rows;
}

/** Whether the rows say what the status does; when they don't, the dossier shows its sentence. */
export function statusSaysItself(def: StatusDefinition): boolean {
  return effectFacts(def).length > 0;
}

/** The dossier's rows: what it does, then only the ways it ends early. */
export function statusFacts(def: StatusDefinition): StatusFact[] {
  const rows = effectFacts(def);
  if (def.timed) rows.push({ label: 'Lasts', text: `${def.timed.tickPercents.length} rounds` });
  if (def.fixedDuration) rows.push({ label: 'Lasts', text: 'This round and the next' });
  if (def.clearsAtEndOfRound) rows.push({ label: 'Ends', text: 'When this round ends' });
  if (def.clearsOnRest) rows.push({ label: 'Rest', text: 'Puts it out' });
  if (def.clearsOnSwitch) rows.push({ label: 'Switch', text: 'Clears it' });
  return rows;
}

/** The ledger as one dim line, for the rider row on a move card: `DoT · halves · switch clears`. */
export function statusFactsLine(def: StatusDefinition): string {
  const parts: string[] = [];
  const tick = tickText(def);
  if (tick) parts.push(tick.replace(/^Deals its magnitude$/, 'ticks its magnitude').replace(/^Heals its magnitude$/, 'heals its magnitude'));
  if (def.shape === 'magnitude' && def.decay === 'halve') parts.push('halves each round');
  if (def.blocksIncomingMoves) parts.push('turns enemy moves away');
  // What goes through a Shield is the status dossier's to say; the move card keeps the headline.
  if (def.pipeline === 'shield') parts.push('blocks hits');
  if (def.onShieldBroken) parts.push(`${def.onShieldBroken.statusId}s whoever breaks the Shield`);
  if (def.redirectsSingleTargetEnemyMoves) parts.push('pulls single-target enemy moves');
  if (def.stacksTo) parts.push(`stacks to ${def.stacksTo}`);
  if (def.burst && def.restSetsOffFor) parts.push(`does nothing until an ${def.restSetsOffFor} hero Rests or a move sets it off: ${percentList(def.burst.percents)} of max HP`);
  if (def.actsLast) parts.push('moves last');
  if (def.blocksRaises) parts.push('breaks Shield and raises, and blocks both');
  if (def.spreadTriggerTypes) parts.push(`${typeList(def.spreadTriggerTypes)} hits here spread to the partner`);
  if (def.passesOnFaint) parts.push('passes to the partner on a knockout');
  if (def.forceType) parts.push(`+Power on ${def.forceType} moves`);
  if (def.forceAllTypes) parts.push('+Power on the next hit');
  if (def.forceHeal) parts.push('+Heal Power on every heal');
  if (def.forceTag) parts.push(`+Power on every ${moveTagLabel(def.forceTag)}`);
  // A control status carries its rule in prose alone (Freeze, Daze), so the sentence stands in.
  if (parts.length === 0 && def.description) return def.description;
  if (def.clearsAtEndOfRound) parts.push('ends with the round');
  if (def.clearsOnRest) parts.push('Rest clears');
  if (def.clearsOnSwitch) parts.push('switch clears');
  return parts.join(' · ');
}
