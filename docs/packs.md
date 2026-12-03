# packs.md — Packs in the patron seats, and moves on copies

> **2026-12-03, DECIDED per user direction.** Phase 1 BUILT. Every number is *first pass*.

## 0. Why

The patrons read as a different game from the one copies built: wordy screens, many taps, a Trust
ladder to keep in mind. Their two seats an act become **packs**: copies of three heroes at once.
Hero packs come from Clash Royale's chests and Marvel Snap's card packs. The second half (§3) takes
moves off the level-up report, which stacked choices on the player all at once, and puts them on
copies.

## 1. Packs

- **A pack is a copy each of three different heroes, and the player gets every one.** A pack is never
  a pick-1-of-3 (per user direction). The choice is which pack to take.
- **The pack seats are rows 3 and 7 of every act**, the patrons' rows: two tiles, one pack a tile.
  One tile is a **role** pack, the other a **type** pack of a type the roster fields, their order and
  themes drawn off the map's seed (`packSeatThemes`, `src/run/packs.ts`). The tile wears the pack's
  name, and a type pack its type's colour.
- **Roles:** Fighters, Casters, Supports, Tanks. One authored role a hero (`src/data/heroRoles.ts`),
  read by the packs alone. A role describes a hero, not a team; team archetypes stay deferred
  (`CLAUDE.md`).
- **Who a pack deals to:** heroes fitting its theme, never one capped or departed, each copy going to
  a hero already held below the cap half the time when the theme has one (`PACK_HELD_LEAN`), so packs
  build triples rather than only filling the reserve.
- **Opening one:** the three heroes shown on one screen (`PackOpenScreen`), one tap, then each copy
  dealt onto its card the way a Shop copy is, an Evolution or a new hero's welcome raised in turn.
- **The Shop's packs give everything too.** The Type pack and the Roster Pack (the Bookmark) deal
  all three copies, at `PACK_PRICE` 7 Pages against 3 a single copy.

## 2. The patrons

Off the map: no new map lays a patron seat. Their code, content and art stay so an older save's map
still resolves, as the cut reward nodes do. **Classes, Master Classes and the patron moves have no
source in a new run now.** Whether they are deleted or re-homed is open.

## 3. Moves come on copies — phase 2

Option 2 of the three proposed (per user direction): every copy carries **one move**, shown on its
card before it lands, so a pack reads as heroes and what they would bring. The goal is to take moves
off the level-up report. Fire Emblem Heroes' skill inheritance is the reference, in its lightest form.

## 4. Open, for playtest

- The roles are a first draft; the mixed heroes (Riptide, Reverie, Petra, Tempest) are the ones to read.
- A role pack and a type pack on every seat, or two of either.
- `PACK_COPIES` 3, `PACK_HELD_LEAN` 0.5, `PACK_PRICE` 7.
- Three places sell copies now (the copy node, the Shop, the seats). The copy node may not need its
  reward-row seat any more.

## 5. What it reverses

| Rule | Where | Now |
|---|---|---|
| Rows 3 and 7 are patron seats, pick 1 of 2 | `patrons.md` 3 | Pack seats, pick 1 of 2, every copy in the pack taken |
| A pack opens on three heroes and keeps one | `pages.md` §3 | A pack deals all three |

## 6. Phases

1. **Packs** — BUILT (2026-12-03): `heroRoles`, `run/packs.ts`, the `packReward` node in the patron
   seats' rows, `PackOpenScreen`, the Shop's packs dealing everything, How to Play's Packs page.
2. **Moves on copies** (§3).
