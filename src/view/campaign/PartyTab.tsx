import { useState, type CSSProperties } from 'react';
import { rosterHeroes } from '../../data/content';
import { TYPES } from '../../data/typechart';
import { QUILL_HERO_ID } from '../../data/apprentice';
import { isReaderHero } from '../../data/readerHeroes';
import { PARTY_SIZE, setParty, type CampaignState } from '../../run/campaign';
import { levelOf, xpProgress } from '../../run/growth';
import { formIdFor, MOVE_CAP, rosterEntryTypes } from '../../run/progression';
import type { RosterEntry } from '../../run/state';
import { playSfx } from '../../audio/sfx';
import campArt from '../../../art/campaign/camp.png';
import { HeroPortrait } from '../shared/HeroPortrait';
import { TypeBadge } from '../shared/TypeBadge';
import { INKED_LOOK } from '../../data/looks';
import { getTypeColor } from '../combat/typeColors';
import { CampaignHeroSheet } from './CampaignHeroSheet';
import { essenceIcon } from './campaignIcons';
import { MoveCard } from './EssenceTab';
import { HeldMark, ItemSlot } from './ItemSlot';
import './movesScreen.css';
import './partyTab.css';

export type PartyMode = 'team' | 'collection';
const MODES: readonly { id: PartyMode; label: string }[] = [
  { id: 'team', label: 'Team' },
  { id: 'collection', label: 'Collection' },
];

type CollectionSort = 'level' | 'element';
const SORT_LABEL: Record<CollectionSort, string> = { level: 'Level', element: 'Element' };

/** An open seat, picked like a hero. */
const OPEN = 'open';

const elementOf = (heroId: string) => rosterHeroes[heroId].types[0] as (typeof TYPES)[number];
const byElement = (a: string, b: string) => TYPES.indexOf(elementOf(a)) - TYPES.indexOf(elementOf(b));
const byName = (a: string, b: string) => rosterHeroes[a].name.localeCompare(rosterHeroes[b].name);

const elementStyle = (heroId: string) => ({ '--el': getTypeColor(elementOf(heroId)) }) as CSSProperties;

interface TabProps {
  state: CampaignState;
  onChange: (next: CampaignState) => void;
  onMoves: (rosterId: string, picked?: string) => void;
  /** A freed hero still inked, tapped. */
  onClean: (heroId: string) => void;
}

/** The party two ways: the six standing at camp with one's moves in hand, or the whole collection to trade them with. */
export function PartyTab({ state, focus, mode, onMode, onChange, onMoves, onClean }: TabProps & { focus?: string; mode: PartyMode; onMode: (mode: PartyMode) => void }) {
  const [picked, setPicked] = useState<string | null>(focus ?? null);
  const [info, setInfo] = useState<string | null>(null);
  const shared = { state, picked, onPick: setPicked, onChange, onMoves, onClean, onInfo: setInfo };
  const turn = (next: PartyMode, pick: string | null) => {
    playSfx('ui.tab');
    setPicked(pick);
    onMode(next);
  };
  return (
    <div className="cmp-party">
      <div className="cmp-party-modes" role="tablist">
        {MODES.map((m) => (
          <button key={m.id} role="tab" aria-selected={mode === m.id} className={mode === m.id ? 'is-on' : ''} onClick={() => mode !== m.id && turn(m.id, null)}>
            {m.label}
          </button>
        ))}
      </div>
      {mode === 'team' ? <Team {...shared} onFill={() => turn('collection', OPEN)} /> : <Collection {...shared} />}
      {info && <CampaignHeroSheet state={state} rosterId={info} onChange={onChange} onClose={() => setInfo(null)} onEditMoves={() => onMoves(info)} />}
    </div>
  );
}

interface ModeProps extends TabProps {
  picked: string | null;
  onPick: (picked: string | null) => void;
  onInfo: (rosterId: string) => void;
}

function HeroTypes({ entry }: { entry: RosterEntry }) {
  return (
    <>
      {rosterEntryTypes(rosterHeroes[entry.heroId], entry).map((t) => (
        <TypeBadge key={t} type={t} iconOnly />
      ))}
    </>
  );
}

