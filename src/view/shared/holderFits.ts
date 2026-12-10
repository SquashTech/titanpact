import { moves } from '../../data/moves';
import type { HeroDefinition } from '../../engine/content';
import { moveForHero } from '../../engine/state';
import type { EquipmentDefinition } from '../../run/equipment';
import { activeItemFits } from '../../run/itemFit';
import type { RosterEntry } from '../../run/state';

/** Whether this hero's kit can fill the item and swing its payoff (docs/item-triggers.md §3). */
export function holderFits(hero: HeroDefinition, entry: RosterEntry, item: EquipmentDefinition | undefined): boolean {
  if (!item) return true;
  const kitIds = entry.unlockedMoveIds.length > 0 ? entry.unlockedMoveIds : hero.moveIds;
  const kit = kitIds.flatMap((id) => (moves[id] ? [moveForHero(moves[id], hero)] : []));
  return activeItemFits(item, kit, moves);
}
