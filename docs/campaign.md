# The campaign

Direction set 2026-12-15 to 2026-12-17, per user direction. **Phases 1, 3 and 4 are built, and phases 2 and 5 are partly built (§12).** Until a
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

### 4a. The type pass (2026-12-23, per user direction)

All 92 heroes were read against the wheel: sprite, innate, signature and board. Everything has to make
sense at a glance, and every element keeps one rescue spot a hero.

**Three heroes changed element** (BUILT):

| Hero | Move | Forms | What changed with it |
|---|---|---|---|
| Nimbus | Arcane → Water | Anvilhead Water/Arcane, Sunshower Water/Light | Opens on Splash and Rainfall. **First Drops** (was Anvil Cloud): the first hit it takes each fight sets Downpour; mastered, both foes are Frozen too. Cloudburst Freezes instead of writing a Rune. |
| Petra | Nature → Fire | Magma Fire, Runestone Fire/Arcane | Opens on Ember and Toughen Up. **Tempered** (was Fault Line): her Fire hits pay Shield 10, mastered 30. Upheaval is Fire. |
| Scree | Nature → Basic | Tor Basic/Nature, Ironscale Basic/Steel | Opens on Scale Rake, Body Blow's Basic twin. Rollout is Basic. |

- **The rescue spots moved with them** (§16b): one Storm Coast spot from Arcane to Water, the Ember Savanna's two
  Nature spots to Fire and Basic. The Savanna frees no Nature hero now.
- **Not measured.** Cloudburst's Freeze on both foes and Petra's board are first passes.

**Four heroes were redrawn in place** (BUILT, picks per user direction), idle, attack and hurt frames for each and
for all three looks. Elements, stats, kits and ids are unchanged, so saves hold; only names and pictures moved.

| Was | Now | Forms | Innate | Signature |
|---|---|---|---|---|
| Raiju, a thunder weasel | **Presto**, a magician's hare in a top hat | Showstopper, Firecracker | Sleight of Paw (was Static Wake) | Abracadabra (was Relay Strike) |
| Drift, a jellyfish | **Nod**, a dream-eating tapir | Moontide, Dream Eater | Drowsy (was Nettle) | Sweet Dreams (was Stinging Bloom) |
| Squall, a ranger | **Quiver** (per user direction), a rune archer with a bow of light; its move of that name is now Trick Arrow | Runebow (was Windshear), Steelstring (was Turbine) | Retrieve, kept | Opening Volley (was Gale Volley) |
| Skyshear, an eagle | **Argus**, a white peacock with rune eyes | Hundred Eyes (was Stormeye), Frostfan (was Rimewing) | Watchful (was Stormveil) | Piercing Gaze (was Stoop) |

**No loose particles on a sprite** (per user direction): no sparkles, leaves, swirls or droplets floating around the
figure. An attack frame keeps only what it throws forward.

The new names are first passes. The shelved roguelike's Evolution paths keep their old names, because a path's id is
built from its name and saved forms are keyed on it. Drafts: `art/concepts/hero-redraws/`.

**Six kits rebuilt** (2026-12-23, per user direction, `docs/type-pass-kits.md`): Lucius, Sentinel, Kitsu, Ferra, Vex and Koan hold mostly their own element's moves; Hunger reads Shadow and Foxfire any hit.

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

**Decided (2026-12-17, per user direction): Fire grows from seven to ten** with three new heroes for the
holes it had (two physical heroes, five casters, nothing that walls or heals): **Kiln**, a clay kiln golem
(the wall); **Kettle**, a red panda tea-brewer (the healer); **Flicker**, an ember lynx (the fast striker).
Cracker, a firecracker monkey, was dropped for Flicker: PixelLab cannot hold a primate face at 48px.
Drafts: `art/concepts/fire-heroes/` (`kiln.png`, `kettle-mid.png`, `flicker.png`).

**Decided (2026-12-17, per user direction): the roster keeps its current art recipe.** Flatter recipes
were tried and each broke something; there is no roster-wide redraw. Kettle is drawn in the
"middle" recipe (20 colours, less fine detail), the one hero that came out best that way.

**Built (2026-12-17): Kiln, Kettle and Flicker are in the data**, with sprites and attack and hurt frames,
outside the base like every hero past it. Fire is ten.

| Hero | Line | Kit | Innate | Mastered | Signature (level) |
|---|---|---|---|---|---|
| Kiln | 240 / 70 / 110 / 20 / 60 / 20 / 30 | Singe, Provoke | Banked Coals: a foe that hits it with a physical move is Burned | both foes are Burned | Firing (20): physical 70, swung with Defense, Burns |
| Kettle | 200 / 25 / 55 / 50 / 105 / 60 / 55 | Ember, Steep | Afterglow: an ally it heals gains ATK ▲ INT ▲ | ▲▲ | High Tea (16): heals both allies, Renew |
| Flicker | 190 / 105 / 45 / 20 / 40 / 110 / 40 | Singe, Kindle | First Spark: its first attack of the fight goes at +1 priority | every entry | Wildfire Pounce (18): physical 75, +1 priority, Burns |

Steep is a new Fire heal, the only one: Early, single ally, 40 for 25 Mana. Kettle shares
Afterglow with the Boon pool. Every figure is a first pass, held for phase 3's levels and learnsets.

**Proposed:** **the Rival takes the starter that beats yours**, as Gary does.

**Decided (2026-12-18, per user direction): the starters are a lizard trio, Cinder, Riptide and Sprig**
(`STARTER_IDS`). A review of the elements found two of the old three came from folded types: Crag was
Stone and Rime Frost, so neither showed its element. Crag's rock and Unshakeable say nothing about
Nature's growth and poison. Cinder (a fire salamander) and Riptide (a water dragon) stay, and **Sprig**,
a new leaf gecko, is Nature's. The three also differ by role: fighter, support, caster.

| Hero | Line | Kit | Innate | Mastered | Signature (level) |
|---|---|---|---|---|---|
| Sprig | 200 / 25 / 50 / 90 / 65 / 60 / 60 | Seed Shot, Regrowth | Last Bloom: once a fight, under 50% HP, Nature Force 20 | Force 40 | Tailbloom (18): magical 60 on both foes, ×1.5 while it holds Renew |

Its kit is Nature's loop in two turns: Regrowth grants Renew, and Seed Shot hits twice as hard while the
user holds it. Forms: **Blossom** (Nature) and **Sunleaf** (Nature/Light); its third path is Thornback.
Art: `art/heroes/starters/sprig*.png`, `art/evolutions/sprig-*`. Rime and Crag stay ordinary heroes
and wander like any other. Every figure is a first pass.

**Riptide is a support starter.** Alone with the guide it takes the Foundry Guardian in 15.7 rounds on
average against 5.5 for Sprig. The opening always adds a regular, which brings it to 29–30 of 30, so it
stands; if it plays slow, raise its offensive line before touching its kit.
**Raised 2026-12-19, per user direction:** Intelligence 59 → 74, paid for with HP 210 → 195. Its Foundry boss
ran 12.5 rounds at 72 damage a round, against 7–8 rounds and 111 for the other two starters; with the
raise it measures 10.0 rounds and 88% a try (`scripts/sim/campaign.ts`, 300 walks).

**Cinder learns Sear at level 3** (2026-12-19, per user direction): Fire, physical, 30 power, 10 Mana, first
in its pool, so Kindle moves to 6 and Heavy Blow to 9. Singe was its one Fire attack on a 50 pool, about
two a fight; Sear is a cheap second hit that builds Kindling. With the neutral guide, Cinder's Forest
boss went 61 → 71% a try (`scripts/sim/campaign.ts`, 300 walks). It also joins Fire's enemy slate.

**The three share one innate rule** (2026-12-20, per user direction), the way Pokémon's starters share
Blaze, Torrent and Overgrow, so the pick is about element and personality and none is a trap: **once a
fight, falling under 50% HP gives the starter 20 Force of its element** — Last Ember (Fire), Last Wave
(Water), Last Bloom (Nature); mastered, the same at 40. Kindling, Drag and Taking Root and their mastered
cards are deleted. Sprig, whose only early Nature attack was Seed Shot, learns **Leaf Dart** at level 3
(2026-12-20, per user direction): Vine Lash's magical twin, Nature, 35 power, 20 Mana, 50% to
Poison (certain until 2026-12-23, `docs/playtest-audit.md` §6).

**Riptide's Tide Guard is the buff that carries it** (2026-12-31, per user direction). Riptide measured the weakest
starter at every level: a hit uses one hand, so a mixed attacker always carries idle points, and its growth
splits the same way. It stays the mixed one of the three. **Tide Guard is Shield 30 and ATK ▲ on both active
heroes, 20 Mana, 4 Charges** (it was Shield 20 for 15), **Ice Shard is its first buy** so the Attack it raises has a
physical attack to feed, and Siphon waits past the forms. Tested and passed over: more bulk (no effect), Either Hand on
the innate, a first attack that also shields, DEF ▲ or INT ▲ beside the Shield (both near 70% at level 5). In the
sim its team wins 57% at level 5 (was 50), 45 to 54% from level 20 (was 34 to 42), and its first chapter takes
3.2 tries (was 4.4); directional. **Pincer opens on Frost Armor** and finds Tide Guard on its first road in Refresh's place, since
it was already strong. **Refresh is still weak** and waits for a pass of its own.

**Fang's third move is Pounce, not Prowl** (same day, per user direction that Prowl was overcomplicated and never
clicked). Howl already raises ATK and SPD for both heroes; Pounce strikes first for 15 Mana. Prowl is off Fang's tree.
**Ursa drops it too** (same day, per user direction): it opens on Claw and Provoke, its old first buy, and buys Pounce
first, since a slow bear that heals on a knockout (Feast) wants a hit that lands before the target falls to someone
else. No hero starts with Prowl now; Kong, Presto and Flicker can still learn it.

How the rest of the roster joins is §16.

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
- **What a level pays:** stats, and moves off a learnset by level. **Tomes** crafted from essence
  teach moves outside it (§15). The signature stays a level learn. The **mastered innate** lands
  around level 70.
- **A duplicate hero becomes XP** for the one you hold.

**Decided (2026-12-17, per user direction): stat growth keeps the grades and shrinks the roll.** A
level pays 0.3 of the old roll's mean (`GROWTH_PER_LEVEL`): an S stat grows about half its levels,
sometimes by two points, and an F almost never. Level 100 stands about where level 30 stood, about
270 budget points against 264. The reason is the damage formula, which has no level term: damage
is BasePower × the stat ratio. Growing every stat together keeps the ratio, but HP growing about
3× would make a level-100 fight about three times as long. The 550 budget and `GRADE_BUDGET` = 28
stand unchanged. The cost is that most levels pay little, so a level-up is a quieter moment.

**Decided (2026-12-22, per user direction): a level-up is shown.** After a won fight, each hero who levelled
gets a spotlight of its own (`LevelSpotlight`): a beam in its element, the new level struck, each raised stat
chiming in, one hero a tap. A fed candy shows its gains in the pop. The rays every reward screen uses are
kept off it. Raised the same day: a level can roll nothing, and five levels apart is about 8% in a fight,
which reads as no gap at all.

**Decided (2026-12-22, per user direction): a level pays a fixed budget, and five levels apart is a hard fight.**
Level 20 against 25 should be winnable but very difficult: a gap you feel, never a wall. Every level pays
**10 points** (`FIGHTING_POINTS_PER_LEVEL`) across Attack, Defense, Intelligence, Wisdom and Speed, split by grade
weight (cost + 1), each stat landing on its share rounded up or down, so a level never pays fewer than 6.
Damage reads only the ratio of those stats, so they can grow fast without lengthening a fight between equals.
HP and Mana keep the slow 0.3 roll: HP is what a fight's length is made of, and move prices are fixed. Every
hero gets the same fighting points; grades decide where they go. A save grown under the old roll is re-rolled
from level 1 when read (`growthRule`).

Measured on each hero against itself five levels up (time to knock the other out): 25 over 20 is 1.5× (it was
1.15×), 10 over 5 is 1.8×, 55 over 50 is 1.3× and 100 over 95 is 1.2×, Pokémon's shape, where a gap shrinks as
levels rise. 15 points a level measured 1.7× at 20 and read as a wall. The open cost is **healing**: the heal
formula reads Wisdom against a fixed 50, so a 60-power heal goes from 28% of a median hero's HP to 42% at
level 30 and 62% at 100. **Kept as it is for now** (2026-12-22, per user direction), to be adjusted if it plays
too strong. **Doodles took a slight buff with it**: every chapter's body (`SPAWN_BODY_BY_ACT`) +0.05, about half
a level. At equal levels the change moved nothing for them; a party arriving over-levelled now feels it more.

**Decided (2026-12-17, per user direction): learnsets are derived from each hero's move pool**
(`src/run/learnset.ts`), with per-hero overrides to come from play:

- The kit is learned at level 1.
- The pool's Early moves are spread across levels 3–20, Mid across 22–45 and Late across 48–70,
  in pool order.
- The signature comes at its old level × 7/3, which is 33–56.
- A hero learns 14–28 moves, 22 on average.
- Nothing is learned past 70 yet. The post-game levels wait on the mastered innate and on tomes.

**Decided (2026-12-17, per user direction): XP scales with the level gap**, on the Gen 5 formula
above (`gapScaledXp`).

**Still proposed, not decided:** XP to the heroes who fought, deleting par, and duplicates as XP.
Until one is decided, the roguelike's roster-wide XP and par stand.

**Built (2026-12-17):**

- `MAX_LEVEL` = 100.
- The smaller roll.
- `gapScaledXp`.
- The learnset functions, with tests.

Nothing calls the learnset or the gap-scaled XP yet. The first caller is phase 4's dungeon. The
shelved roguelike keeps teaching moves through copies and ranks. Its levels now grow on the
smaller roll and stop far short of the cap, so its balance is off until it returns.

### 6a. Pay that keeps up with the level (DECIDED and BUILT 2026-12-30, per user direction)

A level costs about three times the square of the level, and a foe paid only in line with it, so a level took 7 even
fights at 20 and 22 at 60. A player doing the story once reached Runepeak (40) at 27 and the Library (63) at 34.

- **Past level 10 a foe pays with the square of its level** (`foeXp`, `XP_SQUARE_FROM` = 10, first-pass): a level now
  takes about four even fights against two foes, or under three against three, at any level. Nothing before 10 changed.
- **An ordinary fight has a third Doodle on the bench from act 3** (`THIRD_FOE_ACT`): Rank I from the book's fifth place,
  and every Rank II and III. All three stand at two thirds of their HP (`THIRD_FOE_HP`), which measured about as hard as two at full.
  Elites, rescues, Guardians and the opening are as they were. The third pays XP and no essence, so trees fill no faster.

Level held on arrival, by the road alone (no candy, no nests), against the level recommended there:

| | Quill's rematch (30) | Runepeak (40) | Library (63) |
|---|---|---|---|
| Story fights only | 23 → 30 | 27 → 36 | 34 → 52 |
| Every rank to there, once | 26–28 → 35 | 30–32 → 42 | 40–42 → 62 |
| Every rank, three times | 33 → 43 | 37 → 50 | 50 → 76 |

**Levels already mattered over a whole walk.** A fresh party beats a Guardian ten levels up, but one that has walked
there wounded does not: four levels under costs a walk 5 to 50 points of its clears, and eight under more. Guardians were therefore left alone.
**To watch:** a player who repeats every rank three times is now about 10 over, and the Ember Savanna's Rank I clears least of all (a third of walks at its level, no items or bought moves).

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

### 7a. The trail (BUILT 2026-12-20, per user direction)

