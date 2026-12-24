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
import { boardFor, buyMove, buyRefusal, buySphere, canBuyAny, canClimb, essenceTypeOf, knownMoveIds, movePrice, nodePrice, sphereRefusal, treeFor, type BoardMove, type BuyRefusal } from '../../run/moveBoard';
import { SPHERE_POINTS } from '../../run/moveTree';
import { STAT_FULL_LABELS } from '../shared/relicStacks';
import { closeOnTap, TapToClose } from './TapToClose';
import { canEvolve } from '../../run/campaignForms';
import { innatePassiveOf, masteredInnateOf } from '../../run/innate';
import type { PassiveDefinition } from '../../engine/content';
import { PassiveText } from '../shared/PassiveText';
import { burst, flyHome, pointIn, squashPunch } from '../shared/juice';
import { MoveTree, type TreeTap } from './MoveTree';
import { EssenceJar } from './EssenceJar';
import { playSfx } from '../../audio/sfx';
import { HeroPortrait } from '../shared/HeroPortrait';
import { MoveKindGlyph, StatGlyph } from '../shared/statIcons';
import { moveKindGlyph } from '../shared/moveKind';
import { PlateButton } from '../shared/PlateButton';
import { MoveDetailCard } from '../combat/MoveDetailOverlay';
import { MoveButtonReplica } from '../shared/MoveTile';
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
export function rosterOrder(state: CampaignState): RosterEntry[] {
  const party = state.party.map((id) => state.roster.find((e) => e.rosterId === id)!).filter(Boolean);
  return [...party, ...state.roster.filter((e) => !state.party.includes(e.rosterId))];
}

