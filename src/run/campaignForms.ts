// Evolution forms in the campaign (docs/campaign.md §9, §9a): a boss clear drops a sigil of one of
// its dungeon's elements, and a sigil of a hero's own element and a level open one of its two forms.
// An open form is worn by switching at camp, free.

import type { TypeId } from '../engine/content';
import type { RosterEntry } from './state';
import type { CampaignState } from './campaign';
import { levelOf } from './growth';
import { forms, type FormDefinition } from '../data/forms';
import { rosterHeroes } from '../data/content';

/** The first form opens at this level with a Rank I sigil; the second at the next with a Rank II one. */
export const FORM_LEVELS: readonly number[] = [16, 30];

export interface Sigil {
  type: TypeId;
  /** The rank it dropped at: 1 opens a first form, 2 a second. */
  tier: number;
}

export const sigilKey = (sigil: Sigil): string => `${sigil.type}:${sigil.tier}`;

export function sigilCount(state: CampaignState, sigil: Sigil): number {
  return state.sigils[sigilKey(sigil)] ?? 0;
}

export function addSigil(state: CampaignState, sigil: Sigil): CampaignState {
  return { ...state, sigils: { ...state.sigils, [sigilKey(sigil)]: sigilCount(state, sigil) + 1 } };
}

export function formsFor(heroId: string): readonly FormDefinition[] {
  return forms[heroId] ?? [];
}

export function unlockedForms(state: CampaignState, rosterId: string): readonly string[] {
  return state.forms[rosterId] ?? [];
}

export type FormStatus =
  | { kind: 'worn' }
  | { kind: 'open' }
  | { kind: 'ready'; sigil: Sigil }
  | { kind: 'locked'; level: number; sigil: Sigil; haveLevel: boolean; haveSigil: boolean };

/** A Basic hero takes any element's sigil of the tier, the one held most; held none, it asks for a Basic one, meaning any. */
function sigilFor(state: CampaignState, type: TypeId, tier: number): Sigil {
  if (type !== 'Basic') return { type, tier };
  let best: Sigil = { type, tier };
  for (const key of Object.keys(state.sigils)) {
    const [held, heldTier] = key.split(':');
    const sigil = { type: held, tier: Number(heldTier) };
    if (sigil.tier === tier && sigilCount(state, sigil) > sigilCount(state, best)) best = sigil;
  }
  return best;
}

/** What the Shrine shows for a form: worn, open to switch to, ready to unlock, or what it still needs. */
export function formStatus(state: CampaignState, entry: RosterEntry, formId: string): FormStatus {
  if (entry.formId === formId) return { kind: 'worn' };
  const open = unlockedForms(state, entry.rosterId);
  if (open.includes(formId)) return { kind: 'open' };
  const step = open.length;
  const sigil = sigilFor(state, rosterHeroes[entry.heroId].types[0], step + 1);
  const level = FORM_LEVELS[step];
  const haveLevel = levelOf(entry) >= level;
  const haveSigil = sigilCount(state, sigil) > 0;
  return haveLevel && haveSigil ? { kind: 'ready', sigil } : { kind: 'locked', level, sigil, haveLevel, haveSigil };
}

/** Wears a form: its look, its typing in the secondary slot (the primary itself for a mono form), its points. */
export function wearForm(entry: RosterEntry, form: FormDefinition): RosterEntry {
  return { ...entry, formId: form.id, evolutionTypeGraft: form.types[1] ?? form.types[0], evolutionStatGrants: { ...form.statGrants } };
}

function withEntry(state: CampaignState, rosterId: string, update: (entry: RosterEntry) => RosterEntry): CampaignState {
  return { ...state, roster: state.roster.map((e) => (e.rosterId === rosterId ? update(e) : e)) };
}

/** Spends the sigil, opens the form and wears it. Refused unless the form is ready and the party is home. */
export function unlockForm(state: CampaignState, rosterId: string, formId: string): CampaignState {
  const entry = state.roster.find((e) => e.rosterId === rosterId);
  const form = entry && formsFor(entry.heroId).find((f) => f.id === formId);
  if (!entry || !form || state.expedition) return state;
  const status = formStatus(state, entry, formId);
  if (status.kind !== 'ready') return state;
  const key = sigilKey(status.sigil);
  const spent = { ...state, sigils: { ...state.sigils, [key]: state.sigils[key] - 1 }, forms: { ...state.forms, [rosterId]: [...unlockedForms(state, rosterId), formId] } };
  return withEntry(spent, rosterId, (e) => wearForm(e, form));
}

/** Changes to an open form, free, at camp. */
export function switchForm(state: CampaignState, rosterId: string, formId: string): CampaignState {
  const entry = state.roster.find((e) => e.rosterId === rosterId);
  const form = entry && formsFor(entry.heroId).find((f) => f.id === formId);
  if (!entry || !form || state.expedition || !unlockedForms(state, rosterId).includes(formId)) return state;
  return withEntry(state, rosterId, (e) => wearForm(e, form));
}

/** The sigil a boss clear drops: the dungeon's elements in turn by that rank's clears before it, at the rank's tier. */
export function bossSigil(drops: readonly TypeId[], rank: number, clearsBefore: number): Sigil | null {
  if (drops.length === 0) return null;
  return { type: drops[clearsBefore % drops.length], tier: Math.min(rank, FORM_LEVELS.length) };
}