function Team({ state, picked, onPick, onChange, onMoves, onInfo, onFill }: ModeProps & { onFill: () => void }) {
  const party = state.party.map((id) => state.roster.find((e) => e.rosterId === id)!);
  const entry = party.find((e) => e.rosterId === picked) ?? party[0];
  return (
    <>
      <div className="cmp-team" style={{ backgroundImage: `url(${campArt})` }}>
        {Array.from({ length: PARTY_SIZE }, (_, i) => {
          const e = party[i];
          if (!e)
            return (
              <span key={`open${i}`} className={`cmp-team-spot is-${i}`}>
                <button className="cmp-team-open" aria-label="An open spot" onClick={onFill}>
                  +
                </button>
              </span>
            );
          return (
            <span key={e.rosterId} className={`cmp-team-spot is-${i}${e === entry ? ' is-on' : ''}`} style={elementStyle(e.heroId)} data-roster={e.rosterId}>
              <button
                className="cmp-team-hero"
                aria-pressed={e === entry}
                onClick={() => {
                  playSfx('ui.select');
                  onPick(e.rosterId);
                }}
              >
                <HeroPortrait heroId={e.heroId} pathId={formIdFor(e)} className="cmp-team-art" />
                <span className="cmp-team-tag">
                  <b>{levelOf(e)}</b>
                  <span>{rosterHeroes[e.heroId].name}</span>
                </span>
              </button>
              <HeldMark state={state} entry={e} onChange={onChange} />
            </span>
          );
        })}
      </div>
      <div className="cmp-team-dock" style={elementStyle(entry.heroId)}>
        <div className="cmp-team-banner">
          <div className="cmp-team-banner-id">
            <HeroTypes entry={entry} />
            <span className="cmp-board-name">{rosterHeroes[entry.heroId].name}</span>
            <b className="cmp-team-level">{levelOf(entry)}</b>
          </div>
          <span className="cmp-team-xp" style={{ '--xp': xpProgress(entry.xp) } as CSSProperties} />
          <ItemSlot key={entry.rosterId} state={state} rosterId={entry.rosterId} onChange={onChange} />
        </div>
        <div className="cmp-board-moves cmp-sheet-kit cmp-team-moves">
          {Array.from({ length: MOVE_CAP }, (_, i) => {
            const id = entry.unlockedMoveIds[i];
            if (!id) return <span key={`open${i}`} className="cmp-board-slot" />;
            return <MoveCard key={id} move={{ moveId: id, tier: 'early', signature: id === rosterHeroes[entry.heroId].signatureMoveId }} owned open short={false} landed={false} onTap={() => onMoves(entry.rosterId, id)} />;
          })}
        </div>
        <div className="cmp-team-buttons">
          <button className="cmp-btn is-moves" onClick={() => onMoves(entry.rosterId)}>
            Moves
          </button>
          <button className="cmp-btn" onClick={() => onInfo(entry.rosterId)}>
            Info
          </button>
          {party.length > 1 && (
            <button
              className="cmp-btn is-remove"
              onClick={() => {
                playSfx('ui.select');
                onPick(null);
                onChange(setParty(state, state.party.filter((id) => id !== entry.rosterId)));
              }}
            >
              Remove
            </button>
          )}
        </div>
      </div>
    </>
  );
}

