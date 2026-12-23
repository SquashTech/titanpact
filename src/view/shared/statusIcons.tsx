import { useId, type ReactNode } from 'react';
import type { StatusDefinition } from '../../engine/content';
import { statuses } from '../../data/statuses';
import { getTypeColor } from '../combat/typeColors';
import { ELEMENT_PATHS, FLAME } from './elementIcons';

// Elemental Force ids are `${Type}Force` (src/data/statuses.ts); stripping the suffix lets Force
// chips reuse the type's own colour and element glyph instead of fifteen authored entries.
const FORCE_ID_SUFFIX = 'Force';

function forceStatusType(statusId: string): string | undefined {
  if (!statusId.endsWith(FORCE_ID_SUFFIX)) return undefined;
  const base = statusId.slice(0, -FORCE_ID_SUFFIX.length);
  return ELEMENT_PATHS[base] ? base : undefined;
}

// The nine authored statuses: 24x24, `currentColor` only, nothing finer than ~2 units.
export const STATUS_PATHS: Record<string, ReactNode> = {
  // Shared with the Fire element on purpose; the Force chip's arrow is what says "buff".
  Burn: FLAME,
  // Gash plus two drops — either alone is another glyph (claw, Mana droplet).
  Bleed: (
    <>
      <path d="M2.8 2.2c6.2 1.8 11.2 5.6 14.9 11.2-5.6-2.4-10.6-6.2-14.9-11.2Z" />
      <path d="M8 14c1.9 2.4 2.9 3.9 2.9 5.1a2.9 2.9 0 0 1-5.8 0c0-1.2 1-2.7 2.9-5.1Z" />
      <path d="M16.6 16.6c1.6 2 2.4 3.2 2.4 4.2a2.4 2.4 0 0 1-4.8 0c0-1 .8-2.2 2.4-4.2Z" />
    </>
  ),
  // Radial six-spoke, distinct from the Frost element's angular shards.
  Freeze: (
    <g fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
      <path d="M12 2.4v19.2" />
      <path d="M3.7 7.2 20.3 16.8" />
      <path d="M3.7 16.8 20.3 7.2" />
    </g>
  ),
  // A shield: shoulders squared, base drawn to a point. Nothing else in the set is a closed
  // outline, which is what makes it read as "solid" at badge size against Freeze's open spokes.
  Barrier: <path d="M12 2.2 4.4 5.3v6.1c0 4.6 3.1 8.6 7.6 10.4 4.5-1.8 7.6-5.8 7.6-10.4V5.3L12 2.2Z" />,
  // Barrier's shield hollowed to a rim (evenodd) with a bar across: a pool held in front,
  // where Barrier's solid plate is a turn's guard.
  Shield: (
    <path
      fillRule="evenodd"
      d="M12 2.2 4.4 5.3v6.1c0 4.6 3.1 8.6 7.6 10.4 4.5-1.8 7.6-5.8 7.6-10.4V5.3L12 2.2ZM12 5.1l4.9 2v4.3c0 3.2-2 6-4.9 7.4-2.9-1.4-4.9-4.2-4.9-7.4V7.1l4.9-2ZM8.6 10.6h6.8v2.8H8.6Z"
    />
  ),
  // The Shield's rim with Freeze's spokes inside it: a pool that bites back when it goes.
  IceShell: (
    <>
      <path fillRule="evenodd" d="M12 2.2 4.4 5.3v6.1c0 4.6 3.1 8.6 7.6 10.4 4.5-1.8 7.6-5.8 7.6-10.4V5.3L12 2.2ZM12 5.1l4.9 2v4.3c0 3.2-2 6-4.9 7.4-2.9-1.4-4.9-4.2-4.9-7.4V7.1l4.9-2Z" />
      <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <path d="M12 7.6v8.8" />
        <path d="M8.2 9.8l7.6 4.4" />
        <path d="M8.2 14.2l7.6-4.4" />
      </g>
    </>
  ),
  // The Inkmaster's underline, a wavy pen stroke: the mark a Strike Through needs.
  Beheld: (
    <>
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="round"
        d="M2.6 15.4c2.4-3 4.4-3 6.4 0s4 3 6.4 0 4-3 6-0.4"
      />
      <circle cx="20.6" cy="6.4" r="2.2" />
    </>
  ),
  // Swirl, 1¼ turns — more closes into a disc at badge size.
  Daze: (
    <path
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      d="M2.8 12A6.9 6.9 0 0 1 16.6 12A2.9 2.9 0 0 1 10.8 12"
    />
  ),
  // The HP heart with a rising chevron subtracted (evenodd). Heart geometry copied from
  // statIcons.tsx STAT_PATHS.hp because this needs the raw `d`; redraw both together.
  Renew: (
    <path
      fillRule="evenodd"
      d="M12 21.6 3.7 13.1a5.3 5.3 0 0 1 7.5-7.5l.8.8.8-.8a5.3 5.3 0 0 1 7.5 7.5ZM12 9.6 7.4 14.2l1.8 1.8L12 13.2l2.8 2.8 1.8-1.8Z"
    />
  ),
  // A diamond rune with an eye at its heart.
  Rune: <path fillRule="evenodd" d="M12 1.5 21.5 12 12 22.5 2.5 12ZM12 6.2 6.9 12 12 17.8 17.1 12ZM12 9.6 14.2 12 12 14.4 9.8 12Z" />,
  // A shield split by a crack.
  Sunder: <path fillRule="evenodd" d="M12 1.8 20.5 5v6.2c0 5.6-3.6 9.6-8.5 11-4.9-1.4-8.5-5.4-8.5-11V5ZM12.9 4.6 9.6 11.4h2.8l-1.9 7.2 4.6-8.4h-2.8l2-5.6Z" />,
  // Trefoil (skull = Guardian, flask = Statuses header).
  Poison: (
    <>
      <circle cx="12" cy="6.2" r="4.6" />
      <circle cx="6.4" cy="15.8" r="4.6" />
      <circle cx="17.6" cy="15.8" r="4.6" />
      <circle cx="12" cy="12.8" r="3.4" />
    </>
  ),
  // Ghost, the only status glyph with a face (the Spirit element is faceless for this reason).
  Haunt: (
    <path
      fillRule="evenodd"
      d="M12 1.8c4.5 0 7.9 3.4 7.9 8v11c0 1.1-1.2 1.7-2 1l-2-1.8-2.1 1.9a1.3 1.3 0 0 1-1.7 0L10 20l-2 1.8c-.8.7-2 .1-2-1v-11c0-4.6 3.5-8 8-8ZM9.2 9.4a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm5.6 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z"
    />
  ),
  // A round shot with a lit fuse: the magazine, not the gun.
  Cannonball: (
    <>
      <circle cx="11" cy="14" r="7.2" />
      <path d="M15.6 6.2c1.2-1.8 2.8-2.6 4.6-2.4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="20.6" cy="3.6" r="1.6" />
    </>
  ),
  // Fast-forward: a strike that goes before its turn.
  Poised: (
    <>
      <path d="M2.4 4.6v14.8L11.6 12Z" />
      <path d="M12 4.6v14.8L21.2 12Z" />
    </>
  ),
  // A scythe blade, with the Force family's corner arrow: Edge sharpens every Slice.
  Edge: (
    <>
      <path d="M2.5 3.6c7.4-.6 12.9 3.4 14 10.4-3-4.6-7.6-6.6-14-6.8Z" />
      <path d="M15.2 12.6 6 21.6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M18.2 13.4 23.4 20h-3.2v3.4h-4V20H13Z" />
    </>
  ),
  // A rising fan of bars: the music building to its peak.
  Crescendo: (
    <>
      <path d="M2 20h3v2H2ZM6.5 16h3v6h-3ZM11 11h3v11h-3ZM15.5 6h3v16h-3ZM20 1h3v21h-3Z" />
    </>
  ),
  // A cross of light, with the corner arrow: Grace powers every heal.
  Grace: (
    <>
      <path d="M7.6 2h4.8v5.6H18v4.8h-5.6V18H7.6v-5.6H2V7.6h5.6Z" />
      <path d="M18.2 13.4 23.4 20h-3.2v3.4h-4V20H13Z" />
    </>
  ),
  // A reticle, with the corner arrow: Aim powers every Arrow.
  Aim: (
    <>
      <circle cx="10" cy="10" r="6.6" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M10 1.4v5M10 13.6v5M1.4 10h5M13.6 10h5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <circle cx="10" cy="10" r="1.6" />
      <path d="M18.2 13.4 23.4 20h-3.2v3.4h-4V20H13Z" />
    </>
  ),
  // Double chevron — the Force family's up-arrow said twice, for a hit that is loaded but unspent.
  Ambush: (
    <g fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3.4 12.4 12 3.8l8.6 8.6" />
      <path d="M3.4 20.2 12 11.6l8.6 8.6" />
    </g>
  ),
  // A bullseye — "hit me". Rings without the crosshair's ticks, which the target gate wears.
  Provoke: (
    <>
      <path fillRule="evenodd" d="M12 1.8a10.2 10.2 0 1 1 0 20.4 10.2 10.2 0 0 1 0-20.4Zm0 3a7.2 7.2 0 1 0 0 14.4 7.2 7.2 0 0 0 0-14.4Z" />
      <circle cx="12" cy="12" r="3.6" />
    </>
  ),
};

