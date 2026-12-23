import { useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { equipment } from '../../data/equipment';
import type { EquipmentDefinition } from '../../run/equipment';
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
import { burst, pointIn, squashPunch } from '../shared/juice';
import keeper from '../../../art/heroes/doodles/nibbit.png';
import './shopTab.css';

const BOX = 'box';
const CANDY = 'candy';
const BOX_BAND = '#b98cf0';
const CANDY_BAND = '#f08cb4';
const SHELF_WIDTH = 3;
const SUPPLY_PRICES: Record<string, number> = { [BOX]: BOX_PRICE, [CANDY]: CANDY_PRICE };

/** The market stall: recruits for Bookmarks, then what coins buy, supplies on the counter and a rotating shelf of items. */
export function ShopTab({ state, onChange, onHire, closedTo }: { state: CampaignState; onChange: (next: CampaignState) => void; onHire: (heroId: string) => void; /** The first hire's one rule: not the starter's own element. */ closedTo?: string }) {
  const met = Object.entries(state.met).sort(([, a], [, b]) => b - a);
  const [chosen, setChosen] = useState<string | null>(null);
  const [opened, setOpened] = useState<Record<string, number> | null>(null);
  const stock = shopStock(state);
  // The shelf as it was laid out: a sold ware leaves its own place bare, and nothing slides over.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const laidOut = useMemo(() => stock, [state.shop.rotation]);
  const places = Math.max(SHELF_WIDTH, Math.ceil(laidOut.length / SHELF_WIDTH) * SHELF_WIDTH);
  const price = chosen ? (SUPPLY_PRICES[chosen] ?? ITEM_PRICE) : ITEM_PRICE;
  const afford = state.coins >= price;
  const reroll = rerollPrice(state);
  const item = chosen && !(chosen in SUPPLY_PRICES) ? equipment[chosen] : null;
  const page = useRef<HTMLDivElement>(null);
  const purse = useRef<HTMLDivElement>(null);
  const juiceSale = (id: string, band: string) => {
    const ware = page.current?.querySelector(`[data-ware="${id}"] .cmp-stall-art`);
    if (page.current && ware) {
      burst(page.current, pointIn(ware, page.current), band);
      squashPunch(ware);
    }
    if (purse.current) squashPunch(purse.current, 0.5);
  };
  const buy = () => {
    if (chosen === BOX) {
      const bought = buyBox(state);
      onChange(bought.state);
      setOpened(bought.essence);
    } else {
      playSfx('equip');
      juiceSale(chosen!, item ? itemBand(item) : CANDY_BAND);
      onChange(chosen === CANDY ? buyCandy(state) : buyItem(state, chosen!));
    }
    setChosen(null);
  };

  return (
    <div className="cmp-stall" ref={page}>
      <header className="cmp-stall-head">
        <Awning />
        <img className="cmp-stall-keeper" src={keeper} alt="" draggable={false} />
        <h2 className="cmp-title cmp-stall-sign">Shop</h2>
        <div className="cmp-purse cmp-stall-purse" data-coach-keep>
          {(met.length > 0 || state.bookmarks > 0) && (
            <div className="cmp-coins is-bookmark">
              <img src={campaignIcon('bookmark')} alt="Bookmarks" draggable={false} />
              {state.bookmarks}
            </div>
          )}
          <div className="cmp-coins" ref={purse}>
            <img src={campaignIcon('coins')} alt="" draggable={false} />
            {state.coins}
          </div>
        </div>
      </header>
      {met.length > 0 && (
        <section className="cmp-stall-group">
          <h3 className="cmp-stall-title">Recruits</h3>
          <div className="cmp-recruits">
            {met.map(([heroId, level]) => {
              const hero = rosterHeroes[heroId];
              const hire = hirePrice(state, heroId);
              const closed = hero.types[0] === closedTo;
              return (
                <div key={heroId} className={`cmp-recruit${closed ? ' is-closed' : ''}`} style={{ '--item-band': getTypeColor(hero.types[0]) } as CSSProperties}>
                  <HeroPortrait heroId={heroId} className="cmp-recruit-portrait" />
                  <span className="cmp-recruit-name">{hero.name}</span>
                  <span className="cmp-row-meta">
                    {hero.types.map((t) => (
                      <TypeBadge key={t} type={t} iconOnly />
                    ))}
                    <span className="cmp-level">Lv {level}</span>
                  </span>
                  <button className="cmp-hire" data-type={hero.types[0]} aria-label={`Hire ${hero.name}`} disabled={state.bookmarks < hire || closed} onClick={() => onHire(heroId)}>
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
        <section className="cmp-stall-group">
          <h3 className="cmp-stall-title">Counter</h3>
          <div className="cmp-stall-shelf is-counter">
            <Ware id={BOX} label="Essence Box" price={BOX_PRICE} coins={state.coins} onTap={setChosen}>
              <img src={campaignIcon('essenceBox')} alt="" draggable={false} />
            </Ware>
            <Ware id={CANDY} label="Exp. Candy" price={CANDY_PRICE} coins={state.coins} count={state.candy} onTap={setChosen}>
              <img src={campaignIcon('candy')} alt="" draggable={false} />
            </Ware>
          </div>
        </section>
      )}
      {shopItems(state).length > 0 && (
        <section className="cmp-stall-group">
          <h3 className="cmp-stall-title">Items</h3>
          <div className="cmp-stall-shelf">
            {Array.from({ length: places }, (_, i) => {
              const it = stock.includes(laidOut[i]) ? equipment[laidOut[i]] : undefined;
              return it ? (
                <Ware key={it.id} id={it.id} label={it.name} price={ITEM_PRICE} coins={state.coins} onTap={setChosen}>
                  <EquipmentIcon item={it} />
                </Ware>
              ) : (
                <span key={`gap${i}`} className="cmp-stall-ware">
                  <span className="cmp-stall-art" />
                  <span className="cmp-stall-plank" />
                </span>
              );
            })}
          </div>
          <button
            className="cmp-stall-reroll"
            disabled={state.coins < reroll}
            onClick={() => {
              playSfx('card.flip');
              onChange(rerollShop(state));
            }}
          >
            <span>New stock</span>
            <Coins n={reroll} coins={state.coins} />
          </button>
        </section>
      )}
      {chosen && (
        <div className="log-overlay cmp-item-picker-veil" onClick={closeOnTap(() => setChosen(null))}>
          <div className="cmp-item-picker" data-coach-keep>
            {item ? (
              <ItemCard item={item} />
            ) : chosen === BOX ? (
              <SupplyCard band={BOX_BAND} icon={campaignIcon('essenceBox')} name="Essence Box" desc="Cracks open into essence of any element. Nobody knows which until it does." />
            ) : (
              <SupplyCard band={CANDY_BAND} icon={campaignIcon('candy')} name="Exp. Candy" desc="Raises one hero a level, up to your highest hero's. Fed from a hero's sheet." />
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

function itemBand(item: EquipmentDefinition): string {
  return getTypeColor(item.requiresType ?? 'Light');
}

function Coins({ n, coins }: { n: number; coins: number }) {
  return (
    <span className={`cmp-stall-price${coins < n ? ' is-short' : ''}`}>
      <img src={campaignIcon('coins')} alt="" draggable={false} />
      {n}
    </span>
  );
}

/** One ware standing on its length of plank, the price on the plank's edge. */
function Ware({ id, label, price, coins, count, onTap, children }: { id: string; label: string; price: number; coins: number; count?: number; onTap: (id: string) => void; children: ReactNode }) {
  return (
    <button className="cmp-stall-ware" data-ware={id} aria-label={label} onClick={() => onTap(id)}>
      <span className="cmp-stall-art">
        {children}
        {count ? <span className="cmp-stall-count">{count}</span> : null}
      </span>
      <span className="cmp-stall-plank">
        <Coins n={price} coins={coins} />
      </span>
    </button>
  );
}

const STRIPES = 9;
const STRIPE = 394 / STRIPES;

function Awning() {
  return (
    <svg className="cmp-stall-awning" viewBox="0 0 394 66" aria-hidden="true">
      {Array.from({ length: STRIPES }, (_, i) => (
        <path key={i} d={`M${i * STRIPE} 0h${STRIPE}v44a${STRIPE / 2} 18 0 0 1 ${-STRIPE} 0Z`} fill={i % 2 ? '#fff8e8' : '#ef4f52'} stroke="#233041" strokeWidth="3" />
      ))}
      <rect width="394" height="9" fill="#fff" opacity="0.28" />
      <rect y="38" width="394" height="6" fill="#233041" opacity="0.14" />
    </svg>
  );
}
