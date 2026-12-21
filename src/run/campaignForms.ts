// Evolution forms in the campaign (docs/campaign.md §9, §9a): essence poured into a hero opens one of its
// two forms, picked the moment the pour crosses it or later from its sheet. An eraser takes them back (essence.ts). An open form is worn by switching at camp, free.

import type { RosterEntry } from './state';
import type { CampaignState } from './campaign';
import { forms, type FormDefinition } from '../data/forms';

/** Essence steps poured that open the first form, then the second: first-pass, opened by levels 30 and 54 (mid-campaign, then its last chapters). */
export const FORM_STEPS: readonly number[] = [9, 16];

const stepsPoured = (entry: RosterEntry) => Object.values(entry.essenceSteps ?? {}).reduce((sum, n) => sum + (n ?? 0), 0);

export function formsFor(heroId: string): readonly FormDefinition[] {
  return forms[heroId] ?? [];
}

export function unlockedForms(state: CampaignState, rosterId: string): readonly string[] {
  return state.forms[rosterId] ?? [];
}

export type FormStatus =
  | { kind: 'worn' }
  | { kind: 'open' }
  | { kind: 'ready' }
  | { kind: 'locked'; steps: number };

/** A form: worn, open to switch to, ready to unlock, or the steps poured it waits for. */
export function formStatus(state: CampaignState, entry: RosterEntry, formId: string): FormStatus {
  if (entry.formId === formId) return { kind: 'worn' };
  const open = unlockedForms(state, entry.rosterId);
  if (open.includes(formId)) return { kind: 'open' };
  const steps = FORM_STEPS[open.length];
  return steps !== undefined && stepsPoured(entry) >= steps ? { kind: 'ready' } : { kind: 'locked', steps: steps ?? Infinity };
}

/** Wears a form: its look, its typing in the secondary slot (the primary itself for a mono form), its points. */
export function wearForm(entry: RosterEntry, form: FormDefinition): RosterEntry {
  return { ...entry, formId: form.id, evolutionTypeGraft: form.types[1] ?? form.types[0], evolutionStatGrants: { ...form.statGrants } };
}

function withEntry(state: CampaignState, rosterId: string, update: (entry: RosterEntry) => RosterEntry): CampaignState {
  return { ...state, roster: state.roster.map((e) => (e.rosterId === rosterId ? update(e) : e)) };
}

/** A hero with a form to open now. */
export function canEvolve(state: CampaignState, entry: RosterEntry): boolean {
  return formsFor(entry.heroId).some((f) => formStatus(state, entry, f.id).kind === 'ready');
}

/** Opens the form and wears it, wherever the hero is. Refused unless the form is ready. */
export function unlockForm(state: CampaignState, rosterId: string, formId: string): CampaignState {
  const entry = state.roster.find((e) => e.rosterId === rosterId);
  const form = entry && formsFor(entry.heroId).find((f) => f.id === formId);
  if (!entry || !form || formStatus(state, entry, formId).kind !== 'ready') return state;
  const opened = { ...state, forms: { ...state.forms, [rosterId]: [...unlockedForms(state, rosterId), formId] } };
  return withEntry(opened, rosterId, (e) => wearForm(e, form));
}

/** Changes to an open form, free, at camp. */
export function switchForm(state: CampaignState, rosterId: string, formId: string): CampaignState {
  const entry = state.roster.find((e) => e.rosterId === rosterId);
  const form = entry && formsFor(entry.heroId).find((f) => f.id === formId);
  if (!entry || !form || state.expedition || !unlockedForms(state, rosterId).includes(formId)) return state;
  return withEntry(state, rosterId, (e) => wearForm(e, form));
}
