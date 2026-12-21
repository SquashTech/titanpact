import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { equipment } from '../../data/equipment';
import { passives } from '../../data/passives';
import { rosterHeroes } from '../../data/content';
import { STAT_ORDER, type GrowthStatKey, type HeroDefinition, type StatKey } from '../../engine/content';
import { entryPassiveCounts, entryStatModifiers } from '../../run/entryStats';
import { innatePassiveIdsFor } from '../../run/innate';
import { levelOf } from '../../run/growth';
import { formIdFor } from '../../run/progression';
import type { CampaignState } from '../../run/campaign';
import type { RosterEntry } from '../../run/state';
import { canPourAny, essenceTypeOf, nextStepCost, pour, pourRefusal, POUR_STATS, STAT_STEP_CAP, stepSize, HERO_STEP_CAP, stepsHeld, type PourRefusal } from '../../run/essence';
import { FORM_STEPS, formsFor } from '../../run/campaignForms';
import { playSfx } from '../../audio/sfx';
import { STAT_COLORS, STAT_LABELS, StatGlyph } from '../shared/StatBars';
import { HeroPortrait } from '../shared/HeroPortrait';
import { getTypeColor } from '../combat/typeColors';
import { essenceIcon } from './campaignIcons';

const FIRST_REPEAT_MS = 420;
const FASTEST_REPEAT_MS = 110;
const SHARDS = 5;

/** How far a bar starts filled, by the hero's grade for that stat, so its strengths read as a shape before any pour. */
const GRADE_START: Record<string, number> = { S: 0.62, A: 0.5, B: 0.36, C: 0.27, D: 0.19, E: 0.12, F: 0.07 };

const ELEMENT_ORDER = ['Fire', 'Water', 'Nature', 'Arcane', 'Spirit', 'Steel', 'Light', 'Shadow', 'Basic'];

function statsOf(entry: RosterEntry, hero: HeroDefinition): Record<StatKey, number> {
  const counts = entryPassiveCounts(entry, equipment, {}, innatePassiveIdsFor(hero, entry));
  const grants = entryStatModifiers(entry, equipment, passives, counts);
  return Object.fromEntries(STAT_ORDER.map((stat) => [stat, hero.baseStats[stat] + (grants[stat] ?? 0)])) as Record<StatKey, number>;
}

function refusalLine(why: PourRefusal, hero: HeroDefinition): string {
  if (why === 'statFull') return "Can't go any higher";
  if (why === 'heroFull') return `${hero.name} can't take any more`;
  return `Not enough ${essenceTypeOf(hero)} essence`;
}

/** Some hero, any element, with the essence for its next raise and room for it. */
export function essenceWaiting(state: CampaignState): boolean {
  return state.roster.some((e) => canPourAny(state, e, rosterHeroes[e.heroId]));
}

