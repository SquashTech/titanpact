// The lead pick (2026-09-28, per user direction): a run fight opens with the enemy's leads on the
// field and the player's two slots empty, and this panel sits in the console until the player has
// chosen who answers them. It replaced a screen before the fight that scouted the whole enemy party
// and asked for the leads blind to which two would open. The whole roster is here, HP as the fight
// has it and an arrow against each enemy lead, and the downed are drawn down.
// Take the Field is the console's bottom row, where Back sits while a target is chosen.

import type { CSSProperties, ReactNode } from 'react';
import type { Combatant } from '../../engine/state';
import { effectiveTypes } from '../../engine/state';
import type { HeroDefinition, TypeId } from '../../engine/content';
import { getTypeColor } from './typeColors';
import { HeroPortrait } from '../shared/HeroPortrait';
import { TypeBadge } from '../shared/TypeBadge';
import { BlessingMark } from '../shared/BlessingMark';
import { MatchupRow } from '../shared/MatchupArrows';
import { ManaCost } from '../shared/ManaCost';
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
  /** The enemy leads' typings in slot order — one arrow each on every cell. */
  enemyTypes: readonly (readonly TypeId[])[];
  picks: readonly string[];
  onToggle: (combatantId: string) => void;
  onInspect: (combatantId: string) => void;
  /** A guided pick: only these can lead, and the next of them still to pick wears the guide's mark. */
  guided?: readonly string[];
}

export const LEAD_COUNT = 2;

function LeadCell({
  entry,
  pickSlot,
  down,
  guide,
  onActivate,
  onInspect,
  children,
}: {
  entry: LeadPickHero;
  /** 1 or 2 — the field slot this hero leads into, left then right — or null when not picked. */
  pickSlot: number | null;
  down: boolean;
  guide?: 'lit' | 'dim';
  onActivate: () => void;
  onInspect: () => void;
  children: ReactNode;
}) {
  const press = useLongPress(onInspect, onActivate);
  const { hero, level } = entry;
  const picked = pickSlot !== null;
  return (
    <div
      className={`lead-card${picked ? ' is-picked' : ''}${down ? ' is-down' : ''}${guide === 'lit' ? ' is-guided' : guide === 'dim' ? ' is-guide-dim' : ''}`}
      style={{ '--plate-color': getTypeColor(hero.types[0]) } as CSSProperties}
      role="button"
      tabIndex={0}
      aria-pressed={down ? undefined : picked}
      aria-label={`${hero.name}, level ${level} — ${down ? 'down, hold to review' : `${picked ? 'leading, tap to un-pick' : 'tap to lead'}, hold to review`}`}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onActivate();
        }
      }}
      {...press}
    >
      {children}
      {picked && (
        <span className="lead-card-pick" aria-hidden="true">
          {pickSlot}
        </span>
      )}
    </div>
  );
}

/** The battlefield's nameplate: HP's number inside its bar, mana a thread under it and a gem at its end. */
function LeadPlate({ hp, maxHp, mana, maxMana }: { hp: number; maxHp: number; mana: number; maxMana: number }) {
  const hpFraction = maxHp > 0 ? Math.max(0, hp) / maxHp : 0;
  return (
    <span className="lead-plate" aria-label={`${hp} of ${maxHp} HP, ${mana} of ${maxMana} Mana`}>
      <span className={`lead-plate-hp ${hpTier(hpFraction)}`} style={{ '--f': hpFraction } as CSSProperties}>
        <b>{hp > 0 ? hp : 'KO'}</b>
      </span>
      <span className="lead-plate-mp" style={{ '--f': maxMana > 0 ? mana / maxMana : 0 } as CSSProperties} />
      <ManaCost cost={mana} size="sm" className="lead-plate-gem" />
    </span>
  );
}

export function LeadPickPanel({ candidates, fallen, enemyTypes, picks, onToggle, onInspect, guided }: Props) {
  const required = Math.min(LEAD_COUNT, candidates.length);
  const nextGuided = guided?.find((id) => !picks.includes(id)) ?? null;

  function cell(entry: LeadPickHero, down: boolean) {
    const { combatantId, hero, combatant, level, maxHp, maxMana } = entry;
    const types = effectiveTypes(hero, combatant);
    return (
      <LeadCell
        key={combatantId}
        entry={entry}
        pickSlot={picks.includes(combatantId) ? picks.indexOf(combatantId) + 1 : null}
        down={down}
        guide={!guided ? undefined : combatantId === nextGuided ? 'lit' : guided.includes(combatantId) ? undefined : 'dim'}
        onActivate={() => !down && (!guided || guided.includes(combatantId)) && onToggle(combatantId)}
        onInspect={() => onInspect(combatantId)}
      >
        <HeroPortrait heroId={hero.id} pathId={combatant.formPathId} className="lead-card-portrait" />
        {/* The Blessing rides in the level's tag, after the number, as it does on the nameplate. */}
        <span className="lead-card-level">
          {level}
          {combatant.blessed && <BlessingMark className="squad-slot-blessing" />}
        </span>
        <span className="lead-card-row">
          <span className="lead-card-name">{hero.name}</span>
          {down ? <span className="lead-card-down">Down</span> : <MatchupRow heroTypes={types} enemyTypes={enemyTypes} />}
        </span>
        {/* Glyph-only; long press reads the names. */}
        <span className="lead-card-types">
          {types.map((t) => (
            <TypeBadge key={t} type={t} iconOnly />
          ))}
        </span>
        <LeadPlate hp={down ? 0 : combatant.currentHp} maxHp={maxHp} mana={Math.min(combatant.currentMana, maxMana)} maxMana={maxMana} />
      </LeadCell>
    );
  }

  return (
    <div className="action-panel target-panel lead-pick-panel">
      <div className="target-panel-header">
        <span className="target-panel-title">{required > 1 ? 'Choose your leads' : 'Choose your lead'}</span>
        <span className="lead-pick-slots" aria-label={`${picks.length} of ${required} chosen`}>
          {Array.from({ length: required }, (_, i) => {
            const chosen = candidates.find((entry) => entry.combatantId === picks[i]);
            return chosen ? (
              <span key={i} className="lead-pick-slot is-filled">
                <HeroPortrait heroId={chosen.hero.id} pathId={chosen.combatant.formPathId} className="lead-pick-slot-art" />
              </span>
            ) : (
              <span key={i} className="lead-pick-slot" />
            );
          })}
        </span>
      </div>
      <div className={`lead-pick-grid${picks.length >= required ? ' is-full' : ''}`}>
        {candidates.map((entry) => cell(entry, false))}
        {fallen.map((entry) => cell(entry, true))}
      </div>
    </div>
  );
}
