# doodles.md — Doodles with jobs, fights with plans, and the Ink type

> **2026-12-02, DRAFTED per user direction.** Decided: Doodles are defined by a ROLE, hallway fights
> are AUTHORED per Location, and **Ink replaces Ancient on Pokémon XD's Shadow model** (§4). Everything
> else here, every name and number included, is a proposal. Nothing is built.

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

### What retiring Ancient touches

- **The ten Guardians are dual element/Ancient** (`src/data/enemies.ts`), and Ancient's
  resist-everything column is part of their toughness. Under a neutral Ink column they would lose it.
  Options: (a) they drop the second type and become mono-element, with the toughness bought back in HP;
  (b) they become element/Ink, neutral column, and gain an Ink move. Open, §6.
- **The finale's wall:** the Herald and the Hands lose Ancient's resistances. Their toughness moves to
  HP or a passive; the Herald's ward already carries part of it.
- **Every read of "non-Ancient"** (Spilled Ink, the finale's field) becomes "non-Ink".
- **The Ancient slate** becomes the Ink slate, re-authored to the half-BasePower, Charged shape.

## 5. Phases

1. **The Ink type.** Ancient becomes Ink: the row and column of §4, the Guardians' answer to §6.1,
   the finale re-fitted, the Ancient slate re-authored.
2. **The verbs.** A passive hook on knockout (the `Fainted` event exists; no passive reads it yet),
   AI profiles on roles, the encounter table, the encounter's name on the tap card.
3. **One Location's slice: the Molten Foundry** (Fire, Mech, Iron). About four new role Doodles, two
   or three Scribbles, about six encounters. A side-by-side page for the Scribble look first.
4. **Sim for faults.** Stranded states, an AI rule that never fires, an encounter that can't be won
   by some hero lineups. Win rates are directional; balance is settled by playing.
5. **The other Locations**, one at a time.

### The Molten Foundry slice (proposed)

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

## 6. Open questions

1. **The Guardians** under Ink: mono-element with HP bought back, or element/Ink with an Ink move.
2. **Do tiers survive?** Every role at Early, Mid and Late is expensive in art. Alternatively, a role
   Doodle is one sprite scaled by level alone, and the big Late look is kept for Guardian escorts.
3. **Sprite budget.** Fourteen types × two new roles is about 28 Doodles, roughly 15 generations each
   with attack and hurt frames: about 420, most of what PixelLab holds until the 17th. The Foundry
   slice is about 100.
4. **Can the player ever use Ink?** XD let you use a Shadow Pokémon's moves until you purified it. A
   curse or an Evolution path could make an Inked hero: hits every type 2×, Ink only half-hurts it.
   A strong run identity; deferred to a second pass.
5. **How Ink is introduced.** The first Scribble a player meets needs the super-effective beat to read
   as Ink's rule, not as their own team's weakness.
6. **Are the old random hallway fights kept** anywhere, e.g. as a filler when a Location's pool runs
   dry? Proposed: no.

## 7. What it reverses

- `titanspawn-overhaul.md`: kits are the type's slate read at the tier's band. A Doodle's kit is now
  authored per Doodle, and may borrow off-type.
- `mobEncounter`'s random draw of two bare Doodles: hallway fights are authored encounters.
- CLAUDE.md "Types": Ancient is retired; Ink takes its seat as the fifteenth type, attack-heavy
  where Ancient was a wall.
- `src/data/typechart.ts`: "Ancient is a pure defensive wall … keep it that way."
