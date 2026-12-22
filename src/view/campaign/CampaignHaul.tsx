import { useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { playSfx, type SfxId } from '../../audio/sfx';
import { rosterHeroes } from '../../data/content';
import type { CampaignState, HeroGrowth } from '../../run/campaign';
import type { RosterEntry } from '../../run/state';
import { LandedContext, LootPile, PartyMember, type LootPiece } from '../combat/FightResultOverlay';
import { getTypeColor, getTypeColorRgb } from '../combat/typeColors';
import { HeroPortrait } from '../shared/HeroPortrait';
import { burst, clearJuice, flyHome, FLY_MS, pointIn, squashPunch } from '../shared/juice';
import { NODE_TINT_GOLD, NodeMotes } from '../shared/NodeStage';
import { PlateButton } from '../shared/PlateButton';
import { prefersReducedMotion } from '../shared/reducedMotion';
import { TypeBadge } from '../shared/TypeBadge';
import { entryHp } from '../shared/WoundBar';
import { xpBarSegments, xpBarTickTimes, xpBarTotalMs } from '../shared/xpBar';
import { campaignIcon, essenceIcon } from './campaignIcons';
import { LevelUpList } from '../run/LevelUpList';
import { formIdFor } from '../../run/progression';
import { equipment } from '../../data/equipment';
import { EquipmentIcon } from '../shared/EquipmentBox';

const TITLE_HOLD_MS = 520;
const LOOT_STAGGER_MS = 190;
/** From a piece popping to it squashing down on the floor. */
const LAND_MS = 230;
const COUNT_MS = 480;
const COUNT_TICKS = 8;
const HOME_LEAD_MS = 200;
const PILE_GAP_MS = 360;
const TOKEN_GAP_MS = 55;
const MAX_TOKENS = 8;
const HERO_STAGGER_MS = 35;
const ROW_STAGGER_MS = 260;
const CTA_LEAD_MS = 200;

const STAGE_TITLE = 0;
const STAGE_LOOT = 1;
const STAGE_FILL = 2;
const STAGE_ROWS = 3;

export interface HaulProps {
  state: CampaignState;
  report: readonly HeroGrowth[];
  coins: number;
  cleared: boolean;
  essence: Record<string, number>;
  met: string | null;
  /** Paint Drops for a rank's first clear. */
  paint?: number;
  /** Bookmarks for the opening fight or a rank's first clear. */
  bookmarks?: number;
  /** An item found. */
  item?: string | null;
  continueLabel: string;
  onContinue: () => void;
}

interface HaulRow {
  key: string;
  render: () => ReactNode;
}

/** A pile with a counter to fly home to: where it sits in the loot, what it adds, and what the counter ends on. */
interface Home {
  key: string;
  at: number;
  icon: string;
  n: number;
  end: number;
  color: string;
  carried?: boolean;
}

/**
 * A won floor, as a sequence: the strike, the haul dropping out and counting up, each pile flying
 * home to its counter, every hero's bar sweeping its XP, then who it met. A tap lands it all.
 */
export function CampaignHaul({ state, report, coins, cleared, essence, met, item = null, paint = 0, bookmarks = 0, continueLabel, onContinue }: HaulProps) {
  const entries = report
    .map((line) => {
      const entry = state.roster.find((e) => e.rosterId === line.rosterId);
      return entry ? { line, before: { ...entry, xp: entry.xp - line.xp } as RosterEntry, after: entry } : null;
    })
    .filter((x): x is { line: HeroGrowth; before: RosterEntry; after: RosterEntry } => x !== null);
  const levelled = entries.filter((e) => e.line.toLevel > e.line.fromLevel);
  const [gains, setGains] = useState(false);
  const bars = entries.map((e) => xpBarSegments(e.before.xp, e.after.xp));
  const longest = bars.reduce((best, bar) => (xpBarTotalMs(bar) > xpBarTotalMs(best) ? bar : best), bars[0] ?? []);

  const landAt = (i: number) => TITLE_HOLD_MS + i * LOOT_STAGGER_MS + LAND_MS;
  const loot: LootPiece[] = [];
  const homes: Home[] = [];
  // A floor's coins go in the carried pouch; only a clear, or a fight outside an expedition, banks them.
  const carried = !cleared && state.expedition !== null;
  loot.push({
    key: 'coins',
    color: '#f5b93a',
    art: <img className="cmp-haul-loot-art" src={campaignIcon('coins')} alt="" draggable={false} />,
    label: `+${coins} coins`,
    labelNode: <CountRoll to={coins} startMs={landAt(0)} sound="gold.coin" className="cmp-haul-coins" />,
    sub: cleared ? 'Safe at camp' : undefined,
  });
  if (coins > 0) homes.push({ key: 'coins', at: 0, icon: campaignIcon('coins'), n: coins, end: carried ? state.expedition!.unsecuredCoins : state.coins, color: '#f5b93a', carried });
  for (const [type, n] of Object.entries(essence)) {
    const icon = essenceIcon(type);
    const at = loot.length;
    loot.push({
      key: `essence-${type}`,
      color: getTypeColor(type),
      art: <img className="cmp-haul-loot-art" src={icon} alt="" draggable={false} />,
      label: `+${n} ${type}`,
      labelNode: (
        <>
          <CountRoll to={n} startMs={landAt(at)} sound="loot.tick" className="cmp-haul-count" /> {type}
        </>
      ),
      sub: 'Essence',
    });
    if (icon && n > 0) homes.push({ key: `essence-${type}`, at, icon, n, end: state.essence[type] ?? n, color: getTypeColor(type) });
  }
  if (bookmarks > 0) {
    homes.push({ key: 'bookmark', at: loot.length, icon: campaignIcon('bookmark'), n: bookmarks, end: state.bookmarks, color: '#d9534f' });
    loot.push({
      key: 'bookmark',
      color: '#d9534f',
      art: <img className="cmp-haul-loot-art" src={campaignIcon('bookmark')} alt="" draggable={false} />,
      label: bookmarks === 1 ? 'A Bookmark' : `+${bookmarks} Bookmarks`,
      sub: 'Hire a hero',
    });
  }
  if (paint > 0) {
    homes.push({ key: 'paint', at: loot.length, icon: campaignIcon('paint'), n: paint, end: state.paint, color: '#6fa8ff' });
    loot.push({
      key: 'paint',
      color: '#6fa8ff',
      art: <img className="cmp-haul-loot-art" src={campaignIcon('paint')} alt="" draggable={false} />,
      label: `+${paint} Paint Drops`,
      sub: 'Buy a Palette',
    });
  }

  const found = item ? equipment[item] : null;
  if (found) {
    loot.push({
      key: 'item',
      color: '#e8657a',
      art: <EquipmentIcon item={found} className="cmp-haul-loot-art" />,
      label: found.name,
      sub: 'An item to hold',
    });
  }

  const rows: HaulRow[] = [];
  if (met) {
    rows.push({
      key: 'met',
      render: () => (
        <div className="cmp-haul-met" style={{ '--met-rgb': getTypeColorRgb(rosterHeroes[met].types[0]) } as CSSProperties}>
          <span className="cmp-haul-met-rays" aria-hidden="true" />
          <span className="cmp-haul-met-ribbon">New recruit!</span>
          <span className="cmp-haul-met-stage">
            <HeroPortrait heroId={met} className="cmp-haul-met-hero" />
          </span>
          <span className="cmp-haul-met-text">
            <span className="cmp-haul-met-name">
              {rosterHeroes[met].types.map((t) => (
                <TypeBadge key={t} type={t} iconOnly />
              ))}
              {rosterHeroes[met].name}
            </span>
            <span className="cmp-haul-met-sub">
              <img src={campaignIcon('board')} alt="" draggable={false} />
              Waiting on the Recruit Board
            </span>
          </span>
        </div>
      ),
    });
  }

  const done = STAGE_ROWS + 1 + rows.length;
  const [stage, setStage] = useState(() => (prefersReducedMotion() ? done : STAGE_TITLE));
  const landed = stage >= done;
  const [got, setGot] = useState<Record<string, number>>({});
  const rootRef = useRef<HTMLDivElement>(null);
  const lootRef = useRef<HTMLElement>(null);
  const pillRefs = useRef<Record<string, HTMLElement | null>>({});
  const landedRef = useRef(landed);
  landedRef.current = landed;

  useEffect(() => {
    if (landed && rootRef.current) clearJuice(rootRef.current);
  }, [landed]);

  useEffect(() => {
    playSfx('victory');
    if (prefersReducedMotion()) return;
    playSfx('loot.slam', { delay: 0.2 });
    const timers: number[] = [];
    const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(() => !landedRef.current && fn(), ms));
    at(TITLE_HOLD_MS, () => setStage((s) => Math.max(s, STAGE_LOOT)));
    let t = landAt(loot.length - 1) + COUNT_MS + HOME_LEAD_MS;
    homes.forEach((home, j) => {
      const start = t + j * PILE_GAP_MS;
      const tokens = Math.min(home.n, MAX_TOKENS);
      at(start, () => playSfx('loot.whoosh', { pitch: 1 + j * 0.06 }));
      for (let k = 1; k <= tokens; k++) at(start + (k - 1) * TOKEN_GAP_MS, () => launch(home, j, k, tokens));
    });
    if (homes.length > 0) t += (homes.length - 1) * PILE_GAP_MS + (Math.min(homes[homes.length - 1].n, MAX_TOKENS) - 1) * TOKEN_GAP_MS + FLY_MS + 150;
    at(t, () => setStage((s) => Math.max(s, STAGE_FILL)));
    const ticks = xpBarTickTimes(longest);
    ticks.forEach((tick, level) => at(t + tick, () => playSfx('xp.orb', { pitch: 1 + level * 0.12 })));
    if (ticks.length > 0) at(t + ticks[0], () => playSfx('levelUp'));
    t += xpBarTotalMs(longest) + HERO_STAGGER_MS * entries.length + 160;
    at(t, () => setStage((s) => Math.max(s, STAGE_ROWS)));
    rows.forEach((_, i) => {
      at(t, () => {
        setStage((s) => Math.max(s, STAGE_ROWS + i + 2));
        playSfx('loot.twinkle');
      });
      t += ROW_STAGGER_MS;
    });
    at(t + CTA_LEAD_MS, () => setStage(done));
    return () => timers.forEach(window.clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** One token off a pile, arcing up into its counter; the counter takes its share as it lands. */
  const launch = (home: Home, pile: number, k: number, tokens: number) => {
    const root = rootRef.current;
    const piece = lootRef.current?.querySelector('.fight-result-loot')?.children[home.at];
    const thing = piece?.querySelector('.fight-result-loot-thing') ?? piece;
    const pill = pillRefs.current[home.key];
    const target = pill?.querySelector('img') ?? pill;
    if (!root || !thing || !pill || !target) return;
    squashPunch(thing, 0.35);
    flyHome(root, home.icon, pointIn(thing, root), pointIn(target, root)).then(() => {
      if (landedRef.current) return;
      setGot((g) => ({ ...g, [home.key]: Math.round((home.n * k) / tokens) }));
      playSfx('loot.plink', { pitch: 1 + k * 0.06 + pile * 0.04 });
      squashPunch(pill, 0.7);
      if (k === tokens) burst(root, pointIn(target, root), home.color, 7);
    });
  };

  const title = cleared ? 'Cleared!' : 'Victory!';
  const member = (e: (typeof entries)[number], i: number) => {
    const hero = rosterHeroes[e.after.heroId];
    return (
      <div key={e.line.rosterId} className={`cmp-haul-hero${e.line.toLevel > e.line.fromLevel ? '' : ' is-plain'}`} style={{ '--hero-delay': `${i * HERO_STAGGER_MS}ms` } as CSSProperties}>
        <PartyMember
          entry={e.before}
          index={i}
          variant="riser"
          xp={e.line.xp}
          fielded
          filling={stage >= STAGE_FILL && !landed}
          landed={landed}
          hpAfter={hero ? entryHp(hero, e.after, []) : undefined}
        />
        <span className={`fight-result-xp-chip cmp-haul-xp${stage >= STAGE_FILL ? ' is-shown' : ''}`}>
          <i aria-hidden="true">XP</i>+{e.line.xp}
        </span>
      </div>
    );
  };

  return (
    <div
      ref={rootRef}
      className={`fight-result is-win cmp-haul${landed ? ' is-landed' : ''}`}
      style={{ '--node-rgb': NODE_TINT_GOLD } as CSSProperties}
      onClick={() => setStage(done)}
    >
      <div className="fight-result-veil" aria-hidden="true" />
      <NodeMotes count={cleared ? 16 : 10} />
      {homes.length > 0 && (
        <div className="cmp-haul-purse">
          {homes.map((home) => (
            <div key={home.key} ref={(el) => void (pillRefs.current[home.key] = el)} className={`cmp-coins${home.carried ? ' is-carried' : ''}`}>
              <img src={home.icon} alt="" draggable={false} />
              {landed ? home.end : home.end - home.n + (got[home.key] ?? 0)}
            </div>
          ))}
        </div>
      )}
      <div className="fight-result-body">
        <header className="fight-result-banner">
          <span className="fight-result-flash" aria-hidden="true" />
          <span className="fight-result-rays" aria-hidden="true" />
          <h2 className="fight-result-title" data-text={title}>
            <span className="fight-result-title-glow" aria-hidden="true">
              {title}
            </span>
            {title}
          </h2>
        </header>

        <LandedContext.Provider value={landed}>
          <section ref={lootRef} className={`cmp-haul-loot${stage >= STAGE_LOOT ? ' is-shown' : ''}`}>
            <LootPile pieces={loot} shown={stage >= STAGE_LOOT} onPop={(i) => playSfx('loot.squish', { pitch: 1 + i * 0.1, delay: LAND_MS / 1000 })} />
          </section>
        </LandedContext.Provider>

        <section className={`fight-result-party has-risers${stage >= STAGE_FILL ? ' is-filling' : ''}`}>
          <div className={`fight-result-risers${entries.length <= 2 ? ' is-few' : ''}`} style={haulGrid(entries.length)}>
            {entries.map((e, i) => member(e, i))}
          </div>
        </section>

        {rows.length > 0 && (
          <section className="fight-result-ledger">
            {rows.map((row, i) => (
              <div key={row.key} className={`fight-result-ledger-slot${stage >= STAGE_ROWS + i + 2 ? ' is-shown' : ''}`}>
                {row.render()}
              </div>
            ))}
          </section>
        )}
      </div>

      <PlateButton
        className={`fight-result-cta cmp-coach-go${landed ? ' is-lit' : ''}`}
        onClick={(e) => {
          e.stopPropagation();
          if (levelled.length > 0 && !gains) {
            playSfx('levelUp');
            setGains(true);
          } else onContinue();
        }}
      >
        {continueLabel}
      </PlateButton>
      {gains && (
        <div className="detail-overlay cmp-gains" onClick={(e) => e.stopPropagation()}>
          <div className="detail-panel level-gains-panel">
            <h3 className="level-gains-title">Level up!</h3>
            <LevelUpList
              report={levelled.map((e) => ({ rosterId: e.line.rosterId, heroId: e.line.heroId, fromLevel: e.line.fromLevel, toLevel: e.line.toLevel, fromXp: e.before.xp, toXp: e.after.xp, gained: e.line.gained }))}
              gains
              formFor={(rosterId) => {
                const entry = state.roster.find((r) => r.rosterId === rosterId);
                return entry ? formIdFor(entry) : null;
              }}
            />
            <PlateButton className="cmp-coach-go cmp-gains-go" onClick={onContinue}>
              {continueLabel}
            </PlateButton>
          </div>
        </div>
      )}
    </div>
  );
}

/** Four fit a row; five or six go three over two, a size down. */
function haulGrid(count: number): CSSProperties {
  const cols = count <= 4 ? count : 3;
  return { '--riser-cols': cols, '--riser-size': count <= 3 ? '96px' : count === 4 ? '78px' : '84px' } as CSSProperties;
}

/** The count rolls up from nothing once its piece lands, a tick climbing as it goes; tapped through, it lands. */
function CountRoll({ to, startMs, sound, className }: { to: number; startMs: number; sound: SfxId; className: string }) {
  const landed = useContext(LandedContext);
  const [n, setN] = useState(() => (prefersReducedMotion() ? to : 0));
  useEffect(() => {
    if (prefersReducedMotion() || landed) return;
    const ticks = Math.min(COUNT_TICKS, Math.max(to, 1));
    const timers: number[] = [];
    for (let i = 1; i <= ticks; i++) {
      timers.push(
        window.setTimeout(() => {
          setN(Math.round((to * i) / ticks));
          playSfx(sound, { pitch: 1 + i * 0.07 });
        }, startMs + (COUNT_MS * i) / ticks)
      );
    }
    return () => timers.forEach(window.clearTimeout);
  }, [to, landed, startMs, sound]);
  return (
    <span key={landed ? to : n} className={className}>
      +{landed ? to : n}
    </span>
  );
}
