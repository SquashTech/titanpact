import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { playSfx } from '../../audio/sfx';
import { rosterHeroes } from '../../data/content';
import { equipment } from '../../data/equipment';
import { rollCampGear } from '../../run/camp';
import { heldTypes } from '../../run/treasure';
import { MAX_SEAT_ITEMS } from '../../run/equipment';
import { anyoneCanReceive, seatItem } from '../../run/runProgress';
import type { RosterEntry, RunState } from '../../run/state';
import { ItemPiece, RARITY_COLOR_VARS, RARITY_LABELS } from '../shared/EquipmentBox';
import { HeroPickCard, HeroPickGrid } from '../shared/HeroPickCard';
import { useLongPress } from '../shared/MoveTile';
import { NodeMotes } from '../shared/NodeStage';
import { overlayHost } from '../shared/overlayHost';
import { seededRandom } from '../shared/seededRandom';
import { prefersReducedMotion } from '../shared/reducedMotion';
import { EquipChoiceCard, EquipInspectOverlay } from './EquipChoiceCard';
import { Preview, SeatGauge, useItemReceipts, type PreviewState } from './gearShared';
import { mapNodeIcon } from './mapNodeArt';
import './campNode.css';
import './itemPick.css';

// An item pick (docs/seats-and-copies.md §4): pieces on a counter, the six seats above. Pick a piece,
// then a seat, and it lands there — until `take` are placed. Treasure, the Hoard and the Camp's Gear
// door are all this screen.

const BURST_MS = 900;
const FLIGHT_MS = 560;

interface CounterProps {
  run: RunState;
  itemIds: readonly string[];
  take: number;
  title: string;
  eyebrow: string;
  icon?: string;
  /** The frame's colour. */
  color?: string;
  /** The Hoard's golden dressing. */
  hoard?: boolean;
  /** Slots already taken, held by the caller so a reload neither repays nor forgets them. */
  taken: readonly number[];
  onTaken: (slot: number, next: RunState) => void;
  onContinue: () => void;
}

function CounterFrame({ title, eyebrow, icon, color, hoard, done, onContinue, frameRef, children }: { title: string; eyebrow: string; icon?: string; color: string; hoard?: boolean; done: boolean; onContinue: () => void; frameRef: RefObject<HTMLDivElement | null>; children: ReactNode }) {
  return (
    <div ref={frameRef} className={`node-screen rite-screen is-camp camp-node-screen camp-counter-screen${hoard ? ' is-hoard' : ''}`} style={{ '--rite-color': color } as CSSProperties}>
      <span className="node-sky camp-ground" aria-hidden="true" />
      {hoard && <span className="loot-rays" aria-hidden="true" />}
      <NodeMotes count={hoard ? 18 : 10} />
      <header className="rite-head camp-counter-head">
        <span className="rite-place">
          <span className="rite-pool" aria-hidden="true" />
          {icon && <img src={icon} className="rite-place-art is-icon" alt="" draggable={false} />}
        </span>
        <span className="rite-eyebrow">{eyebrow}</span>
        <h2 className="rite-name">{title}</h2>
      </header>
      {children}
      {done && (
        <button className="resolve-button loot-continue" onClick={onContinue}>
          Continue
        </button>
      )}
    </div>
  );
}

/** A piece on the counter, floating over its rarity's glow: tap picks it, hold reads it whole. */
function CounterGood({ itemId, index, picked, gone, isTaken, onPick, onInspect }: { itemId: string; index: number; picked: boolean; gone: boolean; isTaken: boolean; onPick: () => void; onInspect: () => void }) {
  const item = equipment[itemId];
  const longPress = useLongPress(onInspect, gone ? undefined : onPick);
  if (!item) return null;
  return (
    <button
      type="button"
      className={`counter-good is-gear is-loot is-${item.rarity}${picked ? ' is-picked' : ''}${isTaken ? ' is-taken' : gone ? ' is-left' : ''}`}
      style={{ '--rarity-color': RARITY_COLOR_VARS[item.rarity], '--i': index } as CSSProperties}
      aria-disabled={gone}
      data-good={index}
      data-sfx="none"
      {...longPress}
    >
      <span className="loot-halo" aria-hidden="true" />
      <span className="counter-good-art is-piece">
        <ItemPiece item={item} />
      </span>
      <span className="loot-name">{item.name}</span>
      <span className="loot-tier">{RARITY_LABELS[item.rarity]}</span>
    </button>
  );
}

