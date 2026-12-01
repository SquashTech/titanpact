# Types rework: Ink for Ancient, and a chart with identity

**PROPOSED 2026-12-01, per user direction** (the user asked for the draft; nothing here is decided).
Two linked proposals: **Ink replaces Ancient** as the fifteenth type, and **the fourteen draftable
types get uneven chart profiles** so each one plays differently. Until a §6 phase lands, every rule
in CLAUDE.md and `docs/types-and-heroes.md` stands, "Ancient is special (LOCKED)" included. §7 lists
what this would reverse.

---

## 1. Why

**Ancient fit the Titan, and the Titan is gone.** Ancient's fiction was the seal: every Guardian is
X/Ancient because "the Ancient half is the seal" (`docs/lore.md` §2), and the Herald and the Eyes
are mono-Ancient as pieces of the Titan. Under the Storybook (`docs/worlds.md` §2.7) there is no
seal and no Titan. The finale is the Inkmaster's Herald and his two Hands, and its kit has already
been renamed for writing (Underline, Strike Through, Blotter, Red Pen, Spilled Ink). The type
underneath them is the one piece still named for the old frame.

**Ancient never had a mechanic, only a number.** Its whole identity was a 0.5 in every column and
an empty row. That made Guardians bulky and the finale long. It never asked the player to read or
answer anything.

**The chart is in equilibrium.** Counted against the other thirteen draftable types today:

| | Hits super-effective | Hits resisted | Weak to | Resists | Net |
|---|---|---|---|---|---|
| Range across all 14 | 2–4 | 2–4 | 2–4 | 1–4 | −2 to +1 |

No type resists itself, no type is a wall and no type is glass. Every type is "a few good matchups,
a few bad ones". Pokémon types feel different because the numbers are uneven on purpose: Steel
resists ten types, Ice is weak to four and resists one, Normal hits nothing hard, and Ghost and
Dragon are weak to themselves.

---

## 2. Ink: the Inkmaster's type

### 2.1 Who holds it
- **Enemy-only, as Ancient is.** No hero is Ink-typed, and no hero can learn an Ink move. The
  fourteen draftable types and the 84 heroes are untouched.
- **The Herald and the two Hands** become mono-Ink, taking the place of mono-Ancient.
- **A new Doodle line: the Inkmaster's own scribbles.** It is a line of three tiers like the others,
  drawn clean in the Doodles' style. **It has no drips and no ink running through the body**: those
  were mocked and rejected on 2026-11-27 (`docs/worlds.md` §2.7). An Ink Doodle is a sketch, a
  pen-line creature, not a splash. The other thirteen Doodle lines stay their elements.
- **Guardians** are an open question (§5.1). They are X/Ancient today, and the Ancient half is
  where their bulk comes from.

### 2.2 Its chart cells
Ink is close to neutral, so its threat comes from its mechanic (§2.3), not from its cells.

| Ink attacking | Super-effective | Resisted |
|---|---|---|
| | Light (ink stains a blank page), Mind (it writes over thought) | Water, Ink |

| Ink defending | Weak to | Resists |
|---|---|---|
| | Water (it washes out), Light (it reveals the page) | Shadow, Mind, Ink |

This gives the finale two readable answers, Water and Light, where Ancient gave none.

### 2.3 Its mechanic: Inked
- **Ink moves mark a hero as Inked.** An Ink move's hit on an Inked hero takes **×2**, as its own
  term in the damage pipeline, after `TypeMult`. It still respects the 0.25×–4× clamp, so an Inked
  Light hero tops out at 4×.
- **It can be answered.** Inked comes off with a Cleanse or a switch (`clearsOnSwitch`, Burn's
  shape) and is otherwise timed. The player's options are to clear it, to rotate out, or to kill
  the hero that applies it.
- **Engine.** It is a new damage-pipeline condition: a typed multiplier that reads a status on the
  target, beside `damageModifier.requiresTargetStatuses`, which only covers passives today. It does
  not touch the stat pipeline or the locked damage formula. Pokémon's Tar Shot is the precedent.

### 2.4 Writing verbs: what Ink teams build on
Each verb is a move rider or a passive, authored as data.

