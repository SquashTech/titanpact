// Groups the engine's flat event stream into player-legible "beats" — the unit
// FightScreen reveals per tap. Presentation-only grouping.

import type {
  FaintedEvent,
  CombatEvent,
  HealedEvent,
  HpChangedEvent,
  ManaGrantedEvent,
  ManaSurchargedEvent,
  MoveUsedEvent,
  StatChangedEvent,
  StatusAppliedEvent,
  StatusRemovedEvent,
  StatusTickedEvent,
} from '../../engine/events';
import type { CombatState, Side } from '../../engine/state';
import { moveForHero, STAGE_LIMIT } from '../../engine/state';
import type { HeroDefinition, MoveDefinition, StatKey } from '../../engine/content';
import { equipment } from '../../data/equipment';
import { passives } from '../../data/passives';
import { fieldEffects } from '../../data/fieldEffects';
import { statuses } from '../../data/statuses';
import { getTypeColor } from './typeColors';
import { setOffLead, setOffResult, statusHeldText } from '../shared/statusFacts';
import { cinematicEntranceFor, dramaticEntranceFor, type CinematicEntrance } from '../shared/entrances';
import { WARDEN_ARRIVAL_LINE, isWardenCombatant } from '../../run/wardens';
import { STAT_LABELS, moveKindGlyph, type MoveKindGlyphKind } from '../shared/moveKind';
import { moveFxFor, type MoveFx } from './moveFx';

/**
 * How long a folded beat holds a knockout back (FightScreen), so the bar is seen to empty before
 * the card leaves — the reason a KO used to cost a tap of its own. The next tap lands it early.
 */
export const KO_HOLD_MS = 700;

/** Between popups on one figure in one beat (CombatantCard, beatSfx): a multi-hit reads as hits. */
export const POPUP_STAGGER_MS = 240;

/** The most popups one figure plays in a beat; the rest are in the console's riders and the log. */
export const MAX_POPUPS_PER_FIGURE = 4;

/** Statuses that hurt or heal at the round's end, in the order they take their turn at it. */
const TICKING: readonly string[] = ['Burn', 'Poison', 'Bleed', 'Renew'];
/** Between one status's turn and the next, when a round's end holds several. */
const TICK_STAGGER_MS = 340;

/** When each ticking status in a beat takes its turn, in ms: one after another, every figure holding it together. */
export function tickTurns(beat: Pick<Beat, 'events'>): Map<string, number> {
  const here = new Set(beat.events.flatMap((e) => (e.type === 'StatusTicked' && e.kind !== 'duration' && !e.blocked ? [e.statusId as string] : [])));
  return new Map(TICKING.filter((s) => here.has(s)).map((s, i) => [s, i * TICK_STAGGER_MS]));
}

/** What a beat needs past the auto pace to finish playing: its popup stagger, a held KO, its riders read, each status its turn. */
export function beatDwellMs(beat: Beat, scale = 1): number {
  const perFigure = new Map<string, number>();
  for (const p of beat.popups) perFigure.set(p.combatantId, (perFigure.get(p.combatantId) ?? 0) + 1);
  const most = Math.min(MAX_POPUPS_PER_FIGURE, Math.max(0, ...perFigure.values()));
  const riders = Math.min(4, beat.bannerRiders?.length ?? 0);
  const ticks = tickTurns(beat).size * TICK_STAGGER_MS;
  return Math.round(scale * (Math.max(0, most - 1) * POPUP_STAGGER_MS + (beat.holdsKo ? KO_HOLD_MS : 0) + riders * 120 + ticks));
}

export interface BeatPopup {
  combatantId: string;
  text: string;
  className: string;
  /**
   * A status id, drawn as its own StatusGlyph ahead of the number. The status IS the reason the
   * number is happening — a Burn tick and an ordinary hit are both "-14" otherwise — and the
   * glyph is the same mark the shoulder cluster on the figure is already wearing, so the popup
   * points back at the badge that caused it.
   */
  glyph?: string;
  /** The passive that produced it, named beside it in the console. */
  source?: string;
  /** The bench's own regen: worth a popup, never a place in the console. */
  bench?: true;
}

/** Per-status flavor for DoT/HoT ticks. Poison only ticks once (on detonation) but shares the treatment. */
const STATUS_TICK_BANNER: Record<string, (targetName: string, amount: number) => string> = {
  Burn: (n, a) => `${n} is scorched by Burn for ${a} damage!`,
  Bleed: (n, a) => `${n} bleeds for ${a} damage!`,
  Poison: (n, a) => `${n}'s Poison bursts for ${a} damage!`,
  Renew: (n, a) => `${n}'s Renew mends ${a} HP!`,
};

/**
 * The optional presentational half of a beat. `banner` stays the whole
 * sentence (the log and the console fallback); these only let the console
 * set the interesting words large. Use the split only when a beat has a
 * genuine subject and payload.
 */
/** One lead in the opening beat's roster. */
export interface BeatRosterEntry {
  name: string;
  /** The type colors the name is set in — one, or two for a dual type, which the view gradients across. */
  colors: readonly string[];
  /** The figure the opening dashes in; absent, the name stands alone. */
  heroId?: string;
  pathId?: string;
}

/** A declared move as the console draws it, against its live caster. */
export interface BeatMove {
  moveId: string;
  /** Fired as the caster's item (docs/active-items.md), not cast as its move. */
  itemId?: string;
  casterId: string;
  enemy: boolean;
  /** Who it was aimed at, as declared. */
  targetIds: readonly string[];
  /** How the move travels and lands (moveFx.ts, MoveFxLayer.tsx). */
  fx?: MoveFx;
}

export interface BeatFlavor {
  /** Small line above the headline: who is acting, or who is being hit. */
  bannerLead?: string;
  /** The headline itself, replacing `banner` on screen. */
  bannerFocus?: string;
  /** Names set one per line under a VS mark, replacing the headline (openingBeats.ts). */
  bannerRoster?: readonly BeatRosterEntry[];
  /** Small line below the headline — a move's targets, so far. */
  bannerSub?: string;
  /** Colors the headline; maps to a .banner-focus-* class. */
  bannerFocusKind?:
    | 'crit'
    | 'super'
    | 'resist'
    | 'ko'
    | 'heal'
    | 'buff'
    | 'debuff'
    | 'status'
    | 'damage'
    | 'detonate'
    | 'mana'
    | 'field'
    | 'shield';
  /** Type color the headline glows in, overriding the kind's own. */
  bannerAccent?: string;
  /** Stamp under the headline — "Critical hit!", "Super effective!". */
  bannerTag?: string;
  /**
   * The declaration beat's readout (2026-09-11, per user direction): what kind of move this is
   * and what it cost, as the same objects the move tile wears — the kind glyph and the mana gem —
   * rather than "20 MP" in small type. FightScreen draws it; buildBeats only says what it is.
   */
  bannerCast?: { kind: MoveKindGlyphKind; label: string; cost: number };
  /**
   * A declaration drawn as the move bar the player presses in combat, beside the caster's sprite,
   * the caster's name in its side's colour — a move is read by the same object that offers it,
   * not explained in new words. FightScreen resolves the bar against the live caster.
   */
  bannerMove?: BeatMove;
  /** The declared move this beat goes on narrating — stamped wherever `strikeCombatantId` is, so the console keeps the move up while its result lands. */
  actionMove?: BeatMove;
  /**
   * Everything else the action did, beside the headline (a rider status, the passives that answered
   * it, recoil) — one small chip each, so the whole outcome of a move is one beat rather than a tap
   * per consequence. The figures carry the same facts as stacked popups.
   */
  bannerRiders?: readonly BeatRider[];
  /** The headline said in words when others in its beat carry the numbers. */
  bannerNote?: string;
  /** "Selkie is knocked out!" — a folded KO's stamp, set under the headline in the KO's colour. */
  bannerKo?: string;
  /** The beat's Fainted events wait KO_HOLD_MS before landing, so the bar empties before the card goes. */
  holdsKo?: true;
  /** Secondary readout — a Field Effect's rules text. */
  bannerMeta?: string;
  /** Extra class for the bannerMeta span. */
  bannerMetaClass?: string;
  /** How hard this beat lands on one figure (impactOf): the arena shakes for it, harder for 'massive'. */
  impact?: Impact;
  /** A dramatic entrance (entrances.ts): FightScreen veils and shakes, beatSfx plays the horn, music drops rate. One flag so a future entrance opts in by id alone. */
  dramaticEntrance?: true;
  /** A scene played over the field before the arrival it announces (entrances.ts cinematicEntranceFor): FightScreen holds playback until it is done. Carries no events. */
  cinematic?: CinematicEntrance;
  /** The fight's opening beat (openingBeats.ts). Carries no events, so beatSfx has to be told what it is. */
  engagement?: true;
  /**
   * Whoever is mid-action on this beat — the figure holds its action frame
   * (styles.css `.striking`). Stamped from the declaration through every beat
   * the action goes on to produce: the damage, what it afflicted, the KO. So
   * the pose is up for exactly as long as the console is still talking about
   * that move, and drops on the first beat that isn't about it.
   */
  strikeCombatantId?: string;
  /**
   * A switch (2026-09-25, per user direction — Pokémon's recall and send-out, without the ball;
   * one beat since 2026-09-30): `recallCombatantId` is the hero leaving, drawn back into its
   * platform while FightScreen holds the swap back; `summonCombatantIds` are the ones arriving,
   * rising out of the same ground once the swap lands (styles.css .recalling / .summoning) — two
   * when both fallen slots are filled at once.
   */
  recallCombatantId?: string;
  summonCombatantIds?: readonly string[];
  /**
   * A move's payload LANDING on a figure this beat (TypeFx.tsx), and the cast
   * sound beatSfx layers under it. Stamped on the beat where the target takes it
   * — the damage, the heal, the stat change — never on the declaration, so the
   * element arrives with its consequence. An `element` is the move's type
   * manifesting on a foe; a `buff` is the one universal grant animation, tinted
   * by the type and wearing its glyph, for a target on the caster's own side.
   */
  fx?: readonly BeatFx[];
}

export type Impact = 'heavy' | 'massive';

/**
 * Whether a beat shakes the arena, kept for the rare moment: 'massive' when it takes a hero from full
 * HP to knocked out, 'heavy' when a buff takes a stat to its top step. Recoil and self-costs never count.
 */
