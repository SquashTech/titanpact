import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import type { HeroDefinition, TypeId } from '../../engine/content';
import { moves } from '../../data/moves';
import { playSfx } from '../../audio/sfx';
import { RANK_COPIES, RANK_STAT_GRANT, rankOf, rankPay, rankProgress, type RankPay } from '../../run/ranks';
import { CopyBar, type CopyBarView } from './CopyBar';
import { HeroCard } from './HeroCard';
import { ElementGlyph } from './elementIcons';
import { getTypeColor } from '../combat/typeColors';
import { overlayHost } from './overlayHost';
import { prefersReducedMotion } from './reducedMotion';
import './copyDeal.css';

/** Beat times (ms); a card's flight is copyDeal.css's, and its landing starts the next beat. */
const FIRST_DEAL = 500;
const NEXT_DEAL = 210;
const QUICK_DEAL = 140;
const LAND_FALLBACK = 900;
const FILL_HOLD = 330;
const STAMP_HOLD = 1000;
/** After the first tap: the rest dealt at a run, each stamp still shown. */
const FAST_DEAL = 50;
const FAST_FILL = 120;
const FAST_STAMP = 520;
const HOLD = 800;
const BURST_HOLD = 1700;
const BITS = 18;

interface Stamp {
  rank: number;
  pay: RankPay;
  moveId?: string;
}

function stampTitle(pay: RankPay): string {
  return pay === 'evolution' ? 'Evolve!' : pay === 'mastery' ? 'Mastered!' : pay === 'signature' ? 'Signature!' : 'Rank Up!';
}

function StampDetail({ stamp }: { stamp: Stamp }) {
  const move = stamp.moveId ? moves[stamp.moveId] : undefined;
  if ((stamp.pay === 'move' || stamp.pay === 'signature') && move) {
    return (
      <span className="copy-stamp-move" style={{ '--move-color': getTypeColor(move.type) } as CSSProperties}>
        <ElementGlyph type={move.type} />
        {move.name}
      </span>
    );
  }
  return null;
}

/** The HP and Mana every rank adds, times the ranks reached. */
function RankStats({ ranks }: { ranks: number }) {
  return (
    <span className="copy-stamp-stats">
      <span className="is-hp">+{(RANK_STAT_GRANT.hp ?? 0) * ranks} HP</span>
      <span className="is-mp">+{(RANK_STAT_GRANT.manaPool ?? 0) * ranks} MP</span>
    </span>
  );
}

/** What a rank paid, as the stamp says it: the consequence, never the mechanism. */
function StampBody({ stamp }: { stamp: Stamp }) {
  return (
    <>
      <span className="copy-stamp-rank">Rank {stamp.rank}</span>
      <span className="copy-stamp-title">{stampTitle(stamp.pay)}</span>
      <StampDetail stamp={stamp} />
      <RankStats ranks={1} />
    </>
  );
}

/** The deal's last word when it crossed a rank: the rank it reached and everything the ranks paid, held until a tap. */
function SummaryBody({ stamps }: { stamps: readonly Stamp[] }) {
  const last = stamps[stamps.length - 1];
  return (
    <>
      <span className="copy-stamp-rank">Rank {last.rank}</span>
      <span className="copy-stamp-title">{stampTitle(last.pay)}</span>
      {stamps.map((s) => (
        <StampDetail key={s.rank} stamp={s} />
      ))}
      <RankStats ranks={stamps.length} />
      <span className="copy-stamp-tap">Tap to continue</span>
    </>
  );
}

/**
 * Copies landing on the card held, Clash Royale's way (docs/ranks.md): each copy flies in and slams
 * down, the bar stepping once a card; a bar that tops out flashes, and the rank is stamped on with
 * what it paid before the bar rolls over and the dealing goes on. An Evolution or a mastered innate
 * ends in the burst. A hero not held arrives as its first copy, turned over.
 */
