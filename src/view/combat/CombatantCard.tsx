import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { HeroDefinition, PassiveId, StatKey } from '../../engine/content';
import type { Combatant, StatContext, StatusInstance } from '../../engine/state';
import { effectiveTypes, getCombatStatDelta, getMaxHp, getMaxMana, statModifierCeiling, statModifierFloor, STAGE_LIMIT } from '../../engine/state';
import { fieldEffects } from '../../data/fieldEffects';
import { TypeBadge } from '../shared/TypeBadge';
import { PathClassGlyph } from '../shared/ClassBadge';
import { HeroPortrait } from '../shared/HeroPortrait';
import { ElementGlyph } from '../shared/elementIcons';
import { FieldGlyph } from '../shared/fieldIcons';
import { isWardenCombatant } from '../../run/wardens';
import { ENDBRINGER_ID, isGuardianId, isTitanEye } from '../../data/enemies';
import { titanspawn } from '../../data/titanspawn';
import { STAT_ORDER, hpTier, ShieldFill, ShieldLabel } from '../shared/StatBars';
import { STAT_LABELS } from '../shared/moveKind';
import { StatGlyph } from '../shared/statIcons';
import { shieldHeld } from '../../engine/status/shield';
import { statuses } from '../../data/statuses';
import { passives } from '../../data/passives';
import { StatusGlyph, statusColor, statusTint, StatusPips } from '../shared/statusIcons';
import { useLongPress } from '../shared/MoveTile';
import { StatusDetailOverlay } from './StatusDetailOverlay';
import { getTypeColor, getTypeColorRgb } from './typeColors';
import { FigurePopups } from './FigurePopups';
import { TypeFx } from './TypeFx';
import { statusHeldText } from '../shared/statusFacts';
import { MAX_POPUPS_PER_FIGURE } from './buildBeats';
import { koLabel, type MoveForecast, type SetOffForecast } from './forecast';
import { SetOffReadout } from './SetOffReadout';
import { ForecastBite } from './ForecastBite';
import { ManaCost } from '../shared/ManaCost';
import type { GoalKind } from '../../run/fightGoals';
import { GoalMark } from './GoalMark';
import { CALL_STAGGER_MS } from './LeadCall';
import { ItemChargeRing, meterOf } from './ItemCharge';

export interface Popup {
  key: number;
  text: string;
  className: string;
  /** A status id (buildBeats' BeatPopup.glyph), drawn ahead of the number in the status's own mark. */
  glyph?: string;
}

/** A move's payload landing on this figure (buildBeats' BeatFx). Keyed so the same type twice running replays. */
export interface FigureFx {
  key: number;
  type: string;
  kind: 'element' | 'buff' | 'cannonball';
  count?: number;
}

// ── Figure animation ────────────────────────────────────────────────────
// Two things happen to the sprite itself, above the card flashes below: the
// actor holds its action frame, and whoever it hits recoils.
//
// Both frames are a STATE, not a one-shot — each is up for as long as the
// console is narrating the line that put it there (the attacker's, from
// buildBeats' `strikeCombatantId`; the target's, from its own damage popup), so
// a player reading at their own pace is still looking at the exchange the text
// is describing. The recoil is the one-shot, and it fires on the beat the
// damage is announced, which is the beat where the attacker's pose is already
// up — so the two read as one exchange with nothing to time against.
//
// Every swap between frames is covered by a flash, because a pixel-art cut
// between two poses with nothing over it reads as a glitch rather than as
// motion: the entry flash is the opening frame of each pose's own animation,
// and the exit gets `.releasing` below, which is the only transition that had
// no animation of its own to hide it.
const HIT_REACT_MS = 460;
const POSE_RELEASE_MS = 240;
/** styles.css .name-bar-trail's hold and drain, with a frame to spare. */
const TRAIL_MS = 1120;
const SHAKE_MS = 320;
/** A hit this big a share of max HP shakes the bar. */
const HEAVY_HIT = 0.25;