// Bottom-right up-arrow every Force chip wears, so fifteen chips read as one family first.
const FORCE_ARROW = <path d="M18.2 13.4 23.4 20h-3.2v3.4h-4V20H13Z" />;

// The element is scaled back and the corner masked out as a hole (rather than drawn over), since
// four elements reach into that corner at any scale and the hole works when both colours match.
const FORCE_ELEMENT_TRANSFORM = 'translate(-1.3 -1.7) scale(0.8)';

/**
 * The one place a status glyph is drawn. Falls back to the id's first letter for a status with no
 * authored path so new content is playable before it is drawn. `aria-hidden`: the wrapping chip
 * carries the name in its `title`.
 */
export function StatusGlyph({ statusId, className }: { statusId: string; className?: string }) {
  // React ids contain colons, a selector metacharacter — `url(#:r7:)` does not resolve everywhere.
  const maskId = `force-cut-${useId().replace(/:/g, '')}`;
  const forceType = forceStatusType(statusId);
  const path = forceType ? (
    <>
      <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
        <rect x="0" y="0" width="24" height="24" fill="#fff" />
        <circle cx="18.9" cy="19.1" r="6" fill="#000" />
      </mask>
      <g mask={`url(#${maskId})`} transform={FORCE_ELEMENT_TRANSFORM}>
        {ELEMENT_PATHS[forceType]}
      </g>
      {FORCE_ARROW}
    </>
  ) : (
    STATUS_PATHS[statusId]
  );
  const cls = className ? ` ${className}` : '';
  if (!path) return <span className={`status-emoji${cls}`}>{statusId.slice(0, 1)}</span>;
  return (
    <svg className={`status-glyph${cls}`} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
      {path}
    </svg>
  );
}

