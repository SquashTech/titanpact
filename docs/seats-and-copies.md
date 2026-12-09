# seats-and-copies.md — Heroes are who, seats are what power

> **STATUS: SHAPE DECIDED 2026-11-29 (per user direction); ALL SIX PHASES IN (2026-11-29/30).**
> **§3's item rules are superseded by `docs/active-items.md`** (2026-11-30): a seat holds ONE active
> item, a full seat replacing, and the caps by act are gone. Every number marked
> *first pass* is a placeholder for playtest. §8 lists the invariants it reverses; until a phase in
> §10 lands, the rule in force is still the one in `CLAUDE.md`. §9 holds what is still open.

---

## 0. Why this exists

In play, hero movesets and Evolutions are the fun part of a run. Equipment is the odd mechanic out:
three sockets a hero, Epic and Legendary pure stats, a passive only at Mythic — so most of a run's
gear is a who-screen deciding which hero gets +15 Defense. Around it sit five more small reward
families (Gems, Boons, Banners, the Mana Well, the Ley Line) that each hand out a little power
through a screen of their own.

The worry that kept equipment in was supply: without it, is there enough *stuff* in a run for it to
feel like a roguelike, and does the player still build their heroes?

The answer here is to **condense**. Two axes, and every reward is one or the other:

- **Heroes are WHO** — got in copies, a triple evolves them, moves come off levels into a known list.
- **Seats are WHAT POWER** — six seats, items pile up in them, the hero sat there gets it all.

References: **TFT / Dota Underlords / Super Auto Pets** for copies and the triple; **Pokémon** for
taking a hero off the fight you won; **Brotato** and **Slay the Spire** relics for a big pile of
items from Common to Mythic, stats and verbs together; **Monster Train**'s floors for a place that
carries the power while units move through it; **Pokémon Legends: Arceus** for moves learned
automatically and the four carried swapped from the menu; **Clash Royale** for the deck screen.

---

## 1. One node, one reward

**Fights pay XP, and a hero copy when heroes are in the fight. Every other node pays one thing.**
No fight drops an item, a Gem, gold or a flask. A single node never hands the player a stack of
rewards to click through.

| Source | Pays |
|---|---|
| A **hero fight** (type picked, §2.1) | XP, and one copy of a hero fought |
| A **Doodle fight** (the hallway) | XP only |
| The **Guardian** | XP only — its payout is the Hoard node after it |
| Map nodes | One thing each: an item, two copies, a Rest, an event |

*The MVP's +50% XP is a fight's XP, so it fits the rule; whether it stays is open (§9).*

---

## 2. Heroes — who

### 2.1 Hero fights: pick the enemy type, take a copy

**The Elite and the Skirmish are cut.** A hero fight's tile offers **enemy types** (previewed, as the
fork's tap card does today). The player picks one, fights a party of heroes of that type, and on a
win **takes a copy of one hero they fought**.

- **One of the offered types is always a type the player fields**, so a triple being chased is
  always reachable. The rest lean toward the Location's types.
- **The price is the matchup.** To hunt Fire copies you fight Fire. If your team is weak to Fire,
  the hero you want is behind the map's hardest fight. This is the risk/reward the Elite carried,
  without a second fight kind.
- **It narrows the pool without narrowing the run.** `docs/worlds.md`'s "every hero in every run"
  stands: the type pick is what puts six heroes in front of the player instead of 84.
- The Doodles (the Titanspawn, being reframed in a separate session) can ride along as escorts; only
  the heroes in the party are copy candidates.

**The types are on the map** (2026-11-30, per user direction): a hero fight row is three tiles, one
per offered type, each in its type's colour with its glyph and name, and the tap card previews that
type's party. Picking the tile is picking the type; the *Choose Your Foes* screen is gone (it stays
only for an older save's lone tile). Every tile above a hero fight row reaches all three, and all
three reach the whole row after (`heroFightTypeOf`, `src/run/encounters.ts`; `ROW_WIDTHS`).

