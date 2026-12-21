# doodles.md — Doodles with jobs, fights with plans, and the Ink type

> **2026-12-02, DRAFTED per user direction.** Decided: Doodles are defined by a ROLE, hallway fights
> are AUTHORED per Location, and **Ink replaces Ancient on Pokémon XD's Shadow model** (§4).
> **2026-12-03, per user direction: the Guardians go mono-element with HP added. Phase 1 is BUILT**
> (§4a). Everything else here, every name and number included, is a proposal.

## 0. Why this exists

A hallway fight today is two Doodles drawn at random from the Location's types (`mobEncounter`,
`src/run/spawn.ts`), each holding its type's moves at its tier (`src/data/titanspawn.ts`). A tier
makes a Doodle bigger, never different, so two Fire Doodles play alike, and nothing on the enemy side
plans. These are the weakest fights in the run, and there are three an act.

Two pieces already built carry most of the fix:

- **Warbands** (`src/data/warbands.ts`, Cycle IV): enemy teams authored around one engine, with
  `AiContext.playsEngines` holding the engine's move for its moment. Enemy strategy as data, so far
  on heroes only.
- **The intent preview**: the enemy's actions are planned before the player commits and shown on the
  order track (`planAiActions`, `FightScreen`). A plan can be read; a random kit gives nothing to read.

Reference games: Slay the Spire (fixed kits you learn by name, encounter pools per act), Into the
Breach (a shown intent turns a fight into a puzzle), Pokémon VGC (doubles roles: Follow Me, weather
setters, Explosion), Pokémon XD (the Shadow type, §4).

## 1. A Doodle is a job

Each Doodle carries a **fixed kit** and **one passive that names its role**. The kit never rolls, so
a player who has met a Kindler knows what a Kindler does.

| Role | What it does | Asks the player to |
|---|---|---|
| **Kindler** | Sets its type's field; its partner's moves double under it | Kill the setter first, or out-wait the field |
| **Bodyguard** | Provokes, Shields itself, pulls hits off its partner | Spread, or burn through the wall |
| **Mender** | Heals or Shields its partner; frail | Focus it before it undoes your work |
| **Popper** | Bursts when knocked out: Burn, Daze, or a fresh Doodle | Choose who lands the KO, and when |
| **Swelling** | Grows a stage every round end | Not stall |
| **Hexer** | Lands statuses its partner detonates | Cleanse, or switch the target out |
| **Scribble** (Ink) | The Inkmaster's sketch: an Ink hit and an edit to the page (§4) | Respect a hit nothing resists |

A role is a silhouette as well as a kit: a Kindler carries a torch or a flag, a Bodyguard is broad and
low, a Mender is small and holds something. The role reads from across the field, wordlessly; the
nameplate carries no role chip.

**Kits may borrow off-type moves where a role needs one** (a Fire Bodyguard needs a Provoke). This
bends the Titanspawn rule that kits come from the type's own slate. The precedent is the off-type
coverage heroes already carry.

## 2. Fights are authored, per Location

Each Location gets a **pool of named encounters**, about six to ten, each a short list of Doodles by
id. A hallway fight draws one. The tap card shows the encounter's name and its Doodles before the
player commits, so choosing a path becomes choosing a fight.

```ts
// src/data/doodleEncounters.ts
tinderPack: { id: 'tinderPack', name: 'Tinder Pack', locationId: 'moltenFoundry', acts: [1, 2], doodleIds: ['kindler', 'emberling'] },
```

Variety comes from the size of the pool, not from rolled moves. A Location's pool should cover its
types and at least four roles, so no one hero is the answer to the whole act (the north star: a hard
counter inside one fight is fine; the same counter in every fight of an act is not).

The Guardian's two escorts can draw from the same table, an encounter tagged as an escort.

## 3. Each role plays its job

An **AI profile** on the role, as data, read by `src/run/ai.ts` the way it reads `playsEngines`. A
profile is a short list of rules over the existing condition vocabulary (`docs/conditions.md`):

```ts
bodyguard: [{ when: { partnerHpBelow: 0.5 }, prefer: 'provoke' }],
kindler:   [{ when: { fieldNotSet: 'own' }, prefer: 'setField' }],
mender:    [{ when: { partnerHpBelow: 0.6 }, prefer: 'heal' }],
```

A rule raises a move's weight; it never scripts a whole fight. With the intent preview, the player
sees the Bodyguard about to Provoke and plans around it. Hero fights stay a guessing game against
real heroes; Doodle fights become puzzles. The two kinds of fight should feel different.

## 4. The Ink type (decided: XD's Shadow model)

**Ink replaces Ancient.** There are still fifteen types.

Pokémon XD's Shadow moves were super effective against every Pokémon that wasn't a Shadow Pokémon and
resisted by those that were, and a Shadow Pokémon kept its own typing when hit. Ink works the same way:

