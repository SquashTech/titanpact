import { useEffect, useRef, useState, type CSSProperties } from 'react';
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
import { boardFor, buyMove, buyRefusal, canBuyAny, essenceTypeOf, knownMoveIds, MOVE_PRICE, treeFor, type BoardMove } from '../../run/moveBoard';
import { canEvolve } from '../../run/campaignForms';
import { innatePassiveOf, masteredInnateOf } from '../../run/innate';
import type { PassiveDefinition } from '../../engine/content';
import { PassiveText } from '../shared/PassiveText';
import { burst, squashPunch } from '../shared/juice';
import { MoveTree, type TreeTap } from './MoveTree';
import { playSfx } from '../../audio/sfx';
import { HeroPortrait } from '../shared/HeroPortrait';
import { MoveKindGlyph } from '../shared/statIcons';
import { moveKindGlyph } from '../shared/moveKind';
import { PlateButton } from '../shared/PlateButton';
import { MoveDetailCard } from '../combat/MoveDetailOverlay';
import { getTypeColor } from '../combat/typeColors';
import { essenceIcon } from './campaignIcons';
import { EvolveOffer, FormsPanel } from './Forms';

const ELEMENT_ORDER = ['Fire', 'Water', 'Nature', 'Arcane', 'Spirit', 'Steel', 'Light', 'Shadow', 'Basic'];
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
  const [detail, setDetail] = useState<BoardMove | null>(null);
  const [passive, setPassive] = useState<{ card: PassiveDefinition; mastered: boolean } | null>(null);
  const [landed, setLanded] = useState<string | null>(null);
  const [evolving, setEvolving] = useState(false);
  const [forming, setForming] = useState(false);
  const [using, setUsing] = useState<string | null>(null);
  const page = useRef<HTMLDivElement>(null);
  const caster = casterOf(entry);
  const kit = entry.unlockedMoveIds;
  const carried = new Set(kit);
  const moveOf = (moveId: string): BoardMove => pool.find((b) => b.moveId === moveId) ?? { moveId, tier: 'early', signature: false };

  // The node just learned: punched and burst once the tree has drawn it lit.
  useEffect(() => {
    if (!landed || !page.current) return;
    const node = page.current.querySelector(`[data-node="m:${landed}"] .cmp-tree-move-disc`);
    const root = page.current.querySelector('.cmp-tree') as HTMLElement | null;
    if (!node || !root) return;
    squashPunch(node, 1.1);
    const box = node.getBoundingClientRect();
    const frame = root.getBoundingClientRect();
    const scale = root.offsetWidth > 0 ? frame.width / root.offsetWidth : 1;
    burst(root, { x: (box.left - frame.left + box.width / 2) / scale, y: (box.top - frame.top + box.height / 2) / scale }, getTypeColor(moves[landed].type), 12);
  }, [landed]);

  const inspect = (moveId: string) => {
    playSfx('ui.select');
    setUsing(null);
    setDetail(moveOf(moveId));
  };
  const tap = (t: TreeTap) => {
    if (t.kind === 'move') return inspect(t.moveId);
    playSfx('ui.select');
    if (t.kind === 'form') return setForming(true);
    const card = t.kind === 'root' ? innatePassiveOf(hero) : masteredInnateOf(hero);
    if (card) setPassive({ card, mastered: t.kind === 'cap' });
  };
  const carry = (moveId: string) => {
    setDetail(null);
    if (kit.length < MOVE_CAP) {
      playSfx('card.flip');
      onChange(swapMove(state, entry.rosterId, null, moveId));
    } else setUsing(moveId);
  };
  const swapInto = (outId: string) => {
    if (!using) return;
    playSfx('card.flip');
    onChange(swapMove(state, entry.rosterId, outId, using));
    setUsing(null);
  };

  const buy = (move: BoardMove) => {
    const next = buyMove(state, entry.rosterId, move.moveId);
    if (next === state) return playSfx('ui.denied');
    playSfx('class.learn');
    const node = treeFor(entry.heroId).nodes.find((n) => n.kind === 'move' && n.moveId === move.moveId);
    if (node?.kind === 'move' && node.sphere) playSfx('gem.set', { delay: 0.22, pitch: 1.12 });
    onChange(next);
    setLanded(null);
    requestAnimationFrame(() => setLanded(move.moveId));
    setDetail(null);
    const after = next.roster.find((e) => e.rosterId === entry.rosterId)!;
    if (after.innateMastered && !entry.innateMastered) {
      playSfx('levelUp', { delay: 0.35 });
      setTimeout(() => {
        const root = page.current?.querySelector('.cmp-tree') as HTMLElement | null;
        const cap = root?.querySelector('[data-node="cap"] .cmp-tree-cap-gem');
        if (!root || !cap) return;
        squashPunch(cap, 1.3);
        const box = cap.getBoundingClientRect();
        const frame = root.getBoundingClientRect();
        const scale = root.offsetWidth > 0 ? frame.width / root.offsetWidth : 1;
        const at = { x: (box.left - frame.left + box.width / 2) / scale, y: (box.top - frame.top + box.height / 2) / scale };
        burst(root, at, '#b98cff', 16);
        burst(root, at, '#ffd24a', 10);
      }, 450);
      const card = masteredInnateOf(hero);
      if (card) setTimeout(() => setPassive({ card, mastered: true }), 1100);
    } else if (canEvolve(next, after) && !canEvolve(state, entry)) {
      playSfx('rank.fill', { delay: 0.3 });
      setTimeout(() => setEvolving(true), 650);
    }
  };

  return (
    <div className="cmp-board is-tree" ref={page} style={{ '--board-el': getTypeColor(type) } as CSSProperties}>
      <TreeHeader state={state} entry={entry} />
      <section className={`cmp-board-tier is-kit cmp-tree-kit${using ? ' is-choosing' : ''}`}>
        <div className="cmp-board-moves">
          {Array.from({ length: MOVE_CAP }, (_, i) => {
            const id = kit[i];
            if (!id) return <span key={`empty-${i}`} className="cmp-board-slot" aria-label="An empty move slot" />;
            return <MoveCard key={id} move={moveOf(id)} owned open short={false} landed={false} essenceType={type} onTap={() => (using ? swapInto(id) : inspect(id))} />;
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
      <MoveTree state={state} entry={entry} landed={landed} onTap={tap} />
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
      {passive && (
        <div className="log-overlay" onClick={() => setPassive(null)}>
          <div className={`log-panel cmp-tree-passive${passive.mastered ? ' is-mastered' : ''}`} onClick={(e) => e.stopPropagation()}>
            <span className="cmp-tree-passive-kicker">{passive.mastered ? (entry.innateMastered ? 'Mastered' : 'Learn every move to master') : 'Innate'}</span>
            <h3 className="cmp-tree-passive-name">{passive.card.name}</h3>
            <p className="cmp-tree-passive-text">
              <PassiveText passive={passive.card} />
            </p>
            <button className="cmp-quiet-button" onClick={() => setPassive(null)}>
              Back
            </button>
          </div>
        </div>
      )}
      {forming && (
        <div className="cmp-altar-veil" onClick={() => setForming(false)}>
          <div className="cmp-altar" style={{ '--glow': getTypeColor(type) } as CSSProperties} onClick={(e) => e.stopPropagation()}>
            <h3 className="cmp-altar-title">{hero.name}</h3>
            <FormsPanel state={state} entry={entry} onChange={onChange} onRiteDone={() => setForming(false)}>
              <button className="cmp-quiet-button" onClick={() => setForming(false)}>
                Back
              </button>
            </FormsPanel>
          </div>
        </div>
      )}
      {evolving && <EvolveOffer state={state} entry={state.roster.find((e) => e.rosterId === entry.rosterId)!} onChange={onChange} onDone={() => setEvolving(false)} />}
    </div>
  );
}

/** The hero on its element, its essence to spend. */
function TreeHeader({ state, entry }: { state: CampaignState; entry: RosterEntry }) {
  const hero = rosterHeroes[entry.heroId];
  const type = essenceTypeOf(hero);
  return (
    <div className="cmp-tree-head">
      <HeroPortrait heroId={entry.heroId} pathId={formIdFor(entry)} className="cmp-tree-head-hero" />
      <span className="cmp-board-stage-id cmp-tree-head-id">
        <span className="cmp-board-name">{hero.name}</span>
        <span className="cmp-board-level">Lv {levelOf(entry)}</span>
      </span>
      <span className="cmp-board-bank" aria-label={`${state.essence[type] ?? 0} ${type} essence`}>
        <img src={essenceIcon(type)} alt="" draggable={false} />
        {state.essence[type] ?? 0}
      </span>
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
  if (why === 'locked') return <span className="cmp-board-why">{lockedReason(entry, move.moveId)}</span>;
  const price = MOVE_PRICE[move.tier];
  return (
    <PlateButton className="cmp-board-buy" disabled={why === 'short'} onClick={onBuy}>
      <img src={essenceIcon(essenceTypeOf(hero))} alt="" draggable={false} />
      {why === 'short' ? `Not enough ${essenceTypeOf(hero)} essence` : `Learn · ${price}`}
    </PlateButton>
  );
}

/** What stands below a move not reached yet, in the player's words. */
function lockedReason(entry: RosterEntry, moveId: string): string {
  const tree = treeFor(entry.heroId);
  const node = tree.nodes.find((n) => n.kind === 'move' && n.moveId === moveId);
  if (!node) return '';
  const parent = tree.nodes.find((n) => n.id === node.parents[0]);
  if (parent?.kind === 'form') return 'Evolve to open the way';
  if (parent?.kind === 'move') return `Learn ${moves[parent.moveId].name} first`;
  return '';
}
