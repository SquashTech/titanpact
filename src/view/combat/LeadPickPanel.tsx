// The lead pick (2026-09-28, per user direction; on the field since 2026-11-28): a run fight opens
// with the enemy's leads on the field and the whole roster standing on the player's half in two
// ranks. A tap steps a hero into a lead spot; Battle! in the console's bottom row sends them on.

import type { CSSProperties } from 'react';
import type { Combatant } from '../../engine/state';
import { effectiveTypes } from '../../engine/state';
import type { HeroDefinition, TypeId } from '../../engine/content';
import { HeroPortrait } from '../shared/HeroPortrait';
import { BlessingMark } from '../shared/BlessingMark';
import { MatchupRow } from '../shared/MatchupArrows';
import { hpTier } from '../shared/StatBars';
import { useLongPress } from '../shared/MoveTile';

export interface LeadPickHero {
  combatantId: string;
  hero: HeroDefinition;
  combatant: Combatant;
  level: number;
  maxHp: number;
  maxMana: number;
}

interface Props {
  /** Standing heroes, in roster order. */
  candidates: readonly LeadPickHero[];
  /** Heroes the act left down, in roster order. */
  fallen: readonly LeadPickHero[];
  /** The enemy leads' typings in slot order — one arrow each over every hero. */
  enemyTypes: readonly (readonly TypeId[])[];
  picks: readonly string[];
  onToggle: (combatantId: string) => void;
  onInspect: (combatantId: string) => void;
  /** A guided pick: only these can lead, and the next of them still to pick wears the guide's mark. */
  guided?: readonly string[];
}

export const LEAD_COUNT = 2;

function Stander({
  entry,
  picked,
  down,
  guide,
  enemyTypes,
  onActivate,
  onInspect,
}: {
  entry: LeadPickHero;
  picked: boolean;
  down: boolean;
  guide?: 'lit' | 'dim';
  enemyTypes: Props['enemyTypes'];
  onActivate: () => void;
  onInspect: () => void;
}) {
  const press = useLongPress(onInspect, onActivate);
  const { hero, combatant, level, maxHp } = entry;
  const hp = down ? 0 : combatant.currentHp;
  const fraction = maxHp > 0 ? Math.max(0, hp) / maxHp : 0;
  return (
    <div
      className={`lead-stander${picked ? ' is-picked' : ''}${down ? ' is-down' : ''}${guide === 'lit' ? ' is-guided' : guide === 'dim' ? ' is-guide-dim' : ''}`}
      role="button"
      tabIndex={0}
      aria-pressed={down ? undefined : picked}
      aria-label={`${hero.name}, level ${level}, ${hp} of ${maxHp} HP — ${down ? 'down, hold to review' : `${picked ? 'leading, tap to un-pick' : 'tap to lead'}, hold to review`}`}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onActivate();
        }
      }}
      {...press}
    >
      <span className="lead-stander-over">
        {down ? <span className="lead-stander-down">Down</span> : <MatchupRow heroTypes={effectiveTypes(hero, combatant)} enemyTypes={enemyTypes} />}
      </span>
      <HeroPortrait heroId={hero.id} pathId={combatant.formPathId} className="lead-stander-art" />
      <span className="lead-stander-name">
        {hero.name}
        {combatant.blessed && <BlessingMark className="squad-slot-blessing" />}
      </span>
      <span className={`lead-stander-hp ${hpTier(fraction)}`} style={{ '--f': fraction } as CSSProperties} />
    </div>
  );
}

/** The roster in two ranks on the player's half of the field. */
export function LeadFormation({ candidates, fallen, enemyTypes, picks, onToggle, onInspect, guided }: Props) {
  const nextGuided = guided?.find((id) => !picks.includes(id)) ?? null;
  const all = [...candidates.map((entry) => ({ entry, down: false })), ...fallen.map((entry) => ({ entry, down: true }))];
  return (
    <div className="lead-formation">
      {all.map(({ entry, down }) => {
        const id = entry.combatantId;
        return (
          <Stander
            key={id}
            entry={entry}
            picked={picks.includes(id)}
            down={down}
            enemyTypes={enemyTypes}
            guide={!guided ? undefined : id === nextGuided ? 'lit' : guided.includes(id) ? undefined : 'dim'}
            onActivate={() => !down && (!guided || guided.includes(id)) && onToggle(id)}
            onInspect={() => onInspect(id)}
          />
        );
      })}
    </div>
  );
}

/** A lead spot in the ally row: a dashed ring, or the hero picked into it (a tap steps it back). */
export function LeadSpot({ entry, onToggle }: { entry: LeadPickHero | null; onToggle: (combatantId: string) => void }) {
  if (!entry) return <div className="lead-spot" aria-hidden="true" />;
  return (
    <button type="button" className="lead-spot is-filled" onClick={() => onToggle(entry.combatantId)} aria-label={`${entry.hero.name}, leading — tap to un-pick`}>
      <HeroPortrait heroId={entry.hero.id} pathId={entry.combatant.formPathId} className="lead-spot-art" />
      <span className="lead-spot-name">{entry.hero.name}</span>
    </button>
  );
}
