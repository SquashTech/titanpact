# Playtest 2026-12-09 (c): items that fire on their own

One run at 375×812, played by hand in the browser with item triggers phases 1–4 in (the 56-item
catalog, tiers by chapter). All sixteen fights, won, the Last Page included (the second half was
played on 2026-12-10, below). Roster: Abacus, Fang, Revenant, Cinder, Vex, Tempest, with Bellows,
Patch, Dread and Kitsu passing through the reserve. One run, so the results are directional, not
settled. It is set against [playtest-2026-12-09b](playtest-2026-12-09b.md), the run before triggers.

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
   free enabler", the enabler here is a count of one on a cost the hero pays every turn. **Decided
   2026-12-10, per user direction: Coolant Flask stays as it is.** The interaction is the point.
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

## The second half (2026-12-10): Chapters 3–5 and the Last Page

Nine more fights, all won. Fires were counted from fight 10 on:

| Fight | Result | Item fires |
|---|---|---|
| 8 Ch3 hero fight (Abacus, Clockwork, Patch) | won | not counted |
| 9 Ch3 Guardian (Elder Bough, 841 HP) | won, round 4; Cinder KO'd | not counted |
| 10 Ch4 Doodles (Scribble, Kindler) | won, round 2 | 0 |
| 11 Ch4 hero fight (Riptide, Nautilus, Kappa) | won; Vex KO'd | 3 (Hunter's Bow ×3, two holders) |
| 12 Ch4 Guardian (Dragon, 894 HP) | won, ~round 4; Cinder KO'd | 5 (Coolant ×4, the Dragon's Ember Knife) |
| 13 Ch5 Doodles (Frostheave, Threnody) | won, round 4 | 0 |
| 14 Ch5 hero fight (Igloo, Hush, Flurry) | won; Cinder KO'd round 1 | 3 (Coolant ×3) |
| 15 Ch5 Guardian (Skeleton King) | won, round 5; Fang, Revenant KO'd | 7 (Coolant ×5, Hunter's Bow, the King's Grave Scythe) |
| 16 The Last Page (Hands 2502 + 2907 HP) | won, ~round 11; four of six KO'd | 9 (Coolant ×5, Hunter's Bow ×2, Sky Hammer, Blood Moon Idol) |

**Coolant Flask carried the back half.** It made 17 of the 27 counted fires, each one a 54–59 heal.
Abacus led every fight from Chapter 5 on and was MVP twice more.

**Items read in long fights, not short ones.** The Doodle fights ended before anything filled. The
Last Page ran long enough that nearly every held item fired.

**The Late tier arrived one chapter early (fixed).** The Hoard after the Chapter 3 Guardian offered
three Late pieces (Wraith Veil, Phoenix Plume, Rail Cannon). The run moves on to the next chapter
before the Hoard screen opens, so the Hoard read Chapter 4's best tier, not its own. §4 of
[item-triggers](item-triggers.md) says Mid after the third Guardian and Late after that. Fixed: the
Hoard now carries its Guardian's chapter.

**Some Late items never filled:**

- **Rail Cannon** (fires after 80 Mana spent) never fired on Cinder, who falls before spending 80.
  It was then offered three times in Chapter 4 (Hoard, Treasure, Shop).
- **Juggernaut Plate** (fires after the hero raises its own Defense twice) never fired on Revenant.
- **Phoenix Plume** (a locket, under a quarter HP) went unseen. Cinder dropped from healthy to out in
  one hit twice.

The Late items that did fire landed big:

- Sky Hammer's Skybreaker hit for 120 on Cinder's third physical hit.
- Blood Moon Idol fired on the KO that ended the run, so it changed nothing.

**An Evolution's move doesn't feed fit until it is carried.** Abacus became Difference Engine, Fang
Warhowl, Revenant Soulbinder and Patch Coolant. Each Class move arrived spare, because the kit already
held four. It joined the item's trigger only after it was swapped in on the New Moves panel at
chapter close (Spooky Slice into Fang's kit is what fed his Hunter's Bow). An auto-continue through
that panel quietly leaves a signature or Class move spare.

**Spirit Bell read as nothing again.** It raises the partner's Speed. It was replaced on both holders.

**Small UI finds:**

- The Shop's New Gear screen drew Fang and Abacus un-evolved; the Hoard drew them evolved. Fixed:
  the item ledger draws each hero's form.
- "Juggernaut Plate" breaks mid-word on a seat label ("Juggerna ut"). Fixed: words stay whole, and a
  name with a word of nine letters or more steps down a size to fit.
- A copy that becomes a Page (the reserve full) shows "-1/2" on its rank bar. Fixed: a hero not held
  is drawn as it would join, at rank 1.
- A locket's sentence was hidden on the cream item counter, leaving a pale-gold name. Fixed: it now
  reads like an active item's note.

## Open

1. **A Late trigger the kit only meets slowly.** Rail Cannon (80 Mana spent) and Juggernaut Plate
   (Defense raised twice) are honest fits by kit, but a fight ends first. Lower the count, or leave
   them as long-fight pieces for the Last Page?
2. **Grey doesn't say why** (finding 2 above) still stands.