**The walk is a trail up the Location's painting** (Mario World's overworld): every floor is drawn
at once, from the opening fight at the foot to the Guardian standing at the top, joined by a dotted
path; the walked path turns solid and a passed fork's other side fades. **A tapped stop shows what it
holds on a card** under the trail (the roguelike map's preview): the foes, the coins and essence they
pay, a box's piles, an item's face. Any stop ahead can be read; only the next floor's has a button.
Mocks: `art/concepts/expedition-look/` (A with B's card was the pick).

**Floors fork.** The spine stays fight, fight, Rest, fight, fight, boss, so levels and the Rest hold.
Of the three later fight floors (`drawStops`, seeded per walk):
- the one right after the Rest forks **a treat against a rescue** (§16b, 2026-12-22), or against a fight when the rank has nobody left to free;
- one forks **an Elite beside a fight**: two levels up, one affix, double coins and essence;
- one is a plain fight.

So **every path keeps three fights before the boss**, and the guided first walk's coach lets go of a fork.

**A rescue is taken or passed** (per user direction): it is one side of a fork, never forced, so going for
a hero costs the treat beside it. The guided first walk has no forks, and Fang stands on its line.

**The treats:**
- **The Essence Box** (§15's idea, placed here): no fight, three piles, each 2–4 foes' worth of
  the rank's essence; the first pile is of a party hero's element (the starter dry spell), the rest
  off the wheel. The card shows the piles exactly; the box opens to what it showed.
- **An item**, a third of the time once any boss has fallen: an Early item of the dungeon's elements
  held nowhere yet (`itemPool`), into the stash.

**First-pass figures, flagged for the designer:** `ELITE_LEVEL_BONUS` 2, `ELITE_REWARD` ×2,
`ITEM_CHANCE` ⅓, `BOX_PILES` 3 of 2–4 foes. Item levels (§14) are still proposed, so an item drops
as it stands.

**Not built:** the **Event** stop (the roguelike's event engine runs on `RunState` and needs porting).
A walk saved before forks resumes on its old line, the wanderer where it stood.

### 7c. Fights with a goal (BUILT 2026-12-30, per user direction)

Some fights on a map are won or lost by something else than who is left standing (`src/run/fightGoals.ts`, `goal` on a map's
spot). Each pays twice the Paint and essence, as an Elite does. The anchors are Into the Breach's objectives.

- **Keep**: one of the place's own Doodles is cornered and fights beside the party's leader. The player commands it, it can't switch out, and
  the fight is lost if it falls.
- **Catch**: one foe is about to run. It must be knocked out within 3 rounds; the other two need not be.
- **Hold**: the foes stand 10 levels over the spot, and give up after 5 rounds.

**A miss is not a defeat.** While anyone in the party stands, they fall back to the same spot with their wounds and can try again. A
Doodle's heart or arrow marks who the goal is about, and dots on the horizon count the rounds; the VS card says it in words.

Sim, with a pilot that does not know the goal: keep 56–84% won, catch 72–90%, hold 100% and played to the end about three times in four. Every figure is first-pass.
One stands in each of the Forest's, Foundry's and Coast's second and third areas.

### 7d. The later areas hold Ember Savanna's spike (BUILT 2026-12-30, per user direction)

Ember Savanna's first area is the book's first hard one, on purpose, and every area after it should be as hard. They were
not: the walk through its first area cleared 26–34% of the time, and the areas after it 51–95%, the Blighted Shrine easiest.

- **The Guardian is what was raised**; the fights before it are as they were. Levels hardly move it (six more left the
  Shrine at 86–92%) and growth grades only reach its HP.
- **Two Doodles on its bench** (`DungeonRank.bench`) from Necropolis on, in Ranks I and II, and on the fourth place's Rank II.
  They pay no XP and no essence, so a harder boss levels nobody faster. Clockwork Vault II has none: it was hard enough.
- **Stats over its own, by rank** (`DungeonDefinition.bossGrants`): Attack, Intelligence and HP, on the dungeon and not
  the creature, so the Library's pairs of Guardians are unchanged.
- **The Shrine's Guardian** fights with its heavy moves from Rank I.
- **This reverses "These three field no extra Doodles"** (§7b): the first three chapters' Rank III have one, one and two.

Whole walks cleared, a random party of six at the recommended level, no items (80 walks each, so give or take ten points):

| Area | Before | Now |
|---|---|---|
| Ember Savanna I / II | 26 / 35% | 34 / 46% (unchanged, other seeds) |
| Necropolis I / II | 69 / 61% | 36 / 38% |
| Clockwork Vault I / II | 84 / 51% | 38 / 33% |
| Holy Sanctum I / II | 71 / 93% | 35 / 53% |
| Runepeak I / II | 74 / 79% | 46 / 43% |
| Blighted Shrine I / II | 95 / 93% | 39 / 43% |
| Place four, II | 73% | 33% |
| First three chapters, III | 89 / 63 / 86% | 64 / 50 / 70% |
| Necropolis / Sanctum / Shrine III | 64 / 74 / 76% | 45 / 54 / 36% |

Directional: a real party has items, Treasures, picked matchups and a camp to walk back to. Every figure is first-pass.

### 7b. Rank III, the postgame (DECIDED and BUILT, 2026-12-22, per user direction)

> **The first three chapters' Rank III opens early** (2026-12-22, per user direction): on Quill's rematch, not the
> ending (`DungeonRank.opensAfter`), to bridge levels 30 to 60, where two dungeons stood alone. The other six stay
> the postgame.
> - **Bosses from the rematch at 30:** Sanctum I 34, **first chapter III 38**, Runepeak I 41, **second III 44**,
>   Sanctum II 47, **third III 51**, Runepeak II 55, the last challenge at 60. All three are optional.
> - **These three fielded no extra Doodles until 2026-12-30** (§7d). They keep the new kit and the item. Two Doodles on the bench measured as
>   the wall: a party of six won 60 / 33 / 35% with them (75 fights each) and 86 / 77 / 78% without (150 each), against
>   95–98% for the Sanctum and Runepeak bosses around them. Directional: the party wears no items and one form.
> - **The first is chapter 4's body and Doodle tier**, the other two chapter 5's; they pay 40, 45 and 55 coins a fight,
>   9, 10 and 12 essence a foe.
> - **The postgame's six**, by place: bosses at 67, 72, 78, 87, 91 and 95, with the Library's Rank II between the
>   third and the fourth.
> - Quill's line on losing the rematch says they are open. **Watch:** three Guardian items now arrive before 60.

Every chapter has three ranks, shown as bronze, silver and gold seals on the expedition book. **Rank III is the
postgame**, the "second volume" §13 proposed: a chapter's Rank III opens once its Rank II is cleared **and** the
book's first ending has played (`POSTGAME_RANK`, `rankOpen`). The book ends around 63; Rank III fills the climb
from there to 100, which held only the level 100 Library before.

- **Levels by place** (`DUNGEON_SLOTS`), chapters 2–10: recommended 37, 43, 50, 66, 71, 77, 86, 90, 94. Fights run
  one under to two over, the boss one over, as Ranks I and II do. Late Doodles (act 5), the Rival beside the Guardian.
- **The Library has three ranks too.** Rank I at 63 is the first ending, a new Rank II at 82 sits mid-postgame, and
  **Rank III at 100 is the true ending** (`TRUE_ENDING_RANK` = 3). The true ending stays at level 100; only its
  rank moved. Quill stays gone through the Library's Rank II.
- **Pay:** coins 80 rising to 100 a fight across the chapters (×4 on the boss), essence 16 rising to 20 a foe (×4
  on the boss); the Library's Rank II pays 90 / 18, its Rank III keeps the old 100 / 20. A loss costs 20% of the
  bank, against 10% at Rank I and 15% at Rank II. Each first clear pays its Paint Drops as any rank's does.

**Every figure is a first pass, flagged for the designer:**
- ~~**The Guardian's Rank III kit** is its own full kit.~~ Replaced the same day, below.
- **First-clear rewards grow by half:** nine more Rank III clears and the Library's Rank II pay about 150 Paint Drops
  more over a campaign.
- **The Rival is Quill's part**, and Rank III is played while Quill is gone (§13). That was already true of a Rank II
  replayed after the credits; Rank III makes it the usual case.
- **A shut Rank III seal says nothing.** It is grey with its level; what opens it is never shown on the book.

**Decided and built (2026-12-22, per user direction): a Rank III Guardian is a fight of its own, and pays a
prize once.** Monster Hunter's G-rank is the anchor: the same monster with new attacks, guarding a reward no
lower rank drops. Pokémon's gym rematches are the other: the leader brings a bigger team and holds an item.

- **A harder kit** (`bossKits[3]`): four Late moves of its element, a spread hit beside a big single hit and a
  field, heal or buff. Elder Bough: Force of Nature, Titanic Crush, Branch Slam, Greenwood. Dragon: Spreading
  Blaze, Firestorm, Volcanic Surge, Inferno. Kraken: Maelstrom, Tsunami, Absolute Zero, High Tide. Skeleton King:
  Requiem, Last Rites, Psionic Wave, Wailing Flight. Automaton: Juggernaut, Onslaught, Salvo, Overdrive. Sunmane:
  Apex Predator, Eviscerate, Rending Leap, Thrash. Seraph: Consecrate, Judgment, Solar Flare, Dawnsong. Roc:
  Skyfall, Stormpiercer, Cataclysm, Storm Surge. Yugzulach: Eclipse, Dusk Blade, Umbral Wave, Shadow Form.
- **A bigger team** (`DungeonRank.escorts`): the Guardian and the Rival lead, and two of the chapter's Late
  Doodles wait on the bench at the boss's level. Four foes, so lock-in comes at two down.
- **Its own item** (`bossItems[3]`, `GUARDIAN_ITEM_ROWS` in `data/itemMoves.ts`): the Guardian holds it in
  the fight, and the rank's first clear gives it to the player, once. Each is a Late item outside the catalog, so
  no faucet or shelf ever rolls one. Heartwood (hit 3 times: heal both allies 60), Dragonheart (spend 100 Mana:
  Dragonfire on both foes, 90 and a Burn), Deepcoil (hit both foes twice: Undertow on both, 70 and Speed down),
  Bone Crown (land 3 magical hits: Grave Toll on both, 80 and Haunt), Mainspring (hit 3 times: Attack and
  Defense up), Sun Fang (land 2 physical hits: Solar Pounce, 120 and a Bleed), Seraph's Halo (heal twice: heal
  both allies 70), Roc Talon (land 2 physical hits: Thunderdive on both, 80 and a Rune), Void Maw (land 2
  magical hits: Devour, 120). Sticker art in `art/equipment/`.

**First pass, flagged:** the kits, the item payoffs and two escorts are untested in play; the sim hasn't walked a
Rank III fight. The prize shows on the victory screen as any item found does, not as a moment of its own.

## 8. Home base and expeditions

**Decided (2026-12-16):** **a home base** where the player sets the party, movesets and
loadouts. **Leaving it locks the party in** for the expedition.

This is Darkest Dungeon's Hamlet. It is also the one screen the player opens on purpose, so it
should hold every edit and nothing else (CLAUDE.md "Count decisions, not screens").

**Decided (2026-12-16, per user direction): the base is a tab bar whose centre tab is the base
itself**, Clash Royale's bar over Darkest Dungeon's Hamlet. Every edit is one tap from anywhere,
and the centre tab is a painted scene of buildings that changes as coins are spent on them, so the
currency's sink is seen. The tabs: Party, Heroes, Base, Expeditions (the Shop folded into the Market, below).

**Decided (2026-12-16, per user direction): the lock-in screen shows each hero's equipment** beside
its level and element, so the loadout is checked where it is committed.

**Decided (2026-12-22, per user direction): the lock-in is THE PAGE.** The list of rows became the chapter's
own page out of the Inkmaster's Book (`SetOutPage`): its painting and Guardian, the rank as a seal (bronze,
silver, gold), the Guardian's item while that rank still owes it (`prizeFor`) over the essence it drops, and
the party as cards, a tap on one giving it an item. The painting takes whatever height the party leaves, so
a party of two is not half a page of nothing. Set out turns the page. Compared beside two others in
`art/concepts/set-out/`.

**Decided (2026-12-17, per user direction): the base is a meadow camp**, drawn flat (Pixflux, flat
shading, no outlines, low detail). It starts as a tent and a campfire and grows by buildings, each its
own sprite over the backdrop. Drafts: `art/concepts/base/flat/`.

**Decided (2026-12-17, per user direction): a building is a verb, never a number.** Building it opens
a service; upgrading it widens the service. **A dungeon clear brings a keeper home** (Suikoden's
castle): the boss's fall frees someone who moves into the camp and runs a building, and coins build
and upgrade it. The campaign decides when a building appears, coins decide how far it goes.

**Proposed** (Darkest Dungeon's Hamlet, Pokémon's Day Care and Move Reminder):

| Building | Keeper arrives | Built: you can… | Upgrades widen it to… |
|---|---|---|---|
| **Campfire** (start) | — | set the party; everyone heals on return | never upgraded |
| **Smithy** | 1st dungeon | raise an item a level | the cap is the highest rank cleared (§14) |
| **Training Yard** | 2nd | leave one benched hero training for a share of each expedition's XP | 2, then 3 heroes |
| **Library** | 3rd | relearn a passed move; craft tomes (§15) | Mid, then Late tomes, by rank cleared |
| **Shrine** | 1st Evolution drop | evolve | swap forms, then mastery |
| **Recruit Board** | from the start (§16) | hire a hero you have beaten, for coins | scout a dungeon's elements and boss |
| **Market** | 5th | charms for one expedition | wider stock, by rank cleared |

**Decided (2026-12-17, per user direction): the buildings hold the services, and the Shop tab folds
into the Market.** The tabs are Party, Heroes, Base and Expeditions; the Heroes tab is the roster,
and evolving, tomes and item levels happen in the building that does them.

**Decided (2026-12-18, per user direction): the Party tab is Clash Royale's deck screen**, built
for a collection of about seventy. The six of the party are cards on top and every other hero is a
card below, sorted by level or element. A tap offers Use (then the seat it takes) or Info, the hero
sheet, where a known move is lifted and dropped on the move it replaces. **The Heroes tab is folded
into it**, so the bar is Party, Camp and Expeditions.

**Rebuilt (2026-12-23, per user direction): the Party tab is two modes over one gesture** (mock:
`art/concepts/party-screen/`, pick B with Swap). It replaces the deck screen's pop-up menu, its Use-then-seat
step and the items hanging on strings.
- **The Team panel is the hero's element** (same day, per user direction, `art/concepts/party-screen/names.html`, pick A): a banner in
  its color with the name, level and XP bar, the item standing over its corner, and name plates in each element's color.
- **Team**: the six stand at camp; the one tapped fills the panel below with its item, its four moves as the Essence tab's cards, *Moves*, *Info* and *Remove*.
  An open spot goes to Collection with that seat in hand.
- **Collection**: the party as a tray along the top, everyone else below by element or level. **Tap one, then the
  one it trades with**; the hero in hand has its Moves, Info and Remove on a bar at the foot. Not found closes the page.
- **One Moves screen** (`MovesScreen.tsx`), opened from Party, a hero's Info and the Essence tab's four moves:
  the battle moves over the others known, the same gesture, a hold to read one, arrows to the next hero. The
  Essence tab's own swap list is deleted.
- **An item taken off another hero is a trade** when the taker holds one: the two swap. It used to go to the stash
  and leave the holder with nothing, which still happens when the taker's hands are empty.

**Decided (2026-12-20, per user direction): five tabs, Shop · Party · Camp · Items · Expeditions**, Camp
in the centre as Clash Royale's Battle (the mocks are `art/concepts/fifth-tab/`). **This reverses the
Shop folding into the Market (2026-12-17):** the Shop is a tab, standing once it has stock, and sells
erasers once they turn up and the early items of every dungeon cleared that the player holds nowhere.
The Market building is open: dropped, or kept for what a tab can't do. **A Collection tab was mocked
and folded into Party** instead: under the heroes owned, a **Not found** section shows every other
hero, every one a silhouette since rescues (§16b), Clash Royale's
locked cards. **Looks** (`docs/cosmetics.md`'s gradient maps, its first four ramps in
`src/data/looks.ts`) are a fourth tab on the hero sheet: the hero on a stage, a tap wearing an owned
look or previewing another, which is bought there. A worn look draws everywhere the hero does.

**Flagged first-pass values, the designer's to set:** an item costs **150** and a look **300**, both
off the eraser's 150 (`ITEM_PRICE`, `LOOK_PRICE`, `src/run/campaignShop.ts`). **Coins are the
only way to a look for now**: the cosmetics doc's sources (a find in a run, the cosmetic Starfall) were
the roguelike's, and the campaign's own (a boss clear, a rank, an achievement) is open.

Each has a lesson (same day, per user direction): the **Shop** when it first opens (the tab, then a ware
to tap), and **Looks** once the player can afford one and owns none (the Party tab, a hero's sheet, its
Looks tab, a look to try on). The Looks lesson is the one that waits for the next visit to camp when
another has just been taught, so it never lands on top of the Shop's.

A visit: the return screen (XP, drops, essence, coins banked) → the camp, where a building with
something new wears a wordless glyph over its roof → spend → Party → Expeditions → lock-in. About
30–60 seconds. **No real-time timers:** building is instant; coins and clears are the only gates.

**Open:**
- How big the expedition party is. Every fight fields the whole six today.
- What carries from the current run's machinery: Rest nodes, events, Treasure, the Shop.
- Whether heroes come home whole (proposed) or carry wounds, as Darkest Dungeon's do.
- Reserve space as a building tier is a bare number; proposed cut, the reserve unlimited.

### 8a. The second playtest pass (2026-12-20, per user direction)

- **A move learned into a full kit is offered on the victory screen** (the roguelike's at-cap box,
  `MoveOfferOverlay`): swap it in for one of the four, or *Not now*, and it stays known for the sheet.
  The Moves lesson is deleted; the offer teaches it.
- **Lessons stop forcing decisions past the opening.** A step marked `free` points without holding the
  screen, and a tap elsewhere ends the lesson. The pour, Evolve, the eraser, the Shop and Looks are free;
  the tutorial, the first hire and the first walk still hold every tap.
- **Fang joins after the opening fight since 2026-12-31** (per user direction, `docs/campaign-tutorial.md`), and the lines below about Wild's Edge holding him are history.
- **Fang is every account's first rescue**: the first dungeon's Rank I holds Fang on every walk until
  Fang comes home, whichever starter was picked (`FIRST_RESCUE_ID`).
- **The Expeditions tab is gone; the Camp has *Venture forth!*** front and centre, opening **the
  Inkmaster's Book**: every dungeon is a chapter, the camp is Chapter 1, so the first dungeon is Chapter 2.
  Quill says so in the intro and on the guided first walk.
- **The Shop's shelf rotates** (it sells Palettes, not items, since 2026-12-23, §8d). Six items, rolled anew each time the party comes home or a reroll is
  bought; a bought item leaves its gap until the next roll. **First-pass, flagged:** `SHOP_STOCK_SIZE` 6,
  a reroll 25 and 25 more each since the last return (the roguelike Shop's climbing reroll).
- **Essence Boxes are random, both on the trail and in the Shop.** This reverses §7a's "the card shows
  the piles exactly": a box is closed until opened, and opens as a draw (`EssenceBoxOpen`): it rattles,
  cracks, sprays crystals, and every pile lands with its count, a jackpot pile in gold. 2–4 piles of any
  wheel element or Basic, 1–5 foes' worth each, 8% of piles ×3. In the Shop a box costs 100 and draws at
  the richest rank cleared. **Tapped open since 2026-12-29, per user direction** (Brawl Stars the reference): four taps
  spin a real six-sided box, each may turn it blue, purple, then gold, and the last blows it apart. The colour is a
  reading of what was already drawn, never a reroll: `BOX_TIERS` 8 / 11 / 15 foes' worth, about 38 / 30 / 20 / 12% of
  boxes from wood to gold, first pass. A tap skips the piles; reduced motion shows them at once. **All first-pass, flagged** (`BOX_PILE_COUNTS`, `BOX_PILE_FOES`,
  `BOX_JACKPOT_CHANCE`, `BOX_PRICE`). The starter dry spell the first pile used to ease is back open.
- ~~**Recruits are in the Shop**~~ (replaced by rescues 2026-12-22, §16b): the Recruit Board and its Camp door are
  gone; every hero met waits at the top of the Shop, and the Shop tab stands once anyone is met. The Camp is
  bare for now, its life a later conversation.
- **The Shop is a market stall** (2026-12-22, per user direction, picked from `art/concepts/shop-look/`): an awning
  and a keeper over the counter, recruits as cards three across in their element's colour, wares standing on
  planks with the price on the plank's edge. What it stocks was settled the next day (§8d).
  The keeper is Nibbit (2026-12-23, per user direction), named since the rescue of §8d.
  **The stall is a showroom** (2026-12-24, per user direction, picked from `art/concepts/shop-counter/`, B, replacing the
  cards, planks and popups): the ware tapped stands on a stage under the awning, big, with its hero's stat before and after
  and the Buy button; the Essence Box, the Palettes and *New stock* are tiles in one grid below. It all fits one screen,
  since the box used to sit below the fold. A Palette bought keeps its tile, ticked, until the shelf changes or the tab
  is left.
- **Essence has its own tab** (picked from the comparison page, B with A's counts): a crystal a held
  element, the heroes who take it as a carousel, and a tube a stat whose notches count the pours, each pour
  a stream of crystals, a splash and the figure. **The Items tab is cut**: a party hero's item hangs under
  its card on a clip, an empty ring when it holds none. Tabs read Party, Essence, Camp, Shop.
- **An item's card reads as a recipe** (trigger, then the move, one chip) inside a ring of its trigger's
  steps; the chip opens the item's page, its rule written out in full.
- **The field effect is a strip on the move console's top edge**, clear of every status row.
- **Essence copy never says "pour"** (2026-12-20, per user direction): a tap spends essence to raise a stat,
  and the Essence tab shows its price as a bold Cost tag, the number red when the essence falls short.
  "Pour" stays the code's and these docs' word.
- **The trail is the roguelike's road again**: a scroll up through the Location's own places to its
  painting, the camp at the foot and the Guardian standing on the painting, no frame round it. Every stop
  is a fixed size on its own raised ground, and the stop card is docked over the road, so tapping a stop
  never resizes the map. **Its interface was rebuilt 2026-12-23** (per user direction, picked from
  `art/concepts/trail-interface/`: B, with A's enemies on the road). **A route bar** along the top draws the whole walk,
  the lead's face where the party stands and the Guardian at its end; **the lead stands on the stop they are at**; **the
  next stops' real enemies stand on the road** in place of an icon; a tapped stop's name and pay rise in **a bubble over
  it**; the party is one row of cards, down heroes included; and the press is the coral BigKey. Reading a stop further
  up turns the key into *Back to the party*.
- **An Elite is seen before it is read** (same day, per user direction): red ground between two war banners from any
  distance, and up close its enemies stand bigger with a red rim, under a red bubble. The red shield
  means an Elite and nothing else: a floor of paired Guardians still up the road wears two horned crests (`pair.png`).
- **A thing on the road is the thing, not a button** (same day, per user direction): the campfire burns on its ground,
  and the Essence Box, a found item and a hero still an ink blot stand on theirs, near or far.
- **The Rest is a scene** (same day, per user direction, `RestScene.tsx`): night falls on the chapter's ground, the fire
  takes, and each hero mends in turn, the fallen getting up, until morning. A tap skips to it.
- **The Rest no longer banks Paint** (same day, per user direction): what a walk earns is carried to the clear, so a
  loss anywhere costs all of it.
- **The target panel says who a move reaches** (a banner: the move, and *Tap a foe*, *Hits both foes*,
  *Both of your heroes*); each target is a card to tap with its forecast large, and a spread is one plate
  with a button at its foot.

### 8b. The living camp (DECIDED and BUILT, 2026-12-20, per user direction)

> **Seen from above since 2026-12-29** (per user direction), with small walking sprites: `docs/exploration.md` §3c.

- **The party stands around the fire, and one visitor with it** (2026-12-23, per user direction, replacing the starter
  alone and "never a crowd"): whoever is going on the next trip, so the camp changes with the team. A tap makes one hop.
  Heroes left out of the party are not drawn. Beside them, at most one visitor a return: a resident or Quill, chosen by what just happened (a chapter
  cleared, a Guardian down, a sigil waiting). Hades' house is the reference: the people are just there.
- **Residents move in one a chapter cleared**, each with a spot of their own. **A resident is one of that
  chapter's Doodles**, beaten and following the party home (per user direction, same day: the enemy who
  becomes a friend). The camp's look grows the same way: a trophy from each Guardian beaten.
- **A visitor brings a gift, at most one a return and only after an expedition.** ~~Raised on screen the
  moment the party is home: nothing waits to be collected.~~ **A gift is a bubble over the visitor's head, tapped when
  the player likes** (2026-12-23, per user direction): it shows what it holds, a tap flies it to its counter, and the
  visitor speaks after. Nothing holds Play. One left untapped is pocketed as the next visitor arrives, so none is
  ever lost. **A gift's box plays the same opening scene as the trail's and the Shop's** (2026-12-24, per user direction), and its essence flies to the counters after. **Each resident has one kind of gift**, which
  is how the player learns who they are (show, don't tell). The kinds:
  - an **Essence Box**, weighted to the resident's chapter, opening as the Shop's box does;
  - **Exp. Candy** (Pokémon's Rare Candy), new: XP fed to one hero from the Party screen, and **only up to
    the level of the player's highest hero**, so it catches a recruit or a benched hero up and never
    pushes anyone ahead. The roguelike's Ichor was this aimed-XP verb, retired for Mastery rather than
    for failing. **One level a candy is first-pass, flagged;**
  - a **cosmetic itself**, now and then, from a tailor or painter type;
  - an **eraser**, from Peekaboo (the Shrine's), who is glad to be rid of it;
  - **Paint Drops**, from Quill, who mixes them from the Inkmaster's spills.
- **Gold never buys a cosmetic.** This reverses §8's coins-for-a-look (`LOOK_PRICE`): cosmetics get
  their own currency, earned free. Converting gold into it later is open; gold straight to a skin is
  not. **Looks are renamed Palettes, and their currency is Paint Drops.**

**Built** (`src/data/campVisitors.ts`, `src/run/campaignCamp.ts`, `CampScene.tsx`): the camp painting at
twice the size with its fire animated (four flame frames, sparks, smoke, a pulsing glow), the party around
the fire (a tap makes one hop), and the visitor beside it (a tap is a line). **Play is a tall coral key** (`PlayKey.tsx` on the shared `BigKey.tsx`,
2026-12-23, per user direction, off `art/concepts/play-feel/`): it sinks under the finger, springs back, shakes the camp,
and the party hops as the trip opens. Never a stock gold or green. **Battle! is the same key** (same day, per user direction),
standing on the arena's ground with no bar behind it, and **Back under a target pick is the whole bottom row**, a lavender one. Quill always; Burrfox (Forest,
boxes), Boilerpop (Foundry, candy), Staticrab (Coast, boxes), Peekaboo (Shrine, erasers). A newcomer comes first,
with a hello; otherwise anyone but the last visitor. Candy is fed from a button beside a hero's XP bar.
One visit of Quill's, early on, brings an Essence Box of the starter's element (2026-12-22, `docs/campaign-tutorial.md` §3a).
Gnubble (Wild's Edge, boxes of Basic) moves in first since 2026-12-23. Nothing visits during the guided opening, and no lesson starts while a gift is waiting, or while its bringer is still talking; Quill's essence is the exception, being the Tree lesson's own first tap. A resident is drawn
as its Doodle sprite.

> **The figures below are superseded by §8d (2026-12-23):** Paint is the only currency, at coin scale.

**Flagged first-pass values, the designer's to set:** a Palette costs **30** Paint Drops (`PALETTE_PRICE`), a rank's first boss clear pays **15** (`FIRST_CLEAR_PAINT`, per user direction the same day),
Quill brings **10** (`GIFT_PAINT`), a candy is **one level** and costs **60** coins on the Shop's counter (`CANDY_PRICE`, 2026-12-20, per user direction: the counter held one thing), and every homecoming brings a gift, a
defeat included. Paint Drops come from Quill (about one return in four once all four residents live
there) and from each rank's first boss clear. The sheet's item and candy sit at the name row's right end,
so the moves start under the banner.

### 8c. The Sketchbook (DECIDED and BUILT, 2026-12-20, per user direction)

**The fifth tab is the Sketchbook**, after the Shop, so the Camp is the centre of five (Clash Royale's
Battle). It is a Pokédex and an achievements list in one. Hades' Fated List is the reference: goals met
anywhere, paid where the player goes to collect them. It answers §8b's open question of where Paint Drops come
from besides Quill and first clears.

- **A page per chapter**, in the campaign's order. Every Doodle line the chapter's encounters field is a
  sketch on it, with its Guardian last and larger. A foe is sketched the moment a fight against it is won, at
  any tier (`src/run/sketches.ts`). A Doodle met in more than one chapter sits on the first page that holds it,
  so Scribble lands on page one. A sketch not yet drawn is a faint silhouette with *?* under it. A chapter
  without Doodles, the Library, has no page.
- **A full page pays 15 Paint Drops** (`PAGE_PAINT`, the first clear's figure).
- **Notes** pay for goals met anywhere: rescues, a full party, an Evolution, both forms, levels 20, 30 and 50,
  items on the whole party, a Palette worn, a Rank II clear, Quill's two fights, and 10 and 30 sketches. The
  table is data (`src/data/sketchbookNotes.ts`); its goals read the save as it stands, so nothing else records
  them. Rewards are Paint Drops, Exp. Candy or an Essence Box, which opens on the spot.
- **Nothing is paid until it is claimed here, once.** A red dot on the tab says something waits, and the page
  arrows wear one when a full page lies that way (CLAUDE.md "Count decisions, not screens": a tab the player
  has to remember is expensive, so it calls them). The tab stands once anything is sketched.
- An old save starts with every cleared chapter's Guardian sketched.

**Rebuilt as a sticker album** (2026-12-23, per user direction, picked from three on
`art/concepts/sketchbook/index.html`):
- **Two modes, Notes first**: notes are what a player comes back for. It opens on Sketches only when a page is all
  that waits.
- **Notes are medals, four to a row and every row full** (`goalMedals`, `readerMedals`, held by `test/sketchbook`).
  A series (rescue 1, 5, 10) is one medal with a dot a step, asking for its first unpaid note. A ring shows how
  close it is, and the panel below says what to do and pays.
- **Three goals joined to fill the third row**: chapters cleared (3, 6, 10), elements brought home (4, 8) and a whole
  Essence tree; Rank III joined Rank II's medal. A new goal medal means finding three more, or a longer series.
- **A Reader is a silhouette with no name until its gym opens**, and in full once beaten.
- **A sketch is a sticker in its element's colour**, a dashed gap until beaten; the Guardian stands in the
  chapter's own scene. A chapter not yet reached is a grey number.
- Heroes met in a gym no longer count toward *Sketch 10 Doodles*.

**Flagged first-pass values, the designer's to set:** every reward in the notes table and `PAGE_PAINT`.
Open: whether a lesson teaches the tab, and more notes (a win with only one element, a Doodle sketched on
every page, the camp's residents).

### 8d. Paint is the one currency, and Palettes make a hero stronger (DECIDED and BUILT, 2026-12-23, per user direction)

**Coins are deleted.** With hiring gone (§16b) they had no lasting job, and item upgrades were turned down: an
item is a verb, and a second system for stats is upkeep across 80-odd heroes. **Paint takes their place**: fights
and bosses pay it, a Rest makes it safe, a fall spills it, all at the old coin figures. Wherever this doc says
coins, read Paint. The fiction carries the rule: the Inkmaster drains colour, so **colour makes a hero stronger**.

- **The Shop sells Palettes for heroes the player holds**, six at a time, a new shelf each homecoming or reroll.
  At least two are for the party, and no hero shows twice while another has not been shown. **It is the only place
  a Palette is bought**; the hero sheet wears the ones owned and tries on the rest.
- **The Shop is shut until its keeper is saved** (2026-12-23, per user direction): the tab is grey from the start. Nibbit is
  cornered on **Chapter 4's** Rank I (`KEEPER_PLACE`; Chapter 3 until 2026-12-30, §16d), on the floor that never forks,
  so nobody can walk past. An ordinary fight with a scene either side of it; the win saves Nibbit for good, even if the walk
  is lost after. It is no hero rescue and spends no spot (§16b). Paint earned before then is banked. A save whose Shop was
  already open keeps it.
- **An Essence Box is always on the counter**, for spare Paint.
- **Items come only from dungeons.** One rotating item place at the Shop was floated and is **open**.
  Exp. Candy left the counter with them: it comes from visitors and Sketchbook notes.
- **Owning a Palette is a permanent buff, worn or not**, said on the card, on the popup before the price is paid,
  and shown as the stat climbing after. Every tab has to touch play, which a purely cosmetic Shop would not.
- **Each colour has its own stat, and there is no limit** (same day, per user direction, replacing a buff by order
  that stopped at three). Kept to +5s, so no colour is forced on anyone; HP is +15, 3 HP being a point. Attack and
  Intelligence only ever come together, since either alone could be useless to a hero.

  | Stat | Plain (150) | Moving finish (300) |
  |---|---|---|
  | +15 HP | Bubblegum | Gilded |
  | +5 Attack and Intelligence | | Molten, Prism |
  | +5 Defense | Verdigris | Obsidian |
  | +5 Wisdom | Sketch | Frostglass |
  | +5 Mana | Tidepool | Starlit |
  | +5 Speed | Bumblebee | |

  All eleven cost 2,550 Paint a hero, for +30 HP, +5 Speed and +10 to each other stat: about an Evolution form's worth.
- **This is a named exception** to "a screen never buys a bare number": one purchase, never managed again.

**Flagged first-pass values, the designer's to set:** every Palette's stat and price
(`src/data/looks.ts`); a box 100; a first clear 75, Quill's gift 50, a full
page 75, notes 50 to 150. Every Palette for 84 heroes is over 200,000 Paint, far past a full file's income.
An old save's coins carry over one for one, and each old Paint Drop is worth 5.

**To watch:** the party gets painted first, which widens its lead on the bench; a fully painted six (about 15,000 Paint)
may want harder late dungeons; and candy may now be too scarce.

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

**Decided (2026-12-17, per user direction):**
- **The items are per element**, and the Forbidden Forest's boss drops a Nature or a Light item.
  Fire and Water heroes wait for their own dungeons.
- **The first form needs level 16 and a Rank I item. The second form needs level 30 and a Rank II
  item.**
- **Once both forms are open, a hero switches at camp, free.** The lock-in freezes the form for the
  expedition.
- **The two forms are to be redesigned from scratch, and Classes may move somewhere else.** Today's
  three Class paths are not simply cut down to two. Phase 5 waits on that design.

### 9a. The forms and the Classes (DRAFT, 2026-12-17)

**Proposed:** **a form changes what a hero IS; a Class changes what it DOES.** Today one path carries
both, which is why three paths were hard to compare. The draft splits them: forms at the Evolution,
Classes at mastery.

**Anchors.** Pokémon's split evolutions: Kirlia becomes Gardevoir (special, Psychic/Fairy) or Gallade
(physical, Psychic/Fighting), the same creature leaning two ways, neither one "the dark version".
Fire Emblem's second promotion and Final Fantasy Tactics' jobs for the Class.

**A form pays three things, and no move:**
1. **A look**, one of the hero's three path sprites today (`art/evolutions/`).
2. **A typing.** One form stays the hero's own element. The other takes a second type, as a graft
   does today.
3. **A stat shape.** It adds a fixed `FORM_POINTS` (first pass 50) to the base line, spent in the
   form's own direction, so the two forms are equal in total and differ in where they grow. Growth
   grades stay the hero's.

**The two forms are rivals, not a ladder.** The first form at level 16 is the power spike. The
second, at 30, adds width rather than power: the same 50 points the other way, and a second typing to
bring to a dungeon. Once both are open, the hero switches at camp for free.

**Mastery pays a Class.** At mastery (first pass: level 50 and a rarer per-element drop) the Shrine
teaches the hero **one Class from its own list of three**, which is the three Classes its paths carry
today. The Class pays its move and the glyph beside the hero's types, as now. The 252 pinned Class
moves and their test carry over unchanged, and so does `matchesOffense`: a Class move on the weaker
hand still raises it. A mastered hero can change its Class at the Shrine, free, as with forms.

**The mastered innate rides on mastery too.** It is authored for every hero already, and §11 names
"a level and a dungeon drop" as its trigger. Mastery then pays two things, a Class and the innate.
That is the one place in this draft where a single unlock pays twice.

**Every piece of today's data is reused:** two of the three looks become forms, the three Classes
become the mastery list, and the mastered innate stays. Only the stat shapes are new: 168 of them.

**Tensions:**
- **A form's stats reverse a rule.** The 2026-10-10 simplification took stat lines off Evolutions
  (CLAUDE.md "Evolutions are authored branch points"). A campaign to level 100 has room for "this
  form hits harder, that one lasts longer", but that is the designer's call.
- **Forms and essence both grow stats.** If essence pours into a stat up to a cap (§15), a form's 50
  points might be read as one more pour. A form could instead **move** points rather than add them
  (the 550 holding, as Gallade and Gardevoir differ more than they outgrow Kirlia), leaving power to
  levels and essence. That is cleaner on paper and quieter on the day it happens.
- **Which two of three looks.** The third look goes unused, or becomes a cosmetic later.
- **The second typing on a mono hero is the graft's.** It is a blessing and a curse, as today, so
  the pure form is not the weak one.
- **Mastery at level 50** is about halfway to the cap. Too late, and Classes become post-game; too
  early, and the first form and the Class arrive back to back.

**Worked example, Cinder** (Fire, Attack 85, Defense 75; comparison page `art/concepts/evo-forms/`):

| | Explosive | Ironclad |
|---|---|---|
| Typing | Fire | Fire / Steel |
| Shape (+50) | Attack +30, Speed +20 | Defense +30, Wisdom +20 |
| Reads as | the bruiser who gets there first | the wall that hits back |

Cinder's mastery list: **Striker** (Immolate, magical, so it raises Intelligence to Attack),
**Hexer** (Shield Bash, which swings with Defense and Dazes, so it is at its best on Ironclad) and
**Trickster** (Ride the Lightning). The Thunderblaze look, Fire/Arcane, is the one left over.

**Decided (2026-12-18, per user direction): a form ADDS its 50 points**, so the Evolution is a power
spike and not only a change of direction. That reverses, for the campaign, the 2026-10-10 rule that a
path carries no stat line.

**Decided (2026-12-18, per user direction): no formula.** Each hero's two forms are authored to be
two cool options, and that is the only rule. Both forms may be dual-typed, a form may take any
typing that suits it, and the 50 points go wherever the form wants them. The pure-plus-graft pair and
the Explosive/Ironclad split above are one example, not a template.

**Open:**
- Which two of each hero's three looks become forms. A per-hero table is needed either way.
- The mastery level and the rarer drop's name and source.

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

**Proposed (2026-12-17):** **coins build the camp and essence grows the heroes** (§15), two layers
that never overlap. A loss costs coins; whether it also costs unsecured essence is open.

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
| There is no per-hero stat-investment currency | Essence, poured into a hero's stats under a cap (§15) |
| A bare number never gets a screen | Stats are poured on the hero sheet; the cap makes it a build (§15) |

Everything else stands until it is named here: the damage and heal formulas, Mana, Rest, Shield,
stat stages, Charges, timed statuses, Field Effects, active items, the engine's event stream and
content-as-data.

## 12. Phases

**Proposed order** (phases 1, 3 and 4 built; phase 2 has its Fire heroes, the roster marks waiting; phase 5 has its forms, mastery waiting):

1. **Elements.** The wheel is locked (§4); map every hero, and retype the moves and the chart in data.
2. **The roster cut.** Fill in the sheet's marks, then draw the new Fire heroes (PixelLab).
3. **Levels to 100.** Scaled XP, the stat growth rule, learnsets to 100, no copies.
4. **A dungeon.** One Location as a dungeon with Ranks I–II, the home base, the lock-in, and the
   loss rule.
5. **Evolution forms.** Two forms per hero and the dungeon drops that unlock them.
6. **The campaign.** The starter, the Rival's beats, dungeon order, the currency and its sink.
7. **The post-game.** Ranks III–IV, mastery, easy collection.

**Decided (2026-12-17, per user direction): the roguelike is SHELVED** while the campaign is built,
as the Trials and the Gauntlet were. Nothing about it is weighed until the campaign is complete, so
phase 1 retypes the data in place rather than keeping the fifteen-type chart beside the wheel.

**Phase 1 is BUILT (2026-12-17).** `TYPES` is the eight elements and Ink, and the chart is the
wheel (`src/data/typechart.ts`). Every type literal in the content is folded:
Frost→Water, Storm→Arcane, Stone and Beast→Nature, Mind→Spirit, Iron and Mech→Steel. The five
heroes retyped by hand are Sentinel (Steel), Lucius and Vex (Shadow), Coil (Spirit) and Kitsu
(Fire). The view's type tables have eight rows. A save on the old types loads with its graft and
Force folded through `LEGACY_TYPE_FOLD`, and two Forces of one element are pooled. A mid-fight
board from before the wheel is refused, which costs the board and not the run. What it left:

- **Evolution paths.** Fifteen grafts that landed on the hero's own element are now plain paths.
  Some heroes' two grafts are now the same element (Brimstone, Dawnwarden, Empyrean, Iron Warden,
  Rex, Drift, Tusk, Totem), so their paths no longer read as three colours. Phase 5's two forms
  replace the paths.
- **The retyped heroes' paths.** Lucius's Sanguine grafts Spirit and Vex's Nightfeeder grafts
  Nature, to buy the old type back. Coil's Mesmer now grants Brain Flay, Kitsu's Ninetails Inferno,
  and Sentinel's Talonguard Living Wall.
- **Conduct.** Arcane and Steel hits set it off, so Stormrune's mark goes off on the hit that lays
  it.
- **Fields.** Three fields are now Nature (Verdant Earth, Blood Moon, Bedrock) and one Water.
  Heralds are keyed by field.
- **Shelved content.** The roguelike's scripted tutorial teaches the old chart and is out of the
  test run. The Trials' cover lines still name the old types.

**Phase 4 is BUILT (2026-12-17).** Decided per user direction the same day:

- **The expedition party is six**, as every fight fields today.
- **A dungeon is a short line**: fight, fight, Rest, fight, fight, then the Guardian and the Rival.
  Ranks change the enemies, not the shape.
- **The Forbidden Forest is the first dungeon.**
- **The starter is picked now**, ahead of phase 6. The choices are Cinder (Fire), Rime (Water) and
  Crag (Nature). Two fixed companions off the triangle joined, Solace (Light) and Dread (Spirit),
  until 2026-12-18, when the Rival's guide and the Recruit Board replaced them (§16).
  Everyone starts at level 5.

What it does:

- **The app opens into the campaign.** The shelved title is behind the camp's **Title** link.
- **The base** has three tabs, with the camp in the centre (four until 2026-12-18, the Heroes tab
  folded into Party):
  - **Party**: the deck screen, six cards over the collection, each hero's sheet and moves on Info.
  - **Camp**: the meadow drawing and the coins.
  - **Expeditions**: one card a dungeon, a button a rank with its recommended level and a star when
    cleared. A locked rank says what opens it.
- **The lock-in** showed each hero's level, element and an empty item slot; it is The Page since
  2026-12-22 (§8).
- **Inside**, the floors stand as a ladder, with the party's HP and the coins carried shown. Wounds
  carry from floor to floor. The Rest heals the party (and banked the coins carried, until 2026-12-23). The boss clear
  banks everything and marks the rank. The party comes home whole either way.
- **XP**: every enemy pays each party hero 4 XP a level of the enemy, twice that for a boss,
  scaled by the level gap (`gapScaledXp`). Levels teach their learnset moves into the kit, then as
  spares. Five Rank I clears take a level-5 party to about level 11 (`src/run/campaign.ts`).
- **A loss** keeps the XP, drops the coins carried and pays 10% of the bank at Rank I, 15% at
  Rank II. Giving up from the fight menu counts as a loss. The defeat screen names what was lost.
- **The save** is its own slot (`twofold.campaign`), and an expedition resumes on its floor.

**Every figure is a first pass:** enemy levels (Rank I 4–7, boss 6+2; Rank II 14–17, boss 16+2),
coins (10 a fight and 40 for the boss at Rank I; 25 and 100 at Rank II), the loss shares and the
XP rate. What it leaves open:

- **Coins buy nothing yet.** The buildings (§8) are the sink.
- **No way to gain a hero.** With three heroes, the six-hero party has three empty seats until the
  Notice Board or a drop exists.
- **Rank I is easy with the wheel on your side.** In the browser, Cinder's Singe one-shot a Rank I
  Doodle. The Doodles' bodies are the roguelike chapter's, scaled for a run's par.
- **No retreat.** Darkest Dungeon lets a party leave with what it carries; here only the
  exit banks Paint.

**Phase 5 is BUILT (2026-12-18), the forms half.** Decided per user direction on 2026-12-17/18 (§9,
§9a): per-element sigils, the first form at level 16 with a Rank I sigil and the second at level 30
with a Rank II sigil, a free switch at camp, +50 points a form, no formula, and the eight elements
kept (a fifth pair, Storm ⇄ Earth, was weighed and put off until after the roster cut).

> **Sigils and the Shrine are CUT** (2026-12-21, per user direction: "the extra currency here is
> kinda pointless"). **An essence breakpoint opens a form** (same day, per user direction): the first
> after 9 steps poured into the hero (either form), the second after 16 (`FORM_STEPS`, FIRST-PASS; 4 and 9
> read as too early, per user direction: the first form belongs to the midgame). **No level gates a
> step** (same day, per user direction): the essence economy is the gate, 270 of the hero's element for
> the first form and 760 in all for the second, so when a form lands is set by the drop figures.
> Measured (2026-12-21, `scripts/sim/essencePace.ts`, 10 runs a starter, the starter and three random
> hires on the sim pilot, visitors' gifts left out, nothing spent): **the first form's 270 lands near the
> fourth chapter** (Sprig and Cinder by expedition ~25 at level ~21, farming their own element's Rank II;
> Tidecaller by ~58 at ~25, its Water dungeon third in its order), **the second's 760 near or past the
> fifth** (expedition 84–137, level 30–43; Sprig 5 of 10 inside 160 expeditions). The pilot farms where
> it walls, so a stronger player clears faster on less essence and lands each form later in the campaign. The pour that crosses one raises
> *X can evolve!* there and then: pick a form and Evolve, or Later. The breakpoint steps are diamonds
> among the step pips. **An eraser takes the forms back** (same day, per user direction): it rubs out
> every step, so the hero returns to its first look and opens a form again by pouring. A form waits on the hero sheet's **Forms** page, which also switches between
> open forms at camp (`src/view/campaign/Forms.tsx`). A boss drops no sigil, `CampaignState.sigils`
> and the Shrine screen, its door, its lesson and the sigil icons are deleted, and an old save's sigils
> are dropped. `DungeonDefinition.drops` stays, as the dungeon's elements. Wherever this doc says a
> sigil or the Shrine below, read this. Open: §9a's mastery (a Class, a mastered innate) was to live at
> the Shrine and to need a rarer drop; it now needs a home and a gate of its own.

What it does:

- **Every hero has two forms** (`src/data/forms.ts`, 87 heroes): a look off one of its Evolution
  paths, a typing with its primary first, and +50 points. A form carries no move. Review pages, one
  an element: `art/concepts/evo-forms/<element>/`.
- **A boss clear drops a sigil** of one of the dungeon's elements in turn, at the rank's tier. The
  Forbidden Forest drops Nature and Light (`DungeonDefinition.drops`). The clear's report shows it.
- **The Shrine** stands at camp once a sigil has dropped. It lists every hero's two forms: the one
  worn is rimmed, an open one switches on a tap, one ready says Evolve, and a locked one shows its
  level and sigil, each dimmed until met. A form can't change on an expedition.
- **A form is worn through the Evolution's slots** (`src/run/campaignForms.ts`): `RosterEntry.formId`
  for the look, the graft for the typing (the primary itself for a mono form, which drops a born
  secondary), `evolutionStatGrants` for the points. The fight, the hero rows and the report read it.

What it leaves open:

- **Mastery is not built.** Classes at mastery and the mastered innate (§9a) wait on the mastery
  level and its rarer drop.
- **"Sigil" is a working name**, drawn as the element's badge and a numeral, and the Shrine is a
  button on the camp, not yet a building sprite (§8).
- **The drafts are first passes**, written by element. Reviewer notes: Nature leans on Water grafts
  (six of fifteen); four Shadow heroes share a fast striker / dual-typed wall split; Arcane's
  weakness, Steel, has no graft that answers it; Totem's two forms are both Spirit/Nature and differ
  by role only.

**Dungeons two and three are BUILT (2026-12-18, per user direction: "second dungeon").** The
Molten Foundry and the Storm Coast join the Forest, because the roguelike left both whole: Doodles,
seven authored fights each, the Dragon and the Kraken, the Rival and a backdrop. Building one would
have left one of the Fire and Water starters unable to evolve.

- **Campaign order is Forest, Foundry, Coast.** Each dungeon opens on a Rank I clear of the one
  before it. A shut one is a greyed card naming that clear.
- **The ranks interleave by level**, so there is no wall: Forest I 5, Foundry I 9, Coast I 12, Forest II
  15, Foundry II 19, Coast II 22 (the recommended levels; fights run from one below to two above, and
  the boss is the second fight's level plus `CHAMPION_LEVEL_BONUS`). Measured on the XP table, two
  clears a rank keep a party within a level or so of every recommendation, which reaches the first form's level 16 on the second
  Forest II clear. Coins climb by the same steps (15/60, 20/80, then 30/120, 35/140).
- **Drops:** the Foundry drops Fire and Steel, the Coast Water and Arcane.
- **A sigil turns on that rank's clears, not on expeditions** (`CampaignState.clears`, by
  `dungeonId:rank`), so a loss never pushes back the element a hero needs. The first clear drops
  the first element.

What it leaves open:

- **The Blighted Shrine is the fourth dungeon** (2026-12-19, per user direction): last in every
  order, since no starter beats its elements; a fourth slot of ranks (Rank I at 16, fights 15–18;
  Rank II at 25, fights 24–27); drops Shadow, then Spirit. Yugzulach's gentle Rank I kit is
  Warding Sigil, Abide, Umbra Bolt and Backstab. Only Ink can't evolve now.
- **The rank figures are first passes.** The Doodles still wear the roguelike chapter's bodies, and
  the Guardians' HP is uneven (at Rank I the Dragon stands 846 at level 12, the Kraken 709 at 15).
- **Quill is a fellow prisoner** (2026-12-19, per user direction): trapped on the Inkmaster's pages
  like the heroes and made to stand beside the Guardians, never a liar or a willing servant.
- **The Rival is the same apprentice, Quill**, wearing each dungeon's covering type. Phase 6 gives the
  Rival beats between dungeons.

## 13. The frame

**Decided (2026-12-15):** **the name Twofold Heroes stays. The Inkmaster/storybook frame is
optional**, and the designer is open to whatever packaging sells best on mobile.

**Proposed:** a Guild and the Rival, with "twofold" as the hook: every hero's two forms.

**Open:** the frame, and with it whether Ink and the Inkmaster stay as the enemy.

**Decided (2026-12-20, per user direction): the opening cutscene is "The library"** (mock:
`art/concepts/opening-cutscene/compare.html`, A2, about 35 seconds, no words but his). It plays once,
before the starter pick, and ends on Quill's first line (`QUILL_INTRO`):
1. **The library.** Endless shelves down an aisle; the camera pushes toward one lamp-lit desk.
2. **The shelf.** His Hand takes one plum book from a full row, leaving a gap.
3. **The carry.** Close on the desk: the Hand sets the book down beside the lamp.
4. **The desk, from above.** The cover swings open on its spine. His writing hand, the nib drawing
   each letter as it appears, writes inside the margins: *"Someone wanders into my library."*, then
   *"Ah. A Reader. I thought I had rid the world of your kind."* On the right page: *"No matter.
   There is always room for one more."* / *"Come closer. The story can't start without you..."*, its
   last *you* underlined (lines revised 2026-12-20, per user direction). **One thought has the page to
   itself**, centred and broken only where it is authored to break; the page drinks it in before the next
   (2026-12-22, per user direction).
5. **The flood.** The underline comes off the page at the reader, the ink spreads, and the cut is
   back to the library, pulling back while ink runs down both shelf walls and a tide rises with gold
   letters lifting out of it. **The Inkmaster rises out of the tide as a silhouette**, hood and shoulders
   over the shelves, before it closes on him. Pixel art on the painting's own grid.
6. **White, then "Chapter One"** at the camp, and Quill: *"Ah, it seems the Inkmaster has trapped
   you in here as well."*

His face stays unseen (the finale keeps it); he is a Hand, his writing and that silhouette, drawn from
the finale's portrait with the mask left as shadow. His shadow over the desk (2026-12-21) is cut
(2026-12-22, per user direction): it read badly over the page. **The cold launch is his desk** (2026-12-21, per user direction, mock
`art/concepts/opening-polish/compare.html`, A): the plum book shut by candlelight with the wordmark on
its cover. A first launch waits on *Tap to begin*, which fades into the cutscene (the cover never
swings open: it read as a lid over a book already open, per user direction) and is the
touch that lets its music play; with a save it fades on its own. **The opening's music is a music box**
(`opening`, a slow C minor lullaby over one held low note; the designer had no preference). The cutscene uses the
Inkmaster frame, so if the frame above changes, it changes with it. It replaces the roguelike's
six-card comic (`src/data/opening.ts`) for the campaign. **Built** (2026-12-20,
`src/view/campaign/OpeningCutscene.tsx`): it plays whenever there is no save, before Quill, with a Skip.

**Quill speaks his lines out** (2026-12-22, per user direction): a letter at a time, a tap anywhere
finishing the line and the next tap moving on, with no button (`Spoken.tsx`). **Before the first fight** the party
and the Doodles stand facing each other on the fight's own battle painting, so the fight opens on the same ground.
(**Replaced** 2026-12-29, per user direction: the scene plays on the road from above and wipes to the battle
painting, `docs/exploration.md` §3d.)

**Decided (2026-12-20, per user direction): the player is a Reader.** A Reader can command the Heroes
inside the Inkmaster's story, which is why the starter pick, every recruit and every fight answer to the
player; it pays off his "Ah. A Reader." Quill says it on the starter pick
(`QUILL_STARTER_ASK`). **The Inkmaster believed he had rid the world of Readers** (2026-12-20, per user
direction, his opening line): the later story owes it at least one beat, in Quill, the Library or the
ending. Open: why Quill acts without a Reader, which this history may answer.

**Decided (2026-12-23, per user direction): Quill is a Reader who has forgotten he was one**, which answers the
open line above, and **the other Readers lead gyms**, one an element (`docs/readers.md`; all eight gyms are built; each gym's first fight opens the next chapter, the rematches open at the first ending). **He is the original Inkmaster**, written in before the
ink corrupted him (same day).

**Decided (2026-12-20, per user direction): the book ends in the Inkmaster's Library.** After one more
dungeon (Chapter 10; the camp is Chapter 1, the eight dungeons so far Chapters 2–9), the last chapter is
**"The End of the Book"**, and its dungeon is the Inkmaster's Library, the room the opening cutscene
starts in. This settles the frame left open above: the Inkmaster stays, and Ink is his.

**Decided (same day, per user direction): a postgame follows the credits.** The book ends around level
63–65, and `MAX_LEVEL` stays 100; the climb from there is the postgame's (the Pokémon shape: the Elite
Four near 60, the Battle Tower after). Its shape is open.

**Proposed, not decided:**
- **The last fight is The Last Page** (`docs/the-last-page.md`): the two Hands, writing in each chapter
  the player crossed (its Guardian's type inks their attacks and sets its field), with his face shown at last.
- **Ink stays his.** An all-Ink hallway would hit every hero at double with no answer, so the halls hold the
  old chapters' Doodles re-inked, or the eight Guardians as shelved books in the Elite Four's shape.
- ~~**One rank.**~~ Two since 2026-12-20, per user direction: the second, at level 100, is the true ending ("The Inkmaster's Library" below).
- **The postgame is a second volume**: a Rank III in each dungeon (decided and built 2026-12-22, §7b), Quill's rematches, the Library replayable.
- ~~**Open: Quill's ending.**~~ Decided below.

**Decided (2026-12-20, per user direction): Quill's rule is the page and the margin.** Wherever the
Inkmaster writes, Quill plays the part written for him; every story needs a guide and a rival, and he is
cast as both. The camp is the margin, where the pen does not reach, so there he is himself and helps. The
first chapter casts him as the guide, every chapter after as the rival. His interlude lines ("It won't let
me hold back", "I don't get a choice") already say this and stand as written.

**Decided (same day): his ending.** The Inkmaster writes him into the last fight beside the Hands. When the
Hands fall, the pen drops and Quill is free, and he knows what that means: he was part of the book, so being
free of it is his end. The ending scene sells that he acknowledges it. Then the Inkmaster's face is seen,
once, and the credits roll before the camp.

**Decided (same day): the Library's halls are a Guardian gauntlet.** Four Guardian floors and a Rest before
the Inkmaster, Elite Four style. Each Guardian floor offers a choice of two pairs of past Guardians, re-inked
at the Library's level and fighting together; across the walk the player faces 8 of the 9.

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

**The first item is BUILT (2026-12-20, per user direction).** The first boss clear always drops a
**Heart Locket** (`FIRST_ITEM_ID`: once a fight, under 50% HP, heal 20% HP), the plainest item
that suits any hero. Items wait in a stash (`CampaignState.items`); a hero holds one in its slot,
set from the hero sheet or the lock-in (`holdItem`, `ItemSlot.tsx`), the one it held going back.
Quill's **items** lesson walks Party → the card → Info → the slot → the locket. A save from before
items that has cleared a boss is handed the locket. Levels, a catalog drop table and the rest of
this section are still proposed.

**The picker is a sticker card, and shares read as percentages** (2026-12-20, per user direction).
The slot opens one card an item: its art on a medallion over a band in its element's colour, its words, its
pills, one tap to give. An item's copy says "20% HP", never "a fifth of its max HP"; the locket pills
read "Below 50% HP".

**Giving an item is a page of its own** (2026-12-28, per user direction, replacing the picker popup): the hero on a stage
in its element beside the item at full size, what it does written out, every item with its name below, and one
*Give to* key. Given, the item flies to the hero, who squashes and bursts, and the page closes on its own.

**Built for a long stash** (2026-12-20, per user direction; the mock is `art/concepts/item-late/`). A
held item sits as a medallion on its hero's Party card, and an empty ring marks a hero with nothing while
the stash has something to give. The picker is a grid of medallions with element chips, opening on the
hero's own element; a tapped one rises as its card with *Give to …*. An Items tab was mocked and held
back: the picker is raised at the decision, a tab is a screen to remember. **An item another hero holds
is in the grid too** (same day, per user direction), wearing that hero's face; giving it leaves that hero
with nothing, and the card says so first. **The Party medallion opens that hero's picker** (same day, per user
direction), and the empty ring shows whenever any item could be given. **The Items tab is built after all**
(same day, per user direction): a fourth tab, a treasure chest, standing once the account owns an item —
every item by element with its holder's face, a tapped one raising its card over the heroes' faces to give
it to, or *Take it off* its holder. **Its lesson** comes with the second item owned, after the first
item's: the tab, a tile, then a hero to give it to (a hero with nothing in hand where there is one).

**One item a hero**, Pokémon's held item: six decisions at the base, all readable. **A second slot
is a candidate payoff for mastery**, which lost its trigger with copies (§9).

**Still no stats on items.** Stats belong to levels and growth grades; stat gear would bring back the
bare number that gets a screen. A stat axis on gear would be a decision of its own.
**Treasures are that decision** (2026-12-29, per user direction, `docs/exploration.md` §3, built 2026-12-30):
permanent stats for the whole team, never equipped. Items stay without stats.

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
- Whether item levels are paid in coins (as above) or in the item's element's essence (§15).
- Item payoffs are priced over 3, 5 and 8 rounds of a run's fights. Dungeon fights may run longer or
  shorter; re-check once a dungeon is playable.
- Whether a duplicate drop of an item already held raises it, turns into coins, or both.
- Whether the "once a round" rule for an item's payoff (`docs/item-triggers.md` §7) stands unchanged.

## 15. Essence

> **Essence is a permanent POOL an element** (2026-12-24, per user direction, BUILT). Spending on one hero and then having to
> start the next of its element from nothing punished trying anyone new. Now everything earned of an element adds to a
> total that never falls, and **every hero of that element has the whole total to spend on its own tree**, as talent points
> work. Wherever a line below has a buy draining the element for everyone, read this.
> - `CampaignState.essence` is what was ever earned, `RosterEntry.essenceSpent` what a hero has bought with it, `essenceLeft`
>   the rest. The jar shows what the picked hero has left; the camp's row shows the pools.
> - **A late joiner can walk a road, and evolve, the day it arrives**, if the pool holds 400. No level gate: play it first.
> - **The first form's pace is unchanged**: `essencePace.ts` always counted all of the starter's element as the starter's.
> - **An old save** gets every hero's buys back in the pool. What a joiner arrived knowing was never recorded, so it counts
>   as what its level now would bring, which can only read low. No hero has less to spend than before.
> - **Prices stand.** Dearer top steps were proposed so an element never runs out of use, then measured
>   (`scripts/sim/essenceSupply.ts`, three or four walks a rank, every rescue taken, first-clear bounties, gifts and boxes left out):
>
>   | Fire | Nature | Water | Arcane | Spirit | Steel | Light | Shadow | Basic |
>   |---|---|---|---|---|---|---|---|---|
>   | 1,578 | 1,815 | 1,785 | 2,837 | 2,313 | 1,897 | 1,644 | 2,187 | 1,163 |
>
>   A tree costs about 2,240, so a full file only just finishes most elements. Dearer steps would have put them out of reach.
> - **To watch:** Arcane pays 80% more than Fire, and Basic falls well short of its trees.

> **Essence buys MOVES, not stats** (2026-12-21, per user direction; BUILT 2026-12-22 but for the mastered innate and Tomes). The pour
> played as busy work: the points went into whatever the hero was already good at. Final Fantasy
> Tactics' JP is the anchor: every ability is priced, you buy them in any order, and a maxed job owns
> everything.
> - **A rank is one move bought** off the hero's own pool, in the hero's own element, at a price set by
>   its tier (Early cheap, Late dear), so the order is free and the total fixed. **The endgame owns the
>   whole pool**; the build is the four carried, chosen on the Moves page. **Levels pay stats only** and
>   teach nothing; the victory screen's at-cap offer goes. The signature is bought like any move.
> - **Every hero's pool is evened out** to one size (around 20, to be set), so every hero takes the same
>   number of buys to finish. **The mastered innate lands with the whole pool bought.**
> - **Gated by forms, not levels:** the Early tier is open from the start, the first form opens after a
>   count of moves bought and **opens the Mid tier**, and the second form opens the Late tier. The two
>   counts are the campaign's pacing dials (first pass: 6 and 14).
> - **Tomes teach only moves outside a hero's pool**, priced in the move's element: own element
>   grows the hero, other elements buy it coverage.
> - **The eraser and the Library's relearn are CUT**: nothing bought can be undone, and nothing is
>   lost, since the kit is swapped freely.
> - **The board is its own tab, and the Party tab stays as it is** (same day, per user direction; mock
>   `art/concepts/move-board/`): the chosen hero's board fills the screen, and every owned hero runs
>   along a strip at the foot, the party first. A face bobs a crystal when that hero can buy. A handle
>   pulls the strip up into a drawer that filters by element and sorts, for a big collection. The tab's
>   name is open. Tomes stay at the Library in camp.
> - **Open:** the +150 points the pour gave (about a fifth of a level-100 hero) leave every hero. Either
>   `GROWTH_PER_LEVEL` rises or the dungeons are re-fitted. Saves refund what was poured.
>
> - **Built** (2026-12-22, `src/run/moveBoard.ts`, `EssenceTab.tsx`): a board of 8 Early, 8 Mid (the
>   signature one of them) and 4 Late, read off the learnset in order and trimmed; a pool short of a tier
>   keeps fewer (Glyph, Crag). Prices are first-pass: **Early 30, Mid 80, Late 200**. A tier opens on the
>   COUNT known (6, 14), whether or not the form is picked. A bought move goes to the kit below four,
>   spare past it.
> - **The board is where the four carried moves are chosen** (2026-12-22, per user direction): a Battle row of
>   four above the shelves, an owned card carried or swapped in the Clash Royale way (tap, then the slot it
>   replaces). The hero sheet leads with the innate, the four read-only and a button to the board; its Moves
>   and Traits tabs are gone, Matchups a tab of its own.
> - **A hero joining or hired arrives knowing moves** (2026-12-22, per user direction): the pool moves its
>   learnset reached at its level, so a Lv 12 recruit may join with Mid open.
> - **Flagged, not decided:** an old save keeps the moves it learned by level, so its forms may be ready at once; its
>   poured steps come back as essence of the hero's element at their old price, and a held eraser as
>   150 coins. A pending eraser gift is dropped; Peekaboo now brings a box. The mastered innate on a
>   finished board is not built yet. `scripts/sim/essencePace.ts` now prices each form as the cheapest
>   buys to its count.
> Everything below about steps, caps, the pour and the eraser is superseded by this.
>
> **Every road costs the same, and first clears pay essence** (2026-12-22, per user direction). The tier prices
> made a road cost whatever its moves happened to be (Riptide 420, Cinder 265, Sprig 290), and the first form
> came at expedition ~50 or never. Three changes, with the first form aimed at **about level 20**:
> - **A road is priced whole, at 400** (`ROAD_PRICE`, `moveTree.ts`), split over the steps the starting kit
>   leaves to buy and dearer toward the form. This replaces the tier price on the roads only; the trunk, the
>   spurs, the meeting and the crown keep 30 / 80 / 200 and 10 / 25 / 60. A recruit who already knows moves on a
>   road pays that much less.
> - **A rank's first clear pays 50 essence** (`FIRST_CLEAR_ESSENCE`) in the element of a party hero the player
>   picks (`BountyPick`, raised on the way home, kept in the save as `bounty` until taken). The book's very first
>   clear pays none: Quill's gift of 100 stands for it.
> - **The dungeon that pays the starter's own element comes second** (`dungeonOrderFor`), which moves Riptide's
>   Coast ahead of the Forest that beats it. An old save keeps its order.
>
> Measured (`essencePace.ts`, 4 runs a starter, on the campaign's own learnsets): the first form at level 20 for
> Cinder (expedition 21), 20 for Riptide (26) and 18 for Sprig (15); the second at 29, 25 and 27 (expedition 63,
> 44, 36). Every run reached both. Directional: the pilot farms where it walls.
>
> **Decided (2026-12-22, per user direction): the board becomes a TREE** (mock `art/concepts/sphere-grid/branching.html`;
> FFX's sphere grid as the reference, fixed nodes rather than a blank canvas). **Built the same day:** `src/run/moveTree.ts` (the model), `src/data/moveTrees.ts`
> (Cinder, Riptide, Valor and Kappa authored, every other hero split off its pool by fit to each form),
> `src/view/campaign/MoveTree.tsx` (a scrolling night sky in the hero's element). A move opens once one below it is
> known; the meeting waits on a form; the last move masters the innate (`RosterEntry.innateMastered`), and the
> spheres land on `RosterEntry.treeStatGrants`. Forms a save already wears stay worn.
> **Revised the same day (per user direction): a sphere is a node of its own, BOUGHT** (`RosterEntry.treeSpheres`), at a third
> of the move above it (10 / 25 / 60, first pass, `SPHERE_PRICE`); the move waits on it, a road's spheres count toward
> its form, and mastery wants every sphere too. The kit swaps from a list: tap a carried move, pick a known one.
> **Roster pass, 2026-12-22 (per user direction): every road reads as its form.** A form that adds an element
> carries at least two of that element's moves on its side (`data/campaignPools.ts` adds them to the campaign's pools
> only, dropping what makes room on the board; the roguelike's pools are untouched). The derived row splits the crown by
> form as it does the roads, keeps the two roads the same length (an odd move out joins the meeting), and meets at the hero's own-element Mid that
> suits both forms most evenly. Riptide, Kappa and Valor's authored rows took Fire, Spirit and Light/Fire moves.
> `test/moveBoard` pins both rules.
> **Opened up simply, 2026-12-23 (per user direction):** a fresh tree showed a dozen open steps at once, and a
> starting move could sit halfway up a road. Now **a tree opens on two steps, the first of each road**:
> - **The trunk is the three moves a hero starts with**, with no gems between them, for every hero.
> - **A joiner knows its moves from the bottom up** (`settleOnTree`, `moveBoard.ts`): as many as its level
>   reached, the trunk first, then each road in turn, with the gems below them. Never the last move of a road,
>   so nobody joins with a form already open. Foes keep their learnset.
> - **Off-element moves wait for the first form**: the spurs hang beside the meeting, two at most, not off the trunk.
> - A save's gems that the tree no longer draws come back as essence. Moves it learned out of order stay learned.
>
> **Trees that make sense, 2026-12-28 (per user direction, off a playtest of Thane):**
> - **No gem or form raises a hand the hero hardly uses** (`idleHand`: three attacks to one or worse; a hero within 5
>   Attack and Intelligence at base is even on purpose). Its gem goes to the hero's next best stat. Six forms
>   moved their +50: Spellsword, Polarity, Hemlock, Gallows, Furnace and Hot Spring.
> - **A road's new element opens on an attack** of 55 power or less where it has one, **a Force waits for an attack of its
>   element, and a payoff for its setup** on the same road (`sensibleOrder`). Thane learns Icicle Thrust, then Undercurrent.
>   A payoff whose setup is on no road of its own is left alone: a partner can set it. `test/moveBoard` pins both.
>
> **Two moves to start, later on 2026-12-23 (per user direction):** a hero starts with two moves, and **the one step
> open on its tree is a guaranteed third**, the top of the trunk, at the Early price (30) whatever its tier. Buying it
> opens the two roads. It is the buy Quill's essence gift teaches (`docs/campaign-tutorial.md` §3a). Joiners above
> the starting level still arrive with the whole trunk, and a save's heroes keep every move they know. Simmed (60 runs a starter,
> directional), Rank I took 1.27 → 1.40 tries for Cinder, 2.32 → 1.87 for Riptide and 1.25 → 1.43 for Sprig.
> **Every starter's third move is an attack** (same day, per user direction): Riptide's is Siphon, which heals it for half
> the damage dealt. Refresh opens its Tidecaller road instead.
> **The essence jar** (same day, per user direction): the picked hero's essence stands in a jar in the banner, which never
> scrolls, and the same jar stands beside the button of an open buy card, a paler band showing what the buy would take.
> It stood on the hero shelf first and was moved off: it met the raised Essence tab and crowded the heroes, so nothing
> goes on that shelf but heroes. The fill is `n / (n + 200)`: it always rises and never reaches the brim. A buy pours
> drops from the banner's jar into the step (`EssenceJar.tsx`).
> **A step is bought by holding it down** (2026-12-30, per user direction, `pour.ts`): the jar empties into it, it fills and swells, and at
> full it is bought; let go early and it all runs back, nothing spent. 0.6 to 1.25 seconds by price, first-pass. A tap still
> opens the card, whose button is held the same way. A step the jar can't cover shakes its head.
>
> `test/moveBoard` holds two open steps for every hero at levels 5 (its third move bought), 12, 30 and 60. Measured (`essencePace.ts`, 2 runs a
> starter, directional): first form at level 17.5 / 18 / 16.5, a little under the target of 20.
> - **The fork is the first form.** From a short trunk the tree splits into two roads, one a form each, each
>   road holding the moves that play toward that form (Valor: a guardian road to Paladin, a striker road to
>   Forgeheart). Walking a road to its end opens its form. A starting kit may hold a move on each road.
> - **A first choice, not a final one:** the other road stays open, and its end is the second form. The
>   endgame still owns the whole pool.
> - **The roads meet at the signature**, which either form opens. The Late moves sit above it on two short
>   branches that close at the **mastered innate**, the top of the tree.
> - **Off-element moves** hang beside the meeting as spurs, on the way to nothing (off the trunk until 2026-12-23).
> - **Stat spheres** sit between moves, each a small fixed grant leaning toward its road's style (first
>   pass +2, about a level's worth over a road). They are steps toward a named move, never a choice on
>   their own, and the whole tree stays well under the level gap.
> - **The screen scrolls**, bottom to top, so the nodes can breathe; the mocks are too dense to ship as one
>   screen. Tier prices carry over; the 6 and 14 counts give way to the road ends.
> - **Each hero's tree is authored as data**: which moves sit on which road. Heroes whose two forms differ
>   mostly by element split their pool by element instead of by role.

**Decided (2026-12-17, per user direction): heroes grow on ESSENCE, one currency per element** (none
for Ink). It reverses the roguelike's ban on stat investment (§11): there a stat point vanished when
the run ended and Gems could be re-spread freely, so spending them was admin; here a hero built over
ten hours keeps what it was given. Pokémon's vitamins and EVs, Monster Hunter's materials and
Genshin's ascension materials are the anchors.

- **Every fight drops a pile of its dungeon's element**, a boss clear a big one. A pickup is a beat of
  its own: chunky piles, a tinkle that climbs in pitch, a counter that rolls up.
- **The wheel drives the farm.** Fire essence comes from a Fire dungeon full of Fire enemies, so the
  player brings Water heroes to grow the Fire ones. Farming widens the roster rather than narrowing it.

**Decided (2026-12-17, per user direction): essence also makes TOMES**, at the Library (§8). A tome
teaches one move and costs essence of the move's element, so a Water pile can go into a Water hero's
Wisdom or into a Water coverage move for a Fire hero.

**Decided (2026-12-17, per user direction): a tome is crafted once and kept.** It goes on the
Library's shelf for good, and every compatible hero learns it free after that. Essence pays to fill
the shelf, a collection goal, and a free re-teach lets the player try builds.

**Decided (2026-12-19, per user direction): essence is drawn as a crystal**, one per element and
Basic, the element's mark glowing inside (`art/campaign/icons/essence/`). **A sigil gets an icon of its
own**, never the essence's, so the drop that opens an Evolution never reads as a pile of stat currency.

**Built (2026-12-19, per user direction): essence is earned and shown at camp**, nothing spends it yet.
Every foe beaten leaves essence of its own element (Ink none), so the Forest pays Nature and Light;
it banks at once, so a loss never costs it. Per foe, by the dungeon table: 3 / 4 / 5 at Rank I and
6 / 7 / 8 at Rank II, ×4 on the boss floor — **first-pass figures, flagged for the designer**, sized
only to sit near a third of the coins. The camp shows all eight wheel crystals with what is held, an
element not yet found faint; Basic joins the row once held.

**The pour is BUILT (2026-12-19, per user direction, the mock's layout B: a row a stat on the sheet), after Pokémon's EVs** — a cap per hero and a smaller cap per stat,
so a build is two stats raised and the rest left bare. Mock: `art/concepts/campaign-icons/pour.html`.
- **A step is +5 to one stat, +15 HP**, so every figure stays a multiple of 5 (HP at 3 a point).
- **A hero takes 30 steps, at any level** (2026-12-21, per user direction, replacing `floor(level × 0.3)`:
  the essence economy is the gate, not the level): +150 points, about a fifth of a level-100
  hero, close to what EVs add to a Pokémon. **A stat takes at most 12 steps**, so at 100 the shape is two
  stats full and six steps spread. The 30 stayed when the level gate went, to keep that
  shape; nothing else bounds a hero's total.
- **A step costs `10 + 5 × steps the hero already holds`**: 10 for the first, 155 for the thirtieth,
  about 2,500 to fill a hero. Against today's drops (about 50 a Rank I clear) that is many clears a hero,
  which is the farm §15 means, and the dial to move.
- **Where:** on the hero sheet (§15), with a quiet crystal glint on a party portrait whose element
  is banked and whose cap has room. Three layouts are in the mock: hold a stat column, a row a stat
  with a crystal button, or a pour mode switched on from the crystal.
- **A pour is permanent.** A tap is one step, a hold repeats, slow at first, so a slip costs a step.
- **Built as proposed**, numbers and all (`src/run/essence.ts`); the glint and the held count are in.
- **The respec is an ERASER, an item, not a building** (2026-12-19, per user direction, BUILT). The first
  one drops on the first clear of the second dungeon's Rank II; from then on the sheet's Erase button
  spends one held or buys one on the spot for `ERASER_PRICE` = 150 coins (**first-pass, flagged**). It
  rubs out every step the hero holds and hands back all the essence they cost. Coins pay for it and
  essence comes back whole, so trying a build stays cheap in essence. Pokémon's EV-lowering berries,
  a late find, are the anchor. Open: whether erasers want a shop of their own once there is one.
- **A system teaches itself the first time it has something to do** (2026-12-19, per user direction,
  BUILT, `src/view/campaign/lessons.tsx`): Quill and the glove walk the taps one at a time, the rest of
  the screen held, and the lesson ends on its last tap, once an account (`CampaignState.lessons`).
  The lessons as they stand are in
  `docs/campaign-tutorial.md` §3a.
- **The hero sheet is three tabs** (2026-12-19, per user direction, BUILT): Moves, Essence and Traits (the
  passive above the matchups) under one banner of stats, the strip at the foot, swiped or tapped, one
  height for every page.
- **The Shrine sells the moment** (2026-12-19, per user direction, BUILT, `src/view/campaign/Shrine.tsx`):
  a hero who can evolve stands up front, large, lit by turning rays and rising motes under a pulsing
  *Can evolve!*; everyone else waits as small tiles behind. A tap raises that hero's two forms; a ready
  one is picked, then *Evolve into …* plays the run's evolution cinematic (`shared/EvolutionRite.tsx`,
  now shared by both modes) from the old look to the new.

**Proposed:**
- **Stats are poured on the hero sheet**, never on a screen of their own: hold a stat and essence
  flows into it, a step landing with a burst. Only that hero's element is shown there; the camp shows
  all eight as a row of jars.
- **A cap per hero**, rising with level so authored dungeon levels hold. The cap is what makes the pour
  a build ("Speed and Attack, Defense left bare") rather than pouring everything everywhere.
- **Tomes have a compatibility list per hero**, as Pokémon's TMs do, generous but real, so every hero
  doesn't end on the same best moves. Early tomes open with the Library, Mid with Rank II cleared,
  Late with Rank III.
- **The first tome of each element is on the shelf free** when its dungeon is first cleared.
- **Essence pays for Evolutions too**, replacing §9's per-element drops, and possibly item levels
  (§14), leaving coins to build the camp.
- **The Essence Box** (2026-12-18, per user direction, filed as an idea): a reward that pops open
  into a few piles of different elements, of different sizes, a burst moment of its own. It also
  eases the starter dry spell below. **Placed 2026-12-20 (§7a):** a treat on a fork, three piles, the
  first of a party element.

**Open:**
- The size of the cap, what a step of a stat costs, and whether the cap is per stat, per hero or both.
- Starter dry spells: a starter needs its element before its dungeon is cleared. Either the early
  dungeons drop a little of everything, or a building converts between elements at a loss.
- Whether a loss costs unsecured essence as well as coins (§10).
- Eight currencies is a lot to track; the hero sheet showing only its own element is the guard.

## 16. Recruiting

> **Replaced by Rescues (§16b), built 2026-12-22.** Meeting, wanderers, the Recruit Board and hiring below are history; the guide, the first dungeon and the interludes stand.

**Decided (2026-12-18, per user direction): meet, then hire.** A hero joins only once the player has
beaten it in a dungeon. Beating it puts it on the **Recruit Board** at camp, and coins hire it from
there. The coins make the currency matter, and the fight makes the hero one the player earned: Pokémon's
"the one I caught on Route 3", and the roguelike's contract ("it IS the enemy you beat").

**Decided (2026-12-18, per user direction): Solace and Dread leave the starting party.** A campaign
opens with the starter alone, and **the Rival walks beside it as a guide**. Then the Rival leaves, and
the next time it appears it is across the field. When it leaves was revised the same day (below).

**Decided (2026-12-18, per user direction): the early game is won with two heroes.** The first
dungeon at Rank I must be a walk for a starter and one recruit, the way a level-5 starter can't lose
to Route 1's Pidgey. The party grows to six over the campaign; it does not start there.

**Built (2026-12-18), every figure a first pass:**

- **The guide.** While the player owns one hero, the Rival (Quill) joins every fight on the player's
  side, at the starter's level, **as a Basic hero** (2026-12-23, per user direction; it was the element that beats the
  starter). **Quill is Basic wherever he appears early**: the guide, beside a Guardian through act 2 (`LAST_PLAIN_ACT`,
  Rank I of Chapters 3 and 4), and his first challenge (`Interlude.plain`). After that the Inkmaster writes him in an
  element as before. Measured on 60 fights each (directional): every early fight within two wins of what it was. **Its kit is neutral** (2026-12-19,
  per user direction, `GUIDE_KIT`): Quillstroke (Ink), Nib Thrust (Basic) and Howl (Basic, both
  allies ATK ▲ SPD ▲), nothing of its body's element. Its Water body once filled the kit with Snow
  Blast, which hits everyone else on the field and so hit Cinder for double; Cinder's Forest boss
  went from 41% to 61% a try with it gone (`scripts/sim/campaign.ts`). It earns no XP, carries no wounds,
  and while it walks with the player a dungeon's boss is the Guardian alone. Nothing is stored: the
  guide is read off the first dungeon's Rank I clear (revised below; it was the roster's size). It is
  the player's to command, like any party hero.
- **Wandering heroes.** On an expedition, one fight floor after the first may hold a hero beside one
  Doodle, at the floor's level. Every walk of a dungeon not yet cleared holds one; after the first
  clear, a walk holds one at `WANDERER_CHANCE` = ½. It is drawn from the heroes the player has never met whose element is one of
  the dungeon's (`DungeonDefinition.drops`), Light and Shadow at a third of the weight. Its face is
  on its floor from the moment the expedition starts, so the player sees who is ahead. Beating the
  floor meets it, for good, at once: there is nothing to bank.
- **The Recruit Board** stands at camp once a hero has been met. It lists every hero met and not yet
  hired, each at the level it was met, and the price. Below, the heroes of each open dungeon not yet
  met stand as silhouettes under the dungeon's name. A hire joins the party if a seat is free.
- **The price** was `HIRE_PRICE` = 50, then 25 more for every hero hired. **Replaced 2026-12-21 by
  Bookmarks** (§16a).
- **The starters are out of the draw.** The two the player didn't pick wait for a Rival beat.
- **The first dungeon's Rank I boss is the Guardian alone** (`DungeonRank.rival`, off there and on
  everywhere else). Measured below, the pair was the wall.

**Decided (2026-12-18, per user direction): the first dungeon follows the starter.** It is the one
whose element the starter beats: the Forbidden Forest for Cinder (Fire beats Nature), the Molten
Foundry for Rime (Water beats Fire), the Storm Coast for Crag (Nature beats Water). The rest keep their
order behind it.

**Built (2026-12-18):** a dungeon's ranks belong to its **place** in the campaign, not to the dungeon
(`DUNGEON_SLOTS`): whichever dungeon is first takes the first row's levels, coins and Doodle tier.
The order is derived from the chart (`dungeonOrderFor`, a dungeon's first element against the
starter's) and stored on the campaign (`CampaignState.order`); a save from before it keeps the Forest
first.

**Measured (2026-12-18, the sim's greedy pilot, 40 walks a line; directional):**

| Forest Rank I | With the guide | Starter and one recruit |
|---|---|---|
| Cinder | 37 / 40 | 40 / 40 |
| Crag | 38 / 40 | 28 / 40 |
| Rime | 1 / 40 | 4 / 40 |

- **The hallway fights are trivial**: about 120 of 120 won, most in one or two rounds. Singe kills a
  Rank I Doodle in one hit.
- **The Guardian and the Rival together were the wall**, not either one: with the Rival beside Elder
  Bough a starter and a recruit won 21, 2 and 12 walks of 40. Elder Bough alone, or the Rival alone,
  falls nearly every time. Halving Elder Bough's HP moved almost nothing.
- **Enemy level is no lever at the low end.** A boss at level 2, 4 or 6 measured the same: on the
  smaller growth roll (§6) a few levels change a body by a few points. Difficulty early on is the
  body and the matchup.
- **Rime can't walk the Forest.** Water against a Nature dungeon loses twice: the wanderer, a Nature
  hero, wins half its floors, and Elder Bough resists every Water hit. This is Charmander against
  Brock with no Mankey on the way. This is what moved the first dungeon to follow the starter.

**Measured again with each starter in its own first dungeon** (Rank I, 40 walks; directional):

| First dungeon | With the guide | Starter and one recruit |
|---|---|---|
| Cinder, Forbidden Forest | 37 / 40 | 40 / 40 |
| Rime, Molten Foundry | 5 / 40 | 13 / 40 |
| Crag, Storm Coast | 7 / 40 | 6 / 40 |

- **The floors now go the starter's way.** Rime beats the Foundry's wanderer 36 times in 40 (it was
  18 in the Forest), and every hallway is won.
- **The Dragon and the Kraken are the wall.** Elder Bough is a gentle first boss because of its kit,
  not its element: two of its four moves are a self-buff and a self-heal. The Dragon burns both
  heroes and swings Firebrand; the Kraken has a 95-Intelligence Maelstrom on both and a 90 Tsunami.
  The starter's advantage doesn't survive that. Taking out their Ink moves changed nothing. Cutting
  their HP to 60% and their offence to 70% brought Rime to 19 of 30 and Crag to 20 to 26 of 30.
- **The guide is always weak in the first dungeon.** It takes the element that beats the starter, and
  the starter beats the dungeon, so the dungeon beats the guide: the triangle closes on it.
- **Crag's start got harder.** Crag won 28 of 40 in the Forest with a recruit; it wins 6 in the Coast.
  Until the Guardians are answered, Cinder is the one starter whose first dungeon two heroes win.

**Decided (2026-12-18, per user direction): a Guardian is gentle at Rank I and much harder as the rank
climbs.** Its kit is set per rank on the dungeon (`DungeonDefinition.bossKits`); a rank with no kit
named fields the Guardian's own. Rank I is Elder Bough's shape on every Guardian: Warding Sigil and
Abide (a self-buff and a self-heal), then two Early hits of its element (Forest: Vine Lash and Seed
Shot; Foundry: Singe and Ember; Coast: Undertow and Splash). Rank II fields the full kit. Ranks III and
up get their own kits as they are built.

**Built with it: each campaign has its own seed** (`CampaignState.seed`, 0 on an older save). A walk's
draws came from the walk count alone, so every campaign met the same wanderers and Doodles; every
Rime met Forgewright on its first walk. The tables above were measured on that one draw.

**Measured with the gentle kits and varied draws** (Rank I, 40 walks; directional):

| First dungeon | With the guide | Starter and one recruit |
|---|---|---|
| Cinder, Forbidden Forest | 20 / 40 | 40 / 40 |
| Rime, Molten Foundry | 34 / 40 | 29 / 40 |
| Crag, Storm Coast | 38 / 40 | 32 / 40 |

- **The bosses are no longer the wall; wounds are.** The rest is the third floor of six, so the
  starter carries two fights' wounds, often the wanderer's, into the boss. Cinder's guided losses walk
  in with about 220 HP missing. The guide is built fresh every fight and never carries any.
- **A rest just before the boss** (fight, fight, fight, fight, rest, boss; measured, not built):
  every boss won, 26 to 39 of 40 guided and 35 to 40 with a recruit. The losses left are the
  wanderer, worst for Cinder's guided walk (27 of 39), where the Water guide meets Nature heroes.

**Decided (2026-12-18, per user direction): the opening.** A very simple tutorial, then a recruit,
then the first real dungeon as the starter, the recruit and the guide. The guide leaves soon after,
the first dungeon scores a second recruit, and the player builds from there. The Recruit Board comes
with a few regulars.

**Built (2026-12-18):**
- **The tutorial is one fight.** Picking the starter goes straight to Quill's one line, which names
  the element the starter hits hard, then the starter and Quill against two Doodles of the first
  dungeon's element at level 3 (`DungeonDefinition.tutorialDoodles`, `TUTORIAL_LEVEL`). A loss
  costs nothing and is played again. A win pays `TUTORIAL_COINS` = 50, exactly the first hire, and
  goes straight to the board (`CampaignState.tutorial`, true until won; false on an older save).
- **The board opens with three regulars** (`BOARD_REGULARS`): Crimson (Fire caster), Kappa (Water
  fighter; Riptide until it became a starter, 2026-12-18) and Mordrax (Nature fighter; Fang until he
  became Basic, 2026-12-19), at the starting level. They are on the board, never wanderers.
- **The guide stays until the first dungeon's Rank I boss falls** (`isGuided`), so that dungeon is
  walked three strong. The clear's report carries Quill's farewell (`FloorWon.guideLeft`).
- **The second recruit** is that dungeon's guaranteed wanderer. Its Rank I walk pays 80 coins and the
  second hire costs 75: the hero just beaten, or one of the two regulars left.

**Measured (2026-12-18, greedy pilot, 30 walks a line; directional):** the tutorial won 270 of 270.
The first dungeon as starter, regular and guide:

| Starter | Crimson | Riptide | Fang |
|---|---|---|---|
| Cinder, Forbidden Forest | 30 | 29 | 30 |
| Rime, Molten Foundry | 30 | 30 | 27 |
| Crag, Storm Coast | 30 | 29 | 30 |

With the 2026-12-18 starters (30 walks a line): Cinder 30 / 30 / 30, Riptide in the Foundry 30 / 30 / 29, Sprig on
the Coast 30 / 30 / 30, against Crimson / Kappa / Fang; the tutorial 270 of 270.

Three heroes spread the wounds that were the wall with two, so the rest's place no longer decides the
first dungeon. Not yet measured: the second dungeon, the first walked without the guide.

**Tensions:**
- **The regulars are the one exception to meet-then-hire.** They are shown on the board like any met
  hero; if they should read apart (no level, a mark), that is a later call.
- **The guide is one element, the boss Rival another.** The guide takes the starter's counter; the
  Rival beside a Guardian is still the Location's covering type (`docs/guardian-pairs.md`). Once the
  Rival is a person with a team, the two should be one body.
- ~~**The price only climbs.**~~ Retired by Bookmarks (§16a). §3 wants the collection easy after the campaign. Capping the price, or
  letting it fall once the campaign is cleared, is the likely fix, decided by playing.
- **A met hero joins at the level it was met.** Hired late, it is far behind; the gap-scaled XP
  (§6) is what brings it up.

**Open:**
- **Where the rest sits** in a dungeon's line: after the second fight (today) or just before the boss.
  Less pressing now that the first dungeon is walked three strong.
- **The second dungeon without the guide**, the first walk the player makes alone.
- **The guide's element** in the first dungeon: the counter to the starter (the rivalry), or one that
  stands up to the dungeon.
- **A duplicate.** Wanderers are drawn only from heroes never met, so a met or owned hero never
  wanders again. §6's "a duplicate becomes XP" has nothing to act on yet.
- ~~**The two starters not picked**~~: the Rival's to give. Decided 2026-12-19 (§17): Quill's challenge.
- **Hero-specific conditions** (Suikoden's recruitment requirements) for a few special heroes.
- **Whether the board's silhouettes say more** than the dungeon: the floor, the rank, a hint.

### 16a. Bookmarks (BUILT 2026-12-21, DELETED 2026-12-22 for §16b, per user direction)

**Hiring a hero never costs coins.** A hire spent the same coins as a box, an item or a candy, so every
recruit was a box not bought, and the hero is the one purchase that changes who the player is. The hire
gets a currency of its own, the way Palettes got Paint Drops (§8b): a **Bookmark**, laid in a hero's
page to keep them in the Book.

- **A hire costs one Bookmark** (`BOOKMARK_PRICE`). **A prized hero costs two** (`PRIZED_BOOKMARK_PRICE`):
  the two starters not picked, and every hero met at a Rival beat (`CampaignState.prized`), Suikoden's
  special recruits. Scarcity, never power: a two-Bookmark hero is no stronger than any other.
- **No rising price.** The roguelike's +20 a contract worked inside one run of six; across a collection
  of seventy it is a soft cap on collecting and a tax on trying someone new. Pokémon never raises the
  price of a Poké Ball. This retires §16's tension "the price only climbs".
- **Meeting stays free.** Meet-or-pass is unchanged; the Shop's recruits list everyone met, each with
  its price in Bookmarks.
- **Where they come from:**
  - **The opening fight pays one** (`TUTORIAL_BOOKMARKS`), the first hire, as its coins did. It keeps
    its 50 coins.
  - **A rank's first boss clear pays one** (`FIRST_CLEAR_BOOKMARKS`), beside its Paint Drops: one rule.
    The first dungeon's Rank I pays the second hire, as its 80 coins did.
  - **Sketchbook notes**: Quill Bested 2, Second Reading 1, Quill Bested Again 2.
  - **Never sold for coins.** Selling them would bring the clash straight back.
- **A save from before Bookmarks** holds what the rules would have paid it, less one a hire made:
  the opening fight if won, and one a rank cleared.

**First-pass, flagged:** every count above. About twenty ranks' first clears and five notes are some 25–30
Bookmarks against about seventy heroes, which makes the hire a real investment.

**Proposed, not built:** the Library chapter's resident brings Bookmarks as its gift (a librarian), once
that chapter has a resident.

**Open:**
- **Is the whole collection reachable?** The Sketchbook reads like a Pokédex, and a finite supply walls it.
  The likely answer is a slow repeatable faucet after the main path (an Elite on a repeat walk, at a low
  chance), so completing it is a long tail, not a wall.
- **Coins lose their biggest sink.** Income will run ahead of the Shop until the buildings soak it.
- **Reserve space.** With hires scarce, a hire into the reserve should never be refused: §8's unlimited
  reserve.

### 16b. Rescues (DECIDED and BUILT 2026-12-22, per user direction)

**A new hero is rescued, never hired.** Under §16 and §16a the payoff was split: the face was known
before the walk, the win said "New recruit!" without giving one, and the Shop charged for a hero already
beaten. A rescue is a risk taken on the trail, with the hero as the prize. Nothing is added to the combat UI.

**Decided:**
- **The Inkmaster's magic has taken the hero**, who fights as a mini-boss version of themselves.
- **It is a choice on the trail, after the Rest**, so what it costs is carried to the Guardian.
- **Winning frees them for the walk; clearing the dungeon keeps them.** Falling at the Guardian loses them.
- **A freed hero is seen on the trail and never fights** beside the party.
- **Bookmarks and hiring at the Shop are removed**, the Recruit Board with them.
- **A rank holds a capped number of rescues**, so an over-levelled party can't collect everyone at
  Rank I: a complete file means every rank walked. **100% must always be possible.**
- **Who is rolled at random, by element** (same day, per user direction), so every file meets heroes in its own
  order. A rescued hero is crossed off every later roll. One passed or lost goes back in, and the next walk
  rolls again. Only the elements are authored, never the heroes.

**Built** (`src/run/campaignRescue.ts`):
- **One rescue a walk**, on the floor right after the Rest.
- **The stop is an ink blot until the Rest**, then shows who it is: name, level and inked figure.
- **Two scenes.** The ink bursts off on the victory screen (*Freed!*); after the Guardian the hero has a screen of
  its own (`HeroHome`). A loss shows them inked again: *The ink took Crimson back.*
- **A freed hero walks behind the party's token** and stands in the party strip, off its bars.
- **The mini-boss** keeps its element and wears the ink (`INKED_LOOK`), with one Doodle beside it, one Elite affix,
  `RESCUE_LEVEL_BONUS` 2 and `RESCUE_HP` ×1.75. **Both figures are a first pass, flagged for the designer.**
- **The other side of the fork is a treat**, so passing costs nothing but the hero. A rank with nobody
  left to free forks a treat against a fight, as a walk with nobody to
  meet always did.
- **After the opening fight two heroes stand beside Quill and the player picks one**, free (`OpeningPick`), never
  one of the starter's own element. Fang is the first dungeon's rescue, unforked, with no affix and
  `GUIDED_RESCUE_HP` ×1.25.
- **Quill's challenges stopped paying their counters.** The last still gives the two passed-over starters.
- **Fang's mark is on Wild's Edge** (2026-12-23, §17), the one rank with a spot that is authored.
- **Spots left show as ink marks** under each rank in the book and on the set-out page, clear once freed.
- **Notes that paid Bookmarks** pay Essence Boxes or Paint Drops (first pass).

**Two to choose from (DECIDED and BUILT 2026-12-28, per user direction).** Progression felt on the rails: one hero was
offered a walk, against a treat, so the player accepted a hero and never picked one.
- **The fork after the Rest holds two inked heroes, of two elements while the rank has them, and one is freed.**
  The other goes back in the pool. Only the freed hero's spot is spent, so 100% stays possible (`drawRescues`).
- **Each shows element and role on the bubble, and a card** (innate, moves, forms) to compare before picking.
- **The treat stays, between them**, so a hurt party can still pass. A plain two-way fork was tried first and dropped the
  same day: with a mini-boss on every walk the sim needed 3.3 tries at the second chapter where it had needed 2.0 (the
  Fire starter; 6.2 against 4.3 for Water).
- **A lone hero left at a rank forks against the treat**, as before. Wild's Edge is unchanged: Fang, alone.
- **Quill explains the first pair** (`CHOICE_LESSON`), once.
- **To watch:** a player who can choose may never try the heroes they pass.

**Which chapter comes next (§16c, DECIDED and BUILT 2026-12-29, per user direction).** Once Wild's Edge falls, the book's
next page is *Where to next?*: the two chapters past the opening, one to be picked (`chapterChoice`, `pickChapter`).
- **The two are the pair the starter's road already held**: the chapter it beats, then its own element's.
- **The pick comes next and the other right after it.** They trade places in `state.order`, and levels, pay, the keeper and
  the gyms all go by place, so nothing is missed and nothing is re-tuned.
- **Each road shows** its Guardian, its Reader, its elements, and the party with the lead pick's arrow against that
  Guardian. Tapping one stamps *Chapter 2* on it and *Chapter 3* on the other, which is how the page says the other follows.
- **The arrows are there because the roads are not equal at first.** In the sim the chapter the starter beats took 1.4 to 4.7
  tries as Chapter 2 and the other 4.9 to 6.1. **Over both chapters the two orders came out close**: Fire 13 and 13 tries, Water
  14 and 15, Nature 11 and 8. The sim buys no moves and holds no items, so only the comparison is worth reading
  (`scripts/sim/campaign.ts --other`).
- **Wild's Edge keeps its own Doodles** whichever is picked: they are read off the starter, not off the second place.
- **A campaign already past either chapter is never asked**; one that has only cleared Wild's Edge is.
- **Open:** whether later chapters should be picked in pairs too.

### 16d. Cleaning a freed hero (DECIDED and BUILT 2026-12-30, per user direction)

Heroes filled the collection too fast, and Paint had nothing to do before the Shop but pile up for a run of Palettes. **The win
stops the ink; Paint washes it off, and only then does the hero join** (`src/run/campaignCleaning.ts`).

- **The price climbs**: 15 for the first, 15 more for each one after, 150 from the tenth on (`CLEAN_STEP`, `CLEAN_CAP`). The cap is a
  plain Palette's price, so from there it is a new hero or a stronger one. A free first six was turned down: a price that
  starts from nothing reads as a rule changing.
- **Asked right after the win**, so a hero who opens the next roadblock can still do it on the same walk. Paint found on the
  walk is spent before the bank's, since a fall would spill it. On a trail the hero is kept by the clear, and asked for then.
- **The win never says "free"** (2026-12-30, per user direction): the ink *lets go*, and the hero is *rescued*, still inked. They are only
  clean once the Paint is spent.
- **The player sees the Paint spent** (same day, per user direction, `PaintWash.tsx`): the purse moves to the middle and throws ten globs
  at the hero, its count falling with each. Each clears the ink where it lands, and the last, biggest one, in the hero's own colour, clears the face. About three
  seconds whatever the price; a tap skips it.
- **One not paid for waits at camp, still inked, and is never lost.** Two stand by the trees, the first with the price over its
  head once there is the Paint; tapping either reaches everyone waiting, in any order. The Collection lists them all.
- **They join at the level they were freed at**, however long they waited, and cannot fight or open a roadblock until then.
- **Free**: the starter, the second hero, and everyone who joins through the story or a Reader's rematch.
- **A save from before keeps everyone it has.** Its next price counts every hero already rescued.
- **Palettes come later**: Nibbit is saved in Chapter 4, at about 19 heroes, where the Shop used to open on 1,600 Paint saved.
  Essence Boxes at the counter move with it.

Every fight won once, every find taken, everyone cleaned:

| After | Heroes | Paint earned | On cleaning | Left |
|---|---|---|---|---|
| Forest, first area | 4 | 480 | 150 | 330 |
| Forest | 10 | 1,615 | 825 | 790 |
| Foundry | 19 | 3,145 | 2,175 | 970 |
| Storm Coast | 28 | 5,300 | 3,525 | 1,775 |

**Both figures are first-pass.** To watch: whether the win still feels like the prize, and whether a run of losses leaves a
player with heroes they can't afford. Later chapters are still trails, so their income is a guess.

**The count (2026-12-22, off the content).** 89 heroes: the starter, the two others and Quill come from the
story, and Fang from the first dungeon. That leaves 84 to place, over 27 ranks (nine dungeons, I to III;
the Library has no elements and holds none).
- **Three a rank is 81, three short; four at each of the Ember Savanna's ranks makes 84 exactly.**
- **Each rescue spot has one element**, and an element has as many spots as heroes. Then any order of rolls
  reaches everyone. (One pool shared by a dungeon's elements does not: it stranded about four heroes a file.) A map also holds visitors of other elements (2026-12-30, `docs/exploration.md` §5b).
- **A test holds it**: every element has at least as many spots as heroes. A new hero fails it until its
  element has a spot more.

Spots by dungeon, over its three ranks (first pass):

| Dungeon | Spots |
|---|---|
| Forbidden Forest | Nature 7, Light 2 |
| Molten Foundry | Fire 5, Steel 4 |
| Storm Coast | Water 6, Arcane 3 |
| Ember Savanna | Fire 5, Basic 4, Water 3 |
| Necropolis | Spirit 6, Water 3 |
| Clockwork Vault | Steel 5, Shadow 4 |
| Holy Sanctum | Spirit 5, Light 4 |
| Runepeak | Arcane 7, Nature 2 |
| Blighted Shrine | Shadow 4, Steel 4, Arcane 1 |

- The opening hero is one of three, so its element has a spot to spare on that file.

**Measured (2026-12-22, 900 walks' stops, a full party at the rank's level, each fought fresh; directional):**

| | Fight | Rescue | Elite | Guardian |
|---|---|---|---|---|
| Rank I | 98% | 94% | 98% | 99% |
| Rank II | 96% | 92% | 96% | 88% |

A rescue runs 11 rounds against a fight's 8, so its price is the wounds carried to the Guardian. On the guided
first walk Fang is won 92–96% of the time.

**Tensions:**
- **Three a rank means three clears of every rank**, where the campaign asks for one: at least 84 cleared
  walks for a full file. **Accepted** (2026-12-22, per user direction): it is the game's long-term goal.
- **A third of the spots sit at Rank III**, most of them postgame. Anyone may be last, so a player can finish
  the story without ever seeing a given hero.
- **Passing is a reroll**, at the price of the walk so far.
- **A rescued hero joins at its rank's level**, so a Rank I hero freed late needs the gap XP (§6).
- **Old saves**: every hero already beaten joins at the level it was met, and Bookmarks go. The passed-over
  starters still wait for Quill's last challenge.

## 17. Interludes

> **A second, villainous rival is DECIDED, and their first meeting is BUILT** (2026-12-31, per user direction, `docs/second-rival.md` §4a): Arcane, Steel and Spirit with some Shadow,
> while Quill keeps Fire, Water and Nature with some Light and Basic. The doc proposes that it takes over Quill's level 30 rematch.

**Decided (2026-12-19, per user direction): an interlude boss stands between the early game and the
midgame.** Pokémon's gym badges and Monster Sanctuary's keepers both put a real boss in front of new
ground. The first one is **Quill's challenge**: the Rival with a team of its own, in front of the
fourth dungeon. Its reward was **the two starters the player didn't pick**; since 2026-12-20 they come from the last challenge.

**Built (2026-12-19), every figure a first pass:**

- **Where it stands.** A card of its own on the Expeditions tab, between the third dungeon and the
  fourth (`CHALLENGE_PLACE`), with Quill and the two starters on it. It opens on the third
  dungeon's Rank I clear; the fourth dungeon (the Blighted Shrine in every order) opens only once
  it is beaten, and says so.
- **The fight.** Quill, Basic since 2026-12-23 (the starter that beats the player's stands beside him, so the counter
  is still on the field), with his own two attacks and the best of the Basic chapter-3 slate (`plainQuillFor`), leads beside
  one starter, the other on the bench. The starters stand at `CHALLENGE_LEVEL` = 14, Quill two over
  as at a Guardian. The party fights whole, from camp.
- **A loss costs nothing**; Quill's line asks the player to come back stronger. Leaving the fight is
  the same.
- **A win** pays boss XP, puts both starters on the board at level 14, and opens the fourth dungeon
  (`CampaignState.interludes`). A save from before it that has already walked the fourth dungeon
  counts it beaten.

**Measured (2026-12-19, both sides on the sim's AI, 40 fights a line; directional):** a party at
level 14 (the starter, the rest a level under) wins

| Party | Cinder | Riptide | Sprig |
|---|---|---|---|
| Three | 10 | 15 | 11 |
| Four | 15 | 24 | 22 |
| Five | 29 | 34 | 30 |

So it is a wall for a short party and a fair fight for a full one. Quill's counter element was aimed (he is Basic here now)
at the starter, which is why Cinder (Fire into a Water Quill) wins least.

### Wild's Edge, the opening chapter

**Decided (2026-12-23, per user direction): Wild's Edge is the first map, ahead of the first real chapter.** Greta
could stand two walks into a new campaign, against a party of three. Pokémon's Route 1 is the anchor: a map with
no gym on it, and then the first town.

**Built (same day), every figure a first pass:**

- **The same opening for every starter** (`DungeonDefinition.opening`, `OPENING_DUNGEON_ID`): Quill's guided lessons, Fang, the
  Manticore. One rank, no Reader, no Rival. It is Chapter 1; the camp is no longer a chapter, so the Library stays past
  Chapter 10 and every later chapter keeps its number.
- **Order:** Wild's Edge, then the dungeon the starter beats, then its own element's, then the rest as before.
- **Its fights** are one Basic Doodle (Gnubble, Hornlet, Pecklet) beside one the starter beats, borrowed from the chapter
  after it (`floorEncounter`), so the triangle is still what the lessons teach.
- **The Manticore is Basic** (Gore for Reed Slice), so no starter is weak to it and none hits it hard.
- **It pays only Basic Essence**, a straight 50 more on the first clear with no pick: about 97 on the first walk, which
  buys Fang's third move and the step after it. **Fang is its one rescue** (§16b), his mark a star once he is home.
- **Levels.** Wild's Edge fights at 4–7, its Guardian 6. The first real chapter's Guardian is 9 and its Reader 10, the next's 11
  and 12; Chapter 4 on is unchanged. The first real chapter has **no Rival at Rank I**: with him it was won 21 to 39%
  of the time by a party of three or four.
- **Gnubble moves into the camp** (§8b), with a box of Basic Essence.
- **Old saves.** A party past its first chapter has Wild's Edge cleared behind it. One still in the guided opening comes
  home to start there, its walk lost.
- **The Library is unchanged**: the Manticore is in no pair there, and his page is no ink line of the Hands'.

**Measured** (`scripts/sim/campaign.ts`, 40 runs a starter, directional): Wild's Edge takes 1.1 to 1.5 walks and its Guardian falls 87
to 93% of the time; the chapter after it takes 1.1 (Sprig, the Coast), 1.3 (Cinder, the Forest) and 2.6 (Riptide, the Foundry).
**Watch:** Riptide's Foundry, and that the Manticore and the Ember Savanna's Sunmane are both Basic lions.

### Quill's rematch

**Decided (2026-12-19, per user direction): a second interlude at level 30**, and with it the shape of
the rest: **the campaign ends at level 50**, and the rematch gates **new dungeons** for the
stretch from 30 to 50, other Locations rather than higher ranks of the same four. The boss is
**Quill's full team**, Pokémon's Champion rematch.

**Built (2026-12-19), every figure a first pass:**

- **Where it stands.** A card after the Blighted Shrine, opening on its **Rank II** clear. It guards
  the fifth place in the order, which holds no dungeon yet, so until one is built a win opens
  nothing past its star. Both interludes are rows of one table (`INTERLUDES`): a place, the rank
  that opens it, a level, a slate chapter and a team.
- **The fight.** Quill at 32 in the starter's counter element on the chapter-4 slate, beside
  **five heroes of the elements that beat the party's**, taken in party order and cycled, never one
  held, met or a starter (`counterTeam`), all at 30. A full six against six. The card shows Quill
  alone: the team is drawn at the fight.
- **A loss costs nothing**, as at the first.
- **A win** pays boss XP and two Essence Boxes (its note). The five joined the Recruit Board until rescues
  (§16b). **Flagged**: the user hasn't chosen the rematch's reward.

**Measured (2026-12-19, directional, 40 fights a line):** a party of six at level 30 (the starter,
the rest a level under) wins 15 / 11 / 14 (Cinder / Riptide / Sprig), at 33 17 / 11 / 21, and a
party of five at 30 7 / 3 / 2. That makes it a wall about twice as steep as the first interlude.

**A tension to watch:** the team is drawn against the party fielded at the fight, so changing the
party re-drafts it, and the player can't out-pick it, only out-play it. Seeded, so a retry with the
same party meets the same team.

**Open:**
- ~~**The dungeons past it.**~~ The Necropolis, the Holy Sanctum and Runepeak (all 2026-12-20, below) fill 31–52.
- **The rematch's reward**, past the five on the board.
- **The ending at 50**, and whether a third interlude stands in front of it. ~~Third interlude~~: built, before Chapter 10 (below).
- **Its own scene.** It fights on the fourth dungeon's ground with the boss music; an arena or a
  cinematic of its own is later work.
- **Copy.** Quill's lines are a first draft, written to the fellow prisoner of §12: made to stand in the
  way, never a willing servant.

### Quill's last challenge

**Decided (2026-12-20, per user direction): a third mandatory challenge, before Chapter 10.** Two fights
of his own, both in the first half, was too few for a rival. **The starters the player passed over stay
on his team** in the rematch and here, as they stood with him at the first challenge.

**Built (same day), every figure a first pass:**

- **Where it stands.** In front of Chapter 10 (place 8, the Blighted Shrine), opening on the Vault's
  **Rank II**. A save that has already walked Chapter 10 keeps it open (`dungeonOpen` skips the gate
  for a chapter already cleared).
- **His team** (every interlude, `interludeTeam`): a size, filled first with the starters the player
  doesn't hold, then counters to the party (`counterTeam`). The challenge is the two starters, as
  before; the rematch is the starters and three counters. A starter hired off the Recruit Board is
  no longer his, and a counter takes its seat.
- **The fight.** Quill at 62 beside five at **60**, five levels over the Vault's Rank II boss, where
  the rematch stood four over its gate. **Every one is evolved and armed** (`finest`): each wears one of
  its two forms and holds a late-tier item of its element, Quill too. Meant as the hardest fight before
  the Library.
- **A win** opens Chapter 10, brings the two passed-over starters home at 60 (§16b) and fills a Sketchbook note
  (*Quill Bested at Last*, two boxes). A loss costs nothing.
- **The starters join only after it** (2026-12-20, per user direction), so they stand with Quill in all
  three fights. They walk in as Quill's other heroes did not: no fee, no rescue.
- **His lines** set up the ending: "That was everything it had to give me. Next time it won't need a
  team. It'll just need me."

**Not measured.** Level 60 and the late items are the dials if it's a wall rather than a test.

### The Necropolis, the fifth dungeon

**Decided (2026-12-20, per user direction): the Necropolis is the first dungeon past Quill's rematch**,
picked over the Frozen Reach, the Holy Sanctum, the Dreaming Spires and the Thunder Aerie. **Its boss
drops its own two elements, Spirit then Water**, like the four before it. Ink still has no sigil: no
player hero is Ink, so one would open nothing.

**Built (2026-12-20), every figure a first pass:**

- **Its place.** Fifth in every order (`DUNGEON_ORDER`; no starter beats Spirit, so it never moves to
  the front), and an old save gets it appended. The rematch guards place 4, so `dungeonOpen` keeps it
  shut until `quillsRematch` is won; no new rule was needed.
- **Its ranks** (`DUNGEON_SLOTS`, fifth row): Rank I fights at 31–34, the Skeleton King and its Rival at
  33, recommended 32, chapter 4's Mid Doodles; Rank II at 41–44, boss 43, recommended 42, chapter 5's
  Late Doodles. Coins 30 / 120 and 45 / 180; essence 7 / 28 and 10 / 40. The levels between 34 and 41
  are left for the next dungeon.
- **The Skeleton King's Rank I kit** is Warding Sigil, Abide, Spooky Slice and Soul Rend: §16's shape,
  but its two hits are Mid, not Early (2026-12-20, per user direction; two Early hits at level 33 read as
  too soft). Spooky Slice is the physical hit and can Haunt; Soul Rend is the magical one and drains.
  Neither is in its own kit, which Rank II fields.
- **Its Doodles and its seven hallway fights** are in `docs/doodles.md` §5f.

**Not measured.** The sim hasn't walked it. It needs a level-30 party, and the rematch in front of it
is the wall.

### The Holy Sanctum, the sixth dungeon

**Decided (2026-12-20, per user direction): the Holy Sanctum follows the Necropolis**, picked over the
Thunder Aerie, the Frozen Reach and the Dreaming Spires, because no boss before it is Light. **Its boss
drops its own two elements, Light then Spirit.**

**Built (2026-12-20), every figure a first pass:**

- **Its place.** Sixth in every order (`DUNGEON_ORDER`; no starter beats Light). No interlude guards
  place 5, so `dungeonOpen` opens it on a Necropolis Rank I clear, as the first four open in turn.
- **Its ranks** (`DUNGEON_SLOTS`, sixth row): Rank I fights at 35–38, the Seraph and its Rival at 37,
  recommended 36, chapter 4's Mid Doodles; Rank II at 45–48, boss 47, recommended 46, chapter 5's Late
  Doodles. Coins 35 / 140 and 50 / 200; essence 8 / 32 and 11 / 44. It closes the gap the Necropolis
  left between 34 and 41, and Rank II runs past 44 toward 50.
- **The Seraph's Rank I kit** is Warding Sigil, Abide, Holy Slice and Radiant Beam: two Mid hits, as the
  Skeleton King's, one physical that can Daze and one magical that rarely does. Neither is in its own
  kit (Hallow, Smite, Sunlance, Blinding Flash), which Rank II fields.
- **Its Doodles and its seven hallway fights** are in `docs/doodles.md` §5g.

**Not measured.** The sim hasn't walked it.

### Runepeak, the seventh dungeon

**Decided (2026-12-20, per user direction): an Arcane boss comes next, and the Thunder Aerie is
reframed as Runepeak.** Storm is no longer a type, and Arcane is the mana element (`docs/element-verbs.md`
§3b), so the storm becomes magic: rune-stones float over the peak, and the Roc wears runes. Picked over
the Wizard's Tower and the Mana Grotto, which would each have needed a new boss. **It keeps Nature as
its second element, and its boss drops Arcane, then Nature.**

**The reframe** (the id stays `thunderAerie`, so saves and tables are untouched):

- **Name and omen:** Runepeak; "Every stone on this peak is carved with runes, and the ones that are
  finished float." Its weather is drifting sigils, not lightning.
- **The Roc's moves** lose their storm names: Storm Lash is **Rune Lash**, Ionize **Rune Scatter**, Ion
  Cascade **Rune Cascade**. They already wrote and read Runes. Skyfall stays: the Roc dives. The names
  change everywhere these moves appear, heroes included.
- **Art:** the trail painting gains floating rune-stones (an inpaint of the sky alone, the rest
  pixel-identical); the arena trades its storm clouds and lightning for a sunny sky and its nest for a
  rune standing stone; the Roc gains violet rune markings on its wings. The arena rolls are in
  `art/concepts/runepeak/` (A shipped). The old Guild Hall interior still shows lightning; the campaign
  never draws it.

**Built (2026-12-20), every figure a first pass:**

- **Its place.** Seventh in every order; it opens on a Holy Sanctum Rank I clear.
- **Its ranks** (`DUNGEON_SLOTS`, seventh row): Rank I fights at 39–42, the Roc and its Rival at 41,
  recommended 40, chapter 4's Mid Doodles; Rank II at 49–52, boss 51, recommended 50, chapter 5's Late
  Doodles. Coins 40 / 160 and 55 / 220; essence 9 / 36 and 12 / 48.
- **The Roc's Rank I kit** is Warding Sigil, Abide, Shock Slice and Stunning Bolt: two Mid hits that
  write Runes, one physical and one magical. Neither is in its own kit, which Rank II fields.
- **Its Doodles and its seven hallway fights** are in `docs/doodles.md` §5h.

**Not measured.** The sim hasn't walked it.

**Arcane loses its storm names (2026-12-20, per user direction).** Every Arcane move that read as weather or
electricity is renamed for runes and spells. Only the names change: ids, numbers and pools are untouched, so
saves are unaffected.

| Was | Now | | Was | Now |
|---|---|---|---|---|
| Rising Static | Rising Runes | | Shock Slice | Sigil Slice |
| Jolt | Rune Dart | | Overcharge | Overwrite |
| Charge | Quicken | | Thunderbolt | Runebolt |
| Zap | Mote | | Storm Surge | Battle Runes |
| Storm Arrow | Rune Arrow | | Ionic Zap | Quickspell |
| Stormpiercer | Spellpiercer | | Static Charge | Attune |
| Thunderclap | Sigil Strike | | Stunning Bolt | Binding Bolt |
| Chain Lightning | Spellchain | | Ride the Lightning | Phase Strike |
| Electric Burst | Spellburst | | | |

Quicken also clears a collision: Charge was a move and the name of the Charges mechanic. Binding Bolt never
stunned. Kept: Rune Lash, Rune Scatter, Rune Cascade, Skyfall, Tailwind (wind, and the Gale Boots' move too).
**The Doodle line** is Arcling, **Arctail** and **Aether** (were Voltail and Stormfront; Arcling's *arc* is
Arcane's already). Its ids follow its names, so the sprites were renamed with it; a Doodle fought is kept by
type, so no save loses one. **Redrawn the same day** (per user direction): Arctail's fluffy tail carries
violet runes, and Aether is a mist of drifting runes with rune-stones orbiting its fists, no lightning or rain;
their violet stays through the paper recolour (`ACCENTS`). **Still storm-named:** the hero Tempest, some passives and signatures
(Charged Air, Stormkite…), the Staticrab and the Storm Coast, and the shelved Trials'
cover lines that call the column Storm.

**Quill is redrawn** (2026-12-20, per user direction): the old sprite was busy and sloppy, with a faceless
head and ragged edges. The new one keeps his black hair, cream coat, red scarf and giant white quill, drawn
flat and low-detail with a clear face. Picked from simpler drafts after detailed redraws read as too busy;
the rounds are in `art/concepts/redraws/`.

**The Roc's entrance line** lost its storm the same day: "The thunder was never the storm" is now "Every
rune on the peak turns to face you."

### The Clockwork Vault, the eighth dungeon

**Decided (2026-12-20, per user direction): a Steel boss comes next.** Steel was the one wheel element no
boss held, and the three Guardians left (the Wendigo, the Sphinx, the Manticore) each repeat one, so it is a
**new place with a new Guardian**: the Clockwork Vault, a sealed vault of clocks and gears, and the
**Automaton**, a wind-up knight. **Its second element is Shadow**, by the rule "the element with the least
representation otherwise": Fire has the fewest Doodle lines, but Steel and Fire is exactly the Molten Foundry's
pair, so the next-fewest, Shadow (two Doodle lines and one boss), was taken. **Its boss drops Steel, then Shadow.**

**Built (2026-12-20), every figure a first pass:**

- **A campaign-only place.** `LocationDefinition.campaignOnly` keeps it out of every roguelike pool
  (`locationPool`, the itinerary, the Trials' and Gauntlet's arenas, `locationForType`), so the shelved
  run needs no road scenery, events or hall for it. It has a song of its own (a music box over a ticking clock).
- **Its place.** Eighth in every order; it opens on a Runepeak Rank I clear.
- **Its ranks** (`DUNGEON_SLOTS`, eighth row): Rank I fights at 43–46, the Automaton and its Rival at 45,
  recommended 44; Rank II at 53–56, boss 55, recommended 54. Both are chapter 5's Late Doodles, the first
  Rank I that is. Coins 45 / 180 and 60 / 240; essence 10 / 40 and 13 / 52.
- **The Automaton** (`enemies.ts`): Steel, HP 720, ATK 100, DEF 100, INT 70, WIS 60, SPD 40, on the champion
  line. Its kit is the wind-up: **Juggernaut** (ATK ▲▲ DEF ▲▲, SPD ▼), **Onslaught** (100, ATK ▲▲ on the hit),
  **Swinging Chain** (70 on both heroes) and **Overheat** (70 magical, Sunders its target, recoil), the one
  magical move the champion rule asks for, which strips whatever the player wound up in answer. The answer is
  to strip the winding first: Sunder, Cold Iron, or a hard magical hit into its Wisdom.
- **Its Rank I kit** is Warding Sigil, Abide, Metallic Blade and Cog Slam: two Mid hits, **both physical**,
  where the bosses before it hit once on each side. Its Int is its weak hand, so a magical Mid would be a dud.
- **Its Rival** is the Shadow apprentice, the only own type left once Steel is the Guardian's.
- **Art:** the Automaton is a brass-and-steel knight with a clock in its chest, a wind-up key and a chain
  flail; the arena is the vault's hall with the great clock door, and the trail painting is built out of
  the arena (a taller view of the same hall), so the two match. Drafts are in `art/concepts/vault/`.
- **Its Doodles and its seven hallway fights** are in `docs/doodles.md` §5i.

**Not measured.** The sim hasn't walked it.

### The Ember Savanna, and the Blighted Shrine as Chapter 10

**Decided (2026-12-20, per user direction): Chapter 10 is an existing dungeon moved to the end, and the new
dungeon takes its place in the middle.** The last chapter before the Library should feel like an endgame,
so **the Blighted Shrine** (Yugzulach, Shadow) moves from Chapter 5 to Chapter 10, and **the Ember Savanna**
takes Chapter 5. A dungeon's levels belong to its place, not to the dungeon (`DUNGEON_SLOTS`), so a move costs
only its Rank I boss kit.

**The Savanna is Fire and Light** (per user direction). Fire was the thinnest element: one Doodle line (the
Kindler) and one boss drop. Basic, with none, was offered and passed over. **Its boss drops Fire, then Light.**

**Built (2026-12-20), every figure a first pass:**

- **Order:** Forest, Foundry, Coast, **Savanna**, Necropolis, Sanctum, Runepeak, Vault, **Shrine**. Quill's
  challenge still sits before Chapter 5 and his rematch behind its Rank II, now the Savanna's.
- **A ninth slot** (Chapter 10): Rank I fights at 47–50, boss 49, recommended 48; Rank II at 57–60, boss 59,
  recommended 58. Coins 50 / 200 and 65 / 260; essence 11 / 44 and 14 / 56. The Library comes after it.
- **The Shrine's Rank I kit** moved up a tier: Shadow Slice and Umbral Beam (Mid, one on each hand; Yugzulach
  hits equally hard with either), where it had Umbra Bolt and Backstab. Its hallway fights now run through
  act 5 (`THROUGH_FIVE`), or none would be drawn at its new level.
- **Sunmane** (`enemies.ts`): Fire, HP 680, ATK 100, DEF 70, INT 90, WIS 55, SPD 65, on the champion line.
  A lion that hits with either hand: Kindle, Molten Lash, Backdraft (both heroes) and Heat Haze. The Dragon
  is the slow Fire wall; Sunmane is the fast one. Rank I: Warding Sigil, Abide, Sear and Flare Up (Early).
- **Its Rival** is the Light apprentice. It is campaign-only (`campaignOnly`), and it has its own song.
- **Art:** Sunmane is a lion with a mane of living flame; the arena is a trampled clearing at sunset with
  wildfire smoke on the horizon; the trail painting was painted from the arena so the two match. Drafts are in
  `art/concepts/savanna/`.
- **Saves:** a saved campaign keeps its order and appends a new dungeon at the end, so an existing save meets
  the Savanna as Chapter 10 and keeps the Shrine at 5. New campaigns get the new order.
- **Its Doodles and hallway fights** are in `docs/doodles.md` §5j.

**Not measured.** The sim hasn't walked it.

### The Inkmaster's Library, the End of the Book

**Built (2026-12-20, per user direction), every figure a first pass.** The rules it builds are in §13.

- **Its place:** always the last chapter (`finale` on the dungeon, `finaleLast` on every order, saved ones
  included), shown as *The End of the Book* with no type badges. One rank: fights at 61–64, the Inkmaster at
  65, recommended 63. Coins 80 / 320, essence 16 / 64. No drops and no Doodles; the halls are all Guardians.
- **The gauntlet:** Rest, then four Guardian floors, then the Inkmaster. Each Guardian floor offers two pairs
  of the chapters' Guardians (`stockGauntlet`). Later floors are drawn on arrival, and a Guardian fought on
  the walk is never drawn again, so a walk meets 8 of the 9. A pair pays boss XP and essence, and coins ×2
  (`PAIR_COIN_REWARD`). The trail shows the floors ahead as unread pairs.
- **The last fight:** the Inkmaster's two Hands lead (`libraryHands`, `enemies.ts`): Left HP 760, ATK/INT
  110, DEF/WIS 70; Right HP 920, ATK/INT 90, DEF/WIS 85. They write every other chapter's Guardian type
  as their lines, in the order the player crossed them (`lineOf`), the Last Page's verb. **Quill is
  benched behind them**, built as his challenge is, countering the starter. The fight reads as the Hands' own:
  boss bars, *The last fight* banner, a closed hand when one falls.
- **The ending** (`BookEnding.tsx`, `data/bookEnding.ts`) plays once, after the first clear: the Hands sink,
  the writing hand drops its pen, and Quill steps forward to say he is free and what that costs him, then
  comes apart into letters. The Inkmaster's face is seen once (a hood with a blank-page face and an inked
  smile, `art/campaign/ending/inkmaster.png`) and writes *Ah. Someone finished it.* The desk book closes and
  writes *The End*. The credits list each chapter's place and Guardian, the party, and Quill, then the camp.
- **Art and sound:** the trail painting is the opening's own library, doubled. The arena is a lectern
  between shelves over a checkered floor, raised so the enemy row stands on the tiles. Drafts and in-fight
  comparisons are in `art/concepts/library/`. Its song is a slow D-minor triangle tune.

**Open, for the designer:**

- **The Library opens like any chapter**, once the Shrine's Rank I is cleared. A gate on every chapter's Rank II is the other reading.
- **The credits name no author.** Add a line for yours if you want one.

**Decided (2026-12-20, per user direction): Quill is gone after the ending, until the true ending.** The true
ending is the Library at level 100, and in it **the player writes him out**. Per user direction he then comes
back to camp **and** joins as a hero you can field, **illegal in PvP**; as **Ink** (per user direction), since
he was made of the book.

**Built (same day), every figure a first pass:**

- **Gone** (`quillGone`): from the Library's first clear to its true ending's, Quill never visits camp. His
  interludes are behind the player by then, so nothing else needs him.
- **The level 100 Library** is the Library's Rank III since 2026-12-22 (§7b; it was Rank II, open as soon as the credits roll), `TRUE_ENDING_RANK`:
  every fight and the Inkmaster at 100, coins 100 / 400, essence 20 / 80. The same gauntlet, and the book
  writes Quill back onto the bench behind the Hands.
- **The true ending** (`BookEnding` with `truly`) plays on its first clear. The Hands sink and the pen drops,
  but this time it stays on the floor. Quill says the book wrote him back in and the same end waits, and he
  starts to come apart. Then the scene's one choice, **Write him into the margin**: the pen writes his name
  beside the lamp, his letters come back, and he stays. The Inkmaster says *Ah. A reader who writes back.*
  The book shuts and the game returns to camp; the credits don't roll a second time.
- **The hero** (`quillHero`, `data/apprentice.ts`): Ink, his apprentice line (550, every grade B), his two
  attacks, and an Ink pool off the slate that never takes the Hands' own moves (`QUILL_POOL`). He joins at
  level 100, into the party if a seat is free. He sits in `rosterHeroes` and the campaign's learnsets
  (`campaignProgression`) but in no roguelike pool, and `PVP_BANNED_HERO_IDS` names him for any PvP mode
  (none exists yet). Once he has joined, the Library's last fight no longer fields him.

**Open, for the designer:** Ink hits every element 2× and takes ½× from nothing, so in PvE he is the strongest
attacker in the party. That is the reward for a level 100 gauntlet; whether it is too much is a playtest call.

**Not measured.** The sim hasn't walked it.

### Every element before the rematch

**Decided (2026-12-21, per user direction): every wheel element is met before Quill's rematch**, so each one
has its moment early and his team can draw on all eight. The Savanna was the only dungeon between his first
two fights and added no new element, and Spirit and Shadow were first met past level 30 and 43.

**Built (same day), every figure a first pass:**

- **Order:** Forest, Foundry, Coast, *Quill's challenge*, **Necropolis** (Spirit), **Clockwork Vault**
  (Shadow), *Quill's rematch*, **Ember Savanna**, Sanctum, Runepeak, *Quill's last challenge*, Shrine,
  Library. The rematch moved to place 5 and opens on the Vault's Rank II; the other two interludes stand.
- **The level table** (`DUNGEON_SLOTS`) re-fit for two dungeons between levels 14 and 30 and three between
  30 and 60. Chapter 5: Rank I 15–18 (boss 17), Rank II 23–26 (boss 25). Chapter 6: 19–22 (21), 26–29 (28).
  Chapter 7: 31–34 (33), 41–44 (43). Chapter 8: 36–39 (38), 47–50 (49). Chapter 9: 41–44 (43), 53–56 (55), so
  the last challenge's gate is unchanged. **Flagged:** the rematch at 30 now stands two over its gate's boss,
  where it stood four.
- **Rank I kits moved down a tier:** the Skeleton King takes Phantom Strike and Wisp, one on each hand; the
  Automaton Cog Bop and Heavy Blow.
- **The Savanna is Basic, over the starters' triangle** (revised the same day, per user direction): a
  savanna is beast country, and Basic had no home. **Sunmane is Basic**, a lion: Howl, Maul, Scale Rake and
  Gore, and Claw and Pounce at Rank I. Fire, Water and Nature fill its halls, three fights borrowing
  the Coast's and the Forest's lines (Wallow, Tall Grass, Watering Hole); Scarabright (Light) left. Its Rival is
  Fire, the first of its other types, since a Basic Guardian has no weakness to cover.
- **The Shrine is Shadow, over the other triangle**: Arcane, Spirit and Steel, Steel borrowing the Vault's
  Tocklet and Lockjaw (Candlelit, Reliquary). The two mixed chapters frame the second half, the Savanna opening
  it and the Shrine closing it. **These two are the only dungeons with four elements.**
- **The tally:** every element, Basic included, leads exactly one dungeon; every wheel element stands as a Rival
  at least once (Arcane twice).
- **Its Basic Doodles** (same day): Gnubble, Hornlet and Pecklet, the last its mender, and Sunmane redrawn with a
  golden fur mane (`docs/doodles.md` §5j). **Sunmane is all Attack** (per user direction): Basic has one magical move below
  Late, so 40 of his Intelligence moved to Attack, 140 / 50, the most Attack of any Guardian; all of it
  would have been 190, nearly double the next. Primal Roar, his one magical move, went for Gore (Pounce at
  Rank I, a tier down), so he swings nothing with the Intelligence he kept. He is the one Guardian exempt from
  "a full kit on both pipelines" (per user direction, `test/guardians.test.ts`): Defense alone answers him.
- **Saves** keep their order. On an old order the rematch now stands one place later than it did.

**The Savanna moves up and the rematch back** (2026-12-22, per user direction). Fire's second source of essence was
three dungeons away, so Cinder's second form took far longer than the others'. The Savanna pays all three starters.

- **Order:** three starter dungeons, *Quill's challenge*, **Ember Savanna**, Necropolis, Clockwork Vault, *Quill's
  rematch*, Sanctum, Runepeak, *Quill's last challenge*, Shrine, Library. The rematch guards place 6 and opens on the
  Vault's Rank II, so every element is still met before it (`test/campaign.test.ts`).
- **Levels**, by place (Rank I / Rank II, boss in brackets): Savanna 15–18 (17) / 23–26 (25); Necropolis 19–22 (21) /
  25–28 (27); Vault 22–25 (24) / 26–29 (28), then the rematch at 30; Sanctum 32–35 (34) / 45–48 (47); Runepeak 39–42
  (41) / 53–56 (55), then the last challenge at 60. Rank III, the Shrine and the Library are unmoved.
- **Measured** (`essencePace.ts`, 4 runs a starter, directional): the second form at expedition 45 for Cinder, 43 for
  Riptide and 35 for Sprig, from 63 / 44 / 36; the first at level 18–21.
- **Watch:** two dungeons now cover levels 30 to 60, where three did. The first three chapters' Rank III fills it (§7b).
- **Saves** keep their order, but levels and the rematch go by place: on an old order the sixth dungeon stands lower
  and comes before the rematch.

## 18. Items on a steady pace (2026-12-28, per user direction)

A player reached the Ember Savanna, Chapter 5, holding only the Heart Locket: the road's one item stop stood on the rescue's fork at one
in three, so it was rarely there and always cost a hero to take.

- **A rank's first clear pays one item** (`prizeFor`), shown on the set-out page. It is for an element the roster fights with, the
  chapter's own elements first; early tier, then mid from act 4. Rank III still pays its Guardian's own.
- **A repeat clear pays one only while the player owns fewer items than ranks cleared**, so an older save catches up one clear at a time.
- **The road's item stop is one in two until the player owns six**, one a party member, then one in three.

## 19. Kitsu and Crimson no longer share a road (2026-12-28, per user direction)

Both chose between Fire and Fire/Spirit. **Kitsu is Fire/Spirit from the start**: Trickster keeps that, **Maplefox** is
Fire/Nature. **Crimson** keeps Pyroclasm and trades Cinderveil for **Emberweave**, Fire/Arcane. A save wearing a replaced form reads
back in the new one (`REPLACED_FORMS`), its learned moves kept.
