import { useState, type CSSProperties, type ReactNode } from 'react';
import { equipment } from '../../data/equipment';
import { boxJackpotAt, type CampaignState } from '../../run/campaign';
import { BOX_PRICE, CANDY_PRICE, shopOpen, boxPerFoe, buyBox, buyCandy, buyItem, ITEM_PRICE, rerollPrice, rerollShop, shopItems, shopStock } from '../../run/campaignShop';
import { playSfx } from '../../audio/sfx';
import { EquipmentIcon } from '../shared/EquipmentBox';
import { PlateButton } from '../shared/PlateButton';
import { getTypeColor } from '../combat/typeColors';
import { campaignIcon } from './campaignIcons';
import { ItemCard } from './ItemSlot';
import { rosterHeroes } from '../../data/content';
import { hirePrice } from '../../run/campaign';
import { HeroPortrait } from '../shared/HeroPortrait';
import { TypeBadge } from '../shared/TypeBadge';
import { EssenceBoxOpen } from './EssenceBoxOpen';
import { closeOnTap, TapToClose } from './TapToClose';

const BOX = 'box';
const CANDY = 'candy';
const SUPPLY_PRICES: Record<string, number> = { [BOX]: BOX_PRICE, [CANDY]: CANDY_PRICE };

/** The recruits, for Bookmarks; then what coins buy: an Essence Box and supplies on the counter, a rotating shelf of items behind them. */
export function ShopTab({ state, onChange, onHire, closedTo }: { state: CampaignState; onChange: (next: CampaignState) => void; onHire: (heroId: string) => void; /** The first hire's one rule: not the starter's own element. */ closedTo?: string }) {
  const met = Object.entries(state.met).sort(([, a], [, b]) => b - a);
  const [chosen, setChosen] = useState<string | null>(null);
  const [opened, setOpened] = useState<Record<string, number> | null>(null);
  const items = shopStock(state).map((id) => equipment[id]).filter(Boolean);
  const price = chosen ? (SUPPLY_PRICES[chosen] ?? ITEM_PRICE) : ITEM_PRICE;
  const afford = state.coins >= price;
  const reroll = rerollPrice(state);
  const buy = () => {
    if (chosen === BOX) {
      const bought = buyBox(state);
      onChange(bought.state);
      setOpened(bought.essence);
    } else {
      playSfx('equip');
      onChange(chosen === CANDY ? buyCandy(state) : buyItem(state, chosen!));
    }
    setChosen(null);
  };
  const item = chosen && !(chosen in SUPPLY_PRICES) ? equipment[chosen] : null;

  return (
    <div className="cmp-tab-page cmp-shop-page">
      <h2 className="cmp-title">Shop</h2>
      <div className="cmp-purse cmp-shop-coins" data-coach-keep>
        {(met.length > 0 || state.bookmarks > 0) && (
          <div className="cmp-coins is-bookmark">
            <img src={campaignIcon('bookmark')} alt="Bookmarks" draggable={false} />
            {state.bookmarks}
          </div>
        )}
        <div className="cmp-coins">
          <img src={campaignIcon('coins')} alt="" draggable={false} />
          {state.coins}
        </div>
      </div>
      {met.length > 0 && (
        <section className="cmp-shop-group">
          <h3 className="cmp-items-head">Recruits</h3>
          <div className="cmp-list">
            {met.map(([heroId, level]) => {
              const hero = rosterHeroes[heroId];
              const hire = hirePrice(state, heroId);
              return (
                <div key={heroId} className={`cmp-hero-row is-static${hero.types[0] === closedTo ? ' is-closed' : ''}`}>
                  <HeroPortrait heroId={heroId} className="cmp-row-portrait" />
                  <span className="cmp-row-body">
                    <span className="cmp-name">{hero.name}</span>
                    <span className="cmp-row-meta">
                      {hero.types.map((t) => (
                        <TypeBadge key={t} type={t} iconOnly />
                      ))}
                      <span className="cmp-level">Lv {level}</span>
                    </span>
                  </span>
                  <button className="cmp-hire" data-type={hero.types[0]} disabled={state.bookmarks < hire || hero.types[0] === closedTo} onClick={() => onHire(heroId)}>
                    <img src={campaignIcon('bookmark')} alt="Bookmarks" draggable={false} />
                    {hire}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}
      {shopOpen(state) && (
      <section className="cmp-shop-group">
        <h3 className="cmp-items-head">Counter</h3>
        <div className="cmp-shop-shelf">
          <Ware id={BOX} price={BOX_PRICE} coins={state.coins} band="#b98cf0" onTap={setChosen}>
            <img className="cmp-shop-icon cmp-shop-box" src={campaignIcon('essenceBox')} alt="" draggable={false} />
          </Ware>
          <Ware id={CANDY} price={CANDY_PRICE} coins={state.coins} band="#f08cb4" count={state.candy} onTap={setChosen}>
            <img className="cmp-shop-icon" src={campaignIcon('candy')} alt="" draggable={false} />
          </Ware>
        </div>
      </section>
      )}
      {shopItems(state).length > 0 && (
        <section className="cmp-shop-group">
          <h3 className="cmp-items-head">Items</h3>
          <div className="cmp-shop-shelf">
            {items.map((it) => (
              <Ware key={it.id} id={it.id} price={ITEM_PRICE} coins={state.coins} band={getTypeColor(it.requiresType ?? 'Light')} onTap={setChosen}>
                <EquipmentIcon item={it} />
              </Ware>
            ))}
          </div>
          <button
            className="cmp-shop-reroll"
            disabled={state.coins < reroll}
            onClick={() => {
              playSfx('card.flip');
              onChange(rerollShop(state));
            }}
          >
            <span>New stock</span>
            <span className={`cmp-shop-price${state.coins < reroll ? ' is-short' : ''}`}>
              <img src={campaignIcon('coins')} alt="" draggable={false} />
              {reroll}
            </span>
          </button>
        </section>
      )}
      {chosen && (
        <div className="log-overlay cmp-item-picker-veil" onClick={closeOnTap(() => setChosen(null))}>
          <div className="cmp-item-picker" data-coach-keep>
            {item ? (
              <ItemCard item={item} />
            ) : chosen === BOX ? (
              <SupplyCard band="#b98cf0" icon={campaignIcon('essenceBox')} name="Essence Box" desc="Cracks open into essence of any element. Nobody knows which until it does." />
            ) : (
              <SupplyCard band="#f08cb4" icon={campaignIcon('candy')} name="Exp. Candy" desc="Raises one hero a level, up to your highest hero's. Fed from a hero's sheet." />
            )}
            <PlateButton className="cmp-shop-buy" disabled={!afford} onClick={buy}>
              {afford ? `${chosen === BOX ? 'Open' : 'Buy'} · ${price} coins` : 'Not enough coins'}
            </PlateButton>
            <TapToClose />
          </div>
        </div>
      )}
      {opened && <EssenceBoxOpen essence={opened} jackpotAt={boxJackpotAt(boxPerFoe(state))} goLabel="Nice!" onDone={() => setOpened(null)} />}
    </div>
  );
}

function SupplyCard({ band, icon, name, desc }: { band: string; icon: string; name: string; desc: string }) {
  return (
    <span className="cmp-item-card" style={{ '--item-band': band } as CSSProperties}>
      <span className="cmp-item-band" />
      <span className="cmp-item-medal">
        <img className="cmp-shop-icon" src={icon} alt="" draggable={false} />
      </span>
      <span className="cmp-item-text">
        <span className="cmp-item-name">{name}</span>
        <span className="cmp-item-desc">{desc}</span>
      </span>
    </span>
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
