import type { MoveDefinition } from '../../engine/content';
import type { EquipmentDefinition } from '../../run/equipment';
import { moves } from '../../data/moves';
import { ItemMoveRow } from './ItemMoveRow';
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
  return `${move.name} (${move.type}${power ? `, ${power.word} ${power.value}` : ''}), Speed ${item.active.speed}, fills from ${item.active.charge} Mana`;
}

/** What an active item does: its move, as the fight draws it, and the Mana that fills it. */
export function ActiveItemFace({ item }: { item: EquipmentDefinition }) {
  const move = activeMoveOf(item);
  if (!move || !item.active) return null;
  return (
    <span className="active-item-face">
      <ItemMoveRow item={{ itemId: item.id, charge: item.active.charge, speed: item.active.speed }} move={move} />
      <span className="active-item-note">Free, beside the hero's move, once the hero spends {item.active.charge} Mana in a fight.</span>
    </span>
  );
}