**Odds** (6 heroes a type, *first pass* party of 4 heroes): a wanted hero is in the party **67%** of
the time.

**Supply:** about 4 hero fights an act → ~16 copies a run, plus the copy node — **20–30 heroes a
run**. That is the point: heroes are now half the reward economy.

A copy of a hero not yet owned is a **new hero**: it arrives with the moves the enemy knew, at par
(*first pass*), and goes to the reserve or a seat.

### 2.2 The copy node

A map node: **two copies of ONE random hero, drawn from types the player fields.** An instant pair,
and an instant triple when it lands on a hero already held once. Two copies of two random heroes out
of 84 was rejected — it would almost never land on anything the player is building.

**Retargeted 2026-12-02** (per user direction, `docs/pages.md` §4): the two copies go to **a hero
already held** below the cap, falling back to a fielded type only when every held hero is capped.
Pass 26 measured the old draw landing on a new hero three or four times in five.

### 2.3 Copies and the triple

- **Three copies = the Evolution.** The path is picked on the merge screen, raised the moment the
  third copy lands. All three authored paths per hero keep their worth.
- **Every copy pays on arrival.** A copy comes with its own rolled moves (from the enemy it was taken
  from); merging adds them to the hero's **known list** (§2.5). The middle copy is never an empty
  step.
- A merged hero keeps the **higher XP** of the copies.
- **Evolutions get rarer and louder.** A run sees a handful, not one a hero. The number of copies
  needed is the dial for how many (§9).
- This is the Evolution trigger's fourth home (level schedule → Mastery pips → Gem pips → copies).
  `RosterEntry.mastery` and the pip track go.
- **Shown on the card** (2026-12-01, per user direction, picked from `art/concepts/card-info/` and
  `art/concepts/copy-collect/`): every run hero's card carries a Clash Royale copy bar under its
  name, blue to 3/3, then gold with a star to 6/6, and a pick stripes what it would add. HP runs
  along the seam between the figure and the name and the level stays in its corner, so nothing
  about the hero hangs under the card; only the seat's item does. **Copies landing are dealt onto
  the card held**, one slam a copy, the bar stepping each time, a finished triple ending in the
  burst that leads into the Evolution (`CopyDeal`).

### 2.4 The deck screen

**Clash Royale's deck screen**: the six **active** heroes in the top six seats, every other hero in
the **reserve** below. Anything can be examined and moved freely, between nodes.

- The six seated heroes are the ones that fight; every fight still fields all six.
- **The reserve levels** — roster-wide XP is what makes rotation free, and a reserve that didn't
  level would rot.
- Reserve size: **unlimited** (*first pass*), capped only if play says so.
- Dismissing a hero is deleting it from the reserve; its seat's items stay in the seat (§3).
- **Built as Clash Royale's deck tab** (2026-11-30, per user direction, picked from
  `art/concepts/roster-deck/`): the six in a framed deck, the reserve below as a collection. A tapped
  card opens Info / Moves (and Use / Dismiss on a reserve hero); Use lifts it to a tray, the seats
  wiggle, a tapped seat swaps. **Each seat shows one item, hung under its card**, built ahead of a
  coming change to one item a seat; until it lands, a seat holding more shows its first and a +N.
- **Hold and carry** (2026-12-08, per user direction): any card, seated or in the reserve, is held
  and carried to another seat (the two trade places), an open seat, or the reserve. The items never
  move, so carrying a hero between seats is how gear is moved between heroes (`swapSeats`,
  `moveToOpenSeat`).

### 2.5 Moves: a known list and a loadout

> **2026-12-03, per user direction (`docs/packs.md` §3):** a copy of a held hero teaches ONE move, shown on
> its card, and a level teaches only the signature. The schedule lines below are superseded for the
> player's heroes.