- **The Ink row:** 2× against all fourteen mortal types, ½× against Ink.
- **Once per hero, never per type** (2026-12-08, per user direction, after a playtest saw dual-typed
  heroes take 4× from the Hands): a dual-typed hero takes 2× from Ink, as XD's Shadow moves never
  doubled twice. Every other type still stacks per type. The chart marks Ink with
  `ONCE_PER_DEFENDER`, and the defender's lowest Ink cell stands for the whole hero.
- **The Ink column:** neutral. Every type hits an Ink piece for normal damage. No type is Ink's
  counter, so no type becomes the must-draft in a run where Ink is in every Location.
- **Who holds Ink:** the Inkmaster's own pieces, never a draftable hero. These are the Scribbles, the
  Herald and the Hands. A Scribble carries one Ink move beside its kit.
- **Elemental Doodles stay as they are.** The 2026-11-27 decision of no ink on Doodles stands.
- **Scribbles look like unfinished drawings:** bare linework and cross-hatching, no colour fill, in
  every Location. They are not the drips and running ink rejected on 2026-11-27. Their look is chosen
  from a side-by-side page before any art is spent.

**Ink's threat is that nothing resists it, not its size.** Ink moves are authored at about half
BasePower, so a 2× hit lands like a strong neutral one, and carry Charges, so a fight sees a few, not
a stream. Every Ink hit plays the super-effective beat: this enemy doesn't play by the page's rules.

