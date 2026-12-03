// What a map node LOOKS like: its name, its colour, and how much weight it carries. What it PAYS
// is nodeFacts.ts, read off the run constants.
// Shared by the route the player picks from (MapRoute) and the screen around it (MapScreen).

import type { MapNodeType } from '../../run/map';

// Name carries recruitability (Doodles vs Skirmish); NODE_COLORS carries
// difficulty. The two channels are deliberately not redundant.
export const NODE_NAMES: Record<MapNodeType, string> = {
  fight: 'Doodles',
  skirmish: 'Hero Fight',
  battle: 'Doodles',
  elite: 'Skirmish',
  boss: 'Guardian',
  shop: 'Shop',
  equipmentReward: 'Equipment Cache',
  scrollReward: 'Gem Cache',
  passiveReward: 'Boon',
  blessingReward: "Pactwarden's Shrine",
  recruitReward: 'Recruit',
  copyReward: 'Two Copies',
  manaWellReward: 'Mana Well',
  forgeReward: 'Forge',
  leyLineReward: 'Attunement',
  restReward: 'Rest',
  mentorReward: 'Mentor',
  tutorReward: 'Tutor',
  scribeReward: 'The Lapidary',
  academyReward: 'The Academy',
  patronSeat: 'Patron',
  packReward: 'Pack',
  event: 'Event',
  finale: 'The Titan',
};

// The word under a tile on the map: one short plain name, read at a glance. NODE_NAMES stays the
// full name for the long-press dossier and the accessible label.
export const NODE_LABELS: Record<MapNodeType, string> = {
  fight: 'Fight',
  skirmish: 'Heroes',
  battle: 'Fight',
  elite: 'Elite',
  boss: 'Guardian',
  shop: 'Shop',
  equipmentReward: 'Items',
  scrollReward: 'Gems',
  passiveReward: 'Boon',
  blessingReward: 'Blessing',
  recruitReward: 'Recruit',
  copyReward: 'Copies',
  manaWellReward: 'Mana Well',
  forgeReward: 'Forge',
  leyLineReward: 'Attune',
  restReward: 'Rest',
  mentorReward: 'Mentor',
  tutorReward: 'Tutor',
  scribeReward: 'Gems',
  academyReward: 'Academy',
  patronSeat: 'Patron',
  packReward: 'Pack',
  event: 'Event',
  finale: 'The Titan',
};

// Stat-reward colours match StatBars' STAT_COLORS. `battle` stays `--ally`,
// not `--enemy`: two reds a shade apart on the Elite-or-Battle row was illegible.
export const NODE_COLORS: Record<MapNodeType, string> = {
  fight: 'var(--enemy)',
  skirmish: 'var(--ally)',
  battle: 'var(--ally)',
  elite: 'var(--crit)',
  boss: 'var(--accent)',
  shop: '#7a5cff',
  // A burnt copper beside the Forge's orange: same family (both are about what a hero can
  // carry), different silhouette tier, so they read as related rather than as each other.
  equipmentReward: 'var(--physical)',
  // Jewel rose: the two Gem nodes are one currency, and the count on the glyph tells them apart.
  scrollReward: '#ff7ab6',
  // Arcane violet, the hue the whole passive vocabulary already sits on (passiveIcons' fallback).
  passiveReward: 'var(--magical)',
  // The Blessing's own gold, the star every Blessed hero wears.
  blessingReward: 'var(--blessing)',
  // The contract counter's own blue (RunGlyph RESOURCE_COLORS): the tile reads as what it adds to.
  recruitReward: '#9bc9ff',
  copyReward: '#9bc9ff',
  // The MP gauge's own blue (RunGlyph RESOURCE_COLORS mpPotion): a Mana Well reads as the bar it deepens.
  manaWellReward: '#8fb4ff',
  // The HP bar's own green: a Rest reads as the bar it refills.
  restReward: 'var(--hp-high)',
  // The Guild Hall's hearth amber: the Forge is a smith's work, out on the road and free.
  forgeReward: '#ec9640',
  // Ember red, the Force chip's family colour (statusIcons FORCE): Attunement grants that chip.
  leyLineReward: '#e8643c',
  // Forge orange: the only node that hands out a permanent SLOT rather than a thing to put in one.
  mentorReward: 'var(--buff)',
  // The only cyan on the map — the Tutor is rare enough that it should never be mistaken at a
  // glance for the Mana Well beside it.
  tutorReward: '#48c9e8',
  // Jewel rose, the only pink on the map, so the Gems' row reads as its own thing.
  scribeReward: '#ff7ab6',
  // Laurel: the one olive-gold on the map, the wreath a school hands its graduates.
  academyReward: '#b8c95a',
  patronSeat: '#d8b46a',
  // The copy node's blue: a pack is copies, three at once.
  packReward: '#9bc9ff',
  event: 'var(--tier-common)',
  // The one node in a run that wears the mythic red: the Herald, and what looks down once it falls.
  finale: 'var(--tier-mythic)',
};

// How much weight a choice card carries — the Guardian is not a Boon.
export type NodeTier = 'reward' | 'encounter' | 'landmark' | 'ancient';

export const NODE_TIERS: Record<MapNodeType, NodeTier> = {
  fight: 'encounter',
  skirmish: 'encounter',
  battle: 'encounter',
  elite: 'encounter',
  boss: 'ancient',
  shop: 'landmark',
  equipmentReward: 'reward',
  scrollReward: 'reward',
  passiveReward: 'reward',
  blessingReward: 'reward',
  recruitReward: 'reward',
  copyReward: 'reward',
  manaWellReward: 'reward',
  forgeReward: 'reward',
  leyLineReward: 'reward',
  restReward: 'reward',
  mentorReward: 'reward',
  tutorReward: 'reward',
  scribeReward: 'reward',
  academyReward: 'reward',
  patronSeat: 'reward',
  packReward: 'reward',
  event: 'reward',
  finale: 'ancient',
};
