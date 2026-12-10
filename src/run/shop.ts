// The Shop (docs/pages.md §2–3): one an act, in the seat before the Guardian. Hero copies, an item
// and a pack, bought with Pages; a reroll redraws the shelf and climbs within a visit.

import { equipment, rollEquipmentDrops } from '../data/equipment';
import type { HeroDefinition, TypeId } from '../engine/content';
import { MAX_COPIES } from './copies';
import { gradeOf, tierWeightsFor, type EquipmentRarity, type ItemTier } from './equipment';
import { heldTypes } from './treasure';
import type { PackTheme } from './packs';
import { heldEntries, rosterFull, type RunState } from './state';

export type ShopWare =
  | { kind: 'copy'; heroId: string }
  | { kind: 'item'; itemId: string }
  /** A copy each of three heroes of one type (run/packs.ts). */
  | { kind: 'typePack'; type: TypeId }
  /** A copy each of three heroes already held. */
  | { kind: 'bookmark' };

/** The shelf as it stands: a bought slot is null until the next reroll. */
export interface ShopStock {
  wares: (ShopWare | null)[];
  rerolls: number;
}

export const SHOP_COPY_SLOTS = 3;
/** How often a copy slot draws a hero already held, when one is below the cap. */
export const SHOP_HELD_LEAN = 0.5;

export const COPY_PRICE = 3;
/** Three copies, a little under three bought singly. */
export const PACK_PRICE = 7;
export const ITEM_PRICE: Readonly<Record<ItemTier | EquipmentRarity, number>> = { early: 2, mid: 4, late: 6, common: 2, rare: 3, epic: 4, legendary: 6, mythic: 8 };

/** The first reroll of a visit costs 1, each after it one more. */
export function rerollPrice(rerolls: number): number {
  return 1 + rerolls;
}

export function warePrice(ware: ShopWare): number {
  if (ware.kind === 'copy') return COPY_PRICE;
  if (ware.kind === 'item') {
    const item = equipment[ware.itemId];
    return item ? ITEM_PRICE[gradeOf(item)] : ITEM_PRICE.early;
  }
  return PACK_PRICE;
}

const pick = <T>(list: readonly T[], random: () => number): T => list[Math.floor(random() * list.length)];

function heldBelowCap(run: RunState, catalog: Record<string, HeroDefinition>): string[] {
  return heldEntries(run)
    .filter((r) => catalog[r.heroId] && r.copies < MAX_COPIES)
    .map((r) => r.heroId);
}

/** Heroes not held, of a type the roster fields — the new heroes a copy slot can draw. */
function newOfFieldedTypes(run: RunState, catalog: Record<string, HeroDefinition>): string[] {
  const fielded = new Set(run.roster.flatMap((r) => catalog[r.heroId]?.types ?? []));
  const barred = new Set([...heldEntries(run).map((r) => r.heroId), ...(run.departedHeroIds ?? [])]);
  return Object.values(catalog)
    .filter((h) => !barred.has(h.id) && h.types.some((t) => fielded.has(t)))
    .map((h) => h.id);
}

function rollCopySlots(run: RunState, catalog: Record<string, HeroDefinition>, random: () => number): ShopWare[] {
  const held = heldBelowCap(run, catalog);
  // A full roster is offered only heroes it holds (docs/ranks.md §2b).
  const fresh = rosterFull(run) ? [] : newOfFieldedTypes(run, catalog);
  const taken = new Set<string>();
  const wares: ShopWare[] = [];
  for (let i = 0; i < SHOP_COPY_SLOTS; i++) {
    const heldLeft = held.filter((id) => !taken.has(id));
    const freshLeft = fresh.filter((id) => !taken.has(id));
    const fromHeld = heldLeft.length > 0 && (freshLeft.length === 0 || random() < SHOP_HELD_LEAN);
    const pool = fromHeld ? heldLeft : freshLeft;
    if (pool.length === 0) break;
    const heroId = pick(pool, random);
    taken.add(heroId);
    wares.push({ kind: 'copy', heroId });
  }
  return wares;
}

function rollPack(run: RunState, catalog: Record<string, HeroDefinition>, random: () => number): ShopWare {
  if (heldBelowCap(run, catalog).length > 0 && random() < 0.5) return { kind: 'bookmark' };
  const fielded = [...new Set(run.roster.flatMap((r) => catalog[r.heroId]?.types ?? []))];
  const types = fielded.length > 0 ? fielded : [...new Set(Object.values(catalog).flatMap((h) => h.types))];
  return { kind: 'typePack', type: pick(types, random) };
}

/** A fresh shelf: three copies, an item on the chapter's tiers, a pack. */
export function rollShopWares(run: RunState, catalog: Record<string, HeroDefinition>, random: () => number): ShopWare[] {
  const [item] = rollEquipmentDrops(1, tierWeightsFor(run.actNumber), random, heldTypes(run, catalog));
  return [...rollCopySlots(run, catalog, random), ...(item ? [{ kind: 'item', itemId: item.id } as const] : []), rollPack(run, catalog, random)];
}

export function openShop(run: RunState, catalog: Record<string, HeroDefinition>, random: () => number): ShopStock {
  return { wares: rollShopWares(run, catalog, random), rerolls: 0 };
}

export function canAfford(run: RunState, price: number): boolean {
  return run.pages >= price;
}

export function markBought(stock: ShopStock, slot: number): ShopStock {
  return { ...stock, wares: stock.wares.map((w, i) => (i === slot ? null : w)) };
}

export function rerollShop(stock: ShopStock, run: RunState, catalog: Record<string, HeroDefinition>, random: () => number): ShopStock {
  return { wares: rollShopWares(run, catalog, random), rerolls: stock.rerolls + 1 };
}

/** What a pack ware deals: run/packs.ts draws its heroes. */
export function wareTheme(ware: Extract<ShopWare, { kind: 'typePack' | 'bookmark' }>): PackTheme {
  return ware.kind === 'typePack' ? { kind: 'type', type: ware.type } : { kind: 'held' };
}
