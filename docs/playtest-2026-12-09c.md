# Playtest 2026-12-09 (c): items that fire on their own

One run at 375×812, played by hand in the browser with item triggers phases 1–4 in (the 56-item
catalog, tiers by chapter). Seven fights of sixteen: Chapters 1 and 2 cleared, and Chapter 3's first fight.
No loss; Fang was knocked out once. Roster: Abacus, Fang, Revenant, Cinder, Vex, Tempest, plus
Bellows and Patch in the reserve. One run, so the results are directional, not settled. It is set
against [playtest-2026-12-09b](playtest-2026-12-09b.md), the run before triggers.

## How much it changed

| | 12-09b (Mana charge) | 12-09c (triggers) |
|---|---|---|
| First item fire of the run | fight 8 | fight 2 |
| Items that never fired | Legendaries and Mythics, all run | none of the five held so far |
| Fires a fight, held items | 0–1 | 1–3 (Coolant Flask nearly every round) |
| Biggest item hit | 338–397 (Wolf Fang on Ursa) | 271, a KO (Tesla Coil on Tempest, Chapter 3) |
| Hoard picks | taken to replace dead Mythics | first-pick worthy (a Mid item for the one hero who fits) |

**Items are now a part of every fight, not an event.** From fight 2 on, an item fired in every fight,
usually more than once. A fire is its own beat, the sticker pops, and the caption names the holder's
item. Both read well.

**The reward screens now pose a real question: who is this for?** Every Treasure split cleanly by fit.
One piece fit nobody, one fit one hero, and one fit another (Cog Wrench / War Drum / Coolant Flask in
fight 1; Wolf Fang / Coolant / War Drum in Chapter 2). The grey on unfit heroes made the choice
quick. Under charge every piece fit everyone, so the only question was who spends the most Mana.

## Findings

1. **Coolant Flask on Abacus cancels Backfire's whole cost.** Backfire Burns its caster on every cast,
   so `burnsItself(1)` fills on every Backfire. The payoff heals 34–49 and cleanses the Burn (and a Haunt
   along with it). After fight 2, Abacus never finished a fight below about 80% HP, and he was MVP twice.
   The self-Burn was Backfire's price, and the item refunds it every round. By the rule "look first for a
   free enabler", the enabler here is a count of one on a cost the hero pays every turn. **Open: should
   Coolant need two Burns, heal without cleansing, or stay as the item's whole point?**
2. **Grey doesn't say why.** Tinder Wand ("fires once the hero inflicts Burn twice") greyed Cinder,
   whose kit is Singe and Set Alight, and lit Abacus. That is correct: Flare is a magical hit, and Cinder
   swings only physically. But the card names the trigger, never the hand, so it looks wrong.
   **Open: name the hand in the payoff box (an Attack or Int glyph), or let the trigger alone decide
   fit?**
3. **A switch-in item that helps the partner looks like it did nothing.** Spirit Bell's Toll raised the
   Speed of Vex's partner, Abacus, not Vex. The caption is right, but the eye is on the hero who
   switched in.
4. **Fights are short.** Both Guardians fell in round 3 (Manticore 786 HP, Yugzulach 666). Items help:
   Coolant keeps the main hitter topped up, and a Mid payoff is the largest hit on the field. The sim
   moved the same way (below).
5. **Enemy items are rarer, but they read.** Yugzulach's Hex Doll fired and Hexed Fang: the same beat
   and caption as the player's own items.

## Fixed during the run

- **Treasure handed over two pieces, not three, when few items fit.** The weighted pick compared against
  a list that shrinks as it picks. Fixed in `31e45373`, with a test.
- **The item counter (Treasure, the Hoard, the Shop) did not grey unfit heroes.** The who-screen and the
  Roster did. Fixed in `42fe79ed`.
- **Five status items waited for a second application that never lands.** Bleed, Conduct and Freeze
  can't stack on one foe. Fixed in `969ce4eb` to fill in one, pinned by a test.

## Sim, same seed (300 runs, greedy pilot; directional)

| | old catalog | triggers |
|---|---|---|
| Full clear | 9.3% | 10.3% |
| Chapters 3 / 4 / 5 | 85.2 / 69.6 / 66.1% | 91.1 / 80.5 / 74.3% |
| Player items fired a fight | 0.72 | 0.83 |
| Enemy items fired a fight | 0.42 | 0.27 |

Firing is flatter across tiers. A Late item fires 0.06–0.56 times a fight, where a Mythic fired 0.05–0.19.
The rarest fillers left are status counts that depend on a kit:

| Item | Fires a fight |
|---|---|
| Night Knife | 0.07 |
| Focus Ring | 0.09 |
| Tide Ring | 0.13 |

Few heroes Bleed, lower Wisdom or heal. Not a fault, but worth knowing when you place them.

## Not yet seen

- The Late tier (Chapters 4–5).
- The Last Page.
- An Evolution with items held.

The run is parked at Chapter 3's reward row and can be continued.
