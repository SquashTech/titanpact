import { useState, type CSSProperties } from 'react';
import { rosterHeroes } from '../../data/content';
import { equipment } from '../../data/equipment';
import { classes } from '../../data/classes';
import { progressionTable } from '../../data/progression';
import type { HeroDefinition } from '../../engine/content';
import { seatCapForAct } from '../../run/equipment';
import { chosenClass } from '../../run/classes';
import { levelOf, xpProgress } from '../../run/growth';
import { chosenEvolutionPaths, rosterEntryTypes, formIdFor } from '../../run/progression';
import { dismissFromReserve, seatFromReserve, ROSTER_CAP, type RunState, type RosterEntry } from '../../run/state';
import { statScaleFor } from '../../run/statScale';
import { getTypeColor, getTypeColorRgb } from '../combat/typeColors';
import { HeroPreviewOverlay } from './HeroPreviewOverlay';
import { HeroPortrait } from '../shared/HeroPortrait';
import { TypeBadge } from '../shared/TypeBadge';
import { SeatPips } from '../shared/SeatPips';
import { CopyPips } from '../shared/MasteryPips';
import { WoundBar, entryHp } from '../shared/WoundBar';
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

/**
 * The deck screen (docs/seats-and-copies.md §2.4): the six seated over the reserve, each seat's
 * items as pips under its hero. Tap a reserve hero, then a seat, to swap them — the seat's items
 * stay in the seat. Tap a hero for the full sheet, a seat's pips for its items.
 */
