import type { CSSProperties, ReactNode } from 'react';
import { equipment } from '../../../src/data/equipment';
import { rosterHeroes } from '../../../src/data/content';
import { hirePrice, type CampaignState } from '../../../src/run/campaign';
import { BOX_PRICE, CANDY_PRICE, ITEM_PRICE, rerollPrice, shopStock } from '../../../src/run/campaignShop';
import { getTypeColor } from '../../../src/view/combat/typeColors';
import { EquipmentIcon } from '../../../src/view/shared/EquipmentBox';
import { HeroPortrait } from '../../../src/view/shared/HeroPortrait';
import { TypeBadge } from '../../../src/view/shared/TypeBadge';
import { campaignIcon } from '../../../src/view/campaign/campaignIcons';
import nibbit from '../../../art/heroes/doodles/nibbit.png';
import './looks.css';

const band = (c: string) => ({ '--band': c }) as CSSProperties;

function Awning() {
  const n = 9, w = 394 / n;
  return (
    <svg className="sl-awning" viewBox="0 0 394 66" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <path key={i} d={`M${i * w} 0H${(i + 1) * w}V44a${w / 2} 18 0 0 1 ${-w} 0Z`} fill={i % 2 ? 'var(--aw-b)' : 'var(--aw-a)'} stroke="#233041" strokeWidth="3" />
      ))}
      <rect width="394" height="9" fill="rgba(255,255,255,.28)" />
      <rect y="38" width="394" height="6" fill="rgba(35,48,65,.14)" />
    </svg>
  );
}

function Lanterns() {
  const at = [[30, 30], [108, 50], [197, 57], [286, 50], [364, 30]];
  return (
    <svg className="sl-lanterns" viewBox="0 0 394 100" aria-hidden="true">
      <path d="M-5 8Q197 88 399 8" fill="none" stroke="#141a33" strokeWidth="3" />
      {at.map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y - 6})`}>
          <circle r="30" cy="16" fill="#ffc85a" opacity=".2" />
          <rect x="-4" y="0" width="8" height="5" fill="#141a33" />
          <ellipse cy="17" rx="13" ry="14" fill={['#ff8a5c', '#ffd35c', '#ff6f7d', '#ffd35c', '#ff8a5c'][i]} stroke="#141a33" strokeWidth="3" />
          <ellipse cx="-4" cy="12" rx="3" ry="5" fill="#fff" opacity=".7" />
        </g>
      ))}
    </svg>
  );
}

function Price({ n, short, icon = 'coins' }: { n: number; short: boolean; icon?: 'coins' | 'bookmark' }) {
  return <span className={`sl-price${short ? ' is-short' : ''}`}><img src={campaignIcon(icon)} alt="" />{n}</span>;
}

function Ware({ color, price, coins, count, name, children }: { color: string; price: number; coins: number; count?: number; name?: string; children: ReactNode }) {
  return (
    <button className={`sl-ware${name ? ' has-name' : ''}`} style={band(color)}>
      <span className="sl-art">{children}{count ? <b className="sl-count">{count}</b> : null}</span>
      {name && <span className="sl-ware-name">{name}</span>}
      <Price n={price} short={coins < price} />
    </button>
  );
}

export function ShopLook({ look, state }: { look: 'a' | 'b' | 'c'; state: CampaignState }) {
  const met = Object.entries(state.met).sort(([, a], [, b]) => b - a);
  const items = shopStock(state).map((id) => equipment[id]).filter(Boolean);
  const reroll = rerollPrice(state);
  return (
    <div className={`sl sl-${look}`}>
      <header className="sl-head">
        {look === 'b' ? <Lanterns /> : <Awning />}
        {look !== 'c' && <img className="sl-keeper" src={nibbit} alt="" />}
        <h2 className="sl-sign">Shop</h2>
        <div className="sl-purse">
          <span className="cmp-coins"><img src={campaignIcon('bookmark')} alt="" />{state.bookmarks}</span>
          <span className="cmp-coins"><img src={campaignIcon('coins')} alt="" />{state.coins}</span>
        </div>
      </header>
      <div className="sl-body">
        <section className="sl-group is-recruits">
          <h3 className="sl-h">Recruits</h3>
          <div className="sl-grid">
            {met.map(([id, level]) => {
              const hero = rosterHeroes[id];
              return (
                <button key={id} className="sl-hero" style={band(getTypeColor(hero.types[0]))}>
                  <span className="sl-hero-art"><HeroPortrait heroId={id} className="sl-hero-img" /></span>
                  <span className="sl-hero-name">{hero.name}</span>
                  <span className="sl-hero-meta"><TypeBadge type={hero.types[0]} iconOnly />Lv {level}</span>
                  <Price n={hirePrice(state, id)} short={state.bookmarks < hirePrice(state, id)} icon="bookmark" />
                </button>
              );
            })}
          </div>
        </section>
        <section className="sl-group is-counter">
          <h3 className="sl-h">Counter</h3>
          <div className="sl-grid is-two">
            <Ware name="Essence Box" color="#b98cf0" price={BOX_PRICE} coins={state.coins}><img src={campaignIcon('essenceBox')} alt="" /></Ware>
            <Ware name="Exp. Candy" color="#f08cb4" price={CANDY_PRICE} coins={state.coins} count={state.candy}><img src={campaignIcon('candy')} alt="" /></Ware>
          </div>
        </section>
        <section className="sl-group is-items">
          <h3 className="sl-h">Items</h3>
          <div className="sl-grid">
            {items.map((it) => (
              <Ware key={it.id} color={getTypeColor(it.requiresType ?? 'Light')} price={ITEM_PRICE} coins={state.coins}><EquipmentIcon item={it} /></Ware>
            ))}
          </div>
          <button className="sl-reroll">New stock <Price n={reroll} short={state.coins < reroll} /></button>
        </section>
      </div>
    </div>
  );
}