**Ink's other verbs edit the page:** cross out a hero's stages, scribble over one move for a round,
ink in a fresh Doodle (the Inkmaster's reinforcements already enter this way, `docs/spark.md` §3).

**Fourteen targets breaks the chart's 2–4 shape on purpose.** It is acceptable only because Ink is
the villain's type and never draftable at base. Don't "balance" the Ink row.

### 4a. What retiring Ancient did (phase 1, built 2026-12-03)

- **The ten Guardians are mono-element, with their HP doubled** (per user direction). Ancient halved
  every hit on them, so double HP is the same fight: a neutral hit now lands at 1× into 2× the HP, and
  Water into the Dragon at 2× into 2× the HP, exactly as 1× did before. Percentage effects (Burn, Bleed,
  Renew) read the same share. A flat heal or Shield pool is now worth half as much of the bar, and the
  HP figures read large (the Manticore 780, the Dragon 840). The doubled HP sits outside the 550 line:
  `test/guardians` checks the total less a quarter of the HP (half of it, at the enemy line's half price).
- **The Herald and the Hands are mono-Ink, with their HP doubled** for the same reason (the Herald
  1360, the Hands 1620 and 1890). The Herald's ward is unchanged.
- **An unsealed champion is the same champion at half its HP**: the seal was the HP it lost.
- **The Ink slate is Ancient's, every damaging body halved** (Oblivion 90 → 45, Regard 160 → 80;
  Archon Blast 55 → 30, rounding up). Into a hero it lands as it did. No Charges yet.
- **A Guardian holding an Ink move lost its STAB on it** (it is no longer Ink-typed): Archon Blast on
  the Manticore and the Kraken, Long Drink and Forgotten Curse on Yugzulach, Weight of Ages on the
  Dragon, Runic Blast on the Skeleton King, all 20% lighter. Whether a Guardian should hold Ink moves
  at all is open (§6.7).
- **Spilled Ink spares Ink** where it spared Ancient, so the Herald and the Hands are spared as before.
- **The glyph stays the urn, read now as an inkwell**; the colour is indigo, `#4b4f8f`; How to Play's
  page and its scene (a Water hero against the Herald, every move 1×) say what Ink does.
- **Measured** (sim, 300 runs, seed 7, against the commit before): no stranded state, no stall; the
  Act 1 Guardian 91.1 → 90.1% (n 203), its fights 7.3 → 6.8 rounds; every other Guardian sample is under
  thirty fights and swings both ways.

## 5. Phases

1. **The Ink type. BUILT 2026-12-03** (§4a). Ancient becomes Ink: the row and column of §4, the
   Guardians mono with doubled HP, the finale re-fitted, the Ancient slate halved.
2. **The verbs. BUILT 2026-12-03** (§5a). A passive hook on knockout, AI profiles on roles, the
   encounter table, the encounter's name on the tap card. Nothing holds them yet, so play is unchanged.
3. **One Location's slice: the Molten Foundry. BUILT 2026-12-03** (§5b). Five role Doodles, one
   Scribble, six encounters.
4. **Sim for faults.** Stranded states, an AI rule that never fires, an encounter that can't be won
   by some hero lineups. Win rates are directional; balance is settled by playing.
5. **The other Locations**, one at a time. **The Forbidden Forest is BUILT 2026-12-03** (§5c), **the Storm Coast the same day** (§5d), **the Blighted Shrine too** (§5e).

### 5a. The verbs (phase 2, built 2026-12-03)

- **`Fainted` is a passive hook.** The one knocked out hears its own fall from the slot it fell in,
  off a hit or a status tick; it reads as a **Knocked Out** badge. **Fuse** (the Popper's: Burns both
  foes) is its first card, held by nobody until the Foundry slice.
- **`HeroDefinition.role`** names a Doodle's job; `data/doodleRoles.ts` holds each role's rules, a
  move kind preferred under a condition (partner under a share of HP, self under one). A rule that
  holds multiplies that move's weight by 6, a quad hit's pull over a neutral one, so the plan is
  usually played and never certain. Popper has no rule: its Fuse is the job.
- **`data/doodleEncounters.ts`** is the table, empty until phase 3. A hallway node draws one of its
  Location's encounters for the act off the node's seed (`hallwayEncounter`, `run/spawn.ts`), fields
  its Doodles in order at the node's level, and falls back to two bare Doodles where there is none.
  The Inkmaster's reinforcements stay random.
- **The tap card** of an authored hallway names the encounter and shows its party's matchups.
- **Measured:** the sim (100 runs, seed 7) matches the commit before run for run.

### 5b. The Molten Foundry slice (phase 3, built 2026-12-03)

- **The Scribble look is A2** (2026-12-03, per user direction, from `art/concepts/scribbles/compare.html`):
  black linework with the inside filled paper-cream, no colour. Hatching and indigo were passed over.
- **A role Doodle is paper too** (2026-12-03, per user direction, look C of
  `art/concepts/doodle-paper/compare.html`): so a Doodle never reads as a hero, its coloured sprite is
  mapped onto a paper-to-ink ramp and only its glowing pixels keep their colour (torch flame, fuse, lava),
  at most a tenth of the sprite, so a body bright all over keeps only its highlights. **The 42 Titanspawn
  lines took it too** (same day, per user direction), every frame. Coloured sources live in
  `art/sources/doodles/` and `art/sources/titanspawn/`; `node scripts/art/paper-recolor.mjs` writes the
  sprites. Passed over: a coloured prop on a redrawn paper body (A), crayon half-colouring (B). A later
  Location may carry its own themed accent colours.
- **One sprite a line, three stat lines** (`data/doodles.ts`): an encounter names a line by its Early id
  and the act's tier (`SPAWN_TIER_BY_ACT`) picks the body (`kindler`, `kindlerMid`, `kindlerLate`), on
  the Titanspawn's totals (200 / 400 / 600) and the hero grade budget. A Titanspawn named in an encounter
  (the Emberling) walks its own line the same way. **This settles §6.2 provisionally** (tiers survive in
  the numbers, not the art; a Late Doodle is a 48px sprite where a Late spawn is 64) — flagged for the
  designer. Art: `art/heroes/doodles/<line>[attack|damaged].png`, 85 generations.
- **The Ingot is the Anvil**: the Iron spawn's Mid is already called Ingot.
- **Passives:** the Warden holds Rivet, the Tinker Upkeep, the Boilerpop Fuse, the Anvil **Temper** (new:
  ATK ▲ at every round end). **The Kindler and the Scribble hold none** — their job is a move, and a
  Herald would set the field for free, the payoff the Kindler is meant to spend a turn on. Flagged: §1 says
  every role names itself with a passive.
- **The Scribble's kit:** Squiggle (Ink, 30, 3 Charges), Cross Out (Ink, 20, clears the target's raised
  stages, 2 Charges), Smudge (SPD ▼, uncharged, so it never runs dry). Squiggle, not Scrawl: a hero has
  that name.