/**
 * Sprite-level reaction per popup class. A blow knocks the figure back; a DoT
 * tick only makes it sag, since nothing hit it — but both show the wound,
 * because the frame is chosen off this map being hit at all. Poison sits with
 * the blows rather than with the other two statuses: it does not tick down, it
 * bursts once for everything at the end, and buildBeats says so ("Poison bursts
 * for N damage!").
 */
const POPUP_HIT_CLASS: Record<string, string> = {
  'popup-damage': 'hit-struck',
  'popup-haunt': 'hit-struck',
  'popup-rune': 'hit-struck',
  'popup-shield': 'hit-struck',
  'popup-shield-broken': 'hit-crit',
  'popup-poison': 'hit-struck',
  'popup-crit': 'hit-crit',
  'popup-burn': 'hit-wince',
  'popup-bleed': 'hit-wince',
};

/** True for `ms` after `key` changes to a new non-null value; false again in time for the next one to replay. */
function useOneShot(key: number | null | undefined, ms: number): boolean {
  const [live, setLive] = useState(false);
  useEffect(() => {
    if (key === null || key === undefined) {
      setLive(false);
      return;
    }
    // Off for one frame first. A CSS animation restarts only when its class is
    // removed and re-added, so a second strike arriving while the first is still
    // running would otherwise play nothing at all.
    setLive(false);
    const frame = requestAnimationFrame(() => setLive(true));
    const timer = window.setTimeout(() => setLive(false), ms);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [key, ms]);
  return live;
}

/** Each fall in HP, keyed so the same size of hit twice running replays, and whether it was heavy. */
function useHpDrop(hp: number, maxHp: number): { key: number; heavy: boolean } | null {
  const prev = useRef(hp);
  const [drop, setDrop] = useState<{ key: number; heavy: boolean } | null>(null);
  useEffect(() => {
    if (hp < prev.current) {
      const heavy = maxHp > 0 && (prev.current - hp) / maxHp >= HEAVY_HIT;
      setDrop((d) => ({ key: (d?.key ?? 0) + 1, heavy }));
    }
    prev.current = hp;
  }, [hp, maxHp]);
  return drop;
}

/** Card-level flash class per popup class (styles.css). */
const POPUP_FLASH_CLASS: Record<string, string> = {
  'popup-damage': 'impact-hit',
  'popup-crit': 'crit-hit',
  'popup-heal': 'heal-hit',
  'popup-rune': 'zap-hit',
  'popup-burn': 'burn-hit',
  'popup-bleed': 'bleed-hit',
  'popup-poison': 'poison-hit',
  'popup-renew': 'renew-hit',
  'popup-haunt': 'haunt-hit',
  'popup-passive-heal': 'passive-heal-hit',
  // Gaining a Shield is a grant, not a hit (2026-09-25): a shimmer, never the hurt frame or the recoil.
  // 'popup-shield' — a hit a Shield soaked — stays in POPUP_HIT_CLASS above.
  'popup-shield-gain': 'shield-gain-hit',
};

interface Props {
  hero: HeroDefinition;
  combatant: Combatant;
  targetable?: boolean;
  onSelectTarget?: () => void;
  onInspect?: () => void;
  /** Every popup the beat on screen plays on this figure, staggered in order (buildBeats POPUP_STAGGER_MS). */
  popups?: readonly Popup[];
  /** Visual highlight for the committed choice in the forced-replacement panel, independent of `targetable`. */
  selected?: boolean;
  /** The player combatant whose move panel is on screen — a pulsing glow instead of a text label. */
  acting?: boolean;
  /** Effectiveness of the move being targeted against THIS hero; `className` is one of the eff-chip tier classes. */
  effBadge?: { text: string; className: string } | null;
  /** Portrait + name + type + effBadge only (targeting panel). */
  compact?: boolean;
  /** This figure is the one mid-move — it holds its action frame until the console moves on (buildBeats' `strikeCombatantId`). */
  striking?: boolean;
  /** Its item is firing: the sticker pops off the figure for the beat (docs/item-triggers.md §4). */
  itemPopping?: boolean;
  /** The element of the move just declared against this figure, played over its stage. */
  fx?: FigureFx | null;
  /** Field Effect plus the board a conditional passive reads (state.ts StatContext). Omitted, neither hook applies. */
  statCtx?: StatContext;
  /** The roster entry's level (run/growth.ts levelOf), on the nameplate for both sides so the gap reads at a glance. */
  level?: number;
  /** Switching out: drawn back into its platform while the switch beat holds the swap (buildBeats recallCombatantId). */
  recalling?: boolean;
  /** Switching in: rising out of its platform as the swap lands (buildBeats summonCombatantId). */
  summoning?: boolean;
  /** The passive warding this combatant right now (engine/combat/ward.ts wardOn) — worn as a badge beside its statuses, since it is not one. */
  warded?: PassiveId | null;
  /** The fight's goal is about this one. */
  goalMark?: GoalKind;
  /** What the move being targeted would do to THIS hero (forecast.ts) — drawn on its HP bar and beside the effectiveness chip. */
  forecast?: MoveForecast | null;
  /** What it would do with the marks this hero holds (SetOffReadout), under the forecast. */
  setOff?: SetOffForecast | null;
  /** A super effective hit is aimed at THIS hero this round (dangerSense.ts): it shudders over a red rim. */
  sensesDanger?: boolean;
  /** Midnight takes this Haunted hero at the round's end unless it switches out: a tolling clock over it. */
  midnight?: boolean;
  /** A Story's guided round: the one target to tap glows, the others step back (docs/stories.md §5). */
  guide?: 'lit' | 'dim';
  /** Arriving as a card dealt onto the field, this place in the deal: it lands face down and turns into the figure. */
  dealIn?: number;
  /** Called out of its card, this place in the call (LeadCall.tsx): the card still standing over it. */
  called?: { index: number; card: ReactNode };
}

/** The forecast drawn into the HP track: a damage bite (ForecastBite), or a heal's gain laid past the fill. */
function ForecastFill({ forecast }: { forecast: MoveForecast }) {
  if (forecast.kind === 'heal') {
    if (forecast.restoredFraction <= 0) return null;
    return <div className="bar-forecast-heal" style={{ left: `${forecast.hpFraction * 100}%`, width: `${forecast.restoredFraction * 100}%` }} />;
  }
  return <ForecastBite hpFraction={forecast.hpFraction} minFraction={forecast.minFraction} maxFraction={forecast.maxFraction} />;
}

function ForecastChip({ forecast }: { forecast: MoveForecast }) {
  if (forecast.kind === 'heal') {
    if (forecast.blocked) return <span className="forecast-chip is-blocked">Can't heal</span>;
    if (forecast.restored <= 0) return <span className="forecast-chip is-blocked">Full</span>;
    return <span className="forecast-chip is-heal">+{forecast.restored}</span>;
  }
  const { min, max, koChance } = forecast;
  const ko = koLabel(koChance);
  return (
    <span className="forecast-chip is-damage">
      {min === max ? min : `${min}–${max}`}
      {ko && <span className={`forecast-ko ${ko === 'KO' ? 'is-sure' : 'is-maybe'}`}>{ko}</span>}
    </span>
  );
}

/** Icon + bare number (magnitude, falling back to duration); a timed status (Burn, Renew) wears its pips instead. A ~500ms hold opens StatusDetailOverlay; a tap only stops propagation. */
function StatusChip({ instance, onInspect }: { instance: StatusInstance; onInspect: () => void }) {
  const longPress = useLongPress(onInspect);
  const def = statuses[instance.statusId];
  const n = def?.timed || def?.fixedDuration || def?.rising || def?.stacksTo ? undefined : (instance.magnitude ?? instance.duration);
  const color = statusColor(instance.statusId);
  return (
    <span
      className={`status-badge${n !== undefined ? ' status-badge-has-count' : ''}${def?.stacksTo && (instance.magnitude ?? 1) >= def.stacksTo ? ' status-badge-rune' : ''}`}
      style={{ color, background: statusTint(instance.statusId, 0.16), borderColor: statusTint(instance.statusId, 0.55) }}
      title={`${instance.statusId}${n !== undefined ? ` ${statusHeldText(instance.statusId, n)}` : ''} — hold for details`}
      {...longPress}
    >
      <StatusGlyph statusId={instance.statusId} />
      {n !== undefined && <span className="status-badge-count">{n}</span>}
      <StatusPips instance={instance} />
    </span>
  );
}

// getCombatStatDelta (effective − loadout baseline), NOT baselineStatModifiers:
// equipment/relic/Evolution grants read as the hero's stat block, not as a
// battlefield indicator. Only what changed DURING this fight shows here.
function activeStatMods(hero: HeroDefinition, combatant: Combatant, statCtx: StatContext | undefined): Array<{ stat: StatKey; mod: number; stages: number; tier: number; held: boolean }> {
  const fieldEffectCtx = statCtx ?? { active: null, defs: fieldEffects };
  return STAT_ORDER.flatMap((stat) => {
    const mod = getCombatStatDelta(hero, combatant, stat, fieldEffectCtx);
    if (mod === 0) return [];
    const stages = combatant.statStages?.[stat] ?? 0;
    const floor = statModifierFloor(hero, combatant, stat);
    const ceiling = statModifierCeiling(hero, combatant, stat);
    const fightMod = combatant.statModifiers[stat] ?? 0;
    const flatHeld = mod < 0 ? floor < 0 && fightMod <= floor : ceiling > 0 && fightMod >= ceiling;
    // One pip a step (docs/stat-stages.md §4); a flat change with no stage behind it (a passive's) keeps the old size marks.
    const tier = stages !== 0 ? Math.abs(stages) : modTier(mod, hero.baseStats[stat] + (combatant.baselineStatModifiers[stat] ?? 0));
    return [{ stat, mod, stages, tier, held: Math.abs(stages) >= STAGE_LIMIT || flatHeld }];
  });
}

/**
 * One, two or three marks by how far a stat has moved against what it started the fight at
 * (docs/stat-scaling.md §5), each side's marks spanning ITS end of the band: a drop's are a
 * quarter, a half, and the floor (−½S); a rise's are half again, doubled, and tripled-or-past,
 * the ceiling being ×4.
 */
function modTier(mod: number, s: number): number {
  const frac = s > 0 ? Math.abs(mod) / s : 1;
  if (mod < 0) return frac >= 0.5 ? 3 : frac >= 0.25 ? 2 : 1;
  return frac >= 2 ? 3 : frac >= 1 ? 2 : 1;
}

type Pose = 'idle' | 'attack' | 'hurt' | 'closed';

/**
 * The pose the figure just left, for as long as the flash covering that swap
 * runs. Entering a pose is masked by the opening frame of the pose's own
 * animation; LEAVING one had nothing, so the frame cut and the drop out of the
 * strike lean both happened raw, on a beat change, with nothing over them.
 *
 * Set during render rather than from an effect on purpose: an effect lands the
 * class one frame after the `src` swap it is there to hide, and one unmasked
 * frame is the entire artifact. React supports this shape for exactly this —
 * the extra render is thrown away before anything is committed.
 */
/** styles.css .summoning's 620ms, with a frame to spare. */
const SUMMON_HOLD_MS = 660;

/**
 * Holds the send-out class for exactly its animation's length once it starts, whatever the beat
 * does. Tied to the beat, a quick advance pulled the class off mid-flash, and iOS Safari left the
 * figure painted at the white frame it was taken off on.
 */
function useSendOut(summoning: boolean): boolean {
  const [held, setHeld] = useState(summoning);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (!summoning) return;
    setHeld(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setHeld(false), SUMMON_HOLD_MS);
  }, [summoning]);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return held;
}

