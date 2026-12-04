# spark.md — Items fire on Spark, one pool a side

> **SUPERSEDED the same day by `docs/durability.md`** (2026-12-02, per user direction: Spark playtested
> flat). §1–2 no longer hold; **§3, the Inkmaster, stands.**
>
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

## 3. The Inkmaster replaces the Pact Clock (BUILT 2026-12-02)

The Pact Clock was a holdover from Titanpact and is deleted (per user direction). With Spark reset
every fight, stalling no longer pays, but something must still end a fight that never would. The
Inkmaster does, pressing the AI's side (`engine/combat/inkmaster.ts`; both sides between two
players), at the round's end, with no passive reaction pass:

- **Reinforcements** (per user direction): in a normal fight, the first round the enemy is down to
  its last hero, bench included, a countdown of **5** rounds starts (`REINFORCE_EVERY`; it was 3
  until 2026-12-04, per user direction — reinforcements came too often). At zero
  the Inkmaster draws in a reinforcement: the Location's own Doodles at **+3, +6 and +9** levels
  over the fight (`REINFORCEMENT_LEVEL_STEPS`), in that order. The countdown **never resets**, so
  killing one does not buy time. They wait off the party (`Squad.reinforcements`), so they pay
  no XP, no copy and no Pages, and the last of the original side falling still wins the fight. A
  Guardian fight takes none.
- **The ink** (the "inked champion", per user direction, widened to the side): from round **20** of
  a phase (`INK_FROM_ROUND`), every enemy on the field gains ATK▲ INT▲ each round. This is the
  fixed-round trigger, so leaving two weak enemies alive does not dodge the pressure either.
  *Round 20 is the designer's call left open; it is the default, flagged.*
- **Closing the book** (*added to guarantee an end, flagged*): sims found fights where two sides
  heal or shield faster than either hurts, every stage maxed. At round **40** of a phase
  (`CLOSE_ROUND`) the fight is closed on VGC's game-timer rule: more heroes standing wins, then the
  higher share of max HP, then the AI's side.

Shown wordlessly on the horizon (`inkmaster.css`): ink drops for the rounds to the next
reinforcement, a blot once the ink spreads. A banner says why at each moment it begins. How to
Play's Pact Clock page is the Inkmaster's.

**Measured** (600 runs, seed 26, greedy, against the Spark-only run): act clears 58.7 / 27.3 / 32.3
/ 9.7% (were 65.3 / 28.6 / 30.4 / 11.8) — reinforcements arrive in ordinary fights when the
pilot is slow to finish the last enemy; 1.5% of fights reach round 20; one fight hit the sim's cap,
a run entering a fight with its whole roster down (a sim artifact, the game places downed heroes).

## 4. What it reverses

| Rule | Where | Now |
|---|---|---|
| An item fills from Mana its holder spends | `active-items.md` | Spark, the side's pool, from Mana anyone spends |
| The charge carries across an act and empties at its end | `active-items.md` | Spark starts at zero every fight |
| The charge belongs to the seat and moves with a swap | `active-items.md` | Nothing to move; `RosterEntry.itemCharge` is gone |
| A holder knocked out first keeps the charge | `active-items.md` §4 | It spends no Spark |
| A charge cost in Mana by rarity (60 to 200) | `data/itemMoves.ts` | A Spark cost by rarity (1 to 5) |
| The Pact Clock, round 30, both sides lose a growing share of HP | `CLAUDE.md` Mana & tempo | The Inkmaster (§3) |

## 5. Phases

1. **Spark** — BUILT (2026-12-02): `engine/combat/spark.ts` (`MANA_PER_SPARK`, `SPARK_CAP`,
   `earnSpark`, `spendSpark`), `CombatState.spark`, `SparkChanged` in place of `ItemChargeChanged`,
   `ActiveItem.sparkCost`, the console's `SparkMeter` and the Spark marks on every item face, How to
   Play's Items page. Measured (600 runs, seed 26, greedy, directional): the player earns **3.0
   Spark a fight** and fires **0.72 items a fight** (0.36 under the meter); act clears unmoved.
2. **The Inkmaster**, and the Pact Clock's removal — BUILT (§3).
3. **Starting Spark** and its sources (§2).