interface Flight {
  key: number;
  itemId: string;
  rosterId: string;
  from: { x: number; y: number; size: number };
  to: { x: number; y: number };
}

/** The piece arcing from the counter into its hero's card. */
function LootFlyer({ flight, onLand }: { flight: Flight; onLand: () => void }) {
  const ref = useRef<HTMLSpanElement>(null);
  const item = equipment[flight.itemId];
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const dx = flight.to.x - flight.from.x;
    const dy = flight.to.y - flight.from.y;
    const lift = Math.min(-60, dy * 0.35);
    const anim = el.animate(
      [
        { transform: 'translate(0, 0) scale(1) rotate(0deg)', opacity: 1 },
        { transform: `translate(${dx * 0.45}px, ${dy * 0.45 + lift}px) scale(1.25) rotate(-12deg)`, opacity: 1, offset: 0.45 },
        { transform: `translate(${dx}px, ${dy}px) scale(0.45) rotate(8deg)`, opacity: 0.9 },
      ],
      { duration: FLIGHT_MS, easing: 'cubic-bezier(0.45, 0, 0.55, 1)', fill: 'forwards' }
    );
    anim.onfinish = onLand;
    return () => anim.cancel();
  }, [flight]);
  if (!item) return null;
  return (
    <span
      ref={ref}
      className="loot-flyer"
      style={{ left: flight.from.x - flight.from.size / 2, top: flight.from.y - flight.from.size / 2, width: flight.from.size, height: flight.from.size, '--rarity-color': RARITY_COLOR_VARS[item.rarity] } as CSSProperties}
      aria-hidden="true"
    >
      <ItemPiece item={item} />
    </span>
  );
}

/** Sparks off a card the moment a piece lands in its seat. */
function LootBurst() {
  return (
    <span className="loot-burst" aria-hidden="true">
      {Array.from({ length: 10 }, (_, i) => (
        <span key={i} className="loot-spark" style={{ '--a': `${i * 36}deg` } as CSSProperties} />
      ))}
    </span>
  );
}

