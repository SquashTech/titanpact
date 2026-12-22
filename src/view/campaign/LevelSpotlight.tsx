import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { playSfx } from '../../audio/sfx';
import { equipment } from '../../data/equipment';
import { passives } from '../../data/passives';
import { rosterHeroes } from '../../data/content';
import { STAT_ORDER, type StatKey } from '../../engine/content';
import { GROWTH_STATS } from '../../run/growth';
import { entryPassiveCounts, entryStatModifiers } from '../../run/entryStats';
import { innatePassiveIdsFor } from '../../run/innate';
import { formIdFor, rosterEntryTypes } from '../../run/progression';
import type { RosterEntry } from '../../run/state';
import { getTypeColor } from '../combat/typeColors';
import { burst, clearJuice, pointIn, squashPunch } from '../shared/juice';
import { HeroPortrait } from '../shared/HeroPortrait';
import { PlateButton } from '../shared/PlateButton';
import { prefersReducedMotion } from '../shared/reducedMotion';
import { STAT_COLORS, STAT_LABELS, StatGlyph } from '../shared/StatBars';

export interface SpotlightLine {
  entry: RosterEntry;
  fromLevel: number;
  toLevel: number;
  gained: Partial<Record<StatKey, number>>;
}

const DROP_MS = 380;
const STAT_LEAD_MS = 640;
const STAT_GAP_MS = 190;

function statsOf(entry: RosterEntry): Record<StatKey, number> {
  const hero = rosterHeroes[entry.heroId];
  const counts = entryPassiveCounts(entry, equipment, {}, innatePassiveIdsFor(hero, entry));
  const grants = entryStatModifiers(entry, equipment, passives, counts);
  return Object.fromEntries(STAT_ORDER.map((stat) => [stat, hero.baseStats[stat] + (grants[stat] ?? 0)])) as Record<StatKey, number>;
}

/** Each hero who levelled, one at a time: down through a beam in its element, the new level struck, then every raised stat ringing in. */
export function LevelSpotlight({ lines, doneLabel, onDone }: { lines: readonly SpotlightLine[]; doneLabel: string; onDone: () => void }) {
  const [index, setIndex] = useState(0);
  const [shown, setShown] = useState(0);
  const [landed, setLanded] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);

  const line = lines[index];
  const hero = rosterHeroes[line.entry.heroId];
  const color = getTypeColor(rosterEntryTypes(hero, line.entry)[0]);
  const after = statsOf(line.entry);
  const raised = GROWTH_STATS.filter((stat) => (line.gained[stat] ?? 0) > 0);
  const done = landed && shown >= raised.length;

  const clear = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };

  useEffect(() => {
    clear();
    setShown(0);
    setLanded(false);
    const quick = prefersReducedMotion();
    const at = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, quick ? 0 : ms));
    playSfx('rank.fill');
    at(DROP_MS, () => {
      setLanded(true);
      playSfx('levelUp');
      const root = rootRef.current;
      const sprite = heroRef.current;
      if (root && sprite) {
        squashPunch(sprite, 1.2);
        const p = pointIn(sprite, root);
        burst(root, { x: p.x, y: p.y + 40 }, color, 12);
      }
    });
    raised.forEach((_, i) =>
      at(STAT_LEAD_MS + i * STAT_GAP_MS, () => {
        setShown(i + 1);
        playSfx('gem.set', { pitch: 1 + i * 0.125 });
      })
    );
    return () => {
      clear();
      if (rootRef.current) clearJuice(rootRef.current);
    };
  }, [index]);

  const next = () => {
    if (!done) {
      clear();
      setLanded(true);
      setShown(raised.length);
      return;
    }
    playSfx('ui.confirm');
    if (index + 1 < lines.length) setIndex(index + 1);
    else onDone();
  };

  return (
    <div ref={rootRef} className="cmp-spot" style={{ '--spot': color } as CSSProperties} onClick={(e) => (e.stopPropagation(), next())}>
      <div className="cmp-spot-beam" aria-hidden="true" />
      <div className="cmp-spot-sparks" aria-hidden="true">
        {Array.from({ length: 14 }, (_, i) => (
          <i key={i} style={{ '--x': `${(i * 37) % 100}%`, '--d': `${(i * 0.29) % 2.4}s`, '--s': `${2.2 + ((i * 7) % 10) / 10}s` } as CSSProperties} />
        ))}
      </div>
      <h2 key={`t${index}`} className={`cmp-spot-title${landed ? ' is-in' : ''}`}>
        Level up!
      </h2>
      <div key={`h${index}`} ref={heroRef} className={`cmp-spot-hero${landed ? ' is-in' : ''}`}>
        <span className="cmp-spot-pool" aria-hidden="true" />
        <HeroPortrait className="cmp-spot-sprite" heroId={line.entry.heroId} pathId={formIdFor(line.entry) ?? undefined} />
      </div>
      <div className="cmp-spot-who">
        <span className="cmp-spot-name">{hero.name}</span>
        <span className="cmp-spot-lv">
          Lv {line.fromLevel} <span className="cmp-spot-arrow">→</span> <b className={landed ? 'is-in' : ''}>{landed ? line.toLevel : line.fromLevel}</b>
        </span>
      </div>
      <div className="cmp-spot-list">
        {GROWTH_STATS.map((stat) => {
          const gain = line.gained[stat] ?? 0;
          const k = raised.indexOf(stat);
          const lit = gain > 0 && k < shown;
          return (
            <div key={stat} className={`cmp-spot-stat${gain > 0 ? '' : ' is-flat'}${lit ? ' is-lit' : ''}`} style={{ '--stat-color': STAT_COLORS[stat] } as CSSProperties}>
              <span className="cmp-spot-key">
                <StatGlyph stat={stat} tone="inherit" /> {STAT_LABELS[stat]}
              </span>
              <span className="cmp-spot-val">{lit || gain === 0 ? after[stat] : after[stat] - gain}</span>
              {lit && <span className="cmp-spot-plus">+{gain}</span>}
            </div>
          );
        })}
      </div>
      {lines.length > 1 && (
        <div className="cmp-spot-dots" aria-hidden="true">
          {lines.map((l, i) => (
            <i key={l.entry.rosterId} className={i === index ? 'is-on' : i < index ? 'is-past' : ''} />
          ))}
        </div>
      )}
      <PlateButton className={`cmp-coach-go cmp-spot-go${done ? ' is-ready' : ''}`} onClick={(e) => (e.stopPropagation(), next())}>
        {index + 1 < lines.length ? 'Next' : doneLabel}
      </PlateButton>
    </div>
  );
}
