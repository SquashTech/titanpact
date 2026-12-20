import type { CSSProperties } from 'react';
import { heroArt, heroPoses } from './heroArt';
import { evolutionArt, evolutionPoses } from './evolutionArt';
import { isGuardianId } from '../../data/enemies';
import { lookFilter, useWornLook } from './looks';

interface Props {
  heroId: string;
  className: string;
  /** Idle-breath seed; combat passes `combatantId` so two identical goblins don't breathe in lockstep. */
  seed?: string;
  /** Which frame to draw. Falls back to the idle frame for a hero that has no art for the pose asked for; `closed` is the Titan's Eyes' alone. */
  pose?: 'idle' | 'attack' | 'hurt' | 'closed';
  /** An Evolution path: its own form is drawn where one exists (evolutionArt.ts), the hero's sprite where not. */
  pathId?: string | null;
  /** A look to draw it in, over the one it wears; null draws its own colours. */
  look?: string | null;
}

/** FNV-1a; only feeds cosmetic jitter. */
function hashSeed(key: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return Math.abs(h);
}

/**
 * Renders nothing for heroes without art, so callers can place it unconditionally.
 */
export function HeroPortrait({ heroId, className, seed, pose = 'idle', pathId, look }: Props) {
  const worn = useWornLook(heroId);
  const lookId = look === undefined ? worn : look;
  const h = hashSeed(seed ?? heroId);
  const idleStyle = {
    '--idle-phase': ((h % 97) / 97).toFixed(3),
    '--idle-rate': (0.85 + ((h >>> 7) % 31) / 100).toFixed(2),
    ...(lookId ? { '--look': lookFilter(lookId) } : {}),
  } as CSSProperties;
  // A form draws its own frame, then the hero's (a flash of the old look beats a pose that never moves), then its idle.
  const posed = pose === 'attack' || pose === 'hurt' || pose === 'closed' ? (pathId && pose !== 'closed' ? evolutionPoses[pathId]?.[pose] : undefined) ?? heroPoses[heroId]?.[pose] : undefined;
  const src = posed ?? (pathId ? evolutionArt[pathId] : undefined) ?? heroArt[heroId];
  if (!src) return null;
  // draggable={false} as well as CSS `-webkit-user-drag: none` (WebKit-only): a drag ghost eats the long-press.
  const classes = `${className}${isGuardianId(heroId) ? ' guardian-sprite' : ''}${lookId ? ' has-look' : ''}`;
  return <img className={classes} src={src} alt="" style={idleStyle} draggable={false} />;
}
