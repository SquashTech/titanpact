import { useState, type CSSProperties } from 'react';
import { moves } from '../../data/moves';
import { rosterHeroes } from '../../data/content';
import { swapMove, type CampaignState } from '../../run/campaign';
import { levelOf } from '../../run/growth';
import { formIdFor, MOVE_CAP, rosterEntryTypes } from '../../run/progression';
import { playSfx } from '../../audio/sfx';
import { HeroPortrait } from '../shared/HeroPortrait';
import { MoveButtonReplica } from '../shared/MoveTile';
import { TypeBadge } from '../shared/TypeBadge';
import { MoveDetailCard } from '../combat/MoveDetailOverlay';
import { getTypeColor } from '../combat/typeColors';
import { casterOf, rosterOrder } from './EssenceTab';
import { closeOnTap, TapToClose } from './TapToClose';
import { campaignIcon } from './campaignIcons';
import './movesScreen.css';

/** An open slot, picked like a move. */
const OPEN = 'open';

/** A hero's battle moves over the others it knows: tap one, then the one it trades with. The Party and Essence tabs both open it. */
export function MovesScreen({ state, rosterId, picked = null, onChange, onStep, onParty, onLearn }: {
  state: CampaignState;
  rosterId: string;
  /** The move already in hand as the screen opens. */
  picked?: string | null;
  onChange: (next: CampaignState) => void;
  onStep: (rosterId: string) => void;
  onParty: () => void;
  onLearn: () => void;
}) {
  const [pick, setPick] = useState<string | null>(picked);
  const [read, setRead] = useState<string | null>(null);
  const order = rosterOrder(state);
  const at = order.findIndex((e) => e.rosterId === rosterId);
  const entry = order[at];
  const hero = rosterHeroes[entry.heroId];
  const types = rosterEntryTypes(hero, entry);
  const caster = casterOf(entry);
  const kit = entry.unlockedMoveIds;
  const spare = entry.spareMoveIds;

  const step = (by: number) => {
    playSfx('card.flip');
    onStep(order[(at + by + order.length) % order.length].rosterId);
  };
  const put = (outId: string | null, inId: string) => {
    playSfx('card.flip');
    onChange(swapMove(state, rosterId, outId, inId));
    setPick(null);
  };
  const tap = (id: string) => {
    if (pick && pick !== id) {
      const [a, b] = spare.includes(id) ? [pick, id] : [id, pick];
      if (spare.includes(b) && !spare.includes(a)) return put(a === OPEN ? null : a, b);
    }
    playSfx('ui.select');
    setPick(pick === id ? null : id);
  };
  const row = (id: string) => (
    <span key={id} className={`cmp-moves-row${pick === id ? ' is-picked' : ''}`}>
      <MoveButtonReplica move={moves[id]} caster={caster} onClick={() => tap(id)} onLongPress={() => setRead(id)} />
    </span>
  );

  return (
    <div className="cmp-screen cmp-moves" style={{ '--el': getTypeColor(types[0]) } as CSSProperties}>
      <header className="cmp-moves-head">
        {order.length > 1 && <button className="cmp-moves-step" aria-label="The hero before" onClick={() => step(-1)}>◀</button>}
        <div className="cmp-moves-who">
          <HeroPortrait heroId={entry.heroId} pathId={formIdFor(entry)} className="cmp-moves-hero" />
          <span className="cmp-moves-name">
            {types.map((t) => <TypeBadge key={t} type={t} iconOnly />)}
            {hero.name}
            <small>Lv {levelOf(entry)}</small>
          </span>
        </div>
        {order.length > 1 && <button className="cmp-moves-step" aria-label="The next hero" onClick={() => step(1)}>▶</button>}
      </header>
      <div className="cmp-moves-body">
        <section className={`cmp-moves-kit${pick && spare.includes(pick) ? ' is-choosing' : ''}`} aria-label="Battle moves">
          {kit.map(row)}
          {Array.from({ length: Math.max(0, MOVE_CAP - kit.length) }, (_, i) => (
            <button key={`open${i}`} className={`cmp-moves-open${pick === OPEN && i === 0 ? ' is-picked' : ''}`} aria-label="An open slot" onClick={() => tap(OPEN)} />
          ))}
        </section>
        {spare.length > 0 && (
          <>
            <h3 className="cmp-subtitle">Other moves</h3>
            <section className="cmp-moves-spare" aria-label="Other moves">{spare.map(row)}</section>
          </>
        )}
      </div>
      <footer className="cmp-moves-foot">
        <button className="cmp-go" onClick={onParty}>
          <i aria-hidden="true">◀</i>
          <img src={campaignIcon('tabParty')} alt="" draggable={false} />
          <span>
            <small>Back to</small>
            Party
          </span>
        </button>
        <button className="cmp-go is-learn" onClick={onLearn}>
          <img src={campaignIcon('tabEssence')} alt="" draggable={false} />
          <span>
            <small>Learn more in</small>
            Essence
          </span>
          <i aria-hidden="true">▶</i>
        </button>
      </footer>
      {read && (
        <div className="log-overlay" onClick={closeOnTap(() => setRead(null))}>
          <div className="log-panel move-popup-panel cmp-board-detail">
            <MoveDetailCard move={moves[read]} caster={caster} />
            <TapToClose />
          </div>
        </div>
      )}
    </div>
  );
}