/** Pick a piece, then a seat. */
export function ItemCounter({ run, itemIds, take, title, eyebrow, icon, color = '#ec9640', hoard = false, taken, onTaken, onContinue }: CounterProps) {
  const [pick, setPick] = useState<number | null>(null);
  const [flight, setFlight] = useState<Flight | null>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const flightKey = useRef(0);
  const flightSlot = useRef<number | null>(null);
  const [inspecting, setInspecting] = useState<string | null>(null);
  const [flare, setFlare] = useState<string | null>(null);
  const [preview, setPreview] = useState<PreviewState | null>(null);
  const [armed, setArmed] = useState<string | null>(null);

  const flying = flight && flightSlot.current !== null ? [flightSlot.current] : [];
  const full = taken.length >= Math.min(take, itemIds.length);
  const item = pick !== null && !taken.includes(pick) && !full ? equipment[itemIds[pick]] : undefined;
  const receipts = useItemReceipts(run, !!item);
  // Done at the count, or when nobody is seated to take one.
  const done = !flight && (full || !anyoneCanReceive(run));
  const cap = MAX_SEAT_ITEMS;

  useEffect(() => {
    if (!flare) return;
    const timer = window.setTimeout(() => setFlare(null), BURST_MS);
    return () => window.clearTimeout(timer);
  }, [flare]);

  function land(slot: number, rosterId: string, itemId: string) {
    playSfx('equip');
    setFlare(rosterId);
    onTaken(slot, seatItem(run, rosterId, itemId, equipment));
  }

  /** Where an element's centre sits inside the (possibly scaled) frame. */
  function centreIn(frame: HTMLElement, el: Element) {
    const box = frame.getBoundingClientRect();
    const scale = box.width / frame.offsetWidth || 1;
    const r = el.getBoundingClientRect();
    return { x: (r.left + r.width / 2 - box.left) / scale, y: (r.top + r.height / 2 - box.top) / scale, size: r.width / scale };
  }

  function handleSeat(entry: RosterEntry) {
    const receipt = receipts.get(entry.rosterId);
    if (pick === null || !item || flight || !receipt) return;
    if (receipt.kind === 'replace' && armed !== entry.rosterId) {
      playSfx('ui.select');
      setArmed(entry.rosterId);
      return;
    }
    setArmed(null);
    const frame = frameRef.current;
    const fromEl = frame?.querySelector(`[data-good="${pick}"] .counter-good-art`);
    const toEl = frame?.querySelector(`[data-roster-id="${entry.rosterId}"] .hero-card-art`);
    setPick(null);
    if (!frame || !fromEl || !toEl || prefersReducedMotion()) {
      land(pick, entry.rosterId, item.id);
      return;
    }
    playSfx('star.rise', { pitch: 1.2 });
    setFlight({ key: ++flightKey.current, itemId: item.id, rosterId: entry.rosterId, from: centreIn(frame, fromEl), to: centreIn(frame, toEl) });
    flightSlot.current = pick;
  }

  return (
    <CounterFrame title={title} eyebrow={eyebrow} icon={icon} color={color} hoard={hoard} done={done} onContinue={onContinue} frameRef={frameRef}>
      <div className="hall-counter-room is-gear camp-counter-room">
        <div className="counter-focus">{item && <EquipChoiceCard key={item.id} item={item} revealDelayMs={0} labelled showcase onInspect={() => setInspecting(item.id)} />}</div>

        <HeroPickGrid count={run.roster.length} columns={3} fill className="counter-roster">
          {run.roster.map((entry) => {
            const hero = rosterHeroes[entry.heroId];
            const receipt = item ? receipts.get(entry.rosterId) : undefined;
            const open = !!receipt;
            const lost = armed === entry.rosterId && receipt?.kind === 'replace' ? equipment[receipt.replacedId] : undefined;
            const cta = !receipt ? null : lost ? `Lose ${lost.name}?` : receipt.kind === 'replace' ? 'Replace' : 'Seat';
            return (
              <HeroPickCard
                key={entry.rosterId}
                hero={hero}
                entry={entry}
                disabled={!!item && !open}
                className={[item && open ? 'is-offered' : '', flare === entry.rosterId ? 'is-landed' : ''].filter(Boolean).join(' ') || undefined}
                onActivate={item ? () => handleSeat(entry) : () => setPreview({ hero, entry })}
                onPreview={() => setPreview({ hero, entry })}
                ariaLabel={`${hero.name} — ${cta ?? `${entry.equipment.length} of ${cap} items`}`}
                ctaClassName={lost ? 'is-armed' : open ? 'is-accent' : undefined}
                overlay={flare === entry.rosterId ? <LootBurst /> : undefined}
                detail={<SeatGauge run={run} entry={entry} open={open} />}
                cta={cta}
              />
            );
          })}
        </HeroPickGrid>

        <div className="counter-stock is-gear">
          {itemIds.map((id, i) => (
            <CounterGood
              key={i}
              itemId={id}
              index={i}
              picked={pick === i}
              gone={taken.includes(i) || flying.includes(i) || full}
              isTaken={taken.includes(i) || flying.includes(i)}
              onPick={() => {
                if (flight) return;
                playSfx('ui.pick');
                setArmed(null);
                setPick(pick === i ? null : i);
              }}
              onInspect={() => setInspecting(id)}
            />
          ))}
        </div>
      </div>

      {flight && (
        <LootFlyer
          key={flight.key}
          flight={flight}
          onLand={() => {
            const slot = flightSlot.current;
            setFlight(null);
            if (slot !== null) land(slot, flight.rosterId, flight.itemId);
          }}
        />
      )}
      {createPortal(
        <>
          {inspecting && equipment[inspecting] && <EquipInspectOverlay item={equipment[inspecting]} onClose={() => setInspecting(null)} />}
          {preview && <Preview run={run} preview={preview} onClose={() => setPreview(null)} />}
        </>,
        overlayHost()
      )}
    </CounterFrame>
  );
}

/** The Camp's Gear door: `of` pieces on the act's curve, `take` of them. */
export function CampGearCounter({ run, take, of, seed, taken, onTaken, onContinue }: { run: RunState; take: number; of: number; seed: number; taken: readonly number[]; onTaken: (slot: number, next: RunState) => void; onContinue: () => void }) {
  const [itemIds] = useState(() => rollCampGear(run.actNumber, of, seededRandom(seed, 'campGear'), heldTypes(run, rosterHeroes)));
  return <ItemCounter run={run} itemIds={itemIds} take={take} title="Gear" eyebrow="The Camp" icon={mapNodeIcon('equipmentReward')} taken={taken} onTaken={onTaken} onContinue={onContinue} />;
}
