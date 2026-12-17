# The campaign

Direction set 2026-12-15 and 2026-12-16, per user direction. **Nothing here is built.** Until a
phase in §12 lands, every rule in `CLAUDE.md` stands. This doc records what is decided, what is
proposed, and what is still open, and lists the invariants it reverses (§11).

Each section separates three kinds of statement:

- **Decided** — the designer's call, dated.
- **Proposed** — the shape I suggested and the designer accepted in broad terms; the numbers are
  first-pass and meant to be set by playing.
- **Open** — not yet discussed or not yet settled. Do not resolve these silently.

## 1. Why

Six months of building the roguelike found two things:

1. **The attachment systems never pay off inside a run.** Ranks, Evolutions, mastered innates
   and signature moves are the parts players care about, and a 45-minute run ends before most of
   them land. The sim measured about one Evolution a run (pass 26).
2. **A 15-type chart needs familiarity this game doesn't have.** Pokémon leans on thirty years of
   players learning its chart. A small mobile game has to be readable on first contact.

## 2. The shape

**Decided (2026-12-15):** the main game is **long-term progression**. Players grow attached to
heroes, unlock more over time and max out stats and movesets. The game plays like menu-driven
Pokémon: no walking around a world, but a campaign, a party and a Rival.

- The existing **Locations become dungeons**, with raids as a possible later layer.
- **The Rival is the narrative spine** (`docs/guardian-pairs.md` built the first version as
  Quill, the Inkmaster's apprentice).
- **The roguelike may survive as a separate mode.** It is not the main game.
- **VGC is no longer the north star.** Doubles combat stays; the chart and the drafting do not
  have to.

**Anchors:** Pokémon (campaign, starter, rival, levels to 100), Monster Sanctuary (two equal
evolved forms), Darkest Dungeon (home base, expeditions, what a loss costs), Monster Hunter
(ranked versions of the same place).

## 3. Business model

**Decided (2026-12-15):** a **cheap premium title, about $5, with little or no
microtransactions.** At most, bundles of guaranteed fun content, never a random draw for money.

**Decided (2026-12-15):** **everything is obtainable for free and fairly easily** if the player
wants it. Unlocks are **slow at first and very easy after the main campaign**. Some randomness
in how an account progresses is welcome; it is the part of a gacha worth keeping, without the
payment.

**Consequence:** Stardust, the Starfall, copies and Pages were shaped for a gacha economy. Treat
each as suspect until it earns a place here.

**Open:**
- Paid upfront, or free to try with a one-time unlock? Apple Arcade is a third route.
- What a bundle holds, if anything, once every hero is free.

## 4. Elements

**Decided (2026-12-15):** **cut the 15-type chart down to a small element system** that is easy
to grasp. Distinct identities and wide movesets stay.

**Decided (2026-12-16, per user direction): the wheel is locked.** Eight elements on two
triangles and a pair, with Ink apart.

```
Fire → Nature → Water → Fire
Arcane → Spirit → Steel → Arcane
Light ⇄ Shadow
```

The Mystic triangle runs the other way from the 2026-12-15 lean (Arcane → Steel → Spirit), per
user direction. Spirit → Arcane was the arrow that didn't read.

**The rules:**

1. **Along an arrow, 2× forward and ½× back.**
2. **Light and Shadow hit each other for 2×**, both ways. Neither resists the other.
3. **Everything else is 1×**, including a hero's own element and every hit between the triangles.
   An element does not resist itself: that would be a second rule to learn and would make mono
   teams sturdier.
4. **Ink is unchanged** (`docs/doodles.md` §4): 2× against every element, ½× against Ink, held
   only by the enemy.
5. **STAB 1.25, multiplying dual types, and the 0.25× soft floor all stay.**

**The rule the player learns: every element has exactly one weakness.** The multiplier stays a
loud 2× because, with one weakness each, most hits are neutral and the hits that aren't need to
be felt.

**How the fourteen types fold in**, with the line that teaches each arrow:

| Element | Takes in | Its arrow |
|---|---|---|
| Fire | Fire | Fire burns Nature |
| Nature | Nature, Stone, Beast | Roots drink Water |
| Water | Water, Frost | Water puts out Fire |
| Arcane | Arcane, Storm | Exorcism binds spirits |
| Spirit | Spirit, Mind | Ghosts pass through armour |
| Steel | Iron, Mech | Cold iron breaks enchantments; a lightning rod grounds a storm |
| Light / Shadow | themselves | Each ends the other |

- **Stone goes to Nature**, not Steel: earth and roots are one domain, and Steel would reach about
  19 heroes against a target of 10.
- **Storm in Arcane now loses to Steel.** The lightning rod is what teaches it.
- **Type is still the domain a hero's power draws from**, not its body.
- Per-hero exceptions to the fold (Vex and Lucius to Shadow, Coil to Spirit, Kitsu to Fire,
  Sentinel to Steel, as the roster sheet maps them) are roster-cut calls, not part of the wheel.

**Proposed:** split **identity** from **matchups**. An element's identity lives in the verbs its
kits carry, and the folded types survive as verbs: Freeze stays Water's, Bleed stays Nature's,
Daze stays Arcane's. That is how a small chart keeps wide movesets. Writing down each element's
verbs is the next design pass.

**What locking it starts:**
- **Field effects come down to about one per element.** Nature would otherwise inherit Verdant
  Earth, Bedrock and Blood Moon.
- **The Rival's fourteen apprentice bodies become eight** (`src/data/apprentice.ts`), and the
  Locations partition eight elements instead of fourteen.

**Open:**
- Whether the player can ever use Ink. It waits on the frame (§13).

## 5. The roster

**Decided (2026-12-16):** **cut the roster to about 10 each of Fire, Water, Nature, Arcane, Spirit
and Steel, with Light and Shadow rarer.** Keep the favourites. Fire is short and needs new heroes
from PixelLab.

The **roster sheet** (`art/concepts/roster-sheet/`,
https://claude.ai/artifact/5kBPymxaPqresBYPrrdagh) shows all 84 heroes under the leaning wheel,
with Keep / Maybe / Cut marks. It is parked. Starting counts there: Fire 7, Water 12, Nature 15,
Arcane 12, Steel 13, Spirit 11, Light 6, Shadow 8.

**Decided (2026-12-16):** the player **starts with a guaranteed starter, one each from Fire,
Water and Nature.**

**Proposed:** **the Rival takes the starter that beats yours**, as Gary does.

**Open:**
- Which three heroes are the starters. They need to be strong, readable and drawn to be loved.
- How the rest of the roster is unlocked: campaign beats, dungeon drops, recruitment after a
  fight, or a free draw of some kind (§3's randomness).

## 6. Levels and XP

**Decided (2026-12-16):** **levels go to about 100, on a slower curve.** One fight must never
take a hero from level 1 to 5.

**Decided (2026-12-16):** **copies are scrapped.** A hero grows by being taken into battle: battle
→ XP → progression.

The curve `XP(L) = L³` already matches Pokémon's Medium Fast group and can stay. The 1 → 5 jump
comes from the flat per-act XP figure (`ENCOUNTER_XP_BY_ACT`), not from the curve.

**Proposed:**
- **XP scales with the level gap**, on Pokémon Gen 5's shape:
  `XP × ((2·E + 10) / (E + H + 10))^2.5`, where E is the enemy's level and H the hero's. Grinding
  low content limits itself, and a hero behind the party catches up on its own.
- **Pacing:** about level 10 in the first hour, 50–60 at the end of the campaign, 60–100 in the
  post-game.
- **Par is deleted.** Enemy levels are authored per dungeon and rank (§7), not derived from the
  player.
- **XP goes to the heroes who fought**, not the whole roster. This reverses roster-wide levelling;
  the scaled XP above is what keeps a benched hero from falling hopelessly behind.
- **What a level pays:** stats, and moves off a learnset by level. Dungeon **tomes** teach moves
  outside it. The signature stays a level learn. The **mastered innate** lands around level 70.
- **A duplicate hero becomes XP** for the one you hold.

**Open — stat growth to 100.** Grades pay about 9.1 points a level, which is about 900 points
at 100 on a 550 base. Options:
- Pokémon's shape, roughly `base × level / 50`, with grades setting the spread.
- Keep grades and shrink a level's roll.

Either way the 550 budget and the grade budget (`GRADE_BUDGET` = 28) need restating against the
new cap.

## 7. Dungeons and ranks

**Decided (2026-12-15):** the existing **Locations are dungeons**.

**Decided (2026-12-16):** **dungeons have ranks.** An early Blighted Shrine is beatable with a
low-levelled party; its next rank is about 10 levels higher and pays better.

**Proposed** (Monster Hunter's ranks, Darkest Dungeon's levels):

| Rank | Enemies | Extra |
|---|---|---|
| I | Early Doodles | — |
| II | Mid Doodles | — |
| III | Late Doodles | one Elite affix |
| IV | Late Doodles | two affixes and a harder boss |

The Doodles' authored encounters per Location (`docs/doodles.md`) and the Guardian + Rival pair
(`docs/guardian-pairs.md`) carry over as a dungeon's floors and its boss.

**Decided (2026-12-16, per user direction): dungeons are chosen from a scroll, not a map.** One
card a dungeon, in campaign order, painted with the Location's backdrop, its elements and recommended
level on it and a mark per rank cleared; a dungeon not yet reached is greyed with one line naming
what opens it; the Rival takes a card of its own between dungeons. The world map stays shelved
(`docs/world-map.md`). Mockups: https://claude.ai/artifact/7vAwkatsPwdUTQyh5bLg85.

**Proposed:** the inside of a dungeon is today's run map stood upright as floors, with the Rest as
the node that heals and banks loot (§10), and the Guardian and the Rival as the boss.

**Open:**
- How long a dungeon run is. About 10 minutes is the working figure in §9's farming estimate.
- Where the Rival appears: a dungeon's boss, an ambush partway in, campaign beats between dungeons.

## 8. Home base and expeditions

**Decided (2026-12-16):** **a home base** where the player sets the party, movesets and
loadouts. **Leaving it locks the party in** for the expedition.

This is Darkest Dungeon's Hamlet. It is also the one screen the player opens on purpose, so it
should hold every edit and nothing else (CLAUDE.md "Count decisions, not screens").

**Decided (2026-12-16, per user direction): the base is a tab bar whose centre tab is the base
itself**, Clash Royale's bar over Darkest Dungeon's Hamlet. Every edit is one tap from anywhere,
and the centre tab is a painted scene of buildings that changes as coins are spent on them, so the
currency's sink is seen. The tabs: Party, Heroes, Base, Expeditions, Shop.

**Decided (2026-12-16, per user direction): the lock-in screen shows each hero's equipment** beside
its level and element, so the loadout is checked where it is committed.

**Open:**
- How big the expedition party is. Every fight fields the whole six today.
- What carries from the current run's machinery: Rest nodes, events, Treasure, the Shop.
- Which buildings the base has, and what upgrading each buys (§10's currency sink).

## 9. Evolution and mastery

**Decided (2026-12-15):** **an Evolution is two equally cool forms**, Monster Sanctuary-style,
replacing the pick-3 path. **Pick one first and unlock the other later.** The designer is
hesitant to tie the two forms to Light and Shadow.

**Decided (2026-12-16):** **Evolution and mastery are unlocked by special rewards from clearing
certain dungeons.** They must be **farmable enough that every hero can be evolved** by a player
willing to grind.

**Proposed:**
- **Evolution items are per element**, dropped by that element's dungeons; the dungeon's rank
  sets the item's tier.
- **A boss clear always drops one.** No clear goes unpaid.
- **Rough farming cost:** about 230 items at 10 minutes a run is about 38 hours to evolve
  everything. That figure is the dial, not a target.
- **The form is gated on a level as well as the item**, so an item alone can't evolve a level-5
  hero.

**Open:**
- What the two forms differ in: typing, Class, kit, look. The Class paths
  (`docs/evolution-classes.md`) are one source; two of today's three paths per hero is another.
- What mastery is now. The mastered innate is one candidate, unlocked by a rarer drop.
- Whether swapping to the other form, once both are open, happens only at the home base.

## 10. Losing and the currency

**Decided (2026-12-16):** **a loss inside a dungeon follows Darkest Dungeon's middle option.**
XP earned is kept, unsecured loot is lost, and **the player pays part of their currency**, the
way a Pokémon player pays the trainer who beat them when they white out.

**Proposed:**
- **Loot is secured at rest nodes** inside a dungeon, as well as at the exit. A rest node heals
  and banks.
- **The share lost scales with rank**, from about 10% at Rank I to about 25% at the top.
- **Losing to the Rival pays the Rival**, and the Rival's next line says so.
- **The defeat screen says what was lost, at the moment it is lost**, naming the consequence
  ("You dropped 120 coins and the loot from this floor"). The map does not warn about it in
  advance.

**Open — the currency itself.** Gold was deleted on 2026-11-13 because nothing worth buying stood
behind it. A loss only stings if the currency buys something the player wants. Candidates:
- **Tomes:** moves outside a hero's learnset, a TM shop.
- **Home-base upgrades:** reserve space, a training yard, a scouting table.
- **Expedition supplies:** passive charms for one expedition. Potions stay deleted
  (CLAUDE.md "Consumables").
- **Never Evolution items.** Buying them would empty the farming loop.

## 11. What it reverses

Once the matching phase lands, each of these `CLAUDE.md` invariants is reversed:

| Invariant | Becomes |
|---|---|
| ~45-minute runs: draft → fights → relics | A campaign of dungeon expeditions from a home base |
| 15 types, the full chart | Eight elements: Fire→Nature→Water, Arcane→Spirit→Steel, Light⇄Shadow; Ink apart |
| VGC as the reference game | Pokémon's campaign, Monster Sanctuary, Darkest Dungeon |
| 84 heroes, six a type | About 10 a main element, Light and Shadow rarer |
| The draft; no starters | A guaranteed Fire, Water or Nature starter |
| `MAX_LEVEL` = 30; par | Levels to about 100; enemy levels authored per dungeon rank |
| Roster-wide levelling | XP to the heroes who fought, scaled by level gap |
| Copies fill ranks; packs and the copy node | No copies; levels, tomes and dungeon drops |
| Evolution at rank 4, one path of three | Two forms, unlocked by a dungeon drop |
| Mastered innate at rank 10 | A level and a dungeon drop |
| Gold is deleted | A currency returns, with a loss penalty and a sink |
| Pages and the Shop (in-run currency) | Folded into the campaign currency, or cut |
| Stardust, the Starfall, the Observatory | Under review; a premium game sells no draws |
| Five chapters, 16 fights a run, items by chapter tier | Dungeon floors; item levels I–IV by rank (§14) |
| An item belongs to a seat and never comes off | A kept stash, one item a hero, set at the base (§14) |

Everything else stands until it is named here: the damage and heal formulas, Mana, Rest, Shield,
stat stages, Charges, timed statuses, Field Effects, active items, the engine's event stream and
content-as-data.

## 12. Phases

**Proposed order** (none started):

1. **Elements.** The wheel is locked (§4); map every hero, and retype the moves and the chart in data.
2. **The roster cut.** Fill in the sheet's marks, then draw the new Fire heroes (PixelLab).
3. **Levels to 100.** Scaled XP, the stat growth rule, learnsets to 100, no copies.
4. **A dungeon.** One Location as a dungeon with Ranks I–II, the home base, the lock-in, and the
   loss rule.
5. **Evolution forms.** Two forms per hero and the dungeon drops that unlock them.
6. **The campaign.** The starter, the Rival's beats, dungeon order, the currency and its sink.
7. **The post-game.** Ranks III–IV, mastery, easy collection.

**Open:** whether the roguelike is kept as a mode while this is built, or shelved, as the Trials
and the Gauntlet were.

## 13. The frame

**Decided (2026-12-15):** **the name Twofold Heroes stays. The Inkmaster/storybook frame is
optional**, and the designer is open to whatever packaging sells best on mobile.

**Proposed:** a Guild and the Rival, with "twofold" as the hook: every hero's two forms.

**Open:** the frame, and with it whether Ink and the Inkmaster stay as the enemy.

## 14. Equipment

**Proposed (2026-12-16):** keep the item's shape and rebuild the economy around it. Asked whether
the trigger items should stay; this is the recommendation, not yet decided.

**What stays** (`docs/item-triggers.md`): an item has a **trigger**, a **count** and a **payoff**,
fires on its own after the action that fills it, and is drawn as its own beat (Pokémon's berry pop).
The object still fixes the stat (a blade swings with Attack, a focus with Intelligence, a charm deals
no damage), a payoff never fills a meter, and an item is priced over 3, 5 and 8 rounds of its
likeliest holder doing its trigger. That is Pokémon's held item, and it came out of the 12-09
playtest for a reason the campaign doesn't change: the decision an item gives is who holds it.

**What changes**, because each was shaped by a 45-minute run:

| Today (the run) | In the campaign |
|---|---|
| An item belongs to a seat and never comes off (`docs/gear-absorption.md`) | Items go into a stash the player keeps, set on heroes at the base |
| Early / Mid / Late tiers, opened by chapter | **One item, levels I–IV**, the level a drop arrives at set by the dungeon's rank |
| Offered only while a held hero fields its type | Every item can drop; its element stays, for its verbs and STAB |
| Typed over 14 types, 56 items | Re-sorted onto the eight elements |
| The run ends, so the item ends | Kept for good, so it needs somewhere to grow |

**Item levels replace tiers.** Each item exists once. An Ember Knife dropped at Rank III arrives at
level III. A level raises the payoff, never the count, which is the old rule that a later item is a
bigger payoff and never a longer wait. Nothing goes obsolete (a Rank I favourite is worth raising),
the catalog needs no Early/Mid/Late versions of one idea, and **coins raise an item a level, up to
the highest rank the player has cleared** — the ceiling stays a reward for clearing, and coins get a
second sink beside the base's buildings (§10). Monster Sanctuary's +1 to +5 is the precedent.

**One item a hero**, Pokémon's held item: six decisions at the base, all readable. **A second slot
is a candidate payoff for mastery**, which lost its trigger with copies (§9).

**Still no stats on items.** Stats belong to levels and growth grades; stat gear would bring back the
bare number that gets a screen. A stat axis on gear would be a decision of its own.

**The catalog re-sorted onto the wheel** (`docs/item-catalog.md`, four a type today):

| Element | Items | From |
|---|---|---|
| Fire | 4 | Fire |
| Water | 8 | Water, Frost |
| Nature | 12 | Nature, Stone, Beast |
| Arcane | 8 | Arcane, Storm |
| Spirit | 8 | Spirit, Mind |
| Steel | 8 | Iron, Mech |
| Light | 4 | Light |
| Shadow | 4 | Shadow |

Nature is heavy and Fire, Light and Shadow are thin, which mirrors the roster cut (§5): a re-sort and
gap-filling, not a fresh catalog.

**The lock-in screen shows each hero's item** (§8), with its level, so the loadout is checked where it
is committed.

**Open:**
- Coins now buy buildings, tomes and item levels. Which comes first in the early game, when coins are
  scarcest?
- Item payoffs are priced over 3, 5 and 8 rounds of a run's fights. Dungeon fights may run longer or
  shorter; re-check once a dungeon is playable.
- Whether a duplicate drop of an item already held raises it, turns into coins, or both.
- Whether the "once a round" rule for an item's payoff (`docs/item-triggers.md` §7) stands unchanged.
