import { useMemo, useRef, useState, type CSSProperties } from 'react';
import { rosterHeroes } from '../../data/content';
import { looks, PALETTE_BUFFS } from '../../data/looks';
import { equipment } from '../../data/equipment';
import { passives } from '../../data/passives';
import { boxJackpotAt, palettesLeft, type CampaignState, type PaletteOffer } from '../../run/campaign';
import { BOX_PRICE, boxPerFoe, buyBox, buyPalette, nextPaletteBuff, rerollPrice, rerollShop, wearLook } from '../../run/campaignShop';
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
import { PaletteBuff } from './PaletteBuff';
import { closeOnTap, TapToClose } from './TapToClose';
import keeper from '../../../art/heroes/doodles/nibbit.png';
import './shopTab.css';
import './palettes.css';

type Buff = (typeof PALETTE_BUFFS)[number];
type Open = { kind: 'palette'; offer: PaletteOffer } | { kind: 'bought'; offer: PaletteOffer; buff: Buff | null; was: number } | { kind: 'box' };

const SHELF_WIDTH = 3;
const sameOffer = (a: PaletteOffer, b: PaletteOffer) => a.heroId === b.heroId && a.lookId === b.lookId;
const paintOf = (lookId: string) => looks[lookId].card ?? looks[lookId].stops[2];

/** The market stall: Palettes for the player's own heroes, a new shelf each homecoming, and Essence Boxes always on the counter. */
export function ShopTab({ state, onChange }: { state: CampaignState; onChange: (next: CampaignState) => void }) {
  const [open, setOpen] = useState<Open | null>(null);
  const [spilled, setSpilled] = useState<Record<string, number> | null>(null);
  const stock = state.shop.stock;
  // The shelf as it was laid out: a sold Palette leaves its own place bare, and nothing slides over.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const laidOut = useMemo(() => stock, [state.shop.rotation]);
  const places = Math.ceil(laidOut.length / SHELF_WIDTH) * SHELF_WIDTH;
  const reroll = rerollPrice(state);
  const page = useRef<HTMLDivElement>(null);
  const purse = useRef<HTMLDivElement>(null);
  const entryOf = (heroId: string) => state.roster.find((e) => e.heroId === heroId)!;

  const buy = (offer: PaletteOffer) => {
    const buff = nextPaletteBuff(state, offer.heroId);
    const was = buff ? statOf(state, offer.heroId, buff.stat) : 0;
    const card = page.current?.querySelector(`[data-ware="${offer.heroId}:${offer.lookId}"]`);
    if (page.current && card) burst(page.current, pointIn(card, page.current), paintOf(offer.lookId));
    if (purse.current) squashPunch(purse.current, 0.5);
    playSfx('levelUp');
    onChange(buyPalette(state, offer));
    setOpen({ kind: 'bought', offer, buff, was });
  };
  const openBox = () => {
    const bought = buyBox(state);
    onChange(bought.state);
    setSpilled(bought.essence);
    setOpen(null);
  };

  return (
    <div className="cmp-stall" ref={page}>
      <header className="cmp-stall-head">
        <Awning />
        <img className="cmp-stall-keeper" src={keeper} alt="" draggable={false} />
        <h2 className="cmp-title cmp-stall-sign">Shop</h2>
        <div className="cmp-purse cmp-stall-purse" data-coach-keep>
          <div className="cmp-pill" ref={purse}>
            <img src={campaignIcon('paint')} alt="Paint" draggable={false} />
            {state.paint}
          </div>
        </div>
      </header>
      {places > 0 && (
        <section className="cmp-stall-group">
          <h3 className="cmp-stall-title">Palettes</h3>
          <div className="cmp-palettes">
            {Array.from({ length: places }, (_, i) => {
              const offer = laidOut[i] && stock.find((o) => sameOffer(o, laidOut[i]));
              if (!offer) return <span key={`gap${i}`} className="cmp-palette is-gap" />;
              const buff = nextPaletteBuff(state, offer.heroId);
              return (
                <button key={`${offer.heroId}:${offer.lookId}`} className="cmp-palette" data-ware={`${offer.heroId}:${offer.lookId}`} style={{ '--paint': paintOf(offer.lookId) } as CSSProperties} aria-label={`${looks[offer.lookId].name} for ${rosterHeroes[offer.heroId].name}`} onClick={() => setOpen({ kind: 'palette', offer })}>
                  <span className="cmp-palette-art">
                    <HeroPortrait heroId={offer.heroId} pathId={formIdFor(entryOf(offer.heroId))} className="cmp-palette-hero" look={offer.lookId} />
                    {buff && <PaletteBuff buff={buff} />}
                  </span>
                  <span className="cmp-palette-name">{looks[offer.lookId].name}</span>
                  <span className="cmp-palette-price">
                    <Price n={looks[offer.lookId].price} paint={state.paint} />
                  </span>
                </button>
              );
            })}
          </div>
          {palettesLeft(state).length > 0 && (
            <button
              className="cmp-stall-reroll"
              disabled={state.paint < reroll}
              onClick={() => {
                playSfx('card.flip');
                onChange(rerollShop(state));
              }}
            >
              <span>New stock</span>
              <Price n={reroll} paint={state.paint} />
            </button>
          )}
        </section>
      )}
      <section className="cmp-stall-group">
        <h3 className="cmp-stall-title">Essence Box</h3>
          <button className="cmp-stall-ware" data-ware="box" aria-label="Essence Box" onClick={() => setOpen({ kind: 'box' })}>
            <span className="cmp-stall-art">
              <img src={campaignIcon('essenceBox')} alt="" draggable={false} />
            </span>
            <span className="cmp-stall-plank">
              <Price n={BOX_PRICE} paint={state.paint} />
            </span>
          </button>
      </section>

      {open && (
        <div className="log-overlay cmp-item-picker-veil" onClick={closeOnTap(() => setOpen(null))}>
          <div className="cmp-item-picker" data-coach-keep>
            {open.kind === 'box' ? (
              <>
                <span className="cmp-item-card" style={{ '--item-band': '#b98cf0' } as CSSProperties}>
                  <span className="cmp-item-band" />
                  <span className="cmp-item-medal">
                    <img className="cmp-shop-icon" src={campaignIcon('essenceBox')} alt="" draggable={false} />
                  </span>
                  <span className="cmp-item-text">
                    <span className="cmp-item-name">Essence Box</span>
                    <span className="cmp-item-desc">Cracks open into essence of any element. Nobody knows which until it does.</span>
                  </span>
                </span>
                <BuyButton verb="Open" price={BOX_PRICE} paint={state.paint} onClick={openBox} />
              </>
            ) : (
              <>
                <div className="cmp-palette-pick" style={{ '--paint': paintOf(open.offer.lookId) } as CSSProperties}>
                  <span className="cmp-palette-art">
                    <HeroPortrait heroId={open.offer.heroId} pathId={formIdFor(entryOf(open.offer.heroId))} className="cmp-palette-hero" look={open.offer.lookId} />
                  </span>
                  <span className="cmp-palette-title">
                    {looks[open.offer.lookId].name} {rosterHeroes[open.offer.heroId].name}
                  </span>
                  {open.kind === 'palette' ? <Pledge state={state} heroId={open.offer.heroId} /> : open.buff && <Tick buff={open.buff} was={open.was} />}
                </div>
                {open.kind === 'palette' ? (
                  <BuyButton verb="Buy" price={looks[open.offer.lookId].price} paint={state.paint} onClick={() => buy(open.offer)} />
                ) : (
                  <PlateButton
                    className="cmp-shop-buy"
                    onClick={() => {
                      playSfx('equip');
                      onChange(wearLook(state, open.offer.heroId, open.offer.lookId));
                      setOpen(null);
                    }}
                  >
                    Wear it now
                  </PlateButton>
                )}
              </>
            )}
            <TapToClose />
          </div>
        </div>
      )}
      {spilled && <EssenceBoxOpen essence={spilled} jackpotAt={boxJackpotAt(boxPerFoe(state))} goLabel="Nice!" onDone={() => setSpilled(null)} />}
    </div>
  );
}

