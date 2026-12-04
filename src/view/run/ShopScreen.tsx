import { useState, type CSSProperties } from 'react';
import { playSfx } from '../../audio/sfx';
import { rosterHeroes } from '../../data/content';
import { equipment } from '../../data/equipment';
import type { HeroDefinition } from '../../engine/content';
import { SHOP_COPIES } from '../../run/copies';
import { PACK_SPLIT } from '../../run/packs';
import { canAfford, rerollPrice, warePrice, type ShopStock, type ShopWare } from '../../run/shop';
import type { RosterEntry, RunState } from '../../run/state';
import { statScaleFor } from '../../run/statScale';
import { getTypeColor } from '../combat/typeColors';
import { ElementGlyph } from '../shared/elementIcons';
import { ItemPiece, RARITY_COLOR_VARS, RARITY_LABELS } from '../shared/EquipmentBox';
import { HeroPickCard } from '../shared/HeroPickCard';
import { ItemDetailOverlay } from '../shared/ItemDossier';
import { NodeMotes } from '../shared/NodeStage';
import { PlateButton } from '../shared/PlateButton';
import { asPages, copyCta, shownEntry } from './CopyScreens';
import { HeroPreviewOverlay } from './HeroPreviewOverlay';
import { RosterPeek } from './RosterPeek';
import './shop.css';

const SHOP_COLOR = '#7a5cff';

interface Props {
  run: RunState;
  stock: ShopStock;
  onBuy: (slot: number, ware: ShopWare) => void;
  onReroll: () => void;
  onLeave: () => void;
}

/** A page with its count: the purse, and every price on the shelf. */
export function PageCount({ count, className }: { count: number; className?: string }) {
  return (
    <span className={`shop-page-count${className ? ` ${className}` : ''}`}>
      <i className="shop-page-icon" aria-hidden="true" />
      {count}
    </span>
  );
}

/** The Shop (docs/pages.md §2): tap a ware to hold it up, then Buy. */
export function ShopScreen({ run, stock, onBuy, onReroll, onLeave }: Props) {
  const [selected, setSelected] = useState<number | null>(null);
  const [preview, setPreview] = useState<{ hero: HeroDefinition; entry: RosterEntry } | null>(null);
  const [inspecting, setInspecting] = useState<string | null>(null);
  const chosen = selected === null ? null : stock.wares[selected];
  const reroll = rerollPrice(stock.rerolls);

  function select(slot: number) {
    playSfx('ui.pick');
    setSelected((at) => (at === slot ? null : slot));
  }

  function buy() {
    if (selected === null || !chosen || !canAfford(run, warePrice(chosen))) return;
    setSelected(null);
    onBuy(selected, chosen);
  }

  const copies = stock.wares.map((ware, slot) => ({ ware, slot })).filter(({ ware, slot }) => ware?.kind === 'copy' || (ware === null && slot < 3));
  const rest = stock.wares.map((ware, slot) => ({ ware, slot })).filter(({ slot }) => !copies.some((c) => c.slot === slot));

  return (
    <div className="node-screen rite-screen shop-screen" style={{ '--rite-color': SHOP_COLOR } as CSSProperties}>
      <span className="node-sky" aria-hidden="true" />
      <NodeMotes count={8} />
      <RosterPeek run={run} />

      <header className="shop-head">
        <h2 className="shop-title">Shop</h2>
        <PageCount count={run.pages} className="shop-purse" />
      </header>

      <div className="shop-shelf is-heroes">
        {copies.map(({ ware, slot }) => {
          if (!ware || ware.kind !== 'copy') return <SoldSlot key={slot} tall />;
          const hero = rosterHeroes[ware.heroId];
          if (!hero) return <SoldSlot key={slot} tall />;
          const entry = shownEntry(run, hero, hero.moveIds);
          const { cta, merge } = copyCta(run, hero.id, SHOP_COPIES);
          const price = warePrice(ware);
          return (
            <div key={slot} className={`shop-ware${canAfford(run, price) ? '' : ' is-dear'}`}>
              <HeroPickCard
                hero={hero}
                entry={entry}
                cta={cta}
                copyGain={asPages(run, hero.id, SHOP_COPIES) ? 0 : SHOP_COPIES}
                copyCount={SHOP_COPIES}
                ctaClassName={merge ? 'is-merge' : undefined}
                className={merge ? 'is-merging' : undefined}
                selected={selected === slot}
                onActivate={() => select(slot)}
                onPreview={() => setPreview({ hero, entry })}
                ariaLabel={`${hero.name}, ${price} Pages`}
              />
              <PageCount count={price} className="shop-price" />
            </div>
          );
        })}
      </div>

      <div className="shop-shelf is-goods">
        {rest.map(({ ware, slot }) => {
          if (!ware) return <SoldSlot key={slot} />;
          const price = warePrice(ware);
          return (
            <div key={slot} className={`shop-ware${canAfford(run, price) ? '' : ' is-dear'}`}>
              <button type="button" className={`shop-good${selected === slot ? ' is-selected' : ''}`} onClick={() => select(slot)} data-sfx="none">
                <GoodFace ware={ware} onInspect={setInspecting} />
              </button>
              <PageCount count={price} className="shop-price" />
            </div>
          );
        })}
      </div>

      <div className="shop-actions">
        <button type="button" className={`shop-reroll${canAfford(run, reroll) ? '' : ' is-dear'}`} disabled={!canAfford(run, reroll)} onClick={onReroll}>
          Reroll
          <PageCount count={reroll} />
        </button>
        {chosen ? (
          <PlateButton className="shop-cta is-buy" disabled={!canAfford(run, warePrice(chosen))} onClick={buy}>
            Buy
          </PlateButton>
        ) : (
          <PlateButton className="shop-cta" onClick={onLeave}>
            Leave
          </PlateButton>
        )}
      </div>

      {preview && (
        <HeroPreviewOverlay hero={preview.hero} entry={preview.entry} equipmentLookup={equipment} relicIds={run.relics} scale={statScaleFor(run)} unowned={preview.entry.copies === 0} onClose={() => setPreview(null)} />
      )}
      {inspecting && <ItemDetailOverlay item={equipment[inspecting] ?? null} onClose={() => setInspecting(null)} />}
    </div>
  );
}

