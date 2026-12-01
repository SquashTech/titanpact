// The lead pick (2026-09-28, per user direction; on the field since 2026-11-28): a run fight opens
// with the enemy's leads on the field and the whole roster standing on the player's half in two
// ranks, dealt as cards (2026-11-30). A tap stands a hero in its lead slot; Battle! sends them on.

import type { CSSProperties } from 'react';
import type { Combatant } from '../../engine/state';
import { effectiveTypes } from '../../engine/state';
import type { HeroDefinition, TypeId } from '../../engine/content';
import { HeroPortrait } from '../shared/HeroPortrait';
import { HeroCard } from '../shared/HeroCard';
import { BlessingMark } from '../shared/BlessingMark';
import { MatchupRow } from '../shared/MatchupArrows';
import { useLongPress } from '../shared/MoveTile';
import './leadPick.css';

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
  index,
  picked,
  down,
  guide,
  enemyTypes,
  onActivate,
  onInspect,
}: {
  entry: LeadPickHero;
  index: number;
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
  const types = effectiveTypes(hero, combatant);
  return (
    <HeroCard
      heroId={hero.id}
      name={hero.name}
      type={types[0]}
      pathId={combatant.formPathId}
      level={level}
      hp={maxHp > 0 ? Math.max(0, hp) / maxHp : 0}
      down={down}
      size="sm"
      deal={index}
      className={`lead-card${picked ? ' is-picked' : ''}${guide === 'lit' ? ' is-guided' : guide === 'dim' ? ' is-guide-dim' : ''}`}
      style={{ '--deal-i': index } as CSSProperties}
      corner={down ? undefined : <MatchupRow heroTypes={types} enemyTypes={enemyTypes} />}
      plate={combatant.blessed ? <BlessingMark className="squad-slot-blessing" /> : undefined}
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
    />
  );
}

/** The roster as a hand of cards, dealt onto the player's half of the field. */
export function LeadFormation({ candidates, fallen, enemyTypes, picks, onToggle, onInspect, guided }: Props) {
  const nextGuided = guided?.find((id) => !picks.includes(id)) ?? null;
  const all = [...candidates.map((entry) => ({ entry, down: false })), ...fallen.map((entry) => ({ entry, down: true }))];
  return (
    <div className="lead-formation">
      {all.map(({ entry, down }, index) => {
        const id = entry.combatantId;
        return (
          <Stander
            key={id}
            entry={entry}
            index={index}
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

/** A picked lead set down on its spot as the card it was in the hand; a tap picks it back up. */
export function LeadPlacedCard({ entry, enemyTypes, onToggle }: { entry: LeadPickHero; enemyTypes: Props['enemyTypes']; onToggle: (combatantId: string) => void }) {
  const { hero, combatant, level, maxHp } = entry;
  const types = effectiveTypes(hero, combatant);
  return (
    <HeroCard
      heroId={hero.id}
      name={hero.name}
      type={types[0]}
      pathId={combatant.formPathId}
      level={level}
      hp={maxHp > 0 ? Math.max(0, combatant.currentHp) / maxHp : 0}
      size="sm"
      className="lead-placed-card"
      corner={<MatchupRow heroTypes={types} enemyTypes={enemyTypes} />}
      role="button"
      tabIndex={0}
      aria-label={`${hero.name}, leading — tap to un-pick`}
      onClick={() => onToggle(entry.combatantId)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onToggle(entry.combatantId);
        }
      }}
    />
  );
}
