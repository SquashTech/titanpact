import { useMemo, useRef, useState, type CSSProperties } from 'react';
import { rosterHeroes } from '../../data/content';
import { STAT_ORDER, type StatKey } from '../../engine/content';
import { looks } from '../../data/looks';
import { equipment } from '../../data/equipment';
import { passives } from '../../data/passives';
import { boxJackpotAt, palettesLeft, type CampaignState, type PaletteOffer } from '../../run/campaign';
import { BOX_PRICE, boxPerFoe, buyBox, buyPalette, rerollPrice, rerollShop, wearLook } from '../../run/campaignShop';
import { entryPassiveCounts, entryStatModifiers } from '../../run/entryStats';
import { innatePassiveIdsFor } from '../../run/innate';
import { formIdFor } from '../../run/progression';
import { playSfx } from '../../audio/sfx';
import { HeroPortrait } from '../shared/HeroPortrait';
import { PlateButton } from '../shared/PlateButton';
import { STAT_COLORS, STAT_LABELS, StatGlyph } from '../shared/StatBars';
import { burst, pointIn, squashPunch } from '../shared/juice';
import { campaignIcon } from './campaignIcons';
import { EssenceBoxOpen } from './EssenceBoxOpen';
import { paletteStats } from './PaletteBuff';
import keeper from '../../../art/heroes/doodles/nibbit.png';
import './shopTab.css';

const BOX = 'box';
const BOX_PAINT = '#b98cf0';
const wareId = (offer: PaletteOffer) => `${offer.heroId}:${offer.lookId}`;
const paintOf = (lookId: string) => looks[lookId].card ?? looks[lookId].stops[2];
const inPaint = (paint: string) => ({ '--paint': paint }) as CSSProperties;

/** The market stall as a showroom: the ware tapped stands on the stage with what it does and its price; every ware is a tile under it. */
export function ShopTab({ state, onChange }: { state: CampaignState; onChange: (next: CampaignState) => void }) {
  const [spilled, setSpilled] = useState<Record<string, number> | null>(null);
  // The shelf as it was laid out: a Palette bought keeps its place until the shelf changes, to be worn from.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const laidOut = useMemo(() => state.shop.stock, [state.shop.rotation]);
  const [picked, setPicked] = useState<string | null>(null);
  const offer = picked === BOX ? undefined : laidOut.find((o) => wareId(o) === picked) ?? laidOut[0];
  const reroll = rerollPrice(state);
  const page = useRef<HTMLDivElement>(null);
  const purse = useRef<HTMLDivElement>(null);
  const nibbit = useRef<HTMLImageElement>(null);
  const pathOf = (heroId: string) => formIdFor(state.roster.find((e) => e.heroId === heroId)!);
  const owned = (o: PaletteOffer) => !!state.looks[o.heroId]?.includes(o.lookId);

  const pick = (id: string) => {
    playSfx('ui.tap');
    setPicked(id);
  };
  const paid = () => {
    if (purse.current) squashPunch(purse.current, 0.5);
    if (nibbit.current) squashPunch(nibbit.current, 0.8);
  };
  const buy = (o: PaletteOffer) => {
    const hero = page.current?.querySelector('.cmp-show-art');
    if (page.current && hero) {
      burst(page.current, pointIn(hero, page.current), paintOf(o.lookId), 14);
      squashPunch(hero, 0.6);
    }
    playSfx('levelUp');
    paid();
    setPicked(wareId(o));
    onChange(buyPalette(state, o));
  };
  const openBox = () => {
    const bought = buyBox(state);
    paid();
    onChange(bought.state);
    setSpilled(bought.essence);
  };

  return (
    <div className="cmp-stall" ref={page}>
      <section className="cmp-show" style={inPaint(offer ? paintOf(offer.lookId) : BOX_PAINT)}>
        <Awning />
        <h2 className="cmp-title cmp-stall-sign">Shop</h2>
        <div className="cmp-pill cmp-stall-purse" ref={purse} data-coach-keep>
          <img src={campaignIcon('paint')} alt="Paint" draggable={false} />
          {state.paint}
        </div>
        <div className="cmp-show-floor">
          <img ref={nibbit} className="cmp-stall-keeper" src={keeper} alt="" draggable={false} />
          <span key={offer ? wareId(offer) : BOX} className="cmp-show-art">
            {offer ? <HeroPortrait heroId={offer.heroId} pathId={pathOf(offer.heroId)} className="cmp-show-hero" look={offer.lookId} /> : <img className="cmp-show-hero is-box" src={campaignIcon('essenceBox')} alt="" draggable={false} />}
          </span>
        </div>
        {offer ? (
          <>
            <h3 className="cmp-show-name">
              {looks[offer.lookId].name} {rosterHeroes[offer.heroId].name}
            </h3>
            <Climb state={state} offer={offer} owned={owned(offer)} />
            <p className="cmp-show-line">{rosterHeroes[offer.heroId].name} keeps the boost for good, worn or not.</p>
            {!owned(offer) ? (
              <BuyButton verb="Buy" price={looks[offer.lookId].price} paint={state.paint} onClick={() => buy(offer)} />
            ) : state.wearing[offer.heroId] === offer.lookId ? (
              <PlateButton className="cmp-shop-buy" disabled onClick={() => undefined}>
                Wearing it
              </PlateButton>
            ) : (
              <PlateButton
                className="cmp-shop-buy"
                onClick={() => {
                  playSfx('equip');
                  onChange(wearLook(state, offer.heroId, offer.lookId));
                }}
              >
                Wear it now
              </PlateButton>
            )}
          </>
        ) : (
          <>
            <h3 className="cmp-show-name">Essence Box</h3>
            <p className="cmp-show-line">Cracks open into essence of any element. Nobody knows which until it does.</p>
            <BuyButton verb="Open" price={BOX_PRICE} paint={state.paint} onClick={openBox} />
          </>
        )}
      </section>
      <section className="cmp-wares">
        <button className={`cmp-ware${offer ? '' : ' is-on'}`} data-ware={BOX} aria-label="Essence Box" style={inPaint(BOX_PAINT)} onClick={() => pick(BOX)}>
          <span className="cmp-ware-art">
            <img src={campaignIcon('essenceBox')} alt="" draggable={false} />
          </span>
          <Price n={BOX_PRICE} paint={state.paint} />
        </button>
        {laidOut.map((o) => (
          <button key={wareId(o)} className={`cmp-ware is-palette${o === offer ? ' is-on' : ''}`} data-ware={wareId(o)} aria-label={`${looks[o.lookId].name} for ${rosterHeroes[o.heroId].name}`} style={inPaint(paintOf(o.lookId))} onClick={() => pick(wareId(o))}>
            <span className="cmp-ware-art">
              <HeroPortrait heroId={o.heroId} pathId={pathOf(o.heroId)} className="cmp-ware-hero" look={o.lookId} />
              <span className="cmp-ware-stats">
                {paletteStats(o.lookId).map(({ stat }) => (
                  <span key={stat} style={{ color: STAT_COLORS[stat] }}>
                    <StatGlyph stat={stat} tone="inherit" />
                  </span>
                ))}
              </span>
            </span>
            {owned(o) ? <span className="cmp-stall-price">✓</span> : <Price n={looks[o.lookId].price} paint={state.paint} />}
          </button>
        ))}
        {palettesLeft(state).length > 0 && (
          <button
            className="cmp-ware is-restock"
            data-ware="restock"
            disabled={state.paint < reroll}
            onClick={() => {
              playSfx('card.flip');
              paid();
              setPicked(null);
              onChange(rerollShop(state));
            }}
          >
            <span className="cmp-ware-art">
              New
              <br />
              stock
            </span>
            <Price n={reroll} paint={state.paint} />
          </button>
        )}
      </section>
      {spilled && <EssenceBoxOpen essence={spilled} jackpotAt={boxJackpotAt(boxPerFoe(state))} goLabel="Nice!" onDone={() => setSpilled(null)} />}
    </div>
  );
}