export function impactOf(events: readonly CombatEvent[]): Impact | undefined {
  const struck = new Set<string>();
  const startHp = new Map<string, { hp: number; max: number }>();
  const endHp = new Map<string, number>();
  let maxedBuff = false;
  for (const e of events) {
    if (e.type === 'DamageDealt' && !e.recoil && !e.selfCost && !e.retribution) struck.add(e.targetCombatantId);
    else if (e.type === 'StatusDetonated') struck.add(e.combatantId);
    else if (e.type === 'HpChanged') {
      if (!startHp.has(e.combatantId)) startHp.set(e.combatantId, { hp: e.previousHp, max: e.maxHp });
      endHp.set(e.combatantId, e.newHp);
    } else if (e.type === 'StatChanged' && e.stages && e.delta > 0 && e.newValue >= STAGE_LIMIT) maxedBuff = true;
  }
  for (const id of struck) {
    const start = startHp.get(id);
    if (start && start.hp >= start.max && (endHp.get(id) ?? 1) <= 0) return 'massive';
  }
  return maxedBuff ? 'heavy' : undefined;
}

/** The first beat only announces the move the second one lands: played as one, the second following on its own. */
export function runsInto(beat: Beat | null | undefined, next: Beat | null | undefined): boolean {
  const said = beat?.bannerMove;
  const lands = next?.actionMove;
  return !!said && !!lands && !next?.bannerMove && said.casterId === lands.casterId && said.moveId === lands.moveId && said.itemId === lands.itemId;
}

/** What the cast strip calls the move's kind: the damage pipeline it swings on, or what a non-damage move does. */
function castLabel(move: MoveDefinition): string {
  if (move.kind === 'damage') return move.category === 'physical' ? 'Physical' : 'Magical';
  if (move.kind === 'heal') return 'Heal';
  return moveKindGlyph(move) === 'debuff' ? 'Debuff' : 'Buff';
}

/** One consequence of an action folded beside its headline: who it landed on, and what. */
export interface BeatRider {
  /** The passive that produced it, when one did. */
  source?: string;
  who?: string;
  text: string;
  /** The popup class it carried on the figure, so the chip wears the same colour. */
  className?: string;
}

/**
 * What the post-pass (`fold`) needs to know about a beat it did not build: which action it
 * belongs to and what part it plays there. Never on a Beat — the view has no use for it.
 */
interface BeatMeta {
  /** The action, switch or run of reactions the beat belongs to; null for one that stands apart. */
  group: number | null;
  /** The declaration that opens an action: its own beat, the move announced before it lands. */
  declares?: true;
  /** Never folded, whatever surrounds it. */
  solo?: true;
  /** The passive the beat narrates, named on its rider chip. */
  source?: string;
  /** The move's own blow (not recoil, a self-cost or a passive): the headline a run of them shares. */
  hit?: { targetId: string; amount: number; tag?: string; tagKind: NonNullable<BeatFlavor['bannerFocusKind']> };
  /** Who this beat knocks out — a KO beat, folded into the blow before it. */
  ko?: readonly string[];
  /** A switch's arrival, so two fallen slots filled at once read as one send-out. */
  switchIn?: string;
}

export interface BeatFx {
  combatantId: string;
  type: string;
  /** How many of the effect to draw — a broadside draws the balls it actually fired. Absent = the shape's own default. */
  count?: number;
  /**
   * 'element' is the move's type manifesting on a foe and 'buff' the universal grant; 'cannonball'
   * is Broadside's volley (PASSIVE_FX), a passive whose payload is a picture of its own rather
   * than of its type.
   */
  kind: 'element' | 'buff' | 'cannonball';
}

/**
 * A passive whose payload wants its own animation rather than its owner's element. Keyed by
 * passive id, the same way classIcons.tsx keys a Class's glyph — presentation, authored per card.
 */
const PASSIVE_FX: Record<string, BeatFx['kind']> = {
  broadsideFire: 'cannonball',
};

export interface Beat extends BeatFlavor {
  /** Events to apply, in order, when this beat is revealed. */
  events: CombatEvent[];
  banner: string;
  popups: BeatPopup[];
}

/**
 * Everything a declared move can go on to emit. While the stream stays inside
 * this set the actor is still mid-move, so its figure keeps its action frame;
 * the first event outside it (a round boundary, a DoT tick, a switch, the Pact)
 * ends the action and puts the figure back at rest.
 */
const ACTION_EVENTS: ReadonlySet<CombatEvent['type']> = new Set([
  'MoveDeclared',
  'MoveUsed',
  'ItemFired',
  'ItemChargeChanged',
  'ManaChanged',
  'ManaGranted',
  'DamageDealt',
  'HpChanged',
  'Healed',
  'Fainted',
  'Endured',
  'StatChanged',
  'StatusApplied',
  'StatusRemoved',
  'StatusDetonated',
  'PassiveTriggered',
  'ActionBlocked',
  'MoveGuarded',
  'StatusRefused',
  'StatRefused',
  'ChargeRestored',
]);

/** What keeps an action's (or a switch's) group open: its own events, and a Renew healing as it lands. */
const GROUP_EVENTS: ReadonlySet<CombatEvent['type']> = new Set([...ACTION_EVENTS, 'StatusTicked']);

/** The card vocabulary (ATK, WIS), not the engine's field name — StatChangedEvent.stat is a bare string. */
function statLabel(stat: string): string {
  return STAT_LABELS[stat as StatKey] ?? stat;
}

/** " on A" / " on A and B" / " on A, B and C"; empty when the only target is the actor. */
function targetClause(targetIds: readonly string[], actorId: string, name: (id: string) => string): string {
  const ids = targetIds.filter((id) => id !== actorId);
  if (ids.length === 0) return '';
  const names = ids.map(name);
  const joined = names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
  return ` on ${joined}`;
}

/** What the player is shown for a status: its name, never its id ("Arcane Force", not "ArcaneForce"). */
function statusName(statusId: string): string {
  return statuses[statusId]?.name ?? statusId;
}

/** "A", "A and B", "A, B and C". */
function joinNames(names: readonly string[]): string {
  if (names.length <= 1) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/** A passive's name without its parenthetical — "Ink Mark (Fire)" and "(Water)" are one family. */
function passiveFamily(label: string): string {
  return label.replace(/\s*\([^)]*\)$/, '');
}

/** What rides along inside the round's end beat without a figure of its own. */
const ROUND_END_BOOKKEEPING: ReadonlySet<CombatEvent['type']> = new Set([
  'StatusRemoved',
  'Healed',
  'ManaChanged',
  'ManaSurcharged',
  'Endured',
  'FieldEffectTicked',
  'RoundEnded',
]);

/** Consecutive StatChanged events, folded per target, first-seen order kept. */
function groupByCombatant(changes: readonly StatChangedEvent[]): { combatantId: string; changes: StatChangedEvent[] }[] {
  const groups: { combatantId: string; changes: StatChangedEvent[] }[] = [];
  for (const change of changes) {
    const group = groups.find((g) => g.combatantId === change.combatantId);
    if (group) group.changes.push(change);
    else groups.push({ combatantId: change.combatantId, changes: [change] });
  }
  return groups;
}

/** "falls" for one stat on one hero, "fall" once the subject is plural; "can't go any lower / higher" when the band took the whole change. */
function statVerb(changes: readonly StatChangedEvent[], plural: boolean): string {
  const rising = changes.every((c) => c.delta > 0);
  // A drop the floor took whole is still a fall in kind, so "-24 DEF (no lower), WIS can't go lower" reads as one.
  const heldWhole = changes.every((c) => c.capped && c.delta === 0);
  // A change the band took whole is still a rise or a fall in kind; which end is read off where it stopped (newValue).
  const heldUp = heldWhole && changes.every((c) => c.newValue > 0);
  const falling = changes.every((c) => c.delta < 0 || (c.capped && c.delta === 0 && !heldUp));
  const verb = heldWhole ? (heldUp ? "can't go any higher" : "can't go any lower") : rising ? 'rise' : falling ? 'fall' : 'shift';
  // A stage change says how far: "rises sharply" at two steps, "drastically" at three or more (docs/stat-stages.md §4).
  const steps = Math.max(...changes.map((c) => (c.stages ? Math.abs(c.delta) : 0)));
  const adverb = heldWhole || !(rising || falling) ? '' : steps >= 3 ? ' drastically' : steps === 2 ? ' sharply' : '';
  if (plural || changes.length > 1) return `${verb}${adverb}`;
  return heldWhole ? verb : `${verb}s${adverb}`;
}

/** What two targets have to match on for the beat to read as one sentence about both. */
function signatureOf(changes: readonly StatChangedEvent[]): string {
  return changes.map((c) => `${c.stat}:${c.delta}${c.capped ? (c.delta > 0 || (c.delta === 0 && c.newValue > 0) ? 'c' : 'f') : ''}`).join(',');
}

/**
 * The console's big line: "-10 DEF/WIS" when one number covers them all, else "+10 ATK -5 DEF".
 * A change the band held reads "DEF can't go lower" / "ATK can't go higher" when nothing landed and "-12 DEF (no lower)" / "+12 ATK (no higher)" when some did.
 */
function deltaSummary(changes: readonly StatChangedEvent[]): string {
  const sign = (d: number) => (d > 0 ? '+' : '');
  const up = (c: StatChangedEvent) => (c.delta !== 0 ? c.delta > 0 : c.newValue > 0);
  const edge = (c: StatChangedEvent) => (up(c) ? 'higher' : 'lower');
  // A stage reads as arrows, never a number: "ATK ▲▲" (docs/stat-stages.md §4).
  const amount = (c: StatChangedEvent, labels: string) =>
    c.stages ? `${labels} ${(c.delta > 0 ? '▲' : '▼').repeat(Math.abs(c.delta))}` : `${sign(c.delta)}${c.delta} ${labels}`;
  const one = (c: StatChangedEvent) =>
    c.capped && c.delta === 0 ? `${statLabel(c.stat)} can't go ${edge(c)}` : `${amount(c, statLabel(c.stat))}${c.capped ? ` (no ${edge(c)})` : ''}`;
  const first = changes[0];
  if (changes.every((c) => c.delta === first.delta && !!c.stages === !!first.stages && !!c.capped === !!first.capped && up(c) === up(first))) {
    if (first.capped && first.delta === 0) return `${changes.map((c) => statLabel(c.stat)).join('/')} can't go ${edge(first)}`;
    return `${amount(first, changes.map((c) => statLabel(c.stat)).join('/'))}${first.capped ? ` (no ${edge(first)})` : ''}`;
  }
  return changes.map(one).join(' ');
}

/** One target's clause, for the case where the targets took different payloads. */
function statClause(targetName: string, changes: readonly StatChangedEvent[]): string {
  return `${targetName}'s ${joinNames(changes.map((c) => c.stat))} ${statVerb(changes, false)} (${deltaSummary(changes)})`;
}

/**
 * The engine reads a guard before it declares the move the guard stops (resolveRound: guards are
 * checked after every redirect, ahead of the mana spend), so "Endbringer turns it away!" would play
 * before the move it turned away was named. Shown after that move's declaration instead, with the
 * reactions it set off, as part of the move's outcome. Presentation only: the end state is the
 * engine's either way.
 */
