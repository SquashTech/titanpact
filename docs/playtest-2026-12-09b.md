# Playtest 2026-12-09 (b): a full run to the Last Page

One run at 375×812, played by hand in the browser after the tutorial cut, the Evolution Classes and
the item charge. Five chapters cleared, lost on the Last Page with the Right Hand at about 290 of
2,901. Roster at the end: Ursa, Skyshear, Crimson, Mellow, Trance and Raiju, level 24 (par), four of six
evolved. Directional, one run — the questions it raises are below, none decided.

## Items: the cost decides whether an item exists

Charge is 1 a Mana spent, starts empty every fight, and a fight lasts 3–5 rounds. So an item fires
when its holder spends its cost inside one fight, and nothing else about it matters.

| Item | Rarity | Charge | Holder spends a round | Fired |
|---|---|---|---|---|
| Spark Wand | Common | 30 | 40–55 (Skyshear) | most fights from Ch3, often twice — KO'd Kong, 186–219 on the Kraken |
| Wolf Fang | Common | 30 | 20–25 (Ursa) | most fights; 338–397 on Lotus |
| Psi Blade | Epic | 80 | 40–60 (Trance) | once, in the Ch4 Guardian (the longest fight) |
| Flame Brand | Rare | 60 | 15–40 (Mellow) | twice in the Ch5 Guardian — 14–22 a hit |
| Sunfire / Archon's Staff | Legendary | 100 | 20–55 (Crimson) | never, across six fights |
| Worldroot Staff, Crown of Thought | Mythic | 150 | 15–40 | never |
| Sky Hammer | Mythic | 130 | 25–60 (Raiju) | once, on the Last Page, as the last hero standing |

- **The first item fire of the run came in fight 8.** Before that, nothing.
- **When one fires it is the best moment in the fight.** The Ready glow reads, the tap is cheap, and a
  Common at 60 BP off a strong holder lands like a signature move.
- **Rarity runs backwards.** Commons decide fights; Legendaries and Mythics are decoration. The Hoard,
  which pays the rarest pieces, paid three items in five that never fired. I started taking Hoard picks
  only to replace dead Mythics with Rares.
- **The damage reads off the holder, not the item.** Flame Brand on Mellow (Nature support, low
  Attack, no STAB, both targets resisting) did 14–22. Spark Wand on Skyshear did ten times that at the
  same power. Fit is half the item, and the who-screen does not show it.

### On a Rest charging items (discussion only, per your note)

A Rest that charges items is aimed at the right problem, but by the wrong route, for three reasons:

1. **Charge resets every fight.** A Rest between fights would have to carry charge into the next one,
   which reverses "starts empty every fight". If it only fills the item at the Rest itself, it does
   nothing.
2. **It competes with the heal.** The Rest is the one place a downed hero stands up. Chapter 4's
   reward row had no Rest at all after Crimson went down, so tying items to it makes items as scarce as
   Rests.
3. **It helps the items that already work most.** A 30-charge Common carried in full fires on round
   one. A 150 Mythic carried at, say, half still needs 75 in-fight Mana, so it still mostly doesn't fire.

What the run points at is the **cost curve against fight length**. Commons at 30 fire every fight. At
100+ an item needs a holder who spends 30+ a round for four rounds. The levers, in reference-game terms:

- **Slay the Spire / Monster Train's "starts charged":** a rare item opens a fight part-filled, by
  rarity. A Mythic is a once-a-fight bomb you can count on, and a Common is the item that comes back.
  This keeps "empty every fight" as the rule for Commons.
- **Cut the top of the curve** so a Legendary or Mythic fills in about three rounds of its holder's
  average spend (roughly 60–90). Rarity is then paid in power, not in waiting.
- **Charge from damage taken as well as Mana spent** (Hades' Call fills from both). It helps tanks
  and supports, who spend little and are exactly the holders the expensive items went dead on.

If a Rest does get it, the version that survives point 1 is to **carry charge across fights within a
chapter**, and to have the Rest top it up. That is the old uses-an-act shape back again.

## Progression

- **Levels track par:** 24 at the Last Page.
- **The Guardians run ahead of par:** Ch4's Guardian was 23 against my 19, and Ch5's tap card said
  escorts 27 and Guardian 29 against 22–23. The escorts on the field showed 23 and the Kraken 25, so
  either the card is reading another figure or the field is. Check which is right.
- **A drafted hero learns nothing until a copy of her appears.** Skyshear was on her two starting moves
  until level 14 in Chapter 3.
- **New heroes beat copies.** A new hero joins with four moves, while a copy of a held hero teaches
  one, so early copy picks lean new every time.
- **Evolutions arrive late.** Four of six were evolved, every one in Chapters 3–5, and Trance's came off a
  Shop copy just before the last Guardian. The Class moves mostly went to spare. The chapter-close
  New Moves panel caught them in two taps each, which works well.
- **Fight difficulty is uneven:**
  - Doodles are trivial except where a Shield Doodle drags out the fight.
  - Hero fights hit hard. Raiju was one-rounded twice, and three heroes went down to the Chapter 2
    Dragon.
  - The Last Page is a wall of a different kind. Ursa (407 HP) and Mellow (406 HP) each went from full
    to down in a single round. The Hands' types rotate (Beast, then Fire, then Nature), so a lead
    picked against the opening typing is wrong two rounds later. Crimson's whole kit went from
    resisted to super-effective mid-fight.
  - It came within about 290 HP. It felt winnable, not hopeless.

## Smaller things

- **Off-stat Class moves:** 57 of the 252 Evolution paths pin a move on the hero's weaker offensive
  stat by 20 or more. Example: Grizzly's Animal Spirit, a magical spread on Ursa (Int 15), previews
  19–23 against Claw's 155+.
  - The memory says off-stat moves are fine. But a Class move is the Evolution's whole payoff, and
    here it is a dead button.
  - **Your call: is the pinned move allowed to be off-stat?**
- **Stale tip:** `src/data/tips.ts:56-57` still says a hero holds three items, that items merge, and
  that a hero holding three can replace one. All of that is false under one item a seat.
- **Shop trap:** the item is pre-selected. Tapping it deselects it, and Buy becomes Leave in the same
  spot, so one Shop visit ended with 6 Pages unspent and a "bought" ring that never landed.
- **Hoard repeats:** Sunfire Staff and Blood Moon Idol came up in both Chapters 2 and 3. Archon's Staff
  and Sky Hammer were each offered again after I already held them.
- **Truncation:** item move names on the Hoard header ("Wrath of the…", "Heaven's Ham…") and the
  Replace confirm ("Lose Flame Bra…").
- **Copy card at full reserve** shows rank progress as "-1/2".
- **Evolution reveal** auto-dismisses about 5 seconds after it lands, so a glance away loses the Class
  and the move.
- **White on cream:** "X is ready to evolve!" and the chapter title.
- **Heart Locket's card** has no description line.
- **Unverified:** Crimson was KO'd in the Chapter 4 Doodles, took two copies (and evolved) with no Rest
  between, and stood at 152 HP in the next fight. Only `mend` and a fresh entry clear `down`, so
  something in the copy or Evolution path may rebuild the entry. Not traced.
