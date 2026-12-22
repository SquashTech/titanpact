import { useState, type CSSProperties, type ReactNode } from 'react';
import { rosterHeroes } from '../../data/content';
import type { StatKey } from '../../engine/content';
import { formIdFor } from '../../run/progression';
import type { RosterEntry } from '../../run/state';
import type { CampaignState } from '../../run/campaign';
import { formStatus, formsFor, switchForm, unlockForm } from '../../run/campaignForms';
import type { FormDefinition } from '../../data/forms';
import { STAT_LABELS } from '../shared/StatBars';
import { HeroPortrait } from '../shared/HeroPortrait';
import { TypeBadge } from '../shared/TypeBadge';
import { EvolutionRite } from '../shared/EvolutionRite';
import { getTypeColor } from '../combat/typeColors';
import { playSfx } from '../../audio/sfx';
import { closeOnTap, TapToClose } from './TapToClose';

const formTint = (form: FormDefinition): CSSProperties =>
  ({ '--path-lead': getTypeColor(form.types[1] ?? form.types[0]), '--path-trail': getTypeColor(form.types[0]) }) as CSSProperties;

/**
 * A hero's two forms: a ready one picked and then evolved into, an open one worn for free, a locked one's pours.
 * `children` stands where the Evolve button goes until a form is picked.
 */
export function FormsPanel({ state, entry, onChange, onRiteDone, children }: { state: CampaignState; entry: RosterEntry; onChange: (next: CampaignState) => void; onRiteDone?: () => void; children?: ReactNode }) {
  const hero = rosterHeroes[entry.heroId];
  const forms = formsFor(entry.heroId);
  const [picked, setPicked] = useState<string | null>(null);
  const [rite, setRite] = useState<{ from: string | undefined; form: FormDefinition } | null>(null);
  const pickedForm = forms.find((f) => f.id === picked && formStatus(state, entry, f.id).kind === 'ready');

  return (
    <>
      <div className="cmp-form-pair">
        {forms.map((form) => {
          const status = formStatus(state, entry, form.id);
          const tap =
            status.kind === 'ready'
              ? () => {
                  playSfx('ui.select');
                  setPicked(form.id);
                }
              : status.kind === 'open'
                ? () => {
                    playSfx('equip');
                    onChange(switchForm(state, entry.rosterId, form.id));
                  }
                : undefined;
          return (
            <button key={form.id} className={`cmp-form is-${status.kind}${picked === form.id ? ' is-picked' : ''}`} style={formTint(form)} onClick={tap} disabled={!tap}>
              <span className="cmp-form-stage">
                {status.kind === 'ready' && <span className="cmp-form-aura" aria-hidden="true" />}
                <HeroPortrait heroId={hero.id} pathId={form.id} className="cmp-form-portrait" />
              </span>
              <span className="cmp-form-name">{form.name}</span>
              <span className="cmp-row-meta">
                {form.types.map((t) => (
                  <TypeBadge key={t} type={t} iconOnly />
                ))}
              </span>
              <span className="cmp-form-stats">
                {Object.entries(form.statGrants).map(([stat, n]) => (
                  <span key={stat}>
                    +{n} {STAT_LABELS[stat as StatKey]}
                  </span>
                ))}
              </span>
              {status.kind === 'open' && <span className="cmp-form-act is-switch">Wear</span>}
              {status.kind === 'locked' && Number.isFinite(status.moves) && <span className="cmp-form-needs">{status.moves} to go</span>}
            </button>
          );
        })}
      </div>
      {pickedForm ? (
        <button
          className="evolve-button cmp-altar-go"
          style={{ ...formTint(pickedForm), '--path-trail': getTypeColor(hero.types[0]) } as CSSProperties}
          data-sfx="none"
          onClick={() => {
            setRite({ from: formIdFor(entry) ?? undefined, form: pickedForm });
            setPicked(null);
            onChange(unlockForm(state, entry.rosterId, pickedForm.id));
          }}
        >
          <span className="evolve-button-sheen" aria-hidden="true" />
          <span className="evolve-button-rays" aria-hidden="true" />
          <span className="evolve-button-label">
            <span className="evolve-button-kicker">Evolve into</span>
            <span className="evolve-button-name">{pickedForm.name}</span>
          </span>
        </button>
      ) : (
        children
      )}
      {rite && (
        <EvolutionRite
          heroId={entry.heroId}
          fromPathId={rite.from}
          pathId={rite.form.id}
          name={hero.name}
          formName={rite.form.name}
          types={rite.form.types}
          tint={formTint(rite.form)}
          onDone={() => {
            setRite(null);
            onRiteDone?.();
          }}
        >
          <span className="cmp-rite-gains">
            {Object.entries(rite.form.statGrants).map(([stat, n]) => (
              <span key={stat}>
                +{n} {STAT_LABELS[stat as StatKey]}
              </span>
            ))}
          </span>
        </EvolutionRite>
      )}
    </>
  );
}

/** Raised the moment a pour opens a form: evolve now, or later from its sheet. */
export function EvolveOffer({ state, entry, onChange, onDone }: { state: CampaignState; entry: RosterEntry; onChange: (next: CampaignState) => void; onDone: () => void }) {
  const hero = rosterHeroes[entry.heroId];
  return (
    <div className="cmp-altar-veil" onClick={closeOnTap(onDone)}>
      <div className="cmp-altar is-ready" data-keep-open style={{ '--glow': getTypeColor(hero.types[0]) } as CSSProperties}>
        <h3 className="cmp-altar-title">{hero.name} can evolve!</h3>
        <FormsPanel state={state} entry={entry} onChange={onChange} onRiteDone={onDone}>
          <TapToClose />
        </FormsPanel>
      </div>
    </div>
  );
}
