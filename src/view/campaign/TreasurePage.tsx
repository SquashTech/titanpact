// Everything Tinker has made, can make and still lacks (docs/exploration.md §3): one page, opened from him or his stall.
import { useRef, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { playSfx } from '../../audio/sfx';
import type { StatKey } from '../../engine/content';
import { rosterHeroes } from '../../data/content';
import { CRAFTED_TREASURES, FOUND_TREASURES, materialName, type CraftedTreasure, type FoundTreasure, type TreasureBonus } from '../../data/treasures';
import type { CampaignState } from '../../run/campaign';
import { canMake, CRAFT_STEPS, madeSteps, makeTreasure, nextCost, sparePaint, tradeSpares, treasureBonus } from '../../run/treasures';
import { getTypeColor } from '../combat/typeColors';
import { burst, pointIn, squashPunch } from '../shared/juice';
import { overlayHost } from '../shared/overlayHost';
import { campaignIcon, materialIcon, treasureIcon } from './campaignIcons';
import { closeOnTap, TapToClose } from './TapToClose';
import './treasures.css';

const STAT_NAMES: Record<StatKey, string> = { hp: 'HP', attack: 'ATK', defense: 'DEF', intelligence: 'INT', wisdom: 'WIS', speed: 'SPD', manaPool: 'Mana', mpRegen: 'MP Regen' };

export function bonusWords({ stats = {}, healPower = 0, xpShare = 0 }: TreasureBonus): string[] {
  return [
    ...(Object.entries(stats) as [StatKey, number][]).map(([stat, n]) => `+${n} ${STAT_NAMES[stat]}`),
    ...(healPower ? [`+${healPower} healing`] : []),
    ...(xpShare ? [`+${Math.round(xpShare * 100)}% XP`] : []),
  ];
}

function Stock({ id, have, need }: { id: string; have: number; need: number }) {
  return (
    <span className={`trs-stock${have >= need ? ' is-full' : ''}`} role="img" aria-label={`${materialName(id)}, ${have} of ${need}`}>
      <i style={{ width: `${Math.min(100, (have / need) * 100)}%` }} />
      <img src={materialIcon(id)} alt="" draggable={false} />
      <b>
        {have}/{need}
      </b>
    </span>
  );
}

export function TreasurePage({ state, onChange, onClose }: { state: CampaignState; onChange: (next: CampaignState) => void; onClose: () => void }) {
  const { hoard } = state;
  const root = useRef<HTMLDivElement>(null);
  const known = (t: CraftedTreasure) => madeSteps(hoard, t.id) > 0 || hoard.materials[t.lead] !== undefined;
  const rank = (t: CraftedTreasure) => (canMake(hoard, t) ? 0 : madeSteps(hoard, t.id) < CRAFT_STEPS ? 1 : 2);
  // The order holds while the page is open, so a card made doesn't leave the finger.
  const order = useRef([...CRAFTED_TREASURES].filter(known).sort((a, b) => rank(a) - rank(b)).map((t) => t.id)).current;
  const crafted = order.map((id) => CRAFTED_TREASURES.find((t) => t.id === id)!);
  const found = FOUND_TREASURES.filter((t) => hoard.found.includes(t.id));
  const missing = [...CRAFTED_TREASURES.filter((t) => !order.includes(t.id)), ...FOUND_TREASURES.filter((t) => !hoard.found.includes(t.id))];
  const sums = bonusWords(treasureBonus(hoard));
  const spare = sparePaint(hoard);

  const make = (treasure: CraftedTreasure, key: HTMLElement) => {
    const art = key.closest('.trs-card')?.querySelector('.trs-art');
    playSfx('loot.slam');
    playSfx('loot.twinkle', { delay: 0.12 });
    onChange(makeTreasure(state, rosterHeroes, treasure.id));
    if (!art || !root.current) return;
    squashPunch(art, 0.9);
    burst(root.current, pointIn(art, root.current), '#ffc93f', 14);
  };

  return createPortal(
    <div ref={root} className="trs-veil" onClick={closeOnTap(onClose)}>
      <div className="trs-page" role="dialog" aria-label="Treasures">
        <h2 className="trs-head">Treasures</h2>
        {sums.length > 0 && (
          <div className="trs-sums">
            <span>All heroes</span>
            {sums.map((word) => (
              <b key={word}>{word}</b>
            ))}
          </div>
        )}
        <div className="trs-list">
          {crafted.map((t) => {
            const cost = nextCost(hoard, t);
            const steps = madeSteps(hoard, t.id);
            return (
              <div key={t.id} className={`trs-card${steps === 0 ? ' is-unmade' : ''}${canMake(hoard, t) ? ' is-ready' : ''}`}>
                <span className="trs-art">
                  <img src={treasureIcon(t.id)} alt="" draggable={false} />
                </span>
                <div className="trs-text">
                  <span className="trs-name">
                    {t.name}
                    <span className="trs-steps" role="img" aria-label={`${steps} of ${CRAFT_STEPS} made`}>
                      {Array.from({ length: CRAFT_STEPS }, (_, i) => (
                        <i key={i} className={i < steps ? 'is-made' : ''} />
                      ))}
                    </span>
                  </span>
                  <span className="trs-gain">{cost && steps > 0 && `${bonusWords(scaled(t.step, steps))[0].split(' ')[0]} → `}
                    {bonusWords(scaled(t.step, cost ? steps + 1 : steps)).join(', ')} to every hero</span>
                  {cost && (
                    <span className="trs-stocks">
                      {Object.entries(cost).map(([id, need]) => (
                        <Stock key={id} id={id} have={hoard.materials[id] ?? 0} need={need} />
                      ))}
                    </span>
                  )}
                  {canMake(hoard, t) && (
                    <button className="trs-make" onClick={(e) => make(t, e.currentTarget)}>
                      {steps === 0 ? 'Make' : 'Improve'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
          {found.map((t) => (
            <FoundCard key={t.id} treasure={t} />
          ))}
          {missing.length > 0 && (
            <div className="trs-missing">
              {missing.map((t) => (
                <span key={t.id} role="img" aria-label="A Treasure not found yet">
                  <img src={treasureIcon(t.id)} alt="" draggable={false} />
                </span>
              ))}
            </div>
          )}
          {spare > 0 && (
            <button
              className="trs-make is-trade"
              onClick={() => {
                playSfx('gold.coin');
                onChange(tradeSpares(state));
              }}
            >
              Trade spares for {spare}
              <img src={campaignIcon('paint')} alt="Paint" draggable={false} />
            </button>
          )}
        </div>
      </div>
      <TapToClose />
    </div>,
    overlayHost()
  );
}

const scaled = ({ stats = {}, healPower = 0, xpShare = 0 }: TreasureBonus, n: number): TreasureBonus => ({ stats: Object.fromEntries(Object.entries(stats).map(([k, v]) => [k, v! * n])), healPower: healPower * n, xpShare: xpShare * n });

export function FoundCard({ treasure }: { treasure: FoundTreasure }) {
  return (
    <div className="trs-card is-found" style={{ '--trs-plate': getTypeColor(treasure.element) } as CSSProperties}>
      <span className="trs-art">
        <img src={treasureIcon(treasure.id)} alt="" draggable={false} />
      </span>
      <div className="trs-text">
        <span className="trs-name">{treasure.name}</span>
        <span className="trs-gain">
          {bonusWords(treasure.bonus).join(', ')} to {treasure.element} heroes
        </span>
      </div>
    </div>
  );
}
