import type { MoveDefinition } from '../../engine/content';
import type { EquipmentDefinition } from '../../run/equipment';
import { itemSourceOf } from '../combat/ItemCharge';
import { triggerPhrase } from './itemTriggerText';
import { moves } from '../../data/moves';
import { ItemMoveRow } from './ItemMoveRow';
import { ItemTriggerLine } from './ItemTriggerBadge';
import { ItemRecipe } from './ItemRecipe';
import '../combat/activeItems.css';

/** An active item's move as authored, or nothing for a stat or reactive piece. */
export function activeMoveOf(item: EquipmentDefinition | null | undefined): MoveDefinition | undefined {
  return item?.active ? moves[item.active.moveId] : undefined;
}

/** The figure a move leads with: its power, its heal, or its Shield. */
export function activePowerOf(move: MoveDefinition): { value: number; word: string } | null {
  if (move.kind === 'damage' && move.basePower) return { value: move.basePower, word: 'Power' };
  if (move.kind === 'heal' && move.healPower) return { value: move.healPower, word: 'Heal' };
  const apps = Array.isArray(move.statusApplication) ? move.statusApplication : move.statusApplication ? [move.statusApplication] : [];
  const shield = apps.find((a) => a.statusId === 'Shield');
  return shield?.magnitude ? { value: shield.magnitude, word: 'Shield' } : null;
}

/** One line for a tooltip or an aria-label. */
export function activeItemLine(item: EquipmentDefinition): string | null {
  const move = activeMoveOf(item);
  if (!move || !item.active) return null;
  const power = activePowerOf(move);
  return `${move.name} (${move.type}${power ? `, ${power.word} ${power.value}` : ''}), fires on its own once the hero ${triggerPhrase(item.active.trigger)}`;
}

/** What an active item does: what fills it, then its move. `recipe` draws it as one tappable chip, its rule written out a tap away. */
export function ActiveItemFace({ item, explained = false, recipe = false }: { item: EquipmentDefinition; explained?: boolean; recipe?: boolean }) {
  const move = activeMoveOf(item);
  if (!move || !item.active) return null;
  if (recipe) return <ItemRecipe item={item} />;
  return (
    <span className="active-item-face">
      <ItemTriggerLine trigger={item.active.trigger}>
        <ItemMoveRow item={itemSourceOf(item)} move={move} hideCost />
      </ItemTriggerLine>
      {explained && <span className="active-item-note">Fires on its own once the hero {triggerPhrase(item.active.trigger)}.</span>}
    </span>
  );
}
