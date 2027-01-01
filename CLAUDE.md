# TITANPACT — Project Constitution

Roguelike tactical RPG. Fully-piloted **doubles (2v2)** combat inspired by Pokémon VGC and
Guildrun. ~45-minute runs: draft → escalating fights → relics. Portrait-mode mobile.

**North star:** every hero must be viable under *some* combination of items, relics, and team
composition. No hero is a trap pick.

This file is the constitution: load-bearing rules and rationale. Deeper design lives in `/docs`
(see Repo map). When a rule here and a prompt conflict, this file wins — surface the conflict,
don't silently override it.

> **A PIVOT is DECIDED, PHASE 1 BUILT: `docs/campaign.md`** (2026-12-15/16, per user direction).
> The main game becomes **long-term progression**: a campaign of ranked dungeons from a home base,
> a Fire/Water/Nature starter, levels to ~100 on battle XP (copies scrapped), two Evolution forms
> unlocked by dungeon drops, a small element wheel (Fire→Nature→Water, Arcane→Spirit→Steel,
> Light⇄Shadow, Ink apart), about 10 heroes a main element, and a ~$5 premium price with
> everything free to earn. Its §11 lists what it reverses; until a §12 phase lands, every rule
> below stands.
> **The roguelike is SHELVED** (2026-12-17, per user direction) until the campaign is complete;
> phase 1 retypes the data in place.
> **Phase 1 is IN** (2026-12-17): eight elements and Ink, the old types folded by `LEGACY_TYPE_FOLD`;
> **Basic** joins outside the wheel, 1× both ways, holding the beasts (2026-12-19, `docs/element-verbs.md` §3a);
> **every field is a gameplan** (2026-12-23, per user direction, `docs/element-verbs.md` §5a): Steel has no field, and Spirit's is
> the Witching Hour, which knocks out every Haunted hero when it runs out;
> **Runes stack to three and the Arcane side sets them off** (2026-12-23, per user direction, §3d): a Rest or a finisher, each its own effect;
> wherever a line below says fifteen types or names Frost, Storm, Stone, Beast, Mind, Iron or Mech, read the wheel.
> **Phases 3–4 are IN** (2026-12-17): `MAX_LEVEL` = 100 on a 0.3× roll, learnsets off the pools, and the
> app opens into the campaign (`src/run/campaign.ts`, `src/view/campaign/`), with a starter, a party of six and four dungeons at Ranks I–II, Wild's Edge first for everyone (2026-12-23, `docs/campaign.md` §17), the starter's next and the Blighted Shrine last, behind Quill's challenge, and Quill's rematch at 30 past it (2026-12-19, §17).
> **Phase 5's forms are IN** (2026-12-18): two forms a hero (`src/data/forms.ts`), opened by an essence breakpoint since 2026-12-21 (sigils and the Shrine cut, per user direction), picked as the pour crosses it or on the hero sheet;
> **new heroes are RESCUED** (2026-12-22, per user direction, §16b): inked mini-bosses after the Rest, kept by clearing the dungeon, three spots a rank by element (`test/campaignRescue` holds 100% possible); Bookmarks and hiring are gone;
> **a Guardian's partner is the chapter's Reader's signature hero** (2026-12-28, per user direction, `docs/guardian-pairs.md`), the Reader met at the Rest first; Quill only where no Reader stands; a rank's first clear pays an item (`docs/campaign.md` §18);
> **Coins are gone and Paint is the one currency** (2026-12-23, per user direction, §8d): the Shop sells Palettes, each a permanent buff by its colour, no limit, and items come only from dungeons;
> a form's +50 points reverse, for the campaign, "No path carries a stat line". Mastery waits;
> **chapters become walkable maps whose areas replace ranks** (2026-12-29, per user direction, `docs/exploration.md` §5b): the
> ten chapters are built (2026-12-30), the Library stays a trail of ranks for good (same day, per user direction), and a map keeps a rescued hero at once;
> **Treasures are permanent stats for the whole team** (2026-12-30, per user direction, §3): found on maps, or made at the Camp by
> a workbench from materials map fights drop; some map fights have a goal (`docs/campaign.md` §7c).

> **An overhaul supersedes part of this file: `docs/growth-overhaul.md`** (2026-09-10).
> Stats moved onto automatic roster-wide levelling (Fire Emblem growth grades, cap 30), moves
> onto a **Mastery Scroll / Mastery Rank** currency, Evolutions onto **the Crucible** at the act
> boundary, and **Gems were deleted**. That doc's §9 lists the invariants it reversed.
> **ALL SEVEN PHASES ARE DONE (2026-09-10):** Gems are gone, moves come only from Mastery
> Scrolls, levels are automatic and cap 30, Evolutions come from the Crucible, a Guild hire
> arrives raw against a contract hero's finished one, the difficulty curve is re-fitted against
> all of it, and all 36 heroes carry authored growth grades. Everything else below is still the
> rule in force.
> **Second pass, 2026-09-11 (`docs/growth-overhaul.md` §11):** Evolutions moved off the
> Crucible onto the Scroll ladder, the Crucible now grants a **Class**, Classes are **verbs** (a
> move or a passive, never stats), and the Mentor is an Early–Mid Tutor in acts 1–3 with a Forge
> in act 4's seat. **Third pass, 2026-09-12 (§12):** the ladder is PRICED — a rung costs 1, 2,
> 3, 4, then 5 Scrolls, income rises by act (3/3/4/4/4, +2 an act), the purse banks, and the
> thresholds are the old level curve's (Mid at rung 3, Evolution at 4, Late at 6).

> **A second overhaul is DECIDED and PARTLY BUILT: `docs/titanspawn-overhaul.md`** (2026-09-13).
> Location factions are replaced by **Titanspawn** — one mob line per mortal type in three tiers
> (Early/Mid/Late), pixel art made of the element (geometric until 2026-10-31), kits from the type slates;
> locations **partition** the fourteen types (Necropolis at two); the fork becomes a previewed
> Elite-or-Skirmish; a **mortal companion** joined after the first fight (DELETED 2026-11-09, per user
> direction, with the twelfth); and the **Pact Clock comes off the bench**. Its §11
> lists the invariants below it reverses; until the phase in its §9 that replaces each one lands,
> the rule below is still the rule in force. **Phases 1-2 are IN (2026-09-13):** the 42 spawn
> exist and render, the factions are deleted, `LocationDefinition.spawnTypes` is the mob layer's
> hard filter, `fight`/`battle` and the Guardian's escorts draw spawn by act tier
> (`SPAWN_TIER_BY_ACT`), and every spawn — escorts included — levels to its node
> (`docs/enemy-levels.md`, 2026-09-15, which retired the monsters track). **The Guardians are
> pixel art, "Touched"** (2026-10-18, per user direction, §2 "Guardian art", replacing the
> geometric figures of 2026-09-16): each is its own mortal creature in its type's colours with
> ONE magenta slit-eye where no eye belongs and one thin magenta crack, the same in every act,
> 64px drawn at 2× (`art/heroes/guardians/`). **The Titanspawn are pixel art too** (2026-10-31, per
> user direction, §2 "Art"): each body is its element, with the Titan's magenta slit eye — one at
> Early, two at Mid, a Late's two in the wrong places — 48px, a Late 64px at 2×
> (`art/heroes/titanspawn/`). **The Titan's own
> pieces are pixel art in the Threshold painting's fog and magenta** (2026-10-14, per user
> direction, `docs/titan-eyes.md` §12): the Endbringer is the
> Titan's **Herald**, an eldritch faceless figure split by one magenta seam
> (`art/heroes/titan/`) — never the Titan, and no longer a standard-bearer — and **the Titan's
> eye is magenta everywhere** (`TITAN_EYE`, `--titan-rgb`); the Leviathan is renamed
> **Kraken**, the Lava Beast **Dragon** and the Goblin Lord **Manticore**.
> **Phases 3–5 are IN too:** the fork is Elite-or-Skirmish with the enemy typing previewed on the
> tile's tap card (off the tile since 2026-10-16, per user direction) from a draw seeded off the map (`src/run/encounters.ts`), the Pact Clock takes the field
> only (the companion is deleted, 2026-11-09). **Phase 6 measured (sim pass 8) and
> left two balance dials for playtest** — the overhaul is built in full; its §11 table is now the
> rule in force wherever it disagrees with a line below.

> **A third overhaul is DECIDED and PHASE 1 IS IN: `docs/xp-overhaul.md`** (2026-09-13, §2–4
> decided per user direction; §5's four acts DEFERRED, not decided). One curve — `XP(L) = L³`,
> `src/run/growth.ts` — for stats, moves and Evolutions; **Ichor** nodes aim XP at one hero; the
> Scroll ladder is deleted and moves come from a per-hero level **schedule** with the roll kept.
> Its §9 lists the invariants below it reverses; until the §8 phase that replaces each one lands,
> the rule below is still the rule in force. **Phases 1–3 are IN:** `RosterEntry.xp` is stored and
> level is DERIVED (`levelOf`); a won encounter pays an **authored XP figure by act**
> (`ENCOUNTER_XP_BY_ACT`, Guardian ×2, Elite ×1.5 — 2026-09-13/14, per user direction, replacing XP derived from a
> level table, which filled every bar to the top and made XP a number nobody saw) and par is
> derived from the sum, still 8/14/19/24/28/30 at act ends; a hero off par gains on par instead of
> trailing by a fixed count (measured: +10 points full-clear, all of it in acts 2–5; §8). **Ichor**
> (`src/run/ichor.ts`) took the two Scroll nodes' seats and the Guild Hall shelf: XP worth 2 (or 1)
> levels AT PAR, aimed at ONE hero through a who screen, paid out on the level-up report; a hero
> at the cap is refused. **The Scroll ladder is DELETED** (phase 3): moves and the Evolution come
> from a per-hero **schedule** read off level (`DEFAULT_SCHEDULE`, `src/run/progression.ts`) and
> paid out on the level-up report — the invariants below say so. **Phase 4 is IN too:** all 36
> heroes author their own schedule (`src/data/heroes.ts`), two offers from every band (six a
> hero, Glyph seven), Evolutions spread 10–24 in three groups. **Phase 6 is IN (2026-09-13):**
> each band offers its own tier (Mid expires at Late as Early does at Mid), **Late-tier mana is
> re-priced ×0.75** (floor 45; the 100+ whole-pool casts keep their price) so a Late move is
> castable twice a fight, and `ACT_STEP_CURVE`'s last two steps came down to pay for the
> symmetric half of that. **Pushed part-way back 2026-09-17** (per user direction, sim pass 9):
> Late +10, spread damage +20 at Late / +15 at Mid — a single Late is 55+, a spread Late 65+ —
> because a spread hit at a single hit's price topped every damage-per-mana table
> (`docs/authoring-moves.md`). Late is still cast 1.6 times a fight in Act 5. Measured: full-clear 57%, Late casts 19 / 29 / 36% of Acts 4 / 5 /
> finale (was 11 / 18 / 23), the Act 1 wall at 76% untouched by every non-design lever (§8).
> **Phase 5 is IN (2026-10-02, per user direction, §5): FOUR ACTS.** Act 5 is deleted, not
> compressed — Wild's Edge, three chosen Locations, then Herald → Eyes as act 5 (the Vigil before them was deleted 2026-11-09)
> (`TOTAL_ACTS` = 5, `SEAL_ACTS` = 4; two seals stay shut). Acts 1–4 are untouched (par 8/14/19/24,
> the finale at par 24). Act 4's Guardian, the last seal, grows on C; the finale is re-fitted —
> Eyes Int −20 with their HP kept, Herald Atk/Int −20, Withering Gaze 4%. **The MVP pip**
> (`src/run/mvp.ts`) reverses "never a post-fight drop": the biggest share of one team column takes
> a free Mastery pip, never twice running; the shelf sells Scrolls **two to a pack**. Measured:
> full-clear 48 / 90% chart / skilled, ~63 min Reader. Wherever a line below says five acts, read four.

> **A fourth overhaul is BUILT IN FULL: `docs/mastery.md`** (2026-09-14, per user
> direction). Evolutions come off the level schedule onto **Mastery**: every hero has ten pips,
> **5 is its Evolution and 10 its signature move** (one authored per hero, off every pool — Riptide's
> Lizard Rush is the template), uniform, no per-hero threshold. A pip is one **Mastery Scroll**,
> assigned the instant it is paid on a who-screen — no purse, no price curve, no move offer per
> Scroll. **Fights pay XP, the map pays Scrolls**: a forced **Scribe** row every act (pick two
> heroes, +2 each), a **Scroll Cache** in the reward pool (3, divided freely), and the Guild Hall
> shelf; never a post-fight drop. **Ichor retires** in its own phase. `evolutionLevel`, the
> report's Evolution raise, and the 10–24 window are what it deletes; its §9 lists every invariant
> below it reverses, and until the §8 phase that replaces each one lands, the rule below is still
> the rule in force. **Phase 1 is IN (2026-09-14):** `RosterEntry.mastery` (`src/run/mastery.ts`),
> the Evolution opens at 5 pips and at no level (`evolutionLevel` is gone from every schedule),
> the Scribe is a forced row every act 1–5 (`ScrollNodeScreen`, the Evolution raised over it),
> the Guild Hall shelf sells a Scroll (25g, 2 a visit), enemies / contracts / hires hold
> `masteryForAct` (**`2N−2`** since phase 5, hires `2N−3` — enemies evolve from Act 4). **Phase 2 is IN
> (same day): Ichor is RETIRED** — `src/run/ichor.ts`, both nodes, the screen and the shelf's Drops
> are gone; the **Scroll Cache** (`scrollReward`, 3 pips in any split) sits in the reward pool at
> the 46 it held before Ichor. Measured: 35 pips a completed run, every hero evolved 64%, full-clear
> unmoved by the swap. **Phase 3 is IN (same
> day): the signature slot** — `HeroDefinition.signatureMoveId`, `src/data/signatures.ts`, owed at
> the tenth pip and spent by being made, replace-or-decline at `MOVE_CAP`, in no pool by test;
> Lizard Rush is Riptide's, and Tidecaller grants Maelstrom (off Riptide's pool) in its place.
> **Phase 4 is IN** — all 36 heroes carry a signature (`src/data/signatures.ts`); the numbers are a first pass, the weaker ones waiting on a buff/debuff rework. **Phase 5 is IN:** `2N−2` per user direction; the Scribe's 2 + 2, the Cache's 46 and the shelf's 25g / 2 stand, with the supply dials measured in §8 — 35 pips a completed run, full-clear 54% against the pre-Mastery 62%, the gap being the roster-wide Evolutions the level schedule paid for free; the Scribe at 3 + 3 recovers half of it. That figure is the designer's to move.
> **Revised 2026-09-24 (per user direction, `docs/mastery.md` §5, §5b): the signature LEFT the
> tenth pip.** It is a guaranteed learn off the level-up report at the hero's own
> `schedule.signatureLevel` — 14–16 / 18–20 / 22–24 by how hard the move hits, never on an offer
> level, dressed louder than an offer (`SignatureBox`) — and enemies hold it from that level. The
> tenth pip now **masters the innate**: `HeroDefinition.masteredPassiveIds` REPLACES `passiveIds`
> on that hero (`innatePassiveIdsFor`, `src/run/innate.ts`), an authored upgrade of the same verb
> with every figure at least doubled or its reach widened — one per hero, From the Tall Grass included, in no pool, a Burden still a
> Burden.

