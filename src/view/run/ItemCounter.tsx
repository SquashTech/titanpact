import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { playSfx } from '../../audio/sfx';
import { rosterHeroes } from '../../data/content';
import { equipment } from '../../data/equipment';
import { rollCampGear } from '../../run/camp';
import { seatCapForAct } from '../../run/equipment';
import { anyoneCanReceive, seatItem } from '../../run/runProgress';
import type { RosterEntry, RunState } from '../../run/state';
import { ItemPiece, RARITY_COLOR_VARS, RARITY_LABELS } from '../shared/EquipmentBox';
import { HeroPickCard, HeroPickGrid } from '../shared/HeroPickCard';
import { useLongPress } from '../shared/MoveTile';
import { NodeMotes } from '../shared/NodeStage';
import { overlayHost } from '../shared/overlayHost';
import { seededRandom } from '../shared/seededRandom';
import { EquipChoiceCard, EquipInspectOverlay } from './EquipChoiceCard';
import { Preview, SeatGauge, useItemReceipts, type PreviewState } from './gearShared';
import { mapNodeIcon } from './mapNodeArt';
import './campNode.css';

// An item pick (docs/seats-and-copies.md §4): pieces on a counter, the six seats above. Pick a piece,
// then a seat, and it lands there — until `take` are placed. Treasure, the Hoard and the Camp's Gear
// door are all this screen.

const BURST_MS = 700;

interface CounterProps {
  run: RunState;
  itemIds: readonly string[];
  take: number;
  title: string;
  eyebrow: string;
  icon?: string;
  /** The frame's colour. */
  color?: string;
  /** Slots already taken, held by the caller so a reload neither repays nor forgets them. */
  taken: readonly number[];
  onTaken: (slot: number, next: RunState) => void;
  onContinue: () => void;
}

function CounterFrame({ title, eyebrow, icon, color, done, onContinue, children }: { title: string; eyebrow: string; icon?: string; color: string; done: boolean; onContinue: () => void; children: ReactNode }) {
  return (
    <div className="node-screen rite-screen is-camp camp-node-screen camp-counter-screen" style={{ '--rite-color': color } as CSSProperties}>
      <span className="node-sky camp-ground" aria-hidden="true" />
      <NodeMotes count={10} />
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
        <button className="resolve-button" onClick={onContinue}>
          Continue
        </button>
      )}
    </div>
  );
}

/** A piece on the counter: tap picks it, hold reads it whole. */
function CounterGood({ itemId, picked, gone, isTaken, onPick, onInspect }: { itemId: string; picked: boolean; gone: boolean; isTaken: boolean; onPick: () => void; onInspect: () => void }) {
  const item = equipment[itemId];
  const longPress = useLongPress(onInspect, gone ? undefined : onPick);
  if (!item) return null;
  return (
    <button
      type="button"
      className={`counter-good is-gear${picked ? ' is-picked' : ''}${gone ? ' is-sold' : ''}`}
      style={{ '--rarity-color': RARITY_COLOR_VARS[item.rarity] } as CSSProperties}
      aria-disabled={gone}
      data-sfx="none"
      {...longPress}
    >
      <span className="counter-good-art is-piece">
        <ItemPiece item={item} />
      </span>
      <span className="counter-good-words">
        <span className="counter-good-name">{item.name}</span>
        <span className="counter-good-price is-note">{isTaken ? 'Taken' : RARITY_LABELS[item.rarity]}</span>
      </span>
    </button>
  );
}

/** Pick a piece, then a seat. */
export function ItemCounter({ run, itemIds, take, title, eyebrow, icon, color = '#ec9640', taken, onTaken, onContinue }: CounterProps) {
  const [pick, setPick] = useState<number | null>(null);
  const [inspecting, setInspecting] = useState<string | null>(null);
  const [flare, setFlare] = useState<string | null>(null);
  const [preview, setPreview] = useState<PreviewState | null>(null);

  const full = taken.length >= Math.min(take, itemIds.length);
  const item = pick !== null && !taken.includes(pick) && !full ? equipment[itemIds[pick]] : undefined;
  const receipts = useItemReceipts(run, !!item);
  // Done at the count, or when every seat is full.
  const done = full || !anyoneCanReceive(run);
  const cap = seatCapForAct(run.actNumber);

  useEffect(() => {
    if (!flare) return;
    const timer = window.setTimeout(() => setFlare(null), BURST_MS);
    return () => window.clearTimeout(timer);
  }, [flare]);

  function handleSeat(entry: RosterEntry) {
    if (pick === null || !item || receipts.get(entry.rosterId)?.kind !== 'take') return;
    const landed = seatItem(run, entry.rosterId, item.id, equipment);
    playSfx('equip');
    setFlare(entry.rosterId);
    setPick(null);
    onTaken(pick, landed);
  }

  return (
    <CounterFrame title={title} eyebrow={eyebrow} icon={icon} color={color} done={done} onContinue={onContinue}>
      <div className="hall-counter-room is-gear camp-counter-room">
        <div className="counter-focus">{item && <EquipChoiceCard key={item.id} item={item} revealDelayMs={0} labelled showcase onInspect={() => setInspecting(item.id)} />}</div>

        <HeroPickGrid count={run.roster.length} columns={3} fill className="counter-roster">
          {run.roster.map((entry) => {
            const hero = rosterHeroes[entry.heroId];
            const open = !!item && receipts.get(entry.rosterId)?.kind === 'take';
            const cta = item ? (open ? 'Seat' : 'Full') : `${entry.equipment.length}/${cap}`;
            return (
              <HeroPickCard
                key={entry.rosterId}
                hero={hero}
                entry={entry}
                disabled={!!item && !open}
                className={[item && open ? 'is-offered' : '', flare === entry.rosterId ? 'is-blessed' : ''].filter(Boolean).join(' ') || undefined}
                onActivate={item ? () => handleSeat(entry) : () => setPreview({ hero, entry })}
                onPreview={() => setPreview({ hero, entry })}
                ariaLabel={`${hero.name} — ${cta}`}
                ctaClassName={open ? 'is-accent' : undefined}
                overlay={flare === entry.rosterId ? <span className="blessing-flare" aria-hidden="true" /> : undefined}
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
              picked={pick === i}
              gone={taken.includes(i) || full}
              isTaken={taken.includes(i)}
              onPick={() => {
                playSfx('ui.pick');
                setPick(pick === i ? null : i);
              }}
              onInspect={() => setInspecting(id)}
            />
          ))}
        </div>
      </div>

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
  const [itemIds] = useState(() => rollCampGear(run.actNumber, of, seededRandom(seed, 'campGear')));
  return <ItemCounter run={run} itemIds={itemIds} take={take} title="Gear" eyebrow="The Camp" icon={mapNodeIcon('equipmentReward')} taken={taken} onTaken={onTaken} onContinue={onContinue} />;
}
