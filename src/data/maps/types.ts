// A Location as a map to walk (docs/exploration.md §5): spots, the paths between them, and what bars a path.
// An area stands in for a rank: its fights take that rank's levels and pay.

import type { TypeId } from '../../engine/content';

export type SpotKind = 'camp' | 'turn' | 'fight' | 'nest' | 'rescue' | 'boss' | 'find' | 'rest';

export interface MapSpot {
  x: number;
  y: number;
  /** The rank whose levels and pay it takes. */
  area: number;
  kind: SpotKind;
  /** A fight, a nest or a rescue: its place among the rank's fight levels, from 0. */
  step?: number;
  /** A fight won or lost by something else than who is left standing (run/fightGoals.ts); it pays as an Elite. */
  goal?: 'keep' | 'catch' | 'hold';
  /** An Elite stands here. */
  tough?: boolean;
  /** A rescue: the element of the hero the ink holds here. A find: the element of the item, for a place whose own have none. */
  element?: TypeId;
  /** A rescue: this hero and nobody else, until the player holds them. */
  hero?: string;
  /** A rescue for another visit: its roadblock and its fight stand LATER_LEVELS over everything else in the area. */
  later?: boolean;
  /** What lies here: once found it is gone for good. */
  find?: 'item' | 'box' | 'paint' | 'treasure';
  /** The Treasure lying here (data/treasures.ts). */
  treasure?: string;
  /** Drawn as a dark shape before the party has been near it. */
  landmark?: boolean;
  /** Its find shows the party the rest of the area. */
  lookout?: boolean;
  /** The Shop's keeper is cornered here when this is the chapter that holds them; never a spot the party can miss. */
  keeper?: boolean;
}

export interface MapGate {
  id: string;
  /** How far along its path it stands, 0 to 1. */
  at: number;
  /** The element that opens it. */
  needs?: TypeId;
  /** With `needs`: the level it asks for, as a place among its area's fight levels. None asks for no level, unless what it bars is for `later`. */
  step?: number;
  /** Opens with this area, never by hand. */
  area?: number;
  /** What it bars can't be seen from in front of it. */
  hides?: boolean;
  /** How far short of it the party stops. */
  stop?: number;
  name: string;
  /** Why it is shut, to a party with nobody of the element. */
  shut: string;
  /** The same, to one with a hero not yet strong enough; NAME is that hero. */
  weak?: string;
  /** The key that opens it. */
  go?: string;
}

export interface MapPath {
  from: string;
  to: string;
  /** How far it bows off the straight line. */
  bend: number;
  gate?: MapGate;
}

export interface LocationMap {
  dungeonId: string;
  width: number;
  /** Areas climb north, so the land runs from `bottom` up to a smaller y. */
  bottom: number;
  /** Each area's name and the y its land ends at, in order. */
  areas: readonly { name: string; top: number }[];
  spots: Record<string, MapSpot>;
  paths: readonly MapPath[];
}