| Verb | Does | Engine |
|---|---|---|
| **Smudge** | Inks the target's partner as well | an `applyStatus` rider on the ally of the target (targeting) |
| **Redact** | Spends one of the target's Charges | **new**: `spendCharge`, the mirror of `restoreCharge` |
| **Rewrite** | Flips the target's raised stages into lowered ones | **new**: `invertStages`, beside `clearRaisedStages` |
| **Erase** | Strips the target's Shield | **new** primitive, or a Shield-only cleanse |
| **Strike Through** (the Hand's) | Already built: a hit aimed only at a marked hero | existing |
| **Spilled Ink** (the field) | Already built: Withering Gaze renamed; Ink is exempt | `exemptTypes: ['Ink']` |

### 2.5 Encounters designed around Ink teams
Ink works in combinations, so it belongs in **authored warbands that play their engines**
(`src/data/warbands.ts`, `AiContext.playsEngines`), not in random draws. Three shapes to start:

- **Mark and cash out.** One Smudge marker and one heavy Ink hitter. The answer is to kill the
  marker, or switch the Inked hero out.
- **Spilled Ink.** A field setter and Doodles whose moves read the field. The answer is to set your
  own field over it.
- **Redact and stall.** Redact and Rewrite on a bulky front pair that drains Charges and stages. The
  answer is to put the pressure up front instead of setting up.

Where these teams appear is §5.3.

### 2.6 What happens to the fourteen Ancient moves
They are the Herald's and the Eyes' kits. They become Ink moves with their ids kept, and their
riders take the writing verbs where they fit. Archon Blast, the Manticore's borrowed move
(`src/data/enemies.ts`), is reviewed with them.

---

## 3. The chart: identity by shape, not by net

### 3.1 The principle
**Keep each type's net in a narrow band; make its shape lopsided.** The north star ("no hero is a
trap pick") is why the net stays narrow. The shape is where identity lives: how many resists, how
many weaknesses, how many targets it hits hard, and what a mirror match does.

Profiles the draft uses:
- **Wall:** many resists, few weaknesses, hits little hard. It's the pivot partner in doubles.
- **Glass:** hits many types hard, has many weaknesses and few resists. It trades fast.
- **Bruiser:** hits many hard and is average on defence.
- **Elemental:** resists itself and holds steady on defence.
- **Plain:** nothing stands out, which makes it the most reliable pick.
- **Specialist:** one or two lopsided matchups and neutral elsewhere.
- **Self-weak:** weak to its own type, so a mirror match is a race.

**The resist cap is 7.** With no immunities and no spread reduction, a type that resists 8 or more
becomes the automatic partner for everything.

### 3.2 One line a type
Each rule is what the player should be able to say about the type after a few runs.

| Type | Profile | The rule |
|---|---|---|
| **Iron** | Wall | Shrugs off the world; heat, lightning and machines go through it |
| **Frost** | Glass | Hits the living and the wet hard; cracks to fire, stone, steel and light |
| **Storm** | Glass | Surges through water, metal and wire; grounded by stone and roots |
| **Arcane** | Glass | Unravels thought, spirit and light; resists nothing |
| **Stone** | Bruiser | Crushes fire, storm, frost and machines; worn down by water and roots |
| **Fire** | Elemental | Burns the green, the cold and steel; very hard to burn |
| **Water** | Elemental | Douses fire, wears stone, shorts machines, washes ink |
| **Nature** | Elemental | Roots the storm, the stone and the water; many things resist it |
| **Mech** | Elemental | Breaks iron, spells and spirits; rusts in water |
| **Beast** | Plain | Claws casters down; fears only the cold and the storm |
| **Light** | Specialist | Banishes shadow and ink; neutral nearly everywhere else |
| **Shadow** | Specialist | Preys on minds, spells and life; flees the light |
| **Mind** | Specialist | Outthinks spirit, spells and light; blank to steel and machines |
| **Spirit** | Self-weak | Untouched by stone, claw and steel; hunted by minds, machines and its own |

### 3.3 The draft chart
Rows attack and columns defend. **2** is super-effective, **½** is resisted, **·** is 1×. The last
row and column are Ink.

| atk \ def | Fir | Wat | Fro | Stm | Stn | Nat | Lgt | Shd | Arc | Mnd | Spr | Irn | Mch | Bst | Ink |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **Fire** | ½ | ½ | 2 | · | ½ | 2 | · | · | · | · | · | 2 | · | · | · |
| **Water** | 2 | ½ | · | · | 2 | ½ | · | · | · | · | · | · | 2 | · | 2 |
| **Frost** | ½ | 2 | ½ | 2 | · | 2 | · | · | · | · | · | ½ | · | 2 | · |
| **Storm** | · | 2 | · | ½ | ½ | ½ | · | · | · | · | · | 2 | 2 | 2 | · |
| **Stone** | 2 | · | 2 | 2 | · | ½ | · | · | · | · | ½ | ½ | 2 | · | · |
| **Nature** | ½ | 2 | · | 2 | 2 | ½ | · | · | · | · | · | ½ | · | ½ | · |
| **Light** | ½ | · | 2 | · | · | · | ½ | 2 | · | · | · | ½ | · | · | 2 |
| **Shadow** | · | · | · | · | · | 2 | ½ | · | 2 | 2 | · | · | · | ½ | ½ |
| **Arcane** | · | · | · | 2 | · | · | 2 | · | · | 2 | 2 | · | ½ | · | · |
| **Mind** | · | · | · | · | · | · | 2 | ½ | 2 | ½ | 2 | ½ | ½ | · | ½ |
| **Spirit** | · | · | · | · | · | · | 2 | 2 | · | ½ | 2 | · | ½ | · | · |
| **Iron** | ½ | ½ | 2 | ½ | 2 | · | · | · | · | · | ½ | ½ | · | · | · |
| **Mech** | · | ½ | · | · | · | · | · | · | 2 | · | 2 | 2 | ½ | · | · |
| **Beast** | · | · | · | · | ½ | · | · | · | 2 | 2 | ½ | ½ | · | · | · |
| **Ink** | · | ½ | · | · | · | · | 2 | · | · | 2 | · | · | · | · | ½ |

### 3.4 What the draft does to the numbers
Counted against the fourteen draftable types; Ink's own cells are not in these counts.

| Type | Hits SE | Hits resisted | Weak to | Resists | Net | Net today |
|---|---|---|---|---|---|---|
| Fire | 3 | 3 | 2 | 5 | +3 | 0 |
| Water | 3 | 2 | 3 | 4 | +2 | +1 |
| Frost | 4 | 3 | 4 | 1 | −2 | 0 |
| Storm | 4 | 3 | 4 | 2 | −1 | 0 |
| Stone | 4 | 3 | 3 | 3 | +1 | 0 |
| Nature | 3 | 4 | 3 | 4 | 0 | −1 |
| Light | 2 | 3 | 3 | 2 | −2 | −2 |
| Shadow | 3 | 2 | 2 | 1 | 0 | 0 |
| Arcane | 4 | 1 | 4 | 0 | −1 | +1 |
| Mind | 3 | 4 | 3 | 2 | −2 | −1 |
| Spirit | 3 | 2 | 4 | 3 | 0 | +1 |
| Iron | 2 | 5 | 3 | **7** | +1 | +1 |
| Mech | 3 | 2 | 3 | 4 | +2 | +1 |
| Beast | 2 | 3 | 2 | 2 | −1 | −1 |

Resists now run **0 to 7** (today 1 to 4). The net band widens a little, to −2…+3 from −2…+1. The
net is a count of matchups, not a measure of power; §6's sim is what judges power.

### 3.5 What changes
**51 of the 196 draftable cells change:** 27 added, 18 removed and 6 flipped.

- **Self-resists added:** Fire, Water, Frost, Storm, Nature, Light, Mind, Iron and Mech resist
  themselves. **Spirit is weak to itself.** Shadow, Arcane, Stone and Beast stay neutral in the
  mirror.
- **Iron becomes the wall:** it resists Frost, Stone, Nature, Light, Mind, Beast and itself (7;
  Stone, Nature, Light, Mind and Iron are new, Arcane no longer). Its weaknesses are Fire (new),
  Storm and Mech.
- **Iron's own attacks are resisted more:** Fire, Water, Storm, Iron and Spirit now take ½ from it.
- **Beast becomes plain:** it loses its hit on Nature and its resists to Frost, Storm and Mech
  attacks, and Mech no longer hits it hard. It keeps its claws on Arcane and Mind.
- **Flipped:** Storm now hits Mech hard (was resisted) and Mech resists Arcane and Mind (Arcane and
  Mind hit it hard today). Arcane hits Light hard (was resisted). Mind hits Arcane hard (was
  resisted). Shadow is resisted by Light (it hit Light hard).
- **Other additions:** Frost and Nature hit Storm; Stone hits Frost and Mech; Shadow hits Arcane;
  Mech hits Spirit.

§3.3 is the full cell list; phase 1 lands it with a test that pins §3.4's counts.

### 3.6 Why not streamline
Merging the overlapping types (Mind, Arcane and Spirit; Iron and Mech; Water and Frost) would make
the chart easier to learn on a phone. It would also cost six heroes a type, their slates, their
Doodle lines and their Locations. Sharpening the chart gets the identity without deleting content,
so this proposal sharpens. If the fifteen-type wheel still reads as too many after playtest,
merging is the next conversation.

---

## 4. Doubles consequences to watch

- **Walls as partners.** Iron at 7 resists is the obvious pivot. If Iron partners show up in most
  winning teams, the cap goes to 6.
- **Spread moves into glass.** A spread hit on a Frost/Arcane pair finds two weaknesses at once. That
  is a real reason to draft a wall beside a glass type, and the intended shape of the choice.
- **Mirrors.** Self-resist slows elemental mirrors, and Spirit's self-weakness speeds its mirror up.
  Hero fights that offer an enemy type you already field will play differently.
- **Beast heroes.** Six heroes lose matchups. Plain should be carried by stats and kits, so watch
  Beast's win rate by hero in the sim.
- **Doodles.** Every Doodle line takes its type's new profile. An Iron Doodle wall in the hallway
  makes fights longer; an Arcane Doodle has nothing it resists.

---

## 5. Open — DO NOT silently resolve

1. **Guardians.** They are X/Ancient today, and Ancient's all-resist column is a large part of their
   bulk. Options:
   - **(a) X/Ink.** The Inkmaster has written over them. The boss's typing becomes something to
     scout: bring Water or Light. It also makes every Guardian weaker to Water and Light and loses
     the all-resist, so the Guardian curve needs re-fitting.
   - **(b) Mono X with a "Bound" passive.** Its damage taken is ×0.5 from everything, as a
     damage-pipeline term. It keeps today's bulk and makes the Guardians plain to read.
   - **(c) Mono X and nothing else.** Bulk comes from level and HP alone.

   Recommendation: (a), because it gives the type a story beat in every act and not just the finale,
   with the Guardian levels re-fitted to match. `docs/lore.md`'s "a Guardian is Ancient-second" rule
   retires with the seal.
2. **Ink the currency.** Ink is already the Worlds' currency (`docs/worlds.md` §2.5), and how
   players earn it is open. A type and a currency with one name will blur on screen. Either the
   currency is renamed, or this proposal gives it a source story: ink taken back from the
   Inkmaster's creatures.
3. **Where Ink teams appear.** The finale only? An Ink warband every act, as a hallway fight or the
   Guardian's escorts? A Necropolis-style Ink Location? (Today Ancient is the Necropolis's one
   affinity type in `src/data/locations.ts`.)