function Collection({ state, picked, onPick, onChange, onMoves, onInfo, onClean }: ModeProps) {
  const [sort, setSort] = useState<CollectionSort>('level');
  const [filter, setFilter] = useState<string | null>(null);
  const byId = (id: string) => state.roster.find((e) => e.rosterId === id);
  const seated = (id: string) => state.party.includes(id);
  const reserve = state.roster.filter((e) => !seated(e.rosterId));
  const elements = TYPES.filter((t) => reserve.some((e) => elementOf(e.heroId) === t));
  const element = filter && elements.includes(filter as (typeof TYPES)[number]) ? filter : null;
  const shown = reserve
    .filter((e) => !element || elementOf(e.heroId) === element)
    .sort((a, b) => (sort === 'element' ? byElement(a.heroId, b.heroId) : 0) || b.xp - a.xp || byName(a.heroId, b.heroId));
  const held = new Set([...state.roster, ...state.inked].map((e) => e.heroId));
  const notFound = Object.keys(rosterHeroes)
    .filter((id) => !held.has(id) && id !== QUILL_HERO_ID && !isReaderHero(id))
    .sort((a, b) => byElement(a, b) || byName(a, b));
  const inHand = picked && picked !== OPEN ? byId(picked) : undefined;

  const settle = (party: string[]) => {
    playSfx('card.flip');
    onChange(setParty(state, party));
    onPick(null);
  };
  const join = (id: string) => settle([...state.party, id]);
  const tap = (id: string) => {
    if (picked === OPEN && !seated(id)) return join(id);
    // Two in the collection have nothing to trade: the second is picked instead.
    if (inHand && picked && picked !== id && (seated(picked) || seated(id))) return settle(state.party.map((p) => (p === picked ? id : p === id ? picked : p)));
    playSfx('ui.select');
    onPick(picked === id ? null : id);
  };
  const tapOpen = () => {
    if (inHand && !seated(inHand.rosterId)) return join(inHand.rosterId);
    playSfx('ui.select');
    onPick(picked === OPEN ? null : OPEN);
  };
  const card = (e: RosterEntry) => (
    <span key={e.rosterId} className={`cmp-card-slot${picked === e.rosterId ? ' is-picked' : ''}`} data-roster={e.rosterId}>
      <button className="cmp-card" style={{ '--card-el': getTypeColor(elementOf(e.heroId)) } as CSSProperties} aria-label={rosterHeroes[e.heroId].name} aria-pressed={picked === e.rosterId} onClick={() => tap(e.rosterId)}>
        <span className="cmp-card-types">
          <HeroTypes entry={e} />
        </span>
        <HeroPortrait heroId={e.heroId} pathId={formIdFor(e)} className="cmp-card-portrait" />
        <span className="cmp-card-name">{rosterHeroes[e.heroId].name}</span>
        <span className="hero-card-level cmp-card-level" aria-label={`Level ${levelOf(e)}`}>
          {levelOf(e)}
        </span>
      </button>
      <HeldMark state={state} entry={e} onChange={onChange} />
    </span>
  );

  return (
    <>
      <div className={`cmp-tray${inHand && !seated(inHand.rosterId) ? ' is-choosing' : ''}`}>
        {Array.from({ length: PARTY_SIZE }, (_, i) => {
          const e = state.party[i] ? byId(state.party[i]) : undefined;
          return e ? card(e) : <button key={`open${i}`} className={`cmp-card is-open${picked === OPEN ? ' is-picked' : ''}`} aria-label="An open spot" onClick={tapOpen}>+</button>;
        })}
      </div>
      <div className={`cmp-collection-page${inHand ? ' has-bar' : ''}`}>
        {reserve.length > 0 && (
          <div className="cmp-collection-head">
            {elements.length > 1 && (
              <div className="cmp-board-filters">
                <button className={`cmp-board-chip is-all${element ? '' : ' is-on'}`} onClick={() => setFilter(null)}>
                  All
                </button>
                {elements.map((t) => (
                  <button key={t} className={`cmp-board-chip${element === t ? ' is-on' : ''}`} aria-label={t} onClick={() => setFilter(element === t ? null : t)}>
                    <img src={essenceIcon(t)} alt="" draggable={false} />
                  </button>
                ))}
              </div>
            )}
            <button className="cmp-sort" onClick={() => setSort(sort === 'level' ? 'element' : 'level')}>
              {SORT_LABEL[sort]}
            </button>
          </div>
        )}
        {shown.length > 0 && <div className="cmp-collection">{shown.map(card)}</div>}
        {state.inked.length > 0 && (
          <>
            <h3 className="cmp-subtitle">Still inked</h3>
            <div className="cmp-not-found is-inked">
              {state.inked.map(({ heroId }) => (
                <button key={heroId} aria-label={rosterHeroes[heroId].name} onClick={() => onClean(heroId)}>
                  <HeroPortrait heroId={heroId} className="cmp-still-inked" look={INKED_LOOK.id} />
                </button>
              ))}
            </div>
          </>
        )}
        {notFound.length > 0 && (
          <>
            <h3 className="cmp-subtitle">Not found</h3>
            <div className="cmp-not-found">
              {notFound.map((id) => (
                <span key={id} data-hero={id}>
                  <HeroPortrait heroId={id} className="cmp-not-found-art" look={null} />
                </span>
              ))}
            </div>
          </>
        )}
      </div>
      {inHand && (
        <div className="cmp-pick-bar">
          <span className="cmp-pick-name">
            <HeroTypes entry={inHand} />
            {rosterHeroes[inHand.heroId].name}
          </span>
          <button className="cmp-btn is-moves" onClick={() => onMoves(inHand.rosterId)}>
            Moves
          </button>
          <button className="cmp-btn" onClick={() => onInfo(inHand.rosterId)}>
            Info
          </button>
          {seated(inHand.rosterId) && state.party.length > 1 && (
            <button className="cmp-btn is-remove" onClick={() => settle(state.party.filter((id) => id !== inHand.rosterId))}>
              Remove
            </button>
          )}
        </div>
      )}
    </>
  );
}
