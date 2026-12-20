import { useContext, useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { playSfx } from '../../audio/sfx';
import { rosterHeroes } from '../../data/content';
import { moves } from '../../data/moves';
import { APPRENTICE_NAME } from '../../data/apprentice';
import { swapMove, type CampaignState, type HeroGrowth } from '../../run/campaign';
import { levelOf } from '../../run/growth';
import { MoveOfferOverlay } from '../run/MoveOfferOverlay';
import type { Sigil } from '../../run/campaignForms';
import type { RosterEntry } from '../../run/state';
import { LandedContext, LootPile, PartyMember, type LootPiece } from '../combat/FightResultOverlay';
import { getTypeColor, getTypeColorRgb } from '../combat/typeColors';
import { HeroPortrait } from '../shared/HeroPortrait';
import { NODE_TINT_GOLD, NodeMotes } from '../shared/NodeStage';
import { PlateButton } from '../shared/PlateButton';
import { prefersReducedMotion } from '../shared/reducedMotion';
import { TypeBadge } from '../shared/TypeBadge';
import { entryHp } from '../shared/WoundBar';
import { xpBarSegments, xpBarTickTimes, xpBarTotalMs } from '../shared/xpBar';
import { campaignIcon, essenceIcon } from './campaignIcons';
import { SigilIcon, sigilName } from './SigilIcon';
import { equipment } from '../../data/equipment';
import { EquipmentIcon } from '../shared/EquipmentBox';

const TITLE_HOLD_MS = 520;
const LOOT_STAGGER_MS = 190;
const COIN_ROLL_MS = 720;
const COIN_TICKS = 9;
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
  sigil: Sigil | null;
  essence: Record<string, number>;
  met: string | null;
  guideLeft: boolean;
  /** The first eraser turned up. */
  eraser: boolean;
  /** Paint Drops for a rank's first clear. */
  paint?: number;
  /** An item found. */
  item?: string | null;
  guideHeroId: string | null;
  continueLabel: string;
  onContinue: () => void;
  /** A move learned into a full kit is offered once the haul is read: swapped in, or left known for later. */
  onChange?: (next: CampaignState) => void;
}

interface HaulRow {
  key: string;
  render: () => ReactNode;
}

/**
 * A won floor, as a sequence: the strike, the haul popping out, every hero's bar sweeping its XP
 * through each level it lands, then what the fight taught and who it met. A tap lands it all.
 */
