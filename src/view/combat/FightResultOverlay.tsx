import { createContext, useContext, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { playSfx } from '../../audio/sfx';
import { rosterHeroes } from '../../data/content';
import type { EquipmentDefinition } from '../../run/equipment';
import { MAX_LEVEL, MAX_XP, fightXpFor, levelForXp, levelOf, previewLevelUp, xpForLevel, xpProgress } from '../../run/growth';
import { formIdFor } from '../../run/progression';
import { LevelUpList } from '../run/LevelUpList';
import { overlayHost } from '../shared/overlayHost';
import { WoundBar } from '../shared/WoundBar';
import type { RosterEntry } from '../../run/state';
import type { MvpColumn, MvpPick } from '../../run/mvp';
import { ItemPiece, RARITY_COLOR_VARS, RARITY_LABELS } from '../shared/EquipmentBox';
import { EquipChoiceCard } from '../run/EquipChoiceCard';
import { ItemDetailOverlay } from '../shared/ItemDossier';
import { HeroPortrait } from '../shared/HeroPortrait';
import { PlateButton } from '../shared/PlateButton';
import { NODE_TINT_GOLD, NodeMotes } from '../shared/NodeStage';
import { prefersReducedMotion } from '../shared/reducedMotion';
import { playXpBar, xpBarSegments, xpBarTickTimes, xpBarTotalMs } from '../shared/xpBar';
import { getTypeColor } from './typeColors';
import { gemAmount, type Gem } from '../../run/gems';
import './fightResult.css';
import { GemIcon, GEM_STONES } from '../shared/GemIcon';

/** A loss wears the enemy's red; a win, the run's gold — the Location's own tint stays on the field behind. */
const TINT_LOSS = '217, 83, 79';

/** The strike lands and is read before anything under it moves. */
const TITLE_HOLD_MS = 480;
/** A wave down the row rather than six bars in lockstep — small enough that they still read as ONE grant. */
const HERO_STAGGER_MS = 35;
const CAPTION_LEAD_MS = 60;
const LEDGER_LEAD_MS = 200;
const LEDGER_STAGGER_MS = 150;
const CTA_LEAD_MS = 180;
/** One piece of the loot pile after the last: long enough that each twinkle is heard on its own. */
const LOOT_STAGGER_MS = 190;
/** The MVP banner unfurls and its burst stamps on before anything under it lands. */
const MVP_HOLD_MS = 520;

/** One Page turned a beat, the count read one at a time. */
const PAGE_TICK_MS = 260;
const PAGES_LEAD_MS = 120;

const STAGE_TITLE = 0;
const STAGE_FILL = 1;
const STAGE_CAPTION = 2;
const STAGE_PAGES = 3;
const STAGE_LEDGER = 4;

const NO_GEMS: readonly Gem[] = [];

/** Whether the whole sequence has landed, played out or tapped through — read by the loot pile. */
const LandedContext = createContext(false);

export interface FightResultProps {
  outcome: 'win' | 'loss';
  roundsFought: number;
  /** The whole roster, in roster order — the same order the level-up report will list it in. */
  roster: readonly RosterEntry[];
  /** Roster ids that took the field. The rest are the reserve, and level all the same. */
  fieldedIds: ReadonlySet<string>;
  /** XP this win pays every roster hero. How many levels that is, is each hero's own (run/growth.ts). */
  xpGained: number;
  /** Pages this win pays (run/pages.ts). */
  pagesGained?: number;
  /** Pages held before this win, where the count starts. */
  pagesHeld?: number;
  /**
   * The seed the level roll will use (run/growth.ts applySeededEncounterLevels). With it the
   * stat gains are read here, a tap away, and no separate report screen follows the fight.
   */
  levelSeed?: number;
  /** The fight's item drop, laid out on the who-screen that follows. */
  equipmentReward: EquipmentDefinition | null;
  /** The fight's Gem drop (run/gems.ts rollGemDrop), placed on the who-screen that follows. */
  gemReward?: readonly Gem[];
  /**
   * Where each roster hero's HP stands going into the next node (run/wounds.ts) — the fielded
   * read off the fight's end, the reserve off what they were already carrying. Omit (a fight
   * outside a run) and no bar is drawn.
   */
  hpAfter?: ReadonlyMap<string, { hp: number; maxHp: number }>;
  /** The fight's MVP (run/mvp.ts) and the bonus XP it takes. Null when nobody qualified. */
  mvp?: MvpPick | null;
  onContinue: () => void;
}

/**
 * The fight's result, over the dimmed field. A sequence rather than a card: the strike, then
 * the roster's bars filling once per level — the whole level report at a glance, with every
 * stat's roll a tap away on Stat gains (2026-09-30, per user direction: the report used to be a
 * screen of its own after this one) — then the ledger, then the way out. Every beat is timed, and a tap anywhere lands all of them: this
 * plays after every won fight, so waiting it out must never be the only way through.
 *
 * Nothing here is boxed but the item chit and the Stat gains button, the two things that can be
 * tapped for more (docs/visual-language.md, "a rectangle means you can act on this").
 */
export function FightResultOverlay({
  outcome,
  roundsFought,
  roster,
  fieldedIds,
  xpGained,
  pagesGained = 0,
  pagesHeld = 0,
  levelSeed,
  equipmentReward,
  gemReward = NO_GEMS,
  hpAfter,
  mvp = null,
  onContinue,
}: FightResultProps) {
  const won = outcome === 'win';
  const showParty = won && xpGained > 0 && roster.length > 0;
  // The same XP lands a different number of levels on each hero — a hero behind par climbs
  // further, one part-way to a level tops out sooner — so the bar count is per hero and the
  // caption reads the spread. The longest bar sets the clock.
  const xpFor = (entry: RosterEntry) => fightXpFor(xpGained, entry.rosterId, mvp?.rosterId);
  const fillsByHero = roster.map((entry) => levelsCrossed(entry, xpFor(entry)));
  const mostFills = Math.max(0, ...fillsByHero);
  const barsByHero = roster.map((entry) => xpBarSegments(entry.xp, entry.xp + xpFor(entry)));
  const levelReport = useMemo(
    () => (levelSeed === undefined || mostFills === 0 ? null : roster.map((entry) => previewLevelUp(entry, rosterHeroes[entry.heroId], xpFor(entry), levelSeed))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [levelSeed, xpGained, mvp]
  );
  const [showingGains, setShowingGains] = useState(false);
  const longestBar = barsByHero.reduce((best, bar) => (xpBarTotalMs(bar) > xpBarTotalMs(best) ? bar : best), barsByHero[0] ?? []);

  const ledger = useMemo(() => {
    const rows: { key: string; render: (shown: boolean) => ReactNode; holdMs?: number }[] = [];
    if (!won) return rows;
    const mvpEntry = mvp ? roster.find((entry) => entry.rosterId === mvp.rosterId) : undefined;
    if (mvp && mvpEntry) rows.push({ key: 'mvp', render: () => <MvpBanner heroId={mvpEntry.heroId} pathId={formIdFor(mvpEntry)} pick={mvp} bonusXp={fightXpFor(xpGained, mvp.rosterId, mvp.rosterId) - xpGained} />, holdMs: MVP_HOLD_MS });
    const loot = lootPieces(equipmentReward, gemReward, () => setInspecting(true));
    if (loot.length > 0) rows.push({ key: 'loot', render: (shown) => <LootPile pieces={loot} shown={shown} />, holdMs: loot.length * LOOT_STAGGER_MS });
    return rows;
  }, [won, equipmentReward, gemReward, mvp, xpGained]);

  const stageDone = STAGE_LEDGER + ledger.length;
  /** The stage the MVP banner lands on, and its crown with it. */
  const mvpStage = STAGE_LEDGER + ledger.findIndex((row) => row.key === 'mvp') + 1;
  const [stage, setStage] = useState(() => (prefersReducedMotion() ? stageDone : STAGE_TITLE));
  const landed = stage >= stageDone;
  // Held here and drawn at the root: a ledger row is mid-animation on transform, which would
  // pin the popup's fixed scrim to the row instead of the screen.
  const [inspecting, setInspecting] = useState(false);

  useEffect(() => {
    playSfx(won ? 'victory' : 'defeat');
    if (prefersReducedMotion() || !won) {
      setStage(stageDone);
      return;
    }
    const timers: number[] = [];
    const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms));

    let t = TITLE_HOLD_MS;
    if (showParty) {
      at(t, () => setStage((s) => Math.max(s, STAGE_FILL)));
      // One pip a level for the whole roster, not one a hero: six bars landing together is one
      // event, and six pips inside 45ms is a machine. Timed off the longest bar; a hero on a
      // different footing ticks a beat off it, silently.
      xpBarTickTimes(longestBar).forEach((tick, level) => {
        at(t + tick, () => playSfx('xp.orb', { pitch: 1 + level * 0.12 }));
      });
      t += xpBarTotalMs(longestBar) + HERO_STAGGER_MS * (roster.length - 1) + CAPTION_LEAD_MS;
      at(t, () => setStage((s) => Math.max(s, STAGE_CAPTION)));
    }
    if (won && pagesGained > 0) {
      t += PAGES_LEAD_MS;
      at(t, () => setStage((s) => Math.max(s, STAGE_PAGES)));
      t += PAGE_TICK_MS * pagesGained;
    }
    t += LEDGER_LEAD_MS;
    ledger.forEach((row, i) => {
      at(t, () => setStage((s) => Math.max(s, STAGE_LEDGER + i + 1)));
      t += LEDGER_STAGGER_MS + (row.holdMs ?? 0);
    });
    t += CTA_LEAD_MS;
    at(t, () => setStage(stageDone));
    return () => timers.forEach(window.clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const member = (entry: RosterEntry, i: number, variant: 'riser' | 'mini') => (
    <PartyMember
      key={entry.rosterId}
      entry={entry}
      index={i}
      variant={variant}
      xp={xpFor(entry)}
      fielded={fieldedIds.has(entry.rosterId)}
      filling={stage >= STAGE_FILL && !landed && stage < STAGE_CAPTION}
      landed={landed || stage >= STAGE_CAPTION}
      hpAfter={hpAfter?.get(entry.rosterId)}
      crowned={mvp?.rosterId === entry.rosterId && (landed || stage >= mvpStage)}
    />
  );

  return (
    <div
      className={`fight-result ${won ? 'is-win' : 'is-loss'}${landed ? ' is-landed' : ''}`}
      style={{ '--node-rgb': won ? NODE_TINT_GOLD : TINT_LOSS } as CSSProperties}
      onClick={() => setStage(stageDone)}
    >
      <div className="fight-result-veil" aria-hidden="true" />
      {won && <NodeMotes count={10} />}

      <div className="fight-result-body">
        <header className="fight-result-banner">
          {won && <span className="fight-result-flash" aria-hidden="true" />}
          {won && <span className="fight-result-rays" aria-hidden="true" />}
          <h2 className="fight-result-title" data-text={won ? 'Victory!' : 'Defeat'}>
            <span className="fight-result-title-glow" aria-hidden="true">
              {won ? 'Victory!' : 'Defeat'}
            </span>
            {won ? 'Victory!' : 'Defeat'}
          </h2>
          <span className="fight-result-sub">
            {won ? 'Won' : 'Fell'} in {roundsFought} {roundsFought === 1 ? 'round' : 'rounds'}
          </span>
        </header>

        {showParty && (
          <section className={`fight-result-party${stage >= STAGE_FILL ? ' is-filling' : ''}${mostFills > 0 ? ' has-risers' : ''}`}>
            {mostFills > 0 && (
              <div className="fight-result-risers" style={riserGrid(fillsByHero.filter((n) => n > 0).length)}>
                {roster.map((entry, i) => fillsByHero[i] > 0 && member(entry, i, 'riser'))}
              </div>
            )}
            {fillsByHero.some((n) => n === 0) && (
              <div className={`fight-result-party-row${mostFills > 0 ? ' is-strip' : ''}`} style={{ '--party-size': fillsByHero.filter((n) => n === 0).length } as CSSProperties}>
                {roster.map((entry, i) => fillsByHero[i] === 0 && member(entry, i, 'mini'))}
              </div>
            )}
            <div className="fight-result-captions">
              <span className={`fight-result-xp-chip${stage >= STAGE_FILL ? ' is-shown' : ''}`}>
                <i aria-hidden="true">XP</i>+{xpGained}
              </span>
              {levelReport && (
                <button
                  type="button"
                  className={`fight-result-gains-button${stage >= STAGE_CAPTION ? ' is-shown' : ''}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setStage(stageDone);
                    setShowingGains(true);
                  }}
                >
                  Stat gains
                </button>
              )}
            </div>
          </section>
        )}

        {won && pagesGained > 0 && <PagesCount from={pagesHeld} gain={pagesGained} running={stage >= STAGE_PAGES} landed={landed} />}

        {/* The MVP stands on its own, a banner rather than a line of the ledger: it is a person, not a payout. */}
        {ledger.map((row, i) =>
          row.key === 'mvp' ? (
            <div key={row.key} className={`fight-result-mvp-slot${stage >= STAGE_LEDGER + i + 1 ? ' is-shown' : ''}`}>
              {row.render(stage >= STAGE_LEDGER + i + 1)}
            </div>
          ) : null
        )}

        {ledger.some((row) => row.key !== 'mvp') && (
          <LandedContext.Provider value={landed}>
          <section className="fight-result-ledger">
            {ledger.map((row, i) => {
              if (row.key === 'mvp') return null;
              const shown = stage >= STAGE_LEDGER + i + 1;
              return (
                <div key={row.key} className={`fight-result-ledger-slot is-${row.key}${shown ? ' is-shown' : ''}`}>
                  {row.render(shown)}
                </div>
              );
            })}
          </section>
          </LandedContext.Provider>
        )}
      </div>

      <PlateButton
        className={`fight-result-cta${landed ? ' is-lit' : ''}`}
        onClick={(e) => {
          e.stopPropagation();
          onContinue();
        }}
      >
        Continue
      </PlateButton>

      {inspecting && <ItemDetailOverlay item={equipmentReward} onClose={() => setInspecting(false)} />}
      {showingGains && levelReport && <StatGainsSheet report={levelReport} roster={roster} onClose={() => setShowingGains(false)} />}
    </div>
  );
}

/** Every hero's rolls, cell by cell — the full level report, read on request rather than as a screen of its own. */
function StatGainsSheet({ report, roster, onClose }: { report: ReturnType<typeof previewLevelUp>[]; roster: readonly RosterEntry[]; onClose: () => void }) {
  function closeAndStop(e: { stopPropagation: () => void }) {
    e.stopPropagation();
    onClose();
  }
  return createPortal(
    <div className="detail-overlay" onClick={closeAndStop}>
      <div className="detail-panel level-gains-panel" onClick={closeAndStop}>
        <h3 className="level-gains-title">Stat gains</h3>
        <LevelUpList report={report} gains formFor={(rosterId) => { const entry = roster.find((r) => r.rosterId === rosterId); return entry ? formIdFor(entry) : null; }} />
        <div className="detail-close-hint">Tap anywhere to close</div>
      </div>
    </div>,
    overlayHost()
  );
}

interface MemberProps {
  entry: RosterEntry;
  index: number;
  /** A riser levelled and comes forward; a mini did not and stands in the strip. */
  variant: 'riser' | 'mini';
  xp: number;
  fielded: boolean;
  /** The bar is running its fills. */
  filling: boolean;
  /** Everything this hero gains is on screen, whether it animated there or was tapped there. */
  landed: boolean;
  hpAfter?: { hp: number; maxHp: number };
  /** The fight's MVP, its crown landed. */
  crowned?: boolean;
}

/** Three risers a row at full size; four sit two by two, and five or six come down a size. */
function riserGrid(count: number): CSSProperties {
  return { '--riser-cols': count === 4 ? 2 : Math.min(count, 3), '--riser-size': count <= 4 ? '96px' : '82px' } as CSSProperties;
}

/** Levels `xp` more would cross for this hero — zero at the cap. */
function levelsCrossed(entry: RosterEntry, xp: number): number {
  return levelForXp(Math.min(MAX_XP, entry.xp + xp)) - levelOf(entry);
}

/**
 * One hero: the figure, its level, and the bar under it. The bar starts wherever this hero's XP
 * already stood in its level and sweeps to wherever the grant leaves it — through the top once
 * a level, ticking the badge on exactly the frame it does (shared/xpBar.ts). A grant that lands
 * no level still moves the bar; that partial IS the information.
 */
function PartyMember({ entry, index, variant, xp, fielded, filling, landed, hpAfter, crowned = false }: MemberProps) {
  const definition = rosterHeroes[entry.heroId];
  const [fills, setFills] = useState(0);
  const fillRef = useRef<HTMLElement>(null);
  const segments = useMemo(() => xpBarSegments(entry.xp, entry.xp + xp), [entry.xp, xp]);

  useEffect(() => {
    const fill = fillRef.current;
    if (!filling || landed || !fill || segments.length === 0) return;
    return playXpBar(fill, segments, index * HERO_STAGGER_MS, (n) => setFills(n));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filling, landed]);

  // Tapped through: whatever was mid-sweep gives way to the resting width.
  useEffect(() => {
    if (landed) fillRef.current?.getAnimations().forEach((a) => a.cancel());
  }, [landed]);

  if (!definition) return null;

  const fromLevel = levelOf(entry);
  const toXp = Math.min(MAX_XP, entry.xp + xp);
  const fillsToRun = levelsCrossed(entry, xp);
  const toLevel = fromLevel + fillsToRun;
  const capped = fromLevel >= MAX_LEVEL;
  const shownFills = landed ? fillsToRun : Math.min(fills, fillsToRun);
  const shownLevel = fromLevel + shownFills;
  const restingWidth = landed || segments.length === 0 ? xpProgress(toXp) : xpProgress(entry.xp);
  const nextCost = toLevel >= MAX_LEVEL ? null : xpForLevel(toLevel + 1);

  const riser = variant === 'riser';
  return (
    <div
      className={`fight-result-hero is-${variant}${crowned ? ' is-mvp' : ''}${fielded ? '' : ' is-reserve'}${hpAfter && hpAfter.hp <= 0 ? ' is-down' : ''}${capped ? ' is-capped' : ''}${landed || capped ? ' is-done' : ''}`}
      style={
        {
          '--plate-color': getTypeColor(definition.types[0]),
          '--hero-delay': `${index * HERO_STAGGER_MS}ms`,
        } as CSSProperties
      }
      title={`${definition.name} — Level ${fromLevel}${capped ? ' (max)' : ` → ${toLevel}`}${nextCost ? ` · ${toXp} / ${nextCost} XP` : ''}`}
    >
      {riser && shownFills > 0 && (
        <span key="ribbon" className="fight-result-riser-ribbon">
          Level up
        </span>
      )}
      <div className="fight-result-figure">
        {shownFills > 0 && !landed && <span key={shownFills} className="fight-result-figure-bloom" aria-hidden="true" />}
        <HeroPortrait heroId={definition.id} pathId={formIdFor(entry)} className="fight-result-portrait" />
        {crowned && <span className="fight-result-crown" aria-label="MVP" />}
        {/* What the fight left, on the figure: HP carries to the next node (run/wounds.ts). */}
        {hpAfter && <WoundBar hp={hpAfter.hp} maxHp={hpAfter.maxHp} className="fight-result-hp" />}
      </div>

      {riser && <span className="fight-result-riser-name">{definition.name}</span>}

      {riser ? (
        <span className="fight-result-riser-lv">
          {shownFills > 0 ? (
            <>
              <span className="fight-result-riser-from">{fromLevel}</span>
              <span className="fight-result-riser-arrow" aria-hidden="true">›</span>
              <span key={shownFills} className="fight-result-riser-to">
                {shownLevel}
              </span>
            </>
          ) : (
            <span className="fight-result-riser-from">Lv {fromLevel}</span>
          )}
        </span>
      ) : (
        <span className="fight-result-lv">
          {capped ? (
            <span className="fight-result-lv-max">Max</span>
          ) : (
            <>
              <span className="fight-result-lv-word">Lv</span>
              <span className="fight-result-lv-num">{shownLevel}</span>
            </>
          )}
        </span>
      )}

      <span className="fight-result-xp" aria-hidden="true">
        <i ref={fillRef} className="fight-result-xp-fill" style={{ width: `${restingWidth * 100}%` }} />
      </span>

    </div>
  );
}

/**
 * The Pages this win pays, counted onto what was held one Page at a time, a page turned for each
 * (run/pages.ts). Tapped through, it lands on the total.
 */
function PagesCount({ from, gain, running, landed }: { from: number; gain: number; running: boolean; landed: boolean }) {
  const [turned, setTurned] = useState(0);
  useEffect(() => {
    if (!running || landed) return;
    const timers: number[] = [];
    for (let i = 1; i <= gain; i++) {
      timers.push(
        window.setTimeout(() => {
          setTurned(i);
          playSfx('card.flip', { pitch: 1 + i * 0.08 });
        }, (i - 1) * PAGE_TICK_MS)
      );
    }
    return () => timers.forEach(window.clearTimeout);
  }, [running, landed, gain]);
  const shown = landed ? gain : turned;
  return (
    <section className={`fight-result-pages${running || landed ? ' is-shown' : ''}`}>
      <span className="fight-result-pages-stack" aria-hidden="true">
        <i />
        <i />
        <i key={shown} className={shown > 0 && !landed ? 'is-turning' : ''} />
      </span>
      <span className="fight-result-pages-count">
        <span key={shown} className={`fight-result-pages-total${shown > 0 && !landed ? ' is-ticked' : ''}`}>
          {from + shown}
        </span>
        <span className="fight-result-pages-word">Pages</span>
      </span>
      <span className={`fight-result-pages-gain${shown > 0 ? ' is-shown' : ''}`}>+{gain}</span>
    </section>
  );
}

/** The role the MVP was named for — a title, never the share behind it (run/mvp.ts keeps the number). */
const MVP_TITLES: Record<MvpColumn, string> = {
  damage: 'Striker',
  finishes: 'Finisher',
  support: 'Lifeline',
  anchor: 'Anchor',
  control: 'Tactician',
};

/**
 * The fight's MVP, as a moment rather than a ledger line: a rosette with the hero in it, a gold
 * ribbon unfurling with the title it earned, and the bonus XP stamped on as a burst. The same hero
 * wears a crown on its card above, so the banner and the party read as one.
 */
function MvpBanner({ heroId, pathId, pick, bonusXp }: { heroId: string; pathId: string | null; pick: MvpPick; bonusXp: number }) {
  const hero = rosterHeroes[heroId];
  const name = hero?.name ?? heroId;
  return (
    <div className="fight-result-mvp" style={{ '--mvp-type': getTypeColor(hero?.types[0] ?? 'Light') } as CSSProperties}>
      <span className="fr-mvp-ribbon">
        <span className="fr-mvp-word">MVP</span>
        <span className="fr-mvp-who">
          {name} <span className="fr-mvp-dot" aria-hidden="true">·</span> <b>{MVP_TITLES[pick.column]}</b>
        </span>
      </span>
      <span className="fr-mvp-rosette" aria-hidden="true">
        <i className="fr-mvp-tail" />
        <i className="fr-mvp-tail is-right" />
        <span className="fr-mvp-disc">
          <HeroPortrait heroId={heroId} pathId={pathId} className="fr-mvp-portrait" />
        </span>
      </span>
      <span className="fr-mvp-burst">
        <b>+{bonusXp}</b>
        <small>XP</small>
      </span>
    </div>
  );
}

const GEM_STAT_SHORT: Record<Gem['stat'], string> = { hp: 'HP', manaPool: 'Mana', attack: 'Atk', defense: 'Def', intelligence: 'Int', wisdom: 'Wis', speed: 'Spd' };

const BURST_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

interface LootPiece {
  key: string;
  /** The glow behind the piece and the burst it pops with. */
  color: string;
  art: ReactNode;
  label: string;
  sub?: string;
  /** The item opens its readout; nothing else here does. */
  onInspect?: () => void;
  /** The dropped piece, drawn as the showcase card above the rest of the haul. */
  item?: EquipmentDefinition;
}

/** What the fight dropped, as things rather than lines: the piece of gear, each Gem. */
function lootPieces(
  item: EquipmentDefinition | null,
  gems: readonly Gem[],
  onInspectItem: () => void
): LootPiece[] {
  const pieces: LootPiece[] = [];
  if (item) {
    pieces.push({
      key: 'item',
      color: RARITY_COLOR_VARS[item.rarity],
      art: <ItemPiece item={item} />,
      label: item.name,
      sub: RARITY_LABELS[item.rarity],
      onInspect: onInspectItem,
      item,
    });
  }
  gems.forEach((gem, i) =>
    pieces.push({
      key: `gem-${i}`,
      color: GEM_STONES[gem.stat].tones[1],
      art: <GemIcon stat={gem.stat} size={40} live large={gem.points >= 10} />,
      label: `+${gemAmount(gem)} ${GEM_STAT_SHORT[gem.stat]}`,
      sub: GEM_STONES[gem.stat].name,
    })
  );
  return pieces;
}

/**
 * The drops, spilled out one after another — each popping up with a burst and a twinkle, the pitch
 * climbing as the pile grows. A tap through the overlay lands the rest at once, silently.
 */
function LootPile({ pieces, shown }: { pieces: LootPiece[]; shown: boolean }) {
  const [popped, setPopped] = useState(() => (prefersReducedMotion() ? pieces.length : 0));
  const landed = useContext(LandedContext);

  useEffect(() => {
    if (!shown) return;
    if (landed || prefersReducedMotion()) {
      setPopped(pieces.length);
      return;
    }
    const timers = pieces.map((_, i) =>
      window.setTimeout(() => {
        setPopped((n) => Math.max(n, i + 1));
        playSfx('loot.twinkle', { pitch: 1 + i * 0.12 });
      }, i * LOOT_STAGGER_MS)
    );
    return () => timers.forEach(window.clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown, landed]);

  return (
    <div className="fight-result-loot">
      {pieces.map((piece, i) => {
        const out = i < popped;
        if (piece.item) {
          return (
            <div
              key={piece.key}
              className={`fight-result-loot-showcase${out ? ' is-out' : ''}`}
              style={{ '--loot-i': i } as CSSProperties}
              onClick={(e) => e.stopPropagation()}
            >
              <EquipChoiceCard item={piece.item} revealDelayMs={0} labelled showcase onPick={piece.onInspect} onInspect={piece.onInspect} />
            </div>
          );
        }
        const body = (
          <>
            <span className="fight-result-loot-art">
              <span className="fight-result-loot-glow" aria-hidden="true" />
              {out && (
                <span className="fight-result-loot-burst" aria-hidden="true">
                  {BURST_ANGLES.map((a) => (
                    <i key={a} style={{ '--a': `${a}deg` } as CSSProperties} />
                  ))}
                </span>
              )}
              <span className="fight-result-loot-thing">{piece.art}</span>
              <i className="fight-result-loot-star" aria-hidden="true" />
              <i className="fight-result-loot-star is-second" aria-hidden="true" />
            </span>
            <span className="fight-result-loot-label">{piece.label}</span>
            {piece.sub && <span className="fight-result-loot-sub">{piece.sub}</span>}
          </>
        );
        const className = `fight-result-loot-piece is-${piece.key.split('-')[0]}${out ? ' is-out' : ''}`;
        const style = { '--loot-color': piece.color, '--loot-i': i } as CSSProperties;
        const label = piece.sub ? `${piece.label}, ${piece.sub}` : piece.label;
        return piece.onInspect ? (
          <button
            key={piece.key}
            type="button"
            className={className}
            style={style}
            aria-label={label}
            onClick={(e) => {
              e.stopPropagation();
              piece.onInspect!();
            }}
          >
            {body}
          </button>
        ) : (
          <div key={piece.key} className={className} style={style} aria-label={label}>
            {body}
          </div>
        );
      })}
    </div>
  );
}
