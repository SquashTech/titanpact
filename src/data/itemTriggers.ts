// The item triggers (docs/item-triggers.md §2), each a passive's trigger read for the holder.
// Counts are the catalog's to set; the table's first-pass figures are in the doc.

import type { ItemTrigger, MoveDefinition, StatKey, StatusId } from '../engine/content';

const self = { relativeTo: 'self' as const };
const dealt = { relativeTo: 'self' as const, subjectRole: 'source' as const };

export const spendsMana = (mana: number): ItemTrigger => ({ hook: 'MoveUsed', condition: self, count: mana, stepsFrom: 'manaSpent' });
export const landsHit = (category: MoveDefinition['category'], count: number): ItemTrigger => ({ hook: 'DamageDealt', condition: { ...dealt, eventFieldEquals: { category } }, count });
export const hitsBothFoes = (count: number): ItemTrigger => ({ hook: 'MoveUsed', condition: self, count, spread: true });
export const inflicts = (statusId: StatusId, count: number): ItemTrigger => ({ hook: 'StatusApplied', condition: { relativeTo: 'enemy', eventFieldEquals: { statusId } }, count, bySelf: true });
export const lowersFoe = (count: number, stat?: StatKey): ItemTrigger => ({ hook: 'StatChanged', condition: { relativeTo: 'enemy', eventFieldNegative: 'delta', ...(stat ? { eventFieldEquals: { stat } } : {}) }, count, bySelf: true });
export const raisesPartner = (count: number): ItemTrigger => ({ hook: 'StatChanged', condition: { relativeTo: 'ally', eventFieldPositive: 'delta' }, count, bySelf: true });
export const raisesOwn = (stat: StatKey, count: number): ItemTrigger => ({ hook: 'StatChanged', condition: { ...self, eventFieldPositive: 'delta', eventFieldEquals: { stat } }, count, bySelf: true });
export const heals = (count: number): ItemTrigger => ({ hook: 'Healed', condition: { ...dealt, eventFieldPositive: 'amount' }, count });
export const applies = (statusIds: readonly StatusId[], count: number): ItemTrigger => ({ hook: 'StatusApplied', condition: { relativeTo: 'self', subjectRole: 'source' }, count, statusIds });
export const takesHit = (count: number): ItemTrigger => ({ hook: 'DamageDealt', condition: { relativeTo: 'enemy', subjectRole: 'source', targetsOwner: true }, count });
export const switchesIn = (count: number): ItemTrigger => ({ hook: 'SwitchedIn', condition: self, count });
export const finishingBlow = (count: number): ItemTrigger => ({ hook: 'DamageDealt', condition: { ...dealt, finishingBlow: true }, count });
export const burnsItself = (count: number): ItemTrigger => ({ hook: 'StatusApplied', condition: self, count, bySelf: true, statusIds: ['Burn'] });
export const foeFalls = (count: number): ItemTrigger => ({ hook: 'Fainted', condition: { relativeTo: 'enemy' }, count });