/** Identity colour per status; Renew/Rune match the --hp-high/--rune tokens. */
const STATUS_COLOR: Record<string, string> = {
  Burn: '#e2683c',
  Bleed: '#c0392b',
  Freeze: '#7fd6e0',
  Barrier: '#6fb7d6',
  Shield: '#d8dde6',
  IceShell: '#a9e4ec',
  Daze: '#c9a0f5',
  Renew: '#4caf6a',
  Rune: '#5aa9ff',
  Sunder: '#9aa7b8',
  Poison: '#8bc34a',
  Haunt: '#7a5fc4',
  Ambush: '#a8577a',
  Edge: '#c7ccd6',
  Aim: '#c9a46a',
  Grace: '#f2d98a',
  Crescendo: '#b98cf0',
  Poised: '#b6d35a',
  Cannonball: '#8f8a80',
  Beheld: '#8a63d8',
};

export function statusColor(statusId: string): string {
  const forceType = forceStatusType(statusId);
  if (forceType) return getTypeColor(forceType);
  return STATUS_COLOR[statusId] ?? '#d9a441';
}

/** `rgba(...)` at `alpha` from a `#rrggbb` hex. Shared with passiveIcons.tsx. */
export function hexTint(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

/** Tint of a status's colour, for chip backgrounds/borders. */
export function statusTint(statusId: string, alpha: number): string {
  return hexTint(statusColor(statusId), alpha);
}


const PIPELINE_LABELS: Record<StatusDefinition['pipeline'], string> = {
  dot: 'Damage over time',
  hot: 'Heal over time',
  control: 'Control effect',
  timer: 'Delayed detonation',
  trigger: 'Trigger / mark',
  target: 'Targeting effect',
  // Covers both members of the family: the fifteen type-locked Forces and Ambush, the typeless one.
  basePower: 'Base Power bonus',
  shield: 'Bonus health',
  none: 'Effect',
};

export function pipelineLabel(pipeline: StatusDefinition['pipeline']): string {
  return PIPELINE_LABELS[pipeline];
}

/** How a status is removed, in prose — shared by StatusDetailOverlay and ReferenceOverlay. */
export function statusClearText(def: StatusDefinition): string {
  if (def.clearsOnSwitch) return 'Cleared by switching to the bench.';
  return def.positive ? "Persists through switching — Cleanse can't remove it." : 'Persists through switching — removed by Cleanse.';
}

/**
 * The clock beside a badge: a rising status (Poison) fills a pip a step as it climbs; a timed or
 * fixed-run status (Burn, Renew, Haunt) shows a pip a round it has left; a stacking one (the Rune) a pip for each held. Anything else draws nothing.
 */
export function StatusPips({ instance }: { instance: { statusId: string; duration?: number; magnitude?: number } }) {
  const def = statuses[instance.statusId];
  const rising = def?.rising;
  const total = rising ? Math.round(rising.capPercent / rising.stepPercent) : (def?.stacksTo ?? def?.timed?.tickPercents.length ?? def?.fixedDuration);
  if (!total) return null;
  const filled = rising
    ? Math.max(1, Math.min(total, Math.round((instance.magnitude ?? rising.stepPercent) / rising.stepPercent)))
    : Math.max(0, Math.min(total, def?.stacksTo ? (instance.magnitude ?? 1) : (instance.duration ?? total)));
  return (
    <span className="status-pips" style={{ color: statusColor(instance.statusId) }} aria-hidden="true">
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={`status-pip${i < filled ? ' status-pip-filled' : ''}`} />
      ))}
    </span>
  );
}
