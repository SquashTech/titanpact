import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { rosterHeroes } from '../../data/content';
import { equipment } from '../../data/equipment';
import type { HeroDefinition } from '../../engine/content';
import type { EquipmentDefinition } from '../../run/equipment';
import { levelOf } from '../../run/growth';
import { rosterEntryTypes, formIdFor } from '../../run/progression';
import { dismissFromReserve, moveToOpenSeat, seatFromReserve, sendToReserve, swapSeats, MIN_SEATED, ROSTER_CAP, type RunState, type RosterEntry } from '../../run/state';
import { statScaleFor } from '../../run/statScale';
import { HeroPreviewOverlay } from './HeroPreviewOverlay';
import { HeroCard } from '../shared/HeroCard';
import { SeatPlate } from '../shared/SeatPlate';
import { holderFits } from '../shared/holderFits';
import { ItemDetailOverlay } from '../shared/ItemDossier';
import { entryHp } from '../shared/WoundBar';
import { playSfx } from '../../audio/sfx';
import { MovesLoadoutOverlay } from './MovesLoadoutOverlay';
import './deckScreen.css';

interface Props {
  run: RunState;
  /** Given, heroes can be seated and loadouts edited; absent, the screen only reads. */
  onRunChange?: (next: RunState) => void;
  onClose: () => void;
}

/** A card tapped open: its menu hangs under it. */
type Menu = { rosterId: string; where: 'seat' | 'reserve' } | null;

/** A card held up and carried; `x`/`y` are the ghost's top-left in the sheet's own units. */
type Drag = { rosterId: string; from: 'seat' | 'reserve'; x: number; y: number; width: number; over: string | null };

const HOLD_MS = 320;
const HOLD_SLOP = 8;
const EDGE = 56;

/**
 * The deck screen (docs/seats-and-copies.md §2.4), Clash Royale's: the six seats in a framed deck,
 * each with its item hanging under it, the reserve below. Tap a card for Info / Moves (and Use on a
 * reserve hero); Use lifts it to the tray and the seats wiggle; tap a seat to swap. Or hold any card
 * and carry it to another seat, an open one, or the reserve. The items always stay in the seat.
 */
