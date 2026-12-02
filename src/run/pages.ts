// Pages (docs/pages.md): the run's one currency, paid by fights and spent at the Shop.

import type { MapNodeType } from './map';
import type { RunState } from './state';

/** Pages a won fight pays, by its node. The finale ends the run, so it pays none. */
export const PAGES_BY_FIGHT: Readonly<Partial<Record<MapNodeType, number>>> = {
  fight: 1,
  skirmish: 2,
  elite: 2,
  boss: 3,
};

export function pagesForFight(nodeType: MapNodeType): number {
  return PAGES_BY_FIGHT[nodeType] ?? 0;
}

export function grantPages(run: RunState, amount: number): RunState {
  return amount > 0 ? { ...run, pages: run.pages + amount } : run;
}

export function spendPages(run: RunState, amount: number): RunState {
  if (amount > run.pages) throw new Error(`spendPages: ${amount} asked, ${run.pages} held`);
  return { ...run, pages: run.pages - amount };
}