function usePoseRelease(pose: Pose): Pose | null {
  const [released, setReleased] = useState<Pose | null>(null);
  const [shown, setShown] = useState<Pose>(pose);
  if (shown !== pose) {
    setShown(pose);
    if (pose === 'idle' && shown !== 'idle' && released !== shown) setReleased(shown);
  }
  useEffect(() => {
    if (!released) return;
    const timer = window.setTimeout(() => setReleased(null), POSE_RELEASE_MS);
    return () => window.clearTimeout(timer);
  }, [released]);
  return released;
}

function StatModBadge({ stat, mod, stages, tier, held }: { stat: StatKey; mod: number; stages: number; tier: number; held: boolean }) {
  const label = STAT_LABELS[stat];
  const reading = stages !== 0 ? `${label} ${(stages > 0 ? '▲' : '▼').repeat(Math.abs(stages))} — ${stages > 0 ? '×' : '÷'}${(2 + Math.abs(stages)) / 2}` : `${label} ${mod > 0 ? '+' : ''}${mod}`;
  return (
    <span
      className={`stat-mod-badge ${mod > 0 ? 'stat-buff' : 'stat-debuff'}${held ? ' stat-held' : ''}`}
      title={`${reading}${held ? (mod > 0 ? " — can't go any higher" : " — can't go any lower") : ''}`}
    >
      <StatGlyph stat={stat} tone="inherit" className="stat-mod-glyph" />
      <span className="stat-mod-chevrons" aria-hidden="true">
        {Array.from({ length: Math.max(1, tier) }, (_, i) => (
          <span key={i} className="stat-mod-chevron">{mod > 0 ? '▲' : '▼'}</span>
        ))}
      </span>
    </span>
  );
}