export function RosterManagementScreen({ run, onRunChange, onClose }: Props) {
  const [inspecting, setInspecting] = useState<{ hero: HeroDefinition; entry: RosterEntry } | null>(null);
  const [editingMoves, setEditingMoves] = useState<string | null>(null);
  const [menu, setMenu] = useState<Menu>(null);
  const [using, setUsing] = useState<string | null>(null);
  const [dismissing, setDismissing] = useState(false);
  const [readingItem, setReadingItem] = useState<EquipmentDefinition | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const hold = useRef<{ timer: number; x: number; y: number } | null>(null);
  const grab = useRef({ dx: 0, dy: 0, scale: 1, clientY: 0 });
  const dragRef = useRef<Drag | null>(null);
  dragRef.current = drag;
  const runRef = useRef(run);
  runRef.current = run;
  const lifted = using ? (run.reserve.find((r) => r.rosterId === using) ?? null) : null;
  const openSeats = Math.max(0, ROSTER_CAP - run.roster.length);

  function openMenu(rosterId: string, where: 'seat' | 'reserve') {
    playSfx('ui.pick');
    setDismissing(false);
    setMenu(menu?.rosterId === rosterId ? null : { rosterId, where });
  }

  function info(entry: RosterEntry) {
    playSfx('ui.select');
    setMenu(null);
    setInspecting({ hero: rosterHeroes[entry.heroId], entry });
  }

  function moves(rosterId: string) {
    playSfx('ui.select');
    setMenu(null);
    setEditingMoves(rosterId);
  }

  function use(rosterId: string) {
    playSfx('ui.pick');
    setMenu(null);
    setUsing(rosterId);
    // The seats are what is tapped next.
    scroller.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function seat(seatedId?: string) {
    if (!using || !onRunChange) return;
    onRunChange(seatFromReserve(run, using, seatedId));
    setUsing(null);
    playSfx('equip');
  }

  function dismiss(rosterId: string) {
    if (!onRunChange) return;
    if (!dismissing) {
      setDismissing(true);
      return;
    }
    onRunChange(dismissFromReserve(run, rosterId));
    setMenu(null);
    setDismissing(false);
    playSfx('ui.back');
  }

  function dropTargetAt(clientX: number, clientY: number): string | null {
    const el = document.elementFromPoint(clientX, clientY);
    return el?.closest<HTMLElement>('[data-drop]')?.dataset.drop ?? null;
  }

  function place(clientX: number, clientY: number) {
    const box = sheet.current?.getBoundingClientRect();
    const cur = dragRef.current;
    if (!box || !cur) return;
    const { dx, dy, scale } = grab.current;
    grab.current.clientY = clientY;
    setDrag({ ...cur, x: (clientX - box.left) / scale - dx, y: (clientY - box.top) / scale - dy, over: dropTargetAt(clientX, clientY) });
  }

  function drop(target: string | null) {
    const cur = dragRef.current;
    setDrag(null);
    if (!cur || !target || !onRunChange) return;
    const r = runRef.current;
    const [kind, id] = target.split(':');
    let next: RunState | null = null;
    if (cur.from === 'seat') {
      if (kind === 'seat' && id !== cur.rosterId) next = swapSeats(r, cur.rosterId, id);
      else if (kind === 'open') next = moveToOpenSeat(r, cur.rosterId, Number(id));
      else if (kind === 'reserve' && r.roster.length > MIN_SEATED) next = sendToReserve(r, cur.rosterId);
    } else if (kind === 'seat') next = seatFromReserve(r, cur.rosterId, id);
    else if (kind === 'open') next = seatFromReserve(r, cur.rosterId);
    if (next) {
      onRunChange(next);
      playSfx('equip');
    }
  }

  function startHold(e: ReactPointerEvent<HTMLElement>, rosterId: string, from: 'seat' | 'reserve') {
    if (!onRunChange || lifted || e.button !== 0 || (e.target as HTMLElement).closest('.deck-menu')) return;
    const card = e.currentTarget;
    const { clientX, clientY } = e;
    const timer = window.setTimeout(() => {
      hold.current = null;
      const box = sheet.current?.getBoundingClientRect();
      if (!box || !sheet.current) return;
      const scale = box.width / sheet.current.offsetWidth || 1;
      const rect = card.getBoundingClientRect();
      grab.current = { dx: (clientX - rect.left) / scale, dy: (clientY - rect.top) / scale, scale, clientY };
      setMenu(null);
      navigator.vibrate?.(12);
      playSfx('ui.pick');
      const next: Drag = { rosterId, from, width: card.offsetWidth, x: (rect.left - box.left) / scale, y: (rect.top - box.top) / scale, over: null };
      dragRef.current = next;
      setDrag(next);
    }, HOLD_MS);
    hold.current = { timer, x: clientX, y: clientY };
  }

  function cancelHold(e?: ReactPointerEvent<HTMLElement>) {
    const h = hold.current;
    if (!h) return;
    if (e && e.type === 'pointermove' && Math.hypot(e.clientX - h.x, e.clientY - h.y) < HOLD_SLOP) return;
    window.clearTimeout(h.timer);
    hold.current = null;
  }

  const dragging = drag !== null;
  useEffect(() => {
    if (!dragging) return;
    const move = (e: PointerEvent) => place(e.clientX, e.clientY);
    const up = (e: PointerEvent) => {
      drop(e.type === 'pointerup' ? dropTargetAt(e.clientX, e.clientY) : null);
      // The lift's own click must not open a menu.
      const swallow = (c: MouseEvent) => { c.stopPropagation(); c.preventDefault(); };
      window.addEventListener('click', swallow, { capture: true, once: true });
      window.setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 60);
    };
    const noScroll = (e: TouchEvent) => e.preventDefault();
    let frame = 0;
    const edgeScroll = () => {
      const box = scroller.current?.getBoundingClientRect();
      const y = grab.current.clientY;
      if (box && scroller.current) {
        if (y < box.top + EDGE) scroller.current.scrollTop -= 8;
        else if (y > box.bottom - EDGE) scroller.current.scrollTop += 8;
      }
      frame = requestAnimationFrame(edgeScroll);
    };
    frame = requestAnimationFrame(edgeScroll);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    window.addEventListener('touchmove', noScroll, { passive: false });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      window.removeEventListener('touchmove', noScroll);
    };
  }, [dragging]);

  function holdProps(rosterId: string, from: 'seat' | 'reserve') {
    return {
      onPointerDown: (e: ReactPointerEvent<HTMLElement>) => startHold(e, rosterId, from),
      onPointerMove: cancelHold,
      onPointerUp: () => cancelHold(),
      onPointerCancel: () => cancelHold(),
    };
  }

  function dropClass(target: string, source?: string) {
    if (!drag) return '';
    return `${drag.over === target ? ' is-drop-over' : ''}${source === drag.rosterId ? ' is-dragging' : ''}`;
  }

  const dragged = drag ? (run.roster.find((r) => r.rosterId === drag.rosterId) ?? run.reserve.find((r) => r.rosterId === drag.rosterId)) : undefined;

  function menuFor(entry: RosterEntry, where: 'seat' | 'reserve') {
    if (menu?.rosterId !== entry.rosterId) return null;
    return (
      <div className="deck-menu" ref={(el) => { if (el) window.setTimeout(() => el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 200); }} onClick={(e) => e.stopPropagation()}>
        <button type="button" className="deck-menu-btn is-info" onClick={() => info(entry)}>
          Info
        </button>
        {onRunChange && (
          <button type="button" className={`deck-menu-btn is-moves${entry.newMoveIds.length > 0 ? ' is-new' : ''}`} onClick={() => moves(entry.rosterId)}>
            Moves
          </button>
        )}
        {onRunChange && where === 'reserve' && (
          <>
            <button type="button" className="deck-menu-btn is-use" onClick={() => use(entry.rosterId)}>
              Use
            </button>
            <button type="button" className={`deck-menu-btn is-dismiss${dismissing ? ' is-armed' : ''}`} onClick={() => dismiss(entry.rosterId)}>
              {dismissing ? 'Gone for good' : 'Dismiss'}
            </button>
          </>
        )}
      </div>
    );
  }

  return (
    <div
      className="log-overlay deck-overlay"
      onClick={() => {
        if (menu || using) {
          setMenu(null);
          setUsing(null);
          return;
        }
        onClose();
      }}
    >
      <div
        ref={sheet}
        className={`deck-sheet${lifted ? ' is-using' : ''}${drag ? ' is-carrying' : ''}`}
        onClick={(e) => { e.stopPropagation(); setMenu(null); }}
        onContextMenu={(e) => e.preventDefault()}
      >
        <h2 className="deck-title">Roster</h2>

        {drag && dragged && (
          <div className="deck-ghost" style={{ left: drag.x, top: drag.y, width: drag.width }} aria-hidden="true">
            <ReserveCard entry={dragged} selected lifted={false} onTap={() => {}} />
          </div>
        )}


        <div ref={scroller} className={`deck-scroll${menu?.where === 'reserve' ? ' has-menu' : ''}`}>
          <section className="deck-frame">
            {run.roster.map((entry, i) => (
              <div
                key={entry.rosterId}
                className={`deck-seat${dropClass(`seat:${entry.rosterId}`, entry.rosterId)}`}
                style={{ '--i': i } as CSSProperties}
                data-drop={`seat:${entry.rosterId}`}
                {...holdProps(entry.rosterId, 'seat')}
              >
                <SeatHero
                  entry={entry}
                  index={i}
                  relicIds={run.relics}
                  open={menu?.rosterId === entry.rosterId}
                  onTap={() => (lifted ? seat(entry.rosterId) : openMenu(entry.rosterId, 'seat'))}
                  onReadItem={setReadingItem}
                />
                {lifted && <span className="deck-swap-mark" aria-hidden="true">⇄</span>}
                {menuFor(entry, 'seat')}
              </div>
            ))}
            {Array.from({ length: openSeats }, (_, i) => (
              <div key={`open-${i}`} className={`deck-seat is-open${dropClass(`open:${i}`)}`} style={{ '--i': run.roster.length + i } as CSSProperties} data-drop={`open:${i}`}>
                <button
                  type="button"
                  className="deck-open-seat"
                  disabled={!lifted}
                  onClick={(e) => {
                    e.stopPropagation();
                    seat();
                  }}
                  aria-label={lifted ? `Bring in ${rosterHeroes[lifted.heroId].name}` : 'Open place'}
                />
                <SeatPlate items={run.openSeats[i] ?? []} onRead={setReadingItem} />
              </div>
            ))}
          </section>

          {(run.reserve.length > 0 || (drag?.from === 'seat' && run.roster.length > MIN_SEATED)) && (
            <section className={`deck-reserve${dropClass('reserve')}`} data-drop="reserve">
              <h3 className="deck-reserve-title">Reserve</h3>
              <div className="deck-reserve-grid">
                {run.reserve.map((entry) => (
                  <div key={entry.rosterId} className={`deck-reserve-cell${dropClass('', entry.rosterId)}`} {...holdProps(entry.rosterId, 'reserve')}>
                    <ReserveCard
                      entry={entry}
                      selected={menu?.rosterId === entry.rosterId}
                      lifted={using === entry.rosterId}
                      onTap={() => !lifted && openMenu(entry.rosterId, 'reserve')}
                    />
                    {menuFor(entry, 'reserve')}
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {lifted ? (
          <div className="deck-tray" onClick={(e) => e.stopPropagation()}>
            <div className="deck-tray-card">
              <ReserveCard entry={lifted} selected lifted={false} onTap={() => setUsing(null)} />
            </div>
            <button type="button" className="deck-menu-btn is-cancel" onClick={() => setUsing(null)}>
              Cancel
            </button>
          </div>
        ) : (
          <button className="resolve-button roster-close-button" onClick={onClose}>
            Close
          </button>
        )}
      </div>

      {inspecting && (
        <HeroPreviewOverlay
          hero={inspecting.hero}
          entry={inspecting.entry}
          equipmentLookup={equipment}
          relicIds={run.relics}
          scale={statScaleFor(run)}
          onClose={() => setInspecting(null)}
        />
      )}

      {editingMoves && onRunChange && (
        <MovesLoadoutOverlay run={run} rosterId={editingMoves} onRunChange={onRunChange} onClose={() => setEditingMoves(null)} />
      )}

      <ItemDetailOverlay item={readingItem} onClose={() => setReadingItem(null)} />
    </div>
  );
}

/** A seated hero: its card, its item under it. */
function SeatHero({ entry, index, relicIds, open, onTap, onReadItem }: { entry: RosterEntry; index: number; relicIds: readonly string[]; open: boolean; onTap: () => void; onReadItem: (item: EquipmentDefinition) => void }) {
  const hero = rosterHeroes[entry.heroId];
  const level = levelOf(entry);
  const { hp, maxHp } = entryHp(hero, entry, relicIds);
  return (
    <HeroCard
      as="button"
      heroId={hero.id}
      name={hero.name}
      type={rosterEntryTypes(hero, entry)[0]}
      pathId={formIdFor(entry)}
      level={level}
      hp={maxHp > 0 ? hp / maxHp : 0}
      down={entry.down}
      copies={entry.copies}
      size="sm"
      deal={index}
      featured={open}
      item={<SeatPlate items={entry.equipment} onRead={onReadItem} unfit={!holderFits(hero, entry, equipment[entry.equipment[0]])} />}
      className={`deck-seat-hero${entry.newMoveIds.length > 0 ? ' is-new' : ''}`}
      data-sfx="none"
      onClick={(e) => {
        e.stopPropagation();
        onTap();
      }}
      aria-label={`${hero.name}, level ${level}`}
    />
  );
}

/** A reserve hero's card. */
function ReserveCard({ entry, selected, lifted, onTap }: { entry: RosterEntry; selected: boolean; lifted: boolean; onTap: () => void }) {
  const hero = rosterHeroes[entry.heroId];
  return (
    <HeroCard
      as="button"
      heroId={hero.id}
      name={hero.name}
      type={rosterEntryTypes(hero, entry)[0]}
      pathId={formIdFor(entry)}
      level={levelOf(entry)}
      copies={entry.copies}
      size="sm"
      featured={selected}
      locked={lifted}
      className={`deck-reserve-hero${entry.newMoveIds.length > 0 ? ' is-new' : ''}`}
      data-sfx="none"
      onClick={(e) => {
        e.stopPropagation();
        onTap();
      }}
      aria-label={`${hero.name}, level ${levelOf(entry)}`}
    />
  );
}
