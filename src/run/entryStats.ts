// The single definition of a roster entry's flat stat/passive totals. Both
// buildCombatState.ts and the out-of-combat hero sheet read this; any new
// grant source belongs here, not in either caller.

import { rankStatModifiers } from './ranks';
import type { PassiveDefinition, PassiveId } from '../engine/content';
import type { StatModifiers } from '../engine/state';
import type { RosterEntry } from './state';
import type { EquipmentDefinition } from './equipment';
import { equipmentStatModifiers } from './equipment';
import { equipmentPassiveGrants, mergePassiveGrants, passiveStatModifiers } from './passives';
import { mergeStatMods } from './statMods';
import { curseStatDelta } from './curse';
import { gemStatModifiers } from './gems';
import { rosterHeroes } from '../data/content';
import { progressionTable } from '../data/progression';
import { matchedOffenseDelta } from './progression';

const pathsOf = (heroId: string) => (progressionTable.evolutions[heroId] ?? []).flatMap((node) => node.paths);

/** id -> stack count across equipment, Evolution, events, Class, team relics and the definition's own (HeroDefinition.passiveIds). */
export function entryPassiveCounts(
  entry: RosterEntry,
  equipmentLookup: Record<string, EquipmentDefinition>,
  teamPassiveGrants: Record<PassiveId, number> = {},
  innatePassiveIds: readonly PassiveId[] = []
): Record<PassiveId, number> {
  const innateGrants: Record<PassiveId, number> = {};
  for (const id of innatePassiveIds) innateGrants[id] = (innateGrants[id] ?? 0) + 1;
  const evolutionGrants: Record<PassiveId, number> = {};
  for (const id of entry.evolutionPassiveGrants) evolutionGrants[id] = (evolutionGrants[id] ?? 0) + 1;
  const eventGrants: Record<PassiveId, number> = {};
  for (const id of entry.bonusPassiveGrants) eventGrants[id] = (eventGrants[id] ?? 0) + 1;
  return mergePassiveGrants(
    innateGrants,
    equipmentPassiveGrants(entry.equipment, equipmentLookup),
    evolutionGrants,
    eventGrants,
    teamPassiveGrants
  );
}

/** Full flat delta over base stats. Takes the counts from `entryPassiveCounts` so callers needing both compute them once. */
export function entryStatModifiers(
  entry: RosterEntry,
  equipmentLookup: Record<string, EquipmentDefinition>,
  passiveDefs: Record<PassiveId, PassiveDefinition>,
  passiveCounts: Record<PassiveId, number>,
  teamStatModifiers: StatModifiers = {}
): StatModifiers {
  return mergeStatMods(
    equipmentStatModifiers(entry.equipment, equipmentLookup),
    curseStatDelta(rosterHeroes[entry.heroId], entry),
    entry.evolutionStatGrants,
    matchedOffenseDelta(rosterHeroes[entry.heroId], entry, pathsOf(entry.heroId)),
    entry.bonusStatGrants,
    entry.treeStatGrants ?? {},
    entry.paletteStatGrants ?? {},
    entry.treasureStatGrants ?? {},
    entry.growthStatGrants,
    gemStatModifiers(entry),
    rankStatModifiers(entry),
    teamStatModifiers,
    passiveStatModifiers(passiveCounts, passiveDefs)
  );
}

/** The relic slice alone (including relic-granted passives' stats), for the UI's "from relics" readout. */
export function relicStatContribution(
  teamStatModifiers: StatModifiers,
  teamPassiveGrants: Record<PassiveId, number>,
  passiveDefs: Record<PassiveId, PassiveDefinition>
): StatModifiers {
  const merged = mergeStatMods(teamStatModifiers, passiveStatModifiers(teamPassiveGrants, passiveDefs));
  const out: StatModifiers = {};
  for (const [key, amount] of Object.entries(merged)) {
    if (amount) out[key as keyof StatModifiers] = amount;
  }
  return out;
}
