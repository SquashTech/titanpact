// Which of an item's grants a hero leans on (docs/gear-absorption.md §2 "Fit chips"), and whether its
// kit can fill an item's trigger (docs/item-triggers.md §3). Pure: callers pass the kit resolved for its typing.

import { statusApplicationsOf, type ItemTrigger, type MoveDefinition, type StatKey, type StatusDefinition, type StatusId, type TargetMode } from '../engine/content';
import type { EquipmentDefinition } from './equipment';

export type ItemFitChip = { kind: 'stat'; stat: StatKey; lit: boolean } | { kind: 'force'; statusId: StatusId; lit: boolean };

const RANKED: readonly StatKey[] = ['attack', 'defense', 'intelligence', 'wisdom'];

const isHit = (move: MoveDefinition) => move.kind === 'damage';
const isHeal = (move: MoveDefinition) => move.kind === 'heal' || !!move.healPower;
const castsShield = (move: MoveDefinition) => statusApplicationsOf(move).some((rider) => rider.statusId === 'Shield');

function kitReads(stat: StatKey, kit: readonly MoveDefinition[]): boolean {
  switch (stat) {
    case 'attack': return kit.some((m) => isHit(m) && m.category === 'physical');
    case 'intelligence': return kit.some((m) => isHit(m) && m.category === 'magical');
    case 'wisdom': return kit.some(isHeal);
    case 'defense': return kit.some(castsShield);
    default: return false;
  }
}

/** Ties included: a hero whose second stat is shared lights both. */
function topTwo(stats: Record<StatKey, number>): Set<StatKey> {
  const second = RANKED.map((stat) => stats[stat]).sort((a, b) => b - a)[1];
  return new Set(RANKED.filter((stat) => stats[stat] >= second));
}

function forceFits(def: StatusDefinition | undefined, kit: readonly MoveDefinition[]): boolean {
  if (!def) return false;
  if (def.forceHeal) return kit.some(isHeal);
  return kit.some((m) => isHit(m) && (!!def.forceAllTypes || def.forceType === m.type || (def.forceTag !== undefined && !!m.tags?.includes(def.forceTag))));
}

export function itemFitChips(
  item: EquipmentDefinition,
  stats: Record<StatKey, number>,
  kit: readonly MoveDefinition[],
  statusDefs: Record<StatusId, StatusDefinition>
): ItemFitChip[] {
  const top = topTwo(stats);
  const chips: ItemFitChip[] = [];
  for (const [stat, amount] of Object.entries(item.statGrants) as [StatKey, number][]) {
    if (!amount || amount < 0) continue;
    chips.push({ kind: 'stat', stat, lit: !RANKED.includes(stat) || top.has(stat) || kitReads(stat, kit) });
  }
  for (const { statusId } of item.grantsStatusIds ?? []) chips.push({ kind: 'force', statusId, lit: forceFits(statusDefs[statusId], kit) });
  return chips;
}

type Party = 'enemy' | 'ally' | 'self';

const MODE_REACHES: Record<TargetMode, readonly Party[]> = {
  singleEnemy: ['enemy'],
  bothEnemies: ['enemy'],
  randomEnemy: ['enemy'],
  allOthers: ['enemy', 'ally'],
  singleAlly: ['ally', 'self'],
  bothAllies: ['ally', 'self'],
  randomAlly: ['ally', 'self'],
  self: ['self'],
};

function landsOn(move: MoveDefinition, where: 'moveTarget' | 'self' | 'bothAllies' | 'randomAlly' | 'randomEnemy'): readonly Party[] {
  if (where === 'moveTarget') return MODE_REACHES[move.target];
  return where === 'randomEnemy' ? ['enemy'] : where === 'self' ? ['self'] : ['ally', 'self'];
}

const isSpread = (move: MoveDefinition) => move.target === 'bothEnemies' || move.target === 'allOthers';

/** Can any move of the kit do what fills this trigger? Read off the kit alone, so a passive that applies a status does not count. */
export function kitFillsTrigger(trigger: ItemTrigger, kit: readonly MoveDefinition[]): boolean {
  const { condition } = trigger;
  const wanted = condition.eventFieldEquals ?? {};
  if (trigger.stepsFrom === 'manaSpent') return kit.some((m) => m.manaCost > 0);
  if (trigger.spread) return kit.some(isSpread);
  switch (trigger.hook) {
    case 'DamageDealt':
      if (condition.targetsOwner) return true;
      return kit.some((m) => isHit(m) && (!wanted.category || m.category === wanted.category));
    case 'StatusApplied': {
      // A target-role condition reads where the rider lands: a foe it Burns, or itself.
      const lands = (m: MoveDefinition, where: Parameters<typeof landsOn>[1]) =>
        !trigger.bySelf || condition.subjectRole === 'source' || landsOn(m, where).includes(condition.relativeTo);
      return kit.some((m) =>
        statusApplicationsOf(m).some((rider) =>
          (trigger.statusIds ? trigger.statusIds.includes(rider.statusId) : rider.statusId === wanted.statusId) && lands(m, rider.target)
        )
      );
    }
    case 'StatChanged': {
      const lower = condition.eventFieldNegative !== undefined;
      return kit.some((m) =>
        (m.statDeltas ?? []).some(
          (d) => (lower ? d.stages < 0 : d.stages > 0) && (!wanted.stat || d.stat === wanted.stat) && landsOn(m, m.statDeltaTarget ?? 'moveTarget').includes(condition.relativeTo)
        )
      );
    }
    case 'Healed':
      return kit.some((m) => isHeal(m) || !!m.drainPercent);
    default:
      return true;
  }
}

/**
 * An item's fit for one hero (docs/item-triggers.md §3): its kit can fill the trigger, and a payoff
 * that hits swings with a hand the kit already swings. A reactive or stat item always fits.
 */
export function activeItemFits(item: EquipmentDefinition, kit: readonly MoveDefinition[], moves: Record<string, MoveDefinition>): boolean {
  if (!item.active) return true;
  const payoff = moves[item.active.moveId];
  const handFits = !payoff || !isHit(payoff) || kit.some((m) => isHit(m) && m.category === payoff.category);
  return handFits && kitFillsTrigger(item.active.trigger, kit);
}