function statsOf(state: CampaignState, heroId: string): Record<StatKey, number> {
  const entry = state.roster.find((e) => e.heroId === heroId)!;
  const hero = rosterHeroes[heroId];
  const grants = entryStatModifiers(entry, equipment, passives, entryPassiveCounts(entry, equipment, {}, innatePassiveIdsFor(hero, entry)));
  return Object.fromEntries(STAT_ORDER.map((stat) => [stat, hero.baseStats[stat] + (grants[stat] ?? 0)])) as Record<StatKey, number>;
}

/** The hero's own stat before the Palette and after it. */
function Climb({ state, offer, owned }: { state: CampaignState; offer: PaletteOffer; owned: boolean }) {
  const now = statsOf(state, offer.heroId);
  return (
    <div className={`cmp-climb${owned ? ' is-owned' : ''}`}>
      {paletteStats(offer.lookId).map(({ stat, amount }) => (
        <span key={stat} className="cmp-climb-stat">
          <span className="cmp-climb-glyph" style={{ color: STAT_COLORS[stat] }}>
            <StatGlyph stat={stat} tone="inherit" />
          </span>
          {STAT_LABELS[stat]} {owned ? now[stat] - amount : now[stat]} → <b key={`${wareId(offer)}${owned}`}>{owned ? now[stat] : now[stat] + amount}</b>
        </span>
      ))}
    </div>
  );
}

function BuyButton({ verb, price, paint, onClick }: { verb: string; price: number; paint: number; onClick: () => void }) {
  return (
    <PlateButton className="cmp-shop-buy" disabled={paint < price} onClick={onClick}>
      {paint < price ? 'Not enough Paint' : `${verb} · ${price} Paint`}
    </PlateButton>
  );
}

function Price({ n, paint }: { n: number; paint: number }) {
  return (
    <span className={`cmp-stall-price${paint < n ? ' is-short' : ''}`}>
      <img src={campaignIcon('paint')} alt="" draggable={false} />
      {n}
    </span>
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
