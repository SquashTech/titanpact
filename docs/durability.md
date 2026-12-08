# durability.md — An item has a few uses an act

> **SUPERSEDED 2026-12-08, per user direction, by `docs/item-charge.md`**: an item fills from the
> Mana its holder spends and starts empty every fight, in the run and in Constructed. Uses are gone.

> **2026-12-02, DECIDED per user direction, FOR TESTING; phase 1 BUILT.** Replaces Spark
> (`docs/spark.md` §1–2), which playtested flat. The Inkmaster (`docs/spark.md` §3) stands.
> Every number here is *first pass*.

## 0. Why

Spark fixed stall-farming but did not feel good in play. Durability keeps the fix (nothing in a
fight earns an item anything) and gives back the build-up the per-item meter had: the decision is
*which fights of the act to spend a use on*. Precedents: Pokémon's PP, restored at a Center; Fire
Emblem's weapon uses.

## 1. The rule

- **An item fires a set number of times an act.** Firing is still free, a bonus action at the
  item's own Speed, one item a hero a round, its holder on the field. Any round it has a use left.
- **Uses by rarity:** Common 3, Rare 3, Epic 2, Legendary 2, Mythic 1 (`ITEM_USES`). A spread hit has
  one fewer, never under one (the precedent: a spread paid one Spark more). A row may name its own
  (`ActiveItemRow.uses`); none does yet.
- **Uses carry between an act's fights** (`RosterEntry.itemUsesSpent`, written back by
  `recordWounds`), **move with the seat** on a swap, wait with an open seat
  (`RunState.openSeatUsesSpent`), and **refill at the act's end** (`advanceToNextAct`), the one
  place they come back. A new item arrives with every use. Unused uses do not bank.
- **Enemies** hold an item fresh every fight: a Guardian from Act 2 and the Herald.
- Drawn as a pip a use, spent ones hollow, on every item face, the console's item key and its panel.
  The ring on the hero's figure empties as uses go.

## 2. Open, for playtest

- **What refills.** The act's end only, so the Guardian is the clean spend-or-save moment. Proposed
  if that starves: a Rest refill (makes the only heal stronger), or a repair ware in the Shop (a
  second use for Pages). An in-fight refill (a knockout) is ruled out: it brings back the snowball.
- **A round-one burst.** Two items on turn one of a Guardian fight, then two more holders switched
  in, is a lot of front-loaded damage. Switching costs a turn; watch it.
- **The sim** fires every item the round it can, so it spends uses in the hallway fights and never
  saves for the Guardian. Its numbers say nothing about the spend-or-save decision.
- **Starting Spark** (`spark.md` §2) has nothing to grant now and is dropped.

## 3. What it reverses

| Rule | Where | Now |
|---|---|---|
| Spark, one pool a side, earned by Mana spent | `spark.md` §1 | Uses, per item, a few an act |
| Spark starts at zero every fight | `spark.md` §1 | Uses carry across an act's fights |
| A Spark cost by rarity (1 to 5) | `data/itemMoves.ts` | Uses by rarity (3 to 1) |
| Starting Spark rewards | `spark.md` §2 | Dropped |

## 4. Phases

1. **Uses** — BUILT (2026-12-02): `ActiveItem.uses`, `CombatItem.usesLeft`, `itemReady`,
   `ItemUsesChanged` in place of `SparkChanged`, `engine/combat/spark.ts` deleted, the carry and the
   act-end refill, `UsePips`, How to Play's Items page.
2. A refill source beyond the act's end, if playtest asks for one (§2).