function SoldSlot({ tall }: { tall?: boolean }) {
  return <div className={`shop-sold${tall ? ' is-tall' : ''}`}>Sold</div>;
}

const PACK_NAMES: Record<'bookmark', string> = { bookmark: 'Roster Pack' };

/** What a pack deals: the copies, hero by hero (run/packs.ts PACK_SPLIT). */
function PackContents() {
  return (
    <span className="shop-good-sub shop-pack-split" aria-label={`${PACK_SPLIT.length} heroes: ${PACK_SPLIT.join(', ')} copies`}>
      {PACK_SPLIT.map((n, i) => (
        <b key={i}>×{n}</b>
      ))}
    </span>
  );
}

function GoodFace({ ware, onInspect }: { ware: ShopWare; onInspect: (itemId: string) => void }) {
  if (ware.kind === 'item') {
    const item = equipment[ware.itemId];
    if (!item) return null;
    return (
      <>
        <span className="shop-good-art" style={{ '--rarity-color': RARITY_COLOR_VARS[item.rarity] } as CSSProperties}>
          <ItemPiece item={item} />
        </span>
        <span className="shop-good-name">{item.name}</span>
        <span className="shop-good-sub" style={{ color: RARITY_COLOR_VARS[item.rarity] }}>
          {RARITY_LABELS[item.rarity]}
        </span>
        <span
          className="shop-good-info"
          role="button"
          aria-label={`About ${item.name}`}
          onClick={(e) => {
            e.stopPropagation();
            onInspect(item.id);
          }}
        >
          i
        </span>
      </>
    );
  }
  if (ware.kind === 'typePack') {
    return (
      <>
        <span className="shop-good-art shop-pack" style={{ '--pack-color': getTypeColor(ware.type) } as CSSProperties}>
          <ElementGlyph type={ware.type} className="shop-pack-glyph" />
        </span>
        <span className="shop-good-name">{ware.type} Pack</span>
        <PackContents />
      </>
    );
  }
  if (ware.kind === 'bookmark') {
    return (
      <>
        <span className="shop-good-art shop-pack is-roster" style={{ '--pack-color': SHOP_COLOR } as CSSProperties}>
          <i className="shop-pack-ribbon" aria-hidden="true" />
        </span>
        <span className="shop-good-name">{PACK_NAMES.bookmark}</span>
        <PackContents />
      </>
    );
  }
  return null;
}
