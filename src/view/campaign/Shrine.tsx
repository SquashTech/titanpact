import { useState, type CSSProperties } from 'react';
import { rosterHeroes } from '../../data/content';
import type { StatKey, TypeId } from '../../engine/content';
import { levelOf } from '../../run/growth';
import { formIdFor } from '../../run/progression';
import type { RosterEntry } from '../../run/state';
import type { CampaignState } from '../../run/campaign';
import { formStatus, formsFor, sigilKey, switchForm, unlockForm, type Sigil } from '../../run/campaignForms';
import type { FormDefinition } from '../../data/forms';
import { STAT_LABELS } from '../shared/StatBars';
import { HeroPortrait } from '../shared/HeroPortrait';
import { TypeBadge } from '../shared/TypeBadge';
import { EvolutionRite } from '../shared/EvolutionRite';
import { getTypeColor } from '../combat/typeColors';
import { playSfx } from '../../audio/sfx';
import { SigilIcon, sigilName } from './SigilIcon';

export function SigilChip({ sigil, count }: { sigil: Sigil; count?: number }) {
  return (
    <span className="cmp-sigil" title={sigilName(sigil)}>
      <SigilIcon sigil={sigil} />
      {count !== undefined && <span className="cmp-sigil-count">×{count}</span>}
    </span>
  );
}

const canEvolve = (state: CampaignState, entry: RosterEntry) => formsFor(entry.heroId).some((f) => formStatus(state, entry, f.id).kind === 'ready');

const formTint = (form: FormDefinition): CSSProperties =>
  ({ '--path-lead': getTypeColor(form.types[1] ?? form.types[0]), '--path-trail': getTypeColor(form.types[0]) }) as CSSProperties;