function statOf(state: CampaignState, heroId: string, stat: Buff['stat']): number {
  const entry = state.roster.find((e) => e.heroId === heroId)!;
  const hero = rosterHeroes[heroId];
  return hero.baseStats[stat] + (entryStatModifiers(entry, equipment, passives, entryPassiveCounts(entry, equipment, {}, innatePassiveIdsFor(hero, entry)))[stat] ?? 0);
}

/** What buying it does, said outright before the price is paid. */
function Pledge({ state, heroId }: { state: CampaignState; heroId: string }) {
  const buff = nextPaletteBuff(state, heroId);
  const name = rosterHeroes[heroId].name;
  if (!buff) return <p className="cmp-palette-line">{name} has every Palette boost already. This one is just for looks.</p>;
  return (
    <>
      <PaletteBuff buff={buff} />
      <p className="cmp-palette-line">{name} keeps this boost for good, whether the Palette is worn or not.</p>
    </>
  );
}

function Tick({ buff, was }: { buff: Buff; was: number }) {
  return (
    <span className="cmp-palette-tick">
      <span style={{ color: STAT_COLORS[buff.stat] }}>
        <StatGlyph stat={buff.stat} tone="inherit" />
      </span>
      {STAT_LABELS[buff.stat]} {was} → <b>{was + buff.amount}</b>
    </span>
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