/** Essence buys moves (docs/campaign.md §15): the picked hero's board above, every hero held along the foot. */
export function EssenceTab({ state, focus, onChange }: { state: CampaignState; focus?: string; onChange: (next: CampaignState) => void }) {
  const order = rosterOrder(state);
  const [picked, setPicked] = useState(() => (order.find((e) => e.rosterId === focus) ?? order.find((e) => canClimb(state, e)) ?? order.find((e) => canBuyAny(state, e)) ?? order[0]).rosterId);
  const [drawer, setDrawer] = useState(false);
  const [cost, setCost] = useState<number | null>(null);
  const entry = state.roster.find((e) => e.rosterId === picked) ?? order[0];

  const type = essenceTypeOf(rosterHeroes[entry.heroId]);
  const pick = (rosterId: string) => {
    if (rosterId !== picked) playSfx('card.flip');
    setPicked(rosterId);
    setDrawer(false);
  };

  return (
    <div className="cmp-board-page" aria-label="Essence">
      <MoveBoard key={entry.rosterId} state={state} entry={entry} onChange={onChange} onWeigh={setCost} />
      <div className={`cmp-board-dock${drawer ? ' is-open' : ''}`}>
        <button className="cmp-board-handle" aria-label={drawer ? 'Close the search' : 'Search your heroes'} onClick={() => setDrawer(!drawer)}>
          {drawer ? '▼' : '▲'}
        </button>
        {drawer && <RosterDrawer state={state} picked={entry.rosterId} onPick={pick} />}
        <div className="cmp-board-shelf">
          <div className="cmp-board-strip">
            {order.map((e, i) => (
              <span key={e.rosterId} className="cmp-board-strip-slot">
                {i === state.party.length && i > 0 && <span className="cmp-board-strip-gap" aria-hidden="true" />}
                <RosterFace state={state} entry={e} on={e.rosterId === entry.rosterId} onPick={pick} />
              </span>
            ))}
          </div>
          <EssenceJar key={type} type={type} held={state.essence[type] ?? 0} cost={cost} />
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

/** Drops drawn from the jar into a node. */
const POUR_DROPS = 6;

function MoveBoard({ state, entry, onChange, onWeigh }: { state: CampaignState; entry: RosterEntry; onChange: (next: CampaignState) => void; onWeigh: (cost: number | null) => void }) {
  const hero = rosterHeroes[entry.heroId];
  const type = essenceTypeOf(hero);
  const pool = boardFor(entry.heroId);
  const known = new Set(knownMoveIds(entry));
  const [detail, setDetail] = useState<BoardMove | null>(null);
  const [sphere, setSphere] = useState<string | null>(null);
  const [passive, setPassive] = useState<{ card: PassiveDefinition; mastered: boolean } | null>(null);
  const [landed, setLanded] = useState<string | null>(null);
  const [evolving, setEvolving] = useState(false);
  const [forming, setForming] = useState(false);
  const [using, setUsing] = useState<string | null>(null);
  const [swapping, setSwapping] = useState<string | null>(null);
  const page = useRef<HTMLDivElement>(null);
  const caster = casterOf(entry);
  const kit = entry.unlockedMoveIds;
  const carried = new Set(kit);
  const spare = pool.filter((m) => known.has(m.moveId) && !carried.has(m.moveId)).map((m) => m.moveId);
  const moveOf = (moveId: string): BoardMove => pool.find((b) => b.moveId === moveId) ?? { moveId, tier: 'early', signature: false };

  useEffect(() => setSwapping(null), [entry.rosterId]);

  // What the open card would cost, while it is for sale.
  const forSale = (why: BuyRefusal | null, price: number) => (why === null || why === 'short' ? price : null);
  const weighing = detail ? forSale(buyRefusal(state, entry, detail.moveId), movePrice(entry.heroId, detail.moveId)) : sphere ? forSale(sphereRefusal(state, entry, sphere), nodePrice(entry.heroId, sphere)) : null;
  useEffect(() => {
    onWeigh(weighing);
    return () => onWeigh(null);
  }, [weighing, onWeigh]);

  // The node just bought: punched and burst once the tree has drawn it lit.
  useEffect(() => {
    if (!landed || !page.current) return;
    const node = page.current.querySelector(`[data-node="${landed}"] > :first-child`);
    const root = page.current.querySelector('.cmp-tree') as HTMLElement | null;
    if (!node || !root) return;
    squashPunch(node, 1.1);
    const box = node.getBoundingClientRect();
    const frame = root.getBoundingClientRect();
    const scale = root.offsetWidth > 0 ? frame.width / root.offsetWidth : 1;
    const color = landed.startsWith('m:') ? getTypeColor(moves[landed.slice(2)].type) : '#ffd24a';
    burst(root, { x: (box.left - frame.left + box.width / 2) / scale, y: (box.top - frame.top + box.height / 2) / scale }, color, landed.startsWith('m:') ? 12 : 8);
  }, [landed]);

  const inspect = (moveId: string) => {
    playSfx('ui.select');
    setUsing(null);
    setDetail(moveOf(moveId));
  };
  const tap = (t: TreeTap) => {
    if (t.kind === 'move') return inspect(t.moveId);
    playSfx('ui.select');
    if (t.kind === 'sphere') return setSphere(t.sphereId);
    if (t.kind === 'form') return setForming(true);
    const card = t.kind === 'root' ? innatePassiveOf(hero) : masteredInnateOf(hero);
    if (card) setPassive({ card, mastered: t.kind === 'cap' });
  };
  const tapKit = (id: string) => {
    if (using) {
      playSfx('card.flip');
      onChange(swapMove(state, entry.rosterId, id, using));
      setUsing(null);
      return;
    }
    playSfx('ui.select');
    setSwapping(swapping === id ? null : id);
  };
  const carry = (moveId: string) => {
    setDetail(null);
    if (swapping) return swapIn(moveId);
    if (kit.length < MOVE_CAP) {
      playSfx('card.flip');
      onChange(swapMove(state, entry.rosterId, null, moveId));
    } else setUsing(moveId);
  };
  const swapIn = (inId: string) => {
    if (!swapping) return;
    playSfx('card.flip');
    onChange(swapMove(state, entry.rosterId, swapping, inId));
    setSwapping(null);
  };

  const landOn = (nodeId: string) => {
    setLanded(null);
    const root = page.current?.parentElement;
    const jar = root?.querySelector('.cmp-jar');
    const node = root?.querySelector(`[data-node="${nodeId}"] > :first-child`);
    const src = essenceIcon(type);
    if (!root || !jar || !node || !src) return void requestAnimationFrame(() => setLanded(nodeId));
    const from = pointIn(jar, root);
    const to = pointIn(node, root);
    const flights = Array.from({ length: POUR_DROPS }, (_, i) => new Promise<void>((done) => setTimeout(() => void flyHome(root, src, from, to, 22).then(done), i * 45)));
    void flights[0].then(() => setLanded(nodeId));
  };
  // A buy that finished the tree or a road: the summit or the form's offer, after the node has landed.
  const afterBuy = (next: CampaignState) => {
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
  const buy = (move: BoardMove) => {
    const next = buyMove(state, entry.rosterId, move.moveId);
    if (next === state) return playSfx('ui.denied');
    playSfx('class.learn');
    onChange(next);
    landOn(`m:${move.moveId}`);
    setDetail(null);
    afterBuy(next);
  };
  const buyGem = (sphereId: string) => {
    const next = buySphere(state, entry.rosterId, sphereId);
    if (next === state) return playSfx('ui.denied');
    playSfx('gem.set', { pitch: 1.1 });
    onChange(next);
    landOn(sphereId);
    setSphere(null);
    afterBuy(next);
  };

  return (
    <div className="cmp-board is-tree" ref={page} style={{ '--board-el': getTypeColor(type) } as CSSProperties}>
      <TreeHeader entry={entry} />
      <section className={`cmp-board-tier is-kit cmp-tree-kit${spare.length > 0 ? ' has-spare' : ''}${using ? ' is-choosing' : ''}${swapping ? ' is-swapping' : ''}`}>
        <div className="cmp-board-moves">
          {Array.from({ length: MOVE_CAP }, (_, i) => {
            const id = kit[i];
            if (!id) return <span key={`empty-${i}`} className="cmp-board-slot" aria-label="An empty move slot" />;
            return (
              <span key={id} className={`cmp-tree-kit-slot${swapping === id ? ' is-picked' : swapping ? ' is-other' : ''}`}>
                <MoveCard move={moveOf(id)} owned open short={false} landed={false} onTap={() => tapKit(id)} />
              </span>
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
      {swapping ? (
        <SwapList outId={swapping} spare={spare} caster={caster} onSwap={swapIn} onInspect={inspect} onClose={() => setSwapping(null)} />
      ) : (
        <MoveTree state={state} entry={entry} landed={landed} onTap={tap} />
      )}
      {detail && (
        <div className="log-overlay" onClick={closeOnTap(() => setDetail(null))}>
          <div className="log-panel move-popup-panel cmp-board-detail">
            <MoveDetailCard move={moves[detail.moveId]} caster={caster} />
            {known.has(detail.moveId) ? (
              !carried.has(detail.moveId) && (
                <PlateButton className="cmp-board-buy" onClick={() => carry(detail.moveId)}>
                  {swapping ? `Swap for ${moves[swapping].name}` : kit.length < MOVE_CAP ? 'Use in battle' : 'Swap in'}
                </PlateButton>
              )
            ) : (
              <BuyButton state={state} entry={entry} move={detail} onBuy={() => buy(detail)} />
            )}
            <TapToClose />
          </div>
        </div>
      )}
      {sphere && <SphereCard state={state} entry={entry} sphereId={sphere} onBuy={() => buyGem(sphere)} onClose={() => setSphere(null)} />}
      {passive && (
        <div className="log-overlay" onClick={closeOnTap(() => setPassive(null))}>
          <div className={`log-panel cmp-tree-passive${passive.mastered ? ' is-mastered' : ''}`}>
            <span className="cmp-tree-passive-kicker">{passive.mastered ? (entry.innateMastered ? 'Mastered' : 'Fill the whole tree to master') : 'Innate'}</span>
            <h3 className="cmp-tree-passive-name">{passive.card.name}</h3>
            <p className="cmp-tree-passive-text">
              <PassiveText passive={passive.card} />
            </p>
            <TapToClose />
          </div>
        </div>
      )}
      {forming && (
        <div className="cmp-altar-veil" onClick={closeOnTap(() => setForming(false))}>
          <div className="cmp-altar" data-keep-open style={{ '--glow': getTypeColor(type) } as CSSProperties}>
            <h3 className="cmp-altar-title">{hero.name}</h3>
            <FormsPanel state={state} entry={entry} onChange={onChange} onRiteDone={() => setForming(false)}>
              <TapToClose />
            </FormsPanel>
          </div>
        </div>
      )}
      {evolving && <EvolveOffer state={state} entry={state.roster.find((e) => e.rosterId === entry.rosterId)!} onChange={onChange} onDone={() => setEvolving(false)} />}
    </div>
  );
}

/** The hero's other known moves, for the kit slot picked: tap one to take its place, hold to read it. */
function SwapList({ outId, spare, caster, onSwap, onInspect, onClose }: { outId: string; spare: readonly string[]; caster: ReturnType<typeof casterOf>; onSwap: (id: string) => void; onInspect: (id: string) => void; onClose: () => void }) {
  return (
    <div className="cmp-swap">
      <div className="cmp-swap-head">
        <span className="cmp-swap-title">Swap out</span>
        <button className="cmp-swap-close" aria-label="Close" onClick={onClose}>
          ✕
        </button>
      </div>
      <div className="cmp-swap-out">
        <MoveButtonReplica move={moves[outId]} caster={caster} selected onClick={() => onInspect(outId)} onLongPress={() => onInspect(outId)} />
      </div>
      <span className="cmp-swap-arrow" aria-hidden="true">
        ⇅
      </span>
      <div className="cmp-swap-list">
        {spare.length === 0 && <p className="cmp-swap-empty">No other moves known yet.</p>}
        {spare.map((id, i) => (
          <div key={id} className="cmp-swap-row" style={{ animationDelay: `${i * 0.04}s` }}>
            <MoveButtonReplica move={moves[id]} caster={caster} onClick={() => onSwap(id)} onLongPress={() => onInspect(id)} />
          </div>
        ))}
      </div>
    </div>
  );
}

/** A stat sphere, read and bought. */
function SphereCard({ state, entry, sphereId, onBuy, onClose }: { state: CampaignState; entry: RosterEntry; sphereId: string; onBuy: () => void; onClose: () => void }) {
  const node = treeFor(entry.heroId).nodes.find((n) => n.id === sphereId);
  if (!node || node.kind !== 'sphere') return null;
  const hero = rosterHeroes[entry.heroId];
  const why = sphereRefusal(state, entry, sphereId);
  return (
    <div className="log-overlay" onClick={closeOnTap(onClose)}>
      <div className="log-panel cmp-tree-sphere-card">
        <span className="cmp-tree-sphere-card-gem">
          <StatGlyph stat={node.stat} tone="inherit" className="cmp-tree-sphere-card-glyph" />
        </span>
        <h3 className="cmp-tree-sphere-card-name">
          +{SPHERE_POINTS} {STAT_FULL_LABELS[node.stat]}
        </h3>
        {why === 'known' ? (
          <span className="cmp-board-why">Already {hero.name}'s</span>
        ) : why === 'locked' ? (
          <span className="cmp-board-why">{lockedReason(entry, sphereId)}</span>
        ) : (
          <PlateButton className="cmp-board-buy" disabled={why === 'short'} onClick={onBuy}>
            <img src={essenceIcon(essenceTypeOf(hero))} alt="" draggable={false} />
            {why === 'short' ? `Not enough ${essenceTypeOf(hero)} essence` : `Buy · ${node.price}`}
          </PlateButton>
        )}
        <TapToClose />
      </div>
    </div>
  );
}

/** The hero on its element. */
function TreeHeader({ entry }: { entry: RosterEntry }) {
  const hero = rosterHeroes[entry.heroId];
  return (
    <div className="cmp-tree-head">
      <HeroPortrait heroId={entry.heroId} pathId={formIdFor(entry)} className="cmp-tree-head-hero" />
      <span className="cmp-board-stage-id cmp-tree-head-id">
        <span className="cmp-board-name">{hero.name}</span>
        <span className="cmp-board-level">Lv {levelOf(entry)}</span>
      </span>
    </div>
  );
}

export function MoveCard({ move, owned, open, short, carried = false, landed, onTap }: { move: BoardMove; owned: boolean; open: boolean; short: boolean; carried?: boolean; landed: boolean; onTap: () => void }) {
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
        </>
      )}
    </button>
  );
}

function BuyButton({ state, entry, move, onBuy }: { state: CampaignState; entry: RosterEntry; move: BoardMove; onBuy: () => void }) {
  const hero = rosterHeroes[entry.heroId];
  const why = buyRefusal(state, entry, move.moveId);
  if (why === 'known') return null;
  if (why === 'locked') return <span className="cmp-board-why">{lockedReason(entry, `m:${move.moveId}`)}</span>;
  const price = movePrice(entry.heroId, move.moveId);
  return (
    <PlateButton className="cmp-board-buy" disabled={why === 'short'} onClick={onBuy}>
      <img src={essenceIcon(essenceTypeOf(hero))} alt="" draggable={false} />
      {why === 'short' ? `Not enough ${essenceTypeOf(hero)} essence` : `Learn · ${price}`}
    </PlateButton>
  );
}

/** What stands below a node not reached yet, in the player's words. */
function lockedReason(entry: RosterEntry, nodeId: string): string {
  const tree = treeFor(entry.heroId);
  const node = tree.nodes.find((n) => n.id === nodeId);
  const parent = node && tree.nodes.find((n) => n.id === node.parents[0]);
  if (parent?.kind === 'form') return 'Evolve to open the way';
  if (parent?.kind === 'move') return `Learn ${moves[parent.moveId].name} first`;
  if (parent?.kind === 'sphere') return `Buy the ${STAT_FULL_LABELS[parent.stat]} gem below first`;
  return '';
}