> **A fifth overhaul is BUILT, phases 1–2: `docs/gear-absorption.md`** (2026-09-15, per user
> direction). **Gear is absorbed**: every item raises a who-screen the moment it arrives
> (`ItemWhoScreen`, behind the level report after a fight, once per Loot
> Pile item; the Cache's one random piece too since 2026-10-27, per user direction) and never comes off the hero it is given to; **three sockets for everyone**
> (`BASE_ITEM_SLOTS` = 3, `bonusItemSlots` and the Forge deleted); a same-family drop **merges
> into the holder** one tier above the higher of the two, the held enchant surviving, the act
> window not consulted (`mergeIntoHeld`); **Sell** is the who-screen's one decline, and a drop
> nobody can receive is gold on the spot. The bag, its marks and the footer label, the swap
> sheet, the Blacksmith node, the Guild Hall's item shelf and its Sell are DELETED; the funnel is
> a forced Guild Hall every act (its **Smithy** tab deleted 2026-11-09); the spliced
> row is the Tutor in act 4 (the in-row act-4 seat retired with the Forge; act 5's went with the fifth act). Its §9 lists the invariants below it reverses. Measured
> (sim, 3000 runs): full-clear 12.0 → 18.8% on the same seed — three sockets are a player buff
> — 17.2 items a completed run, a merge OFFERED 4.7 times a run and TAKEN 0.6 by a pilot that
> widens while a socket is free (§8). **Phase 3 is IN (same day): a contract arrives ARMED** —
> the enemy's piece is rolled to fit it (`rollFittingGear`: a family suiting its offensive stat,
> an enchant of a type it fields) and `claimContract` keeps it, the fifth finished axis against a
> bare hire; a terminated hero's gear is handed on since 2026-10-27. **Phase 4 is IN (same day):
> the drop table was MEASURED** — every table without the opener's guaranteed item lost six to
> eight points of full-clear, all in acts 1–2 — so `EQUIPMENT_DROP_CHANCE` is 1 / 0.6 / 1 / 1
> (the Elite and Guardian always drop) and the Cache took the Forge's seat weight (40 → 78).
> Shipped: full-clear 19.9%, 21 items a completed run against 18 seats, merges offered 5.8 →
> taken 1.0. **The enemy curve then took an act term** (same day, per user direction —
> `ACT_LEVEL_ADJUST` = Act 1 −2, Acts 3 and 5 +2, `docs/enemy-levels.md` §4): Act 1 50 → 58%,
> Act 3 98 → 96, Act 5 90 → 88, full-clear 21.9%; then **the Goblin Lord traded 10 Attack for
> 20 HP** (his one dial — Mana fed Archon Blast and read worse): the Act 1 Guardian 77 → 82%,
> Act 1 62%, full-clear 23.1%.

> **A sixth is BUILT, phases 1–3: `docs/shield.md`** (decided 2026-09-14, built 2026-09-15).
> **Shield is bonus health off Defense**: a `'shield'`-pipeline status (`src/engine/status/shield.ts`)
> whose magnitude is a pool, scaled off the CASTER's Defense on the status-magnitude formula
> (`magnitudeStatKey`: `hot` → Wisdom, `dot` → the move's offensive stat, **`shield` → Defense**),
> taken from before HP by **a move's hit only** — `applyHpDelta` takes a `source`, `'hit'` at the
> move's hit and the Conduct burst, `'direct'` (the default) everywhere else, so a DoT, the Pact
> Clock, recoil and a self-cost go straight through — lasting until a hit empties it
> (`StatusRemoved 'broken'`, carrying the striker), additive up to **the holder's max HP**
> (`StatusApplied.capped`, voiced *can't go any higher*). `DamageDealt.amount` is what HP lost and
> `absorbed` what the pool took; an absorbed hit is still a hit for every passive, drain reads HP.
> Seven cards in five slates: Tide Guard and Bastion converted (Shield 20 / 45 on both allies),
> Iron Skin, Living Wall (pivots, the pool goes to the bench), Rampart (Late, both allies, 65),
> Ice Shell (50, and `IceShell` — `StatusDefinition.onShieldBroken` — Freezes whoever breaks
> it) and Vigil (the doc's Sanctuary, renamed: Sanctuary is Light's field effect). Pool seats are
> a first pass; the spawn kits are untouched. **Phase 4 is MEASURED (same day, §8): full-clear
> 23.1 → 22.5% on the same seed (noise), absorbed 3–5% of hits by act and 13% in the finale, the
> cap binding on 2% of casts, Bastion cast 43 → 2559 times — dead as Defense, live as a Shield.**

> **A seventh is BUILT IN FULL: `docs/innate-passives.md`** (2026-09-20, per user direction,
> drafted and built the same day). **Every hero holds ONE innate passive** on
> `HeroDefinition.passiveIds` (`innatePassiveOf`, `src/run/innate.ts`) — a verb never a bare
> number, uniform and unpriced, in no pool (a reused equipment card stays in the Boon pool as the
> card it is, and stacks), read whole on the draft card, the stage, the dossier and the scouted
> chip. 45 authored: 31 new cards, 12 catalog reuses, two engine verbs — **Lingering**
> (`enduresOnce`: the first KO each fight refused at 1 HP, any source, an `Endured` event) and
> **Ironbound** (`cannotSwitchOut`, read through `canSwitchOut` at every voluntary-switch site).
> **Every Titanspawn carries its type's Mark** (`titansMarkFor`): +`TITANS_MARK_FORCE` = 5 of its
> own Force at each round end it stands on the field, the Pact Clock's shape — **and no Guardian
> does** (measured: a Marked champion was the whole of a twelve-point Act 1 loss; the seal keeps it
> off). **The Burden** is the one priced exception: a cost-innate whose hero comes in
> `BURDEN_SURPLUS` = 60 OVER the 550, in base, permanent, printed `610 · Burden` — Bellows and Leviathan (2026-10-11),
> `test/roster` pins the list. Measured (3000 runs, chart pilot, same seed): full-clear 20.8 →
> 22.5%, Act 1 67.8 → 68.3, the finale 52.8 → 62.6 (the Herald and the Eyes hold no innate), every
> hero inside ±2.6 points; Revenant −5.4 die%, Bellows +4.9 die% / +8.6 DPR. Its §10 lists the
> invariants it reverses. **Second wave, same day, per user direction:** nine innates re-authored
> so every one fires off the starting kit (Tempest holds Rising Static, Revenant Torment); five
> verbs added for them — `StatusDetonated` and `Rested` hooks, an event-read `statDelta`, a
> reactive `chance`, a `damageModifier.requiresTargetStatuses` — and **one passive magnitude
> that scales**: Boiler's Burn, `scaledBy: 'intelligence'` (StatMult, no STAB), the sole exception
> to "passive-applied magnitudes are flat". Lingering is off the roster; the endure verb stays.

> **An eighth, the Ascension ladder: `docs/ascension.md`** (2026-09-21, per user direction).
> **Permadeath and the Revive are DELETED (2026-10-15, per user direction)** — worth the experiment,
> wrong for this game; the Revive was finicky and padded the loot table. No Fallen beat, no
> `isPermadeath`, no Revive verb; a downed hero stands at a Rest, the mend or the act's end. What
> stands from the ladder: **the woken Guardians** (Cycle II on, §2a — the champion leads beside the
> Rival like any Guardian since 2026-12-15, wears its type's Mark, grows on hero grades) and the Spawn bestiary, revealed by
> fighting a line (`Profile.spawnFought`) since the companion, its star and its awakening were deleted (2026-11-09).

> **The Ascension ladder is REPLACED: `docs/cycles.md`** (2026-10-06, per user direction;
> phase 1 IN — `src/run/cycles.ts`, `RunState.cycle` 1-based, the *Which Cycle?* picker once
> Cycle I is cleared, saves migrated; the Wardens are phase 2). Five **Cycles**: a sealed Titan sleeps one year, each Cycle is the
> next rising in a changed world against an adapted Titan, and Cycle V — no seal holds — kills it
> for good. **The account's first Cycle I winners are its Wardens forever**, each standing beside
> its seal's beast from Cycle II (the beasts always stay). Cycle II has no rule of its own since Permadeath was deleted (§9);
> every unlocked Cycle stays selectable; stars are coloured by Cycle; no star entry fee; the four
> bought Locations are granted by Cycle (Sanctum II, Spires III, Aerie IV; the Frozen Reach is
> Cycle III’s Act 1, Wild’s Edge lost under the snow) and no longer sold. Cycle IV casts the enemy
> as authored warbands that play their engines (`data/warbands.ts`, `AiContext.playsEngines`).

> **A ninth is DECIDED, PHASES 1–3, 5 AND 6 IN: `docs/collection.md`** (2026-09-26, per user direction).
> **The player builds the run's pools, not the designer**: a **Deck** of three heroes a type, 42
> in all, **three equal slots — no starter and no recruit-only** (phase 5: `HeroDefinition.starter`,
> Starter Packs and presets are deleted). **The draft draws one hero from each deck row and shows
> four of those**, so the four span four types; the whole deck feeds the run, the Guild Hall included. The
> **base 28 — two a type, the easiest to read — are owned free and are the default deck** (2026-10-13,
> per user direction; it was 42): a Starfall fills every type to three before it draws a fourth of
> any, a third hero joins its row on its own, a bundle hero never falls, and Cycle V asks for three
> of every type owned (`shortTypes`, `FULL_DECK_CYCLE`). **A recruitable fight fields at
> least two deck heroes; the rest may be strangers** off the whole catalog, never offered a
> contract. **Journey** names the base run mode (2026-10-22, per user direction; it was Classic, and code ids still say `classic`) — **renamed THE INFINITE 2026-10-24** (`docs/the-sky.md` §8.4). Stars turn renewable — a clear bonus by rung, an entry fee
> on an Ascension attempt, heroes past the base got in bundles or by a no-duplicate blind draw,
> the **Starfall** — every number open. Build-around heroes that bend a deck rule are PROPOSED (§6a).
> **Phase 1 is IN** (same day): `src/run/deck.ts`, `Profile.deck`, `RunState.deck` (snapshotted at the
> seal), the split enemy draw, the title's **Collection**. **Phase 2, the stakes, is IN** (same day, per user direction):
> Classic pays +1 star every clear, A1 costs 1 at the seal (always spent) and pays 6 — first-pass,
> `ASCENSION_RUNGS`. **Phase 3 is IN** (same day): a no-duplicate blind draw at 2 stars; a new hero lands in
> the Collection's reserve. **Phase 5 is IN** (same day): the Collection is one page a type with a
> type rail on its right edge, a hero tapped for **Info** (the dossier) and **Equip** (swap into its
> type's three) or its bundle to buy (a hero not owned, greyed); **the Compendium is gone** —
> its stars and Spawn bestiary are the Constellation's **Stars** and **Spawn** tabs, its Equipment
> and type dial the Reference's; the Constellation sells bundles and the Starfall. **Phase 6 is IN** (same day): the draw is renamed the **Starfall** and
> plays as a scene (`StarfallScreen`); **no hero is sold singly** — From the Tall Grass is the one
> bundle, discounted by what of it is already owned, and the Free Company's three are
> Starfall-only; the Heroes page keeps an empty seat for curated **Alignments**. Its §8 lists the rest it reverses.

> **A tenth is BUILT for all 84 heroes: `docs/evolution-simplification.md`**
> (2026-09-29, per user direction). **Revised 2026-10-10 (per user direction, §10): every path
> pays TWO GOOD THINGS — a move and a passive** (two passives by name, rarely), and a type graft
> rides ON TOP on two of a hero's three paths, never counted as one of the two, because a type is a
> blessing and a curse. No stat line; a graft's line is DERIVED
> (`evolutionLine`), not authored; the one stat exception is the **rewire**, Attack ⇄ Intelligence
> (`swapsOffense`, a third derived grant, pinned per path; an innate reading a traded stat reads
> both). A **dual** hero retypes on both type paths and keeps its pairing on the third, with a Late
> move of its secondary type. The power the stat lines carried is NOT paid back. No path carries
> a stat line (`EvolutionPath.statGrants` is deleted); `test/evolutionSimplification` binds every
> hero, and 123 new path passives live in `src/data/evolutionPassives/`, one file a type.
> **Replaced 2026-12-09 by Classes** (`docs/evolution-classes.md`, per user direction): a path is a
> Class (Striker, Blaster, Burner, Hexer, Bulwark, Mender, Trickster, Berserker) and pays ONE move of
> that Class's kind, pinned per path; no passive. **A Class move on the hero's weaker hand (20+ under the other)
> raises that hand to match the stronger** (2026-12-09, per user direction, `matchesOffense`, 57 of 252
> paths, derived): the one stat a path grants. The screen is three forms, each its look,
> typing and Class; a hold shows the move. `test/evolutionClasses` binds every hero.

> **An eleventh is PARTLY BUILT: `docs/wild-innates-and-events.md`** (2026-10-02, decided 2026-10-03
> per user direction). **Events** gain `choice` (options + an implicit Leave), `gamble`, `recruit`
> (raw at par, from the deck — an event may now GRANT a hero), `transform`, costs (gold, `woundAll`)
> and weights; the slate is 26, most of it Location-gated. **Motley's Trick**: a `metamorphic`,
> `permanent` move swapped each round for a face off the whole catalog (`run/metamorphic.ts`), on a
> 170 / 50×5 / 130 Motley. **Gilded Mane** (Aurum): 30% less damage at full HP (it read gold until 2026-10-12). **Werewolf Bite**:
> a `curse` that MARKS a hero, which Turns at Mastery 5 (at once if past it) into pure Beast on a
> 650 base line (`data/curses.ts`, `run/curse.ts`). Seven more innates there are PROPOSED.

> **A twelfth, the companion's Call (`docs/companion-call.md`, 2026-10-04), is DELETED 2026-11-09,
> per user direction**: it added taps and did not help. No spawn joins the run, nothing acts from off
> the field (`Combatant.called` and `CombatState.calls` are gone), and the finale awakening and the
> companion stars went with it; stars already lit stay in the save for their Stardust, unseen.

> **A thirteenth is BUILT, not measured: `docs/status-ladders-and-fields.md`** (2026-10-06, per user
> direction). Its Burn levels and Renew count are **superseded by `docs/timed-statuses.md`**
> (2026-10-09, per user direction): **Burn is 15 → 8 → 4% over three rounds and out, a fresh Burn
> re-lights it at 15%; Renew is 10% at each of three round ends, a fresh one resets the three; no
> number on either, the rounds drawn as pips; Bleed 6%; Scorched Land: Burn doesn't fade.** **Three
> fields join**, each with a Herald, an Early rider and a Mid reader: **Blood Moon** (Beast — Bleeding
> heroes can't be healed, hits on them heal the attacker 25%), **Downpour** (Water — Water and Frost
> attacks are never resisted) and **Bedrock** (Stone — physical attacks hit with the higher of Attack
> and Defense). Its §7 lists what to watch, its §8 what it reverses.

> **A fourteenth is BUILT: `docs/gems.md`** (2026-10-07, per user direction; measured full-clear 73 → 82% skilled, 26 → 34% chart, pips flat). **Mastery Scrolls are
> Gems**: a Gem is a stat grant AND a Mastery pip, placed on a hero for good — 5 points through Act 2,
> 10 from Act 3, HP at 3 a point, never MP Regen (`RosterEntry.gems`, `src/run/gems.ts`). The screen
> hands them out one at a time in a **fixed order** (HP → Mana → Atk → Def → Int → Wis → Spd), each
> hero showing that stat and its pips. The Scribe is **the Lapidary** (3 Gems, re-spread the same day), the Cache
> pays 4 at weight 45, **a won fight drops Gems** (Elite and Guardian 2, a small fight 1 at 20%), and the
> shelf sells six single Gems of six stats at 3g a point; **the MVP pays +50% of the fight's XP, not a pip**. A pip with no Gem behind
> it (enemy, contract, hire, old save) is filled by fit off the hero's best grades. Gems are the THIRD
> per-hero stat currency beside the Mana Well and the Ley Line, allowed because each is also a pip.
> **The Mentor pays XP now** (`docs/mentor.md`, same day): 800 / 3,000 / 6,000 by act to one hero —
> "teaches any hero a powerful move" is reversed, the Mid roll deleted — sized so a hero taking every
> Mentor, every Elite and an MVP an act reaches level 30. **The Act 4 Tutor is a PICK** (`docs/tutor.md`,
> same day): any move the hero can learn and does not hold, Late first, Constructed's tiles; "one
> Late move ROLLED" is reversed. `docs/gems.md` §7 lists what the Gems reverse.

> **A third MODE is BUILT, phase 1: `docs/gauntlet.md`** (2026-10-07, per user direction). The title
> was three doors (**the sky replaced them 2026-10-24**, `docs/the-sky.md` phase 4) — **Seal the Pact** (Classic), **the Trials** (Constructed), **the Gauntlet** — the
> last two opening on the first Cycle I clear. The Gauntlet rolls fifteen OWNED heroes, each in a
> random path and kit (signature and path move held, level 30, Mastery 10, no items); the player drafts
> six and fights random six-hero teams to **five wins before two losses**. **Nothing below five**; a
> clear stars every unstarred path on the team (Cycle I colour, and so opens the hero in the Trials)
> and pays 5. One free entry a day (claimed or not, never banked), then 3 stars. A fight left unfinished is a loss.
> **The AI is the escalation**: Classic's AI until three wins, the Trials' pilot after — measured 22% clear
> at the skilled sim pilot.
> **Stars as a currency are STARDUST** (2026-10-24, per user direction, `docs/the-sky.md` §5): every
> star figure above is ×50 (a lit star pays 50, a Starfall is 100, ten are 1,000), and ★ means a lit star only.
> **The shop is the OBSERVATORY** (2026-10-24, per user direction): wherever a line here says "the
> Constellation" it means the shop; a constellation is now a set of stars in the sky.

> **Patrons are BUILT: `docs/patrons.md`** (2026-10-13, per user direction; built 2026-10-15 — all
> seven, placeholder art; the Mentor and the Tutor roll in the reward rows). The Mentor's
> and the Academy's rows become **patron seats**, pick 1 of 2; every NPC is a patron with a **Trust**
> ladder of five rungs, its odds rising with Trust. The first seat's pick is **promised** three more
> hidden appearances; Trust tops at 4 on the road, and **one capstone a run** (rung 5) lands right
> before the Act 4 Guardian. Classes are optional. Its "What it reverses" lists the rules above it
> replaces — the forced Mentor, Tutor and Academy rows among them.
> **Off the map 2026-12-03, per user direction (`docs/packs.md`): PACKS take both seats** — a copy
> each of three heroes, every one taken, a role pack (Fighters, Casters, Supports, Tanks,
> `data/heroRoles.ts`) beside a type pack; the Shop's packs deal everything too. **The patrons and
> Classes are DELETED** (same day, §2): the Academy, Trust, the capstone, Master Classes, a Warden's
> Class; "The Academy grants a CLASS" below no longer holds.
> **Moves come on COPIES** (same doc §3, phase 2): a copy of a held hero teaches one move, shown on its
> card; a level teaches only the signature; a new hero joins with a kit for its level. This reverses
> "Moves come from ONE faucet: the level-up SCHEDULE" below for the player's heroes; enemies keep it.
> **Copies fill RANKS** (`docs/ranks.md`, 2026-12-03, per user direction): ten ranks, every one paying —
> a move at every rank but 4 and 10 (the signature at 5, 7 or 9 by strength, so a level pays stats only),
> +5 HP +15 MP every rank, the Evolution at 4 (10 copies), the mastered innate at 10 (81) — since 2026-12-09,
> per user direction: no move taught costs more than the pool, a learn past four goes spare unprompted, a
> chapter's close raises a New moves panel, and **Mana refills after every fight** again. A hero fight pays 3, the
> copy node 8, a pack 15 (8/4/3). Supersedes three-to-evolve, six-to-master. **The reserve holds FOUR**
> (§2b): full, packs and the Shop deal held heroes, and copies with nowhere to land are Pages (1 a 3).
> **FIVE CHAPTERS of three fights** (`docs/chapters.md`, 2026-12-03, per user direction): Doodles →
> reward → hero fight → packs → Shop → Guardian, `SEAL_ACTS` = 5, par 6/11/16/20/24, 16 fights a run.
> Wherever a line below says four acts, five fights an act or par 8/14/19/24, read this.
> **2026-12-08, per user direction:** the Doodles pay ×0.75 XP and the hero fight ×1.25, and a spawn's
> body is scaled by chapter (`SPAWN_BODY_BY_ACT`) to hold near 55→85% of a hero at par (`docs/chapters.md`).
> **The finale is THE LAST PAGE** (`docs/the-last-page.md`, 2026-12-04, per user direction): the
> Inkmaster's two Hands alone, no Herald, no company, no second phase. As they rise and every third
> round, he writes the next chapter the run crossed: its Guardian's type inks the Hands' attacks
> (Inkwork, two faces a round), becomes their second type (2026-12-08, per user direction) and sets that type's field. Wherever a line below says the Herald,
> its ward, the Eyes as a phase, Withering Gaze or the Threshold, read this.

> **The Guild Hall and gold are DECIDED OUT, PHASES 1–4 IN: `docs/guild-hall-overhaul.md`** (2026-11-11,
> per user direction). **Gold is deleted**; the Guild Hall becomes **the Camp**, one door of three
> before the Guardian (Mend, Gems, Gear); **nothing recruits after a fight** — a **Recruit** node in
> the reward rows shows three types (one of the Location's), rolls a hero of the one picked from the
> deck, raw at par with `2N−3` pips; contracts are gone. **The Elite** carries previewed affixes
> (enemy-side passives) and opens on a field, and pays a Boon pick. Its §7 lists what it reverses;
> until its §5 phase lands, the rule below stands. **Phase 1 is IN (same day):** the Recruit node
> (`src/run/recruitNode.ts`, guaranteed in Act 1's first reward row) is the only way a hero joins but
> an event; claims, Recruit Contracts, Tavern hires and the deck floor on a hero fight are deleted.
> **Phase 2 is IN (same day): the Camp** (`camp` node, `src/run/camp.ts`) is the funnel — Mend in
> place, a Gem Cache, or one piece of three — and the Guild Hall, its counters, the shelf Gems and
> the priced mend are deleted. **Phase 3 is IN (2026-11-13): gold is gone**, the purse node and Sell
> with it (*Leave it* pays a flask), the Skirmish drops an item at 0.3, and **the Camp's doors are
> bundles** (`data/campBundles.ts`): a Mend door with a small rider, two drawn off a table, the Gems and
> Gear chosen on the Guild Hall's counters, unpriced. **Phase 4 is IN (same day): the Elite** wears
> one affix in Acts 1–2 and two in 3–4 (`data/eliteAffixes.ts`: Warded, Swift, Vengeful, Marked — a
> Mark on a hero-pool enemy, by its own type), opens on a field of a type it fields (a once-a-fight
> setter on its first lead, no engine hook), both on the tile's tap card, and pays a Boon pick last.

> **A rethink is PARTLY DECIDED, PHASE 2 BUILT: `docs/worlds.md`** (2026-11-24, per user direction).
> **Built:** nothing is owned free (`ownsHero`), every account's Collection reset to zero (profile v4,
> refunded), a new run's pools are every hero (`libraryRows`, a null `RunState.deck`), the Starfall
> draws any unowned hero bar a bundle's, the Gauntlet waits on 15 owned, Cycle V's deck gate is gone.
> The Infinite fields every hero; the Collection starts at zero and feeds only the Constructed modes;
> a permanent **Worlds** mode levels six seats with a new currency; the look goes **storybook day**
> (spooky-cute for dark heroes); the Titan gives way to **the Storybook** (decided); working title
> **Twofold Heroes**. Its §4 is open and its §5 lists what it reverses; until a phase lands, every
> rule below stands.

> **A condensing overhaul is BUILT, ALL SIX PHASES IN: `docs/seats-and-copies.md`** (2026-11-29,
> per user direction). **Heroes are who, seats are what power.** Hero fights offer enemy types and
> pay a **copy** of a hero fought; **three copies evolve** (path picked at the merge); a hero knows a
> list of moves and carries four, learned automatically, edited on a Clash Royale **deck screen** of
> six seated and an unlimited reserve. **Items go into six SEATS**, no merging — **one active item a
> seat since 2026-11-30** (`docs/active-items.md`), replacing the stacking under caps by act. **One node, one reward**: fights pay XP (and a copy), the map
> pays items. Gems, pips, Boons, Banners, sockets, the Mana Well, Ley Line, Forge, Elite/Skirmish,
> the Recruit node and the potions are cut. Its §8 lists what it reverses; until its §10 phase
> lands, every rule below stands. **Phase 1 is IN (same day): a learned move is never refused** —
> past `MOVE_CAP` it is spare (`RosterEntry.spareMoveIds`), swapped in free from the Roster's
> **Moves** panel or the at-cap box, whose decline is now *Not now*; replace-or-decline is gone.
> **Phase 2 is IN (same day): the reserve** — `RunState.reserve` holds every hero past the six seated,
> uncapped; a recruit past six joins it (nobody is dismissed to make room), it levels and learns
> silently, and the Roster is the deck screen, a swap leaving the seat's gear in the seat.
> **Phase 3 is IN (same day): copies** — rows 2, 4 and 6 are hero fights with a type pick, paying a
> copy of a hero beaten; the copy node pays two; **three copies are the Evolution and six master the
> innate** (per user direction), replacing the fifth and tenth pips. The Elite and the Recruit node
> are off the map. **Phase 4 is IN (same day): seats** — items go into the six seats (a seat is the
> seated hero's `equipment`, an open seat keeps its items in `RunState.openSeats`, the reserve holds
> none), capped 2 / 4 / 6 / 8 by act (one a seat since 2026-11-30, a full seat replacing), no merge; no fight drops an
> item — Treasure (pick 1 of 3), the Camp and the **Hoard** after each Guardian (pick 1 of 3,
> Legendary/Mythic in the act it opens) are the faucets. Gems, Boons, Banners, the Mana Well, the
> Ley Line, the Forge node and the sockets are cut. Then (same day) enemies lost their fitted Gem
> stats, every reward row holds a Treasure and the Hoard pays two of four — full-clear 0 → 8.3%
> (directional). **Phase 5 is IN (2026-11-30): the potions are gone** — the purse, the Bag, every
> flask faucet and *leave it pays a flask*; their rescue is two Rare **lockets** in the drop pool, a
> trigger in a seat (Heart Locket's Rally, Moon Locket's Moonrise), and Drake's Hoard is back on the
> Rest (heals for the Mana it recovered). **Phase 6 is IN (same day): the item catalog** — 124 named
> items, one rarity each (`data/itemCatalog.ts`), per user direction; the random enchant is cut and an
> element lives on a typed item as Force, offered only while a held hero fields it; a once-a-fight
> card held twice fires as one bigger moment.
> **The Trials and the Gauntlet are SHELVED** (2026-11-30, per user direction) while the roguelike's
> rules settle: `shelved` on their constellations (`data/sky.ts`) hides their ribbons and Blip's lines; the
> code stays, and the Dev menu still opens them.

> **Pages and the Shop are BUILT, phases 1–3: `docs/pages.md`** (2026-12-02, per user direction).
> An in-run currency returns as **Pages**, paid by won fights (Doodle 1, hero fight 2, Guardian 3),
> banked, shown counting up on the victory screen (now the Risers). **The Shop replaces the Camp**:
> three hero copies, an item and a pack, a reroll that climbs within a visit. **The Mend is cut**;
> healing is a Rest or rotation, and the reserve stays wounded. Its §5 lists what it reverses
> (gold's deletion, the Camp, one node one reward for fights).

> **Items have USES: `docs/durability.md`** (2026-12-02, per user direction, FOR TESTING; it replaced
> Spark, `docs/spark.md`, the same day). An item fires free a few times an act — Common and Rare 3,
> Epic and Legendary 2, Mythic 1, a spread one fewer — the uses carried between an act's fights and
> refilled only at its end. The Pact Clock is gone: **the Inkmaster** ends stalls instead
> (`docs/spark.md` §3).
> **Uses are REPLACED by a per-fight Mana charge** (`docs/item-charge.md`, 2026-12-08, per user
> direction, both modes): an item fills from the Mana its holder pays, Common 30 up to Mythic 200
> (spread +20), starts empty every fight and empties when used.
> **Items FIRE ON THEIR OWN** (`docs/item-triggers.md`, 2026-12-09, per user direction; PHASES 1–4 IN — the
> engine, the view, the 56-item catalog of `docs/item-catalog.md` and tiers for rarity): a trigger (a Class verb, Mana spent, a hit taken…), a count and a payoff that
> fires after the action filling it, a beat of its own; no tap, no Speed, no bonus action. **Rarity is
> cut** for Early/Mid/Late tiers by chapter, and no Guardian pays ahead of its chapter. Wherever a line above says
> rarity, a charge or Common to Mythic, read this.

> **Items go ACTIVE: `docs/active-items.md`** (2026-11-30, per user direction; DECIDED, phases 1–5 IN; supply FRONT-LOADED 2026-12-01: a Treasure in every reward row and an item on the Mend door through Act 2, the Hoard one of three).
> An item is a move, a charge cost and a Speed — no stats; its meter fills from Mana its holder
> spends, carries across an act, and fires free as a bonus action on its own place in the turn order.
> **A seat holds ONE item all run.** Reactive triggers (the lockets) are the exception; most enemies
> hold none. It reverses the seats doc's §3 and phase 6's catalog; until its §6 phase lands, the rule
> it replaces stands.

> **Doodles get jobs: `docs/doodles.md`** (2026-12-02, per user direction; DRAFTED, nothing built).
> A Doodle is a ROLE with a fixed kit (Kindler, Bodyguard, Mender, Popper, Swelling, Hexer), hallway
> fights are AUTHORED encounters per Location, and **Ink replaces Ancient on Pokémon XD's Shadow
> model**: 2× against every mortal type, ½× against Ink, a neutral column, held only by the
> Inkmaster's pieces. Its §7 lists what it reverses; until its §5 phase lands, every rule below stands.
> **Phase 1 is IN (2026-12-03): Ancient is Ink** — the ten Guardians are mono-element with their HP
> doubled (per user direction), the Herald and the Hands mono-Ink with theirs doubled, the Ink slate's
> bodies halved. Wherever a line below says Ancient, read Ink; where it says a champion is
> Ancient-second or a wall, it no longer is.
> **Phase 2 is IN (same day): the verbs** — a `Fainted` passive hook (Fuse), `HeroDefinition.role` with AI
> profiles (`data/doodleRoles.ts`), the authored encounter table (`data/doodleEncounters.ts`, empty) and its
> name on the tap card; nothing holds them yet, so play is unchanged.
> **Phase 3 is IN (same day): the Molten Foundry** — five role Doodles (Kindler, Rivet Warden, Boilerpop,
> Tinker, Anvil) and the Scribble (Ink, the A2 look: linework on paper) in `data/doodles.ts`, one sprite a
> line and a stat line a tier, and six authored encounters in `data/doodleEncounters.ts`.
> **The Forbidden Forest is IN (same day, §5c)**: Seedsower, Brambleback, Burrfox (the first Hexer), Lampkin,
> Flashbug and seven encounters; every Doodle is drawn on paper (`scripts/art/paper-recolor.mjs`), a line keeping
> its own accent hue. **The Storm Coast is IN too (same day, §5d)**: Raincaller, Staticrab, Tidekin, Cairnguard,
> Sandkeep and seven encounters; **the Blighted Shrine (§5e)**: Candlewick, Gloomcap, Hushowl, Gargoylet, Peekaboo.

---

## Locked invariants — do not violate without an explicit decision

### Combat math
- **Damage formula (locked, exact):**
  `Damage = BasePower × (offStat / defStat) × STAB × TypeMult × Variance × Crit`
  - Physical pair: `offStat = Attack`, `defStat = Defense`.
  - Magical pair: `offStat = Intelligence`, `defStat = Wisdom`.
  - `STAB = 1.25` when the move's type is one of the user's types.
  - `TypeMult` = product over each defender type (dual types stack **multiplicatively**). **One named
    exception** (2026-12-08, per user direction, `docs/doodles.md` §4): Ink is read once per defender,
    so a dual-typed hero takes 2× from it, never 4× (`ONCE_PER_DEFENDER`).
  - `Variance` = uniform `0.85–1.0`, rolled per hit. **Load-bearing — never remove.** **One named
    exception** (2026-11-13, per user direction): the tutorial's scripted fight lands every hit at the
    middle, 0.925, and never crits (`fixedRolls`, `docs/the-tutorial.md`).
  - `Crit` = a multiplier term (source is an open question; see below).
- **Two-pipeline separation (non-negotiable):** the *stat pipeline* produces only the
  off/def **ratio**. The *damage pipeline* applies BasePower and every multiplier term.
  Damage modifiers (relic damage bonuses, offensive buffs, etc.) live in the **damage
  pipeline** — never folded back into stats. Mixing them destroys balance legibility.
- **Healing formula (2026-08-28):** `Heal = HealPower × WisdomMult × STAB`, with
  `WisdomMult = 1 + (Wisdom − 50)/100`. Scales with the **caster's Wisdom** (whatever the
  move's category), **never with the target's max HP**, and carries **no variance**. A HoT
  snapshots it at application time. **Grace** (2026-10-12, `docs/edge-and-aim.md`) adds flat to HealPower, as
  Elemental Force does to BasePower. Reasoning + open questions: `docs/combat.md`. **One named
  exception, Renew** (2026-10-09, per user direction, `docs/timed-statuses.md`): **10% of the
  HOLDER's max HP at each of three round ends**, nothing on landing, a re-application resetting the
  three — never caster-scaled (`StatusDefinition.timed`); a heal move stays on the formula above.
- **Status magnitude formula (2026-09-05):** a DoT or HoT rider's authored magnitude is a
  BASE — `magnitude = authored × StatMult × STAB`, `StatMult = 1 + (stat − 50)/100` clamped
  `[0.5, 2.0]`, snapshotted at application. Same shape and same constants as the heal
  formula; only the stat differs — a `hot` reads the caster's **Wisdom**, a `dot` the
  **offensive stat its own move swings with** (Attack if physical, Intelligence if magical),
  so a split slate like Fire has no trap-pick half. **A `dot` aimed at `self` is a COST and
  is never scaled** (Fire's and Mech's self-Burn, whose price must stay knowable before the
  button is pressed); a `hot` on self is a benefit and scales. Passive-applied magnitudes
  are flat — a passive has no move to take STAB from — **with one named exception** (2026-09-20,
  per user direction): a passive's `applyStatus` may carry `scaledBy`, the StatMult off the
  OWNER's stat and still no STAB; Boiler's Burn was the only holder, and **the second is Patch's
  Upkeep** (2026-09-29, per user direction): a passive `heal` may carry `scaledBy: 'wisdom'`, the
  heal formula's WisdomMult off the owner (`docs/innate-passives.md` §7c). It exists because `HP_SCALE` is
  neutral for what repeats and not for what decays: `decay: 'halve'` caps a Burn's lifetime
  output at ≈2× its magnitude however long the fight runs. `docs/combat.md`.
  **Burn and Renew left the formula** (2026-10-06; reshaped 2026-10-09 per user direction,
  `docs/timed-statuses.md`): both are **TIMED** — no magnitude, a fixed run of round ends
  (`StatusDefinition.timed`). **Burn deals 15%, 8%, then 4% of the holder's max HP and goes out**;
  a fresh Burn re-lights it at 15%; **Rest**, Cleanse or switching put it out (`clearsOnRest`);
  under Scorched Land it does not fade. Renew is above. Both land as authored (`fixedMagnitude`), so the
  `dot` and `hot` arms and `scaledBy` on a status have no holder today; Shield is the scaled pool left.
- **Stat line:** HP, Attack/Defense, Intelligence/Wisdom, Speed, Mana, MP Regen.
- **Every hero's seven stats sum to exactly 550** — HP/Attack/Defense/Intelligence/
  Wisdom/Speed/Mana at FACE VALUE, HP counted at 1:1 (2026-09-09, replacing the 450
  budget that priced HP at half); **MP Regen sits outside it at a flat 10**. **One named
  exception, the Burden** (2026-09-20, `docs/innate-passives.md` §4): a hero whose innate is a
  COST comes in `BURDEN_SURPLUS` = 60 OVER, never under — printed on the sheet, pinned by test,
  Bellows and Leviathan. The rule is
  the number the hero sheet already prints as **Power**, so a line being on budget is
  checkable by the player and not only by the repo (`heroStatTotal`,
  `src/run/statBudget.ts`; `test/roster.test.ts`; `docs/types-and-heroes.md`). A
  specialist is signalled by spiking one stat past anything else in the roster, never by
  coming in under the total. The re-base took its points out of **HP** and held **Speed**
  fixed on every hero, compressing the roster's HP range from 160–300 to 180–250.
  **It deliberately over-charges HP** — measured break-even is ≈0.33 a point, enemy lines
  still pay `HP_BUDGET_VALUE` = 0.5 and equipment ⅓ (`HP_PER_POINT` = 3, 2026-09-11) — so it is a legibility call to be
  judged in playtest, and the walls are what to watch (`docs/progression.md` "Pricing HP").
- **A MOVE's buff or debuff is a STAGE** (2026-10-09, per user direction, `docs/stat-stages.md`,
  superseding the caster-scaled flat deltas of `docs/stat-scaling.md`): a stat moves up to
  **five steps either way** — ×1.5 / 2 / 2.5 / 3 / 3.5 up and the same divided down — on (base +
  loadout), `Combatant.statStages`; no caster scaling; stages survive a switch; drawn as pips,
  never a number. Still the stat pipeline: a stage multiplies the stat, which still outputs only
  the ratio. **A passive affects each hero at most once a round** (2026-10-11, per user
  direction, replacing §6.3's per-card brake and its fight caps): a game rule, learned by watching
  (2026-10-13, per user direction; How to Play states it) and never printed on a card; a spread reaches each hero once; the five-step limit is the only
  ceiling; a mastered innate moves two steps a firing; no card is exempt (Surging Intellect was, until 2026-10-12). **Every other stat modifier is a flat additive integer, a multiple of 5 or 10** — no
  other % term touches a stat. Loadout grants (equipment, Banners, Evolution, Class) stay exactly
  authored; until `docs/stat-stages.md` §6.3 lands, a passive's delta, a derived grant and MP Regen
  land FLAT on `statModifiers`, and **a flat fight
  modifier is held inside −½ … +3× of (base + loadout) at write** (`statModifierFloor` /
  `statModifierCeiling`, `STAT_CEILING_MULTIPLE` = 4; the floor on phase 1's measurement, the
  ceiling per user direction after a full playtest run, ×4 over the proposed ×2) — a debuff can
  at most halve a stat, a buff can at most take it to four times what it started the fight at,
  and `StatChanged.capped` says when an end took some; measured 61.6% → 67.1% full-clear over
  the pre-scaling baseline with every phase in, Act 1 89.2 → 89.7%. **One named exception**
  (2026-10-08, per user direction): Tusk's Stampede raises Speed past the ceiling (`uncapped` on a
  passive statDelta) — Speed only orders turns — and a later change never claws an overshoot back. The player-facing voice is
  **"can't go any lower" / "can't go any higher"**, never "the floor" or "the cap".
  **Automatic stat growth from levelling is the one systemic exemption** (2026-09-10, Growth
  Overhaul phase 3): a growth roll grants **+1 to +4**, or **+3 to +12 HP**, none of which is a
  multiple of 5. The rule was written to keep authored grants legible, and a roll nobody authors per-hero
  is not that kind of grant — the legibility lives in the GRADE instead (`src/run/growth.ts`).
  A further exemption: a **derived** grant, whose amount is read off live state rather than
  authored, lands FLAT and unrounded — and since stages (2026-10-10, `docs/stat-stages.md` §6.4,
  per user direction) there is one: Tusk's **Stampede** doubles its own Speed at every round end, uncapped but held under
  `STAT_HARD_CAP` = 9999, the ceiling no effective stat passes. Arcane Overflow and Apex
  Predator became stage verbs (`stagesPerManaHeld`: a step per 40 Mana held, up to ▲▲▲;
  `doublesStages`: the Attack steps doubled, ▲▲ from none), and `derivedStatDeltas` is deleted.
  Zenith's Surging Intellect followed (2026-10-12, per user direction): a Mana grant from a move
  or a passive is INT ▲, never regen or a Rest. A second is a conversation again.
- **No accuracy stat.** Moves always land. **Mana cost is the primary balance lever** on
  reliable moves. **A guaranteed lockout is limited by CHARGES** (2026-10-08, per user direction,
  `docs/charges.md`, replacing the +20-a-cast `manaCostGainOnUse` of 2026-09-11, deleted):
  `MoveDefinition.chargesPerFight`, one spent a cast, the move unusable at none, a fight opening
  full. **Charges belong to the hero** — kept through a switch, never refilled by Rest or the bench
  (`Combatant.chargesSpent`, read through `isMoveUsable`) — both sides capped, drawn as pips.
  Feint, Blind and Barrier hold 2; a move's `oncePerFight` is 1 Charge (Ink Blast). **The Provoke
  family holds 5** (per user direction): a large count that breaks the tank + Renew + Provoke checkmate.
  **Every pure Shield move holds 3–5** (2026-10-09, per user direction) so shielding cannot outpace a
  side's damage forever; an attack with a self-Shield rider stays uncharged.
- **Priority uses integer brackets; Speed is the tiebreaker within a bracket.**
- **No spread damage reduction** — this is a doubles-only game.

### Types
- **15 types:** Fire, Water, Frost, Storm, Stone, Nature, Light, Shadow, Arcane, Mind,
  Spirit, Iron, Mech, Beast, Ink (Ancient until 2026-12-03, `docs/doodles.md` §4).
- **Type = the domain a hero's power draws from, not what its body is made of.** This reframe
  is the identity filter for the whole roster — apply it everywhere.
- A hero's **innate primary type is immutable** — **one named exception**, a curse
  (a Turned curse, `run/curse.ts`, Werewolf Bite, 2026-10-03 per user direction): a roster
  entry's whole typing, both slots, for the run. Its 650 base line is likewise the one hero over the
  550 that is not a Burden. Evolution may add or shift a *secondary*
  type (type-graft); it never changes the innate primary. **The graft owns the secondary
  SLOT, it does not append** (2026-09-05): a mono hero gains a second type, an innately
  dual one TRADES the one it was born with, and nothing ever reaches three types
  (`effectiveTypes`, `rosterEntryTypes`). A retype is a swap — it costs the old column and
  the STAB with it — so a dual hero retypes on BOTH of its type paths and keeps its pairing on
  the third (2026-09-29, `docs/evolution-simplification.md` §6.1, replacing one retype path a
  hero); the new type's line is derived (`docs/leveling-and-ranks.md` "The RETYPE").

### Heroes & progression
- Heroes are **named, authored, fixed specialists** — **42, three a type for the fourteen
  draftable types, complete as of 2026-09-17** per user direction,
  replacing the ~53-concept target. Not procedurally generated. **41 as of 2026-09-19** (per
  user direction): Vesper is deleted, Widow moved Beast/Shadow → mono-Shadow into its seat, and
  Cinder Fire/Iron → mono-Fire, each with the type it lost bought back by an Evolution graft
  (Carapace, Ironclad); **Ursa** (mono-Beast, the slow bear — Attack 115 at Speed 20) took the
  Beast seat the same day. **The three-a-type count is the BASE roster's** (`docs/constellation.md`
  §4, §9): a hero with `HeroDefinition.unlock` is outside it, in a run's pools only while that
  Constellation offer is held (`heroPool`, `src/run/recruitment.ts` — the fork's contracts, the
  Guild Hall and the enemy party read it the way the itinerary reads `locationPool`).
  **Scallywag is the first** (same day, per user direction): Storm → mono-
  Iron, the Stormrunner graft her way back, Starfall-only since the **Free Company** bundle was deleted (2026-09-26), beside
  **Patch** (Mech, the Wisdom-85 medic drone on the repair column) and **Vex** (Beast, the
  Speed-110 vampire bat that feeds on Bleed, its Shadow turn a graft). **Skyshear** took Storm's third seat the same day: the slate's
  magical column at Int 95 / Speed 100. The base is 28 since 2026-10-13 (`docs/collection.md` §4)
  and `test/roster` pins two a type over `heroPool(heroes)` with nothing bought. Every hero and place on any shelf can be
  examined before it is paid for. (Starter Packs, built the same day, were deleted 2026-09-26
  with the starter split — `docs/collection.md` §2.)
- **Mono typing is a valid terminal state**, not a larval stage. Precedent: Pokémon
  Normal/Water/Bug. A numerically common mono type is not a design flaw.
- **Levels are AUTOMATIC and ROSTER-WIDE** (2026-09-10, `src/run/growth.ts`). Every roster hero
  levels every won encounter, fielded or benched. **No pool and no allocation** —
  `MAX_LEVEL` = 30. **Level is DERIVED from XP on `XP(L) = L³`** (2026-09-13, XP Overhaul
  phase 1, `xpForLevel` / `levelOf`), and **the XP a won encounter pays is the authored object**
  (2026-09-13, per user direction): `ENCOUNTER_XP_BY_ACT` = 150 / 560 / 1060 / 1750 / 2000 a
  fight (×1.25 on 2026-09-14, three fights an act)
  by act, the finale 5000, times the fought node's kind — **the Guardian ×2, the Elite ×1.5**
  (`ENCOUNTER_XP_MULTIPLIER`, 2026-09-14) — the one place a fight's kind prices its XP. Par
  (`levelAfterEncounters`) assumes the Skirmish at the fork, so an Elite is XP above par (five of
  them: a level by the end of act 5). Par is DERIVED from the sum and sized to reach the
  decided act ends, **8/14/19/24/28/30** (front-loaded in phase 6 because acts 1-2 measured as the
  run's wall); inside an act it walks 5/6/8, 10/11/14, 15/17/19, 20/21/24, 25/26/28 — three
  fights an act since 2026-09-14, the figures ×1.25 (150/560/1060/1750/2000) to hold the act ends.
  It replaced a level table paid out in XP sized to land par exactly ON a level every fight —
  which filled the bar to the top every time, so XP was invisible and the level count read as
  arbitrary. **The bar is real now**: the fight result and the level-up report sweep it from where
  the hero's XP stood to where the grant left it, a fight can leave it part-way (`xpProgress`,
  `xpToNextLevel`), and that partial is how catch-up reads. It is a **DELTA, never a target**: a hero that joins late has
  missed the grants before it and is behind — but the same XP climbs further from lower down the
  cube, so the gap closes slowly on its own. "Arrives underlevelled" stays a real archetype;
  "permanently" was reversed on purpose (`docs/xp-overhaul.md` §2) so that closing it is
  something the player can spend a node on (Ichor, phase 2).
  Participation-based XP was considered and **rejected** — it produces the runaway where your
  best four level, the sideboard rots, and by Act 4 you cannot rotate. Roster-wide gets the
  screen removal without buying that; a hero rotated in is at parity, so rotating is free.
  **The cost is real: hyperfocus dies as a LEVELLING strategy**, and is bought back by **Ichor**
  (2026-09-13, `src/run/ichor.ts`, `docs/xp-overhaul.md` §3): the two reward-row seats the Scroll
  Cache and Lone Scroll held, and the Guild Hall shelf, pay **3 (or 1.5) of the act's FIGHTS' worth
  of XP** (`ICHOR_FIGHTS`, 2026-09-14 — it was 2 (or 1) levels-at-par, the same value in a currency
  the player never saw) to ONE hero the player picks — more levels for a hero behind par, fewer for
  one ahead, since the cube throttles the carry and closes the gap with the same grant, and the who
  screen draws each hero's bar from → to so that is read, not told. A hero at the cap is refused.
  Every source is a seat that displaced another reward, so an Ichor is never free and never
  compounds. The supply is the only balance number and phase 6 sets it.
  **A level-up REPORT screen is not an allocation screen** (2026-09-10,
  `src/view/run/LevelUpScreen.tsx`): the ban is on a screen that collects a decision which is
  really a spreadsheet, not on the player seeing growth happen. **Since 2026-09-30 (per user
  direction, run length) the report lives ON the victory screen**: levels and bars at a glance,
  and a **Stat gains** tap opens the whole roster, benched included, with **every** growth stat a
  cell whether or not it rolled, because the misses are what make the hits read as a roll against
  a grade (`LevelUpList`; the roll is seeded per hero so the preview is what lands,
  `applySeededEncounterLevels`). The level screen is reached only when a payoff is owed, first in
  the post-fight chain, ahead of the Banner and everything under it. **It carries exactly
  ONE decision kind** (2026-09-13, XP Overhaul phase 3): once the rows have landed, each hero whose
  level has reached a schedule entry takes it there — a move offer over the report (a receipt
  below `MOVE_CAP`, replace-or-decline at it) or its Evolution as a screen of its own — in roster
  order, one entry a hero a beat (`src/view/run/levelUpFlow.ts`). It must not gain a second.
- **Each level rolls EVERY stat independently against that hero's growth grade for it.**
  A grade is a **distribution over points, not a coin** (`GRADE_ROLL`, 2026-09-10, per user
  direction — the flat "+2 or nothing" it replaced read as a schedule): a level lands **+0 to
  +4 points** on a stat, an S rarely missing (10%) and reaching +4, an F almost always missing
  (92%) and never passing +2. **A point is +1, or +3 HP, or +1 Mana** (CLAUDE.md's own
  measured HP break-even is ≈0.33 a point, so 3 HP IS 1 point's worth; Mana grew 2 from
  2026-09-13 and came back to 1 on **2026-09-28, per user direction** — at 2 the pool outgrew every
  price by Act 3 and mana stopped being a decision, so a deeper pool is BOUGHT: the Wellspring, the
  Mana Well, gear; `docs/mana.md` "Growing the pool" lists every faucet). **Every row's mean is exactly
  `0.1 + 0.3 × cost`** — what the flat roll paid — so the budget below and the phase-6
  difficulty re-fit both still hold; only the shape changed. Grades
  cover the **seven stats the 550 budget covers** — MP Regen excluded, as from every other
  per-hero grant. **Every hero's grades sum to exactly `GRADE_BUDGET` = 28** (an average of B):
  a SECOND budget, enforced by test beside the 550 one, because the 550 rule alone stops being
  sufficient the moment a low base with S-grades can outrun a high base with F-grades.
  **Named exceptions sit off it either way** (2026-10-13, per user direction), each pinned by name
  in `test/roster.test.ts`: UNDER for a kit that dominates, since an innate or a movepool can make
  up for a lower grade budget (Ronin 27); OVER for a hero that falls off late or splits its growth
  across both offensive stats (Marrow, Petra, Reverie at 30; Motley at 33, its five kept alike). A grade only reaches the late
  game, so it is never the answer to a kit that is weak from the first fight.
  **Base and growth are independent axes and that is the point** — low base + high growth is a
  late bloomer, high base + low growth is front-loaded. **All 36 heroes are authored**
  (2026-09-10); the budget and the no-placeholder rule are pinned in `test/roster.test.ts`,
  beneath the 550. Because a grade's mean is exactly linear in its cost, an on-budget line
  buys every hero the same 9.1 points a level — **a line decides where a hero grows, never
  how much** — so the two archetypes are placement, not size. Two authoring rules bound them: a
  hero's dump stat stays dumped (E/F, since that is what the 550 charged for), and a stat it
  genuinely swings or defends with never drops below C, which is where a trap pick comes from.
  `docs/types-and-heroes.md` "Growth grades".
- **Moves come from ONE faucet: the level-up SCHEDULE** (2026-09-13, XP Overhaul phase 3,
  `docs/xp-overhaul.md` §4, `src/run/progression.ts`; superseding the Mastery Scroll ladder of
  2026-09-10/§11/§12, deleted whole — no currency, no rung, no price, no purse, no bank, no
  Mastery screen). Every hero reads a `LevelSchedule` — `offerLevels`, `midLevel`,
  `evolutionLevel`, `lateLevel` — off its own LEVEL, the same schedule an enemy, a contract
  hero and a Guild hire read, so there is no longer a progression model the player's six carry
  that nobody else uses. **Keep the roll, lose the currency**: a level on `offerLevels` rolls ONE
  move from the band that level has opened (Early below `midLevel`, where it EXPIRES; Mid from
  there; Mid+Late from `lateLevel`) — take it or decline, burned either way, replace-or-decline at
  `MOVE_CAP`. The schedule says WHEN, the band says FROM WHAT, the roll says WHICH.
  **The schedule is walked one entry at a time** (`RosterEntry.scheduleTaken`, DERIVED owed entry
  via `pendingScheduleEntry`): a hero takes at most one entry per level-up, so a raw hire arrives
  with the entries below its level UN-taken and works them off one fight at a time — which is what
  its runway is — while a contract hero arrives with every entry below its level taken
  (`scheduleEntriesBelow`). A dry band pays nothing and the entry is still taken; the next level
  is what opens the next band. **All 36 heroes author their own schedule** (2026-09-13, phase 4,
  `src/data/heroes.ts`), inside the rules `test/moveTiers` pins: sorted offers, **4–7 a hero and
  under 6 on average** (the ladder's open-ended nine measured as 41 decisions a run), the
  Evolution in 10–24 with both ends populated, Mid before Late, an offer from every band
  (`movePoolFloor(schedule)`). **Since 2026-09-30 (per user direction, run length and decision
  fatigue) every hero makes FIVE offers — two Early, two Mid, one Late** (the Act 5 Late offer was
  cut: the most crowded band, beside the signature, the Evolution's move and two Tutors) — the
  first Mid at the Mid opening (or the fight after the second Early), the rest ~every 2–3 fights
  with the last by the end of Act 4; `DEFAULT_SCHEDULE`, which the Titanspawn read, went from nine
  offers to the same five — and **a hero starts with TWO moves**
  (`HeroDefinition.moveIds`; the third authored move went into its own Early pool, chosen so the
  innate still fires off the kit; **one attack and one move that is not** since 2026-10-02, per user direction — Widow the named exception, whose innate needs a Bleed and a Poison), so both Early offers land as receipts below `MOVE_CAP`. Three groups by `evolutionLevel`: **early turners** (10–12, the
  Evolution inside Act 2 — Valor the fight after the tutorial, the brawlers and glass cannons),
  the **middle** (13–19, Act 3), **late turners** (20–24, Act 4 on — the slow tanks, the Colossus,
  and the front-loaded casters Marrow and Zenith). Deliberately NOT aligned with the grade
  archetype: a hero can bloom in stats and turn early, or the reverse. Per-hero timing is the
  lever the roster was missing — a sheet that says *evolves at 12* against one that says *evolves
  at 20* is an identity a player reads before drafting. `DEFAULT_SCHEDULE` (the old enemy table,
  nine offers) is what an unauthored definition — the Titanspawn — reads. **Each band offers its
  own tier** (phase 6): Early expires at `midLevel`, Mid at `lateLevel`, so the two Late offers are
  two Late moves; a graft's line is gated on reaching, not on the band, since its Early moves are
  the way into the new type. `growth-overhaul.md`
  §4's *ceiling behind the spend* guard rail retired with its premise: nothing is held, so
  nothing needs to sit behind a spend.
- **Evolutions come from the schedule's `evolutionLevel` — never from a beat, never from a
  spend** (2026-09-13, superseding the 4th rung). The level that reaches it raises that ONE
  hero's Evolution screen from the level-up report, in place of an offer — the Evolution is that
  level's whole reward — and takes the entry. Under the default it is level 16, Act 3 for a hero
  at par; the per-hero pass places it. A generated hero walks the same entries
  (`enemyGen.ts rollLevelProgression`), so rank and Evolution come from the same number a roster
  hero uses. `atEvolution` is the fixture helper that stands a hero at its entry.
- **The Academy grants a CLASS** (2026-10-09, per user direction, `docs/academy.md`, replacing the
  Guardian's Crucible of 2026-09-11): a **forced single-tile row every act, right after the fork**
  (`academyReward`, `AcademyNodeScreen`), non-bankable, pick ONE hero with no Class. Nothing after
  the Banner in the post-Guardian chain picks a hero now. Four acts, four Classes, six heroes: two
  end Classless, the price of a late recruit.
  **A Class is a VERB, never a number**: its schema is the Evolution path's minus the graft and
  the hero — a name, a kind, and exactly ONE of a granted move (`grantMove`, replace-or-decline
  at `MOVE_CAP`) or a passive (`ClassDefinition`, `src/run/classes.ts`; fourteen in
  `src/data/classes.ts` — **every damaging class move has a twin in the other category**
  (2026-10-02, per user direction: Volley/Cascade, Feint/Jinx, Vanish/Blink, pinned by test), and
  Succor is the Cleric's on-hit partner heal, no longer a move; the Academy rolls **three distinct from the whole catalog**,
  un-labelled — the one-per-kind roll and its Offensive/Defensive/Utility tags came off 2026-09-11
  per user direction). One per hero, replace-not-stack. **The Classes are shown first** and
  the hero's tap commits: back from the heroes to the Classes, never from a hero taught.
  **Two exclusivity rules**, without which a Class is a Boon with a hat: a class passive is in no
  Boon pool, and a class move is in no level-up pool and no Tutor pool — untiered, and it **wears
  its holder's innate primary type** (`typeFollowsUser`, resolved once at the edge by
  `moveForHero` in `src/engine/state.ts` for the engine, the AI and every hero-scoped tile), so
  STAB is guaranteed and the chart is read at the hero's element. Authored as **role verbs** (a
  redirect, a priority strike, a spread, a heal, a hit-and-switch: the doubles toolkit no type
  slate covers evenly), never nukes.
- **The Mentor "teaches any hero a powerful move"** (2026-09-11, revised same day): acts 1–3
  (`LAST_MENTOR_ACT`), pick a hero, and **one Mid-tier move is ROLLED** from its pool —
  un-gated, a schedule offer with the band fixed at Mid that takes no entry (`mentorMovePool`,
  `src/run/tutor.ts`; `MentorNodeScreen`). The rolled offer is spent by being made, as a
  level's is. It was briefly a curated pick from the hero's Early-and-Mid list, which read as a
  designer's screen on one of a new player's first nodes; the roll keeps the payoff and leaves
  WHO as the only decision. With the Tutor it is the only way to a move AHEAD of its schedule.
  **Act 4's spliced row is a forced Tutor** (2026-09-15; it was the Forge until gear was
  absorbed — `docs/gear-absorption.md` §4). Act 5 is the finale, one fight, with no Tutor.
- **Evolutions are authored branch points**, each option carrying a **single
  identifiable name** (e.g. Cinder's Explosive / Ironclad / Thunderblaze).
  **Every path pays ONE move and ONE passive, and never a stat line** (2026-10-10, per user
  direction, `docs/evolution-simplification.md` §10, replacing 2026-09-29's "two of a type, a move
  and a passive"): a type is a blessing and a curse, not a grant, so it rides on top — **two of a
  hero's three paths graft a type, one keeps its typing**. Two passives and no move is the rare
  exception, pinned by name (`TWO_PASSIVES`, `test/evolutionSimplification`). A graft's line is
  derived (`evolutionLine`); the one stat verb is the pinned **rewire**, Attack ⇄ Intelligence.
  Options take the hero in different directions, are **permanent within a run**, and gate the
  movepool. **The offensive / defensive / utility label is GONE** (2026-09-16, per user
  direction): `EvolutionPath.kind` and its badges are deleted, and a path is known by its name
  alone, and **a path id is `heroId-pathName`** (`cinderKnight-explosive`, the name camel-cased;
  `test/moveTiers` pins it). Stars recorded under the old `heroId-kind` ids were dropped.
- **No starters, no recruit-only** (2026-09-26, per user direction, `docs/collection.md` §2,
  replacing the `starter: true/false` flag): the draft draws one hero from each of the player's
  deck rows and shows four; any decked hero can open a run, be fought, contracted or hired.
- **Recruitment: a contract hero arrives FINISHED, a Guild hire arrives RAW** (2026-09-10,
  Growth Overhaul phase 5). The line — *Guild heroes have decaying runway value; contract heroes
  have flat value* — is now true on **three axes**, where it used to be true on level alone.
  A **contract** hero (it IS the enemy you beat) arrives with its Evolution already
  chosen, every schedule entry below its level taken, and a kit the game picked. A **Guild hire**
  arrives unevolved, and **its kit filled to `MOVE_CAP` from the entries its level reached that
  would have landed as receipts** (2026-10-12, per user direction — a hire met the act's Guardian
  holding two moves; `guildRecruit.ts withReceipts`); an entry that would ask (replace-or-decline)
  stays owed and is worked off one a fight. You save the walk on a contract, and in exchange you
  authored none of it.
  **RAW is unbuilt, not hollow** — a hire still gets the growth its levels earned, or it would be
  ~120 points behind a roster hero of the same level and simply a waste of gold.
  A hire arrives **one act behind**, `guildHallLevel` DERIVED from the level curve
  (`GUILD_HALL_ACT_LAG`, `src/run/difficulty.ts`) rather than authored beside it — that fixed
  act-sized gap IS the decaying runway, worth most early when one act is most of the run.
  **One currency for both routes** (2026-10-05, per user direction, `docs/run-loop.md` "Contracts"):
  a claim and a hire each spend ONE Recruit Contract, and gold never buys a hero — it buys a
  contract, at a price that rises with every one bought this run (40 +20). The run opens with one;
  the rest come from a `contractReward` seat in the reward rows, a won Elite (50%, paid before its
  claim) or the Tavern, never free at an act's end. The roster cap still prices a swap (gaining requires terminating; the terminated
  hero's gear is handed on since 2026-10-27). **A contract arrives
  ARMED** (2026-09-15, `docs/gear-absorption.md` §7): the piece the enemy fought in — rolled to fit
  it — is absorbed on the contract hero, the fifth finished axis against a hire's bare sockets.
  The LEVEL axis points the right way: a contract hero arrives at its NODE's enemy level
  (2026-09-15, `docs/enemy-levels.md` §4 — the Skirmish's is the player's par, 5/10/15/20/25,
  the Elite's a step over) against a hire's 5/9/15/20, so an Elite's contract outranks a hire
  and a Skirmish's never trails one — **except in Act 1** (2026-10-12, per user direction): Act 1
  has no act behind it, so its hire is a FIGHT behind (`GUILD_HALL_FIRST_ACT_FIGHTS`, level 5) and
  outranks the Act 1 contracts at 3/4. `test/recruitment.test.ts` carries the assertion that
  catches it inverting again, and pins the exception.
- **Roster hard cap = 6, and EVERY fight fields the whole roster** (2026-09-17, per user
  direction, FOR PLAYTEST — `STANDARD_SQUAD_SIZE` = `ROSTER_CAP`, `src/run/squad.ts`; it was
  bring-6-pick-4). There is no pick, only **leads**: against a fully scouted
  AI party the pick was a chart lookup with a hidden answer key, and roster-wide levelling had
  already made rotation free. **The leads are chosen IN the fight** (2026-09-28, per user
  direction, replacing the pre-fight lead-order screen): the enemy's two take the field first,
  then the player picks two from the whole roster — HP and a matchup arrow per enemy lead on
  every cell — and the fight goes straight on (`openingSquad`, `placeLeads`, `LeadPickPanel`). Lock-in derives from the side's size (`lockInThreshold`, half,
  floor 2), so six locks at **3**. Named costs, all open for playtest: Wounds lose the sideboard faucet (Rest, the
  mend and a contract carry it); the finale's squad size is no longer special. 6v4 is a player
  buff to be measured and absorbed by `ACT_LEVEL_ADJUST`, not by a bigger enemy party
  (`docs/combat.md` "The fielded roster"). Gaining a hero
  requires **terminating** an existing one. Its equipment is handed on through the who-screen.
  **There is no companion** (deleted 2026-11-09, per user direction, `docs/companion-call.md`). There
  is no exception to the cap, and the Act 1 Skirmish is 2v2.
- **Items are uncategorised, and ABSORBED** (2026-09-06 for the first half, replacing the
  weapon/armor/accessory split, which playtested as fiddly and unintuitive; 2026-09-15 for the
  second, `docs/gear-absorption.md`, per user direction). Any item goes in any socket; **every
  hero has `BASE_ITEM_SLOTS` = 3 = `MAX_ITEM_SLOTS`**, no per-hero dial and nothing that grants
  more (the Forge and `bonusItemSlots` are deleted). **An item is given to a hero the moment it
  is received and never comes off** — the who-screen (`ItemWhoScreen`) is the one screen gear
  ever gets, with take / merge / sell as its verbs; there is no bag, no swap, no move, no later
  sale. **One named exception, 2026-10-27, per user direction** (`docs/gear-absorption.md` §2b):
  on the map's Roster screen a piece can be moved socket to socket between heroes, merging into
  its family or trading places, and a dismissed hero's gear is handed on through the who-screen.
  **A full hero may overwrite a socket** (2026-10-15, per
  user direction, `docs/gear-absorption.md`): **Replace** on the who-screen and the Gear counter,
  the lost piece named on the confirm and destroyed for nothing — it never moves, so nothing cascades. Permanence is what makes an item matter; supply is
  the balance number. **No hero holds two of one family**: the second one MERGES (`mergeIntoHeld`
  — a tier above the higher of the two, the held enchant surviving, the act window not
  consulted; Mythic and a Unique cannot). Capacity is decided in one place, `itemSlotsFor`.
  **Relics are the team-wide axis** — a separate axis, not items.
- **The relic catalog is ONE closed family of flat stats: the Guardian's Banners** (2026-09-07,
  replacing a ~50-relic random pool and the `relicReward` Shrine node, both deleted). Playtest
  found the pool collapsed into two buckets — a bigger stat grant, or a passive that was
  unanswerable applied to all four heroes at once — so the interesting grants live per-hero: on
  equipment and the Boon node. Nothing team-wide grants a passive or an Elemental Force, and a
  Banner is the ONLY team-wide grant of any kind.
- **The Tutor: one guaranteed seat, in act 4** (2026-09-07; reshaped 2026-09-13 per user
  direction; act 5's seat went with the fifth act, 2026-10-02). `tutorReward` is **the Mentor's beat at the Late band**: pick a hero, and
  one **Late-tier move is ROLLED** from its pool — un-gated by level, taking no schedule entry,
  spent by being made (`tierMovePool`, `src/run/tutor.ts`; the Mentor is the same function at
  Mid). A guaranteed Late move, ahead of the band or beside it. It was a curated pick of ANY move
  off the pool — the run's strongest reward and its longest screen. **The seat is the forced
  spliced row** since 2026-09-15 (`docs/gear-absorption.md` §4): it used to sit inside a
  pick-1-of-3 reward row, priced by what it displaced, and moved to the row the Forge vacated.
  `docs/run-loop.md` "The Tutor".
- **Boons: the `passiveReward` node grants ONE hero a passive** (2026-09-07), the salvage of the
  passive relics — same effects, hero-scoped, so the scope that broke them is gone. 1-of-3 then
  pick a hero, via `grantEventPassive`; it stacks. The pool is every equipment/event passive plus
  **one type-locked +20% damage passive per type** (Ancient excluded), and a type one is offered
  **only when a roster hero fields that type** — likewise the three Charge refills (Riposte, Grim
  Resolve, Deep Breath, `docs/charges.md`), only when a roster hero holds a move they refill — the filter is what keeps it from ever being a
  dead card. Evolution passives, Classes and the new innate cards are excluded: all three are
  somebody's identity already (an innate that IS an equipment card stays, as that card).
  `src/run/boons.ts`, `docs/run-loop.md` "Boons".
- **There is no per-hero stat-investment currency** — with ONE authored exception since
  2026-09-13, per user direction: **the Mana Well** node (`manaWellReward`, `ManaWellScreen`,
  `grantManaWell`), pick a hero for +40 max Mana and +5 MP Regen (2026-09-28; it was +30 Mana and
  never taken) — the map's one per-hero regen. Allowed because a pool is different in kind from
  the numbers the rule was written against: it is the stat a whole tier of moves is priced in, so
  +40 Mana is a Late cast a fight, visibly, where +10 Attack never was. It is an exception for
  mana alone; a Vitality shrine does not get to ride on it (`docs/run-loop.md` "The Mana Well").
  **A second named exception, 2026-09-17, per user direction: the Ley Line** (`leyLineReward`,
  `grantLeyLine`, `LEY_LINE_FORCE` = 10) — pick a hero for +10 Elemental Force at its innate
  primary, for the run, held on `RosterEntry.bonusStatusGrants` and summed with its gear's at
  fight build. Allowed because Force is not a stat: a typed BasePower term paid per hit, per
  target, only on the hero's own element, so it is read on every hit rather than on a sheet.
  Its sibling **the Forge** (`forgeReward`, `forgeItem`) lifts and binds free,
  once (2026-09-24, per user direction — the lift alone read as a trap pick) — one worn piece a
  tier up (`liftTarget`, so the act window still caps it) and bound to an element
  the player picks — and needs no exception; since the Smithy's deletion (2026-11-09) it is the only lift and binding. Together they hold map seats (25 each), which
  took the Scroll Cache from 59% of reward rows to 48% without its weight flowing into Equipment
  (`docs/run-loop.md` "The Forge and the Ley Line"); **the Cache's weight then came down 46 → 20**
  (same day, per user direction — two Caches an act was 47% of acts and, with the Scribe's 2, an
  Act 1 Evolution the default; at 20 it is one act in six, and an act holds one 60% of the time).
  Neither extends to a third.
  Gems were deleted whole on 2026-09-10
  (Growth Overhaul phase 1), and with them the `gemReward` Gem Cache and the two stat shrines
  (`hpBoostReward` Vitality, `manaBoostReward` Mana Well) — the reward pool's 40 freed weight
  went to the Boon and the purse. They failed against the rule the overhaul reduces to,
  **a bare number never gets a screen, and a screen never buys a bare number**: free
  re-allocation made the decision admin rather than strategy, "+5 Attack" never became a story
  the way a learned move does, and a run earned ~40 Gems against a roster capacity of 120, so
  the caps could not bind. ~200 stat points a run at roughly ten times the attention cost per
  point of one late Legendary. Stats become automatic and per-level in phase 3; until then the
  roster is that much lighter, and re-fitting the curve is phase 6's job, not a bug
  (`docs/growth-overhaul.md` §1, §7).
- **Item rarity is a point budget, spent exactly** (2026-08-30; rebased 2026-09-06): Common 30 /
  Rare 50 / Epic 70 / Legendary 90 / Mythic 110, paid in stats, Elemental Force magnitude, or
  granted passives (`RARITY_BUDGET`, `src/run/equipment.ts`; enforced by `test/equipment.test.ts`).
  Not every stat costs 1 — a point buys 3 HP (`HP_PER_POINT`, the measured break-even), MP Regen is
  3× (`STAT_POINT_VALUE`); Force is 2 a magnitude.
  **A Mythic must spend at least `EFFECT_FLOOR` = 20 points on effects** — a passive or a Force,
  never stats alone; flat rather than a share (2026-09-07), since 20 is exactly one Awakening.
  **A family Awakens at Mythic only** (2026-10-15, per user direction, `docs/equipment.md`; it was
  Epic up): an Awakening on every Epic gave most heroes several item passives by a run's end, so
  Epic and Legendary are plain stats (70 / 90) and the passive is what makes a Mythic.
  **Drop odds scale by act**: Legendary/Mythic cannot appear in Act 1, Common cannot appear
  in Act 5, elites roll one tier ahead (`rarityWeightsFor`, `docs/progression.md`).
  **Drop odds by node** (2026-09-15, measured, `docs/gear-absorption.md` §5): the opener always,
  the Skirmish 0.6, the Elite and the Guardian always — the opener's guaranteed item is the early
  game's power and every table without it lost the Act 1–2 wall by six to eight points.

### Mana & tempo
- Regenerating Mana with two stats: **pool size** and **per-turn MP Regen** (always written "MP Regen" — the bare word collided with the HoT status, now **Renew**).
- **Mana can exceed the pool** (2026-08-30, Arcane): a mana GRANT (`MoveDefinition
  .manaGrant`) overflows, and the overflow is uncapped, never clawed back by regen or
  Rest, and survives switching. It ends only by being spent or at the next map node
  (`docs/mana.md` "Overflow"). Every reader of `currentMana` must handle `> maxMana`.
- **Bench heroes regen mana** — this is the resource-cycling engine that makes switching
  productive.
- **Lock-in rule:** voluntary switching is disabled once **half a side is KO'd** — `ceil(size/2)`,
  floor 2 (`lockInThreshold`): 3 of the six a full roster fields, 2 of anything smaller (forced
  replacement of a downed hero still happens). This flips a fight from a cycling game into a
  grind — an intentional phase transition. **The one per-hero lock beside it is Ironbound**
  (2026-09-20, the Burden): both are read through `canSwitchOut`, never separately.
- **Rest** is a required choice when a hero does not have enough mana for any of their abilities.
  Recovers all mana, but skips the turn.
- **Mana tuning invariant:** *mana investment must pay out later than the point at which a weak
  team dies.* Keep this true when tuning any mana node or regen value.
- **The Inkmaster — the upper bracket on the invariant above** (2026-12-02, per user direction,
  `docs/spark.md` §3, `src/engine/combat/inkmaster.ts`; it replaced the Pact Clock, deleted). It
  presses the AI's side (both sides between two players) at the round's end, with no passive
  reaction pass: once that side is down to its last hero, a reinforcement — the Location's Doodles,
  +3/+6/+9 levels, worth nothing — enters every **3** rounds on a countdown that never resets (normal
  fights; a Guardian takes none); from round **20** of a phase every hero of it on the field is
  inked ATK▲ INT▲ a round; and at round **40** of a phase the fight is closed on VGC's game-timer
  rule — more heroes standing, then the higher share of HP, then the side it presses. The 40 and
  the tiebreak are first-pass, flagged for the designer.

### Consumables
- **There are none** (2026-11-30, per user direction, `docs/seats-and-copies.md` §5): active items
  aren't fun. The potions, the purse, the Bag and every flask faucet are deleted; nothing is a free
  action in the command phase. Their rescue lives in seats as triggers — **Heart Locket** (Rally:
  once a fight, under half HP, heal a fifth) and **Moon Locket** (Moonrise: once a fight, entering
  or ending a round under a quarter of the pool, regain 40%), Rare, in the drop pool. A downed hero
  still enters a fight fallen (`Squad.downIds`, `enteredDown`), drawn down at the lead pick.

### Architecture
- **All acquirable content — heroes, moves, abilities, relics, equipment — is pure data**
  referencing a shared engine vocabulary. No bespoke per-content logic. This is what makes the
  game maintainable and moddable; protect it.
- **Foundational contracts** the engine exposes: (1) effect primitives (atomic verbs),
  (2) trigger hooks (timing points), (3) status effects as their own content type, (4) the
  targeting model, (5) content schemas for all five content types. A 6th — **condition
  vocabulary** — is now implemented (`docs/conditions.md`, `src/engine/combat/statusEngine.ts`);
  see open questions for what's still pending designer confirmation.
- **Equipment and relics use the same hook-and-condition system as abilities**, unifying all
  five content types under one effect engine.
- **Resolution and presentation are separate layers.** The engine resolves a turn into an
  **ordered stream of discrete events** (act, damage, heal, faint, buff, …). The view layer
  *subscribes* to that stream and animates it. **Never bake timing, animation, or sound into the
  engine.** This separation is what lets "game feel" (juice, art, audio) be added and tuned
  forever without touching locked mechanics — proven by the two prototypes.

---

## Resolved design questions (2026-08-15 designer sign-off)

Decided; provisional/placeholder values in code are being promoted to locked as the
touching work happens. See the linked doc section for the decision, rationale, and
what's still unimplemented:

- Stat mods on switch: **persist** (`docs/combat.md`).
- Damage-modifier stacking: **multiplicative** (`docs/combat.md`).
- Turn vs round: the proposed model is now locked as-is (`docs/combat.md`).
- Crit source: **loadout/equipment layer**, not a base stat (`docs/combat.md`).
- Type-chart floor: **soft 0.25×, no hard immunities** (`docs/types-and-heroes.md`).
- Per-run reset vs meta-progression: **light meta-progression** — run state fully
  resets, permanent unlocks persist (`docs/progression.md`).
- Mana resource model/regen/starting state: **per-hero pool, regen every round for
  active + bench, full starting pool** (`docs/mana.md`; the pool CARRIES between an act's fights since 2026-11-24).
- Five "50/50" heroes: general shape decided — **mono base, second type via an
  Evolution type-graft path** (`docs/progression.md` "Type-graft paths"), not
  inherent duals. Of the prototype's five, only Solace is in the roster (mono-Light); the
  other four are not authored, and any that is gets its type with the designer
  (`docs/types-and-heroes.md`).
- Run structure (2026-08-16 sign-off, multi-act extension 2026-08-17): **a Slay the
  Spire-style branching map** — a uniform per-act shape of forced Fight → pick 1 of 3
  reward → **the spliced seat** (Mentor in acts 1–3, Tutor in act 4) → pick 1 of 3
  reward → the Lapidary → pick 1 of 2 (**Elite or Skirmish** since
  2026-09-13, both recruitable, each tile's tap card previewing the enemy typing it fields against the roster (2026-10-16) from a draw
  seeded off the map so the preview IS the fight, and the two guaranteed to differ in a type —
  `src/run/encounters.ts`; it was Elite or Battle) → **the Academy** (2026-10-09) → pick 1 of 3
  reward → the funnel → an end-of-act **Guardian** boss fight, no path ever skipping a
  fight, and no path ever losing a choice (`docs/run-loop.md`). **FIVE fights an act since 2026-11-24** (per user direction, `docs/run-loop.md` "Five fights an act"): three short hallway fights (two bare spawn of the act's tier), the fork and the Guardian, `ENCOUNTER_XP_BY_ACT` 100 / 360 / 770 / 1200 so par steps a level a fight. **Three fights an act since
  2026-09-14** (per user direction): the un-forked Skirmish row between the opener and the
  fork came out to shorten the run without cutting a Location — it was the fight the sim
  measured as costing time and nothing else — the reward rows stayed at three, the act's XP
  was re-sized ×1.25 so par still lands 8/14/19/24/28, and Act 5's seat became a forced
  Tutor (its in-row seat stays in act 4 only). Measured: Reader 92 → 77 min, Auto 63 → 53,
  Act 1 clear 51 → 65% (`run-loop.md` "Three fights an act"). **2026-09-08:** a third
  reward row was added and the funnel became a **pick 1 of 2 from act 3** — Guild Hall or
  **Blacksmith** (item slots, the Anvil, the Enchanter). **Reversed 2026-09-15**
  (`docs/gear-absorption.md` §6): the Blacksmith is deleted, the funnel is **one forced Guild
  Hall every act**; nothing is sold. **The hall is three counters since 2026-10-08** (per user
  direction, `docs/run-loop.md` §1): **Tavern** (hires, and a bar with the Contract, the reroll
  and the mend), **Gems** (9: every stat once and two seconds) and
  **Gear** (6 pieces on the act's standard curve, at `shopItemPrice`). The Gem and Gear counters
  show the whole roster — pips, sockets — and a pick lands straight on the hero tapped, no
  who-screen. **The Smithy (Anvil, Enchanter) is DELETED with the Vigil** (2026-11-09, per user
  direction): the Forge node is the only lift and binding. Map tiles
  **dropped their labels** to pay for the extra row — glyph, silhouette and colour carry
  what the words did, a tile previews before it commits (below), and this supersedes the
  two-word Monsters/Skirmish vocabulary below. **Labels came back 2026-10-02** (per user
  direction — the map had become a scene of one row, so the space was free again): one short word
  under every tile (`NODE_LABELS`, `mapNodes.ts` — Fight, Elite, Scrolls, Items, Guardian…).
  **A tile's first tap PREVIEWS it** (2026-10-13, per user direction, replacing the long press):
  the tile lit and the rest of the row half-lit, its rewards as loot on a card centred above the
  row, a plate that goes between the row and the footer, whose chips wear the node's mark; a
  second tap on the lit tile also goes, a tap on another switches, a tap on the dark closes it.
  **The doors are the exception** — the Guardian's gate, the Titan's and the Titanspawn fights
  enter on one tap, each alone in its row. The rail carries the stops left before the Guardian as
  one figure against its mark. **2026-08-29:** the boss was
  renamed Ancient → **Guardian**; "Ancient" is reserved for something later in a run and
  is otherwise only the locked TYPE, which is untouched. The map's encounter labels are
  now a two-word vocabulary — **Monsters** (not recruitable: `fight`, `battle`) and
  **Skirmish** (recruitable: `skirmish`, `elite`) — with difficulty carried by colour and
  glyph instead of by a third and fourth word. Node type *ids* are unchanged.
  **2026-09-08:** the reward row feeding Elite-or-Battle **fully connects** again,
  reverting the 2026-08-26 steering (left→Elite, right→Battle, middle→both). Steering
  priced the choice rather than removing it, and read correctly while the whole act was
  on screen to be read; it does not survive the map becoming a scene, where a reward two
  rows back quietly closing an encounter is a rule held in the head rather than seen. The
  lead-on markers came off that row with it, being derived. **5 acts of that shape,
  then a finale act** (2026-09-05, `docs/lore.md` + `run-loop.md` §4; **the finale act is
  ONE fight since 2026-09-18, `docs/titan-eyes.md` §10; the Vigil before it DELETED 2026-11-09, per user
  direction, so Act 4's seal leads through the Pact Seal and the Threshold's arrival straight to the
  Herald** — the Herald leading one Late
  Titanspawn per broken seal, **the Herald alone holding one item since 2026-12-01** (`docs/active-items.md` phase 5), **warded while any of its company stands** (`wardedWhileCompanyStands`,
  bench included, so it falls last), then two mono-Ancient Eyes whose Gaze marks a hero Beheld
  and whose Regard can only be aimed at one — a `reserves` PHASE that enters once the Herald's
  is down, the Pact Clock counting from the phase, the phase-2 wide pair cut and **nothing given
  back at the boundary** (a mid-fight revive was tried and dropped the same day — knockouts
  carrying across phases were the wall, so the Herald's Oblivion 120 → 90 and Erode −15, the
  Eyes' HP ×1.5 and Int −20 pay for it instead); the Eyes set **Withering Gaze** (5% of max HP a
  round off every non-Ancient active, re-set every third round, answered only by a field of the
  player's own; `WITHERING_GAZE_FRACTION` is the dial); and a champion's hall after; **framed by three
  cinematic beats** — the Herald announced before the fight, the Titan rising OVER the fight as
  the Herald falls, and the collapse and re-binding under the title's seal when the Eyes close), are
  chained per run (`RunState.actNumber`, `TOTAL_ACTS`), each with a fresh map generated
  once the previous act's Guardian falls. **No contract is granted at an act's end since
  2026-10-05** (`docs/run-loop.md` "Contracts"): Recruit Contracts come from the run's
  opening one, the `contractReward` reward seat and the Tavern. Beating an act's Guardian also grants **the Guardian's
  Banner** (2026-08-30; reshaped 2026-09-07; **three since 2026-09-14**, per user direction): a
  fixed, never-rolled **1-of-3** team-wide relic, one per CONCEPT — Warcry (offense: +30 Atk,
  +30 Int, +10 Speed), Bulwark (defense: +15 Def, +15 Wis, +5 MP Regen), Wellspring (staying power:
  +50 HP, +25 Mana, +5 MP Regen) — stackable across the five acts and displayed folded ("Banner of the Bulwark
  +2"), so a run's picks read as a team shape. The Warcry carries two stats because a hero
  swings with one or the other. **Reshaped 2026-09-28, per user direction**: the Wellspring
  carried HP, pool AND regen and was the take every run in play (regen doubling off a flat 10 is
  what "cast forever" was), so its regen was halved to +5 and a matching +5 put on the Bulwark — regen
  is the one stat two Banners carry. The sim prices a point of Def/Wis at ~6× a point of Atk/Int, which is why the Warcry's
  figures run larger. It was five, one per STAT, and **Swiftness was deleted** — Speed pays only
  at a threshold and a flat team-wide grant of it measured dead; **a Speed RIDER on the Warcry
  reverses that on purpose** (2026-09-28) — watch whether it pays (`docs/run-loop.md`
  "The Guardian's Banner"). **Enemies are LEVELLED, not stepped** (2026-09-15, per user
  direction, `docs/enemy-levels.md`, replacing the two-track act-step curve, the Elite's and
  Guardian's node-kind stat bonuses and the champion multiplier, all deleted): an enemy's ONE
  stat axis is its level, rolled through its growth grades from 1 exactly as a Guild hire's is —
  hero-pool enemy, Titanspawn and champion alike — and **shown** on the scouted chips, the node
  dossier and both sides' fight nameplates. The level is set **per node** off the player's PAR
  entering it plus a kind offset (`ENEMY_LEVEL_OFFSET`, `enemyLevelFor`,
  `src/run/difficulty.ts`): opener −3, **a hero fight −2, the Guardian's escorts −1** with the
  champion `CHAMPION_LEVEL_BONUS` = 2 over them, so **the Guardian is the act's peak** (2026-12-01,
  per user direction: three hero fights at par an act were the wall and the Guardian won 97–100%);
  **plus the act's own term** (`ACT_LEVEL_ADJUST`: Acts 3 and 4 +2, Act 1's −2 off 2026-12-01), the
  fine dial that shapes the run where the kind offsets shape a row.
  Mastery still reads off the act. **A champion is FRONT-LOADED**: `CHAMPION_GRADES`, all E,
  because on hero grades the Act 2 Guardian measured 67% cleared. **Per act at Base** (2026-09-30, per user direction — the Act 1 Guardian was the longest
  boss, the Act 5 one could be one-shot): **the champion and the RIVAL, the Inkmaster's apprentice in the Location's type that covers it, lead together from
  round one, nobody benched** (2026-12-15, per user direction, `docs/guardian-pairs.md`, replacing
  the escorts and the benched champion of 2026-10-16); the champion grows on **D in Act 4 and C in Act 5**
  (`CHAMPION_GRADE_BY_ACT`, `src/run/difficulty.ts`). **Enemy gear from Act 3**
  (2026-10-05; **reversed 2026-12-01**, `docs/active-items.md` phase 5: only a Guardian from Act 2 and
  the Herald hold an item, an active the AI fires when full) on the node's own rarity curve,
  stripped on a contract claim — level alone cannot track a player stacking Banners and
  late-window gear, and gear is the seam passives will share. Measured (sim pass 9): full-clear
  42.4% against the step curve's 43.6%, acts 79 / 79 / 98 / 76 / 92 against 85 / 85 / 96 / 76 /
  82 — Act 1 and Act 5 are the two dials named for playtest. Every number here is a first-pass
  figure; only the shape is decided. **An enemy's kit walks its bands** (2026-10-05): at `MOVE_CAP`
  an offer replaces the oldest move a band below it, never the starting attack, signature or
  Evolution move — it used to stop at four Early moves. With the gear and Act 4 term beside it,
  measured: full-clear 90.8 → 88.7% skilled / 49.3 → 45.3% chart, Acts 3–4 fights ending 5–9
  points of HP lower; the finale untouched. **HP persists across an act's
  nodes — Wounds — and so did mana from 2026-11-24 until 2026-12-09** (`RosterEntry.manaSpent`, per user direction, `docs/mana.md` "Carried between fights") (2026-09-15, per user direction, FOR PLAYTEST;
  `src/run/wounds.ts`, `docs/run-loop.md` "Wounds"). A fight writes the fielded heroes'
  missing HP onto `RosterEntry.wounds`, and **a knockout PERSISTS** (2026-09-17, per user
  direction — the counterweight to every fight fielding the whole roster): a KO'd hero is
  `RosterEntry.down`, is not fielded (`standingRoster`, `pickSquad`), and stands up only at
  the **Rest** seat, the Guild Hall's **mend** (whole roster, the downed included, **priced by
  what is missing** since 2026-09-18 per user direction — `mendPrice`, `MEND_PRICE_PER_HERO` = 15
  a hero's worth of missing HP, a downed hero a whole one, floor 5, so six at half is 45 where
  the flat price was 40 and a scratch costs a scratch), or the act's end — the one free
  mend, everyone whole (the Revive, a fourth faucet, was deleted 2026-10-15). The 25% walk floor this replaces was the guard against the 2026-08-16
  reversal, where raw persistence bricked a KO'd hero for the run with no way back; the
  faucets are now the way back, and a KO is meant to cost the rest of the act. `down` is a flag,
  not `wounds >= max`, so a growth roll cannot stand a hero up.
  Mana carries and refills at the same three mends; the enemy curve is untouched until it has been played. Relics are **stat-only**, by
  design rather than by deferral (see the relic-catalog invariant above).
- The first run on an account (2026-09-24, per user direction, replacing the scripted
  Valor-narrated Act 1 of 2026-09-05, deleted whole): **an ordinary run, nothing staged** —
  no forced pact, no curated map or fights. It adds information only: a **lore card** (four
  lines, one a tap, ahead of the first draft) and **three first-time tips**, **once per account**
  (`Profile.seenTipIds`) — the first fight, the first fight with a bench, the first item
  (2026-10-13, per user direction, cut from 27: everything else is the screen's job, and the
  rules in full are the Reference's **How to Play**). Tips are video-game information, never a hero speaking and never
  "we". Content `src/data/tips.ts`, mechanism `src/run/tips.ts`, reset from the Dev menu
  (`docs/tutorial.md`). **Superseded 2026-10-17/18 by Stories** (`docs/stories.md`, per user direction):
  the first press plays A Tale of Valor's prologue, which carries the fall; the lore card no longer
  plays ahead of the first draft. The three tips stand. **A Tale of Valor is DELETED 2026-10-24**
  (`docs/the-sky.md`): First Light's lessons teach on its machinery, and nothing plays the fall or the lore card now.
  **First Light is REPLACED 2026-11-13 by the tutorial** (`docs/the-tutorial.md`, per user direction): one
  scripted 4v6 fight, a road of Recruit, Rest and an open fight, 100 Stardust and one forced Starfall; the
  Ascent is deleted, and nothing teaches after it.
- Field Effects (2026-08-21 sign-off): resolves the former "weather subsystem" open
  question — Field Effects **is** that subsystem, generalized. A single global
  battlefield state (only one active at a time), settable by a move or a passive
  (relic/ability), lasting a flat **5 rounds** regardless of which effect; re-applying
  the active effect is a no-op, a different one overrides it and restarts the clock.
  Data-driven (`FieldEffectDefinition`, `docs/field-effects.md`); first content is
  **Magical Surge** (Arcane, displayed as "Surging Magic" until 2026-08-30 — id
  unchanged), doubling every hero's MP Regen while active.
  **A field is set three ways, and every field has all three** (2026-09-15, per user direction,
  after nine hours of play saw no field but Scorched Land and the sim put every setter at 0.35% of
  casts — `docs/field-effects.md` "Why four of five never appeared"): a **Herald** passive in the
  Boon pool (`heraldOf*`, SwitchedIn → setFieldEffect, type-gated on the flavour type, never
  once-per-fight, so a pivot re-sets a lapsed field and the locked no-refresh rule bounds it — the
  Drizzle shape, a field that costs no turn), an **Early rider** that does its type's job and sets
  the field on the way past (Sow, Hallow, Distort, Mana Font), and a **reader** whose power doubles
  under it (Flare Up, Resonant Bolt, Hindsight, Sunlance, Verdant Lash beside Smite and Overload),
  always pooled beside a setter. The spawn kits carry riders and readers, so the enemy side sets
  fields and "no owner" is counterplay. **Sanctuary keeps +1 heal priority and also heals ×1.5**
  (`healMultiplier`, a heal-pipeline term, never Wisdom). Verdant Earth was reworked 2026-09-28: Renew ×2,
  overheal to Shield (`docs/blessings-and-statuses.md` §5). The type-restricted damage term stays deferred. Measured: sets 14.0 →
  20.6 per 1000 player turns across the two phases, a field up at 14.7% of round ends,
  full-clear unmoved.

## Open questions — DO NOT silently resolve

Each has a *provisional* value baked into the prototypes for playability. Treat those as
placeholders, not decisions. Flag before hardening any of these:

- **Team archetypes are intentionally deferred** — they must *emerge* from movepool, ability,
  equipment, and relic design. Do not pre-specify archetypes.
- **Field Effects beyond mpRegenMultiplier:** a type-restricted damage-pipeline
  modifier ("certain type of moves") is named in the original ask but deliberately not
  yet wired into any engine module — see `docs/field-effects.md`.

---

## Prototype status

Two React single-file prototypes are the reference implementation of the combat loop. They are
**vertical slices, not the target architecture** — the engine here is inlined, not yet the pure
data + contracts model above. Port their *behavior*, not their structure.

- `prototypes/combat-prototype.jsx` — the mechanical slice: exact damage formula, 15-type chart,
  command-then-resolve, priority brackets, mana + bench regen, switching + lock-in, 8 heroes.
- `prototypes/combat-prototype-feel.jsx` — the same engine plus the **presentation layer**
  (sequenced resolution, HP-drain timing, floating numbers, particles, hitstop, screen shake,
  procedural Web Audio). This is the model for the engine→event-stream→view separation.

The 8 prototype heroes and the type chart are provisional content for testing the loop, not the
authored roster.

---

## Repo map (target)

- `CLAUDE.md` — this file. Keep it lean (<200 lines); adherence drops past that.
- `/docs/` — the deeper design modules (generate next): `combat.md`, `types-and-heroes.md`,
  `progression.md`, `mana.md`, `architecture.md`, `field-effects.md`, `run-loop.md`,
  `locations.md`, `events.md`, `lore.md`, `tutorial.md`, `visual-language.md` (presentation only). Reference from here; don't inline them.
  **`authoring-moves.md` is a runbook, not a design module** — read it before implementing
  a designed slate of moves for a type (all fifteen are authored as of 2026-09-17, Ancient
  last and enemy-only; Fire and Water are the worked examples, and §10 carries every hand-off).
  **`growth-overhaul.md` is built in full** — the replacement for levelling, movepool gating
  and Evolutions. Its §8 carries what each phase measured.
- `/prototypes/` — the two slices above, as behavioral reference.
- `/src/engine/` — the pure resolution engine + the six contracts.
- `/src/content/` — heroes, moves, abilities, relics, equipment as pure data.
- `/src/view/` — presentation layer; subscribes to the engine's event stream.

Build order: prove the six contracts + event stream in a thin TypeScript engine, port one
prototype exchange onto it end-to-end, *then* author the full roster as data.

---

## How to work in this repo

- Present tensions and second-order questions, not just answers. When a decision spawns a new
  question, name it.
- Don't re-litigate solved problems or over-elaborate on locked systems.
- Prefer deferring an open question explicitly over forcing premature closure.
- Anchor proposals in the reference games (Pokémon VGC, Guildrun, Monster Sanctuary, Into the
  Breach for feel) rather than rebuilding from first principles.
- Content is data. If a change wants bespoke logic in a content file, that's a smell — extend the
  engine vocabulary instead.
- **View layer, two standing rules** (both stated in `src/app/styles.css` and `overlayHost.ts`,
  both easy to break and hard to spot): nothing is selectable — never add
  `user-select`/`touch-callout`/`tap-highlight` to a component, the global `:root` block covers
  everything and `.selectable` is the only opt-in; and never `createPortal(…, document.body)` —
  use `overlayHost()`, since body sits outside the transform-scaled design canvas.
