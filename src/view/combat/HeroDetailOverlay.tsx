import { useState, type CSSProperties, type MouseEvent } from 'react';
import { moves } from '../../data/moves';
import type { HeroDefinition, StatKey } from '../../engine/content';
import type { Combatant, StatContext } from '../../engine/state';
import {
  chargesLeft,
  combatantManaCost,
  effectiveTypes,
  getEffectiveStat,
  getMaxHp,
  getMaxMana,
  moveForHero,
  statModifierCeiling,
  statModifierFloor,
  stageMultiplier,
  STAGE_LIMIT,
} from '../../engine/state';
import type { RosterEntry } from '../../run/state';
import type { EquipmentDefinition } from '../../run/equipment';
import { levelOf } from '../../run/growth';
import { StatGlyph, STAT_COLORS, STAT_LABELS, STAT_ORDER, hpTier, ShieldFill, ShieldLabel } from '../shared/StatBars';
import { HeroPortrait } from '../shared/HeroPortrait';
import { ElementGlyph } from '../shared/elementIcons';
import { TypeBadge } from '../shared/TypeBadge';
import { typeMatchups } from '../shared/TypeMatchups';
import { useTabSwipe } from '../shared/useTabSwipe';
import { stageText } from '../shared/moveKind';
import { shieldHeld } from '../../engine/status/shield';
import { statuses } from '../../data/statuses';
import { EquipmentIcon } from '../shared/EquipmentBox';
import { ItemDetailCard } from '../shared/ItemDossier';
import { MoveButtonReplica, swallowGhostClick } from '../shared/MoveTile';
import { MoveDetailCard } from './MoveDetailOverlay';
import { TabStrip, type TabSpec } from '../shared/TabStrip';
import { getTypeColor } from './typeColors';
import { StatusGlyph, statusColor, statusTint, StatusPips } from '../shared/statusIcons';
import { passives } from '../../data/passives';
import { PassiveGlyph, PassiveStatChips, passiveColor } from '../shared/passiveIcons';
import { PassiveText } from '../shared/PassiveText';
import { innatePassiveIdsFor } from '../../run/innate';
import './fightCard.css';

/** The figures on tiles; HP and Mana are the bars above them. */
const TILE_STATS: readonly StatKey[] = ['attack', 'defense', 'intelligence', 'wisdom', 'speed', 'mpRegen'];

interface Props {
  hero: HeroDefinition;
  combatant: Combatant;
  /** null when the roster has no matching entry (guarded for safety). */
  rosterEntry: RosterEntry | null;
  equipmentLookup: Record<string, EquipmentDefinition>;
  /** Field Effect plus the board a conditional passive reads (state.ts StatContext). */
  statCtx: StatContext;
  /** An enemy's kit is never shown: it is read off the fight as it plays (docs/danger-sense.md). */
  hideMoves?: boolean;
  onClose: () => void;
}

type TabId = 'card' | 'moves';
type PopupRef = { kind: 'move' | 'equipment'; id: string };

function fmtMod(n: number): string {
  if (n === 0) return '—';
  return n > 0 ? `+${n}` : `${n}`;
}

/** "Shield 45" / "Bleed" — boolean statuses carry no number, and a timed one (Burn) its pips instead. */
function fmtStatus(statusId: string, magnitude: number | undefined, duration: number | undefined): string {
  const n = statuses[statusId]?.timed ? undefined : (magnitude ?? duration);
  return n !== undefined ? `${statusId} ${n}` : statusId;
}