export function RosterManagementScreen({ run, onRunChange, onClose }: Props) {
  const [inspecting, setInspecting] = useState<{ hero: HeroDefinition; entry: RosterEntry } | null>(null);
  const [editingMoves, setEditingMoves] = useState<string | null>(null);
  const [benchPick, setBenchPick] = useState<string | null>(null);
  const [dismissing, setDismissing] = useState(false);
  const picked = benchPick ? (run.reserve.find((r) => r.rosterId === benchPick) ?? null) : null;
  const openSeats = Math.max(0, ROSTER_CAP - run.roster.length);
  const cap = seatCapForAct(run.actNumber);

  function pickBench(rosterId: string) {
    playSfx('ui.pick');
    setDismissing(false);
    setBenchPick(benchPick === rosterId ? null : rosterId);
  }

  function seat(seatedId?: string) {
    if (!benchPick || !onRunChange) return;
    onRunChange(seatFromReserve(run, benchPick, seatedId));
    setBenchPick(null);
    playSfx('equip');
  }

  function dismiss() {
    if (!benchPick || !onRunChange) return;
    if (!dismissing) {
      setDismissing(true);
      return;
    }
    onRunChange(dismissFromReserve(run, benchPick));
    setBenchPick(null);
    setDismissing(false);
    playSfx('ui.back');
  }

  return (
    <div
      className="log-overlay roster-sheet-overlay"
      onClick={() => {
        if (benchPick) {
          setBenchPick(null);
          return;
        }
        onClose();
      }}
    >
      <div className={`log-panel roster-sheet${picked ? ' is-seating' : ''}`} onClick={(e) => { e.stopPropagation(); setBenchPick(null); }}>
        <div className="log-panel-header roster-sheet-header">
          <span>Roster</span>
        </div>

        <div className="roster-sheet-grid">
          {run.roster.map((entry) => {
            const hero = rosterHeroes[entry.heroId];
            return (
              <RosterSheetCard
                key={entry.rosterId}
                hero={hero}
                entry={entry}
                relicIds={run.relics}
                cap={cap}
                onInspect={() => {
                  if (picked) return seat(entry.rosterId);
                  playSfx('ui.select');
                  setInspecting({ hero, entry });
                }}
                onMoves={onRunChange ? () => setEditingMoves(entry.rosterId) : undefined}
              />
            );
          })}
          {picked &&
            Array.from({ length: openSeats }, (_, i) => (
              <button key={`open-${i}`} type="button" className="deck-open-seat" onClick={(e) => { e.stopPropagation(); seat(); }} aria-label={`Seat ${rosterHeroes[picked.heroId].name}`} />
            ))}
        </div>

        {run.reserve.length > 0 && (
          <section className="deck-reserve" onClick={(e) => e.stopPropagation()}>
            <h4 className="deck-reserve-title">Reserve</h4>
            <div className="deck-reserve-strip">
              {run.reserve.map((entry) => (
                <ReserveCard key={entry.rosterId} entry={entry} selected={benchPick === entry.rosterId} onTap={() => pickBench(entry.rosterId)} />
              ))}
            </div>
          </section>
        )}

        {picked && onRunChange ? (
          <div className="deck-actions" onClick={(e) => e.stopPropagation()}>
            <button className="resolve-button deck-action" onClick={() => setInspecting({ hero: rosterHeroes[picked.heroId], entry: picked })}>
              Info
            </button>
            <button className="resolve-button deck-action" onClick={() => setEditingMoves(picked.rosterId)}>
              Moves
            </button>
            <button className={`resolve-button deck-action is-danger${dismissing ? ' is-armed' : ''}`} onClick={dismiss}>
              {dismissing ? 'Gone for good' : 'Dismiss'}
            </button>
          </div>
        ) : (
          /* The sheet's one way out, pinned to the bottom in thumb reach. */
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
    </div>
  );
}

/** A reserve hero: its figure, level and name, the moves dot. Tap to pick it up. */
function ReserveCard({ entry, selected, onTap }: { entry: RosterEntry; selected: boolean; onTap: () => void }) {
  const hero = rosterHeroes[entry.heroId];
  const types = rosterEntryTypes(hero, entry);
  return (
    <button
      type="button"
      className={`deck-reserve-card${selected ? ' is-selected' : ''}${entry.newMoveIds.length > 0 ? ' is-new' : ''}`}
      style={{ '--hero-rgb': getTypeColorRgb(types[0]) } as CSSProperties}
      data-sfx="none"
      onClick={onTap}
      aria-label={`${hero.name}, level ${levelOf(entry)}`}
    >
      <HeroPortrait heroId={hero.id} pathId={formIdFor(entry)} className="deck-reserve-figure" />
      <span className="deck-reserve-level">
        <small>Lv</small>
        {levelOf(entry)}
      </span>
      <span className="deck-reserve-name">{hero.name}</span>
    </button>
  );
}

interface CardProps {
  hero: HeroDefinition;
  entry: RosterEntry;
  relicIds: readonly string[];
  /** The seat's cap this act. */
  cap: number;
  onInspect: () => void;
  /** Absent on a read-only roster. */
  onMoves?: () => void;
}

/** One hero: the alcove it stands in (tap for the sheet), its seat's items, then its HP and copies. */
function RosterSheetCard({ hero, entry, relicIds, cap, onInspect, onMoves }: CardProps) {
  const level = levelOf(entry);
  const { hp, maxHp } = entryHp(hero, entry, relicIds);
  const form = chosenEvolutionPaths(progressionTable, entry).slice(-1)[0]?.name ?? null;
  const heroClass = chosenClass(classes, entry);
  const types = rosterEntryTypes(hero, entry);

  const label = `${hero.name}, level ${level} — view sheet`;
  const formLine = [form, heroClass?.name.replace('Class - ', '')].filter(Boolean).join(' · ');

  return (
    <div
      className={`roster-sheet-card${entry.down ? ' is-down' : ''}`}
      style={{ '--hero-color': getTypeColor(types[0]), '--hero-rgb': getTypeColorRgb(types[0]) } as CSSProperties}
    >
      <div className="roster-sheet-top">
        <button type="button" className="roster-sheet-alcove" data-sfx="none" onClick={onInspect} aria-label={label}>
          <HeroPortrait heroId={hero.id} pathId={formIdFor(entry)} className="roster-sheet-figure" />
          <span className="roster-sheet-level">
            <small>Lv</small>
            {level}
          </span>
          <span className="roster-sheet-types">
            {types.map((t) => (
              <TypeBadge key={t} type={t} iconOnly />
            ))}
          </span>
          {entry.down && <span className="roster-sheet-down">Down</span>}
          {entry.blessed && <BlessingMark className="roster-sheet-blessing" />}
          {/* The level's bar, laid along the alcove's floor. */}
          <span className="roster-sheet-xp" aria-hidden="true">
            <span style={{ width: `${Math.round(xpProgress(entry.xp) * 100)}%` }} />
          </span>
        </button>

        {onMoves && (
          <button
            type="button"
            className={`roster-sheet-moves${entry.newMoveIds.length > 0 ? ' is-new' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              playSfx('ui.select');
              onMoves();
            }}
          >
            Moves
          </button>
        )}

        <div className="roster-sheet-seat">
          <SeatPips items={entry.equipment} cap={cap} />
        </div>
      </div>

      <button type="button" className="roster-sheet-foot" data-sfx="none" onClick={onInspect} aria-label={label} tabIndex={-1}>
        <span className="roster-sheet-ident">
          <span className="roster-sheet-name">{hero.name}</span>
          {formLine && <span className="roster-sheet-form">{formLine}</span>}
        </span>
        <WoundBar hp={hp} maxHp={maxHp} figure className="roster-sheet-hp" />
        <CopyPips copies={entry.copies} marked className="roster-sheet-mastery" />
      </button>
    </div>
  );
}