function guardsAfterDeclaration(events: readonly CombatEvent[]): CombatEvent[] {
  const out: CombatEvent[] = [];
  let i = 0;
  while (i < events.length) {
    const e = events[i];
    if (e.type !== 'MoveGuarded') {
      out.push(e);
      i++;
      continue;
    }
    let j = i;
    while (j < events.length && events[j].type !== 'MoveDeclared' && events[j].type !== 'TurnStarted' && events[j].type !== 'ActionBlocked') j++;
    const declared = events[j];
    if (declared?.type !== 'MoveDeclared' || declared.combatantId !== e.sourceCombatantId) {
      out.push(...events.slice(i, j));
      i = j;
      continue;
    }
    let k = j + 1;
    while (events[k]?.type === 'MoveUsed' || events[k]?.type === 'ManaChanged') k++;
    out.push(...events.slice(j, k), ...events.slice(i, j));
    i = k;
  }
  return out;
}

export function buildBeats(
  stream: readonly CombatEvent[],
  heroes: Record<string, HeroDefinition>,
  moves: Record<string, MoveDefinition>,
  combatants: CombatState['combatants'],
  playerSide: Side
): Beat[] {
  const events = guardsAfterDeclaration(stream);
  const name = (id: string) => heroes[combatants[id]?.heroId]?.name ?? id;
  /** A combatant's primary type — what a passive's own effect is tinted in, having no move to read. */
  const ownerType = (id: string) => heroes[combatants[id]?.heroId]?.types[0] ?? 'Steel';
  const beats: Beat[] = [];
  // Events with no beat of their own ride along on the next beat that has one.
  let carry: CombatEvent[] = [];
  let i = 0;
  // The line already told this round: the other Hand writing it too is no news.
  let toldLine: string | null = null;
  // Who declared the move currently being narrated, held until an event that
  // can't belong to it comes through (ACTION_EVENTS below).
  let striker: string | undefined;
  let strikerAction: BeatMove | undefined;
  // The move being narrated, and who has already had its landing animated. A
  // move animates ONCE per target — on its first payload beat against them, so a
  // rider status behind a hit doesn't light the figure twice — except that every
  // hit of a multi-hit move lands (DamageDealt bypasses the set).
  let strikerMove: MoveDefinition | undefined;
  let landed = new Set<string>();
  // The round's end beat (regen and ticks), so a field lapsing right behind it can ride on it.
  let roundEndBeat = null as Beat | null;
  // The action, switch or run of reactions being narrated (BeatMeta.group); `fold` makes each one beat.
  let group: number | null = null;
  let groupSeq = 0;
  // The group a send-out into a fallen slot opened, so a second one beside it joins it.
  let replacementGroup: number | null = null;
  const meta = new Map<Beat, BeatMeta>();

  function push(applied: CombatEvent[], banner: string, popups: BeatPopup[] = [], flavor: BeatFlavor = {}, about: Omit<BeatMeta, 'group'> = {}) {
    const beat: Beat = { events: [...carry, ...applied], banner, popups, strikeCombatantId: striker, actionMove: striker ? strikerAction : undefined, ...flavor };
    beats.push(beat);
    meta.set(beat, { group, ...about });
    carry = [];
  }

  /** A KO split off the blow before it: its own beat until `fold` puts it back, held, on that blow. */
  function pushKo(faints: readonly FaintedEvent[]) {
    const who = joinNames(faints.map((f) => name(f.combatantId)));
    push([...faints], `${who} ${faints.length > 1 ? 'are' : 'is'} knocked out!`, [], { bannerFocusKind: 'ko' }, { ko: faints.map((f) => f.combatantId) });
  }

  /** The landing on `targetId` of the move being narrated, or nothing if there is no move or it already landed there. */
  function landing(targetId: string, force = false): BeatFx[] | undefined {
    if (!striker || !strikerMove) return undefined;
    if (!force && landed.has(targetId)) return undefined;
    landed.add(targetId);
    const kind = combatants[targetId]?.side === combatants[striker]?.side ? 'buff' : 'element';
    return [{ combatantId: targetId, type: strikerMove.type, kind }];
  }

  /** One landing per target group, for a beat that folds several targets. */
  function landings(targetIds: readonly string[]): BeatFx[] | undefined {
    const all = targetIds.flatMap((id) => landing(id) ?? []);
    return all.length > 0 ? all : undefined;
  }

  /**
   * A heal-over-time that heals as it lands (Renew's first heal, docs/status-ladders-and-fields.md
   * §2), inside the move that put it there: part of that move's outcome, not the round's end.
   */
  function landingTicks() {
    const applied: CombatEvent[] = [];
    const popups: BeatPopup[] = [];
    const clauses: string[] = [];
    while (events[i]?.type === 'StatusTicked') {
      const tick = events[i++] as StatusTickedEvent;
      applied.push(tick);
      if (events[i]?.type === 'HpChanged') applied.push(events[i++]);
      if (tick.kind === 'duration') continue;
      const who = name(tick.combatantId);
      const flavored = STATUS_TICK_BANNER[tick.statusId] !== undefined;
      popups.push({
        combatantId: tick.combatantId,
        text: tick.blocked ? 'No heal' : `${tick.kind === 'damage' ? '-' : '+'}${tick.amount}`,
        className: tick.blocked ? 'popup-debuff' : flavored ? `popup-${tick.statusId.toLowerCase()}` : tick.kind === 'heal' ? 'popup-heal' : 'popup-damage',
        glyph: tick.statusId,
      });
      clauses.push(tick.blocked ? `${who} can't be healed` : STATUS_TICK_BANNER[tick.statusId]?.(who, tick.amount) ?? `${who} ${tick.kind === 'damage' ? 'takes' : 'recovers'} ${tick.amount} from ${tick.statusId}`);
    }
    if (popups.length === 0) {
      carry.push(...applied);
      return;
    }
    push(applied, clauses.join('; '), popups, { bannerFocus: clauses.join('; '), bannerFocusKind: popups.every((p) => p.text.startsWith('+')) ? 'heal' : 'damage' });
  }

  /**
   * The round's end as ONE beat (2026-09-30, per user direction, widened from the regen-and-tick
   * block it was): bench and mana regen, every status tick and expiry, every passive that fires on
   * them or on the round's end (the Marks, Halo, Rivet, Sporefall…) with its payload, and a field
   * lapsing — none of it a decision, and 1.8 taps a round before. Each figure gets one popup: its
   * net HP (glyph of the biggest tick), else its stat shift, else what it gained, else its mana; the
   * detail stays in the Battle Log. A KO still splits off, one beat for all of them, so the bar
   * drains before the card leaves; the Clock, a draining field and a field set carry rules text and
   * keep beats of their own.
   */
  function roundEnd() {
    const applied: CombatEvent[] = [];
    const faints: FaintedEvent[] = [];
    const hp = new Map<string, { delta: number; glyph: string; glyphAmount: number; named: boolean }>();
    const mana = new Map<string, number>();
    const shifts = new Map<string, StatChangedEvent[]>();
    const gained = new Map<string, string[]>();
    const clauses: string[] = [];
    const sources: string[] = [];
    let faded: string | null = null;
    // Renew heals as it lands, so a tick can come mid-round: only regen or the round's end itself
    // earns the beat its "round ends" title.
    let closing = false;
    const hpOf = (id: string) => hp.get(id) ?? { delta: 0, glyph: '', glyphAmount: -1, named: false };
    const source = (label: string) => {
      if (!sources.includes(label)) sources.push(label);
    };
    for (;;) {
      const next = events[i];
      if (!next) break;
      if (next.type === 'BenchRegenTicked' || next.type === 'ManaRegenTicked' || next.type === 'RoundEnded') closing = true;
      if (next.type === 'BenchRegenTicked') {
        const cur = hpOf(next.combatantId);
        cur.delta += next.hpRegen;
        hp.set(next.combatantId, cur);
      } else if (next.type === 'ManaRegenTicked') {
        mana.set(next.combatantId, (mana.get(next.combatantId) ?? 0) + next.manaRegen);
      } else if (next.type === 'StatusTicked') {
        applied.push(next);
        i++;
        if (next.kind !== 'duration') {
          const cur = hpOf(next.combatantId);
          cur.delta += next.kind === 'damage' ? -next.amount : next.amount;
          cur.named = true;
          if (next.amount > cur.glyphAmount) {
            cur.glyph = next.statusId;
            cur.glyphAmount = next.amount;
          }
          hp.set(next.combatantId, cur);
          source(next.statusId);
          clauses.push(
            next.blocked
              ? `${name(next.combatantId)} can't be healed`
              : STATUS_TICK_BANNER[next.statusId]?.(name(next.combatantId), next.amount) ??
              `${name(next.combatantId)} ${next.kind === 'damage' ? 'takes' : 'recovers'} ${next.amount} from ${next.statusId}`
          );
          // The tick's own HP change is counted by its amount above, not again below.
          if (events[i]?.type === 'HpChanged') applied.push(events[i++]);
        }
        continue;
      } else if (next.type === 'HpChanged') {
        const cur = hpOf(next.combatantId);
        cur.delta += next.newHp - next.previousHp;
        cur.named = true;
        hp.set(next.combatantId, cur);
      } else if (next.type === 'PassiveTriggered') {
        const label = passiveFamily(passives[next.passiveId]?.name ?? next.passiveId);
        source(label);
        clauses.push(`${name(next.combatantId)}'s ${label}`);
      } else if (next.type === 'StatusApplied') {
        const shield = statuses[next.statusId]?.pipeline === 'shield';
        gained.set(next.combatantId, [...(gained.get(next.combatantId) ?? []), shield && next.magnitude !== undefined ? `Shield ${next.magnitude}` : next.statusId]);
      } else if (next.type === 'StatChanged') {
        shifts.set(next.combatantId, [...(shifts.get(next.combatantId) ?? []), next]);
      } else if (next.type === 'ManaGranted') {
        mana.set(next.targetCombatantId, (mana.get(next.targetCombatantId) ?? 0) + next.amount);
      } else if (next.type === 'FieldEffectExpired') {
        faded = fieldEffects[next.fieldEffectId]?.name ?? next.fieldEffectId;
      } else if (next.type === 'Fainted') {
        // A KO ends the beat; every KO standing in a row behind it shares one beat of its own.
        while (events[i]?.type === 'Fainted') faints.push(events[i++] as FaintedEvent);
        break;
      } else if (!ROUND_END_BOOKKEEPING.has(next.type)) {
        break;
      }
      applied.push(next);
      i++;
    }

    const popups: BeatPopup[] = [];
    for (const combatantId of new Set([...hp.keys(), ...shifts.keys(), ...gained.keys(), ...mana.keys()])) {
      const tick = hp.get(combatantId);
      const shift = shifts.get(combatantId);
      const marks = gained.get(combatantId);
      const regen = mana.get(combatantId) ?? 0;
      const ticked = !!tick && tick.delta !== 0;
      if (ticked) {
        const flavored = tick.glyph !== '' && STATUS_TICK_BANNER[tick.glyph] !== undefined;
        popups.push({
          combatantId,
          text: `${tick.delta > 0 ? '+' : ''}${tick.delta}`,
          className: flavored ? `popup-${tick.glyph.toLowerCase()}` : tick.delta > 0 ? 'popup-heal' : 'popup-damage',
          glyph: tick.glyph || undefined,
          ...(tick.named ? {} : { bench: true as const }),
        });
      }
      if (shift) {
        popups.push({ combatantId, text: deltaSummary(shift), className: shift.every((c) => c.delta > 0) ? 'popup-buff' : 'popup-debuff' });
      } else if (marks && !ticked) {
        const shield = marks.some((m) => m.startsWith('Shield'));
        popups.push({ combatantId, text: [...new Set(marks)].join(' · '), className: shield ? 'popup-shield-gain' : 'popup-status', glyph: shield ? 'Shield' : undefined });
      } else if (regen > 0 && !ticked) {
        popups.push({ combatantId, text: `+${regen}`, className: 'popup-mana' });
      }
    }

    // The big line names what hurt or healed someone for a reason — a tick or a passive — and
    // leaves the bench's quiet regen to its popup.
    let net = 0;
    const focus: string[] = [];
    for (const [combatantId, tick] of hp) {
      if (!tick.named || tick.delta === 0) continue;
      net += tick.delta;
      focus.push(`${name(combatantId)} ${tick.delta > 0 ? '+' : '−'}${Math.abs(tick.delta)}`);
    }
    const eventful = clauses.length > 0;
    const sentence = eventful ? clauses.join('; ') : 'Mana recovers';
    push(applied, faded ? `${sentence}; ${faded} fades from the battlefield.` : sentence, popups, {
      bannerLead: eventful && closing ? 'The round ends' : undefined,
      bannerFocus: !eventful ? 'Mana recovers' : focus.length > 0 ? focus.join(' · ') : sources.join(' · '),
      bannerSub: eventful && focus.length > 0 ? `▸${sources.join(' · ')}` : undefined,
      bannerFocusKind: !eventful ? 'mana' : net < 0 ? 'damage' : net > 0 ? 'heal' : 'status',
      bannerMeta: faded ? `${faded} fades` : undefined,
    });
    roundEndBeat = beats[beats.length - 1];
    if (faints.length > 0) {
      const who = joinNames(faints.map((f) => name(f.combatantId)));
      push(faints, `${who} ${faints.length > 1 ? 'are' : 'is'} knocked out!`, [], { bannerFocusKind: 'ko' });
    }
  }

  while (i < events.length) {
    const e = events[i];
    if (!GROUP_EVENTS.has(e.type) && e.type !== 'SwitchedIn') {
      group = null;
      replacementGroup = null;
    }
    if (!ACTION_EVENTS.has(e.type) && !(e.type === 'StatusTicked' && group !== null)) striker = undefined;

    switch (e.type) {
      case 'RoundEnded':
        if (events[i + 1]?.type === 'PassiveTriggered') {
          roundEnd();
          break;
        }
        carry.push(e);
        i++;
        break;

      case 'RoundStarted':
      case 'RoundOrdered':
      case 'TurnStarted':
        carry.push(e);
        i++;
        break;

      case 'MoveDeclared': {
        striker = e.combatantId;
        landed = new Set();
        group = ++groupSeq;
        replacementGroup = null;
        const applied: CombatEvent[] = [e];
        i++;
        let manaSpent: number | undefined;
        let itemId: string | undefined;
        if (events[i]?.type === 'MoveUsed') {
          manaSpent = (events[i] as MoveUsedEvent).manaSpent;
          applied.push(events[i++]);
        } else if (events[i]?.type === 'ItemFired') {
          itemId = (events[i] as Extract<CombatEvent, { type: 'ItemFired' }>).itemId;
          applied.push(events[i++]);
        }
        if (events[i]?.type === 'ManaChanged') applied.push(events[i++]);
        if (events[i]?.type === 'ItemChargeChanged') applied.push(events[i++]);

        const actorHero = heroes[combatants[e.combatantId]?.heroId];
        const move = actorHero ? moveForHero(moves[e.moveId], actorHero) : moves[e.moveId];
        strikerMove = move;
        const actorSide = combatants[e.combatantId]?.side;
        const actorName = `${actorSide && actorSide !== playerSide ? 'Enemy ' : ''}${name(e.combatantId)}`;
        const clause = targetClause(e.targetCombatantIds, e.combatantId, name);
        const cost = manaSpent ?? move.manaCost;
        const lead = name(e.combatantId);
        strikerAction = {
          moveId: e.moveId,
          ...(itemId ? { itemId } : {}),
          casterId: e.combatantId,
          enemy: !!actorSide && actorSide !== playerSide,
          targetIds: e.targetCombatantIds,
          ...(move ? { fx: moveFxFor(move) } : {}),
        };
        const itemName = itemId ? equipment[itemId]?.name ?? itemId : undefined;
        push(
          applied,
          itemName ? `${actorName} unleashes ${itemName}${clause}` : `${actorName} uses ${move.name}${clause}`,
          [],
          {
            bannerLead: lead,
            bannerFocus: move.name,
            // `clause` is " on X and Y" — slice past " on".
            bannerSub: clause ? `▸${clause.slice(3)}` : undefined,
            bannerAccent: getTypeColor(move.type),
            bannerCast: itemId
              ? undefined
              : {
                  kind: moveKindGlyph(move),
                  label: castLabel(move),
                  cost,
                },
            bannerMove: strikerAction,
          },
          { declares: true }
        );
        break;
      }

      case 'DamageDealt': {
        const applied: CombatEvent[] = [e];
        i++;
        // A hit that empties a Shield removes it BEFORE the HP change lands (docs/shield.md §4).
        let shieldBroken = false;
        if (events[i]?.type === 'StatusRemoved' && (events[i] as { reason?: string }).reason === 'broken') {
          applied.push(events[i++]);
          shieldBroken = true;
        }
        if (events[i]?.type === 'HpChanged') applied.push(events[i++]);
        // Fainted gets its OWN beat here, so the bar is seen to hit 0 before the card vanishes;
        // `fold` puts it back on this blow and FightScreen holds it there for KO_HOLD_MS.
        let faintEvent: FaintedEvent | null = null;
        if (events[i]?.type === 'Fainted') faintEvent = events[i++] as FaintedEvent;
        const tagText = e.isCrit ? 'Critical hit!' : e.typeMult >= 2 ? 'Super effective!' : e.typeMult <= 0.5 ? 'Not very effective...' : undefined;
        const tag = e.isCrit
          ? ' — Critical hit!'
          : e.typeMult >= 2
            ? ' — Super effective!'
            : e.typeMult <= 0.5
              ? ' — Not very effective...'
              : '';
        const tagKind = e.isCrit ? 'crit' : e.typeMult >= 2 ? 'super' : e.typeMult <= 0.5 ? 'resist' : 'damage';
        const targetName = name(e.targetCombatantId);
        // Haunt dragged this target into a hit declared against its Haunted partner.
        const haunted = e.viaStatusId === 'Haunt';
        const absorbed = e.absorbed ?? 0;
        // The Shield's share is the figure the player sees, never a silent nothing (docs/shield.md §3.3):
        // a hit it takes whole rises in the Shield's tone; one that gets through shows both numbers.
        const shieldPopup: BeatPopup | null =
          absorbed > 0
            ? {
                combatantId: e.targetCombatantId,
                text: e.amount > 0 ? `-${absorbed} · -${e.amount}` : `-${absorbed}`,
                className: shieldBroken ? 'popup-shield-broken' : 'popup-shield',
                glyph: 'Shield',
              }
            : null;
        const banner = e.recoil
          ? `${targetName} takes ${e.amount} recoil`
          : e.retribution
            ? `${targetName} takes ${e.amount} damage — everything ${name(e.sourceCombatantId)} absorbed, returned`
            : shieldBroken
              ? `${targetName}'s Shield breaks — takes ${e.amount} damage${tag}`
              : absorbed > 0
                ? `${targetName}'s Shield absorbs ${absorbed}${tag}`
                : haunted
                  ? `${targetName} is caught in the Haunt — takes ${e.amount} damage${tag}`
                  : `${targetName} takes ${e.amount} damage${tag}`;
        push(
          applied,
          banner,
          [
            shieldPopup ?? {
              combatantId: e.targetCombatantId,
              text: `-${e.amount}`,
              className: haunted ? 'popup-haunt' : e.isCrit ? 'popup-crit' : 'popup-damage',
              glyph: haunted ? 'Haunt' : undefined,
            },
          ],
          {
            bannerLead: shieldBroken
              ? `${targetName}'s Shield breaks — takes`
              : absorbed > 0
                ? `${targetName}'s Shield absorbs`
                : haunted
                  ? `${targetName} is caught in the Haunt`
                  : `${targetName} takes`,
            bannerFocus: absorbed > 0 && !shieldBroken ? `${absorbed}` : `${e.amount} damage`,
            bannerFocusKind: absorbed > 0 && !shieldBroken ? 'shield' : tagKind,
            bannerTag: tagText,
            // The caster paying its own price is not the element arriving anywhere.
            fx: e.recoil || e.retribution || e.selfCost ? undefined : landing(e.targetCombatantId, true),
          },
          e.recoil || e.selfCost || e.retribution
            ? {}
            : { hit: { targetId: e.targetCombatantId, amount: e.amount + absorbed, tag: tagText, tagKind: absorbed > 0 && !shieldBroken ? 'shield' : tagKind } }
        );
        if (faintEvent) pushKo([faintEvent]);
        break;
      }

      case 'StatusDetonated': {
        // Followed by StatusRemoved 'consumed', then whatever the set-off did there: HP (and a KO), steps, Mana.
        const applied: CombatEvent[] = [e];
        i++;
        if (events[i]?.type === 'StatusRemoved') applied.push(events[i++]);
        if (events[i]?.type === 'StatusRemoved' && (events[i] as { reason?: string }).reason === 'broken') applied.push(events[i++]);
        if (events[i]?.type === 'HpChanged') applied.push(events[i++]);
        let faintEvent: FaintedEvent | null = null;
        if (events[i]?.type === 'Fainted') faintEvent = events[i++] as FaintedEvent;
        while (e.stages?.length && events[i]?.type === 'StatChanged' && (events[i] as StatChangedEvent).combatantId === e.combatantId) applied.push(events[i++]);
        if (e.manaStolen) {
          if (events[i]?.type === 'ManaChanged') applied.push(events[i++]);
          if (events[i]?.type === 'ManaGranted') applied.push(events[i++]);
        }
        const targetName = name(e.combatantId);
        const absorbed = e.absorbed ?? 0;
        const through = e.amount - absorbed;
        const lead = setOffLead(e, targetName);
        const result = setOffResult(e);
        const popup = e.amount > 0 ? (absorbed > 0 && through > 0 ? `-${absorbed} · -${through}` : `-${e.amount}`) : result;
        // Its own tap, never a rider on the hit that set it off: the detonation is the payoff the
        // Rune was written for. A KO it causes is held on it, as on a blow.
        push(
          faintEvent ? [...applied, faintEvent] : applied,
          absorbed > 0
            ? `${lead}: ${result} — the Shield takes ${absorbed}!`
            : `${lead}: ${result}!`,
          [{ combatantId: e.combatantId, text: popup, className: 'popup-rune', glyph: e.statusId }],
          {
            bannerLead: lead,
            bannerFocus: result,
            bannerFocusKind: 'detonate',
            ...(faintEvent ? { bannerKo: `${targetName} is knocked out!`, holdsKo: true as const } : {}),
          },
          { solo: true }
        );
        break;
      }

      // Dispatches on the passive's effect kind to know which trailing state-change event to fold in.
      case 'PassiveTriggered': {
        const applied: CombatEvent[] = [e];
        i++;
        const def = passives[e.passiveId];
        const ownerName = name(e.combatantId);
        const label = def?.name ?? e.passiveId;
        const effectKind = def?.reactive?.effect.kind;
        // A passive answering outside any action (a fight's opening, an entry) opens a run of its own,
        // so every reaction that follows it folds into one beat.
        if (group === null) group = ++groupSeq;
        const source = passiveFamily(label);

        if (effectKind === 'heal' && events[i]?.type === 'HpChanged') {
          const hp = events[i++] as HpChangedEvent;
          applied.push(hp);
          const amount = hp.newHp - hp.previousHp;
          push(
            applied,
            `${label} heals ${ownerName} for ${amount} HP!`,
            [{ combatantId: e.combatantId, text: `+${amount}`, className: 'popup-passive-heal' }],
            { bannerLead: `${label} · ${ownerName}`, bannerFocus: `+${amount} HP`, bannerFocusKind: 'heal' },
            { source }
          );
        } else if (effectKind === 'applyStatus' && events[i]?.type === 'StatusApplied') {
          // EVERY consecutive trigger of the same passive, as one beat: three spawn's Marks at a
          // round's end are one thing happening, not three taps. "Same" reads the name without its
          // parenthetical, so each type's Ink Mark folds with the others.
          const landed: StatusAppliedEvent[] = [events[i++] as StatusAppliedEvent];
          applied.push(landed[0]);
          // One trigger aimed at a group (Barbs at both foes) lands once per member.
          const statusEffect = def?.reactive?.effect;
          const groupAimed = statusEffect?.kind === 'applyStatus' && statusEffect.target === 'activeEnemies';
          const takeLandings = () => {
            while (groupAimed && events[i]?.type === 'StatusApplied' && (events[i] as StatusAppliedEvent).statusId === landed[0].statusId) {
              const more = events[i++] as StatusAppliedEvent;
              applied.push(more);
              landed.push(more);
            }
          };
          takeLandings();
          while (
            events[i]?.type === 'PassiveTriggered' &&
            events[i + 1]?.type === 'StatusApplied' &&
            passives[(events[i] as typeof e).passiveId]?.reactive?.effect.kind === 'applyStatus' &&
            passiveFamily(passives[(events[i] as typeof e).passiveId]?.name ?? '') === passiveFamily(label)
          ) {
            applied.push(events[i++]);
            const more = events[i++] as StatusAppliedEvent;
            applied.push(more);
            landed.push(more);
            takeLandings();
          }
          const statusIds = [...new Set(landed.map((l) => statusName(l.statusId)))];
          const who = joinNames([...new Set(landed.map((l) => name(l.combatantId)))]);
          const shownLabel = landed.length > 1 ? passiveFamily(label) : label;
          push(
            applied,
            landed.length > 1 ? `${shownLabel} marks ${who}!` : `${label} afflicts ${who} with ${statusIds[0]}!`,
            landed.map((l) => ({ combatantId: l.combatantId, text: statusName(l.statusId), className: 'popup-status' })),
            { bannerLead: `${shownLabel} · ${who}`, bannerFocus: statusIds.join(' · '), bannerFocusKind: 'status' },
            { source }
          );
        } else if (effectKind === 'statDelta' && events[i]?.type === 'StatChanged') {
          // A group-target effect emits one per member behind a single trigger; any other target is
          // one figure, so a StatChanged on another figure behind it is the move's own, not this passive's.
          const effect = def?.reactive?.effect;
          const spread = effect?.kind === 'statDelta' && effect.target === 'activeEnemies';
          const owner = (events[i] as StatChangedEvent).combatantId;
          const changes: StatChangedEvent[] = [];
          while (events[i]?.type === 'StatChanged' && (spread || (events[i] as StatChangedEvent).combatantId === owner)) {
            const changed = events[i++] as StatChangedEvent;
            changes.push(changed);
            applied.push(changed);
          }
          const groups = groupByCombatant(changes);
          const who = joinNames(groups.map((g) => name(g.combatantId)));
          push(
            applied,
            `${label} shifts ${who}'s ${joinNames(groups[0].changes.map((c) => c.stat))} (${deltaSummary(groups[0].changes)})`,
            groups.map((g) => ({
              combatantId: g.combatantId,
              text: deltaSummary(g.changes),
              className: g.changes.every((c) => c.capped && c.delta === 0)
              ? g.changes.every((c) => c.newValue > 0)
                ? 'popup-ceiling'
                : 'popup-floor'
              : g.changes.every((c) => c.delta > 0)
                ? 'popup-buff'
                : 'popup-debuff',
            })),
            {
              bannerLead: `${label} · ${who}`,
              bannerFocus: deltaSummary(groups[0].changes),
              bannerFocusKind: changes.every((c) => c.delta < 0) ? 'debuff' : 'buff',
            },
            { source }
          );
        } else if (effectKind === 'clearRaisedStages' && events[i]?.type === 'StatChanged') {
          // Every hero it reached, field and bench, in one beat.
          const changes: StatChangedEvent[] = [];
          while (events[i]?.type === 'StatChanged') {
            const changed = events[i++] as StatChangedEvent;
            changes.push(changed);
            applied.push(changed);
          }
          const groups = groupByCombatant(changes);
          const who = joinNames(groups.map((g) => name(g.combatantId)));
          push(
            applied,
            `${label} undoes ${who}'s raised stats`,
            groups.map((g) => ({ combatantId: g.combatantId, text: deltaSummary(g.changes), className: 'popup-debuff' })),
            { bannerLead: `${label} · ${ownerName}`, bannerFocus: 'Every buff undone', bannerFocusKind: 'debuff' },
            { source }
          );
        } else if (effectKind === 'manaSurcharge' && events[i]?.type === 'ManaSurcharged') {
          const taxed = events[i++] as ManaSurchargedEvent;
          applied.push(taxed);
          push(
            applied,
            `${label} grips ${name(taxed.combatantId)}: every move costs ${taxed.total} more Mana!`,
            [{ combatantId: taxed.combatantId, text: `+${taxed.delta} MP`, className: 'popup-debuff' }],
            { bannerLead: `${label} · ${name(taxed.combatantId)}`, bannerFocus: `+${taxed.total} MP a move`, bannerFocusKind: 'debuff' },
            { source }
          );
        } else if (effectKind === 'manaGrant' && events[i]?.type === 'ManaGranted') {
          const granted = events[i++] as ManaGrantedEvent;
          applied.push(granted);
          const over = granted.overflow > 0 ? ` (${granted.overflow} over)` : '';
          push(
            applied,
            `${label} gives ${name(granted.targetCombatantId)} ${granted.amount} MP${over}`,
            [{ combatantId: granted.targetCombatantId, text: `+${granted.amount} MP`, className: 'popup-mana' }],
            { bannerLead: `${label} · ${name(granted.targetCombatantId)}`, bannerFocus: `+${granted.amount} MP${over}`, bannerFocusKind: 'mana' },
            { source }
          );
        } else if (effectKind === 'damage' && events[i]?.type === 'HpChanged') {
          // EVERY consecutive HpChanged, each with the Fainted that may trail it: a group-target
          // effect (Broadside's volley, Dread's Nightmare) is one blow with several landings.
          const hits: HpChangedEvent[] = [];
          const faints: FaintedEvent[] = [];
          while (events[i]?.type === 'HpChanged') {
            const hp = events[i++] as HpChangedEvent;
            hits.push(hp);
            applied.push(hp);
            if (events[i]?.type === 'Fainted') faints.push(events[i++] as FaintedEvent);
          }
          // The status the payload spent (Broadside's magazine), so the chip clears on the same
          // beat — and what it held, which is how many balls the volley draws.
          let spent: number | undefined;
          while (events[i]?.type === 'StatusRemoved' && (events[i] as StatusRemovedEvent).combatantId === e.combatantId) {
            const removed = events[i++] as StatusRemovedEvent;
            applied.push(removed);
            spent = removed.magnitude ?? spent;
          }
          const struck = hits.map((hp) => ({ hp, amount: hp.previousHp - hp.newHp })).filter((h) => h.amount > 0);
          const who = joinNames(struck.map((h) => name(h.hp.combatantId)));
          const total = struck.reduce((sum, h) => sum + h.amount, 0);
          const fxKind = PASSIVE_FX[e.passiveId];
          push(
            applied,
            `${label} tears into ${who} for ${total} damage!`,
            struck.map((h) => ({ combatantId: h.hp.combatantId, text: `-${h.amount}`, className: 'popup-damage' })),
            {
              bannerLead: `${label} · ${ownerName}`,
              bannerFocus: `-${total}`,
              bannerFocusKind: 'damage',
              ...(fxKind
                ? {
                    fx: struck.map((h) => ({
                      combatantId: h.hp.combatantId,
                      type: ownerType(e.combatantId),
                      kind: fxKind,
                      ...(spent === undefined ? {} : { count: spent }),
                    })),
                  }
                : {}),
            },
            { source }
          );
          if (faints.length > 0) pushKo(faints);
        } else {
          // No state change followed (e.g. target already fainted) — carry rather than surface an empty beat.
          carry.push(...applied);
        }
        break;
      }

      case 'SwitchedIn': {
        const inName = name(e.inCombatantId);
        const arriving = combatants[e.inCombatantId]?.heroId;
        // The scene first, on its own beat with nothing applied, so the field is still the Herald's
        // fall when the Titan rises over it; the Eye's reveal beat is the one that puts it on the board.
        const cinematic = cinematicEntranceFor(arriving);
        const entrance = dramaticEntranceFor(arriving);
        // An entrance with a scene or a horn is its own moment, never folded into a send-out.
        if (cinematic || entrance || isWardenCombatant(e.inCombatantId)) {
          group = null;
          replacementGroup = null;
        } else if (e.outCombatantId || replacementGroup === null || group !== replacementGroup) {
          group = ++groupSeq;
          replacementGroup = e.outCombatantId ? null : group;
        }
        if (cinematic) push([], 'The Inkmaster takes up his pen', [], { cinematic, bannerFocusKind: 'ko' });
        if (entrance) {
          push([e], `${inName} takes the field!`, [], {
            bannerLead: entrance.lead,
            bannerFocus: inName,
            bannerFocusKind: 'ko',
            bannerMeta: entrance.meta,
            bannerMetaClass: 'banner-meta-rules',
            dramaticEntrance: true,
          });
          i++;
          break;
        }
        // A Warden (run/wardens.ts): the player's own first band, come in held by the Titan.
        if (isWardenCombatant(e.inCombatantId)) {
          push([e], `${inName} takes the field. ${WARDEN_ARRIVAL_LINE}`, [], {
            bannerFocus: inName,
            bannerFocusKind: 'ko',
            bannerMeta: WARDEN_ARRIVAL_LINE,
            bannerMetaClass: 'banner-meta-rules',
            dramaticEntrance: true,
            summonCombatantIds: [e.inCombatantId],
          });
          i++;
          break;
        }
        // One beat for the whole switch (2026-09-30, per user direction — it was two): FightScreen
        // holds the swap back while the leaving hero recalls, then lands it and the arrival is sent
        // out. A replacement for a fallen hero has nobody to recall.
        if (e.outCombatantId) {
          const outName = name(e.outCombatantId);
          push([e], `${outName} falls back — ${inName} switches in!`, [], {
            bannerLead: `${outName} falls back`,
            bannerFocus: inName,
            bannerSub: 'switches in',
            bannerFocusKind: 'buff',
            recallCombatantId: e.outCombatantId,
            summonCombatantIds: [e.inCombatantId],
          }, { switchIn: e.inCombatantId });
          i++;
          break;
        }
        push([e], `${inName} switches in!`, [], {
          bannerLead: 'Switching in',
          bannerFocus: inName,
          bannerFocusKind: 'buff',
          summonCombatantIds: [e.inCombatantId],
        }, { switchIn: e.inCombatantId });
        i++;
        break;
      }

      case 'Rested': {
        const applied: CombatEvent[] = [e];
        i++;
        if (events[i]?.type === 'ManaChanged') applied.push(events[i++]);
        const actorSide = combatants[e.combatantId]?.side;
        const actorName = `${actorSide && actorSide !== playerSide ? 'Enemy ' : ''}${name(e.combatantId)}`;
        push(
          applied,
          `${actorName} rests, restoring Mana to full`,
          [{ combatantId: e.combatantId, text: 'Full MP', className: 'popup-mana' }],
          { bannerLead: `${actorName} rests`, bannerFocus: 'Mana restored', bannerFocusKind: 'mana' }
        );
        break;
      }

      case 'Healed': {
        // A heal the field refused (Blood Moon): the beat is the refusal, not a +0.
        if (e.blocked) {
          const who = name(e.targetCombatantId);
          push([e], `${who} can't be healed!`, [{ combatantId: e.targetCombatantId, text: 'No heal', className: 'popup-debuff' }], {
            bannerLead: who,
            bannerFocus: "can't be healed",
            bannerFocusKind: 'debuff',
          });
          i++;
          break;
        }
        const applied: CombatEvent[] = [e];
        i++;
        if (events[i]?.type === 'HpChanged') applied.push(events[i++]);
        // A heal on both allies is one payload: every consecutive plain heal folds into this beat.
        const heals: HealedEvent[] = [e];
        while (!e.drain && events[i]?.type === 'Healed' && !(events[i] as HealedEvent).drain && !(events[i] as HealedEvent).blocked) {
          const more = events[i++] as HealedEvent;
          heals.push(more);
          applied.push(more);
          if (events[i]?.type === 'HpChanged') applied.push(events[i++]);
        }
        if (heals.length > 1) {
          const who = joinNames(heals.map((h) => name(h.targetCombatantId)));
          const uniform = heals.every((h) => h.amount === e.amount);
          push(
            applied,
            uniform ? `${who} recover ${e.amount} HP each` : heals.map((h) => `${name(h.targetCombatantId)} recovers ${h.amount} HP`).join('; '),
            heals.map((h) => ({ combatantId: h.targetCombatantId, text: `+${h.amount}`, className: 'popup-heal' })),
            {
              bannerLead: `${who} recover`,
              bannerFocus: uniform ? `+${e.amount} HP each` : heals.map((h) => `+${h.amount}`).join(' · '),
              bannerFocusKind: 'heal',
              fx: landings(heals.map((h) => h.targetCombatantId)),
            }
          );
          break;
        }
        const targetName = name(e.targetCombatantId);
        const drainedFrom = e.drain ? name(e.drain.fromCombatantId) : null;
        push(
          applied,
          drainedFrom ? `${targetName} drains ${e.amount} HP from ${drainedFrom}` : `${targetName} recovers ${e.amount} HP`,
          [{ combatantId: e.targetCombatantId, text: `+${e.amount}`, className: 'popup-heal' }],
          {
            bannerLead: drainedFrom ? `${targetName} drains ${drainedFrom}` : `${targetName} recovers`,
            bannerFocus: `+${e.amount} HP`,
            bannerFocusKind: 'heal',
            fx: landing(e.targetCombatantId),
          }
        );
        break;
      }

      // EVERY consecutive StatChanged, as one beat: a move that swings two stats (Weaken's DEF
      // and WIS) or hits both foes is one payload, so it costs one tap rather than four.
      case 'StatChanged': {
        const changes: StatChangedEvent[] = [];
        while (events[i]?.type === 'StatChanged') changes.push(events[i++] as StatChangedEvent);
        const groups = groupByCombatant(changes);
        const falling = changes.every((c) => c.delta < 0 || (c.capped && c.delta === 0 && c.newValue <= 0));
        // Identical payloads across targets read as one sentence about both, not as a list.
        const uniform = groups.every((g) => signatureOf(g.changes) === signatureOf(groups[0].changes));
        const lead = uniform
          ? `${joinNames(groups.map((g) => name(g.combatantId)))}'s ${joinNames(groups[0].changes.map((c) => c.stat))} ${statVerb(
              groups[0].changes,
              groups.length > 1
            )}`
          : groups.map((g) => statClause(name(g.combatantId), g.changes)).join('; ');
        push(
          changes,
          uniform ? `${lead} (${deltaSummary(groups[0].changes)})` : lead,
          groups.map((g) => ({
            combatantId: g.combatantId,
            text: deltaSummary(g.changes),
            className: g.changes.every((c) => c.delta > 0) ? 'popup-buff' : 'popup-debuff',
          })),
          {
            bannerLead: lead,
            bannerFocus: deltaSummary(groups[0].changes),
            bannerFocusKind: falling ? 'debuff' : 'buff',
            fx: landings(groups.map((g) => g.combatantId)),
          }
        );
        break;
      }

      case 'StatusApplied': {
        const targetName = name(e.combatantId);
        const detail = e.magnitude !== undefined ? ` (${statusHeldText(e.statusId, e.magnitude)})` : e.duration !== undefined ? ` (${e.duration})` : '';
        // Renew and Ambush are things a hero GAINS, and so is anything it puts on itself (Provoke);
        // only the rest are afflictions.
        const gained = statuses[e.statusId]?.positive || e.sourceCombatantId === e.combatantId;
        const verb = gained ? 'gains' : 'is afflicted with';
        if (statuses[e.statusId]?.pipeline === 'shield') {
          // A pool, not a mark: the figure is the beat, and at the cap the beat says why (docs/shield.md §5).
          // Laid on several allies at once (Tide Guard, Bastion), it is one beat with a figure each.
          const pools: StatusAppliedEvent[] = [e];
          while (events[i + pools.length]?.type === 'StatusApplied' && (events[i + pools.length] as StatusAppliedEvent).statusId === e.statusId) {
            pools.push(events[i + pools.length] as StatusAppliedEvent);
          }
          if (pools.length > 1) {
            const who = joinNames(pools.map((p) => name(p.combatantId)));
            const same = pools.every((p) => p.magnitude === e.magnitude && !p.capped);
            push(
              pools,
              same ? `${who} gain Shield ${e.magnitude}` : pools.map((p) => (p.capped ? `${name(p.combatantId)}'s Shield can't go any higher` : `${name(p.combatantId)} gains Shield ${p.magnitude}`)).join('; '),
              pools.map((p) => ({
                combatantId: p.combatantId,
                text: p.capped ? "Can't go any higher" : `Shield ${p.magnitude}`,
                className: p.capped ? 'popup-ceiling' : 'popup-shield-gain',
                glyph: 'Shield',
              })),
              {
                bannerLead: `${who} gain`,
                bannerFocus: same ? `Shield ${e.magnitude}` : 'Shield',
                bannerFocusKind: 'shield',
                fx: landings(pools.map((p) => p.combatantId)),
              }
            );
            i += pools.length;
            break;
          }
          const capped = e.capped === true;
          push(
            [e],
            capped ? `${targetName}'s Shield can't go any higher (${e.magnitude})` : `${targetName} gains Shield ${e.magnitude}`,
            [{ combatantId: e.combatantId, text: capped ? "Can't go any higher" : `Shield ${e.magnitude}`, className: capped ? 'popup-ceiling' : 'popup-shield-gain', glyph: 'Shield' }],
            {
              bannerLead: capped ? `${targetName}'s Shield` : `${targetName} gains`,
              bannerFocus: capped ? "can't go any higher" : `Shield ${e.magnitude}`,
              bannerFocusKind: 'shield',
              fx: landing(e.combatantId),
            }
          );
          i++;
          break;
        }
        // The same status landing on several targets back to back (a spread rider, a team grant) is
        // one payload, so one beat — the detail kept only when every target took the same figure.
        const group: StatusAppliedEvent[] = [e];
        let j = i + 1;
        while (events[j]?.type === 'StatusApplied' && (events[j] as StatusAppliedEvent).statusId === e.statusId && (events[j] as StatusAppliedEvent).combatantId !== e.combatantId) {
          group.push(events[j++] as StatusAppliedEvent);
        }
        if (group.length > 1) {
          const who = joinNames(group.map((g) => name(g.combatantId)));
          const same = group.every((g) => g.magnitude === e.magnitude && g.duration === e.duration);
          const pluralVerb = statuses[e.statusId]?.positive || group.every((g) => g.sourceCombatantId === g.combatantId) ? 'gain' : 'are afflicted with';
          push(
            group,
            `${who} ${pluralVerb} ${statusName(e.statusId)}${same ? detail : ''}`,
            group.map((g) => ({ combatantId: g.combatantId, text: statusName(e.statusId), className: 'popup-status' })),
            { bannerLead: `${who} ${pluralVerb}`, bannerFocus: `${statusName(e.statusId)}${same ? detail : ''}`, bannerFocusKind: 'status', fx: landings(group.map((g) => g.combatantId)) }
          );
          i = j;
          break;
        }
        push(
          [e],
          `${targetName} ${verb} ${statusName(e.statusId)}${detail}`,
          [{ combatantId: e.combatantId, text: statusName(e.statusId), className: 'popup-status' }],
          { bannerLead: `${targetName} ${verb}`, bannerFocus: `${statusName(e.statusId)}${detail}`, bannerFocusKind: 'status', fx: landing(e.combatantId) }
        );
        i++;
        break;
      }

      // The round's end: one beat for all of its upkeep (roundEnd, above).
      case 'BenchRegenTicked':
      case 'ManaRegenTicked':
      case 'StatusTicked':
        if (e.type === 'StatusTicked' && group !== null) landingTicks();
        else roundEnd();
        break;

      // A status leaving on its own — expiry, decay, a switch — is bookkeeping, carried so the
      // badge still clears. Only a cleanse is somebody's payload.
      case 'StatusRemoved': {
        // A Haunt passing off the fallen (passesOnFaint): one beat with its new host when it has one.
        const next = events[i + 1];
        if (e.reason === 'passed' && next?.type === 'StatusApplied' && next.statusId === e.statusId) {
          const hostName = name(next.combatantId);
          push([e, next], `The ${e.statusId} on ${name(e.combatantId)} passes to ${hostName}`, [{ combatantId: next.combatantId, text: e.statusId, className: 'popup-status', glyph: e.statusId }], {
            bannerLead: `The ${e.statusId} passes to`,
            bannerFocus: hostName,
            bannerFocusKind: 'status',
            fx: landing(next.combatantId),
          });
          i += 2;
          break;
        }
        // A Rest putting out a Burn is the Rest's payload, so it reads.
        if (e.reason === 'rest') {
          push([e], `${name(e.combatantId)}'s ${e.statusId} goes out`, [{ combatantId: e.combatantId, text: `${e.statusId} out`, className: 'popup-status', glyph: e.statusId }], {
            bannerLead: `${name(e.combatantId)}'s ${e.statusId}`,
            bannerFocus: 'goes out',
            bannerFocusKind: 'buff',
          });
          i++;
          break;
        }
        if (e.reason !== 'cleanse') {
          carry.push(e);
          i++;
          break;
        }
        push([e], `${name(e.combatantId)}'s ${e.statusId} is cleansed`);
        i++;
        break;
      }

      case 'ActionBlocked': {
        const targetName = name(e.combatantId);
        const text =
          e.reason === 'dazed'
            ? `${targetName} is Dazed and can't move!`
            : e.reason === 'targetStatusMissing'
              ? `${targetName} has nothing to aim at!`
              : e.reason === 'moveUnavailable'
                ? `${targetName} can't use that move now!`
                : `${targetName}'s target is already down!`;
        push([e], text, [], { bannerFocusKind: 'debuff' });
        i++;
        break;
      }

      // The turn-away reads on the DEFENDER, so it is a buff beat on them rather than a
      // failure beat on the caster — the guard is the thing that happened.
      case 'MoveGuarded': {
        push([e], `${name(e.combatantId)} turns it away!`, [], { bannerFocusKind: 'buff' });
        i++;
        break;
      }

      // A raise Sunder refuses, or a drop Unshakeable does.
      case 'StatRefused': {
        if (e.statusId) {
          push([e], `${name(e.combatantId)} is Sundered: its ${statLabel(e.stat)} can't rise!`, [{ combatantId: e.combatantId, text: 'Sundered', className: 'popup-status' }], {
            bannerLead: `Sunder · ${name(e.combatantId)}`,
            bannerFocus: `${statLabel(e.stat)} held`,
            bannerFocusKind: 'debuff',
          });
          i++;
          break;
        }
        const label = passives[e.passiveId ?? '']?.name ?? e.passiveId ?? '';
        push(
          [e],
          `${label}: ${name(e.combatantId)}'s ${statLabel(e.stat)} can't be lowered!`,
          [{ combatantId: e.combatantId, text: 'Unshakeable', className: 'popup-status' }],
          { bannerLead: `${label} · ${name(e.combatantId)}`, bannerFocus: `${statLabel(e.stat)} held`, bannerFocusKind: 'buff' }
        );
        i++;
        break;
      }

      // A side immunity is a passive answering on someone's behalf: a buff beat on the protected one.
      case 'StatusRefused': {
        const status = statuses[e.statusId]?.name ?? e.statusId;
        if (!e.passiveId || !e.holderCombatantId) {
          const by = statuses[e.byStatusId ?? '']?.adjective ?? 'held';
          push([e], `${name(e.combatantId)} is ${by}: it can't gain ${status}!`, [{ combatantId: e.combatantId, text: by, className: 'popup-status' }], {
            bannerLead: `${statusName(e.byStatusId ?? '')} · ${name(e.combatantId)}`,
            bannerFocus: `No ${status}`,
            bannerFocusKind: 'debuff',
          });
          i++;
          break;
        }
        const label = passives[e.passiveId]?.name ?? e.passiveId;
        push(
          [e],
          `${label} shields ${name(e.combatantId)} from ${status}!`,
          [{ combatantId: e.combatantId, text: 'Immune', className: 'popup-status' }],
          { bannerLead: `${label} · ${name(e.holderCombatantId)}`, bannerFocus: `${status} refused`, bannerFocusKind: 'buff' }
        );
        i++;
        break;
      }

      case 'LineWritten': {
        const told = `${e.round}:${e.line.label}`;
        if (toldLine === told) {
          carry.push(e);
          i++;
          break;
        }
        toldLine = told;
        push([e], `The Inkmaster writes ${e.line.label}. He is ${e.line.type} now.`, [], {
          bannerLead: 'The Inkmaster writes',
          bannerFocus: e.line.label,
          bannerFocusKind: 'field',
          bannerAccent: getTypeColor(e.line.type),
          bannerMeta: `He is ${e.line.type} now.`,
        });
        i++;
        break;
      }

      case 'FieldEffectSet': {
        const fx = fieldEffects[e.fieldEffectId];
        const label = fx?.name ?? e.fieldEffectId;
        // The meta line carries the effect's rules text: this beat is the one place it is guaranteed to be read.
        push(
          [e],
          e.previousFieldEffectId ? `${label} surges across the battlefield, overriding the old field!` : `${label} surges across the battlefield!`,
          [],
          {
            bannerLead: e.previousFieldEffectId ? 'The field is overwritten' : 'The field turns',
            bannerFocus: label,
            bannerFocusKind: 'field',
            bannerAccent: fx?.flavorType ? getTypeColor(fx.flavorType) : undefined,
            bannerMeta: fx?.description,
            bannerMetaClass: 'banner-meta-rules',
          }
        );
        i++;
        break;
      }

      // Not its own beat at a round's end: the plaque's pip track already shows rounds remaining. A move that hurries it is news.
      case 'FieldEffectTicked': {
        i++;
        if (!e.hastened) {
          carry.push(e);
          break;
        }
        const fx = fieldEffects[e.fieldEffectId];
        const left = e.roundsRemaining === 1 ? 'Midnight strikes this round' : `${e.roundsRemaining} rounds to midnight`;
        push([e], `The clock jumps on. ${left}!`, [], {
          bannerLead: 'The clock jumps on',
          bannerFocus: left,
          bannerFocusKind: 'field',
          bannerAccent: fx?.flavorType ? getTypeColor(fx.flavorType) : undefined,
        });
        break;
      }

      case 'FieldEffectRefused': {
        i++;
        const held = statuses[e.statusId]?.adjective ?? e.statusId;
        const wanted = fieldEffects[e.fieldEffectId]?.name ?? e.fieldEffectId;
        push([e], `${name(e.combatantId)} is ${held}: it can't set ${wanted}!`, [{ combatantId: e.combatantId, text: held, className: 'popup-status' }], {
          bannerLead: `${statusName(e.statusId)} · ${name(e.combatantId)}`,
          bannerFocus: `No ${wanted}`,
          bannerFocusKind: 'debuff',
        });
        break;
      }

      // Midnight (strikesAtEnd): one beat for every hero it takes, its knockouts split off behind.
      case 'FieldEffectStruck': {
        i++;
        const applied: CombatEvent[] = [e];
        const popups: BeatPopup[] = [];
        const faints: FaintedEvent[] = [];
        while (events[i]?.type === 'HpChanged' || events[i]?.type === 'Fainted' || events[i]?.type === 'Endured') {
          const next = events[i++];
          if (next.type === 'Fainted') {
            faints.push(next);
            continue;
          }
          applied.push(next);
          if (next.type === 'HpChanged' && next.previousHp > next.newHp) popups.push({ combatantId: next.combatantId, text: `-${next.previousHp - next.newHp}`, className: 'popup-damage' });
        }
        const fx = fieldEffects[e.fieldEffectId];
        const who = joinNames(e.combatantIds.map(name));
        push(applied, who ? `Midnight strikes ${who}!` : 'Midnight strikes, and finds nobody.', popups, {
          bannerLead: 'The clock runs out',
          bannerFocus: 'Midnight strikes',
          bannerFocusKind: who ? 'damage' : 'field',
          bannerAccent: fx?.flavorType ? getTypeColor(fx.flavorType) : undefined,
          bannerMeta: who ? undefined : `Nobody is ${statuses[e.statusId]?.adjective ?? e.statusId}.`,
        });
        if (faints.length > 0) pushKo(faints);
        break;
      }

      case 'FieldEffectExpired': {
        const fx = fieldEffects[e.fieldEffectId];
        // Right behind the round's end beat, the lapse rides on it as a line rather than a tap of its
        // own (2026-09-30, per user direction). Anything shown in between keeps it separate, so the
        // plaque never clears ahead of a beat that still reads the field.
        const last = beats[beats.length - 1];
        if (last && last === roundEndBeat) {
          last.events.push(...carry, e);
          carry = [];
          last.banner = `${last.banner}; ${fx?.name ?? e.fieldEffectId} fades from the battlefield.`;
          last.bannerMeta = `${fx?.name ?? e.fieldEffectId} fades`;
          i++;
          break;
        }
        push([e], `${fx?.name ?? e.fieldEffectId} fades from the battlefield.`, [], {
          bannerLead: 'The field settles',
          bannerFocus: `${fx?.name ?? e.fieldEffectId} fades`,
          bannerAccent: fx?.flavorType ? getTypeColor(fx.flavorType) : undefined,
        });
        i++;
        break;
      }

      // The field's drain (Withering Gaze): the Clock's shape, one beat for the board, KOs split off.
      case 'FieldEffectDrained': {
        i++;
        const applied: CombatEvent[] = [e];
        const popups: BeatPopup[] = [];
        const faints: FaintedEvent[] = [];
        while (events[i]?.type === 'HpChanged' || events[i]?.type === 'Fainted') {
          const next = events[i++];
          if (next.type === 'HpChanged') {
            applied.push(next);
            const lost = next.previousHp - next.newHp;
            if (lost > 0) popups.push({ combatantId: next.combatantId, text: `-${lost}`, className: 'popup-damage' });
          } else if (next.type === 'Fainted') {
            faints.push(next);
          }
        }
        const fx = fieldEffects[e.fieldEffectId];
        const label = fx?.name ?? e.fieldEffectId;
        const pct = Math.round(e.fraction * 100);
        push(applied, `${label} presses — everyone under it loses ${pct}% of their health!`, popups, {
          bannerLead: `${label} presses`,
          bannerFocus: `-${pct}% HP`,
          bannerFocusKind: 'damage',
          bannerAccent: fx?.flavorType ? getTypeColor(fx.flavorType) : undefined,
          bannerMeta: 'A field of your own would turn it aside.',
        });
        for (const faint of faints) {
          push([faint], `${name(faint.combatantId)} is knocked out!`, [], { bannerFocusKind: 'ko' });
        }
        break;
      }

      // The Inkmaster (engine/combat/inkmaster.ts): said once at the moment each pressure begins.
      case 'InkCountdown': {
        i++;
        push([e], `The Inkmaster grows impatient: reinforcements in ${e.rounds} rounds.`, [], {
          bannerLead: 'The Inkmaster grows impatient',
          bannerFocus: `Reinforcements in ${e.rounds} rounds`,
          bannerFocusKind: 'debuff',
          bannerMeta: 'Finish the last one before help arrives.',
        });
        break;
      }

      case 'InkSummoned': {
        i++;
        push([e], `The Inkmaster draws in ${name(e.combatantId)}!`, [], {
          bannerLead: 'The Inkmaster sends help',
          bannerFocus: `${name(e.combatantId)} joins the fight`,
          bannerFocusKind: 'debuff',
        });
        break;
      }

      case 'FightClosed': {
        i++;
        push([e], 'The Inkmaster closes the book. The side still standing strongest wins.', [], {
          bannerLead: 'The Inkmaster closes the book',
          bannerFocus: 'Most heroes standing wins',
          bannerFocusKind: 'ko',
        });
        break;
      }

      case 'Inked': {
        i++;
        push([e], "The Inkmaster's ink spreads: its side grows stronger every round.", [], {
          bannerLead: 'The ink spreads',
          bannerFocus: 'Stronger every round',
          bannerFocusKind: 'debuff',
          bannerMeta: 'This will not stop.',
        });
        break;
      }

      // One beat per grant, mirroring Healed. The popup names overflow since the bar's fill clamps.
      case 'ManaGranted': {
        const targetName = name(e.targetCombatantId);
        const sourceName = name(e.sourceCombatantId);
        const over = e.overflow > 0 ? ` (${e.overflow} over)` : '';
        push(
          [e],
          `${sourceName} gives ${targetName} ${e.amount} MP${over}`,
          [{ combatantId: e.targetCombatantId, text: `+${e.amount} MP`, className: 'popup-mana' }],
          {
            bannerLead: `${sourceName} charges ${targetName}`,
            bannerFocus: `+${e.amount} MP${over}`,
            bannerFocusKind: 'mana',
          }
        );
        i++;
        break;
      }


      // A meter filling lands with the action that filled it, so the ring is seen full before it pops.
      case 'ItemChargeChanged':
        if (beats.length > 0) beats[beats.length - 1].events.push(e);
        else carry.push(e);
        i++;
        break;

      default:
        carry.push(e);
        i++;
        break;
    }
  }

  // Trailing bookkeeping (e.g. a final RoundEnded) folds into the last real beat.
  if (carry.length > 0 && beats.length > 0) {
    beats[beats.length - 1].events.push(...carry);
  }

  return fold(beats).map((beat) => {
    const impact = impactOf(beat.events);
    return impact ? { ...beat, impact } : beat;
  });

  /**
   * One tap per consequence became, late in a run, a dozen taps a round — a hit, the status it
   * rode in on, three passives answering it and the KO, each its own beat. So every run of beats
   * in one group (an action's payload, a switch and its entry passives, a run of reactions) is
   * folded into ONE: the first beat's headline, a rider chip for each other consequence, every
   * figure's popups stacked, and a KO held on the blow rather than given a tap. A declaration
   * stays its own beat, so an action is two taps — what is about to happen, then what did.
   */
  function fold(raw: readonly Beat[]): Beat[] {
    const out: Beat[] = [];
    let k = 0;
    while (k < raw.length) {
      const first = raw[k];
      const m = meta.get(first);
      if (!m || m.group === null || m.declares || m.solo) {
        out.push(first);
        k++;
        continue;
      }
      const run = [first];
      while (k + run.length < raw.length) {
        const nm = meta.get(raw[k + run.length]);
        if (!nm || nm.group !== m.group || nm.declares || nm.solo) break;
        run.push(raw[k + run.length]);
      }
      out.push(run.length === 1 ? { ...first, popups: sourced(first) } : merge(run));
      k += run.length;
    }
    return out;
  }

  function sourced(beat: Beat): BeatPopup[] {
    const source = meta.get(beat)?.source;
    return source ? beat.popups.map((p) => ({ ...p, source })) : beat.popups;
  }

  function merge(run: readonly Beat[]): Beat {
    const about = run.map((b) => meta.get(b)!);
    const hostIndex = Math.max(0, about.findIndex((m) => !m.ko));
    const host = run[hostIndex];
    const merged: Beat = { ...host, events: [], popups: [], fx: undefined };

    // Several blows (a spread, a multi-hit) share one headline: the damage, by target.
    const hitIndexes = about.flatMap((m, j) => (m.hit ? [j] : []));
    const folded = new Set<number>([hostIndex]);
    if (hitIndexes.length > 1 && about[hostIndex].hit) {
      for (const j of hitIndexes) folded.add(j);
      const hits = hitIndexes.map((j) => about[j].hit!);
      const targets = [...new Set(hits.map((h) => h.targetId))];
      const totalOn = (id: string) => hits.filter((h) => h.targetId === id).reduce((sum, h) => sum + h.amount, 0);
      // The loudest stamp any blow earned; named per target when the blows disagree.
      const rank = ['crit', 'super', 'shield', 'resist'] as const;
      const loudest = rank.find((kind) => hits.some((h) => h.tagKind === kind));
      const stamped = loudest ? hits.filter((h) => h.tagKind === loudest) : [];
      const stampedTargets = [...new Set(stamped.map((h) => h.targetId))];
      const tag = stamped.find((h) => h.tag)?.tag;
      if (targets.length === 1) {
        merged.bannerLead = `${name(targets[0])} takes`;
        merged.bannerFocus = `${totalOn(targets[0])} damage`;
        merged.bannerSub = `${hits.length} hits`;
      } else {
        merged.bannerLead = undefined;
        merged.bannerFocus = targets.map((id) => `${name(id)} −${totalOn(id)}`).join(' · ');
        merged.bannerSub = undefined;
      }
      merged.bannerTag = tag && stamped.length < hits.length && targets.length > 1 ? `${tag.replace(/[!.]+$/, '')} on ${joinNames(stampedTargets.map(name))}` : tag;
      merged.bannerFocusKind = loudest ?? 'damage';
    }

    const riders: (BeatRider & { whoIds?: string[] })[] = [];
    const kos: string[] = [];
    run.forEach((beat, j) => {
      if (about[j].ko) {
        kos.push(...about[j].ko!);
        return;
      }
      // A second send-out is part of the headline (arrivals, below), not a consequence of the first.
      if (folded.has(j) || about[j].switchIn) return;
      const source = about[j].source;
      if (beat.popups.length === 0) {
        riders.push({ source, text: beat.bannerFocus ?? beat.banner });
        return;
      }
      for (const popup of beat.popups) {
        // The same consequence on several figures (Barbs on both attackers) is one chip naming them all.
        const twin = riders.find((r) => r.source === source && r.text === popup.text && r.className === popup.className && r.whoIds);
        const who = name(popup.combatantId);
        if (twin) {
          if (!twin.whoIds!.includes(popup.combatantId)) twin.whoIds!.push(popup.combatantId);
          twin.who = joinNames(twin.whoIds!.map(name));
        } else {
          riders.push({ source, who, text: popup.text, className: popup.className, whoIds: [popup.combatantId] });
        }
      }
    });
    for (const rider of riders) delete rider.whoIds;

    // Two fallen slots filled at once: one send-out, both arriving.
    const arrivals = about.flatMap((m) => (m.switchIn ? [m.switchIn] : []));
    if (arrivals.length > 1) {
      merged.summonCombatantIds = arrivals;
      merged.bannerFocus = joinNames(arrivals.map(name));
      merged.banner = `${joinNames(arrivals.map(name))} switch in!`;
    }

    const all = run.flatMap((b) => b.events);
    merged.events = [...all.filter((e) => e.type !== 'Fainted'), ...all.filter((e) => e.type === 'Fainted')];
    merged.popups = run.flatMap(sourced);
    const fx = run.flatMap((b) => b.fx ?? []).filter((l, n, list) => list.findIndex((o) => o.combatantId === l.combatantId) === n);
    merged.fx = fx.length > 0 ? fx : undefined;
    if (riders.length > 0) merged.bannerRiders = riders;
    if (kos.length > 0) {
      merged.bannerKo = `${joinNames(kos.map(name))} ${kos.length > 1 ? 'are' : 'is'} knocked out!`;
      merged.holdsKo = true;
    }
    if (host.popups.length === 0 && !host.bannerFocus) merged.bannerNote = host.banner;
    if (arrivals.length <= 1) merged.banner = run.map((b) => b.banner).join(' ');
    return merged;
  }
}