export function CopyDeal({
  hero,
  type,
  pathId,
  level,
  from,
  count,
  teaches = [],
  onDone,
}: {
  hero: HeroDefinition;
  type: TypeId;
  pathId?: string | null;
  level?: number;
  from: number;
  count: number;
  /** What the move ranks crossed teach, lowest rank first (run/copies.ts copyTeaches). */
  teaches?: readonly string[];
  onDone: () => void;
}) {
  const start = from > 0 ? from : 1;
  const dealt = from > 0 ? count : count - 1;
  const end = start + dealt;
  const crossed = useRef<Stamp[]>([]);
  if (crossed.current.length === 0) {
    let taught = 0;
    for (let rank = rankOf(start) + 1; rank <= rankOf(end); rank++) {
      const pay = rankPay(hero, rank);
      const teaching = pay === 'move' || pay === 'signature';
      crossed.current.push({ rank, pay, ...(teaching && teaches[taught] ? { moveId: teaches[taught++] } : {}) });
    }
  }
  const finale = crossed.current.find((s) => s.pay === 'mastery') ?? crossed.current.find((s) => s.pay === 'evolution');

  const [bar, setBar] = useState<CopyBarView>(() => rankProgress(start));
  const [landedCount, setLandedCount] = useState(0);
  const [launched, setLaunched] = useState(0);
  const [stamp, setStamp] = useState<Stamp | null>(null);
  const [burst, setBurst] = useState(false);
  const [summary, setSummary] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const landed = useRef(0);
  const [fast, setFast] = useState(false);
  const fastRef = useRef(false);
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));

  function squash(scale: string, drop: string, ms: number) {
    stage.current?.animate(
      [{ scale: '1', translate: '0 0' }, { scale, translate: `0 ${drop}`, offset: 0.35 }, { scale: '1', translate: '0 0' }],
      { duration: ms, easing: 'ease-out' }
    );
  }

  function finish() {
    if (finale) {
      later(() => {
        setStamp(null);
        setBurst(true);
        playSfx('card.burst');
      }, 200);
      later(onDone, 200 + BURST_HOLD);
    } else if (crossed.current.length > 0) {
      later(() => {
        setStamp(null);
        setSummary(true);
      }, 250);
    } else {
      later(onDone, HOLD);
    }
  }

  function next(i: number) {
    if (i + 1 < dealt) later(() => launch(i + 1), fastRef.current ? FAST_DEAL : i >= 2 ? QUICK_DEAL : NEXT_DEAL);
    else finish();
  }

  function land(i: number) {
    if (landed.current > i) return;
    landed.current = i + 1;
    const copies = start + i + 1;
    setLandedCount(i + 1);
    playSfx('card.slam', { pitch: Math.min(1.9, 1 + i * 0.12) });
    squash('1.05 0.92', '10px', 260);
    const rankUp = RANK_COPIES.indexOf(copies) + 1;
    if (rankUp <= 1) {
      setBar(rankProgress(copies));
      next(i);
      return;
    }
    // The bar tops out on the rank it is leaving, flashes, and only then is the new rank stamped on.
    setBar((b) => ({ ...b, into: b.need }));
    playSfx('rank.fill');
    later(() => {
      const s = crossed.current.find((c) => c.rank === rankUp) ?? { rank: rankUp, pay: rankPay(hero, rankUp) };
      setStamp(s);
      setBar(rankProgress(copies));
      playSfx('rank.up');
      squash('1.14', '-14px', 420);
      later(() => {
        setStamp((cur) => (cur === s ? null : cur));
        next(i);
      }, fastRef.current ? FAST_STAMP : STAMP_HOLD);
    }, fastRef.current ? FAST_FILL : FILL_HOLD);
  }

  function launch(i: number) {
    setLaunched(i + 1);
    later(() => land(i), LAND_FALLBACK);
  }

  useEffect(() => {
    if (prefersReducedMotion()) {
      onDone();
      return;
    }
    if (dealt > 0) later(() => launch(0), FIRST_DEAL);
    else finish();
    return () => timers.current.forEach(window.clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return createPortal(
    <div
      className={`copy-deal${burst ? ' is-burst' : ''}${stamp || summary ? ' is-ranking' : ''}${fast ? ' is-fast' : ''}`}
      onClick={() => {
        // The first tap hurries the deal, as Clash Royale's does; the second ends it.
        if (fastRef.current || burst || summary) return onDone();
        fastRef.current = true;
        setFast(true);
      }}
      role="presentation"
    >
      <span className="copy-deal-veil" aria-hidden="true" />
      <span className="copy-deal-rays" aria-hidden="true" />
      <div ref={stage} className="copy-deal-stage">
        <HeroCard
          heroId={hero.id}
          name={hero.name}
          type={type}
          pathId={pathId}
          level={level}
          plate={<CopyBar copies={start} view={bar} />}
          size="lg"
          as="div"
          className={`copy-deal-card is-held${from > 0 ? '' : ' is-revealing'}`}
          aria-hidden="true"
        />
        {landedCount > 0 && (
          <span key={landedCount} className="copy-deal-tally" aria-hidden="true">
            +{landedCount}
          </span>
        )}
      </div>
      {Array.from({ length: launched }, (_, i) =>
        landed.current > i ? null : (
          <HeroCard
            key={i}
            heroId={hero.id}
            name={hero.name}
            type={type}
            pathId={pathId}
            size="lg"
            as="div"
            className={`copy-deal-card is-flyer${i >= 3 ? ' is-quick' : ''}`}
            style={{ '--deal-tilt': `${i % 2 ? -1 : 1}` } as CSSProperties}
            onAnimationEnd={(e) => e.target === e.currentTarget && land(i)}
            aria-hidden="true"
          />
        )
      )}
      {stamp && (
        <span key={stamp.rank} className={`copy-stamp is-${stamp.pay}`} aria-live="polite">
          <StampBody stamp={stamp} />
        </span>
      )}
      {summary && (
        <span className={`copy-stamp is-summary is-${crossed.current[crossed.current.length - 1].pay}`} aria-live="polite">
          <SummaryBody stamps={crossed.current} />
        </span>
      )}
      <span className="copy-deal-word">{finale?.pay === 'mastery' ? 'Mastered!' : 'Evolve!'}</span>
      {burst &&
        Array.from({ length: BITS }, (_, i) => (
          <span
            key={i}
            className="copy-deal-bit"
            aria-hidden="true"
            style={{ '--a': `${(i * 360) / BITS}deg`, '--d': `${120 + (i % 4) * 40}px`, '--h': `${(i * 47) % 360}` } as CSSProperties}
          />
        ))}
      <span className="copy-deal-flash" aria-hidden="true" />
    </div>,
    overlayHost()
  );
}
