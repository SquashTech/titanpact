import type { CSSProperties } from 'react';
import type { MoveDefinition } from '../../engine/content';
import type { EquipmentDefinition } from '../../run/equipment';
import { moves } from '../../data/moves';
import { ElementGlyph } from './elementIcons';
import { StatGlyph } from './StatBars';
import { TARGET_MODE_LABELS, TargetFigures } from './MoveStrip';
import { moveEffectSummary } from './MoveTile';
import { getTypeColorRgb } from '../combat/typeColors';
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
  return `${move.name} (${move.type}${power ? `, ${power.word} ${power.value}` : ''}), Speed ${item.active.speed}, fills from ${item.active.chargeCost} Mana spent`;
}

/** What an active item does: its move, its power, its Speed and what fills it. */
export function ActiveItemFace({ item }: { item: EquipmentDefinition }) {
  const move = activeMoveOf(item);
  if (!move || !item.active) return null;
  const power = activePowerOf(move);
  const summary = moveEffectSummary(move);
  return (
    <span className="active-item-face" style={{ '--move-type-rgb': getTypeColorRgb(move.type) } as CSSProperties}>
      <span className="active-item-move">
        <ElementGlyph type={move.type} className="active-item-move-glyph" />
        <strong>{move.name}</strong>
        <span className="active-item-target">
          <TargetFigures target={move.target} small />
          {TARGET_MODE_LABELS[move.target]}
        </span>
      </span>
      {summary && <span className="active-item-effect">{summary}</span>}
      <span className="active-item-facts">
        {power && (
          <span className="active-item-fact">
            <strong>{power.value}</strong>
            <span>{power.word}</span>
          </span>
        )}
        <span className="active-item-fact">
          <strong>
            <StatGlyph stat="speed" tone="inherit" className="active-item-fact-glyph" />
            {item.active.speed}
          </strong>
          <span>Speed</span>
        </span>
        <span className="active-item-fact">
          <strong>
            <StatGlyph stat="manaPool" tone="inherit" className="active-item-fact-glyph" />
            {item.active.chargeCost}
          </strong>
          <span>Mana to fill</span>
        </span>
      </span>
    </span>
  );
}
