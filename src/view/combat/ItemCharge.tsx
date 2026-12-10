import type { CSSProperties } from 'react';
import { equipment } from '../../data/equipment';
import { EquipmentIcon, RARITY_COLOR_VARS } from '../shared/EquipmentBox';
import { StatGlyph } from '../shared/statIcons';
import type { CombatItem } from '../../engine/state';
import type { EquipmentDefinition } from '../../run/equipment';
import { triggerPhrase } from '../shared/itemTriggerText';
import './activeItems.css';

/** An item as the console draws it: what fills it, and how full it is when on the field. */
export interface ItemChargeSource {
  itemId: string;
  charge: number;
  /** The trigger counts steps (hits, Burns), not Mana: the ring is drawn in that many segments. */
  steps?: true;
  /** What fills it, as the end of "fires on its own once the hero …". */
  fills?: string;
  /** Filled toward it this fight; omitted off the field, where only the cost is drawn. */
  filled?: number;
}

const stepped = (item: EquipmentDefinition['active']) =>
  item ? { fills: triggerPhrase(item.trigger), ...(item.trigger.stepsFrom ? {} : { steps: true as const }) } : {};

/** A live item's meter: filled of the trigger's count. */
export const meterOf = (item: CombatItem): ItemChargeSource => ({ itemId: item.itemId, charge: item.trigger.count, filled: item.filled, ...stepped(item) });

/** An item off the field: its trigger's count, drawn full. */
export const itemSourceOf = (def: EquipmentDefinition): ItemChargeSource => ({ itemId: def.id, charge: def.active?.trigger.count ?? 0, ...stepped(def.active) });

const RING_R = 11;
const RING_C = 2 * Math.PI * RING_R;
/** A step meter past this many segments reads as a smooth ring. */
const MAX_SEGMENTS = 8;
const SEGMENT_GAP = 2.4;

const filledOf = (item: ItemChargeSource) => Math.max(0, Math.min(item.charge, item.filled ?? 0));
const fractionOf = (item: ItemChargeSource) => (item.filled === undefined || item.charge <= 0 ? 1 : filledOf(item) / item.charge);
const isFull = (item: ItemChargeSource) => item.filled !== undefined && filledOf(item) >= item.charge;
const segmentsOf = (item: ItemChargeSource) => (item.steps && item.charge > 1 && item.charge <= MAX_SEGMENTS ? item.charge : 0);

/** What fills an item: a Mana drop and its figure, or a count of steps. */
export function ChargeCost({ item, className }: { item: ItemChargeSource; className?: string }) {
  const figure = item.filled === undefined ? item.charge : `${filledOf(item)}/${item.charge}`;
  return (
    <span className={['item-charge-cost', item.steps ? 'is-steps' : '', className].filter(Boolean).join(' ')}>
      {item.steps ? `×${item.charge}` : <StatGlyph stat="manaPool" className="item-charge-cost-glyph" />}
      {item.steps ? (item.filled === undefined ? null : ` ${filledOf(item)}/${item.charge}`) : figure}
    </span>
  );
}

/** A seat's item ringed by how full it is: one arc for Mana, a segment a step otherwise. `popping` is its firing beat. */
export function ItemChargeRing({ item, className, popping = false }: { item: ItemChargeSource; className?: string; popping?: boolean }) {
  const def = equipment[item.itemId];
  const full = item.filled === undefined || isFull(item);
  const segments = segmentsOf(item);
  const slice = segments ? RING_C / segments : 0;
  return (
    <span
      className={['item-charge-ring', full ? 'is-full' : '', segments ? 'is-stepped' : '', popping ? 'is-popping' : '', className].filter(Boolean).join(' ')}
      style={{ '--rarity-color': def ? RARITY_COLOR_VARS[def.rarity] : 'var(--tier-common)' } as CSSProperties}
      role="img"
      aria-label={full ? `${def?.name ?? 'Item'}, full` : `${def?.name ?? 'Item'}, ${filledOf(item)} of ${item.charge}`}
    >
      <svg className="item-charge-ring-svg" viewBox="0 0 26 26" aria-hidden="true" focusable="false">
        {segments ? (
          Array.from({ length: segments }, (_, i) => (
            <circle
              key={i}
              className={`item-charge-ring-step${i < filledOf(item) || item.filled === undefined ? ' is-lit' : ''}`}
              cx="13"
              cy="13"
              r={RING_R}
              strokeDasharray={`${slice - SEGMENT_GAP} ${RING_C - slice + SEGMENT_GAP}`}
              strokeDashoffset={-(i * slice + SEGMENT_GAP / 2)}
            />
          ))
        ) : (
          <>
            <circle className="item-charge-ring-track" cx="13" cy="13" r={RING_R} />
            <circle className="item-charge-ring-fill" cx="13" cy="13" r={RING_R} strokeDasharray={RING_C} strokeDashoffset={RING_C * (1 - fractionOf(item))} />
          </>
        )}
      </svg>
      <EquipmentIcon item={def ?? null} className="item-charge-ring-icon" />
      {popping && <span className="item-charge-ring-burst" aria-hidden="true" />}
    </span>
  );
}
