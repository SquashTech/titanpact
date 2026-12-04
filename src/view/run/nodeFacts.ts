// What a map node PAYS, as figures rather than as a sentence (2026-09-11, per user direction):
// the ledger the map's preview sheet prints. Every number is read off the constant the game rolls
// with, so the readout cannot say 25% where the roll says 60. Above it, one line of lore and no
// more (2026-10-13, per user direction): the rules live in How to Play, not on the sheet.

import { encountersBeforeRow, type MapNodeType } from '../../run/map';
import type { EquipmentRarity } from '../../run/equipment';
import { EQUIPMENT_DROP_CHANCE, LOOT_SOURCE, rarityWeightsFor } from '../../run/equipment';
import { ENCOUNTER_XP_MULTIPLIER, encounterXpForAct, encounterXpKind } from '../../run/growth';
import { mentorXpFor } from '../../run/mentor';
import { HALLWAY_SIZE, championLevel, enemyLevelFor, type EncounterNodeKind } from '../../run/difficulty';
import { SEAL_ACTS } from '../../run/state';
import { HOARD_CHOICES, HOARD_TAKE, TREASURE_CHOICES } from '../../run/treasure';
import { RECRUIT_TYPE_COUNT } from '../../run/recruitNode';
import { PACK_SPLIT } from '../../run/packs';
import { COPY_NODE_COPIES, FIGHT_COPIES } from '../../run/copies';

/** The mark at the head of a row — resolved to a glyph by the view. */
export type NodeFactGlyph =
  | 'xp'
  | 'scroll'
  | 'mana'
  | 'hp'
  | 'item'
  | 'banner'
  | 'move'
  | 'passive'
  | 'class'
  | 'enemy'
  | 'hero'
  | 'anvil'
  | 'enchant'
  | 'hidden';

export interface NodeFact {
  glyph: NodeFactGlyph;
  /** What the node fields against you, drawn apart from what it pays. */
  threat?: boolean;
  label: string;
  /** The figure. `null` is a lane this node does not pay; the dossier leaves the row out. */
  value: string | null;
  /** A few words beside the figure — how much, or on what. */
  note?: string;
  /** Who it goes to, drawn as the move strip's ally figures: one hero, or the whole team. */
  who?: 'one' | 'team';
}

export interface NodeDossier {
  /** One line, kept only where the figures cannot say what the node does or what it means. */
  about: string | null;
  facts: NodeFact[];
  /** Rarity odds for a node that hands out an item, already windowed to the act. Null where nothing drops. */
  odds: Record<EquipmentRarity, number> | null;
}

function range([min, max]: readonly [number, number]): string {
  return min === max ? `${min}` : `${min}–${max}`;
}

function percent(chance: number): string {
  return `${Math.round(chance * 100)}%`;
}

/** The lanes every fight is compared on, in one order, so Elite and Skirmish read as two columns of one table. */
function encounterFacts(type: EncounterNodeKind, actNumber: number, row?: number): NodeFact[] {
  const xp = Math.round(encounterXpForAct(actNumber) * ENCOUNTER_XP_MULTIPLIER[encounterXpKind(type)]);
  const level = enemyLevelFor(type, actNumber, row === undefined ? undefined : encountersBeforeRow(row));
  return [
    { glyph: 'enemy', label: 'Enemies', threat: true, value: `Lv ${level}`, note: type === 'boss' ? `Guardian Lv ${championLevel(level)}` : undefined },
    { glyph: 'xp', label: 'XP', value: `${xp}` },
  ];
}

/** A hallway tile: its level, and how many. */
function spawnFacts(type: 'fight' | 'battle', actNumber: number, row?: number): NodeFact[] {
  return encounterFacts(type, actNumber, row).map((fact) => (fact.label === 'Enemies' ? { ...fact, note: `× ${HALLWAY_SIZE}` } : fact));
}

