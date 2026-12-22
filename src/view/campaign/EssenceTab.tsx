import { useState, type CSSProperties } from 'react';
import { equipment } from '../../data/equipment';
import { moves } from '../../data/moves';
import { passives } from '../../data/passives';
import { rosterHeroes } from '../../data/content';
import { STAT_ORDER, type StatKey } from '../../engine/content';
import { entryPassiveCounts, entryStatModifiers } from '../../run/entryStats';
import { innatePassiveIdsFor } from '../../run/innate';
import { levelOf } from '../../run/growth';
import { formIdFor, rosterEntryTypes } from '../../run/progression';
import { swapMove, type CampaignState } from '../../run/campaign';
import { MOVE_CAP } from '../../run/progression';
import type { RosterEntry } from '../../run/state';
import { boardFor, buyMove, buyRefusal, canBuyAny, essenceTypeOf, FORM_MOVES, knownMoveIds, MOVE_PRICE, poolMovesKnown, tierOpen, type BoardMove, type BoardTier } from '../../run/moveBoard';
import { canEvolve, formsFor } from '../../run/campaignForms';
import { playSfx } from '../../audio/sfx';
import { HeroPortrait } from '../shared/HeroPortrait';
import { MoveKindGlyph } from '../shared/statIcons';
import { moveKindGlyph } from '../shared/moveKind';
import { PlateButton } from '../shared/PlateButton';
import { MoveDetailCard } from '../combat/MoveDetailOverlay';
import { getTypeColor } from '../combat/typeColors';
import { essenceIcon } from './campaignIcons';
import { EvolveOffer } from './Forms';

const ELEMENT_ORDER = ['Fire', 'Water', 'Nature', 'Arcane', 'Spirit', 'Steel', 'Light', 'Shadow', 'Basic'];
const TIERS: readonly { tier: BoardTier; label: string }[] = [
  { tier: 'early', label: 'Early' },
  { tier: 'mid', label: 'Mid' },
  { tier: 'late', label: 'Late' },
];
type Sort = 'party' | 'ready' | 'level' | 'element';
const SORTS: readonly { id: Sort; label: string }[] = [
  { id: 'party', label: 'Party' },
  { id: 'ready', label: 'Can learn' },
  { id: 'level', label: 'Level' },
  { id: 'element', label: 'Element' },
];

/** Some party hero with a move it can buy now. */
export function essenceWaiting(state: CampaignState): boolean {
  return state.roster.some((e) => state.party.includes(e.rosterId) && canBuyAny(state, e));
}

function casterOf(entry: RosterEntry) {
  const hero = rosterHeroes[entry.heroId];
  const counts = entryPassiveCounts(entry, equipment, {}, innatePassiveIdsFor(hero, entry));
  const grants = entryStatModifiers(entry, equipment, passives, counts);
  const stats = Object.fromEntries(STAT_ORDER.map((stat) => [stat, hero.baseStats[stat] + (grants[stat] ?? 0)])) as Record<StatKey, number>;
  return { wisdom: stats.wisdom, types: rosterEntryTypes(hero, entry), stats };
}

/** The party first, then everyone else in the order they joined. */
function rosterOrder(state: CampaignState): RosterEntry[] {
  const party = state.party.map((id) => state.roster.find((e) => e.rosterId === id)!).filter(Boolean);
  return [...party, ...state.roster.filter((e) => !state.party.includes(e.rosterId))];
}

