import { memo, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { STAT_ORDER } from '../../engine/content';
import { allCombatants } from '../../data/content';
import { moves } from '../../data/moves';
import { typeChart } from '../../data/typechart';
import { equipment } from '../../data/equipment';
import { statuses } from '../../data/statuses';
import { passives } from '../../data/passives';
import { kitForRound } from '../../run/metamorphic';
import { MOVE_CAP } from '../../run/progression';
import { fieldEffects } from '../../data/fieldEffects';
import { relics } from '../../data/relics';
import type { Combatant, CombatState, Side } from '../../engine/state';
import {
  activePartnerTypes,
  canSwitchOut,
  effectiveTypes,
  hasStatus,
  hasAffordableMoveInFight,
  isMoveUsable,
  chargesLeft,
  resolveManaCost,
  resolveCastBasePower,
  declarationTargetMode,
  resolveTargetMode,
  getEffectiveStat,
  getMaxHp,
  getMaxMana,
  moveForHero,
  derivedRandom,
  fightWinner,
} from '../../engine/state';
import { fieldHealMultiplier, resolveHealForceBonus, type HealCaster } from '../../engine/heal/healPipeline';
import { resolveRound } from '../../engine/combat/resolveRound';
import { INK_FROM_ROUND, REINFORCE_EVERY, phaseRoundOf } from '../../engine/combat/inkmaster';
import './inkmaster.css';
import './midnight.css';
import { applyForcedReplacement, placeLeads, replacementCandidates } from '../../engine/combat/switching';
import { describeOrder, orderKey, orderMarksFor, type OrderMark, type OrderSource } from './orderMarks';
import { EquipmentIcon, RARITY_COLOR_VARS } from '../shared/EquipmentBox';
import { OrderTrack, type OrderTrackEntry } from './OrderTrack';
import { EnemyPips } from './EnemyPips';
import { sensedDanger } from './dangerSense';
import { ConsoleGlyph } from './consoleGlyphs';
import { BigKey, LaunchKey } from '../shared/BigKey';
import { previewOrder } from '../../engine/combat/priority';
import { playSfx } from '../../audio/sfx';
import { resolveBattleStartEntries, resolvePassiveReactions } from '../../engine/combat/passiveEngine';
import { selectableTargets, statusGatedTargets } from '../../engine/combat/statusEngine';
import { wardOn } from '../../engine/combat/ward';
import { FIELD_EFFECT_DURATION_ROUNDS } from '../../engine/combat/fieldEffectEngine';
import type { Action } from '../../engine/combat/actions';
import type { CombatEvent, RoundOrderEntry } from '../../engine/events';
import type { MoveDefinition, StatKey, TargetMode, TypeId } from '../../engine/content';
import { resolveTypeMult, TYPE_MULT_FLOOR } from '../../engine/damage/typeMult';
import { fieldTypeMultFloor, resolveElementalForceBonus } from '../../engine/damage/damagePipeline';
import type { RunState, RosterEntry } from '../../run/state';
import type { MapNodeType } from '../../run/map';
import { matchFightTip, type FightTipContext } from '../../run/tips';
import { FIGHT_TIPS, SCREEN_TIPS } from '../../data/tips';
import { prefersReducedMotion } from '../shared/reducedMotion';
import { CALL_MS, CALL_STYLE, CalledCard, useCallThrows } from './LeadCall';
import { LeadFormation, LeadPlacedCard, LeadSpot, LEAD_COUNT, type LeadPickHero } from './LeadPickPanel';
import { TipOverlay } from '../run/TipOverlay';
import { TitanRiseScreen } from '../run/TitanRiseScreen';
import { overlayHost } from '../shared/overlayHost';
import type { Squad } from '../../run/squad';
import type { EquipmentDefinition } from '../../run/equipment';
import { buildCombatState } from '../../run/buildCombatState';
import { combatantIdFor, rosterIdOfCombatant } from '../../run/combatantIds';
import { chooseMvp, emptyMvpTally, tallyMvpEvents, type MvpPick, type MvpRules, type MvpTally } from '../../run/mvp';
import type { CombatSnapshot } from '../../run/resume';
import { woundedHp, woundsFrom } from '../../run/wounds';
import { entryHp } from '../shared/WoundBar';
import { levelOf } from '../../run/growth';
import { heldToMidnight, pickAiAction, type AiContext } from '../../run/ai';
import { isGathering } from '../../run/cycles';
import { pilotActions, pilotReplacement } from '../../run/pilot';
import { applyVersusReplacements, otherSide, placeVersusLeads, replacementsOwed, SIDES as VERSUS_SIDES, stateHash, versusActions, VERSUS_CLOCK } from '../../run/versus';
import { TurnClock, useTurnClock } from '../versus/TurnClock';
import { fellBack, goalTriggers, type FightGoal } from '../../run/fightGoals';
import { GoalClock, goalWords } from './GoalMark';
import { cueAt, cueFor, guidedAction, guidedReplacement, scriptedEnemyActions, withStoryEnds, type StoryCue, type StoryScript } from '../../run/story';
import { GuideHand } from '../story/GuideHand';
import { MoveAnatomy } from '../story/MoveAnatomy';
import { HeroCallout } from '../story/HeroCallout';
import { FightTalk } from '../story/FightTalk';
import type { VersusChannel } from '../versus/versusChannel';
import { relicTeamStatModifiers } from '../../run/relics';
import { relicTeamPassiveGrants } from '../../run/passives';
import { relicTeamStatusGrants } from '../../run/statusGrants';
import { CombatantCard, type FigureFx, type Popup } from './CombatantCard';
import { HeroDetailOverlay } from './HeroDetailOverlay';
import { SwitchInPanel, type SwitchOption } from './SwitchInPanel';
import { FieldEffectDetailOverlay } from './FieldEffectDetailOverlay';
import { FightResultOverlay } from './FightResultOverlay';
import { MoveDetailOverlay, multClass } from './MoveDetailOverlay';
import { forecastMove, forecastSetOff, restSetOffMove, REST_SET_OFF_ID } from './forecast';
import { StatusGlyph, statusColor } from '../shared/statusIcons';
import { formatEvents, type LogLine } from './formatEvent';
import { applyEventToState } from './applyEventToState';
import { buildBeats, beatDwellMs, KO_HOLD_MS, runsInto, type Beat } from './buildBeats';
import { ClashPanel } from './ClashPanel';
import { MoveFxLayer } from './MoveFxLayer';
import { ParticleLayer } from './particles/ParticleLayer';
import type { ParticleField } from './particles/field';
import { openingBeat } from './openingBeats';
import { ReaderVoice, type FightReader } from './ReaderVoice';
import { AUTO_PLAY_CAST_MS, AUTO_PLAY_STEP_MS, FAST_WIND_UP_MS, ITEM_POP_MS, LANDED_GRACE_MS, SIGNATURE_WIND_UP_MS, WIND_UP_MS, readAutoPlayMode, writeAutoPlayMode, type AutoPlayMode } from './autoPlay';
import { playBeatSfx } from '../../audio/beatSfx';
import { setMusicRate } from '../../audio/music';
import { getTypeColor, getTypeColorRgb } from './typeColors';
import { ElementGlyph } from '../shared/elementIcons';
import { FieldGlyph } from '../shared/fieldIcons';
import { TARGET_MODE_LABELS, healReadout, riderMagnitude, useLongPress } from '../shared/MoveTile';
import { MoveName, MoveStrip, MoveStub, withoutCrit } from '../shared/MoveStrip';
import { ReferenceOverlay } from '../shared/ReferenceOverlay';
import { AudioSettings } from '../shared/AudioSettings';
import { ManaCost } from '../shared/ManaCost';
import { ChargePips } from '../shared/ChargePips';
import { MoveKindGlyph } from '../shared/statIcons';
import { HeroPortrait } from '../shared/HeroPortrait';
import { HubGlyph } from '../shared/nodeIcons';
import { SectionGlyph } from '../shared/sectionIcons';
import { useAmbientLocation } from '../shared/LocationContext';
import { LocationAmbience, LocationMotes } from '../shared/LocationSky';
import { LocationHorizon } from '../shared/locationArt';
import { locationBackdrop } from '../shared/locationBackdrops';
import { TitanBody } from './TitanBody';
import { EntranceFlood } from '../shared/EntranceFlood';
import { ENDBRINGER_ID, EYE_IDS, isGuardianId, isTitanEye } from '../../data/enemies';
import { BossFall } from './BossFall';
import type { LocationDefinition } from '../../data/locations';
import type { Gem } from '../../run/gems';
import './consoleCrest.css';

/** Every live figure is resolved by the caller (it holds the Combatant and the board); the row only renders. */
interface MoveRowProps {
  move: MoveDefinition;
  /** Enough mana to press it. Unaffordable rows stay pressable at the DOM level so they can still be inspected. */
  affordable: boolean;
  /** `requiresTargetStatus` has nobody to aim at. Separate from `affordable` so the mana gem does not grey out over it. */
  gateUnmet: boolean;
  /** Live cost (state.ts resolveManaCost), not `move.manaCost`. */
  cost: number;
  selected: boolean;
  /** Elemental Force plus Ambush — everything adding flat Base Power right now. */
  forceBonus: number;
  /** damageTakenSinceLastTurn — what a retributionPercent move deals a share of. */
  banked: number;
  /** What a selfHpCost move would take off this hero right now; 0 when the move charges none. */
  selfHpCost: number;
  /** This round's rolled BasePower for a randomBasePower move. Derived from (seed, round, combatant, move), so re-rendering cannot re-roll it. */
  rolledBasePower: number | undefined;
  /** The half of a conditionalPower answerable without a target (user status / field / user HP / partner type). Not folded into `gateUnmet`: an unmet bonus is still a legal press. */
  userConditionMet: boolean;
  /** Whether the active partner satisfies a conditionalStatDeltas row's type. Its own flag — a move can author this and conditionalPower independently. */
  packBonusActive: boolean;
  /** What the move will actually target (resolveTargetMode) — differs from `move.target` under conditionalTarget. */
  liveTargetMode: MoveDefinition['target'];
  caster: HealCaster;
  /** Each enemy seat's multiplier, left to right; null where the seat is empty. Empty for a move that is not an attack. */
  seats: readonly (number | null)[];
  /** The metamorphic move this row is this round's face of (Motley's Trick), for the tag over its name. */
  faceOf?: MoveDefinition;
  /** The holder, for the move's Charge pips. */
  chargeHolder: Pick<Combatant, 'chargesSpent'>;
  /** Charges given back to this move in the round just played, flashed as they relight. */
  restoredCharges: number;
  onSelect: () => void;
  onInspect: () => void;
  /** A Story's guided round (docs/stories.md §5): the one move to press glows, every other steps back. */
  guide?: 'lit' | 'dim';
}

// Lifted out of the `.map()` because useLongPress is a hook. Unaffordable rows are
// `.is-unaffordable` + aria-disabled rather than `disabled` so a hold still opens the dossier.
function MoveRow({ move, affordable, gateUnmet, cost, selected, forceBonus, banked, selfHpCost, rolledBasePower, userConditionMet, packBonusActive, liveTargetMode, caster, seats, faceOf, chargeHolder, restoredCharges, onSelect, onInspect, guide }: MoveRowProps) {
  const usable = affordable && !gateUnmet;
  const spent = chargesLeft(chargeHolder, move) === 0;
  const longPress = useLongPress(onInspect, () => {
    if (usable) onSelect();
  });
  const heal = healReadout(move, caster);
  const rolledHigh =
    rolledBasePower != null &&
    move.randomBasePower != null &&
    rolledBasePower > (move.randomBasePower.min + move.randomBasePower.max) / 2;
  // A ramp that has actually accrued reads as boosted; the first cast, still at its authored figure, does not.
  const ramped = move.basePowerGainOnUse != null && rolledBasePower != null && rolledBasePower > (move.basePower ?? 0);
  const boosted = forceBonus > 0 || rolledHigh || ramped;

  return (
    <button
      className={`move-button has-stub${selected ? ' selected' : ''}${usable ? '' : ' is-unusable'}${affordable ? '' : ' is-unaffordable'}${spent ? ' is-spent' : ''}${faceOf ? ' is-trick-face' : ''}${guide === 'lit' ? ' is-guided' : guide === 'dim' ? ' is-unguided' : ''}`}
      style={{ '--move-type-rgb': getTypeColorRgb(move.type) } as CSSProperties}
      aria-disabled={!usable}
      {...longPress}
    >
      <div className="move-row-top">
        <ManaCost cost={cost} />
        <span className="move-type-code" title={move.type}>
          <ElementGlyph type={move.type} />
        </span>
        <MoveName text={move.name}>{faceOf && <span className="move-trick-tag">{faceOf.name}</span>}</MoveName>
        <ChargePips move={move} combatant={chargeHolder} restored={restoredCharges} />
        <MoveStrip
          move={move}
          amountOf={(app) => riderMagnitude(move, app, caster)}
          live={{
            target: liveTargetMode,
            seats,
            gateUnmet,
            userConditionMet,
            packBonusActive,
            banked,
            selfHpCost: move.selfHpCost != null ? selfHpCost : undefined,
            cost,
            power: rolledBasePower ?? move.basePower,
          }}
        />
      </div>
      <MoveStub
        move={move}
        target={liveTargetMode}
        seats={seats}
        value={move.kind === 'damage' ? (rolledBasePower ?? move.basePower ?? 0) + forceBonus : heal?.value}
        boosted={move.kind === 'damage' && boosted}
        title={
          move.kind !== 'damage'
            ? undefined
            : rolledBasePower != null && move.randomBasePower != null
              ? `Rolled this round: ${rolledBasePower} of ${move.randomBasePower.min}-${move.randomBasePower.max}${forceBonus > 0 ? ` · Base Power bonus: +${forceBonus}` : ''}`
              : move.basePowerGainOnUse != null
                ? `Stacked to ${rolledBasePower ?? move.basePower} of ${move.basePowerGainOnUse.max} this fight${forceBonus > 0 ? ` · Base Power bonus: +${forceBonus}` : ''}`
                : forceBonus > 0
                  ? `Base Power bonus: +${forceBonus}`
                  : undefined
        }
      />
    </button>
  );
}

/**
 * The move being narrated: its name across the top on its element's colour, the caster and its own name
 * on their side below. It stays up across every beat of the action, so its result is read under the move that caused it.
 */
function ActionStrip({
  name,
  enemy,
  combatant,
  move,
  itemId,
}: {
  name: string;
  enemy: boolean;
  combatant: Combatant;
  move: MoveDefinition;
  /** The firing is the holder's item, not its move. */
  itemId?: string;
}) {
  return (
    <div className={`combat-banner-declare${enemy ? ' is-enemy' : ' is-ally'}${itemId ? ' is-item' : ''}`}>
      {itemId && equipment[itemId] ? (
        // The item is the source: its art where the hero stands, the hero a badge on it.
        <span className="combat-banner-declare-item-art" style={{ '--rarity-color': RARITY_COLOR_VARS[equipment[itemId].rarity] } as CSSProperties}>
          <EquipmentIcon item={equipment[itemId]} className="combat-banner-declare-item-icon" />
          <HeroPortrait heroId={combatant.heroId} pathId={combatant.formPathId} className="combat-banner-declare-item-holder" />
        </span>
      ) : (
        <HeroPortrait heroId={combatant.heroId} pathId={combatant.formPathId} className="combat-banner-declare-portrait" />
      )}
      <span className="combat-banner-declare-name">{itemId && equipment[itemId] ? `${name}'s ${equipment[itemId].name}` : name}</span>
      <div className="clash-move" style={{ '--move-el': getTypeColor(move.type) } as CSSProperties}>
        <span className="clash-move-face">
          <span className="clash-move-type">
            <ElementGlyph type={move.type} />
          </span>
          <b className={`clash-move-name${move.name.length > 14 ? ' is-long' : ''}`}>{move.name}</b>
        </span>
      </div>
    </div>
  );
}

/**
 * How much of a Location's authored weather the arena carries. Lower than any other surface:
 * this is the one screen where a mote can cross a hit number.
 */
const ARENA_MOTE_DENSITY = 0.45;

/** How long a send-out plays (styles.css .summoning) — how long a replacement made outside a round holds its class. */
const SUMMON_MS = 700;
/** The opening gust and the enemy's deal (storybook.css .battle-whoosh, .is-dealt-in); taps wait for it. */
const DEAL_MS = 1500;
const DEAL_FLIP_MS = 820;
/** The VS card opens this far into the deal, so its slam lands as the dealt cards turn over. */
const VS_DELAY_MS = 300;
/** How long a switch beat holds the outgoing hero on the field for its recall (styles.css .recalling) before the swap lands. */
const RECALL_MS = 440;
/** Battle! springs back before the leads run on. */
const BATTLE_SEND_OFF_MS = 260;

/**
 * The act's place, standing behind the fight (docs/locations.md §5.5). Memoised because the
 * arena re-renders on every beat and the particle field has nothing to say about any of them.
 */
/** The painting's ground, read just above its bottom edge: what the lead pick's taller field is filled with below it. */
function groundRgbOf(img: HTMLImageElement): string | null {
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth;
  canvas.height = 1;
  const ctx = canvas.getContext('2d');
  if (!ctx || !img.naturalHeight) return null;
  ctx.drawImage(img, 0, -(img.naturalHeight - 20));
  const data = ctx.getImageData(0, 0, canvas.width, 1).data;
  const sum = [0, 0, 0];
  for (let i = 0; i < data.length; i += 4) for (let c = 0; c < 3; c++) sum[c] += data[i + c];
  return sum.map((s) => Math.round(s / canvas.width)).join(', ');
}

const ArenaLocation = memo(function ArenaLocation({ location }: { location: LocationDefinition }) {
  // A painted arena carries its own far skyline and near ground, so it stands in for both bands.
  const backdrop = locationBackdrop(location.id, 'battle');
  const [ground, setGround] = useState<string | null>(null);
  if (backdrop) {
    return (
      <div
        className="battlefield-location has-backdrop"
        style={{ '--node-rgb': location.tintRgb, ...(ground ? { '--arena-ground': ground } : null) } as CSSProperties}
        aria-hidden="true"
      >
        <img
          className="location-backdrop"
          src={backdrop}
          alt=""
          draggable={false}
          onLoad={(e) => setGround(groundRgbOf(e.currentTarget))}
        />
        <LocationMotes kind={location.ambience} density={ARENA_MOTE_DENSITY} />
      </div>
    );
  }

  return (
    <>
      <LocationAmbience location={location} density={ARENA_MOTE_DENSITY} className="battlefield-location" />
      {/* The same skyline a second time, down at the near edge — see styles.css
          "the place is on both sides of the line". Its own wrapper so the tint
          variable and the near-band rules have something to hang off. */}
      <div className="battlefield-nearground" style={{ '--node-rgb': location.tintRgb } as CSSProperties} aria-hidden="true">
        <LocationHorizon locationId={location.id} />
      </div>
    </>
  );
});

const config = { typeChart, heroes: allCombatants, moves, statuses, passives, fieldEffects, benchHpRegenFlat: 10 };

// Hold-to-auto-play: hold length before auto-play engages. The hold is transient — it plays
// while the finger is down. The console's two Auto keys latch instead; their pauses are in autoPlay.ts.
const AUTO_ADVANCE_HOLD_MS = 350;

// EXPERIMENTAL: music rate once a named enemy takes the field (also drops pitch — no time-stretch in Web Audio). 1 disables it.
const DREAD_MUSIC_RATE = 0.8;

function rosterIdOf(combatantId: string): string {
  return combatantId.slice(combatantId.indexOf(':') + 1);
}

function entryFor(roster: readonly RosterEntry[], combatantId: string): RosterEntry {
  const entry = roster.find((r) => r.rosterId === rosterIdOf(combatantId));
  if (!entry) throw new Error(`No roster entry for ${combatantId}`);
  return entry;
}

function aliveActiveIdsOn(state: CombatState, side: Side): string[] {
  return state.active[side].filter((id): id is string => id !== null && !state.combatants[id].fainted);
}

/** A heal or a buff reads no matchup: the chart only scales damage. */
function hitsForDamage(move: MoveDefinition): boolean {
  return move.kind === 'damage' || move.basePower != null || move.randomBasePower != null;
}

/** Word readout for the targeting panel's effBadge. Neutral has no label — callers omit the badge for mult === 1. */
function effLabel(mult: number): string {
  if (mult >= 4) return 'Super Bonus!';
  if (mult > 1) return 'Bonus!';
  if (mult <= TYPE_MULT_FLOOR) return 'Super Resist!';
  return 'Resist!';
}

/** Modes with nothing to pick between, so the target row doubles as a confirm button. Random modes belong here: the engine rolls the target at resolution. */
function isSpreadTarget(mode: TargetMode): boolean {
  return mode === 'bothEnemies' || mode === 'bothAllies' || mode === 'allOthers' || mode === 'randomAlly' || mode === 'randomEnemy';
}

/** Lowercased for mid-sentence aria-label use. */
function spreadTargetLabel(mode: TargetMode): string {
  return TARGET_MODE_LABELS[mode]?.toLowerCase() ?? 'target';
}

interface PendingAction {
  kind: 'move' | 'switch' | 'rest';
  moveId?: string;
  declaredTarget?: string | null;
  benchedCombatantId?: string;
  /** Who comes in when a switchesUserOut move sends its caster out. Kept apart from `benchedCombatantId`, which belongs to a switch ACTION. */
  switchToCombatantId?: string | null;
}

/** Who a move reaches, said on the target panel; `go` is a spread's confirm. */
const REACH: Partial<Record<string, { side: 'foe' | 'ally'; words: string; go?: string }>> = {
  singleEnemy: { side: 'foe', words: 'Tap a foe' },
  bothEnemies: { side: 'foe', words: 'Hits both foes', go: 'Hit both!' },
  randomEnemy: { side: 'foe', words: 'Hits a foe at random', go: 'Go!' },
  singleAlly: { side: 'ally', words: 'Tap an ally' },
  bothAllies: { side: 'ally', words: 'Both of your heroes', go: 'Cast on both!' },
  randomAlly: { side: 'ally', words: 'An ally at random', go: 'Go!' },
  allOthers: { side: 'foe', words: 'Hits everyone else', go: 'Hit everyone!' },
  self: { side: 'ally', words: 'Only itself' },
};

// The command crest: one socket per active slot, mirrored to the arena (left hero reports from the left end).
// The same element renders for move selection and targeting; only the acting slot's label changes.
function ConsoleCrest({
  state,
  activeSlots,
  actingId,
  combatants,
  pending,
  isComplete,
  label,
  labelRgb,
}: {
  /** The whole fight, so the committed-move gem is priced by resolveManaCost (a cost can depend on the enemy side's statuses). */
  state: CombatState;
  /** The player's two active slots in battlefield order, nulls included. */
  activeSlots: readonly (string | null)[];
  actingId: string | null;
  combatants: CombatState['combatants'];
  pending: Record<string, PendingAction>;
  isComplete: (p: PendingAction | undefined) => boolean;
  label: string;
  /** Overrides the console's own hue — targeting colors the label by the MOVE being aimed. */
  labelRgb?: string;
}) {
  function renderSlot(slot: 0 | 1) {
    const cid = activeSlots[slot] ?? null;
    const sideClass = slot === 0 ? 'left' : 'right';
    // An empty slot still holds its end of the crest.
    if (!cid || combatants[cid].fainted) return <span key={slot} className={`console-slot ${sideClass}`} />;
    const c = combatants[cid];
    const cHero = allCombatants[c.heroId];
    const committed = isComplete(pending[cid]) ? pending[cid] : undefined;
    const committedMove = committed?.kind === 'move' ? moveForHero(moves[committed.moveId!], cHero) : undefined;
    const acting = cid === actingId;
    const slotLabel = acting
      ? label
      : committedMove
        ? committedMove.name
        : committed
          ? committed.kind === 'rest'
            ? 'Rest'
            : 'Switching out'
          : cHero.name;
    const slotRgb = acting ? labelRgb : committedMove ? getTypeColorRgb(committedMove.type) : undefined;
    return (
      <span key={slot} className={`console-slot ${sideClass}`}>
        <span
          className={`console-socket${acting ? ' acting' : ''}${committed ? ' committed' : ''}`}
          style={{ '--socket-rgb': getTypeColorRgb(effectiveTypes(cHero, c)[0]) } as CSSProperties}
          title={
            committedMove
              ? `${cHero.name} — ${committedMove.name}`
              : committed
                ? `${cHero.name} — ${committed.kind === 'rest' ? 'Rest' : 'Switching out'}`
                : cHero.name
          }
        >
          <HeroPortrait heroId={cHero.id} pathId={c.formPathId} className="console-socket-portrait" />
          {committed && !committedMove && (
            <span className="console-socket-mark" aria-hidden="true">
              {committed.kind === 'rest' ? '◌' : '⇄'}
            </span>
          )}
        </span>
        <span
          className={`console-commander${acting ? ' acting' : ''}${!acting && !committed ? ' waiting' : ''}`}
          style={slotRgb ? ({ '--console-rgb': slotRgb } as CSSProperties) : undefined}
        >
          {/* The gem rides with the move name, not the socket: .mana-gem's own position:relative would keep it in flow there. */}
          {committedMove && <ManaCost cost={resolveManaCost(state, c.combatantId, committedMove, allCombatants)} size="sm" />}
          <span className="console-commander-text">{slotLabel}</span>
        </span>
      </span>
    );
  }

  return (
    <div className="console-crest">
      {renderSlot(0)}
      <span className="console-rule" aria-hidden="true" />
      {renderSlot(1)}
    </div>
  );
}

interface Props {
  playerRun: RunState;
  playerSquad: Squad;
  /** This node's generated encounter (src/run/enemyGen.ts). */
  aiRun: RunState;
  aiSquad: Squad;
  /** Raw relic ids, so this screen derives the team broadcasts once and hands the same ids to the hero sheets it opens. Omitted by relic-less callers (Quick Battle). */
  playerRelicIds?: readonly string[];
  /** Displayed only — the caller grants it in onResolved. */
  /** XP this win pays the WHOLE roster (run/growth.ts). A report, not a screen — nothing is spent. */
  xpGained: number;
  /** Pages this win pays (run/pages.ts). Displayed only. */
  pagesGained?: number;
  /** Seeds the level roll so the result overlay can show the stat gains the resolve will land. */
  levelSeed?: number;
  /** The opener fight's guaranteed drop, rolled up front so the victory screen can show it. Displayed only. */
  equipmentReward: EquipmentDefinition | null;
  /** The fight's Gem drop (run/gems.ts rollGemDrop). Displayed only. */
  gemReward?: readonly Gem[];
  /** Fired when the player dismisses the result overlay — the caller owns what a win/loss means for the run. */
  onResolved: (outcome: 'win' | 'loss', finalState: CombatState, mvp: MvpPick | null) => void;
  /** Who can be the MVP (run/mvp.ts). Omitted — a fight outside a run, or the finale — names none. */
  mvpRules?: MvpRules;
  /** Leave to the title; the run is saved at this fight's last command phase. Omit for fights outside a run. */
  onSaveAndQuit?: () => void;
  /** A fight resumed from a save (docs/save-system.md §5): the board opens idle on it, with no intro. */
  initialSnapshot?: CombatSnapshot;
  /** Called at every point the board waits on the player, with what a resume needs to carry on from there. */
  onCommandPhase?: (snapshot: CombatSnapshot) => void;
  /** Set while saves are not landing whole: the menu note says why, in place of "saved as it stands". */
  saveTrouble?: string | null;
  /** Discard the run and its save (two-tap armed). Omit for fights outside a run. */
  onAbandonRun?: () => void;
  /** Plain one-tap exit for fights outside a run (Quick Battle). A caller passes this or the run pair, never both. */
  onExitToTitle?: () => void;
  /** What the exit row says, where leaving costs something (the Gauntlet's concede). */
  exitLabel?: string;
  /**
   * First-time tips (docs/tutorial.md): the run's fights pass the node they stand on and the
   * profile's seen list. Omitted outside a run (Quick Battle, the sandbox), which shows none.
   */
  tips?: { nodeType: MapNodeType; seenIds: readonly string[]; onSeen: (id: string) => void };
  /**
   * The Eyes' fight (docs/titan-eyes.md): a win hands off the moment playback ends, with no result
   * overlay — the collapse is the fight's last beat, and a spoils panel between the KO and it is a
   * receipt read over a body. A loss still gets its overlay.
   */
  cinematicWin?: boolean;
  /** What wins or loses this fight besides a wiped side (run/fightGoals.ts). Missing it hands off with no overlay: the caller says what it cost. */
  goal?: FightGoal;
  /** A gym's Reader (docs/readers.md §3): a skilled pilot flies the team (run/pilot.ts), and they speak at its big moments. */
  reader?: FightReader;
  /** The Trials' enemy (docs/constructed.md §8): run/pilot.ts flies the AI side in place of run/ai.ts. */
  aiPilot?: boolean;
  /** A friend flies the other side (docs/versus.md): `playerRun` is this client's side, `aiRun` theirs. */
  versus?: VersusFight;
  /** A Story fight (docs/stories.md §5): its seed, its scripted enemy and its scripted ends. */
  story?: StoryScript;
  /** Its lines over the stage, one a scripted round. */
  storyCues?: readonly StoryCue[];
  /** A lesson's one line, on the top bar in the order track's place while the player commands. */
  storyLine?: string;
  /** The account's seen tips, for a cue's control tip (shown once). Omitted: no cue tips. */
  storyTips?: { seenIds: readonly string[]; onSeen: (id: string) => void };
}

interface LeadCall {
  hand: LeadPickHero[];
  fallen: LeadPickHero[];
  leads: LeadPickHero[];
  enemyTypes: readonly (readonly TypeId[])[];
}

export interface VersusFight {
  channel: VersusChannel;
  seed: number;
  /** The two clients disagree on the board after a round: a bug, said once. */
  onDesync?: (round: number) => void;
}

export function FightScreen({
  playerRun,
  playerSquad,
  aiRun,
  aiSquad,
  playerRelicIds = [],
  xpGained,
  pagesGained = 0,
  levelSeed,
  equipmentReward,
  gemReward,
  onResolved,
  onSaveAndQuit,
  onAbandonRun,
  onExitToTitle,
  exitLabel = 'Back to Title Screen',
  tips,
  cinematicWin = false,
  goal,
  reader,
  aiPilot = false,
  versus,
  story,
  storyCues,
  storyLine,
  storyTips,
  mvpRules,
  initialSnapshot,
  onCommandPhase,
  saveTrouble = null,
}: Props) {
  /** null outside an act (sandbox, quick battle): the arena keeps its placeless neutral scene. */
  const location = useAmbientLocation();
  // A versus guest is side B: its own six sit on the bottom of its screen, on the same board the host resolves.
  const PLAYER_SIDE: Side = versus?.channel.side ?? 'A';
  const AI_SIDE: Side = otherSide(PLAYER_SIDE);
  // The Threshold's two fights (docs/titan-eyes.md): the Herald walks on the Titan's hide, the Eyes open in it — the arena is the Titan whatever the Location says.
  // The enemy's entries, the Inkmaster's reinforcements with them: every lookup by combatant reads these.
  const aiEntries = [...aiRun.roster, ...(aiSquad.reinforcements ?? [])];
  const onTheTitan = !story && aiRun.roster.some((entry) => entry.heroId === ENDBRINGER_ID || EYE_IDS.includes(entry.heroId));

  const teamStatModifiers = relicTeamStatModifiers(playerRelicIds, relics);
  const teamPassiveGrants = relicTeamPassiveGrants(playerRelicIds, relics);
  const teamStatusGrants = relicTeamStatusGrants(playerRelicIds, relics);

  /**
   * The two boards the intro plays between. `start` is what the player sees at first render —
   * both leads on the field, their entry passives NOT yet applied — `events` is what those
   * passives then did, and `final` is the board round 1 is declared on. Split because folding
   * them together is what made an entry passive invisible: the fight would open on stats
   * already changed, with nothing on screen having named the passive that changed them.
   */
  function openBattle(seed: number): { start: CombatState; events: CombatEvent[]; final: CombatState } {
    const built = buildInitialState(seed);
    const start = story ? withStoryEnds(built, story) : goal ? { ...built, endsWhen: goalTriggers(goal) } : built;
    const resolved = resolveBattleStartEntries(start, 1, allCombatants, statuses, passives, fieldEffects);
    return { start, events: resolved.events, final: resolved.state };
  }

  function buildInitialState(seed: number): CombatState {
    // Both clients must build one board: the sides in A, B order, neither carrying a run's grants.
    if (versus) {
      const sides = { [PLAYER_SIDE]: { squad: playerSquad, roster: playerRun.roster }, [AI_SIDE]: { squad: aiSquad, roster: aiRun.roster } };
      return buildCombatState(seed, allCombatants, equipment, VERSUS_SIDES.map((side) => ({ side, ...sides[side] })), passives);
    }
    return buildCombatState(
      seed,
      allCombatants,
      equipment,
      [
        {
          side: PLAYER_SIDE,
          squad: playerSquad,
          roster: playerRun.roster,
          teamStatModifiers,
          teamPassiveGrants,
          teamStatusGrants,
        },
        { side: AI_SIDE, squad: aiSquad, roster: aiRun.roster },
      ],
      passives
    );
  }

  /** The combatant the goal is about, and its name. */
  const goalId = goal?.rosterId ? combatantIdFor(goal.kind === 'keep' ? PLAYER_SIDE : AI_SIDE, goal.rosterId) : null;
  const goalName = goal?.rosterId ? allCombatants[(goal.kind === 'keep' ? playerRun : aiRun).roster.find((e) => e.rosterId === goal.rosterId)?.heroId ?? '']?.name : undefined;

  // A resumed fight has no opening: its board is the snapshot, and the intro already played.
  const [opening] = useState(() => (initialSnapshot ? null : openBattle(versus ? versus.seed : story ? story.seed : Math.floor(Math.random() * 2 ** 31))));
  const [combat, setCombat] = useState<CombatState>(() => initialSnapshot?.state ?? opening!.start);
  /** The fight's first moment: a gust across the screen, and the enemy's leads dealt onto the field as cards. */
  const [dealing, setDealing] = useState(() => !!opening);
  const [vsHeld, setVsHeld] = useState(() => !!opening);
  /** Empty at open: the opening events reach the log through the intro's beats as they reveal, like any round's. */
  const [log, setLog] = useState<LogLine[]>([]);
  const [logOpen, setLogOpen] = useState(false);
  const [referenceOpen, setReferenceOpen] = useState(false);
  const [switchOpen, setSwitchOpen] = useState(false);
  /** A line the game says over the field for a moment — a tapped order coin's place in words. Keyed so a second tap replays it. */
  const [fieldNote, setFieldNote] = useState<{ key: number; text: string } | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  /** Quit is armed by a first tap and fires on the second; reset whenever the menu opens. */
  const [confirmingQuit, setConfirmingQuit] = useState(false);
  /** A forced replacement resolves outside a round, so it has no beat to carry its send-out; this holds the arrival for one animation. */
  const [summonedIds, setSummonedIds] = useState<readonly string[]>([]);
  /** A run fight opens with the player's slots empty (run/squad.ts openingSquad): the leads are picked once the enemy's are on the field. */
  const [leadsPending, setLeadsPending] = useState(() => initialSnapshot?.leadsPending ?? playerSquad.activeIds.every((id) => id === null));
  const [leadPicks, setLeadPicks] = useState<string[]>([]);
  /** The leads coming out of their cards, the hand as it stood when Battle! was pressed; the fight waits for it. */
  const [calling, setCalling] = useState<LeadCall | null>(null);
  const endCall = useRef<(() => void) | null>(null);
  /**
   * Versus (docs/versus.md §3): what this side has sent and is waiting on the other side for —
   * its leads, a round's commands, or the replacements a round's knockouts owe. Applied only once
   * both sides' are in, in A-then-B order, so the two boards never part.
   */
  const [sentLeads, setSentLeads] = useState<string[] | null>(null);
  const [sentCommands, setSentCommands] = useState<{ round: number; actions: Action[] } | null>(null);
  const [replacementPicks, setReplacementPicks] = useState<string[]>([]);
  const [inboxTick, setInboxTick] = useState(0);
  const [pending, setPending] = useState<Record<string, PendingAction>>({});
  const [selecting, setSelecting] = useState<{ combatantId: string; move: MoveDefinition } | null>(null);
  /** Second stage of a switchesUserOut declaration: target chosen, now picking who comes in. Commits a move, not a switch. */
  const [pivoting, setPivoting] = useState<{ combatantId: string; move: MoveDefinition; declaredTarget: string | null } | null>(null);
  const [actionStep, setActionStep] = useState(0);
  const [inspecting, setInspecting] = useState<string | null>(null);
  const [inspectingFieldEffect, setInspectingFieldEffect] = useState(false);
  // Tap-advanced round playback: `resolving` gates input while the already-decided event stream
  // is revealed one beat at a time. The queue, display state and authoritative end state live
  // in refs — only ever touched inside handleAdvance, never rendered.
  // Starts true: a fight opens mid-playback (the intro), and the mount effect below fills the
  // queue. Initialising it false would paint one frame of a live action console first.
  const [resolving, setResolving] = useState(!initialSnapshot);
  const [beat, setBeat] = useState<Beat | null>(null);
  /**
   * The round being played back, for the order marks: the resolve order the engine settled
   * (RoundOrdered), the combatants whose turn has begun so far in beat order, and whether the
   * round's actions are all behind us. Null outside a round's playback — the intro, and the command phase.
   */
  const [playbackOrder, setPlaybackOrder] = useState<{ order: RoundOrderEntry[]; reversedSpeed: boolean; begun: string[]; ended: boolean } | null>(null);
  /** Only a React key: consecutive beats can carry identical text, and the headline must remount to replay its arrival. */
  const [beatSeq, setBeatSeq] = useState(0);
  const particles = useRef<ParticleField | null>(null);
  /** Per figure, every popup the beat on screen plays there, in order (CombatantCard staggers them). */
  const [popups, setPopups] = useState<Record<string, Popup[]>>({});
  /** Per figure, the element last declared against it. Not cleared per beat: the effect times itself out, so a quick tap never cuts it short. */
  const [figureFx, setFigureFx] = useState<Record<string, FigureFx>>({});
  /** The move dossier, opened by holding a move row. Carries the holder: every number on the card is relative to the commanding hero. */
  const [movePopup, setMovePopup] = useState<{ combatantId: string; move: MoveDefinition; } | null>(null);
  const [anatomySeenRound, setAnatomySeenRound] = useState(0);
  /** The round whose `talk` has been heard out. */
  const [talkedRound, setTalkedRound] = useState(0);
  /** Quick taps on the move a lesson asks to be held: each one is answered, and the third opens the card anyway. */
  const [shortTaps, setShortTaps] = useState(0);
  const popupSeq = useRef(0);
  const beatQueue = useRef<Beat[]>([]);
  /** The beat last revealed, for the auto pace (startAutoPlay) — `beat` is a render behind inside a timer. */
  const shownBeat = useRef<Beat | null>(null);
  const displayState = useRef<CombatState | null>(null);
  const finalState = useRef<CombatState | null>(null);
  /** "combatantId:moveId" → Charges given back in the round being played, for the pips' flash. */
  const restoredCharges = useRef<Record<string, number>>({});
  // Every event the fight has resolved, tallied as it lands — what the MVP is read off (run/mvp.ts).
  const mvpTally = useRef<MvpTally>(initialSnapshot?.mvpTally ?? emptyMvpTally());
  // What a snapshot reads, current even from a playback closure older than the render that changed it.
  const snapshotParts = useRef({ leadsPending });
  snapshotParts.current = { leadsPending };
  /**
   * What a beat holds back: a switch's swap until the recall has played, or a folded KO until the
   * bar has emptied (buildBeats KO_HOLD_MS). The next advance lands it early.
   */
  const pendingLanding = useRef<{ events: readonly CombatEvent[]; timer: number } | null>(null);
  // Hold-to-auto-play: `autoEngaged` lets the trailing click (pointerup always fires one) be swallowed.
  const holdTimer = useRef<number | null>(null);
  const autoPlayTimer = useRef<number | null>(null);
  const autoEngaged = useRef(false);
  /** Lands a declared move's hit by itself (windUpFor), and when it last did. */
  const windUpTimer = useRef<number | null>(null);
  const landedAt = useRef(0);
  // The latched Auto keys. Mirrored in a ref because the interval callback and startBeatPlayback
  // both run from closures older than the press that changed it.
  const [autoMode, setAutoMode] = useState<AutoPlayMode>(readAutoPlayMode);
  const autoModeRef = useRef(autoMode);

  useEffect(() => {
    return () => {
      if (holdTimer.current !== null) clearTimeout(holdTimer.current);
      if (autoPlayTimer.current !== null) clearTimeout(autoPlayTimer.current);
      if (windUpTimer.current !== null) clearTimeout(windUpTimer.current);
      // The act's track keeps playing past this screen, so the dread rate is restored here or never.
      setMusicRate(1);
    };
  }, []);

  // The fight's intro: the engagement beat, then whatever the leads' entry passives did. Queued
  // into the same beat player a round uses and advanced the same way — tap per beat, hold to
  // auto-play — so the fight's first input teaches the input every round after it wants.
  useEffect(() => {
    if (!opening) return;
    startBeatPlayback(
      opening.start,
      opening.events,
      opening.final,
      [
        versus
          ? { ...openingBeat(opening.start, allCombatants, AI_SIDE, location), bannerRoster: [{ name: 'Your friend', colors: [] }] }
          : openingBeat(opening.start, allCombatants, AI_SIDE, location, goal && goalWords(goal, goalName)),
      ]
    );
  }, []);

  useEffect(() => {
    if (!dealing) return;
    playSfx('fight.whoosh');
    const flip = window.setTimeout(() => playSfx('card.flip'), DEAL_FLIP_MS);
    const vs = window.setTimeout(() => setVsHeld(false), VS_DELAY_MS);
    const done = window.setTimeout(() => setDealing(false), DEAL_MS);
    return () => {
      window.clearTimeout(flip);
      window.clearTimeout(vs);
      window.clearTimeout(done);
    };
  }, []);

  /** The board is waiting on the player: hand the caller what a resume carries on from. */
  function reportCommandPhase(state: CombatState, parts: Partial<Pick<CombatSnapshot, 'leadsPending'>> = {}) {
    onCommandPhase?.({ state, ...snapshotParts.current, ...parts, mvpTally: mvpTally.current });
  }

  /** The one StatContext every number on this screen reads through, so cards, dossier and forecast agree with resolveRound. */
  const statCtx = { active: combat.activeFieldEffect, defs: fieldEffects, board: { state: combat, passives } };

  /** A combatant as a caster, for a move bar's resolved figures (a heal's HP, a Class move's type). */
  function healCasterOf(id: string): HealCaster {
    const combatant = combat.combatants[id];
    const hero = allCombatants[combatant.heroId];
    const stats = Object.fromEntries(STAT_ORDER.map((stat) => [stat, getEffectiveStat(hero, combatant, stat, statCtx)])) as Record<StatKey, number>;
    return { wisdom: stats.wisdom, types: effectiveTypes(hero, combatant), stats, fieldMult: fieldHealMultiplier(statCtx), healPowerBonus: resolveHealForceBonus(combatant, statuses) };
  }

  const playerActiveAlive = aliveActiveIdsOn(combat, PLAYER_SIDE);
  /** Who last stood in each player slot: a knockout empties the slot, and the replacement names who fell. */
  const lastInSlot = useRef<(string | null)[]>([null, null]);
  combat.active[PLAYER_SIDE].forEach((id, slot) => {
    if (id) lastInSlot.current[slot] = id;
  });
  const enemyActiveAlive = aliveActiveIdsOn(combat, AI_SIDE);
  const playerBench = replacementCandidates(combat, PLAYER_SIDE);
  const inkRound = phaseRoundOf(combat, combat.round);
  // Rounds to the next reinforcement once the enemy stood alone; null while none waits.
  const inkSince = combat.lastStand?.[AI_SIDE];
  const inkDue = inkSince !== undefined && (combat.reinforcements?.[AI_SIDE]?.length ?? 0) > 0 ? REINFORCE_EVERY - ((combat.round - 1 - inkSince) % REINFORCE_EVERY) : null;

  const winner: Side | null = fightWinner(combat);
  const missed = winner === AI_SIDE && fellBack(goal, combat);
  // A Guardian beaten falls on its own beat before the result.
  const fallenGuardian = winner === PLAYER_SIDE ? (Object.values(combat.combatants).find((c) => c.side === AI_SIDE && isGuardianId(c.heroId)) ?? null) : null;
  const [bossFallDone, setBossFallDone] = useState(false);
  const bossFalling = fallenGuardian !== null && !resolving && !bossFallDone;
  // A cinematic win skips the result overlay: the hand-off IS the overlay's continue, fired once
  // the last beat has played (`resolving` false) so the KO lands on screen before the cut.
  const skipResult = ((cinematicWin && winner === PLAYER_SIDE) || missed) && !resolving && !bossFalling;
  const handoff = useRef(onResolved);
  handoff.current = onResolved;
  useEffect(() => {
    if (!skipResult) return;
    const t = window.setTimeout(() => {
      handoff.current(missed ? 'loss' : 'win', combat, null);
    }, 650);
    return () => window.clearTimeout(t);
  }, [skipResult]);
  const resultRoster = playerRun.roster;
  // Read once the fight is won; a hero the fight took off the roster cannot take the pip.
  const mvp = useMemo(() => {
    if (winner !== PLAYER_SIDE || !mvpRules) return null;
    const standing = new Set(resultRoster.map((entry) => entry.rosterId));
    const ledgers = Object.values(mvpTally.current.ledgers).filter((l) => standing.has(l.rosterId));
    return chooseMvp(ledgers, mvpRules) ?? null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [winner, resolving]);
  // Where the fight leaves every hero's HP (run/wounds.ts recordWounds, read the same way): the
  // fielded off the end state against their baseline max, the reserve off what they carried in.
  const hpAfter = new Map(
    winner === PLAYER_SIDE
      ? resultRoster.map((entry) => {
          const combatant = combat.combatants[combatantIdFor(PLAYER_SIDE, entry.rosterId)];
          if (!combatant) return [entry.rosterId, entryHp(allCombatants[entry.heroId], entry, playerRelicIds)] as const;
          const maxHp = getMaxHp(allCombatants[combatant.heroId], { ...combatant, statModifiers: {} });
          return [entry.rosterId, { hp: woundedHp(maxHp, woundsFrom(maxHp, combatant.currentHp)), maxHp }] as const;
        })
      : []
  );

  // Bound to both hold and tap: a Field Effect must be one obvious tap away.
  /** A field whose clock is a threat shows its count, and its last round out loud. */
  const struckAtEnd = !!(combat.activeFieldEffect && fieldEffects[combat.activeFieldEffect.fieldEffectId]?.strikesAtEnd);
  const inspectFieldEffect = combat.activeFieldEffect ? () => setInspectingFieldEffect(true) : undefined;
  const fieldEffectPress = useLongPress(inspectFieldEffect, inspectFieldEffect);

  // A player slot fainted and needs a bench replacement before the next round can be declared.
  // Not while the leads are still to be picked: both slots are empty then, and that is the lead pick's to fill.
  // Versus picks its replacements without landing them: the slots still owed, and the bench not yet chosen from.
  const versusOwed = versus && !leadsPending && !resolving ? { mine: replacementsOwed(combat, PLAYER_SIDE), theirs: replacementsOwed(combat, AI_SIDE) } : { mine: 0, theirs: 0 };
  const replacementBench = versus ? playerBench.filter((id) => !replacementPicks.includes(id)) : playerBench;
  const openReplacementSlots = leadsPending
    ? []
    : versus
      ? ([0, 1] as const).filter((slot) => combat.active[PLAYER_SIDE][slot] === null).slice(0, Math.max(0, versusOwed.mine - replacementPicks.length))
      : ([0, 1] as const).filter((slot) => combat.active[PLAYER_SIDE][slot] === null && playerBench.length > 0);
  const pickingLeads = leadsPending && !resolving && !sentLeads;
  const effectiveLeadPicks = playerBench.length <= LEAD_COUNT ? playerBench : leadPicks.filter((id) => playerBench.includes(id));
  const leadsReady = playerBench.length > 0 && effectiveLeadPicks.length === Math.min(LEAD_COUNT, playerBench.length);

  /** What this side waits on the friend for, said where the console would be; null when it is this side's move. */
  const friendWait: string | null =
    !versus || resolving || openReplacementSlots.length > 0
      ? null
      : leadsPending
        ? sentLeads
          ? 'Waiting for your friend to take the field…'
          : null
        : versusOwed.mine + versusOwed.theirs > 0
          ? 'Waiting for your friend to choose a replacement…'
          : sentCommands?.round === combat.round
            ? 'Waiting for your friend’s orders…'
            : null;

  const canAct = !resolving && openReplacementSlots.length === 0 && playerActiveAlive.length > 0 && friendWait === null;
  /** The VS card is up: it takes a tap and nothing else — no hold, no latched key. */
  const awaitingEngagementTap = resolving && beat?.engagement === true;
  /** The move the console is narrating, held over every beat of its action. */
  const bannerAction = resolving && beat?.actionMove && combat.combatants[beat.actionMove.casterId] ? beat.actionMove : null;
  const bannerActionKey = bannerAction ? `${bannerAction.casterId}:${bannerAction.moveId}${bannerAction.itemId ? ':item' : ''}` : null;
  /** A scene is playing over the field (buildBeats `cinematic`): playback waits on its own done, and its own tap skips it. */
  const awaitingCinematic = resolving && beat?.cinematic !== undefined;
  const stepIndex = canAct ? Math.min(actionStep, playerActiveAlive.length - 1) : 0;
  const actingId: string | null = canAct ? playerActiveAlive[stepIndex] : null;
  const guide = story && actingId ? guidedAction(story, combat, actingId) : null;
  const storyCue = storyCues ? cueFor(storyCues, combat.round) : null;
  /** A guided move to hold before it is tapped, until its card has been opened and closed this round. */
  const anatomyId = storyCue?.anatomy && guide?.kind === 'move' && guide.moveId === storyCue.anatomy && anatomySeenRound !== combat.round ? storyCue.anatomy : null;

  const cueLines =
    anatomyId && storyCue?.holdLine
      ? [storyCue.holdLine]
      : storyCue?.heldLine && guide?.kind === 'move' && guide.moveId === storyCue.anatomy
        ? [storyCue.heldLine]
        : storyCue?.lines;

  /** Drives the target panel and the Back button (exit targeting rather than step to the previous hero). */
  const showingTargetPanel = selecting !== null && selecting.combatantId === actingId;

  /**
   * The first-time tip for this moment of the fight, if any (docs/tutorial.md). Evaluated only at
   * the TOP of a command phase — nothing declared yet — so a tip never lands between two orders
   * the player is halfway through giving.
   */
  const fightTip = (() => {
    // `winner` first: a wiped enemy side leaves the player with living heroes, so `canAct` goes
    // true again the moment playback ends and a tip would land on top of the victory panel.
    if (winner !== null) return null;
    if (!tips || !canAct || actionStep !== 0 || Object.keys(pending).length > 0) return null;
    const foeTypes = aliveActiveIdsOn(combat, AI_SIDE).flatMap((id) => effectiveTypes(allCombatants[combat.combatants[id].heroId], combat.combatants[id]));
    const fieldStatuses = (['A', 'B'] as const).flatMap((side) => aliveActiveIdsOn(combat, side)).flatMap((id) => Object.keys(combat.combatants[id].statuses));
    const ctx: FightTipContext = { round: combat.round, nodeType: tips.nodeType, foeTypes, fieldStatuses };
    return matchFightTip(FIGHT_TIPS, ctx, tips.seenIds);
  })();
  // A lesson cue's control tips land where a fight tip would, the top of the round's command phase, or at its named hero's command.
  const storyTip =
    winner === null && storyTips && canAct && (storyCue?.actor !== undefined || (actionStep === 0 && Object.keys(pending).length === 0))
      && (!storyCue?.actor || (actingId === combatantIdFor(PLAYER_SIDE, storyCue.actor) && !pending[actingId]))
      ? (storyCue?.tips ?? []).find((tip) => !storyTips.seenIds.includes(tip.id)) ?? null
      : null;
  const talk = storyCue?.talk && canAct && winner === null && talkedRound !== combat.round ? storyCue.talk : null;
  // The guide's hand waits for the round's tips and its talk.
  const cueShown = storyCue !== null && !resolving && !winner && storyTip === null && !talk;
  /** A guided move's one target: every other card steps back while the move is aimed. */
  const guidedTargetId = guide?.kind === 'move' ? guide.declaredTarget : null;
  const targetGuide = (tid: string): 'lit' | 'dim' | undefined => (selecting && guidedTargetId ? (tid === guidedTargetId ? 'lit' : 'dim') : undefined);
  // A guided lead pick and forced replacement: their own page first, then the hand on the one hero to send.
  const replacing = !resolving && winner === null && openReplacementSlots.length > 0;
  const pickCue = pickingLeads ? cueAt(storyCues, 'leads') : replacing ? cueAt(storyCues, 'replacement') : null;
  const pickTip = storyTips ? (pickCue?.tips ?? []).find((tip) => !storyTips.seenIds.includes(tip.id)) ?? null : null;
  const guidedLeadIds = story?.guidedLeads?.map((id) => combatantIdFor(PLAYER_SIDE, id));
  const guidedReplacementRosterId = story && replacing ? guidedReplacement(story, replacementBench.map(rosterIdOfCombatant)) : null;
  const guidedReplacementId = guidedReplacementRosterId ? combatantIdFor(PLAYER_SIDE, guidedReplacementRosterId) : null;

  /**
   * Rest is a recovery, not a pass: the key stays dark while the hero has nothing to recover, so
   * the row never offers a turn that would only be spent. Any missing mana at all opens it —
   * partial recovery is a real play. Overflow (docs/mana.md) reads as full: `<`, not `!==`.
   * A status a Rest puts out (Burn) is something to recover too, so it opens the key at full mana, and so do Runes it would set off.
   * The out-of-mana Rest row in the grid is unaffected, so the softlock escape is never gated.
   */
  const restBurst = actingId !== null ? restSetOffMove(combat, actingId, enemyActiveAlive) : null;
  const actingCanRest =
    actingId !== null &&
    (restBurst !== null ||
      combat.combatants[actingId].currentMana < getMaxMana(allCombatants[combat.combatants[actingId].heroId], combat.combatants[actingId]) ||
      Object.keys(combat.combatants[actingId].statuses).some((statusId) => statuses[statusId]?.clearsOnRest));

  const maxHpOf = (id: string) => getMaxHp(allCombatants[combat.combatants[id].heroId], combat.combatants[id]);
  const maxManaOf = (id: string) => getMaxMana(allCombatants[combat.combatants[id].heroId], combat.combatants[id]);
  /** The player's fallen, in roster order, drawn down at the lead pick. Fainted and on neither list: a KO takes a hero off both. */
  const playerFallen = Object.values(combat.combatants)
    .filter((c) => c.side === PLAYER_SIDE && c.fainted)
    .map((c) => c.combatantId);

  const aiContext: AiContext = {
    heroes: allCombatants,
    moves,
    statuses,
    typeChart,
    playsEngines: isGathering(playerRun),
    keepsField: reader?.fieldEffectId,
    moveIdsFor: (combatantId) => {
      const entry = entryFor(aiEntries, combatantId);
      if (entry.unlockedMoveIds.length > 0) return entry.unlockedMoveIds;
      return allCombatants[combat.combatants[combatantId].heroId].moveIds;
    },
  };

  // The round's resolve order as it stands: the player's declared actions at their real bracket,
  // everyone else at 0 (engine/combat/priority.ts previewOrder). Re-derived every render, so a
  // priority move or a Speed change moves its hero the moment it is committed.
  const orderPreview: { entries: OrderSource[]; reversedSpeed: boolean } = (() => {
    const declared: Action[] = playerActiveAlive.flatMap((id): Action[] => {
      const p = pending[id];
      if (!isPendingComplete(p)) return [];
      if (p!.kind === 'switch') return [{ kind: 'switch', combatantId: id, benchedCombatantId: p!.benchedCombatantId! }];
      if (p!.kind === 'rest') return [{ kind: 'rest', combatantId: id }];
      return [{ kind: 'move', combatantId: id, moveId: p!.moveId!, declaredTarget: p!.declaredTarget }];
    });
    return previewOrder(
      combat,
      allCombatants,
      [...enemyActiveAlive, ...playerActiveAlive],
      declared,
      moves,
      fieldEffects,
      passives,
      statuses
    );
  })();

  // The same marks during playback, off the engine's settled order: the last combatant whose
  // turn has begun is the current one, everything before it is done, and the round's end retires them all.
  const playbackEntries: OrderSource[] = (() => {
    if (!playbackOrder) return [];
    const { order, begun, ended } = playbackOrder;
    const keyOf = (o: RoundOrderEntry) => orderKey(o);
    const currentIndex = ended ? order.length : begun.length > 0 ? order.findIndex((o) => keyOf(o) === begun[begun.length - 1]) : -1;
    return order.map((entry, i) => {
      const prev = order[i - 1];
      return {
        combatantId: entry.combatantId,
        priority: entry.priority,
        speed: entry.speed,
        tiedWithPrevious: prev !== undefined && prev.priority === entry.priority && prev.speed === entry.speed,
        phase: i < currentIndex ? 'done' : i === currentIndex ? 'current' : 'pending',
      };
    });
  })();

  /** A tapped sprite on the order track, in words: the whole round's order first to last, and the tapped hero's bracket if it has one. */
  function sayOrder(key: string) {
    if (!orderMarks[key]) return;
    const nameOf = (e: OrderSource) => allCombatants[combat.combatants[e.combatantId].heroId].name;
    const ordered = orderPreview.entries.map((e) => ({ combatantId: orderKey(e), name: nameOf(e), mark: orderMarks[orderKey(e)] }));
    setFieldNote({ key: popupSeq.current++, text: describeOrder(ordered, key) });
  }

  // Laid on the horizon (OrderTrack): the preview while commanding, the settled order walked
  // beat by beat while the round plays; nothing during the intro or once it is won.
  const orderSources: OrderSource[] = winner ? [] : resolving ? (playbackOrder ? playbackEntries : []) : orderPreview.entries;
  const orderMarks: Record<string, OrderMark> = winner
    ? {}
    : resolving
      ? playbackOrder
        ? orderMarksFor(playbackEntries, playbackOrder.reversedSpeed)
        : {}
      : orderMarksFor(orderPreview.entries, orderPreview.reversedSpeed);
  const orderTrack: OrderTrackEntry[] = orderSources.flatMap((source) => {
    const c = combat.combatants[source.combatantId];
    const key = orderKey(source);
    const mark = orderMarks[key];
    return c && mark
      ? [{ key, combatantId: c.combatantId, heroId: c.heroId, formPathId: c.formPathId, side: c.side === PLAYER_SIDE ? 'ally' : 'enemy', mark }]
      : [];
  });

  // The console is lit in the commanding hero's domain color, from under that hero's side of the
  // field; gold and centred while a round resolves (nobody is commanding).
  const consoleRgb = (() => {
    if (resolving || actingId === null) return '224, 166, 60';
    const c = combat.combatants[actingId];
    return getTypeColorRgb(effectiveTypes(allCombatants[c.heroId], c)[0]);
  })();
  const consoleOrigin = (() => {
    if (resolving || actingId === null) return '50%';
    const slot = playerActiveAlive.indexOf(actingId);
    return slot <= 0 ? '27%' : '73%';
  })();
  const consoleStyle = { '--console-rgb': consoleRgb, '--console-origin': consoleOrigin } as CSSProperties;

  // Gate first, Provoke second, matching resolveRound's order.
  function visibleTargets(move: MoveDefinition, mode: TargetMode, ids: string[]): string[] {
    return selectableTargets(combat, mode, statusGatedTargets(combat, move, ids), statuses, passives, actingId ?? undefined);
  }

  /**
   * The mode the player declares against: the live one, unless a conditionalTarget move could
   * still resolve single-target this round (state.ts declarationTargetMode), in which case the
   * player picks one and the id rides along inert if it resolves as the spread after all.
   */
  function declarationMode(move: MoveDefinition): TargetMode {
    return declarationTargetMode(combat, move) ?? resolveTargetMode(combat, move);
  }

  /** Whether a requiresTargetStatus move has anyone to hit — drives the dead row so the player is refused at the button, not in an empty panel. */
  function hasLegalTarget(move: MoveDefinition, casterId: string): boolean {
    if (!move.requiresTargetStatus) return true;
    const mode = resolveTargetMode(combat, move);
    const pool =
      mode === 'singleAlly' || mode === 'bothAllies'
        ? playerActiveAlive
        : mode === 'self'
          ? [casterId]
          : mode === 'allOthers'
            ? [...enemyActiveAlive, ...playerActiveAlive].filter((cid) => cid !== casterId)
            : enemyActiveAlive;
    return statusGatedTargets(combat, move, pool).length > 0;
  }

  const selectingMode: TargetMode | null = selecting ? declarationMode(selecting.move) : null;

  const targetableIds: string[] = !selecting
    ? []
    : selectingMode === 'singleEnemy'
      ? visibleTargets(selecting.move, selectingMode, enemyActiveAlive)
      : selectingMode === 'singleAlly'
        ? visibleTargets(selecting.move, selectingMode, playerActiveAlive)
        : selectingMode === 'self'
          ? [selecting.combatantId]
          : selectingMode === 'bothEnemies' || selectingMode === 'randomEnemy'
            ? visibleTargets(selecting.move, selectingMode, enemyActiveAlive)
            : selectingMode === 'bothAllies' || selectingMode === 'randomAlly'
              ? visibleTargets(selecting.move, selectingMode, playerActiveAlive)
              : selectingMode === 'allOthers'
                ? visibleTargets(
                    selecting.move,
                    selectingMode,
                    [...enemyActiveAlive, ...playerActiveAlive].filter((cid) => cid !== selecting.combatantId)
                  )
                : [];

  function isPendingComplete(p: PendingAction | undefined): boolean {
    if (!p) return false;
    if (p.kind === 'switch') return !!p.benchedCombatantId;
    if (p.kind === 'rest') return true;
    const move = moves[p.moveId!];
    if (declarationTargetMode(combat, move) && !p.declaredTarget) return false;
    return true;
  }

  /** Whether a switchesUserOut move has anyone to pivot to. The move stays pressable either way — it degrades to its buff, as the engine resolves it. */
  function canPivot(): boolean {
    return playerBench.length > 0 && actingId !== null && canSwitchOut(combat, actingId);
  }

  /**
   * Commits an action and advances to the next active hero, or resolves the round if this was the
   * last to declare. Takes the resolved pending map so the just-committed action is visible now.
   */
  function commitAction(combatantId: string, action: PendingAction) {
    const nextPending = { ...pending, [combatantId]: action };
    setPending(nextPending);
    setSelecting(null);

    if (!isPendingComplete(action)) return;

    const idx = playerActiveAlive.indexOf(combatantId);
    if (idx !== -1 && idx < playerActiveAlive.length - 1) {
      setActionStep(idx + 1);
      return;
    }

    if (openReplacementSlots.length === 0 && playerActiveAlive.every((id) => isPendingComplete(nextPending[id]))) {
      resolveRoundWith(nextPending);
    }
  }

  // Always two taps: this loads the move and lights its targets, a second tap on a card commits —
  // even with one legal target, the cheap "are you sure" (2026-10-05, per user direction).
  function handleMoveClick(combatantId: string, move: MoveDefinition) {
    if (guide && (guide.kind !== 'move' || guide.moveId !== move.id)) return;
    if (anatomyId === move.id) {
      if (shortTaps >= 2) setMovePopup({ combatantId, move });
      setShortTaps(shortTaps + 1);
      return;
    }
    setSelecting({ combatantId, move });
  }

  /** Commits a move against `targetId`, or holds it in `pivoting` when a switchesUserOut move still needs its replacement chosen. */
  function declareMove(combatantId: string, move: MoveDefinition, targetId: string | null) {
    if (move.switchesUserOut && canPivot()) {
      setPivoting({ combatantId, move, declaredTarget: targetId });
      setSelecting(null);
      return;
    }
    commitAction(combatantId, { kind: 'move', moveId: move.id, declaredTarget: targetId });
  }

  function declareSelectedMove(targetId: string | null) {
    if (!selecting) return;
    declareMove(selecting.combatantId, selecting.move, targetId);
  }

  /** The nameplate's level, either side — the enemy's roster is the encounter's (src/run/enemyGen.ts). */
  function levelFor(combatantId: string): number {
    const roster = combat.combatants[combatantId].side === PLAYER_SIDE ? playerRun.roster : aiEntries;
    return levelOf(entryFor(roster, combatantId));
  }

  function handleTargetClick(targetId: string) {
    if (guide?.kind === 'move' && guide.declaredTarget && guide.declaredTarget !== targetId) return;
    declareSelectedMove(targetId);
  }

  /** Fixed-group moves have no target to choose — resolveTargets ignores declaredTarget for them. */
  function handleConfirmSpread() {
    if (selecting?.move.id === REST_SET_OFF_ID) return commitAction(selecting.combatantId, { kind: 'rest' });
    declareSelectedMove(null);
  }

  function handleSwitchClick(combatantId: string, benchedCombatantId: string) {
    if (guide && !(guide.kind === 'switch' && guide.benchedCombatantId === benchedCombatantId)) return;
    commitAction(combatantId, { kind: 'switch', benchedCombatantId });
  }

  function handleRestClick(combatantId: string) {
    if (guide && guide.kind !== 'rest') return;
    // A Rest that sets Runes off is aimed like a move, so both foes show what it does to them first.
    if (restBurst && !guide) return setSelecting({ combatantId, move: restBurst });
    commitAction(combatantId, { kind: 'rest' });
  }

  function handleForcedReplacement(slot: 0 | 1, benchedCombatantId: string) {
    if (versus) {
      sendReplacements([...replacementPicks, benchedCombatantId]);
      return;
    }
    const result = applyForcedReplacement(combat, combat.round, PLAYER_SIDE, slot, benchedCombatantId, statuses);
    // A replacement is still an arrival — same entry hook a declared switch runs, applied here because forced replacement resolves outside a round.
    const entry = resolvePassiveReactions(result.state, combat.round, result.events, allCombatants, statuses, passives, fieldEffects);
    setCombat(entry.state);
    mvpTally.current = tallyMvpEvents(mvpTally.current, [...result.events, ...entry.events], entry.state, PLAYER_SIDE, statuses);
    reportCommandPhase(entry.state);
    appendLog(formatEvents([...result.events, ...entry.events], allCombatants, entry.state.combatants, moves));
    summon([benchedCombatantId]);
  }

  function leadPickHero(combatantId: string): LeadPickHero {
    const combatant = combat.combatants[combatantId];
    return { combatantId, hero: allCombatants[combatant.heroId], combatant, level: levelFor(combatantId), maxHp: maxHpOf(combatantId), maxMana: maxManaOf(combatantId) };
  }

  useEffect(() => {
    if (!calling) return;
    const timer = window.setTimeout(() => endCall.current?.(), CALL_MS);
    return () => window.clearTimeout(timer);
  }, [calling]);
  useCallThrows(calling?.leads ?? null, CALL_STYLE, particles);

  function calledAs(id: string) {
    const index = calling?.leads.findIndex((l) => l.combatantId === id) ?? -1;
    return calling && index >= 0 ? { index, card: <CalledCard entry={calling.leads[index]} style={CALL_STYLE} /> } : undefined;
  }

  function summon(ids: readonly string[]) {
    setSummonedIds(ids);
    window.setTimeout(() => setSummonedIds((cur) => (cur === ids ? [] : cur)), SUMMON_MS);
  }

  /** Three standing or more: a third tap replaces the earlier pick. Two or fewer all lead, picked for the player. */
  function handleToggleLead(combatantId: string) {
    setLeadPicks((prev) =>
      prev.includes(combatantId) ? prev.filter((id) => id !== combatantId) : [...prev, combatantId].slice(-LEAD_COUNT)
    );
  }

  /**
   * The leads walk on and the fight goes straight on: their entry passives play as the opening's
   * did, then the first command phase. Nothing between — the pick was the beat.
   */
  function handleConfirmLeads() {
    if (versus) {
      sendLeads(effectiveLeadPicks);
      return;
    }
    const placed = placeLeads(combat, PLAYER_SIDE, effectiveLeadPicks);
    const entry = resolveBattleStartEntries(placed, combat.round, allCombatants, statuses, passives, fieldEffects, [PLAYER_SIDE]);
    const begin = () => {
      snapshotParts.current = { ...snapshotParts.current, leadsPending: false };
      startBeatPlayback(placed, entry.events, entry.state);
    };
    setLeadsPending(false);
    setLeadPicks([]);
    if (prefersReducedMotion()) {
      playSfx('switchIn');
      begin();
      return;
    }
    setCalling({
      hand: playerBench.map(leadPickHero),
      fallen: playerFallen.map(leadPickHero),
      leads: effectiveLeadPicks.map(leadPickHero),
      enemyTypes: enemyActiveAlive.map((id) => effectiveTypes(allCombatants[combat.combatants[id].heroId], combat.combatants[id])),
    });
    setCombat(placed);
    setBeat(null);
    setResolving(true);
    endCall.current = () => {
      endCall.current = null;
      setCalling(null);
      begin();
    };
  }

  // formatEvents keys by round+index within its own call, which collides across calls in one round; re-key against the running length.
  function appendLog(newLines: LogLine[]) {
    setLog((prev) => [...prev, ...newLines.map((l, i) => ({ ...l, key: `${prev.length + i}-${l.key}` }))]);
  }

  /** A player hero's kit THIS round — a metamorphic move already swapped for its face(s) (run/metamorphic.ts). */
  function kitOf(combatantId: string): string[] {
    return kitForRound(combat, combatantId, entryFor(playerRun.roster, combatantId).unlockedMoveIds, moves, passives);
  }

  // The pilot reads threats across the board, so its kits come from whichever side a combatant stands on.
  const pilotContext: AiContext = {
    ...aiContext,
    moveIdsFor: (combatantId) => {
      const roster = combat.combatants[combatantId].side === AI_SIDE ? aiEntries : playerRun.roster;
      const entry = entryFor(roster, combatantId);
      return entry.unlockedMoveIds.length > 0 ? entry.unlockedMoveIds : allCombatants[combat.combatants[combatantId].heroId].moveIds;
    },
  };

  const skilled = !!reader && !reader.easy;

  /** The enemy's actions against the board as it stands — seeded, so the round resolves exactly what the intent preview shows. */
  function planAiActions(): Action[] {
    const scripted = story ? scriptedEnemyActions(story, combat) : null;
    if (scripted) return scripted;
    const own = aiPilot || skilled
      ? pilotActions(combat, AI_SIDE, pilotContext, { switching: true, together: skilled })
      : enemyActiveAlive.map((id) => pickAiAction(combat, id, { ...aiContext, random: derivedRandom(combat, id, 'ai') }));
    return own;
  }

  const sensing = !versus && !resolving && !winner && !pickingLeads;
  const sensed = useMemo(
    () => {
      const out = sensing ? sensedDanger(combat, planAiActions(), moves, allCombatants, PLAYER_SIDE, effectivenessAgainst) : new Set<string>();
      if (sensing && storyCue?.danger) out.add(combatantIdFor(PLAYER_SIDE, storyCue.danger));
      return out;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sensing, combat]
  );

  function effectivenessAgainst(move: MoveDefinition, defenderId: string): number {
    const defender = combat.combatants[defenderId];
    const defenderHero = allCombatants[defender.heroId];
    // Downpour lifts a resistance to ×1 (fieldTypeMultFloor); the tile says what the hit will land at.
    const floor = fieldTypeMultFloor(move.type, { active: combat.activeFieldEffect, defs: fieldEffects });
    return Math.max(floor, resolveTypeMult(typeChart, move.type, effectiveTypes(defenderHero, defender)));
  }

  function enemyEntries() {
    return enemyActiveAlive.map((eid) => {
      const c = combat.combatants[eid];
      return { hero: allCombatants[c.heroId], combatant: c };
    });
  }

  function benchOptions(isSelected: (benchId: string) => boolean, isClaimedByOther: (benchId: string) => boolean): SwitchOption[] {
    return playerBench.map((benchId) => {
      const benchCombatant = combat.combatants[benchId];
      return {
        combatantId: benchId,
        hero: allCombatants[benchCombatant.heroId],
        combatant: benchCombatant,
        moveIds: entryFor(playerRun.roster, benchId).unlockedMoveIds,
        selected: isSelected(benchId),
        claimedByOther: isClaimedByOther(benchId),
      };
    });
  }

  function actionOf(id: string, p: PendingAction): Action {
    if (p.kind === 'switch') return { kind: 'switch', combatantId: id, benchedCombatantId: p.benchedCombatantId! };
    if (p.kind === 'rest') return { kind: 'rest', combatantId: id };
    return {
      kind: 'move',
      combatantId: id,
      moveId: p.moveId!,
      declaredTarget: p.declaredTarget,
      switchToCombatantId: p.switchToCombatantId,
    };
  }

  function sendCommands(actions: Action[]) {
    versus!.channel.send({ kind: 'commands', round: combat.round, actions });
    setSentCommands({ round: combat.round, actions });
    setSelecting(null);
    setPivoting(null);
    setSwitchOpen(false);
  }

  function sendLeads(ids: string[]) {
    versus!.channel.send({ kind: 'leads', ids });
    setSentLeads(ids);
    setLeadPicks([]);
  }

  function sendReplacements(picks: string[]) {
    setReplacementPicks(picks);
    if (picks.length >= versusOwed.mine) versus!.channel.send({ kind: 'replace', round: combat.round, ids: picks });
  }

  // Time ran out (docs/versus.md §3): this side's client submits for it. Orders already given stand;
  // the pilot fills the rest. A pick takes the first that is open.
  function handleClockExpired() {
    if (!versus) return;
    if (leadsPending) {
      if (!sentLeads) sendLeads(leadsReady ? effectiveLeadPicks : playerBench.slice(0, LEAD_COUNT));
    } else if (openReplacementSlots.length > 0) {
      sendReplacements([...replacementPicks, ...replacementBench.slice(0, versusOwed.mine - replacementPicks.length)]);
    } else if (canAct) {
      const piloted = pilotActions(combat, PLAYER_SIDE, pilotContext, { switching: true });
      sendCommands(
        playerActiveAlive.map((id) =>
          isPendingComplete(pending[id]) ? actionOf(id, pending[id]) : piloted.find((a) => a.combatantId === id) ?? { kind: 'rest', combatantId: id }
        )
      );
    }
  }

  const clockKey: string | null = !versus?.channel.timed || winner
    ? null
    : leadsPending
      ? sentLeads
        ? null
        : 'leads'
      : openReplacementSlots.length > 0 && !resolving
        ? `replace:${combat.round}`
        : canAct
          ? `command:${combat.round}`
          : null;
  const clockSeconds = clockKey?.startsWith('command') ? VERSUS_CLOCK.command : VERSUS_CLOCK.pick;
  const clockLeft = useTurnClock(clockKey, clockSeconds, !!versus && !versus.channel.friendHere(), handleClockExpired);

  function resolveRoundWith(pendingMap: Record<string, PendingAction>) {
    const playerActions: Action[] = [...playerActiveAlive.map((id) => actionOf(id, pendingMap[id]))];
    if (versus) {
      sendCommands(playerActions);
      return;
    }
    const aiActions = planAiActions();

    const result = resolveRound(combat, [...playerActions, ...aiActions], config);
    let nextState = result.state;
    const events = [...result.events];

    // The AI auto-replaces fainted slots from its bench right away (forced replacement ignores lock-in).
    for (const slot of [0, 1] as const) {
      const candidates = replacementCandidates(nextState, AI_SIDE);
      if (nextState.active[AI_SIDE][slot] === null && candidates.length > 0) {
        const inId = skilled ? pilotReplacement(nextState, AI_SIDE, pilotContext, candidates) : candidates[0];
        const r = applyForcedReplacement(nextState, nextState.round, AI_SIDE, slot, inId, statuses);
        nextState = r.state;
        events.push(...r.events);
        const entry = resolvePassiveReactions(nextState, nextState.round, r.events, allCombatants, statuses, passives, fieldEffects);
        nextState = entry.state;
        events.push(...entry.events);
      }
    }

    startBeatPlayback(combat, events, nextState);
  }

  useEffect(() => (versus ? versus.channel.subscribe(() => setInboxTick((n) => n + 1)) : undefined), [versus]);

  /** Our hash for each round resolved, and the rounds already compared against the friend's. */
  const versusHashes = useRef<{ mine: Map<number, number>; checked: Set<number>; parted: boolean }>({ mine: new Map(), checked: new Set(), parted: false });

  // The lockstep: whatever both sides have now sent is applied, A's choices before B's on both screens.
  useEffect(() => {
    if (!versus) return;
    const inbox = versus.channel.inbox();
    const hashes = versusHashes.current;
    for (const msg of inbox) {
      if (msg.kind !== 'hash' || hashes.checked.has(msg.round) || !hashes.mine.has(msg.round)) continue;
      hashes.checked.add(msg.round);
      if (hashes.mine.get(msg.round) !== msg.hash && !hashes.parted) {
        hashes.parted = true;
        versus.onDesync?.(msg.round);
      }
    }
    if (resolving) return;
    const defs = { heroes: allCombatants, moves, statuses, passives, fieldEffects };
    const bySide = <T,>(mine: T, theirs: T) => ({ [PLAYER_SIDE]: mine, [AI_SIDE]: theirs }) as Record<Side, T>;

    if (leadsPending) {
      const theirs = inbox.find((m) => m.kind === 'leads');
      if (!sentLeads || theirs?.kind !== 'leads') return;
      const led = placeVersusLeads(combat, bySide(sentLeads, theirs.ids), defs);
      setLeadsPending(false);
      setSentLeads(null);
      summon([...sentLeads, ...theirs.ids]);
      playSfx('switchIn');
      startBeatPlayback(led.placed, led.events, led.state);
      return;
    }
    if (winner) return;

    if (versusOwed.mine + versusOwed.theirs > 0) {
      if (replacementPicks.length < versusOwed.mine) return;
      const theirs = inbox.find((m) => m.kind === 'replace' && m.round === combat.round);
      if (versusOwed.theirs > 0 && theirs?.kind !== 'replace') return;
      const theirIds = theirs?.kind === 'replace' ? theirs.ids : [];
      const replaced = applyVersusReplacements(combat, bySide(replacementPicks, theirIds), defs);
      setCombat(replaced.state);
      mvpTally.current = tallyMvpEvents(mvpTally.current, replaced.events, replaced.state, PLAYER_SIDE, statuses);
      appendLog(formatEvents(replaced.events, allCombatants, replaced.state.combatants, moves));
      setReplacementPicks([]);
      summon([...replacementPicks, ...theirIds]);
      return;
    }

    if (sentCommands?.round !== combat.round) return;
    const theirs = inbox.find((m) => m.kind === 'commands' && m.round === combat.round);
    if (theirs?.kind !== 'commands') return;
    // Between two players the Inkmaster presses both sides alike.
    const result = resolveRound(combat, versusActions(bySide(sentCommands.actions, theirs.actions)), { ...config, inkmaster: { sides: ['A', 'B'] } });
    const hash = stateHash(result.state);
    hashes.mine.set(combat.round, hash);
    versus.channel.send({ kind: 'hash', round: combat.round, hash });
    setSentCommands(null);
    startBeatPlayback(combat, result.events, result.state);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inboxTick, combat, resolving, leadsPending, sentLeads, sentCommands, replacementPicks]);

  // Loads the resolved round's beats and reveals the first; `finalState` is applied verbatim once
  // the queue empties, so playback can never drift from the authoritative result.
  // `prelude` is for beats that are not grouped from events — today only the intro's engagement beat.
  function startBeatPlayback(startState: CombatState, events: CombatEvent[], nextFinalState: CombatState, prelude: Beat[] = []) {
    mvpTally.current = tallyMvpEvents(mvpTally.current, events, nextFinalState, PLAYER_SIDE, statuses);
    const beats = [...prelude, ...buildBeats(events, allCombatants, moves, startState.combatants, PLAYER_SIDE)];
    displayState.current = startState;
    finalState.current = nextFinalState;
    restoredCharges.current = {};
    for (const e of events) {
      if (e.type === 'ChargeRestored') {
        const key = `${e.combatantId}:${e.moveId}`;
        restoredCharges.current[key] = (restoredCharges.current[key] ?? 0) + e.restored;
      }
    }
    beatQueue.current = beats;
    setPlaybackOrder(null);
    setResolving(true);
    // A latched Auto key survives the round that engaged it, so every later round opens already
    // playing. The engagement beat is the exception: Auto is for the fight, not the VS card, which
    // waits for a tap however the keys are set (resumeAfterEngagement).
    const opensOnEngagement = beats[0]?.engagement === true;
    if (handleAdvance() && !opensOnEngagement && autoModeRef.current !== 'off') startAutoPlay(autoModeRef.current);
  }

  /** How long a declared move winds up before its hit lands by itself, or null for a beat that waits. */
  function windUpFor(shown: Beat | null, fast = false): number | null {
    const next = beatQueue.current[0];
    if (!shown || !next || !runsInto(shown, next)) return null;
    if (shown.bannerMove?.itemId) return ITEM_POP_MS;
    if (fast) return FAST_WIND_UP_MS;
    return shown.bannerMove?.fx?.grand === 'signature' ? SIGNATURE_WIND_UP_MS : WIND_UP_MS;
  }

  /** The VS card's one tap: reveal what follows it, and only then let a latched Auto key take over. */
  function resumeAfterEngagement() {
    if (handleAdvance() && autoModeRef.current !== 'off') startAutoPlay(autoModeRef.current);
  }

  /** Reveals the next beat, or finalizes the round once the queue is empty. Returns whether a beat was shown, so the auto-play loop knows when to stop. */
  /** Lands what a beat held back now: its timer ran out, or something is about to be drawn on top of it. */
  function landPending() {
    const held = pendingLanding.current;
    if (!held) return;
    window.clearTimeout(held.timer);
    pendingLanding.current = null;
    let next = displayState.current!;
    for (const event of held.events) next = applyEventToState(next, event);
    displayState.current = next;
    setCombat(next);
  }

  function handleAdvance(): boolean {
    clearWindUp();
    landPending();
    const revealed = beatQueue.current.shift();
    shownBeat.current = revealed ?? null;

    if (!revealed) {
      setCombat(finalState.current!);
      reportCommandPhase(finalState.current!);
      setPopups({});
      setFigureFx({});
      setBeat(null);
      setPlaybackOrder(null);
      setResolving(false);
      setPending({});
      setSelecting(null);
      setMovePopup(null);
      setSwitchOpen(false);
      setActionStep(0);
      return false;
    }

    // A switch is ONE beat (buildBeats): the outgoing hero recalls on the field as it lands, and the
    // swap follows once the recall has played — the incoming card's send-out plays as it mounts.
    // A folded KO is held the same way, so the bar empties before the card leaves.
    const holdsSwap = !!revealed.recallCombatantId && !!revealed.summonCombatantIds?.length;
    const held = holdsSwap ? revealed.events : revealed.holdsKo ? revealed.events.filter((e) => e.type === 'Fainted') : [];
    let next = displayState.current!;
    for (const event of revealed.events) if (!held.includes(event)) next = applyEventToState(next, event);
    if (held.length > 0) pendingLanding.current = { events: held, timer: window.setTimeout(landPending, holdsSwap ? RECALL_MS : KO_HOLD_MS) };
    displayState.current = next;
    // Walk the order: a turn begins on TurnStarted, on a Daze block (no TurnStarted precedes it)
    // and on a voluntary switch (the outgoing hero is the actor). A skipped action — its owner
    // fainted first, or a switch lock-in refused — emits nothing and is passed over when the next begins.
    setPlaybackOrder((prev) => {
      let cur = prev;
      for (const e of revealed.events) {
        if (e.type === 'RoundOrdered') cur = { order: e.order, reversedSpeed: e.reversedSpeed, begun: [], ended: false };
        else if (!cur || cur.ended) continue;
        else if (e.type === 'TurnStarted' || e.type === 'ActionBlocked') cur = { ...cur, begun: [...cur.begun, e.combatantId] };
        else if (e.type === 'SwitchedIn' && e.outCombatantId && cur.order.some((o) => o.combatantId === e.outCombatantId && o.kind === 'switch'))
          cur = { ...cur, begun: [...cur.begun, e.outCombatantId] };
        else if (e.type === 'RoundEnded') cur = { ...cur, ended: true };
      }
      return cur;
    });

    if (!holdsSwap) setCombat(next);
    appendLog(formatEvents(revealed.events, allCombatants, next.combatants, moves));
    playBeatSfx(revealed);
    // EXPERIMENTAL: a dramatic entrance drags the music down for the rest of the fight. Delete this line to drop it.
    if (revealed.dramaticEntrance) setMusicRate(DREAD_MUSIC_RATE);
    // A scene holds the queue however the keys are set; its done resumes exactly as the VS card's tap does.
    if (revealed.cinematic) stopAutoAdvance();
    setBeat(revealed);
    setBeatSeq((n) => n + 1);
    const windUp = windUpFor(revealed);
    if (windUp !== null) {
      windUpTimer.current = window.setTimeout(() => {
        // A running auto-play keeps its own, faster clock.
        if (autoPlayTimer.current !== null || holdTimer.current !== null) return;
        landedAt.current = performance.now();
        handleAdvance();
      }, windUp);
    }
    const byFigure: Record<string, Popup[]> = {};
    for (const p of revealed.popups) {
      (byFigure[p.combatantId] ??= []).push({ key: popupSeq.current++, text: p.text, className: p.className, glyph: p.glyph });
    }
    setPopups(byFigure);
    if (revealed.fx) {
      const landings = revealed.fx;
      setFigureFx((prev) => ({
        ...prev,
        ...Object.fromEntries(landings.map((l) => [l.combatantId, { key: popupSeq.current++, type: l.type, kind: l.kind, count: l.count }])),
      }));
    }
    return true;
  }

  function clearWindUp() {
    if (windUpTimer.current !== null) clearTimeout(windUpTimer.current);
    windUpTimer.current = null;
  }

  function stopAutoAdvance() {
    if (holdTimer.current !== null) {
      clearTimeout(holdTimer.current);
      holdTimer.current = null;
    }
    if (autoPlayTimer.current !== null) {
      clearTimeout(autoPlayTimer.current);
      autoPlayTimer.current = null;
    }
  }

  /**
   * Runs the queue down at the mode's pace, plus whatever the beat on screen still has to play — a
   * folded beat's stacked popups and held KO (buildBeats beatDwellMs) — and stops itself when the
   * round ends.
   */
  function startAutoPlay(mode: Exclude<AutoPlayMode, 'off'>) {
    if (autoPlayTimer.current !== null) clearTimeout(autoPlayTimer.current);
    const shown = shownBeat.current;
    const cast = shown?.actionMove ? AUTO_PLAY_CAST_MS[mode] : 0;
    const paced = windUpFor(shown, mode === 'fast') ?? AUTO_PLAY_STEP_MS[mode] + cast + (shown ? beatDwellMs(shown, mode === 'fast' ? 0.35 : 1) : 0);
    // An item firing is the beat the change was for: its pop plays out at any speed.
    const wait = shown?.events.some((e) => e.type === 'ItemFired') ? Math.max(paced, ITEM_POP_MS) : paced;
    const timer = window.setTimeout(() => {
      if (!handleAdvance()) {
        stopAutoAdvance();
        return;
      }
      // The beat just shown may have stopped the run (a cinematic); only a timer still ours goes on.
      if (autoPlayTimer.current === timer) startAutoPlay(mode);
    }, wait);
    autoPlayTimer.current = timer;
  }

  function engageAutoPlay() {
    holdTimer.current = null;
    autoEngaged.current = true;
    if (!handleAdvance()) return;
    startAutoPlay('auto');
  }

  /** The Auto keys latch: pressing the engaged one releases it, pressing the other changes pace mid-round. */
  function toggleAutoMode(mode: Exclude<AutoPlayMode, 'off'>) {
    const next: AutoPlayMode = autoModeRef.current === mode ? 'off' : mode;
    autoModeRef.current = next;
    setAutoMode(next);
    writeAutoPlayMode(next);
    stopAutoAdvance();
    if (next !== 'off' && resolving && !awaitingEngagementTap && !awaitingCinematic) startAutoPlay(next);
  }

  function handleAdvancePointerDown() {
    // Reset here, not only on the trailing click: a pointercancel skips the click entirely.
    autoEngaged.current = false;
    holdTimer.current = window.setTimeout(engageAutoPlay, AUTO_ADVANCE_HOLD_MS);
  }

  /** A press that engaged auto-play already revealed its beats, so its trailing click is swallowed. */
  function handleAdvanceClick() {
    if (autoEngaged.current) {
      autoEngaged.current = false;
      return;
    }
    if (performance.now() - landedAt.current < LANDED_GRACE_MS) return;
    handleAdvance();
  }

  function renderActiveSlot(side: Side, slot: 0 | 1) {
    const id = combat.active[side][slot];
    if (id) {
      const hero = allCombatants[combat.combatants[id].heroId];
      return (
        <CombatantCard
          key={id}
          hero={hero}
          combatant={combat.combatants[id]}
          level={levelFor(id)}
          targetable={targetableIds.includes(id) && targetGuide(id) !== 'dim'}
          guide={targetGuide(id)}
          forecast={
            selecting && targetableIds.includes(id) ? forecastMove(selecting.move, combat, selecting.combatantId, id) : null
          }
          acting={id === actingId}
          onSelectTarget={() => handleTargetClick(id)}
          onInspect={() => setInspecting(id)}
          popups={popups[id]}
          statCtx={statCtx}
          striking={beat?.strikeCombatantId === id}
          itemPopping={!!bannerAction?.itemId && bannerAction.casterId === id}
          recalling={resolving && beat?.recallCombatantId === id}
          summoning={(resolving && !!beat?.summonCombatantIds?.includes(id)) || summonedIds.includes(id)}
          fx={figureFx[id]}
          warded={wardOn(combat, id, passives)}
          sensesDanger={sensed.has(id)}
          midnight={combat.activeFieldEffect?.roundsRemaining === 1 && heldToMidnight(combat, id)}
          dealIn={dealing && side === AI_SIDE ? slot : undefined}
          called={calledAs(id)}
          goalMark={goal && goalId === id ? goal.kind : undefined}
        />
      );
    }
    // A knocked-out Eye is not taken off the field: it stays in its slot, closed, until the wide
    // pair replace it (docs/titan-eyes.md). Fallen and off the bench = it was active here.
    if (side === AI_SIDE) {
      const fallen = Object.values(combat.combatants).filter(
        (c) => c.side === side && c.fainted && isTitanEye(c.heroId) && !combat.bench[side].includes(c.combatantId)
      );
      const emptySlots = ([0, 1] as const).filter((s) => combat.active[side][s] === null);
      const eye = fallen[emptySlots.indexOf(slot)];
      if (eye) {
        return (
          <CombatantCard
            key={eye.combatantId}
            hero={allCombatants[eye.heroId]}
            combatant={eye}
            level={levelFor(eye.combatantId)}
            onInspect={() => setInspecting(eye.combatantId)}
            statCtx={statCtx}
          />
        );
      }
    }
    const bench = combat.bench[side];
    if (side === PLAYER_SIDE && pickingLeads) {
      const picked = effectiveLeadPicks[slot];
      // Set down on its spot as the card it was in the hand; Battle! turns it over into the figure.
      return (
        <div className="lead-slot" key={`lead-${slot}`}>
          {picked ? (
            <LeadPlacedCard
              key={picked}
              entry={leadPickHero(picked)}
              enemyTypes={enemyActiveAlive.map((id) => effectiveTypes(allCombatants[combat.combatants[id].heroId], combat.combatants[id]))}
              onToggle={handleToggleLead}
            />
          ) : (
            <LeadSpot entry={null} onToggle={handleToggleLead} />
          )}
        </div>
      );
    }
    if (side === PLAYER_SIDE && bench.length > 0 && !resolving && openReplacementSlots.length > 0) {
      return (
        <div className="combatant-card empty-slot" key={`empty-${side}-${slot}`}>
          <span className="fainted-tag">KO</span>
          <div className="combatant-name">Choose a replacement</div>
        </div>
      );
    }
    return (
      <div className="combatant-card empty-slot" key={`empty-${side}-${slot}`}>
        —
      </div>
    );
  }

  return (
    <>
      <EntranceFlood />
      {/* Full-screen tap-to-advance catcher; sits below the log overlay's z-index.
          Inert while an Auto key is latched — it still gates the screen, but a stray
          tap must not step an extra beat and a pointerup must not kill the timer.
          The VS card is tap-only whatever the keys say: no hold, and a latched key
          only takes over once it has been dismissed. */}
      {awaitingCinematic && createPortal(<TitanRiseScreen onDone={resumeAfterEngagement} />, overlayHost())}
      {dealing && (
        <div className="battle-whoosh" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
          <i />
        </div>
      )}
      {calling ? (
        <div className="advance-overlay" onClick={() => endCall.current?.()} />
      ) : dealing ? (
        <div className="advance-overlay" />
      ) : awaitingEngagementTap ? (
        <div className="advance-overlay" onClick={resumeAfterEngagement} />
      ) : (
        resolving && !awaitingCinematic && (
          <div
            className="advance-overlay"
            onClick={autoMode === 'off' ? handleAdvanceClick : undefined}
            onPointerDown={autoMode === 'off' ? handleAdvancePointerDown : undefined}
            onPointerUp={autoMode === 'off' ? stopAutoAdvance : undefined}
            onPointerLeave={autoMode === 'off' ? stopAutoAdvance : undefined}
            onPointerCancel={autoMode === 'off' ? stopAutoAdvance : undefined}
          />
        )
      )}

      <div
        className={`battlefield${combat.activeFieldEffect ? ' field-effect-active' : ''}${
          resolving && beat?.dramaticEntrance ? ' dramatic-entrance' : ''
        }${
          /* Two copies of each shake, alternated per beat, so a second big hit straight after the first replays it. */
          resolving && beat?.impact ? ` impact-${beat.impact} impact-${beatSeq % 2 ? 'a' : 'b'}` : ''
        }${resolving && beat?.bannerRoster && !vsHeld ? ' opening-slam' : ''}${onTheTitan ? ' on-the-titan' : ''}${
          location && !onTheTitan && locationBackdrop(location.id, 'battle') ? ' has-painted-arena' : ''
        }${pickingLeads || calling ? ' is-picking-leads' : ''}`}
        data-call={calling ? CALL_STYLE : undefined}
        /* The Location's lighting recipe keys off this; absent, styles.css's placeless arena stands. */
        data-location={location?.id}
        style={
          {
            ...(combat.activeFieldEffect
              ? { '--field-effect-rgb': getTypeColorRgb(fieldEffects[combat.activeFieldEffect.fieldEffectId]?.flavorType ?? 'Arcane') }
              : null),
            ...(location ? { '--node-rgb': location.tintRgb } : null),
            ...(selecting ? { '--move-type-rgb': getTypeColorRgb(selecting.move.type) } : null),
          } as CSSProperties
        }
      >
        {/* The ground's own perspective, under the Location and over its lighting.
            An element rather than a ::before — .battlefield's two pseudo-elements
            are already spoken for by the Field Effect sweep. */}
        <div className="battlefield-floor" aria-hidden="true" />
        {/* The near half lit as ground, so the allies stand on something (styles.css .battlefield-ground). */}
        {!onTheTitan && <div className="battlefield-ground" aria-hidden="true" />}
        {onTheTitan && <TitanBody />}
        {location && !onTheTitan && <ArenaLocation location={location} />}
        {/* Keyed on beatSeq so the one-shot animation replays per reveal. */}
        {resolving && beat?.dramaticEntrance && <div key={beatSeq} className="dramatic-entrance-veil" aria-hidden="true" />}
        {resolving && beat?.impact === 'massive' && <div key={`impact-${beatSeq}`} className="impact-flash" aria-hidden="true" />}
        {/* The field turning (styles.css .field-effect-surge): the one-shot wash on the beat that sets it, replayed per set since an override is a new field. */}
        {resolving && beat?.events.some((e) => e.type === 'FieldEffectSet') && (
          <div key={`field-${beatSeq}`} className="field-effect-surge" aria-hidden="true" />
        )}

        {/* The round's order, across the top of the arena (OrderTrack; styles.css .order-track). */}
        {storyLine && canAct && winner === null ? (
          <div className="lesson-line">{storyLine}</div>
        ) : (
          <OrderTrack entries={orderTrack} onInspect={resolving ? undefined : sayOrder} />
        )}
        <EnemyPips combat={combat} side={AI_SIDE} />
        {reader && <ReaderVoice reader={reader} beat={resolving ? beat : null} beatSeq={beatSeq} combat={combat} side={AI_SIDE} />}

        {/* A lesson's hero calls the round's plan, over its own side of the field. */}
        {cueShown && canAct && cueLines && (
          <HeroCallout
            key={`${combat.round}:${cueLines[0].text}`}
            lines={cueLines}
            sideOf={(rosterId) => {
              const slot = combat.active[PLAYER_SIDE].indexOf(combatantIdFor(PLAYER_SIDE, rosterId));
              return slot < 0 ? null : slot === 0 ? 'left' : 'right';
            }}
            nameOf={(rosterId) => allCombatants[combat.combatants[combatantIdFor(PLAYER_SIDE, rosterId)]?.heroId]?.name ?? ''}
          />
        )}

        {/* What a tapped sprite says, for a moment, on the horizon — the band the Pact warning takes when it is due. */}
        {fieldNote && !resolving && (
          <div key={fieldNote.key} className="field-note" role="status" onAnimationEnd={() => setFieldNote(null)}>
            {fieldNote.text}
          </div>
        )}

        {/* The Inkmaster, wordless: drops for the rounds to the next reinforcement, a blot once the ink spreads. Its banners said why. */}
        {!versus && (inkDue !== null || inkRound >= INK_FROM_ROUND) && (
          <div className="ink-mark" aria-label={inkDue !== null ? `Reinforcements in ${inkDue}` : 'The ink spreads'}>
            {inkDue !== null &&
              Array.from({ length: REINFORCE_EVERY }, (_, i) => <span key={i} className={`ink-drop${i < inkDue ? ' is-full' : ''}`} aria-hidden="true" />)}
            {inkRound >= INK_FROM_ROUND && <span className="ink-blot" aria-hidden="true" />}
          </div>
        )}

        {goal && !winner && <GoalClock goal={goal} round={combat.round} />}

        {versus && leadsPending ? (
          // Team preview (docs/versus.md §3.2): the friend's six are in view; only their two leads stay hidden until both are in.
          <div className="team-row enemy vs-their-six">
            {combat.bench[AI_SIDE].map((id) => {
              const hero = allCombatants[combat.combatants[id].heroId];
              return (
                <button key={id} type="button" className="vs-their-hero" onClick={() => setInspecting(id)} aria-label={hero.name}>
                  <HeroPortrait heroId={hero.id} pathId={combat.combatants[id].formPathId} className="vs-their-portrait" />
                  <span className="vs-their-name">{hero.name}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="team-row enemy">
            {renderActiveSlot(AI_SIDE, 0)}
            {renderActiveSlot(AI_SIDE, 1)}
          </div>
        )}

        <div className="battlefield-divider">
          <span className="battlefield-vs">VS</span>
        </div>
        {inspectingFieldEffect && combat.activeFieldEffect && (
          <FieldEffectDetailOverlay active={combat.activeFieldEffect} onClose={() => setInspectingFieldEffect(false)} />
        )}

        {calling && <div className="call-veil" aria-hidden="true" />}
        <div className="team-row ally">
          {renderActiveSlot(PLAYER_SIDE, 0)}
          {renderActiveSlot(PLAYER_SIDE, 1)}
        </div>
        <ParticleLayer beat={resolving ? beat : null} beatSeq={beatSeq} fieldRef={particles} />
        {resolving && beat && <MoveFxLayer key={`move-fx-${beatSeq}`} beat={beat} particles={particles} />}
        {calling && (
          <LeadFormation
            candidates={calling.hand}
            fallen={calling.fallen}
            enemyTypes={calling.enemyTypes}
            picks={calling.leads.map((l) => l.combatantId)}
            onToggle={() => {}}
            onInspect={() => {}}
            leaving
          />
        )}
        {pickingLeads && (
          <LeadFormation
            candidates={playerBench.map(leadPickHero)}
            fallen={playerFallen.map(leadPickHero)}
            enemyTypes={enemyActiveAlive.map((id) => effectiveTypes(allCombatants[combat.combatants[id].heroId], combat.combatants[id]))}
            picks={effectiveLeadPicks}
            guided={guidedLeadIds}
            onToggle={handleToggleLead}
            onInspect={setInspecting}
          />
        )}


        {/* Menu, in the sky's far corner (2026-09-17, per user direction): consulted, not played, so
            it left the console's bottom row to the Bag and stands where a pause key stands. Off the
            field while the round plays out, as the key was — the beats would run on under it. */}
        {!resolving && !winner && (
          <button
            type="button"
            className="field-menu"
            onClick={() => {
              setConfirmingQuit(false);
              setMenuOpen(true);
            }}
            aria-label="Menu"
          >
            <span aria-hidden="true">☰</span>
          </button>
        )}

        {/* The field, set on the arena's bottom edge just above the acting heroes' band. Keyed so an override replays the arrival. */}
        {combat.activeFieldEffect && (
          <span
            key={combat.activeFieldEffect.fieldEffectId}
            className={`field-effect-strip${struckAtEnd && combat.activeFieldEffect.roundsRemaining === 1 ? ' is-midnight' : ''}`}
            style={{ '--field-effect-rgb': getTypeColorRgb(fieldEffects[combat.activeFieldEffect.fieldEffectId]?.flavorType ?? 'Arcane') } as CSSProperties}
            title={`${fieldEffects[combat.activeFieldEffect.fieldEffectId]?.description ?? ''} — tap for details`}
            {...fieldEffectPress}
          >
            <FieldGlyph fieldEffectId={combat.activeFieldEffect.fieldEffectId} className="field-effect-glyph" />
            <span className="field-effect-name">
              {struckAtEnd && combat.activeFieldEffect.roundsRemaining === 1 ? 'Midnight this round' : fieldEffects[combat.activeFieldEffect.fieldEffectId]?.name ?? combat.activeFieldEffect.fieldEffectId}
            </span>
            {struckAtEnd && <span className="field-effect-count" aria-hidden="true">{combat.activeFieldEffect.roundsRemaining}</span>}
            <span className="field-effect-pips" aria-label={`${combat.activeFieldEffect.roundsRemaining} rounds remaining`}>
              {Array.from({ length: FIELD_EFFECT_DURATION_ROUNDS }, (_, i) => (
                <span key={i} className={`field-effect-pip${i < combat.activeFieldEffect!.roundsRemaining ? '' : ' spent'}`} />
              ))}
            </span>
          </span>
        )}
      </div>

      <div className={`action-area${pickingLeads || calling ? ' is-picking-leads' : ''}`} style={consoleStyle}>
        <TurnClock left={clockLeft} total={clockSeconds} className="vs-fight-clock" />
        {resolving && beat && !vsHeld && (
          /* The beat's color sits on the OUTER element: the inner one remounts every beat, and a remounting background cannot cross-fade. */
          <div
            className={`combat-banner${beat.bannerFocusKind ? ` banner-kind-${beat.bannerFocusKind}` : ''}${bannerAction ? ' has-action' : ''}${beat.bannerRoster ? '' : ` is-clash${beat.bannerMove ? ' is-winding' : beat.actionMove ? ' is-landing' : ''}`}`}
            style={beat.bannerAccent ? ({ '--banner-accent': beat.bannerAccent } as CSSProperties) : undefined}
          >
            {bannerAction && (
              /* Keyed on the action, not the beat: it arrives with the declaration and holds while the result lands. */
              <ActionStrip
                key={bannerActionKey}
                name={allCombatants[combat.combatants[bannerAction.casterId].heroId]?.name ?? ''}
                enemy={bannerAction.enemy}
                combatant={combat.combatants[bannerAction.casterId]}
                move={moves[bannerAction.moveId]}
                itemId={bannerAction.itemId}
              />
            )}
            {!beat.bannerRoster && <ClashPanel beat={beat} beatSeq={beatSeq} actionKey={bannerActionKey} combat={combat} playerSide={PLAYER_SIDE} />}
            {beat.bannerRoster && <div className="combat-banner-current" key={beatSeq}>
                {/* The opening beat: the bars open, the leads dash in dark, VS slams down between them and their names follow. */}
                  <span className="opening-bars" aria-hidden="true">
                    <i />
                    <i />
                  </span>
                  <span className={`opening-stage${beat.bannerRoster.length === 1 ? ' is-solo' : ''}`}>
                    {beat.bannerRoster.length > 1 && (
                      <svg className="opening-crack" viewBox="0 0 40 255" preserveAspectRatio="none" aria-hidden="true">
                        <polyline points="24,0 14,40 26,70 12,112 28,150 16,190 25,225 18,255" />
                      </svg>
                    )}
                    {beat.bannerRoster.slice(0, 2).map((entry, i) => (
                      <span
                        key={`${entry.name}:${i}`}
                        className={`opening-foe ${i === 0 ? 'is-left' : 'is-right'}`}
                        style={
                          {
                            // A mono type passes the same color twice, so one gradient rule paints both cases.
                            '--roster-color': entry.colors[0] ?? 'var(--banner-color)',
                            '--roster-color-2': entry.colors[1] ?? entry.colors[0] ?? 'var(--banner-color)',
                          } as CSSProperties
                        }
                      >
                        {entry.heroId && <HeroPortrait heroId={entry.heroId} pathId={entry.pathId} className="opening-foe-figure" />}
                        <span className={`opening-slab${entry.name.length > 9 ? ' is-long' : ''}`}>
                          <span className="opening-slab-name">{entry.name}</span>
                        </span>
                      </span>
                    ))}
                    {beat.bannerRoster.length > 1 && (
                      <>
                        <span className="opening-ring" aria-hidden="true" />
                        <span className="opening-versus" aria-hidden="true">
                          VS
                        </span>
                      </>
                    )}
                    {beat.bannerTag && <span className="opening-tag">{beat.bannerTag}</span>}
                  </span>
                  <span className="opening-flash" aria-hidden="true" />
              {beat.bannerMeta && (
                <span className={`combat-banner-meta${beat.bannerMetaClass ? ` ${beat.bannerMetaClass}` : ''}`}>{beat.bannerMeta}</span>
              )}
            </div>}
            <span className="combat-banner-hint">
              {awaitingEngagementTap
                ? 'tap to begin'
                : autoMode === 'off'
                  ? 'tap ▸ or hold to auto-play ⏵⏵'
                  : 'auto-playing — press the lit key to stop'}
            </span>
          </div>
        )}
        {friendWait && (
          <div className="action-panel target-panel">
            <div className="target-panel-header">
              <span className="target-panel-title">{friendWait}</span>
            </div>
          </div>
        )}
        {!resolving &&
          winner === null &&
          openReplacementSlots.length === 0 &&
          friendWait === null &&
          playerActiveAlive.length > 0 &&
          (() => {
            const id = actingId!;
            const entry = entryFor(playerRun.roster, id);
            const combatant = combat.combatants[id];
            const hero = allCombatants[combatant.heroId];

            // Move chosen, target not yet declared: a bottom-anchored targeting panel in place of the
            // move grid. The gold `.targetable` glow on the battlefield cards still applies in parallel.
            if (selecting && selecting.combatantId === id) {
              const { move } = selecting;
              const spread = isSpreadTarget(selectingMode!);
              return (
                <div className="action-panel target-panel" key={`${id}-targeting`}>
                  <ConsoleCrest
                    state={combat}
                    activeSlots={combat.active[PLAYER_SIDE]}
                    actingId={actingId}
                    combatants={combat.combatants}
                    pending={pending}
                    isComplete={isPendingComplete}
                    label={hero.name}
                    labelRgb={getTypeColorRgb(move.type)}
                  />
                  <div className={`target-reach is-${REACH[selectingMode!]?.side ?? 'foe'}${spread ? ' is-spread' : ''}`} style={{ '--move-type-rgb': getTypeColorRgb(move.type) } as CSSProperties}>
                    <span className="target-reach-move">
                      <ElementGlyph type={move.type} />
                      {move.name}
                    </span>
                    <span className="target-reach-words">{move.id === REST_SET_OFF_ID ? 'Sets off their Runes' : (REACH[selectingMode!]?.words ?? 'Pick a target')}</span>
                  </div>
                  {/* A spread move's whole target row doubles as the confirm control. */}
                  <div
                    className={`target-row${spread ? ' target-row-spread' : ''}${spread && targetableIds.length >= 3 ? ' target-row-compact' : ''}`}
                    onClick={spread ? handleConfirmSpread : undefined}
                    role={spread ? 'button' : undefined}
                    data-sfx={spread ? 'ui.target' : undefined}
                    aria-label={spread ? `Confirm — hits ${spreadTargetLabel(selectingMode!)}` : undefined}
                    style={{ '--move-type-rgb': getTypeColorRgb(move.type), '--targets': targetableIds.length } as CSSProperties}
                  >
                    {spread && (
                      <span className="target-row-spread-label" aria-hidden="true">
                        <span className="target-row-spread-word">{move.id === REST_SET_OFF_ID ? 'Rest!' : REACH[selectingMode!]?.go ?? TARGET_MODE_LABELS[selectingMode!] ?? 'Go'}</span>
                      </span>
                    )}
                    {targetableIds.map((tid) => {
                      const tCombatant = combat.combatants[tid];
                      const mult = effectivenessAgainst(move, tid);
                      return (
                        <CombatantCard
                          key={tid}
                          hero={allCombatants[tCombatant.heroId]}
                          combatant={tCombatant}
                          level={levelFor(tid)}
                          targetable={!spread && targetGuide(tid) !== 'dim'}
                          guide={spread ? undefined : targetGuide(tid)}
                          onSelectTarget={spread ? undefined : () => handleTargetClick(tid)}
                          popups={popups[tid]}
                          effBadge={mult === 1 || !hitsForDamage(move) ? null : { text: effLabel(mult), className: multClass(mult) }}
                          forecast={forecastMove(move, combat, id, tid)}
                          setOff={move.setsOff ? forecastSetOff(move.setsOff, combat, tid) : null}
                        />
                      );
                    })}
                  </div>
                </div>
              );
            }

            // Softlock fallback (CLAUDE.md "Mana & tempo"): Rest replaces an all-unaffordable grid, carrying the explanation the bottom-bar key has no room for.
            const canAffordAnyMove = hasAffordableMoveInFight(combat, id, kitOf(id), moves, allCombatants);
            const maxHp = getMaxHp(hero, combatant);
            const partnerTypes = activePartnerTypes(combat, id, allCombatants) ?? [];
            const casterStats = Object.fromEntries(
              STAT_ORDER.map((stat) => [stat, getEffectiveStat(hero, combatant, stat, statCtx)])
            ) as Record<StatKey, number>;
            const caster: HealCaster = {
              wisdom: casterStats.wisdom,
              types: effectiveTypes(hero, combatant),
              stats: casterStats,
              fieldMult: fieldHealMultiplier(statCtx),
              healPowerBonus: resolveHealForceBonus(combatant, statuses),
            };
            return (
              <div className="action-panel" key={id}>
                <ConsoleCrest
                  state={combat}
                  activeSlots={combat.active[PLAYER_SIDE]}
                  actingId={actingId}
                  combatants={combat.combatants}
                  pending={pending}
                  isComplete={isPendingComplete}
                  label={hero.name}
                />
                {!canAffordAnyMove && (
                  <div className="move-list is-rest-only" key={`${id}-moves`}>
                    <button
                      className={`move-button rest-move${pending[id]?.kind === 'rest' ? ' selected' : ''}`}
                      onClick={() => handleRestClick(id)}
                    >
                      <div className="move-row-top">
                        <span className="rest-move-gem" aria-hidden="true">
                          ☾
                        </span>
                        <span className="move-name">Rest</span>
                      </div>
                      <div className="move-row-effect">
                        <span className="move-effect-text">{restBurst ? "Recovers all Mana, and sets off the foes' Runes" : 'Recovers all Mana, but skips the turn'}</span>
                      </div>
                    </button>
                  </div>
                )}
                {canAffordAnyMove && (
                <div className={`move-list${kitOf(id).length < MOVE_CAP ? ' is-short-kit' : ''}`}>
                  {kitOf(id).map((moveId) => {
                    const move = moveForHero(moves[moveId], hero);
                    const trick = entry.unlockedMoveIds.includes(moveId) ? undefined : entry.unlockedMoveIds.map((kitId) => moves[kitId]).find((m) => m?.metamorphic);
                    const cost = resolveManaCost(combat, id, move, allCombatants);
                    const isSelected =
                      (pending[id]?.kind === 'move' && pending[id]?.moveId === moveId) ||
                      (selecting?.combatantId === id && selecting.move.id === moveId);
                    return (
                      <MoveRow
                        key={moveId}
                        move={withoutCrit(move, combat.fixedRolls)}
                        affordable={combatant.currentMana >= cost}
                        gateUnmet={!hasLegalTarget(move, id) || !isMoveUsable(combat, id, move)}
                        chargeHolder={combatant}
                        restoredCharges={restoredCharges.current[`${id}:${moveId}`] ?? 0}
                        cost={cost}
                        selected={isSelected}
                        forceBonus={resolveElementalForceBonus(combatant, move, statuses)}
                        banked={combatant.damageTakenSinceLastTurn}
                        rolledBasePower={resolveCastBasePower(combat, id, move, combatant.moveBasePowerBonuses)}
                        selfHpCost={
                          move.selfHpCost == null
                            ? 0
                            : move.selfHpCost.mode === 'percentMaxHp'
                              ? Math.round(maxHp * move.selfHpCost.amount)
                              : Math.max(0, combatant.currentHp - move.selfHpCost.amount)
                        }
                        userConditionMet={
                          move.conditionalPower?.requiresLastCharge
                            ? chargesLeft(combatant, move) === 1
                            : move.conditionalPower?.requiresPartnerType
                            ? partnerTypes.includes(move.conditionalPower.requiresPartnerType)
                            : move.conditionalPower?.requiresFieldEffect
                            ? combat.activeFieldEffect?.fieldEffectId === move.conditionalPower.requiresFieldEffect
                            : move.conditionalPower?.requiresUserHpBelow != null
                              ? combatant.currentHp < maxHp * move.conditionalPower.requiresUserHpBelow
                              : !move.conditionalPower?.requiresUserStatus ||
                                hasStatus(combatant, move.conditionalPower.requiresUserStatus)
                        }
                        packBonusActive={
                          move.conditionalStatDeltas != null && partnerTypes.includes(move.conditionalStatDeltas.requiresPartnerType)
                        }
                        liveTargetMode={resolveTargetMode(combat, move)}
                        caster={caster}
                        faceOf={trick}
                        seats={
                          move.kind === 'damage'
                            ? combat.active[AI_SIDE].map((eid) =>
                                eid && !combat.combatants[eid].fainted ? effectivenessAgainst(move, eid) : null
                              )
                            : []
                        }
                        guide={guide ? (guide.kind === 'move' && guide.moveId === moveId ? 'lit' : 'dim') : undefined}
                        onSelect={() => handleMoveClick(id, move)}
                        onInspect={() => setMovePopup({ combatantId: id, move })}
                      />
                    );
                  })}
                </div>
                )}
              </div>
            );
          })()}
      </div>

      {/* Fixed bottom row; buttons stay mounted and disable rather than hide, so the row's height never changes.
          While a target is being chosen Back is the whole row, at the same height. */}
      <div
        className={`bottom-bar${(pickingLeads && !resolving) || calling ? ' bottom-bar-solo' : ''}${resolving ? ' bottom-bar-playback' : ''}`}
        style={consoleStyle}
      >
        {/* While the round plays out there is nothing to command, so the row carries the
            playback speed instead: two latching keys, remembered across fights. */}
        {calling ? null : resolving ? (
          <>
            <button
              className={`bottom-action bottom-action-primary bottom-action-auto${autoMode === 'auto' ? ' engaged' : ''}`}
              aria-pressed={autoMode === 'auto'}
              onClick={() => toggleAutoMode('auto')}
            >
              <span className="bottom-action-glyph" aria-hidden="true">
                <ConsoleGlyph kind="play" />
              </span>
              Auto
            </button>
            <button
              className={`bottom-action bottom-action-primary bottom-action-auto${autoMode === 'fast' ? ' engaged' : ''}`}
              aria-pressed={autoMode === 'fast'}
              onClick={() => toggleAutoMode('fast')}
            >
              <span className="bottom-action-glyph" aria-hidden="true">
                <ConsoleGlyph kind="fast" />
              </span>
              Fast
            </button>
          </>
        ) : pickingLeads ? (
          <LaunchKey key="battle" className="fight-battle" root=".app-shell" shake=".battlefield" holdMs={BATTLE_SEND_OFF_MS} disabled={!leadsReady} onClick={handleConfirmLeads}>
            Battle!
          </LaunchKey>
        ) : showingTargetPanel ? (
          <BigKey className="fight-back" data-sfx="ui.back" disabled={actingId === null} onClick={() => setSelecting(null)}>
            <ConsoleGlyph kind="back" />
            Back
          </BigKey>
        ) : (
          <>
          <button
            className="bottom-action bottom-action-primary bottom-action-back"
            disabled={!(actingId !== null && stepIndex > 0)}
            onClick={() => setActionStep(stepIndex - 1)}
          >
            <span className="bottom-action-glyph" aria-hidden="true">
              <ConsoleGlyph kind="back" />
            </span>
            Back
          </button>
            <>
              <button
                className={`bottom-action bottom-action-primary bottom-action-switch${guide && guide.kind !== 'switch' ? ' is-unguided' : ''}`}
                disabled={!(actingId !== null && playerBench.length > 0 && canSwitchOut(combat, actingId))}
                onClick={() => setSwitchOpen(true)}
              >
                {/* ⇄, not an emoji: an emoji cannot take the key's own color. */}
                <span className="bottom-action-glyph" aria-hidden="true">
                  ⇄
                </span>
                Switch
              </button>
              {/* A one-tap commit, like the out-of-mana Rest row it duplicates. Deliberately not
                  adjacent to Back: the keys either side of it only open panels, so the row's one
                  irreversible key never sits under the thumb that is reaching for undo. Dark at
                  full mana — see actingCanRest. */}
              <button
                className={`bottom-action bottom-action-primary bottom-action-rest${
                  actingId !== null && pending[actingId]?.kind === 'rest' ? ' selected' : ''
                }${guide && guide.kind !== 'rest' ? ' is-unguided' : ''}`}
                disabled={!actingCanRest}
                onClick={() => actingId !== null && handleRestClick(actingId)}
              >
                <span className="bottom-action-glyph" aria-hidden="true">
                  ☾
                </span>
                Rest
                {restBurst && (
                  <span className="rest-burst-mark" style={{ color: statusColor(restBurst.setsOff!.statusId) }} role="img" aria-label="Sets off the foes' Runes">
                    <StatusGlyph statusId={restBurst.setsOff!.statusId} />
                  </span>
                )}
              </button>
            </>
          </>
        )}
      </div>

      {/* Options. Quitting parks the run at its map checkpoint; only abandoning destroys it, so only that one is a two-tap arm/confirm. */}
      {menuOpen && (
        <div className="log-overlay" onClick={() => setMenuOpen(false)}>
          <div className="log-panel options-panel is-gilt-sheet" onClick={(e) => e.stopPropagation()}>
            <h3 className="gilt-dialog-title">Options</h3>
            <div className="options-list">
              {/* The readers close the menu on the way out: both share the .log-overlay scrim, and stacking would leave Options visible behind. */}
              <button
                className="options-item"
                onClick={() => {
                  setMenuOpen(false);
                  setLogOpen(true);
                }}
              >
                <span className="options-item-glyph" aria-hidden="true">
                  <HubGlyph name="reference" />
                </span>
                Battle Log
              </button>
              <button
                className="options-item"
                onClick={() => {
                  setMenuOpen(false);
                  setReferenceOpen(true);
                }}
              >
                <span className="options-item-glyph" aria-hidden="true">
                  <SectionGlyph name="matchups" />
                </span>
                Reference — Types &amp; Statuses
              </button>
              <AudioSettings />
              <button className="options-item" onClick={() => setMenuOpen(false)}>
                <span className="options-item-glyph" aria-hidden="true">
                  ▶
                </span>
                Resume Fight
              </button>
              {onExitToTitle && (
                <button className="options-item" onClick={onExitToTitle}>
                  <span className="options-item-glyph" aria-hidden="true">
                    ⏏
                  </span>
                  {exitLabel}
                </button>
              )}
              {onSaveAndQuit && (
                <button className="options-item" onClick={onSaveAndQuit}>
                  <span className="options-item-glyph" aria-hidden="true">
                    <HubGlyph name="door" />
                  </span>
                  Quit to Title
                </button>
              )}
              {onAbandonRun && (
                <button
                  className={`options-item options-item-danger${confirmingQuit ? ' armed' : ''}`}
                  onClick={() => (confirmingQuit ? onAbandonRun() : setConfirmingQuit(true))}
                >
                  <span className="options-item-glyph" aria-hidden="true">
                    <HubGlyph name={confirmingQuit ? 'warn' : 'discard'} />
                  </span>
                  {confirmingQuit ? 'Tap again to abandon' : 'Abandon Run'}
                </button>
              )}
            </div>
            {onAbandonRun && (
              <p className="options-note">
                {confirmingQuit
                  ? 'This run ends now. Roster, relics and map progress are lost.'
                  : saveTrouble ?? 'The run is saved as it stands. Continue picks this fight up where you left it.'}
              </p>
            )}
          </div>
        </div>
      )}

      {/* A knockout's replacement: the switch panel, with no way to put it off. */}
      {!resolving &&
        winner === null &&
        openReplacementSlots.length > 0 &&
        (() => {
          const slot = openReplacementSlots[0];
          const fallenId = lastInSlot.current[slot];
          const fallen = fallenId ? combat.combatants[fallenId] : undefined;
          if (!fallen) return null;
          return (
            <SwitchInPanel
              key={`${slot}-${replacementBench.join()}`}
              outgoingHero={allCombatants[fallen.heroId]}
              outgoing={fallen}
              typeChart={typeChart}
              moves={moves}
              enemies={enemyEntries()}
              options={benchOptions(() => false, () => false).filter((o) => replacementBench.includes(o.combatantId))}
              onPick={(benchId) => handleForcedReplacement(slot, benchId)}
              onInspect={(benchId) => setInspecting(benchId)}
              guidedId={guidedReplacementId ?? undefined}
            />
          );
        })()}

      {/* Stage two of a switchesUserOut declaration — the same panel as a plain switch, committing a move instead. Dismissing drops the whole move. */}
      {pivoting &&
        (() => {
          const { combatantId, move, declaredTarget } = pivoting;
          const outgoing = combat.combatants[combatantId];
          return (
            <SwitchInPanel
              outgoingHero={allCombatants[outgoing.heroId]}
              outgoing={outgoing}
              typeChart={typeChart}
              moves={moves}
              enemies={enemyEntries()}
              options={benchOptions(
                () => false,
                // Same claim rule as the switch panel, extended to another hero's pivot.
                (benchId) =>
                  Object.entries(pending).some(
                    ([pid, p]) =>
                      pid !== combatantId &&
                      ((p.kind === 'switch' && p.benchedCombatantId === benchId) ||
                        (p.kind === 'move' && p.switchToCombatantId === benchId))
                  )
              )}
              onPick={(benchId) => {
                setPivoting(null);
                commitAction(combatantId, { kind: 'move', moveId: move.id, declaredTarget, switchToCombatantId: benchId });
              }}
              onInspect={(benchId) => setInspecting(benchId)}
              onClose={() => setPivoting(null)}
            />
          );
        })()}

      {switchOpen &&
        actingId &&
        (() => {
          const id = actingId;
          const outgoing = combat.combatants[id];
          return (
            <SwitchInPanel
              outgoingHero={allCombatants[outgoing.heroId]}
              outgoing={outgoing}
              typeChart={typeChart}
              moves={moves}
              enemies={enemyEntries()}
              options={benchOptions(
                (benchId) => pending[id]?.kind === 'switch' && pending[id]?.benchedCombatantId === benchId,
                (benchId) =>
                  Object.entries(pending).some(
                    ([pid, p]) => pid !== id && p.kind === 'switch' && p.benchedCombatantId === benchId
                  )
              )}
              onPick={(benchId) => {
                handleSwitchClick(id, benchId);
                setSwitchOpen(false);
              }}
              onInspect={(benchId) => setInspecting(benchId)}
              onClose={() => setSwitchOpen(false)}
              guidedId={guide?.kind === 'switch' ? guide.benchedCombatantId : undefined}
            />
          );
        })()}

      {movePopup && (
        <MoveDetailOverlay
          move={movePopup.move}
          context={{ combat, attackerId: movePopup.combatantId, defenderIds: enemyActiveAlive }}
          onClose={() => {
            if (anatomyId === movePopup.move.id) setAnatomySeenRound(combat.round);
            setMovePopup(null);
          }}
        />
      )}
      {movePopup && anatomyId === movePopup.move.id && (() => {
        const caster = combat.combatants[movePopup.combatantId];
        const kit = kitOf(movePopup.combatantId).map((id) => moves[id]).filter(Boolean);
        const singles = kit.filter((m) => m.kind === 'damage' && m.target === 'singleEnemy');
        const single = singles.find((m) => m.type === movePopup.move.type) ?? singles[0] ?? movePopup.move;
        return <MoveAnatomy held={movePopup.move} single={single} speakerHeroId={caster.heroId} line={`One long line under the power: ${movePopup.move.name} hits both foes at once.`} />;
      })()}

      {logOpen && (
        <div className="log-overlay" onClick={() => setLogOpen(false)}>
          <div className="log-panel" onClick={(e) => e.stopPropagation()}>
            <div className="log-panel-header">
              <span>Battle Log</span>
              <button className="log-close-button" onClick={() => setLogOpen(false)}>
                ✕
              </button>
            </div>
            <div className="event-log">
              {[...log].reverse().map((l) => (
                <div key={l.key} className={l.className}>
                  {l.text}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {referenceOpen && <ReferenceOverlay onClose={() => setReferenceOpen(false)} />}

      {inspecting &&
        combat.combatants[inspecting] &&
        (() => {
          const combatant = combat.combatants[inspecting];
          const hero = allCombatants[combatant.heroId];
          const roster = combatant.side === PLAYER_SIDE ? playerRun.roster : aiEntries;
          const rosterEntry = roster.find((r) => r.rosterId === rosterIdOf(inspecting)) ?? null;
          return (
            <HeroDetailOverlay
              hero={hero}
              combatant={combatant}
              rosterEntry={rosterEntry}
              equipmentLookup={equipment}
              statCtx={statCtx}
              hideMoves={combatant.side !== PLAYER_SIDE}
              onClose={() => setInspecting(null)}
            />
          );
        })()}

      {bossFalling && fallenGuardian && (
        <BossFall heroId={fallenGuardian.heroId} name={allCombatants[fallenGuardian.heroId]?.name ?? 'The Guardian'} onDone={() => setBossFallDone(true)} />
      )}

      {winner && !resolving && !skipResult && !bossFalling && (
        <FightResultOverlay
          outcome={winner === PLAYER_SIDE ? 'win' : 'loss'}
          /* resolveRound advances the counter past the round it just played. */
          roundsFought={Math.max(1, combat.round - 1)}
          roster={resultRoster}
          fieldedIds={new Set([...playerSquad.activeIds, ...playerSquad.benchIds].filter((id): id is string => id !== null))}
          xpGained={xpGained}
          pagesGained={pagesGained}
          pagesHeld={playerRun.pages}
          levelSeed={levelSeed}
          equipmentReward={equipmentReward}
          gemReward={gemReward}
          hpAfter={hpAfter}
          mvp={mvp}
          onContinue={() => {
            onResolved(winner === PLAYER_SIDE ? 'win' : 'loss', combat, mvp);
          }}
        />
      )}

      {fightTip && tips && <TipOverlay key={fightTip.id} tip={fightTip} onDone={() => tips.onSeen(fightTip.id)} />}
      {storyTip && storyTips && <TipOverlay key={storyTip.id} tip={storyTip} onDone={() => storyTips.onSeen(storyTip.id)} />}
      {talk && !storyTip && <FightTalk key={combat.round} talk={talk} onDone={() => setTalkedRound(combat.round)} />}
      {pickTip && storyTips && <TipOverlay key={pickTip.id} tip={pickTip} onDone={() => storyTips.onSeen(pickTip.id)} />}
      {!pickTip && pickCue?.point && (pickingLeads ? guidedLeadIds : guidedReplacementId) && (
        <GuideHand
          selector={
            pickingLeads
              ? leadsReady
                ? '.fight-battle'
                : '.lead-formation .lead-card.is-guided'
              : '.switch-card.is-guided:not(.is-featured), .switch-send.is-guided .plate-cta'
          }
        />
      )}
      {cueShown && storyCue?.point && guide && !movePopup && (
        <GuideHand
          hold={anatomyId !== null}
          missed={shortTaps}
          selector={
            guide.kind === 'rest'
              ? '.rest-move, .bottom-action-rest'
              : guide.kind === 'switch'
                ? switchOpen
                  ? '.switch-card.is-guided:not(.is-featured), .switch-send.is-guided .plate-cta'
                  : '.bottom-action-switch'
                : !showingTargetPanel
                  ? '.move-list .move-button.is-guided'
                  : guide.kind === 'move' && guide.declaredTarget
                    ? '.target-row .combatant-card.is-guided'
                    : '.target-row.target-row-spread'
          }
        />
      )}
      {pickingLeads && tips && !tips.seenIds.includes('bench') && (
        <TipOverlay key="bench" tip={SCREEN_TIPS.bench} onDone={() => tips.onSeen('bench')} />
      )}
    </>
  );
}