/** Every essence the account holds as a crystal; under the one picked, its heroes one at a time, and a tube a stat to spend it on. */
export function EssenceTab({ state, onChange }: { state: CampaignState; onChange: (next: CampaignState) => void }) {
  const heroesOf = (type: string) =>
    [...state.party.map((id) => state.roster.find((e) => e.rosterId === id)!), ...state.roster.filter((e) => !state.party.includes(e.rosterId))].filter(
      (e) => essenceTypeOf(rosterHeroes[e.heroId]) === type
    );
  const elements = ELEMENT_ORDER.filter((t) => (state.essence[t] ?? 0) > 0 || heroesOf(t).length > 0);
  const pourable = (t: string) => heroesOf(t).some((e) => canPourAny(state, e, rosterHeroes[e.heroId]));
  const firstPourable = elements.find(pourable);
  const [element, setElement] = useState<string>(firstPourable ?? elements[0] ?? 'Basic');
  const [index, setIndex] = useState(0);
  const heroes = heroesOf(element);
  const entry = heroes[Math.min(index, heroes.length - 1)];

  return (
    <div className="cmp-tab-page cmp-essence-page" aria-label="Essence" style={{ '--ess-color': getTypeColor(element) } as CSSProperties}>
      <div className="cmp-ess-panel" role="tabpanel">
        {entry ? (
          <EssenceCarousel
            key={element}
            state={state}
            entries={heroes}
            index={Math.min(index, heroes.length - 1)}
            onIndex={setIndex}
            onChange={onChange}
          />
        ) : (
          <p className="cmp-line">No {element} hero takes this essence yet.</p>
        )}
      </div>
      {/* Folder tabs under the panel: the lit one is joined to it, so the rest read as other pages. */}
      <div className="cmp-ess-rail" role="tablist">
        {elements.map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={t === element}
            className={`cmp-ess-crystal${t === element ? ' is-on' : ''}${pourable(t) ? ' has-pip' : ''}`}
            data-element={t}
            style={{ '--chip-color': getTypeColor(t) } as CSSProperties}
            aria-label={`${t} heroes, ${state.essence[t] ?? 0} essence`}
            onClick={() => {
              if (t !== element) playSfx('card.flip');
              setElement(t);
              setIndex(0);
            }}
          >
            <img src={essenceIcon(t)} alt="" draggable={false} />
            <span className="cmp-ess-count">{state.essence[t] ?? 0}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function EssenceCarousel({
  state,
  entries,
  index,
  onIndex,
  onChange,
}: {
  state: CampaignState;
  entries: RosterEntry[];
  index: number;
  onIndex: (i: number) => void;
  onChange: (next: CampaignState) => void;
}) {
  const entry = entries[index];
  const hero = rosterHeroes[entry.heroId];
  const type = essenceTypeOf(hero);
  const latest = useRef(state);
  latest.current = state;
  const timer = useRef<number | null>(null);
  const streak = useRef(0);
  const swipe = useRef<number | null>(null);
  const [toast, setToast] = useState<{ text: string; key: number } | null>(null);
  const [landed, setLanded] = useState<{ stat: StatKey; key: number; amount: number } | null>(null);
  const [slide, setSlide] = useState<'left' | 'right' | null>(null);

  const stop = () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
    streak.current = 0;
  };
  useEffect(() => stop, []);

  const go = (step: number) => {
    if (entries.length < 2) return;
    stop();
    setSlide(step > 0 ? 'left' : 'right');
    playSfx('card.flip');
    onIndex((index + step + entries.length) % entries.length);
  };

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
    setLanded({ stat, key: Date.now(), amount: stepSize(stat) });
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

  const stats = statsOf(entry, hero);
  const held = stepsHeld(entry);
  const open = HERO_STEP_CAP;
  const cost = nextStepCost(entry);
  const evolves = formsFor(entry.heroId).length > 0 ? FORM_STEPS : [];
  const landedIndex = landed ? POUR_STATS.indexOf(landed.stat) : -1;

  return (
    <div className="cmp-ess-stage">
      <div
        className="cmp-ess-hero"
        onPointerDown={(e) => (swipe.current = e.clientX)}
        onPointerUp={(e) => {
          if (swipe.current !== null && Math.abs(e.clientX - swipe.current) > 40) go(e.clientX < swipe.current ? 1 : -1);
          swipe.current = null;
        }}
      >
        {entries.length > 1 && (
          <button className="cmp-ess-arrow is-prev" aria-label="Previous hero" onClick={() => go(-1)}>
            ◀
          </button>
        )}
        <div key={entry.rosterId} className={`cmp-ess-who${slide ? ` is-from-${slide}` : ''}`}>
          <span className="cmp-ess-pedestal" />
          <HeroPortrait heroId={entry.heroId} pathId={formIdFor(entry)} className="cmp-ess-face" />
          <span className="cmp-ess-name">{hero.name}</span>
          <span className="cmp-ess-level">Lv {levelOf(entry)}</span>
        </div>
        {entries.length > 1 && (
          <button className="cmp-ess-arrow is-next" aria-label="Next hero" onClick={() => go(1)}>
            ▶
          </button>
        )}
      </div>
      {entries.length > 1 && (
        <div className="cmp-ess-dots" aria-hidden="true">
          {entries.map((e, i) => (
            <i key={e.rosterId} className={i === index ? 'is-on' : ''} />
          ))}
        </div>
      )}
      <div className="cmp-ess-budget">
        <span className="cmp-ess-track" aria-label={`${held} of ${open} raises poured${evolves.length ? `, evolves at ${evolves.join(' and ')}` : ''}`}>
          <span className="cmp-ess-segs">
            {Array.from({ length: open }, (_, i) => (
              <i key={i} className={i < held ? 'is-used' : ''} />
            ))}
          </span>
          {evolves.map((at) => (
            <span key={at} className={`cmp-ess-evolve${held >= at ? ' is-reached' : ''}`} style={{ '--at': at / open } as CSSProperties}>
              ★
            </span>
          ))}
        </span>
        <span className={`cmp-ess-price${(state.essence[type] ?? 0) < cost ? ' is-short' : ''}`} aria-label={`Costs ${cost} ${type} essence`}>
          <span className="cmp-ess-price-label">Cost</span>
          <img src={essenceIcon(type)} alt="" draggable={false} />
          <b>{cost}</b>
        </span>
      </div>
      <div className="cmp-ess-tubes">
        {POUR_STATS.map((stat, i) => {
          const steps = entry.essenceSteps?.[stat] ?? 0;
          const start = GRADE_START[hero.growthGrades?.[stat as GrowthStatKey] ?? 'B'];
          const live = pourRefusal(state, entry, hero, stat) === null;
          const hit = landed?.stat === stat ? landed.key : undefined;
          return (
            <button
              key={stat}
              className={`cmp-ess-tube${live ? '' : ' is-off'}`}
              data-stat={stat}
              style={{ '--stat-color': STAT_COLORS[stat] } as CSSProperties}
              aria-label={`Raise ${STAT_LABELS[stat]} with ${type} essence, raised ${steps} times`}
              onPointerDown={(e) => {
                e.preventDefault();
                press(stat);
              }}
              onPointerUp={stop}
              onPointerLeave={stop}
              onPointerCancel={stop}
            >
              <span className="cmp-ess-stat">
                <StatGlyph stat={stat} />
                {STAT_LABELS[stat]}
              </span>
              <span className="cmp-ess-glass">
                <span className="cmp-ess-liquid" style={{ width: `${(start + (steps / STAT_STEP_CAP) * (1 - start)) * 100}%` }} />
                <span className="cmp-ess-natural" style={{ width: `${start * 100}%` }} />
                {Array.from({ length: STAT_STEP_CAP - 1 }, (_, n) => (
                  <i key={n} className={`cmp-ess-notch${n < steps ? ' is-full' : ''}`} style={{ left: `${(start + ((n + 1) / STAT_STEP_CAP) * (1 - start)) * 100}%` }} />
                ))}
                {hit && <span key={`s${hit}`} className="cmp-ess-splash" style={{ left: `${(start + (steps / STAT_STEP_CAP) * (1 - start)) * 100}%` }} />}
              </span>
              <span key={hit} className={`cmp-ess-value${hit ? ' is-landed' : ''}`}>{stats[stat]}</span>
              {hit && (
                <span key={`p${hit}`} className="cmp-ess-plus">
                  +{landed!.amount}
                </span>
              )}
            </button>
          );
        })}
        {landed && landedIndex >= 0 && (
          <span key={landed.key} className="cmp-ess-stream" style={{ '--to': landedIndex } as CSSProperties} aria-hidden="true">
            {Array.from({ length: SHARDS }, (_, n) => (
              <img key={n} src={essenceIcon(type)} alt="" draggable={false} style={{ '--n': n } as CSSProperties} />
            ))}
          </span>
        )}
      </div>
      {toast && (
        <span key={toast.key} className="cmp-pour-toast" onAnimationEnd={() => setToast(null)}>
          {toast.text}
        </span>
      )}
    </div>
  );
}