/** The Shrine: who can evolve stands lit up front; everyone else waits small behind, a tap away from their forms. */
export function Shrine({ state, onChange, onBack }: { state: CampaignState; onChange: (next: CampaignState) => void; onBack: () => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const [rite, setRite] = useState<{ entry: RosterEntry; form: FormDefinition } | null>(null);

  const held = Object.entries(state.sigils)
    .filter(([, n]) => n > 0)
    .map(([key, n]) => {
      const [type, tier] = key.split(':');
      return { sigil: { type: type as TypeId, tier: Number(tier) }, n };
    });
  const withForms = state.roster.filter((e) => formsFor(e.heroId).length > 0);
  const ready = withForms.filter((e) => canEvolve(state, e));
  const waiting = withForms.filter((e) => !canEvolve(state, e));
  const openEntry = open ? state.roster.find((e) => e.rosterId === open) : undefined;

  const pick = (rosterId: string) => {
    playSfx('ui.select');
    setOpen(rosterId);
  };

  return (
    <div className="cmp-screen cmp-shrine">
      <h2 className="cmp-title">Shrine</h2>
      {held.length > 0 && (
        <div className="cmp-sigil-row">
          {held.map(({ sigil, n }) => (
            <SigilChip key={sigilKey(sigil)} sigil={sigil} count={n} />
          ))}
        </div>
      )}

      {ready.length > 0 && (
        <div className="cmp-shrine-ready-row">
          {ready.map((entry) => {
            const hero = rosterHeroes[entry.heroId];
            return (
              <button
                key={entry.rosterId}
                className="cmp-shrine-ready"
                data-roster={entry.rosterId}
                style={{ '--glow': getTypeColor(hero.types[0]) } as CSSProperties}
                onClick={() => pick(entry.rosterId)}
              >
                <span className="cmp-shrine-rays" aria-hidden="true" />
                <span className="cmp-shrine-halo" aria-hidden="true" />
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <span key={i} className="cmp-shrine-mote" style={{ '--i': i } as CSSProperties} aria-hidden="true" />
                ))}
                <HeroPortrait heroId={hero.id} pathId={formIdFor(entry)} className="cmp-shrine-ready-portrait" />
                <span className="cmp-shrine-ready-name">{hero.name}</span>
                <span className="cmp-shrine-ribbon">Can evolve!</span>
              </button>
            );
          })}
        </div>
      )}

      {waiting.length > 0 && (
        <div className="cmp-shrine-waiting">
          {waiting.map((entry) => (
            <button key={entry.rosterId} className="cmp-shrine-small" data-roster={entry.rosterId} onClick={() => pick(entry.rosterId)}>
              <HeroPortrait heroId={entry.heroId} pathId={formIdFor(entry)} className="cmp-shrine-small-portrait" />
              <span className="cmp-shrine-small-level">Lv {levelOf(entry)}</span>
            </button>
          ))}
        </div>
      )}

      <div className="cmp-actions">
        <button className="cmp-quiet-button" onClick={onBack}>
          Back to camp
        </button>
      </div>

      {openEntry && !rite && (
        <Altar
          state={state}
          entry={openEntry}
          onClose={() => setOpen(null)}
          onEvolve={(form) => {
            setRite({ entry: openEntry, form });
            onChange(unlockForm(state, openEntry.rosterId, form.id));
          }}
          onSwitch={(form) => {
            playSfx('equip');
            onChange(switchForm(state, openEntry.rosterId, form.id));
          }}
        />
      )}

      {rite && (
        <EvolutionRite
          heroId={rite.entry.heroId}
          fromPathId={formIdFor(rite.entry) ?? undefined}
          pathId={rite.form.id}
          name={rosterHeroes[rite.entry.heroId].name}
          formName={rite.form.name}
          types={rite.form.types}
          tint={formTint(rite.form)}
          onDone={() => {
            setRite(null);
            setOpen(null);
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
    </div>
  );
}

/** One hero's two forms: a ready one picked and then evolved into, an open one worn for free, a locked one's needs. */
function Altar({ state, entry, onClose, onEvolve, onSwitch }: { state: CampaignState; entry: RosterEntry; onClose: () => void; onEvolve: (form: FormDefinition) => void; onSwitch: (form: FormDefinition) => void }) {
  const hero = rosterHeroes[entry.heroId];
  const forms = formsFor(entry.heroId);
  const [picked, setPicked] = useState<string | null>(null);
  const pickedForm = forms.find((f) => f.id === picked);
  const ready = canEvolve(state, entry);

  return (
    <div className="cmp-altar-veil" onClick={onClose}>
      <div className={`cmp-altar${ready ? ' is-ready' : ''}`} style={{ '--glow': getTypeColor(hero.types[0]) } as CSSProperties} onClick={(e) => e.stopPropagation()}>
        <h3 className="cmp-altar-title">{ready ? `${hero.name} can evolve!` : hero.name}</h3>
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
                  ? () => onSwitch(form)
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
                {status.kind === 'locked' && (
                  <span className="cmp-form-needs">
                    <span className={status.haveLevel ? 'is-met' : undefined}>Lv {status.level}</span>
                    <span className={status.haveSigil ? 'is-met' : undefined}>
                      <SigilChip sigil={status.sigil} />
                    </span>
                  </span>
                )}
              </button>
            );
          })}
        </div>
        {pickedForm ? (
          <button
            className="evolve-button cmp-altar-go"
            style={{ ...formTint(pickedForm), '--path-trail': getTypeColor(hero.types[0]) } as CSSProperties}
            data-sfx="none"
            onClick={() => onEvolve(pickedForm)}
          >
            <span className="evolve-button-sheen" aria-hidden="true" />
            <span className="evolve-button-rays" aria-hidden="true" />
            <span className="evolve-button-label">
              <span className="evolve-button-kicker">Evolve into</span>
              <span className="evolve-button-name">{pickedForm.name}</span>
            </span>
          </button>
        ) : (
          <button className="cmp-quiet-button" onClick={onClose}>
            Back
          </button>
        )}
      </div>
    </div>
  );
}