export function CampaignHaul({ state, report, coins, cleared, sigil, essence, met, guideLeft, eraser, item = null, paint = 0, guideHeroId, continueLabel, onContinue, onChange }: HaulProps) {
  const entries = report
    .map((line) => {
      const entry = state.roster.find((e) => e.rosterId === line.rosterId);
      return entry ? { line, before: { ...entry, xp: entry.xp - line.xp } as RosterEntry, after: entry } : null;
    })
    .filter((x): x is { line: HeroGrowth; before: RosterEntry; after: RosterEntry } => x !== null);
  const bars = entries.map((e) => xpBarSegments(e.before.xp, e.after.xp));
  const longest = bars.reduce((best, bar) => (xpBarTotalMs(bar) > xpBarTotalMs(best) ? bar : best), bars[0] ?? []);

  const loot: LootPiece[] = [
    {
      key: 'coins',
      color: '#f5b93a',
      art: <img className="cmp-haul-loot-art" src={campaignIcon('coins')} alt="" draggable={false} />,
      label: `+${coins} coins`,
      labelNode: <CoinRoll to={coins} />,
      sub: cleared ? 'Safe at camp' : undefined,
    },
  ];
  for (const [type, n] of Object.entries(essence)) {
    loot.push({
      key: `essence-${type}`,
      color: getTypeColor(type),
      art: <img className="cmp-haul-loot-art" src={essenceIcon(type)} alt="" draggable={false} />,
      label: `+${n} ${type}`,
      sub: 'Essence',
    });
  }
  if (sigil) {
    loot.push({
      key: 'sigil',
      color: getTypeColor(sigil.type),
      art: <SigilIcon sigil={sigil} size={56} />,
      label: sigilName(sigil),
    });
  }

  if (eraser) {
    loot.push({
      key: 'eraser',
      color: '#f08fb4',
      art: <img className="cmp-haul-loot-art" src={campaignIcon('eraser')} alt="" draggable={false} />,
      label: 'An eraser',
      sub: "Redo a hero's essence",
    });
  }

  if (paint > 0) {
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
  if (guideLeft && guideHeroId) {
    rows.push({
      key: 'guide',
      render: () => (
        <div className="fight-result-row cmp-haul-row">
          <span className="fight-result-row-glyph">
            <HeroPortrait heroId={guideHeroId} className="fight-result-mvp-portrait" />
          </span>
          <span className="fight-result-row-text">
            <span className="fight-result-row-label">{APPRENTICE_NAME}</span>
            <span className="fight-result-row-sub cmp-haul-quote">“You don't need me any more. Next time we meet, it's across the field.”</span>
          </span>
        </div>
      ),
    });
  }

  const learning = entries.some((e) => e.line.learned.length > 0);
  const [offers] = useState(() =>
    onChange ? entries.flatMap((e) => e.line.learned.filter((id) => e.after.spareMoveIds.includes(id)).map((moveId) => ({ rosterId: e.line.rosterId, moveId }))) : []
  );
  const [offerAt, setOfferAt] = useState<number | null>(null);
  const offer = offerAt === null ? null : offers[offerAt];
  const offerEntry = offer ? state.roster.find((e) => e.rosterId === offer.rosterId) : undefined;
  const goOn = () => {
    if (offers.length > 0 && offerAt === null) setOfferAt(0);
    else onContinue();
  };
  const resolveOffer = (replaceId: string | null, take: boolean) => {
    if (offer && take && replaceId && onChange) onChange(swapMove(state, offer.rosterId, replaceId, offer.moveId));
    const next = (offerAt ?? 0) + 1;
    if (next >= offers.length) onContinue();
    else setOfferAt(next);
  };
  const done = STAGE_ROWS + 1 + rows.length;
  const [stage, setStage] = useState(() => (prefersReducedMotion() ? done : STAGE_TITLE));
  const landed = stage >= done;

  useEffect(() => {
    playSfx('victory');
    if (prefersReducedMotion()) return;
    const timers: number[] = [];
    const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms));
    let t = TITLE_HOLD_MS;
    at(t, () => setStage((s) => Math.max(s, STAGE_LOOT)));
    t += COIN_ROLL_MS + loot.length * LOOT_STAGGER_MS;
    at(t, () => setStage((s) => Math.max(s, STAGE_FILL)));
    const ticks = xpBarTickTimes(longest);
    ticks.forEach((tick, level) => at(t + tick, () => playSfx('xp.orb', { pitch: 1 + level * 0.12 })));
    if (ticks.length > 0) at(t + ticks[0], () => playSfx('levelUp'));
    t += xpBarTotalMs(longest) + HERO_STAGGER_MS * entries.length + 160;
    at(t, () => {
      setStage((s) => Math.max(s, STAGE_ROWS));
      if (learning) playSfx('class.learn');
    });
    if (learning) t += ROW_STAGGER_MS * 2;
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
        {e.line.learned.map((id) => {
          const move = moves[id];
          return move ? (
            <span key={id} className={`cmp-haul-learn${stage >= STAGE_ROWS ? ' is-shown' : ''}`} style={{ '--learn-el': getTypeColor(move.type) } as CSSProperties}>
              <TypeBadge type={move.type} iconOnly />
              {move.name}
            </span>
          ) : null;
        })}
      </div>
    );
  };

  return (
    <div
      className={`fight-result is-win cmp-haul${landed ? ' is-landed' : ''}`}
      style={{ '--node-rgb': NODE_TINT_GOLD } as CSSProperties}
      onClick={() => setStage(done)}
    >
      <div className="fight-result-veil" aria-hidden="true" />
      <NodeMotes count={cleared ? 16 : 10} />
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
          <section className={`cmp-haul-loot${stage >= STAGE_LOOT ? ' is-shown' : ''}`}>
            <LootPile pieces={loot} shown={stage >= STAGE_LOOT} />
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
          goOn();
        }}
      >
        {continueLabel}
      </PlateButton>
      {offer && offerEntry && (
        <MoveOfferOverlay
          key={`${offer.rosterId}-${offer.moveId}`}
          run={{ relics: [] }}
          entry={offerEntry}
          moveId={offer.moveId}
          eyebrow={`Reached level ${levelOf(offerEntry)}`}
          onResolve={resolveOffer}
        />
      )}
    </div>
  );
}

/** Four fit a row; five or six go three over two, a size down. */
function haulGrid(count: number): CSSProperties {
  const cols = count <= 4 ? count : 3;
  return { '--riser-cols': cols, '--riser-size': count <= 3 ? '96px' : count === 4 ? '78px' : '84px' } as CSSProperties;
}

/** The count rolls up from nothing, a coin's chime climbing as it goes; tapped through, it lands. */
function CoinRoll({ to }: { to: number }) {
  const landed = useContext(LandedContext);
  const [n, setN] = useState(() => (prefersReducedMotion() ? to : 0));
  useEffect(() => {
    if (prefersReducedMotion() || landed) return;
    const timers: number[] = [];
    for (let i = 1; i <= COIN_TICKS; i++) {
      timers.push(
        window.setTimeout(() => {
          setN(Math.round((to * i) / COIN_TICKS));
          playSfx('gold.coin', { pitch: 1 + i * 0.07 });
        }, TITLE_HOLD_MS + (COIN_ROLL_MS * i) / COIN_TICKS)
      );
    }
    return () => timers.forEach(window.clearTimeout);
  }, [to, landed]);
  return (
    <span key={landed ? to : n} className="cmp-haul-coins">
      +{landed ? to : n}
    </span>
  );
}