export function CombatantCard({
  hero,
  combatant,
  targetable,
  onSelectTarget,
  onInspect,
  popups,
  selected,
  acting,
  effBadge,
  compact,
  statCtx,
  striking,
  itemPopping = false,
  fx,
  level,
  recalling,
  summoning,
  warded,
  forecast,
  setOff,
  sensesDanger,
  midnight,
  guide,
  dealIn,
  called,
  goalMark,
}: Props) {
  const [inspectingStatus, setInspectingStatus] = useState<string | null>(null);
  const shown = (popups ?? []).slice(0, MAX_POPUPS_PER_FIGURE);
  // The first blow among them sets the recoil; the first popup with a flash sets the card's flash.
  const hitPopup = shown.find((p) => POPUP_HIT_CLASS[p.className]);
  const hitClass = hitPopup ? POPUP_HIT_CLASS[hitPopup.className] : undefined;
  const flashPopup = shown.find((p) => POPUP_FLASH_CLASS[p.className]);
  // Keyed on the popup, not on the class: the same figure taking the same kind of hit twice running must replay.
  const struck = useOneShot(hitPopup ? hitPopup.key : null, HIT_REACT_MS);
  // Taking a hit wins over landing one, so a hero that swung and got answered reads as the one who came off worse.
  // A knocked-out Eye stays on the field with its lid shut (FightScreen keeps its card in the slot).
  const pose: Pose = combatant.fainted && isTitanEye(hero.id) ? 'closed' : hitClass ? 'hurt' : striking ? 'attack' : 'idle';
  const released = usePoseRelease(pose);
  const sendingOut = useSendOut(!!summoning);
  const maxHp = getMaxHp(hero, combatant);
  const maxMana = getMaxMana(hero, combatant);
  const hpFraction = Math.max(0, combatant.currentHp / maxHp);
  const shield = shieldHeld(combatant, statuses);
  // Mana can exceed its pool (docs/mana.md "Overflow"): fill is clamped, surplus gets its own band.
  const manaFraction = maxMana > 0 ? Math.max(0, Math.min(1, combatant.currentMana / maxMana)) : 0;
  const manaOverFraction = maxMana > 0 ? Math.max(0, Math.min(1, (combatant.currentMana - maxMana) / maxMana)) : 0;
  const activeMods = compact || combatant.fainted ? [] : activeStatMods(hero, combatant, statCtx);
  const drop = useHpDrop(combatant.currentHp, maxHp);
  const draining = useOneShot(drop ? drop.key : null, TRAIL_MS);
  const shaking = useOneShot(drop?.heavy ? drop.key : null, SHAKE_MS);

  const statusChips = [
    ...(warded
      ? [
          <span key="ward" className="status-badge status-badge-ward" title={`${passives[warded]?.name ?? 'Warded'} — nothing the far side aims at it lands`}>
            Warded
          </span>,
        ]
      : []),
    ...Object.values(combatant.statuses).flatMap((s) => {
      // A duration-shape status can sit at 0 until the next start-of-round tick removes it.
      if (s.duration !== undefined && s.duration <= 0) return [];
      // Net out the loadout portion of a magnitude grant (baselineStatusMagnitudes) — that is not a combat indicator.
      if (s.magnitude === undefined) {
        return [<StatusChip key={s.statusId} instance={s} onInspect={() => setInspectingStatus(s.statusId)} />];
      }
      const shown = s.magnitude - (combatant.baselineStatusMagnitudes[s.statusId] ?? 0);
      if (shown <= 0) return [];
      return [<StatusChip key={s.statusId} instance={{ ...s, magnitude: shown }} onInspect={() => setInspectingStatus(s.statusId)} />];
    }),
    ...activeMods.map(({ stat, mod, stages, tier, held }) => <StatModBadge key={stat} stat={stat} mod={mod} stages={stages} tier={tier} held={held} />),
  ];

  // On the battlefield the status strip is held to ONE line and scaled down to the card's width
  // when it is crowded (styles.css .status-badge-fit): a wrapped second row grew outward, into the
  // order track at the top of the arena and the Field Effect plaque at its foot. Measured off
  // layout size, which a transform does not change, so the scale never feeds back into itself.
  // Elsewhere (the bench, the pickers) the strip is `display: contents` and the row wraps as it did.
  const statusRowRef = useRef<HTMLDivElement>(null);
  const statusFitRef = useRef<HTMLDivElement>(null);
  const [statusFit, setStatusFit] = useState(1);
  const hasStatusChips = statusChips.length > 0;
  useLayoutEffect(() => {
    const row = statusRowRef.current;
    const fit = statusFitRef.current;
    if (!row || !fit || getComputedStyle(fit).display === 'contents') {
      setStatusFit(1);
      return;
    }
    const measure = () => {
      const natural = fit.offsetWidth;
      setStatusFit(natural > 0 ? Math.min(1, row.clientWidth / natural) : 1);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    observer.observe(fit);
    return () => observer.disconnect();
  }, [hasStatusChips]);

  const bossClass = hero.id === ENDBRINGER_ID || isTitanEye(hero.id) ? 'is-titans-own' : isGuardianId(hero.id) ? 'is-guardian' : null;
  const classes = ['combatant-card'];
  if (bossClass) classes.push(bossClass);
  if (titanspawn[hero.id]?.tier === 'late') classes.push('is-late-spawn');
  if (compact) classes.push('compact');
  if (combatant.fainted) classes.push('fainted');
  if (isWardenCombatant(combatant.combatantId)) classes.push('is-held');
  if (pose === 'closed') classes.push('is-closed-eye');
  if (targetable && !combatant.fainted) classes.push('targetable');
  if (guide) classes.push(guide === 'lit' ? 'is-guided' : 'is-unguided');
  const sensing = Boolean(sensesDanger && !combatant.fainted);
  if (sensing) classes.push('senses-danger');
  if (selected) classes.push('selected');
  if (acting) classes.push('acting');
  if (effBadge) classes.push(effBadge.className);
  if (flashPopup) classes.push(POPUP_FLASH_CLASS[flashPopup.className]);
  if (striking) classes.push('striking');
  if (recalling) classes.push('recalling');
  if (sendingOut) classes.push('summoning');
  if (struck && hitClass) classes.push(hitClass);
  if (released) classes.push('releasing', `releasing-${released}`);
  if (dealIn !== undefined) classes.push('is-dealt-in');
  if (called) classes.push('is-called');

  // effectiveTypes, not hero.types — a type-graft Evolution should retint the card too.
  const types = effectiveTypes(hero, combatant);
  const primaryType = types[0];
  const typeStyle = { '--type-color': getTypeColor(primaryType), '--type-rgb': getTypeColorRgb(primaryType) } as CSSProperties;
  const typeChips = (
    <span className="combatant-types">
      {types.map((t) => (
        <TypeBadge key={t} type={t} iconOnly />
      ))}
      <PathClassGlyph pathId={combatant.formPathId} className="combatant-class" />
    </span>
  );

  // Targeting always wins; otherwise tapping the figure opens its detail sheet.
  const canTarget = Boolean(targetable && !combatant.fainted);
  const handleCardClick = canTarget ? onSelectTarget : onInspect;

  return (
    <div
      className={classes.join(' ')}
      style={
        dealIn !== undefined
          ? ({ ...typeStyle, '--deal-i': dealIn } as CSSProperties)
          : called
            ? ({ ...typeStyle, '--call-d': `${called.index * CALL_STAGGER_MS}ms` } as CSSProperties)
            : typeStyle
      }
      data-types={types.join(' ')}
      data-hero={hero.id}
      data-combatant={combatant.combatantId}
      onClick={handleCardClick}
      role={canTarget || onInspect ? 'button' : undefined}
      data-sfx={canTarget ? 'ui.target' : undefined}
    >
      {combatant.fainted && <span className="fainted-tag">KO</span>}
      <FigurePopups combatantId={combatant.combatantId} popups={shown} />
      {/* Off the name row, which positions the bar inside it: the chips hang at the figure's shoulder. */}
      {!compact && typeChips}
      <div className="combatant-stage">
        <span className="combatant-platform" aria-hidden="true" />
        {dealIn !== undefined && (
          <span className="field-deal-card" aria-hidden="true">
            <ElementGlyph type={primaryType} className="field-deal-glyph" />
          </span>
        )}
        {called?.card}
        {sensing && <span className="danger-rim" role="img" aria-label="Senses danger" />}
        {goalMark && !combatant.fainted && <GoalMark kind={goalMark} />}
        {midnight && !combatant.fainted && (
          <span className="midnight-mark" role="img" aria-label="Midnight strikes this hero at the end of the round" style={{ '--midnight-rgb': getTypeColorRgb('Spirit') } as CSSProperties}>
            <FieldGlyph fieldEffectId="stasisBubble" />
          </span>
        )}
        <HeroPortrait
          heroId={hero.id}
          pathId={combatant.formPathId}
          seed={combatant.combatantId}
          className={['combatant-portrait', bossClass, titanspawn[hero.id]?.tier === 'late' && 'is-late-spawn'].filter(Boolean).join(' ')}
          pose={pose}
        />
        {combatant.item && !combatant.fainted && !compact && <ItemChargeRing item={meterOf(combatant.item)} className="on-figure" popping={itemPopping} />}
        {fx && <TypeFx key={fx.key} type={fx.type} kind={fx.kind} count={fx.count} />}
      </div>
      {/* Always rendered so the row reserves its height whether or not this card has a badge. */}
      <div className="eff-badge-row">
        {effBadge && <span className={`eff-chip ${effBadge.className}`}>{effBadge.text}</span>}
        {forecast && !combatant.fainted && !(setOff && forecast.kind === 'damage' && forecast.max === 0) && <ForecastChip forecast={forecast} />}
      </div>
      {setOff && !combatant.fainted && (
        <SetOffReadout forecast={setOff} koChance={forecast?.kind === 'damage' && forecast.max === 0 ? forecast.koChance : undefined} />
      )}
      {/* Name and the two bars are one object — the nameplate. Grouped in the markup
          rather than by CSS `order` so the DOM sequence stays the reading sequence on
          both sides of the field, where the battlefield mirrors the far side's card. */}
      <div className={`combatant-plate${shaking ? ' is-shaken' : ''}`}>
        <div className="combatant-name">
          {level !== undefined && (
            <span className="combatant-level" aria-label={`Level ${level}`}>
              {level}
            </span>
          )}
          <span className="hero-name-text">{hero.name}</span>
          {compact && typeChips}
        </div>
        {/* HP leads the bar and the hero's Mana sits in a move's cost gem at the MP line's end, so the two read apart. */}
        {!compact && (
          <div className="combatant-gauge">
            <div className="name-bar" aria-hidden="true">
              <div className={`name-bar-trail${draining ? ' is-draining' : ''}`} style={{ width: `${hpFraction * 100}%` }} />
              <div className={`bar-fill name-bar-fill ${hpTier(hpFraction)}`} style={{ width: `${hpFraction * 100}%` }} />
              <ShieldFill currentHp={combatant.currentHp} maxHp={maxHp} shield={shield} />
              {forecast && !combatant.fainted && <ForecastFill forecast={forecast} />}
            </div>
            <span className="plate-numbers">
              <span className={`plate-hp ${hpTier(hpFraction)}`}>{combatant.fainted ? 'KO' : Math.max(0, combatant.currentHp)}</span>
              {shield > 0 && !combatant.fainted && <span className="plate-shield">+{shield}</span>}
            </span>
            {!combatant.fainted && (
              <ManaCost cost={combatant.currentMana} className={`plate-mp-gem${manaOverFraction > 0 ? ' is-overcharged' : ''}`} />
            )}
            <div className="name-bar-mp" aria-hidden="true">
              <div className="bar-fill mana" style={{ width: `${manaFraction * 100}%` }} />
              {manaOverFraction > 0 && <div className="bar-fill mana-over" style={{ width: `${manaOverFraction * 100}%` }} />}
            </div>
          </div>
        )}
        {!compact && (
          <div className="resource-row">
            <div className="resource">
              <div className="bar-track">
                <div className={`bar-fill ${hpTier(hpFraction)}`} style={{ width: `${hpFraction * 100}%` }} />
                <ShieldFill currentHp={combatant.currentHp} maxHp={maxHp} shield={shield} />
                {forecast && !combatant.fainted && <ForecastFill forecast={forecast} />}
              </div>
              <div className="bar-label">
                HP {Math.max(0, combatant.currentHp)}/{maxHp}
                <ShieldLabel shield={shield} />
              </div>
            </div>
            <div className="resource">
              <div className="bar-track">
                <div className="bar-fill mana" style={{ width: `${manaFraction * 100}%` }} />
                {manaOverFraction > 0 && <div className="bar-fill mana-over" style={{ width: `${manaOverFraction * 100}%` }} />}
              </div>
              <div className={`bar-label${manaOverFraction > 0 ? ' is-overcharged' : ''}`}>
                MP {combatant.currentMana}/{maxMana}
              </div>
            </div>
          </div>
        )}
      </div>
      {/* Always rendered (outside compact) so a status landing mid-fight doesn't grow the card. */}
      {!compact && (
        <div className="status-badge-row" ref={statusRowRef}>
          {statusChips.length > 0 && (
            <div className="status-badge-fit" ref={statusFitRef} style={{ '--status-fit': statusFit } as CSSProperties}>
              {statusChips}
            </div>
          )}
        </div>
      )}
      {inspectingStatus && combatant.statuses[inspectingStatus] && (
        <StatusDetailOverlay instance={combatant.statuses[inspectingStatus]} onClose={() => setInspectingStatus(null)} />
      )}
    </div>
  );
}
