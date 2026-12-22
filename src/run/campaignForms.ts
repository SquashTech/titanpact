// Evolution forms in the campaign (docs/campaign.md §9, §9a, §15): each of a hero's two forms opens when its
// road on the move tree is walked, taken the moment it is or later from its sheet. An open form is worn by switching at camp, free.

import type { RosterEntry } from './state';
import type { CampaignState } from './campaign';
import { forms, type FormDefinition } from '../data/forms';
import { roadLeft } from './moveBoard';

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
  | { kind: 'locked'; moves: number };

/** A form: worn, open to switch to, ready to unlock, or the moves left on its road. */
export function formStatus(state: CampaignState, entry: RosterEntry, formId: string): FormStatus {
  if (entry.formId === formId) return { kind: 'worn' };
  const open = unlockedForms(state, entry.rosterId);
  if (open.includes(formId)) return { kind: 'open' };
  const road = formsFor(entry.heroId).findIndex((f) => f.id === formId);
  if (road < 0) return { kind: 'locked', moves: Infinity };
  const left = roadLeft(entry, road as 0 | 1);
  return left === 0 ? { kind: 'ready' } : { kind: 'locked', moves: left };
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
