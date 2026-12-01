import { useRef, useState, type CSSProperties } from 'react';
import { rosterHeroes } from '../../data/content';
import { equipment } from '../../data/equipment';
import type { HeroDefinition } from '../../engine/content';
import type { EquipmentDefinition, EquipmentLoadout } from '../../run/equipment';
import { levelOf } from '../../run/growth';
import { rosterEntryTypes, formIdFor } from '../../run/progression';
import { dismissFromReserve, seatFromReserve, ROSTER_CAP, type RunState, type RosterEntry } from '../../run/state';
import { statScaleFor } from '../../run/statScale';
import { HeroPreviewOverlay } from './HeroPreviewOverlay';
import { HeroCard } from '../shared/HeroCard';
import { ItemPiece, RARITY_COLOR_VARS } from '../shared/EquipmentBox';
import { ItemDetailOverlay } from '../shared/ItemDossier';
import { entryHp } from '../shared/WoundBar';
import { BlessingMark } from '../shared/BlessingMark';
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

/**
 * The deck screen (docs/seats-and-copies.md §2.4), Clash Royale's: the six seats in a framed deck,
 * each with its item hanging under it, the reserve below. Tap a card for Info / Moves (and Use on a
 * reserve hero); Use lifts it to the tray and the seats wiggle; tap a seat to swap. The item stays
 * in the seat.
 */
export function RosterManagementScreen({ run, onRunChange, onClose }: Props) {
  const [inspecting, setInspecting] = useState<{ hero: HeroDefinition; entry: RosterEntry } | null>(null);
  const [editingMoves, setEditingMoves] = useState<string | null>(null);
  const [menu, setMenu] = useState<Menu>(null);
  const [using, setUsing] = useState<string | null>(null);
  const [dismissing, setDismissing] = useState(false);
  const [readingItem, setReadingItem] = useState<EquipmentDefinition | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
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
      <div className={`deck-sheet${lifted ? ' is-using' : ''}`} onClick={(e) => { e.stopPropagation(); setMenu(null); }}>
        <h2 className="deck-title">Roster</h2>

        <div ref={scroller} className={`deck-scroll${menu?.where === 'reserve' ? ' has-menu' : ''}`}>
          <section className="deck-frame">
            {run.roster.map((entry, i) => (
              <div key={entry.rosterId} className="deck-seat" style={{ '--i': i } as CSSProperties}>
                <SeatHero
                  entry={entry}
                  index={i}
                  relicIds={run.relics}
                  open={menu?.rosterId === entry.rosterId}
                  onTap={() => (lifted ? seat(entry.rosterId) : openMenu(entry.rosterId, 'seat'))}
                />
                {lifted && <span className="deck-swap-mark" aria-hidden="true">⇄</span>}
                <SeatItem items={entry.equipment} onRead={setReadingItem} />
                {menuFor(entry, 'seat')}
              </div>
            ))}
            {Array.from({ length: openSeats }, (_, i) => (
              <div key={`open-${i}`} className="deck-seat is-open" style={{ '--i': run.roster.length + i } as CSSProperties}>
                <button
                  type="button"
                  className="deck-open-seat"
                  disabled={!lifted}
                  onClick={(e) => {
                    e.stopPropagation();
                    seat();
                  }}
                  aria-label={lifted ? `Seat ${rosterHeroes[lifted.heroId].name}` : 'Open seat'}
                />
                <SeatItem items={run.openSeats[i] ?? []} onRead={setReadingItem} />
              </div>
            ))}
          </section>

          {run.reserve.length > 0 && (
            <section className="deck-reserve">
              <h3 className="deck-reserve-title">Reserve</h3>
              <div className="deck-reserve-grid">
                {run.reserve.map((entry) => (
                  <div key={entry.rosterId} className="deck-reserve-cell">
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

/** A seated hero: its card, HP under it. */
function SeatHero({ entry, index, relicIds, open, onTap }: { entry: RosterEntry; index: number; relicIds: readonly string[]; open: boolean; onTap: () => void }) {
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
      size="sm"
      deal={index}
      featured={open}
      className={`deck-seat-hero${entry.newMoveIds.length > 0 ? ' is-new' : ''}`}
      data-sfx="none"
      onClick={(e) => {
        e.stopPropagation();
        onTap();
      }}
      aria-label={`${hero.name}, level ${level}`}
      corner={entry.blessed ? <BlessingMark className="roster-deck-blessing" /> : undefined}
    />
  );
}

/** The seat's item, hung under the card; a tap reads it. Room for one — a second is shown as a count. */
function SeatItem({ items, onRead }: { items: EquipmentLoadout; onRead: (item: EquipmentDefinition) => void }) {
  const item = items[0] ? equipment[items[0]] : undefined;
  if (!item) return <span className="deck-item is-empty" aria-label="No item" />;
  return (
    <button
      type="button"
      className="deck-item"
      style={{ '--rarity': RARITY_COLOR_VARS[item.rarity] } as CSSProperties}
      onClick={(e) => {
        e.stopPropagation();
        playSfx('ui.pick');
        onRead(item);
      }}
      aria-label={item.name}
    >
      <span className="deck-item-icon">
        <ItemPiece item={item} />
      </span>
      <span className="deck-item-name">{item.name}</span>
      {items.length > 1 && <span className="deck-item-more">+{items.length - 1}</span>}
    </button>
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
