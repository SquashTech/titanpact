import { useState, type CSSProperties, type ReactNode } from 'react';
import { equipment } from '../../data/equipment';
import { ERASER_PRICE, erasersOnSale, type CampaignState } from '../../run/campaign';
import { buyEraser, buyItem, ITEM_PRICE, shopItems } from '../../run/campaignShop';
import { playSfx } from '../../audio/sfx';
import { EquipmentIcon } from '../shared/EquipmentBox';
import { PlateButton } from '../shared/PlateButton';
import { getTypeColor } from '../combat/typeColors';
import { campaignIcon } from './campaignIcons';
import { ItemCard } from './ItemSlot';

const ERASER = 'eraser';

/** What coins buy: supplies first, then the items of every dungeon cleared; a tapped one rises as its card to buy. */
export function ShopTab({ state, onChange }: { state: CampaignState; onChange: (next: CampaignState) => void }) {
  const [chosen, setChosen] = useState<string | null>(null);
  const items = shopItems(state).map((id) => equipment[id]).filter(Boolean);
  const price = chosen === ERASER ? ERASER_PRICE : ITEM_PRICE;
  const afford = state.coins >= price;
  const buy = () => {
    playSfx('equip');
    onChange(chosen === ERASER ? buyEraser(state) : buyItem(state, chosen!));
    setChosen(null);
  };
  const item = chosen && chosen !== ERASER ? equipment[chosen] : null;

  return (
    <div className="cmp-tab-page cmp-shop-page">
      <h2 className="cmp-title">Shop</h2>
      <div className="cmp-coins cmp-shop-coins" data-coach-keep>
        <img src={campaignIcon('coins')} alt="" draggable={false} />
        {state.coins}
      </div>
      {erasersOnSale(state) && (
        <section className="cmp-shop-group">
          <h3 className="cmp-items-head">Supplies</h3>
          <div className="cmp-shop-shelf">
            <Ware id={ERASER} price={ERASER_PRICE} coins={state.coins} band="#c9a87a" count={state.erasers} onTap={setChosen}>
              <img className="cmp-shop-icon" src={campaignIcon('eraser')} alt="" draggable={false} />
            </Ware>
          </div>
        </section>
      )}
      {items.length > 0 && (
        <section className="cmp-shop-group">
          <h3 className="cmp-items-head">Items</h3>
          <div className="cmp-shop-shelf">
            {items.map((it) => (
              <Ware key={it.id} id={it.id} price={ITEM_PRICE} coins={state.coins} band={getTypeColor(it.requiresType ?? 'Light')} onTap={setChosen}>
                <EquipmentIcon item={it} />
              </Ware>
            ))}
          </div>
        </section>
      )}
      {chosen && (
        <div className="log-overlay cmp-item-picker-veil" onClick={() => setChosen(null)}>
          <div className="cmp-item-picker" data-coach-keep onClick={(e) => e.stopPropagation()}>
            {item ? (
              <ItemCard item={item} />
            ) : (
              <span className="cmp-item-card" style={{ '--item-band': '#c9a87a' } as CSSProperties}>
                <span className="cmp-item-band" />
                <span className="cmp-item-medal">
                  <img className="cmp-shop-icon" src={campaignIcon('eraser')} alt="" draggable={false} />
                </span>
                <span className="cmp-item-text">
                  <span className="cmp-item-name">Eraser</span>
                  <span className="cmp-item-desc">Rubs out everything poured into one hero and gives the essence back.</span>
                </span>
              </span>
            )}
            <PlateButton className="cmp-shop-buy" disabled={!afford} onClick={buy}>
              {afford ? `Buy · ${price} coins` : 'Not enough coins'}
            </PlateButton>
            <button className="cmp-quiet-button" onClick={() => setChosen(null)}>
              Back
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Ware({ id, price, coins, band, count, onTap, children }: { id: string; price: number; coins: number; band: string; count?: number; onTap: (id: string) => void; children: ReactNode }) {
  return (
    <button className="cmp-shop-ware" data-ware={id} style={{ '--item-band': band } as CSSProperties} onClick={() => onTap(id)}>
      <span className="cmp-shop-medal">
        {children}
        {count ? <span className="cmp-shop-count">{count}</span> : null}
      </span>
      <span className={`cmp-shop-price${coins < price ? ' is-short' : ''}`}>
        <img src={campaignIcon('coins')} alt="" draggable={false} />
        {price}
      </span>
    </button>
  );
}
