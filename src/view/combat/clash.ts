// What an action did, figure by figure: the console's cards (ClashPanel.tsx) read it off the beat that lands it.

import type { CombatEvent } from '../../engine/events';
import type { Beat, BeatPopup } from './buildBeats';

export type HitTone = 'hit' | 'crit' | 'super' | 'resist' | 'shield';

export interface ClashHit {
  amount: number;
  count: number;
  tone: HitTone;
  tag?: string;
}

export interface ClashCard {
  id: string;
  hit?: ClashHit;
  /** Everything else that landed there, in order. */
  marks: BeatPopup[];
  ko: boolean;
}

/** The most figures the console stands side by side. */
export const MAX_CLASH_CARDS = 4;

const HIT_CLASSES: ReadonlySet<string> = new Set(['popup-damage', 'popup-crit', 'popup-shield', 'popup-shield-broken', 'popup-haunt']);

const TAGS: Partial<Record<HitTone, string>> = { crit: 'Critical hit!', super: 'Super effective!', resist: 'Not very effective' };

function hitsIn(events: readonly CombatEvent[]): Map<string, ClashHit> {
  const hits = new Map<string, ClashHit>();
  for (const e of events) {
    if (e.type !== 'DamageDealt' || e.recoil || e.selfCost || e.retribution) continue;
    const absorbed = e.absorbed ?? 0;
    const tone: HitTone = e.amount === 0 && absorbed > 0 ? 'shield' : e.isCrit ? 'crit' : e.typeMult >= 2 ? 'super' : e.typeMult <= 0.5 ? 'resist' : 'hit';
    const held = hits.get(e.targetCombatantId);
    const loudest = held && ['crit', 'super'].includes(held.tone) ? held.tone : tone;
    hits.set(e.targetCombatantId, { amount: (held?.amount ?? 0) + e.amount + absorbed, count: (held?.count ?? 0) + 1, tone: loudest, tag: TAGS[loudest] });
  }
  return hits;
}

/** One card a figure: those aimed at first, in the order aimed, then anyone else it touched. */
export function clashCards(beat: Beat, aimedAt: readonly string[] = []): ClashCard[] {
  const closing = beat.events.some((e) => e.type === 'ManaRegenTicked');
  const hits = hitsIn(beat.events);
  const kos = new Set(beat.events.flatMap((e) => (e.type === 'Fainted' ? [e.combatantId] : [])));
  const ids = [...new Set([...aimedAt, ...hits.keys(), ...beat.popups.map((p) => p.combatantId), ...kos])];
  const cards = ids.map((id) => {
    const hit = hits.get(id);
    // Each blow's own popup is the card's number; only what came beside it is a mark.
    let blows = hit?.count ?? 0;
    const marks: BeatPopup[] = [];
    for (const popup of beat.popups) {
      if (popup.combatantId !== id) continue;
      if (blows > 0 && !popup.source && HIT_CLASSES.has(popup.className)) {
        blows--;
        continue;
      }
      if (!marks.some((m) => m.text === popup.text && m.source === popup.source && m.className === popup.className)) marks.push(popup);
    }
    return { id, ...(hit ? { hit } : {}), marks, ko: kos.has(id) };
  });
  if (!closing) return cards;
  // Everyone regains Mana at a round's end, and the bench HP; neither is worth a card beside something that happened.
  const told = cards.map((c) => ({ ...c, marks: c.marks.filter((m) => m.source || (m.className !== 'popup-mana' && !m.bench)) })).filter((c) => c.hit || c.ko || c.marks.length > 0);
  return told.length > 0 ? told : cards;
}
