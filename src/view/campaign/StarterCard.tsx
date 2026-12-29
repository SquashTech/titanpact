// A starter held up as a foil card at the first pick: its look, role, innate, kit and the two forms
// it will grow into, shown dark until they are earned.
import type { CSSProperties } from 'react';
import { rosterHeroes } from '../../data/content';
import { moves } from '../../data/moves';
import { passives } from '../../data/passives';
import { forms } from '../../data/forms';
import { heroRoles } from '../../data/heroRoles';
import { QUILL_ON_STARTER } from '../../data/quillLines';
import { HeroPortrait } from '../shared/HeroPortrait';
import { TypeBadge } from '../shared/TypeBadge';
import { PassiveReadout } from '../shared/passiveIcons';
import { MoveButtonReplica } from '../shared/MoveTile';
import { PlateButton } from '../shared/PlateButton';
import { evolutionArt } from '../shared/evolutionArt';
import { getTypeColor } from '../combat/typeColors';
import './StarterCard.css';

/** `go`: the button's words, when picking them means more than a tap. */
export function StarterCard({ heroId, go, onBack, onChoose }: { heroId: string; go?: string; onBack: () => void; onChoose: () => void }) {
  const hero = rosterHeroes[heroId];
  const type = hero.types[0];
  const caster = { wisdom: hero.baseStats.wisdom, types: hero.types, stats: hero.baseStats };
  const innate = hero.passiveIds?.[0];
  const role = heroRoles[heroId];
  return (
    <div className="stc-veil" onClick={onBack}>
      <button className="stc-back" aria-label="Back" onClick={onBack}>
        ‹
      </button>
      <div className="stc-card" style={{ '--stc-color': getTypeColor(type) } as CSSProperties} onClick={(e) => e.stopPropagation()}>
        <span className="stc-foil" />
        <div className="stc-head">
          <h3>{hero.name}</h3>
          <TypeBadge type={type} />
        </div>
        <div className="stc-window">
          <HeroPortrait heroId={heroId} className="stc-art" />
          {role && <span className="stc-role">{role}</span>}
        </div>
        {QUILL_ON_STARTER[heroId] && <p className="stc-flavour">“{QUILL_ON_STARTER[heroId]}”</p>}
        {innate && passives[innate] && <PassiveReadout passive={passives[innate]} />}
        <div className="stc-moves">
          {hero.moveIds.map((id) => (
            <MoveButtonReplica key={id} move={moves[id]} caster={caster} />
          ))}
        </div>
        {forms[heroId] && (
          <div className="stc-forms">
            <span>Grows into</span>
            {forms[heroId].map((form) => evolutionArt[form.id] && <img key={form.id} src={evolutionArt[form.id]} alt="" draggable={false} />)}
          </div>
        )}
      </div>
      <div className="stc-go" onClick={(e) => e.stopPropagation()}>
        <PlateButton className="cmp-coach-go" onClick={onChoose}>
          {go ?? `Choose ${hero.name}`}
        </PlateButton>
      </div>
    </div>
  );
}