- A hero **knows** every move it has learned and **carries four** (`MOVE_CAP` becomes the loadout).
- **Learning is automatic and the roll stays.** A schedule entry still rolls one move from the band
  the hero is in, so each run a hero learns a different few of its pool — but nothing ever asks to
  take or decline.
- A new move **slots itself** while the loadout has room. When it is full the move joins the known
  list, the hero's card wears a small wordless *new* mark, and the level-up report offers to swap it
  in right there — skipping costs nothing.
- **Reserve heroes learn silently**, so seating one never brings a backlog.
- A seated hero keeps the loadout it last carried; loadouts are edited on the deck screen, the same
  place a swap is made.
- The Evolution move, the signature and a merged copy's moves all just join the known list.

**The replace-or-decline screen is deleted**, and the level-up report becomes a report only.

---

## 3. Seats and items — what power

> **Superseded 2026-11-30 by `docs/active-items.md`:** a seat holds one item, an active move charged
> by the Mana its hero spends, and a second replaces the first. The caps, pips, stacking and stat
> chunks below are the shape that phase 4 built and phase 6 catalogued; seats, no merging, nothing
> team-wide and items only off the map still stand.

- **The party has six seats.** A seat is a loadout, **not a field position** — leads are still
  picked in the fight.
- **Items go into seats, not heroes.** The hero sat in a seat gains everything in it; move the hero
  out and the items stay. A dismissed hero leaves its seat's items to whoever sits there next, which
  serves the recruit-over-raise pivot (`project_strategic_churn_is_a_goal`).
- **A seat holds items up to a cap that opens by act** — *first pass* **2 / 4 / 6 / 8** — so one
  carry seat cannot snowball in Act 1. When the seat a player wants is full, the item goes into
  another seat; it never replaces one.
- **A seat shows its items as pips** (rarity-coloured); examining the seat lists them.
- **Rarities stay** — Common / Rare / Epic / Legendary / Mythic, with `rarityWeightsFor`'s act
  curve. **Merging is deleted**: the copy mechanic took that job.
- **The same item twice in a seat is allowed.** How each item stacks — a second firing, or bigger
  figures — is authored per item and judged over 3, 5 and 8 fights.
- **Items run from stats to verbs of every kind.** A bare number is fine **in a big chunk**: a Common
  is sized near a Banner, for one hero (+30 Attack, not +5). `RARITY_BUDGET` stays the price list.
  Verbs include **triggered defensive items** — e.g. "once a fight, at half HP or less, heal 20%".
- **An item affects the hero in its seat.** Nothing is team-wide, so the playtest that stopped
  team-wide passives (relic pool, 2026-09-07) never comes up.
- **Rerolls are items**, not a base mechanic: e.g. a Rare "once an act, reroll a hero fight's type
  offer", a Legendary "hero fights offer one type more". Base rerolls get added only if triples feel
  like luck in play.
- **Enemies hold items in seats too** — the Elite's affixes were already enemy-side items.

---

## 4. One act

| Beat | Pays |
|---|---|
| Doodle fights (hallway) | XP |
| Hero fights, type picked | XP + a copy |
| Reward rows (1 of 3) | **Treasure** (an item pick, 1 of 3, then a seat; in every row through Act 2) / the **copy node** / **Rest** / an event |
| Camp | Mend + an item (plain Mend from Act 3) / an item / two of four |
| Guardian | XP |
| **Hoard** (after the Guardian) | One of three, Legendary or Mythic |

Items come only from map nodes. With one item a seat (`docs/active-items.md`), supply now decides how
often a seat's item is replaced, not how full it gets.

---

## 5. Cut

