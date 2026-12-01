import type { CSSProperties, HTMLAttributes, ReactNode, Ref } from 'react';
import type { TypeId } from '../../engine/content';
import { getTypeColorRgb } from '../combat/typeColors';
import { HeroPortrait } from './HeroPortrait';
import { hpTier } from './StatBars';
import './heroCard.css';

// The one way a hero is shown in a picker or a list (chosen 2026-11-30, per user direction, from
// art/concepts/draft-screen/ and art/concepts/hero-card/): ink rim, the type's colour behind the
// figure, a white name plate; orange ring when featured, green plate when chosen.
export interface HeroCardProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
  heroId: string;
  name: string;
  /** The colour behind the figure. */
  type: TypeId;
  pathId?: string | null;
  level?: number;
  /** HP as a fraction: a bar hangs under the card with the level on a medal at its head. */
  hp?: number | null;
  down?: boolean;
  featured?: boolean;
  chosen?: boolean;
  /** Not owned, or not offered: drawn faded. Still tappable unless `disabled`. */
  locked?: boolean;
  disabled?: boolean;
  size?: 'sm' | 'md' | 'lg';
  /** Its place in a hand dealt off one stack. */
  deal?: number;
  /** The top-right corner: a mark, an arrow, a badge. */
  corner?: ReactNode;
  /** Under the name, inside the plate. */
  plate?: ReactNode;
  /** The seat's item, fused under the face (SeatPlate). */
  item?: ReactNode;
  /** Under the card. */
  below?: ReactNode;
  /** Painted over the face (a stamp, a glow). */
  overlay?: ReactNode;
  seed?: string;
  as?: 'button' | 'div';
  cardRef?: Ref<HTMLButtonElement & HTMLDivElement>;
}

export function HeroCard({
  heroId,
  name,
  type,
  pathId,
  level,
  hp,
  down,
  featured,
  chosen,
  locked,
  disabled,
  size = 'md',
  deal,
  corner,
  plate,
  item,
  below,
  overlay,
  seed,
  as = 'div',
  cardRef,
  className,
  style,
  ...rest
}: HeroCardProps) {
  const fraction = hp === null || hp === undefined ? null : down ? 0 : Math.max(0, Math.min(1, hp));
  const classes = [
    'hero-card',
    `is-${size}`,
    featured ? 'is-featured' : '',
    chosen ? 'is-chosen' : '',
    locked ? 'is-locked' : '',
    disabled ? 'is-disabled' : '',
    down ? 'is-down' : '',
    deal !== undefined ? 'is-dealt' : '',
    item ? 'has-item' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');
  const vars = { '--type-rgb': getTypeColorRgb(type), ...(deal !== undefined ? { '--deal-i': deal } : {}), ...style } as CSSProperties;
  const body = (
    <>
      <span className="hero-card-face">
        <span className="hero-card-art">
          <HeroPortrait heroId={heroId} pathId={pathId} seed={seed} className="hero-card-portrait" />
          {level !== undefined && fraction === null && <span className="hero-card-level">{level}</span>}
          {(corner || chosen || down) && (
            <span className="hero-card-corner">{corner ?? (down ? <span className="hero-card-downmark" /> : <span className="hero-card-check" />)}</span>
          )}
        </span>
        <span className="hero-card-plate">
          <span className="hero-card-name">{name}</span>
          {plate}
        </span>
        {overlay}
      </span>
      {item}
      {fraction !== null && (
        <span className={`hero-card-hp ${hpTier(fraction)}${level !== undefined ? ' has-medal' : ''}`}>
          {level !== undefined && <span className="hero-card-medal">{level}</span>}
          <span className="hero-card-hp-track">
            <span className="hero-card-hp-fill" style={{ width: `${fraction * 100}%` }} />
          </span>
        </span>
      )}
      {below}
    </>
  );
  if (as === 'button') {
    return (
      <button ref={cardRef} type="button" className={classes} style={vars} disabled={disabled} {...rest}>
        {body}
      </button>
    );
  }
  return (
    <div ref={cardRef} className={classes} style={vars} {...rest}>
      {body}
    </div>
  );
}
