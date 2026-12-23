// Field Effects (docs/field-effects.md): one global battlefield state at a time, flat 5 rounds.
// The engine reads the flags generically; `flavorType` is presentational only.
// Ids predate the display names (surgingMagic = Magical Surge, stasisBubble = Witching Hour).

import type { FieldEffectDefinition } from '../engine/content';

/** Withering Gaze's share a round: five rounds unanswered is a quarter of a hero. The dial the sim reads first — a tenth measured as the Eyes phase's whole margin (docs/titan-eyes.md §10.3). */
export const WITHERING_GAZE_FRACTION = 0.05;

export const fieldEffects: Record<string, FieldEffectDefinition> = {
  surgingMagic: {
    id: 'surgingMagic',
    name: 'Magical Surge',
    description: "Doubles every hero's MP Regen. A move that writes a Rune writes two.",
    flavorType: 'Arcane',
    mpRegenMultiplier: 2,
    addsStacks: { statusId: 'Rune', amount: 1 },
  },
  scorchedLand: {
    id: 'scorchedLand',
    name: 'Scorched Land',
    description: "Burn doesn't fade: it burns for 15% every round it lasts.",
    flavorType: 'Fire',
    holdsTimedStatusAtFirst: ['Burn'],
  },
  stasisBubble: {
    id: 'stasisBubble',
    name: 'Witching Hour',
    description: "When it runs out, midnight strikes and every Haunted hero is knocked out. Until then, Haunted heroes can't set another field.",
    flavorType: 'Spirit',
    strikesAtEnd: { statusId: 'Haunt', bossShare: 0.5 },
    locksSettersWith: 'Haunt',
  },
  sanctuary: {
    id: 'sanctuary',
    name: 'Sanctuary',
    description: 'Heals go first, and heal half again as much.',
    flavorType: 'Light',
    healPriorityBonus: 1,
    healMultiplier: 1.5,
  },
  verdantEarth: {
    id: 'verdantEarth',
    name: 'Verdant Earth',
    description: 'At the end of each round, a hero on the field with Renew gains ATK ▲ and INT ▲.',
    flavorType: 'Nature',
    raisesOnStatusHeal: { statusId: 'Renew', stats: ['attack', 'intelligence'], stages: 1 },
  },
  // docs/status-ladders-and-fields.md §3–5: a field that bends a status, a chart, or a stat read.
  bloodMoon: {
    id: 'bloodMoon',
    name: 'Blood Moon',
    description: 'Bleeding heroes can’t be healed, and a hit on a Bleeding hero heals the attacker a quarter of the damage dealt.',
    flavorType: 'Shadow',
    blocksHealingWhile: 'Bleed',
    lifestealAgainst: { statusId: 'Bleed', percent: 0.25 },
  },
  downpour: {
    id: 'downpour',
    name: 'Downpour',
    description: 'Hits on Frozen heroes deal 30% more damage.',
    flavorType: 'Water',
    damageTakenWhile: { statusId: 'Freeze', percent: 0.3 },
  },
  // The Titan's (docs/titan-eyes.md §10): set by the Eyes, never by a hero — no Herald, no rider,
  // no reader, so it is the one field with a single route. The fraction is the phase's clock and the
  // first-pass dial; the exemption is what makes it the Titan's rather than everyone's.
  witheringGaze: {
    id: 'witheringGaze',
    name: 'Spilled Ink',
    description: `Everyone on the field but the Inkmaster’s own Hands loses ${Math.round(WITHERING_GAZE_FRACTION * 100)}% of their max HP at the end of each round.`,
    flavorType: 'Ink',
    drainsPercentMaxHp: { fraction: WITHERING_GAZE_FRACTION, exemptTypes: ['Ink'] },
  },
};