| Goes | Because |
|---|---|
| Gems, `RosterEntry.gems`, the Lapidary, the Gem Cache | Stats are items now; Evolution is copies |
| Mastery pips | Evolution is copies |
| Boons | A passive on one hero is an item in its seat |
| The Guardian's Banners | Its payout is the Hoard; nothing is team-wide |
| The Mana Well, the Ley Line, the Forge | Items |
| Sockets, absorption, `mergeIntoHeld`, the who-screen | Seats |
| The Elite, the Skirmish, the Recruit node | The hero fight's type pick |
| The replace-or-decline move offer | Known list + loadout |
| **HP and MP potions, the purse, every flask faucet** | Active items aren't fun (per user direction); triggered items replace them |

**Parked, not decided:** Classes (the Academy) and Patrons may be cut or rethought. A Class grants a
move, and moves belong to heroes; a Patron reads naturally as a flavoured item source.

**Fallout from cutting potions:**
- Mana carries between an act's fights (since 2026-11-24) and the MP flask was its release valve —
  triggered items must take that over (e.g. "once a fight, when no move is castable, restore 40%
  Mana").
- **Drake's Hoard** answers a drink and needs a new innate.
- "Leave an item pays a flask" and the tutorial's flasks go.

---

## 6. The triple, measured on paper

A wanted hero shows on a type's offer half the time (3 of 6); in a fought party of 4, two times in
three. Chasing one type, the chance two more copies have landed:

| Offers of that type | 3-of-6 (50%) | Party of 4 (67%) |
|---|---|---|
| 3 | 50% | 74% |
| 4 | 69% | 89% |
| 6 | 89% | 98% |

With ~16 hero fights a run, a committed player lands several triples. The copies needed, the party
size and the copy node's weight are the three dials on that number.

---

## 7. Decision count

Each hero fight is two decisions — the type on the map, the copy after — so a run has ~30–40 before
items. Both come up at the moment they're made, the cheap kind, and they're quick and fun; accepted
(per user direction). Against it, the replace-or-decline offer, the Gem hand-out, the Boon's who
screen, the Banner and every item who-screen are deleted.

**The one to watch: retooling before every fight.** Hero fights preview the enemy type, so the
strongest play is to re-edit six loadouts against each fight — a screen the player has to remember
to open. Accepted for now; if the designer finds themself doing it every fight, loadout edits move to
nodes the player stops at anyway (Rest, Camp), as Pokémon's move relearner does.

---

## 8. What it reverses

| Invariant (CLAUDE.md) | Becomes |
|---|---|
| Items absorbed, three sockets, never come off, merges | Items in six seats, stacked, no merge |
| A Banner is the only team-wide grant; relics are a team-wide axis | Nothing is team-wide |
| Gems are a stat grant and a pip | Deleted |
| Evolution at 5 Mastery pips | Evolution at three copies |
| Mastery 10 masters the innate | The sixth copy — the second triple — masters it (2026-11-29, per user direction) |
| Moves: take-or-decline offer, replace-or-decline at `MOVE_CAP` | Learned automatically into a known list; `MOVE_CAP` is the loadout |
| The level-up report carries exactly one decision kind | A report only |
| Nothing recruits after a fight (2026-11-11) | A hero fight pays a copy |
| Recruit node is the only way a hero joins | Hero fights and the copy node |
| Elite or Skirmish at the fork | Type-picked hero fights |
| Roster hard cap 6 | Six seated; an unlimited reserve |
| Two potions, a team purse, a free action | Deleted |
| A won encounter drops items, Gems, flasks | XP, and a copy on a hero fight |
| The Mana Well and the Ley Line, the two per-hero exceptions | Deleted — items |

---

## 9. Open

- **Copies needed for the Evolution** — 3 *first pass*; more if supply makes Evolutions common.
- ~~**The mastered innate**~~ — DECIDED 2026-11-29, per user direction: the second triple (six copies).
- ~~**Item supply against seat caps**~~ — the caps are gone, one item a seat (`docs/active-items.md`); supply is that doc's open phase-3 question.
- ~~**Hero fights an act**~~ — DECIDED 2026-11-29, per user direction: rows 2, 4 and 6 (three an act); the opener stays a Doodle breather.
- **The hero-fight party size** (4 *first pass*) and a new hero's arrival level (par *first pass*).
- **The MVP's +50% XP** — keep or cut.
- **The Camp's third door** now that Gems and Gear are gone.
- **Reserve cap** — unlimited *first pass*.
- **Owed moves roll from the current band**: a hero levelled in the reserve past `midLevel` never
  learns its Early pool. Probably right; confirm in play.
- **Classes and Patrons.**
- ~~**The item catalog**~~ — BUILT 2026-11-30 (phase 6): 124 named items, one rarity each.
- **Rerolls as items** and **Charge / family items** (Riposte, Deep Breath, Whetstone…) — not in the
  first catalog: both want a gate or a run-level verb the catalog doesn't have yet.

---

## 10. Phases

1. **Moves** — **IN (2026-11-29)**: known list + loadout, automatic learning, delete the
   replace-or-decline offer. `RosterEntry.spareMoveIds` holds what is known and not carried
   (`knownMoveIds` = carried + spare) and `newMoveIds` the spares not yet looked at. `grantMove`
   never refuses: a move lands in the loadout while there is room, else spare and marked new; an
   Evolution's overflow lands spare the same way. Every at-cap box (level-up, signature, Tutor,
   patron, Class, the Turn, an event's gift) is a free *swap it in?* — **Not now** keeps it spare.
   Until the deck screen (phase 2), loadouts are edited from a **Moves** button on each Roster card
   (`MovesLoadoutOverlay`: tap a carried move and a spare to swap), which wears a quiet dot while a
   spare is new. Offers are still spent by being made, so the pool and schedule are unchanged.
2. **The deck screen** and the reserve — **IN (2026-11-29)**. `RunState.roster` is the six seated
   and `RunState.reserve` everyone else (`heldEntries` both), uncapped. A recruit takes an open seat,
   else the reserve: **nobody is dismissed to make room**, and the Recruit node's and the event
   recruit's who-leaves step is deleted. The reserve levels on every won fight (no report line) and
   learns silently (`run/reserve.ts`): every schedule entry and signature its level reaches is paid on
   the spot. Mends reach it. The Roster is the deck screen: a reserve strip under the six; tap a
   reserve hero, then a seat, to swap — **the seat's gear stays in the seat** (an early piece of §3,
   so a swap never strands items), or an open seat to fill it; Info, Moves and Dismiss sit under it.
   Dismiss is reserve-only, takes two taps, loses the hero's gear, and bars it from the Recruit node.
   *Not yet:* a reserve hero that arrives with its Evolution pips evolves when seated (the level-up
   report's catch-all), not in the reserve.
3. **Copies** — **IN (2026-11-29)**: hero fights with a type pick, the copy after, the copy node,
   the triple Evolution; cut the Elite/Skirmish, the Recruit node and Mastery pips.
   - **The map**: rows 2, 4 and 6 are hero fights (`skirmish` nodes, one tile each); the opener stays
     Doodles; no Elite, Battle or Recruit tile is rolled (the types stay, so old saves resolve).
   - **The type pick**: entering a hero fight raises *Choose Your Foes* — three types in chart order,
     fixed by the map (`heroFightTypes`): one the player fields, one of the Location's, one from any
     type. The tile's tap card previews the three. The party is drawn from heroes of the type picked,
     **the player's own included** — a held hero's copy is how it reaches three. Act 1's are 2v2.
   - **The copy**: a won hero fight raises *Take a Copy* after the level report (`copyPick`), one of
     the heroes beaten. A new hero joins at par with the moves it fought with (a seat, else the
     reserve); a held one merges — copies counted, its moves learned, XP caught up to par
     (`run/copies.ts takeCopies`). Hero fights drop no item and no Gem now.
   - **The copy node** (`copyReward`) takes the Recruit's seat and weight, guaranteed in Act 1's first
     reward row: two copies of one hero of a type the player fields.
   - **The triple**: `RosterEntry.copies` gates the Evolution at 3 and the mastered innate at 6 (the
     curse's Turn and its mastered form likewise). Enemies and old saves read copies off their pips
     (`copiesForMastery`). The cards wear six copy pips, Evolve and Master marked.
   - *Left for phase 4:* Gems still place a stat and count toward a ten-Gem limit a hero, but open
     nothing; the Elite's code stays for old saves. *Kept on purpose:* the Recruit node screen,
     which the tutorial's scripted road still teaches with — re-author that lesson around copies.
   - Measured (sim, 60 runs, greedy pilot — directional): ~2.6 Evolutions and ~6.5 fight copies a
     run; full-clear 15.0 → 11.7%, every death now at a hero fight, which replaced two Doodle
     breathers an act at the player's par.
4. **Seats** — **IN (2026-11-29)**: items into seats, caps by act, the Hoard; sockets, absorption,
   merges, Gems, Boons, Banners, the Mana Well, the Ley Line and the Forge node cut.
   - **A seat is the seated hero's `equipment`**, its position in `RunState.roster`; the reserve holds
     no items. A seat left open keeps its items (`RunState.openSeats`), and whoever fills it next
     takes them; a swap leaves them in the seat. Dismissing a reserve hero loses nothing.
   - **One item a seat since 2026-11-30** (`docs/active-items.md` phase 3, a full seat replaces).
     *Was:* **Caps by act**: `SEAT_CAP_BY_ACT` = 2 / 4 / 6 / 8 (`seatCapForAct`, the finale reads 8). A full
     seat cannot take an item and nothing replaces one; the same item twice is allowed (no family
     rule, no merge — `mergeIntoHeld` is deleted). How a duplicate stacks is whatever the engine
     already does with two of a card; authoring it per item is phase 6.
   - **Where items come from**: no fight drops one (`EQUIPMENT_DROP_CHANCE` all 0). **Treasure** (the
     `equipmentReward` chest, weight 78) is a pick of three on the cache curve, then a seat; the
     **Hoard** after every Guardian is a pick of three at Legendary/Mythic (`run/treasure.ts`); the
     Camp's doors are a Mend (+ a Blessing rider), one item of three, two of four, or an item and a
     Blessing. Every pick is one screen (`ItemCounter`): a piece, then a seat. A single item (an
     event's, a patron's) arrives on the seat ledger (`ItemWhoScreen`), whose decline leaves it.
   - **The Hoard is sized to the act it opens.** The chain advances the act before it, so Act 1's
     Hoard rolls in Act 2's window (Legendary) and lands in a 4-cap seat. `ACT_RARITY_WINDOW` is
     untouched: an Act 1 Hoard read in Act 1 would be Epic (`hoardWeights`), which is the precedent
     shipped where the doc's "Legendary or Mythic" and the window disagree.
   - **Cut**: the Gem Cache, Lapidary, Gem drops and the Camp's Gem counter; the Boon node and the
     Elite's Boon; the Banner screen; the Mana Well, Ley Line and Forge nodes and screens; the socket
     rows, the replace sheet, the merge burst and moving a piece between heroes. Their node types stay
     so an older map resolves, and a tile of one opens a Treasure; a run saved on one of their screens
     opens a Treasure (a node), walks on (a fight's Gems, the Elite's Boon) or opens the Hoard (a Banner).
   - **Kept on purpose**: `RosterEntry.gems` and fitted Gems — enemies still read their pips as
     fitted Gem stats, and an old save's player Gems still count; the Trials teambuilder keeps its
     Gems and three item slots (`CONSTRUCTED_ITEM_SLOTS`); `run.relics` (an old save's Banners still
     count); the Forgemistress's forge step (patrons are parked, §5); `run/boons.ts` as the first
     draft of the item catalog. A recruit or copy now arrives with **no pips** — copies evolve a hero.
   - **The tutorial still teaches Gems and the Recruit node** (`TUTORIAL_GEMS`, `TUTORIAL_ROAD`); the
     lesson needs re-authoring around copies and seats.
   - Measured (sim, 60 runs, greedy pilot — directional): no crash or stranded state; **full-clear
     11.7 → 0%** (Act 1 70%, Act 2 52%, Act 3 36%), ~3.2 items a completed act-run against the doc's
     ~16, every death at a hero fight. The player lost Gems, Banners, Boons, the Mana Well, the Ley
     Line and every fight drop at once; the enemy kept its fitted Gems. Supply against the caps is
     the §9 dial, and the catalog (phase 6) is where items grow to Banner size.
   - **Same day, per user direction: both sides lose Gems, and supply rose without a screen.** A pip
     with no Gem behind it adds nothing — the fill-by-fit is gone, so enemies hold no Gem stats
     (`gemStatModifiers` reads placed Gems only; an old save's placed Gems and the Trials' still count).
     **Every reward row holds one Treasure** (rolled beside two others, Act 1 row 1's copy node kept),
     so an item is always one tile away; **the Hoard pays two of four** on the same screen
     (`HOARD_TAKE`). Measured (sim, 60 runs, directional): full-clear 0 → 8.3%, acts 77 / 57 / 54 /
     50%, still every death at a hero fight; the greedy pilot still takes the Treasure only ~0.55 an
     act, preferring the copy node and the Rest beside it, so a player's supply is a choice.
   - **The Camp's Mend door pays one item of three** in place of its Blessing (same day, per user
     direction): the door most often taken now always carries an item. `mendBlessing` stays resolvable
     for a Camp saved on it.
5. **Potions out** — **IN (2026-11-30)**: the potions, the purse, the Bag and every flask faucet
   cut; two triggered lockets in; Drake's Hoard re-authored.
   - **Cut**: `RunState.consumables`, the fight's potion drop, the Bag key and its pouch, the potion
     loot on the victory screen, the map header's flasks, the How to Play page, the Trials' and the
     Gauntlet's free pair, and the `ConsumableUsed` event and hook. *Leave it* on the seat ledger
     now leaves the piece for nothing, still two taps. A save holding a purse, a fight's rolled
     potion or a board's drink count still opens; the field is ignored.
   - **The lockets** (`data/equipment.ts`), Rare, in the drop pool beside the 80 family items, so
     Treasure, the Camp and the Hoard's lower rolls offer them:
     - **Heart Locket** — +45 HP, +15 Def, **Rally**: once a fight, falling under half HP, heal a
       fifth of max HP. All existing vocabulary (`crossesHpBelow`, `percentMaxHp`).
     - **Moon Locket** — +30 Mana, **Moonrise**: once a fight, entering or ending a round under a
       quarter of its pool, regain 40% of it (never past the pool). Two engine words:
       `ownerManaBelow` (a condition) and `percentMaxMana` (a manaGrant amount). Entering covers
       a hero carrying low Mana into the next fight; the round end covers running dry in one.
   - **Drake's Hoard** takes back its precedent (pre-2026-10-11): *heals for the Mana a Rest
     recovered*, beside Slumber's Ambush on the same Rest — the dragon sleeps on its hoard.
   - *Flagged, not decided:* the lockets' figures (a fifth, 40%, a quarter) and Rare are the potions'
     half-restore scaled down for being free; a second locket in one seat is a stat stick, since the
     card fires once a fight however many are held. Both are phase 6's catalog questions. The
     Bag's CSS in `styles.css` is dead and left for a session not holding that file.
6. **The item catalog** — **IN (2026-11-30)**, then play.
   - **Shape, per user direction**: every item is **one named thing at one rarity** (Risk of Rain 2,
     Slay the Spire) — the family ladder retires from the drop pool. **The random enchant is cut**;
     an element lives on a **typed item**, as **Force, never a % buff** (per user direction), offered
     only while a held hero fields that type (`requiresType`, `heldTypes`).
   - **124 items** (`data/itemCatalog.ts`), every one spending `RARITY_BUDGET` exactly:
     - **Common 33** — 19 stat sticks a Banner's chunk (the families' shapes, named: Iron Sword +30
       Attack) and **14 charms**, one a type, Force 15 (Kindled Heart, Deepcurrent… the old type
       Boons' names).
     - **Rare 43** — 30 stats + one card: the old Awakenings and Boons (Bloodthirst, Sunder, Barbs,
       Quickening…), the two lockets, eight new cards, seven stat pieces, the **Bulwark and Wellspring
       Banners** as items, and the **eight field Heralds** as typed items (Ashen Brazier sets Scorched
       Land on entering).
     - **Epic 21**, **Legendary 15**, **Mythic 12** — bigger stats, two cards, or a strong card
       priced at 40 (`STRONG_ITEM_CARDS`: a knockout refused, a class of harm refused, a payout
       every round). The **Warcry Banner** is an Epic; the six Guardian Uniques are Mythics in the pool.
   - **New cards** (`data/passives.ts`, all existing vocabulary): Oaken Guard (struck: Shield 15),
     Trophy (takedown: heal a fifth), Ember Touch (the first hit on each foe Burns it), Rime Needle
     (hit: SPD ▼), Bedroll (Rest: heal a fifth), Sentry Horn (enter: partner DEF ▲ WIS ▲), Field
     Dressing (leave: heal a fifth), Mirror Shard (struck: the attacker ATK ▼ INT ▼), Executioner
     (takedown: ATK ▲ INT ▲ SPD ▲), Reaper (takedown: Mana refilled, SPD ▲), Phoenix Feather (once,
     under a quarter: heal half), Last Light (the first knockout refused at 1 HP), Breaker (hits pass
     Shields), Anchored (stats can't be lowered), Purified (no foe's negative status lands), Dragonscale
     (25% less at full HP), Outrun (fastest: +20 ATK +20 INT), Butcher / Kindler (+25% on the
     Bleeding / Burning), Plague Mask (the pair can't be Poisoned or Bleed), Drumbeat (round end:
     both foes lose 4%), Satchel (round end: partner heals 5%), Everfull (round end: +10 Mana).
   - **Stacking**: two of one item add their stats and Force and fire their card twice a trigger, as
     before; **a once-a-fight card held twice now fires as one bigger moment** (two Heart Lockets
     heal two fifths) — the engine's `oncePerFight` reads stacks, which closes phase 5's stat-stick
     flag.
   - **The roll shares a rarity's odds among its items** (`pickWeightedEquipment`), so the act curve
     still reads as rarity odds when one rarity holds 43 items and another 12.
   - **Enemies** draw from the catalog too, fitted by the item's own stats (`itemFitsHero`) and a
     typed item only of a type they field; no two of one item.
   - **Kept on purpose**: the family ladder and its enchanted variants stay in the lookup — an old
     save's seats, the Trials teambuilder (`CONSTRUCTED_ITEM_SLOTS`, families) and the patrons'
     family steps still name them. Moving the Trials onto the catalog is a follow-up.
   - **Art**: a catalog item draws its kind's sprite (the family's), tinted to its element where it
     has one; the Uniques keep theirs. Bespoke sprites are a PixelLab pass for later.
   - *Flagged, first pass:* every figure — Force 15 on a Common, the 40-point strong cards, Drumbeat's
     4% — and the rarity counts. Rerolls and Charge / family items are not in it (§9).
   - Measured (sim, 60 runs, greedy pilot, same seed as phase 5 — directional): no crash or stranded
     state; full-clear 6.7 → 11.7%, acts 75 / 62 / 79 / 46%, the finale 70%; field sets 50 per 1000
     player turns, the Heralds now arriving on items. The pilot still takes ~5.6 items a run.