/** A hero read mid-fight, either side, as a trading card. An own hero turns to its moves, priced as this fight prices them. */
export function HeroDetailOverlay({ hero, combatant, rosterEntry, equipmentLookup, statCtx, hideMoves, onClose }: Props) {
  // In-fight changes only: what the loadout grants is levels and gear, which a run teaches, and the room is the passives'.
  // A move's stages (docs/stat-stages.md) and the flat changes passives make, as points against what the hero brought.
  const brought = (stat: StatKey) => hero.baseStats[stat] + (combatant.baselineStatModifiers[stat] ?? 0);
  const stageOf = (stat: StatKey) => combatant.statStages?.[stat] ?? 0;
  const flatOf = (stat: StatKey) => combatant.statModifiers[stat] ?? 0;
  const fightModifiers = Object.fromEntries(
    STAT_ORDER.map((stat) => [stat, Math.round(brought(stat) * stageMultiplier(stageOf(stat))) - brought(stat) + flatOf(stat)])
  ) as Record<StatKey, number>;
  const hasModifiers = STAT_ORDER.some((stat) => fightModifiers[stat] !== 0);
  const heldAtFloor = (stat: StatKey) => {
    const floor = statModifierFloor(hero, combatant, stat);
    return stageOf(stat) <= -STAGE_LIMIT || (floor < 0 && flatOf(stat) <= floor);
  };
  const heldAtCeiling = (stat: StatKey) => {
    const ceiling = statModifierCeiling(hero, combatant, stat);
    return stageOf(stat) >= STAGE_LIMIT || (ceiling > 0 && flatOf(stat) >= ceiling);
  };
  const effectiveTotals = Object.fromEntries(
    STAT_ORDER.map((stat) => [stat, getEffectiveStat(hero, combatant, stat, statCtx)])
  ) as Record<StatKey, number>;
  const types = effectiveTypes(hero, combatant);
  // Effective Wisdom (mid-fight buffs and field effect included), not the loadout baseline.
  const healCaster = { wisdom: effectiveTotals.wisdom, types, stats: effectiveTotals };
  const maxHp = getMaxHp(hero, combatant);
  const maxMana = getMaxMana(hero, combatant);
  const hpFraction = maxHp > 0 ? Math.max(0, combatant.currentHp) / maxHp : 0;
  const manaFraction = maxMana > 0 ? Math.min(1, combatant.currentMana / maxMana) : 0;
  const manaOverFraction = maxMana > 0 ? Math.max(0, Math.min(1, (combatant.currentMana - maxMana) / maxMana)) : 0;
  // Hide a duration-shape status once its counter hits 0 (see CombatantCard); a Shield is on the HP bar.
  const visibleStatuses = Object.values(combatant.statuses).filter((s) => (s.duration === undefined || s.duration > 0) && statuses[s.statusId]?.pipeline !== 'shield');
  // The innate leads and says so: it is who the hero is, and everything else was handed out by the run.
  const innateIds = (rosterEntry ? innatePassiveIdsFor(hero, rosterEntry) : hero.passiveIds) ?? [];
  const passiveList = Object.values(combatant.passives)
    .filter((instance) => passives[instance.passiveId])
    .sort((a, b) => Number(innateIds.includes(b.passiveId)) - Number(innateIds.includes(a.passiveId)));
  const moveIds = rosterEntry?.unlockedMoveIds.filter((id) => moves[id]) ?? [];
  const heldItems = rosterEntry?.equipment.flatMap((id) => (equipmentLookup[id] ? [equipmentLookup[id]] : [])) ?? [];

  const [tab, setTab] = useState<TabId>('card');
  const [popup, setPopup] = useState<PopupRef | null>(null);

  const tabs: TabSpec<TabId>[] = [
    { id: 'card', label: 'Card', glyph: 'stats' },
    { id: 'moves', label: 'Moves', glyph: 'moves', count: moveIds.length },
  ];
  const { pageRef, select, pageClass, swipeHandlers } = useTabSwipe(
    tabs.map((t) => t.id),
    tab,
    setTab
  );

  // swallowGhostClick: releasing the hold fires a synthesized click that would otherwise read as a dismiss (MoveTile.tsx).
  const { weak, resist } = typeMatchups(types);
  const showMoves = !hideMoves && moveIds.length > 0;

  function openPopup(next: PopupRef) {
    swallowGhostClick();
    setPopup(next);
  }


  // Any tap but a control closes this overlay alone; with the popup open, just the popup.
  function closeFromBackdrop(e: MouseEvent) {
    e.stopPropagation();
    if (popup) return setPopup(null);
    if (!(e.target instanceof Element) || !e.target.closest('button')) onClose();
  }

  return (
    <div className="detail-overlay is-sheet" onClick={closeFromBackdrop}>
      {/* The hero's innate colour, whatever a form added: the badges carry the pair. */}
      <div className="fight-card is-hero-sheet is-gilt-sheet" style={{ '--hero-color': getTypeColor(hero.types[0]) } as CSSProperties}>
        <div className="fight-card-art">
          {rosterEntry && <span className="fight-card-level">Lv {levelOf(rosterEntry)}</span>}
          <span className="fight-card-types">
            {types.map((t) => (
              <span key={t} className="fight-card-type" style={{ background: getTypeColor(t) }}>
                <ElementGlyph type={t} />
                {t}
              </span>
            ))}
          </span>
          <HeroPortrait heroId={hero.id} pathId={combatant.formPathId} className="fight-card-sprite" />
        </div>
        <h3 className="fight-card-name">{hero.name}</h3>

        <div className="fight-card-bars">
          <div className="fight-card-bar" aria-label="HP">
            <div className={`bar-fill ${hpTier(hpFraction)}`} style={{ width: `${hpFraction * 100}%` }} />
            <ShieldFill currentHp={combatant.currentHp} maxHp={maxHp} shield={shieldHeld(combatant, statuses)} />
            <span className="fight-card-bar-text">
              <StatGlyph stat="hp" tone="inherit" />
              {Math.max(0, combatant.currentHp)}
              <small>/{maxHp}</small>
              <ShieldLabel shield={shieldHeld(combatant, statuses)} />
            </span>
          </div>
          <div className="fight-card-bar" aria-label="Mana">
            <div className="bar-fill mana" style={{ width: `${manaFraction * 100}%` }} />
            {manaOverFraction > 0 && <div className="bar-fill mana-over" style={{ width: `${manaOverFraction * 100}%` }} />}
            <span className="fight-card-bar-text">
              <StatGlyph stat="manaPool" tone="inherit" />
              {combatant.currentMana}
              <small>/{maxMana}</small>
            </span>
          </div>
        </div>

        <div key={tab} ref={pageRef} className={`fight-card-page${pageClass}`} role={showMoves ? 'tabpanel' : undefined} {...(showMoves ? swipeHandlers : {})}>
          {/* Both sides are laid out, so turning the card never changes its height. */}
          <div className={`fight-card-side${tab === 'card' ? '' : ' is-turned'}`}>
            {(hasModifiers || visibleStatuses.length > 0) && (
              <div className="fight-card-chips">
                {STAT_ORDER.filter((stat) => fightModifiers[stat] !== 0).map((stat) => (
                  <span
                    key={stat}
                    className={`fight-card-chip ${fightModifiers[stat] > 0 ? 'is-up' : 'is-down'}${heldAtFloor(stat) || heldAtCeiling(stat) ? ' stat-held' : ''}`}
                  >
                    <StatGlyph stat={stat} tone="inherit" />
                    {stageOf(stat) !== 0 ? stageText(stat, stageOf(stat)) : STAT_LABELS[stat]}
                    {flatOf(stat) !== 0 ? ` ${fmtMod(flatOf(stat))}` : ''}
                  </span>
                ))}
                {visibleStatuses.map((s) => (
                  <span key={s.statusId} className="fight-card-chip" style={{ '--chip': statusColor(s.statusId) } as CSSProperties}>
                    <StatusGlyph statusId={s.statusId} />
                    {fmtStatus(s.statusId, s.magnitude, s.duration)}
                    <StatusPips instance={s} />
                  </span>
                ))}
              </div>
            )}

            <div className="fight-card-stats">
              {TILE_STATS.map((stat) => (
                <span key={stat} className="fight-card-stat" style={{ '--stat': STAT_COLORS[stat] } as CSSProperties}>
                  <StatGlyph stat={stat} tone="inherit" />
                  <b className={fightModifiers[stat] > 0 ? 'is-up' : fightModifiers[stat] < 0 ? 'is-down' : undefined}>{effectiveTotals[stat]}</b>
                  <small>{stat === 'mpRegen' ? 'REGEN' : STAT_LABELS[stat]}</small>
                </span>
              ))}
            </div>

            <div className="fight-card-matchups">
              <Matchups label="Weak" tone="bad" groups={weak} />
              <Matchups label="Resists" tone="good" groups={resist} />
            </div>

            {passiveList.map(({ passiveId, stacks }) => (
              <div key={passiveId} className="fight-card-row" style={{ '--tile': passiveColor(passiveId) } as CSSProperties}>
                <span className="fight-card-tile">
                  <PassiveGlyph passiveId={passiveId} />
                </span>
                <span className="fight-card-row-body">
                  <b>
                    {passives[passiveId].name}
                    {stacks > 1 && <small> ×{stacks}</small>}
                  </b>
                  <span className="fight-card-row-text">
                    <PassiveText passive={passives[passiveId]} />
                  </span>
                  <PassiveStatChips def={passives[passiveId]} />
                </span>
              </div>
            ))}

            {heldItems.map((item) => (
              <button key={item.id} type="button" className="fight-card-row is-item" onClick={() => openPopup({ kind: 'equipment', id: item.id })}>
                <EquipmentIcon item={item} className="fight-card-item" />
                <span className="fight-card-row-body">
                  <b>{item.name}</b>
                </span>
              </button>
            ))}
          </div>
          {showMoves && (
            <div className={`fight-card-side${tab === 'moves' ? '' : ' is-turned'}`}>
              <div className="tab-move-list">
                {moveIds.map((id) => {
                  // Priced as the fight prices it: the ledger applied, and dim where the pool can't pay.
                  const move = moveForHero(moves[id], hero);
                  const cost = combatantManaCost(move, combatant);
                  return (
                    <MoveButtonReplica
                      key={id}
                      move={cost === move.manaCost ? move : { ...move, manaCost: cost }}
                      unusable={combatant.currentMana < cost || chargesLeft(combatant, move) === 0}
                      caster={healCaster}
                      chargeHolder={combatant}
                      onClick={() => openPopup({ kind: 'move', id })}
                    />
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {showMoves && <TabStrip tabs={tabs} active={tab} onSelect={select} />}
      </div>
      <div className="fight-card-hint">Tap anywhere to close</div>

      {popup && (
        <div
          className="log-overlay"
          onClick={(e) => {
            e.stopPropagation();
            setPopup(null);
          }}
        >
          <div className="log-panel move-popup-panel">
            {popup.kind === 'move' ? (
              // Priced by the fight here too, so the dossier agrees with the row that opened it.
              moves[popup.id] ? (
                <MoveDetailCard
                  move={{ ...moveForHero(moves[popup.id], hero), manaCost: combatantManaCost(moves[popup.id], combatant) }}
                  caster={healCaster}
                />
              ) : null
            ) : equipmentLookup[popup.id] ? (
              <ItemDetailCard item={equipmentLookup[popup.id]} />
            ) : null}
            <div className="move-popup-hint">Tap anywhere to close</div>
          </div>
        </div>
      )}
    </div>
  );
}

function Matchups({ label, tone, groups }: { label: string; tone: 'bad' | 'good'; groups: ReturnType<typeof typeMatchups>['weak'] }) {
  return (
    <div className={`fight-card-matchup is-${tone}`}>
      <b>{label}</b>
      {groups.length === 0 && <span className="fight-card-none">None</span>}
      {groups.map((group) => (
        <span key={group.mult} className="fight-card-matchup-group">
          {(group.mult >= 4 || group.mult <= 0.25) && <small>{group.mult >= 4 ? '4×' : '¼×'}</small>}
          {group.types.map((type) => (
            <TypeBadge key={type} type={type} iconOnly />
          ))}
        </span>
      ))}
    </div>
  );
}
