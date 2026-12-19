import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { HeroDefinition, StatKey } from '../../engine/content';
import type { CampaignState } from '../../run/campaign';
import { essenceTypeOf, nextStepCost, pour, pourRefusal, POUR_STATS, stepsHeld, stepSize, stepsOpen, STEPS_PER_LEVEL, type PourRefusal } from '../../run/essence';
import { MAX_LEVEL } from '../../run/growth';
import type { RosterEntry } from '../../run/state';
import { playSfx } from '../../audio/sfx';
import { STAT_COLORS, STAT_LABELS, StatGlyph, statFraction } from '../shared/StatBars';
import { essenceIcon } from './campaignIcons';

const FIRST_REPEAT_MS = 420;
const FASTEST_REPEAT_MS = 110;

function refusalLine(why: PourRefusal, hero: HeroDefinition): string {
  if (why === 'statFull') return "Can't go any higher";
  if (why === 'levelFull') return `More opens as ${hero.name} levels`;
  return `Not enough ${essenceTypeOf(hero)} essence`;
}

/** A row a stat, each with a crystal button: a tap pours one step, a hold keeps pouring, slow at first. */
export function EssencePour({ state, entry, hero, stats, onChange }: { state: CampaignState; entry: RosterEntry; hero: HeroDefinition; stats: Record<StatKey, number>; onChange: (next: CampaignState) => void }) {
  const latest = useRef(state);
  latest.current = state;
  const timer = useRef<number | null>(null);
  const streak = useRef(0);
  const [toast, setToast] = useState<{ text: string; key: number } | null>(null);
  const [landed, setLanded] = useState<{ stat: StatKey; key: number } | null>(null);
  const type = essenceTypeOf(hero);
  const held = stepsHeld(entry);
  const open = stepsOpen(entry);
  const lockedShown = Math.max(0, Math.floor(MAX_LEVEL * STEPS_PER_LEVEL) - open);
  const cost = nextStepCost(entry);

  const stop = () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
    streak.current = 0;
  };
  useEffect(() => stop, []);

  const pourOnce = (stat: StatKey): boolean => {
    const now = latest.current;
    const current = now.roster.find((e) => e.rosterId === entry.rosterId)!;
    const why = pourRefusal(now, current, hero, stat);
    if (why) {
      setToast({ text: refusalLine(why, hero), key: Date.now() });
      playSfx('ui.denied');
      return false;
    }
    const next = pour(now, entry.rosterId, hero, stat);
    latest.current = next;
    onChange(next);
    playSfx('loot.twinkle', { pitch: 1 + Math.min(streak.current, 12) * 0.06 });
    streak.current++;
    setLanded({ stat, key: Date.now() });
    return true;
  };

  const press = (stat: StatKey) => {
    stop();
    if (!pourOnce(stat)) return;
    let gap = FIRST_REPEAT_MS;
    const again = () => {
      timer.current = window.setTimeout(() => {
        if (!pourOnce(stat)) return stop();
        gap = Math.max(FASTEST_REPEAT_MS, gap * 0.75);
        again();
      }, gap);
    };
    again();
  };

  return (
    <div className="cmp-pour">
      <div className="cmp-pour-head">
        <div className="cmp-pour-steps" aria-hidden="true">
          {Array.from({ length: open + lockedShown }, (_, i) => (
            <i key={i} className={i < held ? 'is-used' : i < open ? '' : 'is-locked'} />
          ))}
        </div>
        <span className="cmp-pour-held" aria-label={`${state.essence[type] ?? 0} ${type} essence`}>
          <img src={essenceIcon(type)} alt="" draggable={false} />
          {state.essence[type] ?? 0}
        </span>
      </div>
      {POUR_STATS.map((stat) => {
        const poured = (entry.essenceSteps?.[stat] ?? 0) * stepSize(stat);
        const total = stats[stat];
        const whole = statFraction(stat, total);
        const before = statFraction(stat, total - poured);
        const live = pourRefusal(state, entry, hero, stat) === null;
        const hit = landed?.stat === stat ? landed.key : undefined;
        return (
          <div key={stat} className="cmp-pour-row" style={{ '--stat-color': STAT_COLORS[stat] } as CSSProperties}>
            <span className="cmp-pour-label">
              <StatGlyph stat={stat} />
              {STAT_LABELS[stat]}
            </span>
            <span className="cmp-pour-bar">
              <span className="cmp-pour-fill" style={{ width: `${before * 100}%` }} />
              <span key={hit} className={`cmp-pour-poured${hit ? ' is-landed' : ''}`} style={{ left: `${before * 100}%`, width: `${(whole - before) * 100}%` }} />
            </span>
            <span key={hit} className={`cmp-pour-value${hit ? ' is-landed' : ''}`}>{total}</span>
            <button
              className={`cmp-pour-button${live ? '' : ' is-off'}`}
              aria-label={`Pour ${type} essence into ${STAT_LABELS[stat]}`}
              onPointerDown={(e) => {
                e.preventDefault();
                press(stat);
              }}
              onPointerUp={stop}
              onPointerLeave={stop}
              onPointerCancel={stop}
            >
              <img src={essenceIcon(type)} alt="" draggable={false} />
              {cost}
            </button>
          </div>
        );
      })}
      {toast && (
        <span key={toast.key} className="cmp-pour-toast" onAnimationEnd={() => setToast(null)}>
          {toast.text}
        </span>
      )}
    </div>
  );
}
