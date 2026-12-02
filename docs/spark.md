# spark.md — Items fire on Spark, one pool a side

> **2026-12-02, DECIDED per user direction; phase 1 BUILT.** Replaces the per-item meter of
> `docs/active-items.md` (an item filled from Mana its holder spent and carried its charge across an
> act). Every number here is *first pass*.

## 0. Why this exists

Under the meter, the strongest play was a stall: kill the dangerous enemies, leave a harmless one
standing, and spend Mana (resting to refill it) while rotating heroes until every seat's item was
full, then walk into the Guardian with six charged items. It paid because the charge came from
Mana, which comes back every round, and nothing limited how many rounds a fight ran. The same stall
also healed the team and refilled its Mana, so it was a free Mend too.

Options weighed and set aside (per user direction):

- **Knockouts charge items**: a long fight against a boss with nothing weak beside it would never
  charge anything.
- **Damage dealt charges the holder's item**: leaves supports and healers behind.
- **Items reset to once a fight, no meter**: loses the build-up and timing that make items good.

## 1. The rule

- **Spark is one pool a side**, shown on the combat console as a row of stars.
- **Any hero spending Mana earns it**: every **50 Mana** the side spends is **1 Spark**, the remainder
  carried toward the next. Rest, switching and the bench earn nothing. Supports and attackers earn
  alike, because everyone spends Mana.
- **A side holds at most 8.** Mana spent while full earns nothing, so sitting on Spark costs.
- **Firing an item spends its Spark.** The item is still a free bonus action at its own Speed,
  still needs its holder on the field, and is still one item a hero a round. Two items in one round
  draw on the one pool.
- **Spark starts at zero every fight and is gone when it ends.** Nothing is banked, so stalling a
  fight you are already winning earns nothing for the next one.
- **Both sides use it.** An enemy that holds an item (a Guardian from Act 2, the Herald) earns and
  spends its own.

**Item costs by rarity**: Common 1, Rare 2, Epic 3, Legendary 4, Mythic 5; a spread hit one more
(the precedent: a spread pays its uplift, `docs/authoring-moves.md`). An item may name its own cost
instead (`ActiveItemRow.spark`), which is the room for cheap, quick items. No catalog item does yet.

The build-up lives inside a fight now: fire the cheap item early, or let Spark pile up for the big
one. A long, hard fight is where a Mythic finally goes off.

## 2. Starting Spark (decided in shape, not built)

A reward that grants Spark at the start of **every** fight is a build axis, the way Slay the
Spire's energy relics are. It replaces "save charge for the Guardian": you prepare by buying
before the Guardian, not by stalling the fight before it.

- **Scarce and capped**: starting Spark tops out at **3** in all. It pays in every fight for the
  rest of the run (15+ of them), so a Common at 1 Spark plus 1 starting Spark is a free item in
  round 1 of every fight.
- **Sources, proposed**: a Shop ware (the Shop already sits before the Guardian), a Hoard pick, or an
  item whose effect is the grant, priced by the seat it takes.
- The engine already reads a side's opening pool (`CombatState.spark`); a source only has to set it.

## 3. What happens to the Pact Clock (decided, not built)

The Pact Clock is a holdover from Titanpact and comes out (per user direction). With Spark reset
every fight, stalling no longer pays, but **something must still stop a fight that never ends**
(two tanks healing each other forever, say). The Clock was that limit, so it stays until its
replacement lands. Proposed, per user direction: once a normal fight's enemy side is down to its
last hero, bench included, a short countdown starts, and at zero the Inkmaster draws in a strong
reinforcement, worth nothing, the countdown not resetting. **Open**: whether a fixed round in every
fight also starts it, so leaving two enemies alive doesn't dodge it; and what limits a Guardian
fight and the finale (proposed: past a fixed round, the Inkmaster inks the champion a stat stage a
round).

## 4. What it reverses

| Rule | Where | Now |
|---|---|---|
| An item fills from Mana its holder spends | `active-items.md` | Spark, the side's pool, from Mana anyone spends |
| The charge carries across an act and empties at its end | `active-items.md` | Spark starts at zero every fight |
| The charge belongs to the seat and moves with a swap | `active-items.md` | Nothing to move; `RosterEntry.itemCharge` is gone |
| A holder knocked out first keeps the charge | `active-items.md` §4 | It spends no Spark |
| A charge cost in Mana by rarity (60 to 200) | `data/itemMoves.ts` | A Spark cost by rarity (1 to 5) |

## 5. Phases

1. **Spark** — BUILT (2026-12-02): `engine/combat/spark.ts` (`MANA_PER_SPARK`, `SPARK_CAP`,
   `earnSpark`, `spendSpark`), `CombatState.spark`, `SparkChanged` in place of `ItemChargeChanged`,
   `ActiveItem.sparkCost`, the console's `SparkMeter` and the Spark marks on every item face, How to
   Play's Items page. Measured (600 runs, seed 26, greedy, directional): the player earns **3.0
   Spark a fight** and fires **0.72 items a fight** (0.36 under the meter); act clears unmoved.
2. **The Pact Clock's replacement**, then the Clock's removal (§3).
3. **Starting Spark** and its sources (§2).
