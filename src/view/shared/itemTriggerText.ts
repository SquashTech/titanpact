import { statuses } from '../../data/statuses';
import type { ItemTrigger } from '../../engine/content';
import { STAT_FULL_LABELS } from './relicStacks';

const times = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const statusName = (id: string) => statuses[id]?.name ?? id;

/** What the holder does to fill an item, as the end of "fires on its own once the hero …". */
export function triggerPhrase(trigger: ItemTrigger): string {
  const { condition, count } = trigger;
  const wanted = condition.eventFieldEquals ?? {};
  if (trigger.stepsFrom === 'manaSpent') return `spends ${count} Mana`;
  if (trigger.spread) return `hits both foes ${times(count)}`;
  switch (trigger.hook) {
    case 'DamageDealt':
      if (condition.targetsOwner) return `is hit ${times(count)}`;
      if (condition.finishingBlow) return `knocks out ${plural(count, 'foe')}`;
      return `lands ${plural(count, wanted.category ? `${wanted.category} hit` : 'hit')}`;
    case 'StatusApplied':
      if (trigger.statusIds && condition.subjectRole !== 'source') return `${trigger.statusIds.map(statusName).join(' or ')}s itself ${times(count)}`;
      if (trigger.statusIds) return `applies ${trigger.statusIds.map(statusName).join(' or ')} ${times(count)}`;
      return `inflicts ${statusName(String(wanted.statusId))} ${times(count)}`;
    case 'StatChanged': {
      const stat = wanted.stat ? STAT_FULL_LABELS[wanted.stat as keyof typeof STAT_FULL_LABELS] : undefined;
      if (condition.eventFieldNegative) return `lowers a foe's ${stat ?? 'stats'} ${times(count)}`;
      if (condition.relativeTo === 'ally') return `raises a partner ${times(count)}`;
      return `raises its own ${stat ?? 'stats'} ${times(count)}`;
    }
    case 'Healed':
      return `heals ${times(count)}`;
    case 'Fainted':
      return `sees ${plural(count, 'foe')} fall`;
    case 'SwitchedIn':
      return `switches in ${times(count)}`;
    default:
      return `acts ${times(count)}`;
  }
}
