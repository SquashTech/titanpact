# packs.md — Packs in the patron seats, and moves on copies

> **2026-12-03, DECIDED per user direction.** Phases 1 and 2 BUILT. Every number is *first pass*.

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

## 2. The patrons and Classes — DELETED

**2026-12-03, per user direction: the patrons and Classes are deleted.** Gone: the seven patrons, Trust,
the Promise and the capstone, their moves, passives and Unique items, the Classes and Master Classes,
the Academy, `RosterEntry.classId`, a Warden's Class, and the patron entrance sounds. The save went to
v22; a v21 run that holds none of that still reads, one that does is refused. An older save's patron
seat or Academy tile opens as a pack (`PACK_NODE_TYPES`). The patron art (`art/npc`) and the Academy
landmark stay on disk, unused. Orphaned patron rules in `src/app/styles.css` are left for a pass when
nobody else is editing it.

## 3. Moves come on copies

Option 2 of the three proposed (per user direction): every copy carries **one move**, shown on its
card before it lands, so a pack reads as heroes and what they would bring. The goal is to take moves
off the level-up report. Fire Emblem Heroes' skill inheritance is the reference, in its lightest form.

- **A copy of a held hero teaches one move it does not know** (`copyOffer`, `copyTeaches`,
  `src/run/copies.ts`): from a hero fight, a move the beaten enemy knew that the hero's pool holds;
  else one off its pool in the band its level has opened. The copy node's two copies teach two. A
  hero with nothing left to learn still takes the copy.
- **A level teaches no move** but the signature, which stays on the level-up report at its authored
  level. The schedule's offers, the report's *New Move!* and the reserve's silent schedule are gone
  for the player's heroes; enemies still walk the schedule for their kits.
- **A new hero joins with a kit for its level**: the moves it fought with, or, from a pack, the Shop
  or the copy node, its starting moves and one off each schedule entry its level passed, to four.
  A late recruit is not a two-move hero.
- Drawn as a pill under the card: the move's type mark and name, ink on a tint of its type.
- **A copy card shows only what it changes** (2026-12-13, per user direction): a held hero a green
  *+ move* pill for each move this copy teaches; a hero not held a NEW ribbon on its face and its role
  under it (Fighter, Caster, Support, Tank), never its arrival kit. No Info button: a hold opens the hero.

## 4. Open, for playtest

- The roles are a first draft; the mixed heroes (Riptide, Reverie, Petra, Tempest) are the ones to read.
- A role pack and a type pack on every seat, or two of either.
- `PACK_COPIES` 3, `PACK_HELD_LEAN` 0.5, `PACK_PRICE` 7.
- Three places sell copies now (the copy node, the Shop, the seats). The copy node may not need its
  reward-row seat any more.
- A seated hero that is never copied learns nothing after it joins. That is the price of focus; watch
  whether the six a player fields are starved.
- **The signature on a level** is the one move a level still teaches. It could ride the copies too
  (the fourth copy, say), or stay as the level's one loud moment.
- Measured (sim, 600 runs, directional): act clears 84 / 51 / 62 / 16% against 63 / 51 / 60 / 26 the
  day before, no stalls; Evolutions up about 40% in Acts 1–3; the reserve holds 7.6 heroes as Act 2
  closes; a run ~56 minutes (Reader) against ~60.

## 5. What it reverses

| Rule | Where | Now |
|---|---|---|
| Rows 3 and 7 are patron seats, pick 1 of 2 | `patrons.md` 3 | Pack seats, pick 1 of 2, every copy in the pack taken |
| A pack opens on three heroes and keeps one | `pages.md` §3 | A pack deals all three |
| The patrons, Trust and the capstone | `patrons.md` | Deleted |
| The Academy grants a Class | `academy.md`, `CLAUDE.md` "The Academy grants a CLASS" | Deleted; no Classes |
| A schedule entry rolls a move off the level-up report | `CLAUDE.md` "Moves come from ONE faucet", `seats-and-copies.md` §2.5 | A copy of a held hero teaches one move; a level teaches only the signature |
| A merged copy teaches every move its enemy knew | `seats-and-copies.md` §2.3 | One move a copy |
| The reserve learns its schedule silently | `seats-and-copies.md` §2.4 | It learns only the signature |

## 6. Phases

1. **Packs** — BUILT (2026-12-03): `heroRoles`, `run/packs.ts`, the `packReward` node in the patron
   seats' rows, `PackOpenScreen`, the Shop's packs dealing everything, How to Play's Packs page.
2. **Moves on copies** — BUILT (2026-12-03): `copyOffer`, the arrival kit, the pill on every copy
   card, the level-up report and the reserve paying only the signature, How to Play's Levels page.
3. **Patrons and Classes deleted** — BUILT (2026-12-03), §2.