/** Essence buys moves (docs/campaign.md §15): the picked hero's board above, every hero held along the foot. */
export function EssenceTab({ state, focus, onChange }: { state: CampaignState; focus?: string; onChange: (next: CampaignState) => void }) {
  const order = rosterOrder(state);
  const [picked, setPicked] = useState(() => (order.find((e) => e.rosterId === focus) ?? order.find((e) => canBuyAny(state, e)) ?? order[0]).rosterId);
  const [drawer, setDrawer] = useState(false);
  const entry = state.roster.find((e) => e.rosterId === picked) ?? order[0];

  const pick = (rosterId: string) => {
    if (rosterId !== picked) playSfx('card.flip');
    setPicked(rosterId);
    setDrawer(false);
  };

  return (
    <div className="cmp-board-page" aria-label="Essence">
      <MoveBoard key={entry.rosterId} state={state} entry={entry} onChange={onChange} />
      <div className={`cmp-board-dock${drawer ? ' is-open' : ''}`}>
        <button className="cmp-board-handle" aria-label={drawer ? 'Close the search' : 'Search your heroes'} onClick={() => setDrawer(!drawer)}>
          {drawer ? '▼' : '▲'}
        </button>
        {drawer && <RosterDrawer state={state} picked={entry.rosterId} onPick={pick} />}
        <div className="cmp-board-strip">
          {order.map((e, i) => (
            <span key={e.rosterId} className="cmp-board-strip-slot">
              {i === state.party.length && i > 0 && <span className="cmp-board-strip-gap" aria-hidden="true" />}
              <RosterFace state={state} entry={e} on={e.rosterId === entry.rosterId} onPick={pick} />
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function RosterFace({ state, entry, on, onPick }: { state: CampaignState; entry: RosterEntry; on: boolean; onPick: (rosterId: string) => void }) {
  const hero = rosterHeroes[entry.heroId];
  const party = state.party.includes(entry.rosterId);
  return (
    <button
      className={`cmp-board-face${on ? ' is-on' : ''}${party ? ' is-party' : ''}`}
      aria-label={`${hero.name}, level ${levelOf(entry)}`}
      aria-pressed={on}
      onClick={() => onPick(entry.rosterId)}
    >
      <HeroPortrait heroId={entry.heroId} pathId={formIdFor(entry)} className="cmp-board-face-art" />
      {canBuyAny(state, entry) && <img className="cmp-board-glint" src={essenceIcon(essenceTypeOf(hero))} alt="" draggable={false} />}
    </button>
  );
}

function RosterDrawer({ state, picked, onPick }: { state: CampaignState; picked: string; onPick: (rosterId: string) => void }) {
  const [filter, setFilter] = useState<string | null>(null);
  const [sort, setSort] = useState<Sort>('party');
  const order = rosterOrder(state);
  const held = new Set(state.roster.map((e) => essenceTypeOf(rosterHeroes[e.heroId])));
  const elements = ELEMENT_ORDER.filter((t) => held.has(t));
  const rank = (e: RosterEntry) => order.indexOf(e);
  const by: Record<Sort, (a: RosterEntry, b: RosterEntry) => number> = {
    party: (a, b) => rank(a) - rank(b),
    ready: (a, b) => Number(canBuyAny(state, b)) - Number(canBuyAny(state, a)) || rank(a) - rank(b),
    level: (a, b) => levelOf(b) - levelOf(a) || rank(a) - rank(b),
    element: (a, b) => ELEMENT_ORDER.indexOf(essenceTypeOf(rosterHeroes[a.heroId])) - ELEMENT_ORDER.indexOf(essenceTypeOf(rosterHeroes[b.heroId])) || rank(a) - rank(b),
  };
  const shown = order.filter((e) => !filter || essenceTypeOf(rosterHeroes[e.heroId]) === filter).sort(by[sort]);

  return (
    <div className="cmp-board-drawer">
      <div className="cmp-board-filters">
        <button className={`cmp-board-chip is-all${filter ? '' : ' is-on'}`} onClick={() => setFilter(null)}>
          All
        </button>
        {elements.map((t) => (
          <button key={t} className={`cmp-board-chip${filter === t ? ' is-on' : ''}`} aria-label={t} onClick={() => setFilter(filter === t ? null : t)}>
            <img src={essenceIcon(t)} alt="" draggable={false} />
          </button>
        ))}
      </div>
      <div className="cmp-board-sorts">
        {SORTS.map((s) => (
          <button key={s.id} className={sort === s.id ? 'is-on' : ''} onClick={() => setSort(s.id)}>
            {s.label}
          </button>
        ))}
      </div>
      <div className="cmp-board-grid">
        {shown.map((e) => (
          <span key={e.rosterId} className="cmp-board-cell">
            <RosterFace state={state} entry={e} on={e.rosterId === picked} onPick={onPick} />
            <span className="cmp-board-cell-name">{rosterHeroes[e.heroId].name}</span>
            <span className="cmp-board-cell-level">Lv {levelOf(e)}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

function MoveBoard({ state, entry, onChange }: { state: CampaignState; entry: RosterEntry; onChange: (next: CampaignState) => void }) {
  const hero = rosterHeroes[entry.heroId];
  const type = essenceTypeOf(hero);
  const pool = boardFor(entry.heroId);
  const known = new Set(knownMoveIds(entry));
  const count = poolMovesKnown(entry, pool);
  const [detail, setDetail] = useState<BoardMove | null>(null);
  const [landed, setLanded] = useState<string | null>(null);
  const [evolving, setEvolving] = useState(false);
  const [using, setUsing] = useState<string | null>(null);
  const caster = casterOf(entry);
  const kit = entry.unlockedMoveIds;
  const carried = new Set(kit);
  const onBoard = new Set(pool.map((m) => m.moveId));
  const others: BoardMove[] = knownMoveIds(entry).filter((id) => !onBoard.has(id)).map((moveId) => ({ moveId, tier: 'early', signature: false }));

  const inspect = (m: BoardMove) => {
    playSfx('ui.select');
    setUsing(null);
    setDetail(m);
  };
  const carry = (moveId: string) => {
    setDetail(null);
    if (kit.length < MOVE_CAP) {
      playSfx('card.flip');
      onChange(swapMove(state, entry.rosterId, null, moveId));
      setLanded(moveId);
    } else setUsing(moveId);
  };
  const swapInto = (outId: string) => {
    if (!using) return;
    playSfx('card.flip');
    onChange(swapMove(state, entry.rosterId, outId, using));
    setLanded(using);
    setUsing(null);
  };

  const buy = (move: BoardMove) => {
    const next = buyMove(state, entry.rosterId, move.moveId);
    if (next === state) return playSfx('ui.denied');
    playSfx('class.learn');
    onChange(next);
    setLanded(move.moveId);
    setDetail(null);
    const after = next.roster.find((e) => e.rosterId === entry.rosterId)!;
    if (canEvolve(next, after) && !canEvolve(state, entry)) setEvolving(true);
  };

  return (
    <div className="cmp-board" style={{ '--board-el': getTypeColor(type) } as CSSProperties}>
      <BoardStage state={state} entry={entry} count={count} total={pool.length} />
      <div className="cmp-board-shelves">
        <section className={`cmp-board-tier is-kit${using ? ' is-choosing' : ''}`}>
          <h4 className="cmp-board-ribbon">
            <b>Battle</b>
          </h4>
          <div className="cmp-board-moves">
            {Array.from({ length: MOVE_CAP }, (_, i) => {
              const id = kit[i];
              if (!id) return <span key={`empty-${i}`} className="cmp-board-slot" aria-label="An empty move slot" />;
              const m = pool.find((b) => b.moveId === id) ?? { moveId: id, tier: 'early' as const, signature: false };
              return (
                <MoveCard
                  key={id}
                  move={m}
                  owned
                  open
                  short={false}
                  landed={landed === id}
                  essenceType={type}
                  onTap={() => (using ? swapInto(id) : inspect(m))}
                />
              );
            })}
          </div>
          {using && (
            <div className="cmp-board-using">
              <span>
                Swap in <b>{moves[using].name}</b>
              </span>
              <button className="cmp-quiet-button" onClick={() => setUsing(null)}>
                Cancel
              </button>
            </div>
          )}
        </section>
        {TIERS.map(({ tier, label }, t) => {
          const open = tierOpen(tier, count);
          const tiles = pool.filter((m) => m.tier === tier);
          if (tiles.length === 0) return null;
          return (
            <section key={tier} className={`cmp-board-tier${open ? '' : ' is-locked'}`}>
              <h4 className="cmp-board-ribbon">
                {t > 0 && <span className={`cmp-board-diamond-mark${open ? ' is-on' : ''}`} aria-hidden="true" />}
                <b>{label}</b>
              </h4>
              <div className="cmp-board-moves">
                {tiles.map((m) => (
                  <MoveCard
                    key={m.moveId}
                    move={m}
                    owned={known.has(m.moveId)}
                    open={open}
                    short={(state.essence[type] ?? 0) < MOVE_PRICE[tier]}
                    carried={carried.has(m.moveId)}
                    landed={landed === m.moveId}
                    essenceType={type}
                    onTap={() => inspect(m)}
                  />
                ))}
              </div>
            </section>
          );
        })}
        {others.length > 0 && (
          <section className="cmp-board-tier">
            <h4 className="cmp-board-ribbon">
              <b>Other</b>
            </h4>
            <div className="cmp-board-moves">
              {others.map((m) => (
                <MoveCard key={m.moveId} move={m} owned open short={false} carried={carried.has(m.moveId)} landed={landed === m.moveId} essenceType={type} onTap={() => inspect(m)} />
              ))}
            </div>
          </section>
        )}
      </div>
      {detail && (
        <div className="log-overlay" onClick={() => setDetail(null)}>
          <div className="log-panel move-popup-panel cmp-board-detail" onClick={(e) => e.stopPropagation()}>
            <MoveDetailCard move={moves[detail.moveId]} caster={caster} />
            {known.has(detail.moveId) ? (
              !carried.has(detail.moveId) && (
                <PlateButton className="cmp-board-buy" onClick={() => carry(detail.moveId)}>
                  {kit.length < MOVE_CAP ? 'Use in battle' : 'Swap in'}
                </PlateButton>
              )
            ) : (
              <BuyButton state={state} entry={entry} move={detail} onBuy={() => buy(detail)} />
            )}
            <button className="cmp-quiet-button" onClick={() => setDetail(null)}>
              Back
            </button>
          </div>
        </div>
      )}
      {evolving && <EvolveOffer state={state} entry={state.roster.find((e) => e.rosterId === entry.rosterId)!} onChange={onChange} onDone={() => setEvolving(false)} />}
    </div>
  );
}

/** The hero on its element, its two forms standing over the track where they open. */
function BoardStage({ state, entry, count, total }: { state: CampaignState; entry: RosterEntry; count: number; total: number }) {
  const hero = rosterHeroes[entry.heroId];
  const type = essenceTypeOf(hero);
  const forms = formsFor(entry.heroId);
  return (
    <div className="cmp-board-stage">
      <HeroPortrait heroId={entry.heroId} pathId={formIdFor(entry)} className="cmp-board-stage-hero" />
      <span className="cmp-board-stage-id">
        <span className="cmp-board-name">{hero.name}</span>
        <span className="cmp-board-level">Lv {levelOf(entry)}</span>
      </span>
      <span className="cmp-board-bank" aria-label={`${state.essence[type] ?? 0} ${type} essence`}>
        <img src={essenceIcon(type)} alt="" draggable={false} />
        {state.essence[type] ?? 0}
      </span>
      <div className="cmp-board-goal" aria-label={`${count} of ${total} moves known`}>
        <span className="cmp-board-count">
          {count} / {total}
        </span>
        <div className="cmp-board-bar">
          <span className="cmp-board-fill" style={{ width: `${(count / total) * 100}%` }} />
          {FORM_MOVES.map((at) => (
            <span key={at} className={`cmp-board-diamond${count >= at ? ' is-on' : ''}`} style={{ '--at': at / total } as CSSProperties} />
          ))}
        </div>
        {forms.length > 0 &&
          FORM_MOVES.map((at) => (
            <span key={at} className={`cmp-board-gate${count >= at ? ' is-on' : ''}`} style={{ '--at': at / total } as CSSProperties} aria-hidden="true">
              {forms.map((f) => (
                <HeroPortrait key={f.id} heroId={entry.heroId} pathId={f.id} className="cmp-board-gate-form" />
              ))}
            </span>
          ))}
      </div>
    </div>
  );
}

export function MoveCard({ move, owned, open, short, carried = false, landed, essenceType, onTap }: { move: BoardMove; owned: boolean; open: boolean; short: boolean; carried?: boolean; landed: boolean; essenceType: string; onTap: () => void }) {
  const def = moves[move.moveId];
  const buyable = !owned && open && !short;
  const state = owned ? 'is-owned' : open ? 'is-open' : 'is-back';
  return (
    <button
      className={`cmp-board-move ${state}${buyable ? ' is-buyable' : ''}${move.signature && open ? ' is-signature' : ''}${carried ? ' is-carried' : ''}${landed ? ' is-landed' : ''}`}
      style={{ '--move-el': getTypeColor(def.type) } as CSSProperties}
      aria-label={open ? def.name : 'A move not open yet'}
      onClick={onTap}
    >
      {open && (
        <>
          <span className="cmp-board-move-art">
            <MoveKindGlyph kind={moveKindGlyph(def)} className="cmp-board-move-glyph" />
            {def.basePower ? <span className="cmp-board-move-power">{def.basePower}</span> : null}
            {owned && <span className="cmp-board-move-check">✓</span>}
          </span>
          <span className="cmp-board-move-name">{def.name}</span>
          {!owned && (
            <span className={`cmp-board-move-price${short ? ' is-short' : ''}`}>
              <img src={essenceIcon(essenceType)} alt="" draggable={false} />
              {MOVE_PRICE[move.tier]}
            </span>
          )}
        </>
      )}
    </button>
  );
}

function BuyButton({ state, entry, move, onBuy }: { state: CampaignState; entry: RosterEntry; move: BoardMove; onBuy: () => void }) {
  const hero = rosterHeroes[entry.heroId];
  const why = buyRefusal(state, entry, move.moveId);
  if (why === 'known') return null;
  if (why === 'locked') return <span className="cmp-board-why">{move.tier === 'mid' ? `Learn ${FORM_MOVES[0]} moves to open the Mid row` : `Learn ${FORM_MOVES[1]} moves to open the Late row`}</span>;
  const price = MOVE_PRICE[move.tier];
  return (
    <PlateButton className="cmp-board-buy" disabled={why === 'short'} onClick={onBuy}>
      <img src={essenceIcon(essenceTypeOf(hero))} alt="" draggable={false} />
      {why === 'short' ? `Not enough ${essenceTypeOf(hero)} essence` : `Learn · ${price}`}
    </PlateButton>
  );
}