- **Ink is met at once** (2026-12-03, per user direction, reversing "Margin Notes opens at Act 2"):
  Act 1's first fight, in any Location, is **First Draft** — a Scribble beside one bare Doodle of the
  Location (`opener`, `locationId: null`; an encounter naming fewer than two is topped up with the
  Location's own). Margin Notes runs every act.
- **Measured** (sim, 300 runs, seed 7): no stall, no capped fight, no stranded state; the Foundry drawn
  47 times in acts 2–4; Spreading Blaze, Provoke, Kickstart and the Ink hits all cast by the AI.

The table as first proposed:

| Doodle | Type | Role | Kit sketch |
|---|---|---|---|
| Kindler | Fire | Kindler | Spreading Blaze (sets Scorched Land), Ember, a Shield |
| Emberling | Fire | partner | Flare Up (×2 under Scorched Land), Ember, Set Alight |
| Rivet Warden | Iron | Bodyguard | Provoke (borrowed), Iron Skin, Shield Bash |
| Boilerpop | Mech | Popper | Backfire, Cog Bop; on knockout, Burns both foes |
| Tinker | Mech | Mender | Jury Rig, a Shield, a weak hit |
| Ingot | Iron | Swelling | ATK ▲ at every round end, Heavy Blow, Iron Fist |
| Scribble | Ink | Scribble | an Ink hit, Cross Out (removes a hero's stages) |

| Encounter | Doodles | Plan |
|---|---|---|
| Tinder Pack | Kindler, Emberling | Field, then the doubled Flare Up |
| Riveted Line | Rivet Warden, Boilerpop | The wall holds while the bomb waits |
| Short Fuse | Boilerpop, Boilerpop | Who you knock out last matters |
| Furnace Heart | Ingot, Tinker | Kill the Mender or the Ingot outgrows you |
| Margin Notes | Scribble, Kindler | The sketch erases your answer to the field |
| Forge Watch | Rivet Warden, Ingot | Spread, or lose the race |

### 5c. The Forbidden Forest slice (phase 5, built 2026-12-03)

The second Location, picked because it brings the one role the Foundry left out, the Hexer. Wild's Edge
(Act 1, every type) waits until enough typed Locations exist for it to sample.

| Doodle | Type | Role | Kit (Early → Late) | Passive |
|---|---|---|---|---|
| Seedsower | Nature | Kindler | Sow (Verdant Earth, Renew), Seed Shot, Ivy Spike → Magic Growth, Leech, Corrode | — |
| Brambleback | Nature | Bodyguard | Provoke, Iron Skin, Vine Lash → Leaf Slice, Branch Slam | Rivet |
| Burrfox | Beast | Hexer | Toxic Spores, Claw, Pounce → Rootbind, Rending Leap, Lacerate | **Barbed**: its hits Bleed |
| Lampkin | Light | Mender | Mend, Vigil, Glimmer → Mend, Divine Grace, Radiant Beam | Upkeep |
| Flashbug | Light | Popper | Glimmer, Radiant Blow → Radiant Beam, Sunlance | **Flash**: Dazes both foes when knocked out |

| Encounter | Doodles | Plan |
|---|---|---|
| Green Thumb | Seedsower, Sproutling | Verdant Earth and Renew, then the doubled hits |
| Hedge Wall | Brambleback, Lampkin | The wall holds while the lantern heals it |
| Burr and Bite | Burrfox, Cubling | The burrs Bleed; from Mid the Ravager's Maul doubles on it |
| Moth to Flame | Flashbug, Flashbug | Whoever lands a knockout loses the round |
| Thicket | Brambleback, Burrfox | The wall soaks while the burrs pile Bleed |
| Lantern Path | Lampkin, Flashbug | Kill the healer, and eat the flash |
| Pressed Leaves | Scribble, Seedsower | The sketch's Ink hit under a field |

- **A role's passive is shared across Locations** (Rivet on every Bodyguard, Upkeep on every Mender), so a
  role reads the same wherever it is met. The Kindler still holds none. Flagged for the designer.
- **A Location's accent colours** (2026-12-03, per user direction): a line names the hue it keeps on paper
  (`ACCENTS` in `scripts/art/paper-recolor.mjs`): the Seedsower's seeds, the Brambleback's berries, the
  Burrfox's burrs; the Lampkin's lantern and the Flashbug's glow survive as glow.
- **Flash is strong on paper**: a knockout early in the round costs both of the player's heroes their turn.
  To watch in play.
- **Measured** (sim, 300 runs, seed 7): no stall, no capped fight, no stranded state; the Forest drawn 60
  times in acts 2–4; Sow, Mend, Vigil, Consecrate, Toxic Spores and Seed Shot all cast by the AI; Flash fired.
  Art: 75 generations.

### 5d. The Storm Coast slice (phase 5, built 2026-12-03)

| Doodle | Type | Role | Kit (Early → Late) | Passive |
|---|---|---|---|---|
| Raincaller | Water | Kindler | Rainfall (Downpour), Splash, Siphon → Rainmaker, Drench, Tsunami | — |
| Staticrab | Storm | Hexer | Rising Static, Jolt, Zap → Rising Static, Ion Cascade, Thunderbolt | **Static**: its hits leave Conduct |
| Tidekin | Water | Mender | Refresh, Tide Guard, Siphon → High Tide, Oasis, Torrent | Upkeep |
| Cairnguard | Stone | Bodyguard | Provoke, Dig In, Mud Ball → Bodyguard, Rampart, Body Crush | Rivet |
| Sandkeep | Stone | Swelling | Mud Ball, Rock Toss, Dig In → Body Crush, Spire Claw, Rampart | **Sediment**: DEF ▲ every round end |

| Encounter | Doodles | Plan |
|---|---|---|
| Squall Line | Raincaller, Puddling | Downpour, and Water is never resisted |
| Crackling Shore | Staticrab, Arcling | Conduct planted; from Mid the Voltail, from Late the Stormfront cash it |
| Tide Line | Cairnguard, Tidekin | The wall holds while the otter mends it |
| Sandbar | Sandkeep, Tidekin | Kill the Mender, or the castle's walls (and its Body Blows) outgrow you |
| Rockpool | Cairnguard, Staticrab | The wall soaks while the crab charges you |
| Rough Seas | Raincaller, Sandkeep | The field, then the castle |
| Wet Ink | Scribble, Raincaller | The sketch's Ink hit under a field |

- **The Hexer's passive is the one role passive that changes by Location**: the same shape (its hits leave
  a mark) with the Location's mark — Barbed's Bleed in the Forest, Static's Conduct here — because the
  mark is what its partners read. Rivet and Upkeep stay shared.
- **The Swelling grows the stat it swings with**: Sediment raises DEF and Body Blow hits off DEF, the
  Anvil's Temper in a wall's shape.
- **Accents**: the Raincaller's drops, the Tidekin's water, the Cairnguard's starfish, the Sandkeep's
  pennant; the Staticrab's sparks survive as glow.
- **Measured** (sim, 300 runs, seed 7): no stall, no capped fight, no stranded state; the Coast drawn 68
  times in acts 2–4; Rainfall, Rising Static, Electric Burst, Refresh, Tide Guard, Dig In and Body Blow all
  cast by the AI. Art: 75 generations.

### 5e. The Blighted Shrine slice (phase 5, built 2026-12-03)

Drawn spooky-cute, on the dark types' recipe (rich violet and teal, light enough to read).

| Doodle | Type | Role | Kit (Early → Late) | Passive |
|---|---|---|---|---|
| Candlewick | Arcane | Kindler | Mana Font (Surging Magic), Resonant Bolt, Magic Bolt → Magic Cloak, Overload, Cataclysm | — |
| Gloomcap | Shadow | Hexer | Weaken, Umbra Bolt, Psi Bolt → Enfeeble, Grim Harvest, Umbral Wave | **Taint**: its hits Poison 10 |
| Hushowl | Mind | Mender | Dopamine, Brain Ward, Psi Bolt → Dopamine, Mental Fortress, Mind Shatter | Upkeep |
| Gargoylet | Arcane | Bodyguard | Provoke, Barrier, Runeslash → Wardblade | Rivet |
| Peekaboo | Shadow | Popper | Umbra Bolt, Fade Strike → Umbral Wave, Dusk Blade | **Haunting**: Haunts both foes when knocked out |

| Encounter | Doodles | Plan |
|---|---|---|
| Candlelit | Candlewick, Runeling | Surging Magic, and the Runeling's Resonant Bolt doubles |
| Rot and Ruin | Gloomcap, Candlewick | Poison piles while the field rises |
| Shrine Steps | Gargoylet, Hushowl | The statue holds while the owl mends it |
| Bump in the Night | Peekaboo, Whimling | Pop the ghost and the Whimling's Mind hits splash to both |
| Sacred Ground | Gargoylet, Gloomcap | The statue soaks while the spores rot you |
| Owl Light | Hushowl, Peekaboo | Kill the healer, and eat the haunting |
| Smudged Prayer | Scribble, Gloomcap | The sketch's Ink hit beside the Poison |

- **The Hexer's mark here is Poison** (Taint), read by its own Late Grim Harvest and by any Poison
  detonator on the player's bench as well; it is the one Hexer whose partner need not be its type.
- **Haunting sets up a Mind partner**: Haunt spreads a Spirit or Mind hit to the target's partner, and
  passes on when its holder falls. Cleared by a switch, which is the answer.
- **Accents**: the Candlewick's flame, the Gloomcap's spots, the Hushowl's moon, the Gargoylet's rune,
  the Peekaboo's pumpkin.
- **Measured** (sim, 300 runs, seed 7): no stall, no capped fight, no stranded state; the Shrine drawn 77
  times in acts 2–4; Mana Font, Weaken, Enfeeble, Grim Harvest, Dopamine, Brain Ward and Barrier all cast
  by the AI. Art: 75 generations.

### 5f. The Necropolis slice (built 2026-12-20, per user direction)

The campaign's fifth dungeon (`docs/campaign.md` §17), walked at chapters 4 and 5, so its encounters
run through act 5 (`THROUGH_FIVE`). Spirit and Water (ice), drawn spooky-cute on the Shrine's recipe.

| Doodle | Type | Role | Kit (Early → Late) | Passive |
|---|---|---|---|---|
| Stopclock | Spirit | Kindler | Distort (Stasis Field), Psi Bolt, Wisp → Stasis, Hindsight, Mind Shatter | — |
| Frostbones | Water | Bodyguard | Provoke, Rime Coat, Ice Shard → Provoke, Frost Wall, Ice Shatter | Rivet |
| Wailette | Spirit | Hexer | Lull, Wisp, Psi Bolt → Break Will, Séance, Banish | **Wail**: its hits Haunt |
| Sorrowdrop | Water | Mender | Refresh, Tide Guard, Frost Bolt → High Tide, Oasis, Glaciate | Upkeep |
| Shivers | Water | Popper | Frost Bolt, Ice Shard → Glaciate, Ice Shatter | **Shiver**: Freezes both foes when knocked out |

| Encounter | Doodles | Plan |
|---|---|---|
| Graveyard Shift | Stopclock, Wispling | Stasis Field, and Hindsight doubles under it |
| Cold Comfort | Frostbones, Sorrowdrop | The knight holds while the mourner mends it |
| Wail and Woe | Wailette, Stopclock | Haunt on every hit, Spirit hits spread through it |
| Thin Ice | Shivers, Sleetling | Pop the snowball and the Sleetling's ice lands on the Frozen |
| Crypt Gate | Frostbones, Wailette | The knight soaks while the banshee Haunts |
| The Wake | Sorrowdrop, Shivers | Kill the healer, and eat the freeze |
| Epitaph | Scribble, Wailette | The sketch's Ink hit beside the Haunt |

- **The Hexer's mark here is Haunt** (Wail), read by its own Late Séance; Haunt spreads a Spirit hit to
  the target's partner, so Wail and Woe is the dungeon's hardest pairing.
- **Accents**: the Stopclock's face, the Frostbones' ice, the Wailette's wail rings, the Sorrowdrop's
  lantern, the Shivers' frost.
- **Not measured.** Art: 75 generations.

### 5g. The Holy Sanctum slice (built 2026-12-20, per user direction)

The campaign's sixth dungeon (`docs/campaign.md` §17), walked at chapters 4 and 5 (`THROUGH_FIVE`).
Light and Spirit, drawn storybook-cute on the Shrine's recipe in gold, cream and violet.

| Doodle | Type | Role | Kit (Early → Late) | Passive |
|---|---|---|---|---|
| Chimelet | Light | Kindler | Hallow (Sanctuary), Glimmer, Bless → Consecrate, Smite, Dawnsong | — |
| Haloward | Light | Bodyguard | Provoke, Vigil, Holy Strike → Provoke, Benediction, Deity Blade | Rivet |
| Psalter | Light | Swelling | Glimmer, Vigil, Bless → Solar Flare, Benediction, Dawnsong | **Chorus**: gains INT ▲ each round |
| Hymnet | Spirit | Mender | Dopamine, Brain Ward, Wisp → Divine Grace, Mental Fortress, Séance | Upkeep |
| Mothlight | Spirit | Popper | Wisp, Phantom Strike → Mind Shatter, Wailing Flight | **Martyr**: Renews its partner when knocked out |

| Encounter | Doodles | Plan |
|---|---|---|
| Vespers | Chimelet, Gleamling | Sanctuary, and Smite doubles under it |
| Choir Loft | Hymnet, Psalter | The choir mends the book while its hymn builds |
| Altar Guard | Haloward, Chimelet | The guard holds while the bell rings Sanctuary up |
| Candlemoth | Mothlight, Whimling | Kill the moth, and the Whimling stands Renewed |
| Pilgrimage | Psalter, Haloward | Two walls; the book outgrows whoever stalls |
| Evening Prayer | Hymnet, Mothlight | The moth dies into the mender's Renew |
| Marginalia | Scribble, Psalter | The sketch's Ink hit beside a swelling caster |

- **The Swelling here is a caster.** Psalter is the Anvil's line with its offence and defence swapped
  (Int/Wis for Atk/Def), so Chorus feeds its Light casts the way Temper feeds the Anvil's swings.
- **The Popper's fall helps its side**, where every other Popper's hurts the foes: Martyr Renews the
  partner left standing (10% of its max HP at each of three round ends).
- **Names.** The Forest already holds a Moth to Flame, so the Sanctum's moth fight is Candlemoth.
- **Accents**: the Chimelet's and Haloward's gold, the Psalter's amber ribbon, the Hymnet's periwinkle
  robe, the Mothlight's violet wings.
- **Not measured.** Art: 75 generations.

### 5h. The Runepeak slice (built 2026-12-20, per user direction)

The campaign's seventh dungeon, the Thunder Aerie reframed (`docs/campaign.md` "Runepeak"), walked at
chapters 4 and 5 (`THROUGH_FIVE`). Arcane and Nature, drawn on the Shrine's recipe in violet, grey and green.

| Doodle | Type | Role | Kit (Early → Late) | Passive |
|---|---|---|---|---|
| Glyphstone | Arcane | Kindler | Mana Font (Magical Surge), Resonant Bolt, Zap → Magic Cloak, Overload, Twin Cast | — |
| Menhir | Nature | Bodyguard | Provoke, Dig In, Rock Toss → Provoke, Rampart, Boulder Slam | Rivet |
| Rocklet | Arcane | Swelling | Runeslash, Thunderclap, Charge → Stormpiercer, Wardblade, Overcharge | **Thermal**: gains SPD ▲ each round |
| Edelweiss | Nature | Mender | Mend, Regrowth, Seed Shot → Greenwood, Overgrowth, Leech | Upkeep |
| Runepuff | Arcane | Popper | Jolt, Zap → Thunderbolt, Overcharge | **Runeburst**: writes a Rune on both foes when knocked out |

| Encounter | Doodles | Plan |
|---|---|---|
| Rune Circle | Glyphstone, Runeling | Magical Surge, and Resonant Bolt doubles under it |
| Stone Circle | Menhir, Glyphstone | The stone holds while the rune-stone raises the Surge |
| Thin Air | Rocklet, Arcling | Two fast hitters, and the bird only gets faster |
| Alpine Meadow | Edelweiss, Menhir | The flower mends the stone that guards it |
| Featherfall | Runepuff, Rocklet | Pop the chick, and every foe is Runed for the bird's free Overcharge |
| High Pasture | Edelweiss, Runepuff | Kill the healer before the chick's Runes land |
| Scrawled Runes | Scribble, Rocklet | The sketch's Ink hit beside a bird that outpaces you |

- **The Swelling here grows Speed.** Thermal is Sediment and Temper's shape on SPD: a Rocklet left
  standing acts first every round. Speed only orders turns, so the threat is tempo, not size.
- **Runeburst feeds Overcharge**, which costs nothing when every foe bears a Rune. Featherfall is the
  dungeon's hardest pairing.
- **Edelweiss carries Light's Mend** at Early: Nature has no Early heal, and the Mender's rule reads a heal.
- **Accents**: the Glyphstone's, Rocklet's and Runepuff's violet runes, the Edelweiss's leaves. The
  Menhir's moss is too dull to keep, so it reads all grey.
- **Not measured.** Art: 75 generations for the Doodles, 26 for the reframe.

### 5i. The Clockwork Vault slice (built 2026-12-20, per user direction)

The campaign's eighth dungeon (`docs/campaign.md` "The Clockwork Vault"), walked at chapter 5 (`THROUGH_FIVE`).
Steel and Shadow: three Shadow lines and two Steel, since Shadow was the thin one.

| Doodle | Type | Role | Kit (Early → Late) | Passive |
|---|---|---|---|---|
| Keyhole | Shadow | Kindler | Gash (Blood Moon), Umbra Bolt, Weaken → Gash, Eclipse, Blood Frenzy | — |
| Lockjaw | Steel | Bodyguard | Provoke, Iron Skin, Piston Punch → Provoke, Living Wall, Metallic Blade | Rivet |
| Tocklet | Steel | Swelling | Backfire, Jumper Cable, Iron Skin → Meltdown, Conjured Sword, Iron Skin | **Wound Up**: gains INT ▲ each round |
| Nibbit | Shadow | Hexer | Weaken, Backstab, Hamstring → Enfeeble, Thousand Cuts, Dusk Blade | Barbed |
| Gloomspring | Shadow | Popper | Fade Strike, Umbra Bolt → Dusk Blade, Eclipse | **Jumpscare**: Sunders both foes when knocked out |

| Encounter | Doodles | Plan |
|---|---|---|
| Night Latch | Lockjaw, Keyhole | The lock holds while the keyhole raises the Blood Moon |
| Blood Ledger | Keyhole, Nibbit | Blood Moon and Bleeds: a Bleeding hero can't be healed |
| Wound Tight | Tocklet, Cogling | The clock winds up while the cog chips |
| Strongroom | Lockjaw, Tocklet | The guard covers the clock until its spells outgrow you |
| Jack in the Box | Gloomspring, Nibbit | Pop the box and every raise you held is gone |
| Pickpocket | Nibbit, Duskling | Two fast shadows |
| Blotted Ledger | Scribble, Tocklet | The sketch's Ink hit beside a clock that keeps winding |

- **The first magical Swelling.** Wound Up is Temper's shape on INT; the Tocklet swings with Steel's magical
  hand. Thermal grew Speed, Temper and Sediment the physical stats.
- **Keyhole is a Shadow Kindler.** Gash sets Blood Moon in every tier, and Blood Frenzy reads it at ×2.
- **Jumpscare answers the boss's own lesson backwards:** the Automaton winds itself up, and the jack-in-the-box
  takes the player's winding away when it falls.
- **Accents**: brass and gold (the Keyhole's rim, Nibbit's key and eyes, Gloomspring's bells and eyes), the
  Tocklet's violet sparks. Its brass body would keep its colour whole under a gold accent, so it keeps violet.
- **Not measured.** Art: 60 generations for the Doodles and their frames, 15 for the Automaton, 26 for the
  arena and trail drafts.

### 5j. The Ember Savanna slice (built 2026-12-20, per user direction)

The campaign's Chapter 5 (`docs/campaign.md` "The Ember Savanna"). Fire and Light: four Fire lines and one
Light, since Fire had one line. Every line reuses an existing role's stats, grades and passive; nothing new
in the engine.

| Doodle | Type | Role | Kit (Early → Late) | Passive |
|---|---|---|---|---|
| Cackle (hyena) | Fire | Hexer | Set Alight, Sear, Singe → Heat Haze, Firebrand, Blazing Retreat | Barbed |
| Cinderhog (warthog) | Fire | Bodyguard | Provoke, Iron Skin, Singe → Provoke, Iron Skin, Volcanic Surge | Rivet |
| Kilnmound (termite mound) | Fire | Swelling | Singe, Sear, Iron Skin → Volcanic Surge, Firebrand, Iron Skin | Temper |
| Flarekat (meerkat) | Fire | Popper | Ember, Spark Flash → Inferno, Firestorm | Fuse |
| Scarabright (scarab) | Light | Mender | Mend, Bless, Glimmer → Divine Grace, Benediction, Dawnsong | Upkeep |

| Encounter | Doodles |
|---|---|
| Grassfire | Kindler, Cackle |
| Wallow | Cinderhog, Scarabright |
| Mound Country | Kilnmound, Cinderhog |
| Sentry Duty | Flarekat, Cackle |
| Sunroller | Scarabright, Kilnmound |
| Heat Shimmer | Flarekat, Lampkin |
| Scorched Sketch | Scribble, Kilnmound |

- **Accents**: flame orange on the four Fire lines, gold on the scarab's sun.
- **Not measured.** Art: 60 generations for the Doodles and their frames, 15 for Sunmane, 3 arenas and 5 trails.

**Revised 2026-12-21, per user direction (`docs/campaign.md` "Every element before the rematch"): the Savanna is
Basic, over Fire, Water and Nature.** Sunmane is a golden-maned Basic lion (his three frames edited off the
fire ones). Scarabright and Lampkin left; three Basic lines joined, each on an existing role's stats, grades
and passive, plain paper but Pecklet's red beak.

| Doodle | Type | Role | Kit (Early → Late) | Passive |
|---|---|---|---|---|
| Gnubble (wildebeest calf) | Basic | Bodyguard | Provoke, Iron Skin, Claw → Provoke, Iron Skin, Rampage | Rivet |
| Hornlet (rhino calf) | Basic | Swelling | Claw, Pounce, Iron Skin → Rampage, Eviscerate, Iron Skin | Temper |
| Pecklet (oxpecker) | Basic | Mender | Mend, Bless, Pounce → Divine Grace, Benediction, Rending Leap | Upkeep |

| Encounter | Doodles |
|---|---|
| Grassfire | Kindler, Cackle |
| Wallow | Hornlet, Tidekin |
| Mound Country | Kilnmound, Cinderhog |
| Sentry Duty | Flarekat, Pecklet |
| Tall Grass | Brambleback, Gnubble |
| Watering Hole | Raincaller, Seedsower |
| Migration | Gnubble, Pecklet |
| Stampede | Hornlet, Cackle |
| Scorched Sketch | Scribble, Kilnmound |

- Art: 70 generations, the three lines and their frames (one re-roll) and Sunmane's three edits.

## 6. Open questions

1. ~~**The Guardians** under Ink~~: decided 2026-12-03, mono-element with HP doubled (§4a).
2. **Do tiers survive?** Every role at Early, Mid and Late is expensive in art. Alternatively, a role
   Doodle is one sprite scaled by level alone, and the big Late look is kept for Guardian escorts.
3. **Sprite budget.** Fourteen types × two new roles is about 28 Doodles, roughly 15 generations each
   with attack and hurt frames: about 420, most of what PixelLab holds until the 17th. The Foundry
   slice is about 100.
4. **Can the player ever use Ink?** XD let you use a Shadow Pokémon's moves until you purified it. A
   curse or an Evolution path could make an Inked hero: hits every type 2×, Ink only half-hurts it.
   A strong run identity; deferred to a second pass.
5. **How Ink is introduced.** DECIDED 2026-12-03, per user direction: in Act 1's first fight (§5b,
   First Draft), with a one-time tip naming the 2× as Ink's rule (`fight.ink`, `docs/tutorial.md` §3).
6. **Are the old random hallway fights kept** anywhere, e.g. as a filler when a Location's pool runs
   dry? Proposed: no.
7. **Should a Guardian hold Ink moves?** Six still do, from the old Ancient slate, at no STAB. The
   Guardians are not the Inkmaster's, so the clean answer is to swap them for moves of their own type.

## 7. What it reverses

- `titanspawn-overhaul.md`: kits are the type's slate read at the tier's band. A Doodle's kit is now
  authored per Doodle, and may borrow off-type.
- `mobEncounter`'s random draw of two bare Doodles: hallway fights are authored encounters.
- CLAUDE.md "Types": Ancient is retired; Ink takes its seat as the fifteenth type, attack-heavy
  where Ancient was a wall.
- `src/data/typechart.ts`: "Ancient is a pure defensive wall … keep it that way."