export function nodeDossier(type: MapNodeType, actNumber: number, row?: number): NodeDossier {
  const odds = (kind: EncounterNodeKind | 'standard' | 'cache') =>
    rarityWeightsFor(actNumber, kind === 'standard' || kind === 'cache' ? kind : LOOT_SOURCE[kind]);

  switch (type) {
    case 'fight':
      return { about: null, facts: spawnFacts('fight', actNumber, row), odds: odds('fight') };
    case 'battle':
      return { about: null, facts: spawnFacts('battle', actNumber, row), odds: odds('battle') };
    case 'skirmish':
      return { about: null, facts: [...encounterFacts('skirmish', actNumber), { glyph: 'hero', label: 'Copies', value: `×${FIGHT_COPIES}`, note: 'of a hero beaten' }], odds: odds('skirmish') };
    case 'elite':
      return { about: null, facts: encounterFacts('elite', actNumber), odds: null };
    case 'boss':
      return {
        about: null,
        facts: [...encounterFacts('boss', actNumber), { glyph: 'item', label: 'Hoard', value: `${HOARD_TAKE} of ${HOARD_CHOICES}`, note: 'the rarest' }],
        odds: null,
      };
    case 'finale':
      return {
        about: 'The Titan’s Herald, and what watches from behind it.',
        facts: [{ glyph: 'enemy', label: 'The Herald', value: `Lv ${enemyLevelFor('finale', actNumber)}`, note: `${SEAL_ACTS} Doodles with it` }],
        odds: null,
      };
    case 'shop':
      return {
        about: 'The last stop before the Guardian. Spend your Pages.',
        facts: [],
        odds: null,
      };
    case 'equipmentReward':
    // Nodes cut with the seats, on an older save's map, open a Treasure.
    case 'scrollReward':
    case 'scribeReward':
    case 'manaWellReward':
    case 'forgeReward':
    case 'leyLineReward':
    case 'passiveReward':
      return { about: null, facts: [{ glyph: 'item', label: 'Item', value: `1 of ${TREASURE_CHOICES}` }], odds: odds('cache') };
    case 'restReward':
      return { about: null, facts: [{ glyph: 'hp', label: 'Heal', value: 'Everyone' }], odds: null };
    case 'copyReward':
      return { about: null, facts: [{ glyph: 'hero', label: 'Copies', value: `×${COPY_NODE_COPIES}`, note: 'one hero' }], odds: null };
    case 'recruitReward':
      return { about: null, facts: [{ glyph: 'hero', label: 'Recruit', value: `1 of ${RECRUIT_TYPE_COUNT}`, note: 'types' }], odds: null };
    case 'blessingReward':
      return { about: 'The Pactwarden shields a hero from a fatal blow.', facts: [{ glyph: 'hero', label: 'Blessing', value: '1', who: 'one' }], odds: null };
    case 'mentorReward':
      return {
        about: null,
        facts: [{ glyph: 'xp', label: 'XP', value: `+${mentorXpFor(actNumber).toLocaleString()}`, who: 'one' }],
        odds: null,
      };
    // An older save's patron seat or Academy opens as a pack (run/packs.ts).
    case 'patronSeat':
    case 'academyReward':
    case 'packReward':
      return { about: null, facts: [{ glyph: 'hero', label: 'Copies', value: `×${PACK_SPLIT.reduce((a, b) => a + b, 0)}`, note: `${PACK_SPLIT.length} heroes: ${PACK_SPLIT.map((n) => `×${n}`).join(' ')}` }], odds: null };
    case 'tutorReward':
      return { about: null, facts: [{ glyph: 'move', label: 'Move', value: 'Your pick', who: 'one' }], odds: null };
    case 'event':
      return { about: null, facts: [{ glyph: 'hidden', label: 'What', value: 'Unknown' }], odds: null };
  }
}

/** The ledger as one line, for an aria-label: `Skirmish — Gold 15–25, Item 60%`. */
export function nodeFactsLine(name: string, type: MapNodeType, actNumber: number): string {
  const parts = nodeDossier(type, actNumber)
    .facts.filter((fact) => fact.value !== null)
    .map((fact) => {
      const asides = [fact.who === 'one' ? 'one hero' : fact.who === 'team' ? 'whole team' : '', fact.note ?? ''].filter(Boolean);
      return `${fact.label} ${fact.value}${asides.length ? ` (${asides.join(', ')})` : ''}`;
    });
  return `${name} — ${parts.join(', ')}`;
}