4. **Ink heroes later?** Enemy-only is the starting point. A draftable Ink row is a fifteenth deck
   row and six new heroes, so it waits.
5. **Rewrite a type.** The strongest Ink verb would temporarily make a target Ink-typed, like
   Pokémon's Soak. It breaks "a hero's innate primary type is immutable", whose only exception is
   the Werewolf curse. This draft leaves it out.
6. **Inked's numbers.** ×2, how many rounds, and whether a Mid or Late Ink move applies it twice
   are all first-pass.

---

## 6. Phases

1. **Chart.** Land §3.3 in `src/data/typechart.ts` with Ancient's cells still in place, and pin the
   profile counts and the resist cap in a test. Run the sim (full-clear, per-type and per-hero win
   rates) against today's chart on the same seed.
2. **Rename.** `Ancient` → `Ink` across types, moves, enemies, the field's `exemptTypes`, the type
   wheel, colours and How to Play; Ink's §2.2 cells replace Ancient's. Saves migrate.
3. **Inked.** The damage-pipeline condition and the status, on the Herald's and the Hands' kits.
4. **Verbs.** `spendCharge`, `invertStages` and Erase as engine primitives, then the Ink Doodle line
   with three tiers.
5. **Guardians.** Whatever §5.1 decides, with the Guardian levels re-fitted by sim.
6. **Ink warbands.** Wherever §5.3 decides they appear.

---

## 7. What it would reverse

- **CLAUDE.md "Types": the fifteen types.** The count stays fifteen, but Ancient's name and role go.
- **`docs/types-and-heroes.md` "Ancient is special (LOCKED)"**: the defensive wall, the empty row
  and "do not add offensive cells to that row".
- **`docs/lore.md` §2 and its rules 1–3**: a Guardian is Ancient-second, Ancient stays defensive-only,
  and only pieces of the Titan are mono-Ancient.
- **The `typechart.ts` comment** "Keep it that way" on Ancient's row.
- **The Withering Gaze / Spilled Ink exemption** moves from Ancient to Ink.
- **Every cell in §3.5**, which today's chart has as authored content since 2026-09-01.
