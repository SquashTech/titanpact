// Packs (docs/packs.md): copies of several heroes at once, every one of them taken. The map's two pack
// seats hold one pack a tile; the Shop sells them as a ware.

import { HERO_ROLES, heroRoles, type HeroRole } from '../data/heroRoles';
import type { HeroDefinition, TypeId } from '../engine/content';
import { createRng, nextFloat } from '../engine/rng/seededRng';
import { MAX_COPIES } from './mastery';
import type { MapNode, RunMap } from './map';
import { heldEntries, rosterFull, type RunState } from './state';

export type PackTheme = { kind: 'role'; role: HeroRole } | { kind: 'type'; type: TypeId } | { kind: 'held' };

/** A pack's copies, dealt one share a hero, biggest first: three heroes, fifteen copies (docs/ranks.md). */
export const PACK_SPLIT: readonly number[] = [8, 4, 3];
export const PACK_COPIES = PACK_SPLIT.length;

/** How often a pack's copy goes to a hero already held below the cap, when the theme has one. */
export const PACK_HELD_LEAN = 0.5;

export const ROLE_NAMES: Readonly<Record<HeroRole, string>> = { fighter: 'Fighters', caster: 'Casters', support: 'Supports', tank: 'Tanks' };

export function packName(theme: PackTheme): string {
  if (theme.kind === 'role') return ROLE_NAMES[theme.role];
  if (theme.kind === 'type') return theme.type;
  return 'Your Heroes';
}

export function themeFits(theme: PackTheme, hero: HeroDefinition): boolean {
  if (theme.kind === 'role') return heroRoles[hero.id] === theme.role;
  if (theme.kind === 'type') return hero.types.includes(theme.type);
  return true;
}

function seedOf(map: RunMap, key: string): () => number {
  let h = 0x811c9dc5 ^ map.seed;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 0x01000193);
  let state = createRng(h >>> 0);
  return () => {
    const step = nextFloat(state);
    state = step.nextState;
    return step.value;
  };
}

/** A pack seat's tiles, left to right: a role and a type the roster fields, in an order drawn off the map. */
export function packSeatThemes(run: RunState, row: number, catalog: Record<string, HeroDefinition>): PackTheme[] {
  const map = run.map!;
  const random = seedOf(map, `pack:${row}`);
  const role: PackTheme = { kind: 'role', role: HERO_ROLES[Math.floor(random() * HERO_ROLES.length)] };
  const fielded = [...new Set(run.roster.flatMap((r) => catalog[r.heroId]?.types ?? []))].sort();
  const types = fielded.length > 0 ? fielded : [...new Set(Object.values(catalog).flatMap((h) => h.types))].sort();
  const type: PackTheme = { kind: 'type', type: types[Math.floor(random() * types.length)] };
  return random() < 0.5 ? [role, type] : [type, role];
}

/** Tiles that open as a pack: the pack seat, and an older save's patron seat or Academy on the same rows. */
export const PACK_NODE_TYPES: readonly MapNode['type'][] = ['packReward', 'patronSeat', 'academyReward'];

/** The pack a pack-seat tile holds. */
export function packThemeOf(run: RunState, node: MapNode, catalog: Record<string, HeroDefinition>): PackTheme | null {
  if (!PACK_NODE_TYPES.includes(node.type)) return null;
  const themes = packSeatThemes(run, node.row, catalog);
  return themes[node.col % themes.length] ?? null;
}

/** The heroes a pack deals a copy to: distinct, leaning toward heroes held below the cap. */
export function packHeroIds(theme: PackTheme, run: RunState, catalog: Record<string, HeroDefinition>, random: () => number): string[] {
  const barred = new Set(run.departedHeroIds ?? []);
  const heldIds = new Set(heldEntries(run).map((r) => r.heroId));
  const capped = new Set(heldEntries(run).filter((r) => r.copies >= MAX_COPIES).map((r) => r.heroId));
  const fits = Object.values(catalog).filter((h) => themeFits(theme, h) && !barred.has(h.id) && !capped.has(h.id));
  const held = fits.filter((h) => heldIds.has(h.id)).map((h) => h.id);
  // A full roster is dealt heroes it holds; a new face only when the theme has none of them (and is Pages).
  const full = rosterFull(run) && held.length > 0;
  const fresh = theme.kind === 'held' || full ? [] : fits.filter((h) => !heldIds.has(h.id)).map((h) => h.id);
  const out: string[] = [];
  const take = (pool: string[]) => pool.splice(Math.floor(random() * pool.length), 1)[0];
  while (out.length < PACK_COPIES && held.length + fresh.length > 0) {
    const fromHeld = held.length > 0 && (fresh.length === 0 || random() < PACK_HELD_LEAN);
    out.push(fromHeld ? take(held) : take(fresh));
  }
  return out;
}
