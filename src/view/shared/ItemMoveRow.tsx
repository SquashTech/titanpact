import type { CSSProperties } from 'react';
import type { MoveDefinition } from '../../engine/content';
import type { HealCaster } from '../../engine/heal/healPipeline';
import { ElementGlyph } from './elementIcons';
import { StatGlyph } from './statIcons';
import { MoveName, MoveStrip, MoveStub } from './MoveStrip';
import { healReadout, riderMagnitude, useLongPress } from './MoveTile';
import { ItemChargeRing } from '../combat/ItemCharge';
import { getTypeColorRgb } from '../combat/typeColors';
import { equipment } from '../../data/equipment';
import { RARITY_COLOR_VARS } from './EquipmentBox';
import '../combat/activeItems.css';

export interface ItemMoveSource {
  itemId: string;
  chargeCost: number;
  speed: number;
  /** The live meter; omitted off the field, where the coin is drawn full. */
  charge?: number;
}

/**
 * An item's move drawn as a move row: the item's coin where the Mana gem sits, its Speed beside the
 * name, and the row's power on the stub. A span off the field (inside a pickable card), a button in it.
 */
export function ItemMoveRow({
  item,
  move,
  caster,
  seats,
  selected,
  unusable,
  onClick,
  onLongPress,
}: {
  item: ItemMoveSource;
  move: MoveDefinition;
  caster?: HealCaster;
  seats?: readonly (number | null)[];
  selected?: boolean;
  unusable?: boolean;
  onClick?: () => void;
  onLongPress?: () => void;
}) {
  const longPress = useLongPress(onLongPress, onClick);
  const def = equipment[item.itemId];
  const charge = item.charge ?? item.chargeCost;
  const full = charge >= item.chargeCost;
  const heal = healReadout(move, caster);
  const value = move.kind === 'damage' ? move.basePower : heal?.value;
  const className = [
    'move-button',
    'has-stub',
    'item-move-row',
    full ? 'is-full' : 'is-charging',
    item.charge === undefined ? 'is-off-field' : '',
    selected ? 'selected' : '',
    unusable ? 'is-unusable' : '',
  ]
    .filter(Boolean)
    .join(' ');
  const body = (
    <>
      <span className="move-row-top">
        <ItemChargeRing item={{ itemId: item.itemId, moveId: move.id, chargeCost: item.chargeCost, speed: item.speed, charge }} className="item-cost-coin" />
        <span className="move-type-code" title={move.type}>
          <ElementGlyph type={move.type} />
        </span>
        <MoveName text={move.name}>{item.charge !== undefined && def && <span className="item-move-tag">{def.name}</span>}</MoveName>
        {item.charge !== undefined && !full && (
          <span className="item-move-charge" title={`${item.charge} of ${item.chargeCost} Mana spent`}>
            <StatGlyph stat="manaPool" tone="inherit" className="item-move-charge-glyph" />
            {item.charge}/{item.chargeCost}
          </span>
        )}
        <span className="item-move-speed" title={`Speed ${item.speed}`}>
          <StatGlyph stat="speed" tone="inherit" className="item-move-speed-glyph" />
          {item.speed}
        </span>
        <MoveStrip move={move} amountOf={(app) => riderMagnitude(move, app, caster)} live={{ seats }} />
      </span>
      <MoveStub move={move} value={value ?? undefined} seats={seats} />
    </>
  );
  const style = { '--move-type-rgb': getTypeColorRgb(move.type), '--rarity-color': def ? RARITY_COLOR_VARS[def.rarity] : 'var(--tier-common)' } as CSSProperties;
  if (!onClick && !onLongPress) {
    return (
      <span className={className} style={style}>
        {body}
      </span>
    );
  }
  return (
    <button type="button" className={className} style={style} data-sfx="none" aria-pressed={selected} {...longPress}>
      {body}
    </button>
  );
}
