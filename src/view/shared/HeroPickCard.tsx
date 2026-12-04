import type { ReactNode } from 'react';
import type { HeroDefinition } from '../../engine/content';
import type { RosterEntry } from '../../run/state';
import { formIdFor, rosterEntryTypes } from '../../run/progression';
import { HeroCard } from './HeroCard';
import { useLongPress } from './MoveTile';
import { levelOf } from '../../run/growth';
import { playSfx } from '../../audio/sfx';

// A run hero as a pick: the hero card, one CTA line under it. Tap acts; HOLD opens `onPreview`.
interface HeroPickCardProps {
  hero: HeroDefinition;
  entry: RosterEntry;
  /** The bottom line: what this tap buys ("+20 Max HP", "Equip", "Teach"). */
  cta: ReactNode;
  ctaClassName?: string;
  /** The seat's item, fused under the face. */
  item?: ReactNode;
  /** Extra row between the card and the CTA. */
  detail?: ReactNode;
  /** Painted over the card's face. */
  overlay?: ReactNode;
  className?: string;
  disabled?: boolean;
  /** Orange ring, for screens that select-then-confirm. */
  selected?: boolean;
  /** HP as a fraction, for screens in a run where wounds matter. */
  hp?: number;
  /** Copies this pick would add, striped on the bar. */
  copyGain?: number;
  /** Copies this pick deals, printed on the card as "×N" (it can differ from the gain when they land as Pages). */
  copyCount?: number;
  onActivate?: () => void;
  onPreview?: () => void;
  ariaLabel?: string;
}

export function HeroPickCard({ hero, entry, cta, ctaClassName, item, detail, overlay, className, disabled, selected, hp, copyGain, copyCount, onActivate, onPreview, ariaLabel }: HeroPickCardProps) {
  // Sounded on the activate, not the press: the same pointerdown starts the hold that only inspects.
  const activate = disabled || !onActivate ? undefined : () => { playSfx('ui.pick'); onActivate(); };
  const longPress = useLongPress(onPreview, activate);
  return (
    <HeroCard
      heroId={hero.id}
      name={hero.name}
      type={rosterEntryTypes(hero, entry)[0]}
      pathId={formIdFor(entry)}
      level={levelOf(entry)}
      hp={hp}
      down={entry.down}
      copies={entry.copies}
      copyGain={copyGain}
      copyCount={copyCount}
      featured={selected}
      locked={disabled}
      disabled={disabled}
      className={['pick-hero-card', className ?? ''].filter(Boolean).join(' ')}
      overlay={overlay}
      item={item}
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-disabled={disabled}
      aria-label={ariaLabel ?? `${hero.name}, level ${levelOf(entry)}`}
      data-roster-id={entry.rosterId}
      data-sfx={disabled ? undefined : 'none'}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !disabled) {
          e.preventDefault();
          activate?.();
        }
      }}
      below={
        <>
          {detail}
          {cta !== null && cta !== undefined && <span className={`hero-card-cta${ctaClassName ? ` ${ctaClassName}` : ''}`}>{cta}</span>}
        </>
      }
      {...longPress}
    />
  );
}

/** Two columns up to four heroes, three past that — keeps the portrait on an integer multiple of its 48px source. */
export function HeroPickGrid({
  count,
  fill,
  columns: forced,
  className,
  children,
}: {
  count: number;
  /** Fill the space between header and CTA, scrolling internally. */
  fill?: boolean;
  /**
   * Override the column count. For a screen that passes `fill` but does not actually own the whole
   * stage — the Event node, which prints the move on offer above the roster and leaves the grid
   * about half the height a rite screen gives it. Two columns there squash the card past what its
   * content needs and `overflow: hidden` eats the name, the types and the CTA without a trace.
   */
  columns?: 2 | 3;
  className?: string;
  children: ReactNode;
}) {
  /*
   * `fill` decides the columns, not the count alone.
   *
   * It was `count > 4 ? 3 : 2`, so a six-hero roster always went to three — and on the screens
   * where this grid OWNS the stage that put six 118x124 cards, portraits at 48px, in the middle of
   * a 570-660px box with ~150-200px of nothing above and below them (measured on the old Crucible, the
   * Forge and the Tutor). The screen's whole question is "which hero", and it was asking it in
   * thumbnails with most of the frame empty.
   *
   * Two columns at six heroes is three rows of ~190px, which fills those boxes almost exactly and
   * buys the 96px portrait the card was already built for. A grid WITHOUT `fill` is embedded in a
   * panel (the roster peek, the run summary) where the room is genuinely tight, so it keeps the
   * old threshold.
   */
  const columns: 2 | 3 = forced ?? (count > (fill ? 6 : 4) ? 3 : 2);
  const classes = ['pick-grid', `pick-cols-${columns}`, fill ? 'is-filling' : '', className ?? ''].filter(Boolean).join(' ');
  return <div className={classes}>{children}</div>;
}
