# enemy-levels.md — Enemies are levelled, not stepped

> **STATUS: BUILT 2026-09-15, per user direction.** An enemy's one stat axis is its **level**,
> rolled through its growth grades exactly as a Guild hire's is, set **per node** off the
> player's par, and **shown** — on the scouted chips, the node dossier and the fight nameplate.
> The act-step curve, the node-kind stat bonuses and the champion multiplier are deleted. §4's
> figures are a first pass fitted by the sim to hold the previous run shape (§6); §7 lists the
> invariants this reverses. §5's loadout seam is BUILT and wired for gear only, from Act 4.
> **Since then:** the Guardian's shape is set per act (2026-09-30, `GUARDIAN_ESCORTS_BY_ACT` =
> one escort in Acts 1–2 and two after, `CHAMPION_GRADE_BY_ACT`; two every act again since
> 2026-10-16, per user direction, so the champion always walks on from the bench), and the run went to **four
> acts** (2026-10-02, `docs/xp-overhaul.md` §5): Act 5 is the finale, Act 4's champion grows on C,
> and `ACT_LEVEL_ADJUST` is now Act 1 −2, Act 3 +2, the rest 0. The tables below were measured on
> five acts; their Act 5 column is history.
> **2026-10-05 (per user direction, Base read as too easy):** an enemy's full kit now swaps an
> Early move for a later band's offer (`enemyKitWithOffer`, `src/run/enemyGen.ts` — it froze at four
> Early moves), gear is `ENEMY_GEAR_BY_ACT` = one item in Act 3 and two in Act 4, and Act 4's term
> is +2. Measured (2000 runs, seed 1): full-clear 90.8 → 88.7% skilled, 49.3 → 45.3% chart; Act 4
> 99.5 → 97.7 / 98.1 → 89.2%; the finale unmoved.
> **2026-11-02 (per user direction, Cycle I "slightly harder"): an enemy picks its offers like a
> player.** Each schedule offer rolls `ENEMY_OFFER_CHOICES` = 3 moves from the band and takes the
> best by `enemyOfferScore`: power × STAB, ×0.7 for a move off the hero's offensive stat (none for a
> mixed attacker within 10), ×1.2 a spread, ×0.8 a second attack in the same type and category;
> one support move for an attacker, two for a hero whose Wisdom tops both offensive stats. It was
> one random move, so kits held off-stat moves, three support moves, and Early filler into Act 4.
> The protected starting attack is kept (pruning it was offered and not taken). Measured (1000
> runs, seed 7): greedy 67.4 → 67.5% full-clear (Act 2 95.4 → 92.9, Act 4 92.2 → 93.7, finale
> 84.9 → 87.0); chart 22.0 → 17.9% (Act 2 75.0 → 70.9, Act 4 80.6 → 77.2, finale 56.4 → 51.3).
> The skilled pilot's late gain is likely the contract hero, which is the enemy beaten and so
> arrives with the better kit too. It reaches every Cycle; Cycle IV's warbands still force theirs.
> **2026-12-01 (per user direction): the Guardian is the act's peak.** Since the seats overhaul
> every act holds three hero fights (`skirmish`) where it held Doodle hallway fights, and with HP and
> Mana carrying they compounded into the wall while the Guardian won 97–100% at a stat ratio of
> ~2.0 (skilled pilot). `ENEMY_LEVEL_OFFSET.skirmish` 0 → **−2**, `boss` (the escorts) −3 → **−1**,
> the champion still `CHAMPION_LEVEL_BONUS` = 2 over them; Act 1's −2 act term came off, since the
> offset now does its job (it would have floored Act 1's hero fights at level 1). Levels by act —
> hero fights 2-3-4 / 7-8-9 / 15-16-17 / 20-21-22, champion 8 / 13 / 21 / 26. Measured (300 runs,
> seed 1): greedy act clears 77.5 / 40.6 / 34.9 / 13.6 → **79.0 / 58.2 / 42.0 / 22.4%**, the finale
> 7.7% (13 entered); chart 42.3 / 8.7 / 0 → 42.3 / 20.5 / 26.9%. Hero fights win 92 / 84 / 78 / 69%
> (greedy). **The Guardian is still won ~100%** at a stat ratio of ~2.0: two levels on its escorts
> do not move a fight of three bodies against six. Making it the peak needs a structural lever
> (bodies, the champion's line), not a level — open, the designer's call.

---

## 1. Why

Enemy strength came from two abstract axes bolted onto `evolutionStatGrants`: a node-kind bonus
(Elite +10 to two stats, Guardian +20 to three) and an act-step curve (`ACT_STEP_CURVE`, +30 a
step over `[0, 0, 4, 8, 13]` steps), with a ×1.3 multiplier for the Guardian's champion. Enemies
also carried a level (`ENEMY_LEVEL_BY_ACT`, 6/12/17/22/26) — but it was inert for stats: "no
growth rolls, so it is kit depth only." So the number the player could have read said nothing
about the fight, and the number that decided the fight was one the player could not read.

Meanwhile a Guild hire already did the thing: `levelUpEntry` rolls a hero's grades up to its
level on arrival. Every Titanspawn line carries authored grades (for the companion). The
machinery for "an enemy is a hero at a level" existed; it was not pointed at enemies.

## 2. The rule

**An enemy is a `RosterEntry` built the way a hire is.** Its level is rolled through its
definition's growth grades from 1 (`enemyGen.ts growTo` → `levelUpEntry`), its Mastery pips
come off the act (`masteryForAct`, unchanged), its kit is walked off its schedule
(`rollLevelProgression`, unchanged). `evolutionStatGrants` on an enemy holds only the
encounter's optional flat `statGrants` (a test lever since the scripted first act was deleted). A contract hero is therefore *literally* the enemy you beat:
level, growth, Evolution, kit — the same fields a roster hero has, no side channel.

Three bodies, one rule:

| Body | Base line | Grades | Level |
|---|---|---|---|
| Hero-pool enemy | the hero's 550 | its own 28-budget line | the node's (§4) |
| Titanspawn | its tier's 200 / 400 / 600 | its line's 28-budget line | the node's |
| Guardian's champion, Endbringer | its authored 550 | **`CHAMPION_GRADES`, all E (budget 7)** | escorts + `CHAMPION_LEVEL_BONUS` |

The champion line is the one content decision here. A champion is **front-loaded**: authored
at full strength, so its level buys it little. On hero grades the Act 2 Guardian measured 67%
cleared against 85% before (§6) — a 550 body growing 9 points a level over two Mid escorts
doing the same is more than Act 2 can carry.

## 3. Shown

- **Scouted chips** (`SquadSelectScreen`): the level on the figure's corner, as the player's
  own slots wear it — "Lv 16" against the squad's "Lv 15".
- **Node dossier** (`nodeFacts.ts`): an *Enemies · Lv N* row on every encounter node, first,
  with *the Guardian Lv M* as the boss row's note; the stale "+10 to 2 stats" lines are gone.
- **Fight nameplate** (`CombatantCard.level`, both sides): "Lv 16 Brimstone" over the bars, so
  the gap reads at a glance. Dim, so the name stays the plate's subject.

## 4. The level

`enemyLevelFor(kind, act)` = the player's **par entering that node** + a per-kind offset
(`ENEMY_LEVEL_OFFSET`, `src/run/difficulty.ts`) + **the act's own term** (`ACT_LEVEL_ADJUST`,
2026-09-15, per user direction: Act 1 −2, Acts 3 and 5 +2). Par and not the live roster: the tile
can promise the level before the fight, and a player ahead of par earns the easier one. The kind
offset shapes a row of the map; the act term shapes the run — it was added after gear absorption
(`docs/gear-absorption.md`) had lifted full-clear eight points and left Act 1's fork as the wall
(Skirmish 68%, Elite 64%) with Acts 3 and 5 near-clean. A level is a fine dial: ~4 points of act
clear at Act 1's par, ~1 at Act 5's. Measured: Act 1 50 → 58%, Act 3 98 → 96, Act 5 90 → 88, the
Act 1 Guardian unmoved at 77% (its escorts were already at the level floor — that fight is the
champion's body: the Manticore then traded 10 Attack for 20 HP, `data/enemies.ts`, and the
fight measured 82%, Act 1 62%).

| Node | Offset | Act 1 (−2) | Act 2 | Act 3 (+2) | Act 4 | Act 5 (+2) |
|---|---|---|---|---|---|---|
| player par entering opener / fork / Guardian | — | 1 / 5 / 6 | 8 / 10 / 11 | 14 / 15 / 17 | 19 / 20 / 21 | 24 / 25 / 26 |
| `fight` (opener) | −3 | 1 | 5 | 13 | 16 | 23 |
| `battle` | −2 | 1 | 8 | 15 | 18 | 25 |
| `skirmish` | 0 | 3 | 10 | 17 | 20 | 27 |
| `elite` | +1 | 4 | 11 | 18 | 21 | 28 |
| `boss` escorts | −3 | 1 | 8 | 16 | 18 | 25 |
| champion (escorts +2) | — | 3 | 10 | 18 | 20 | 27 |
| finale (Endbringer) | +2 | | | | | 30 |
| *Guild hire, for reference* | | 2 | 9 | 15 | 20 | 25 |

Read across a row of the map: **the Skirmish is at your level, the Elite a step over, the
opener under, and the Guardian is beaten on its body, not its level** — a 550 champion over
the act's tier of escorts, sitting a level under you. The Elite's contract outranks a hire on
level in every act; the Skirmish's ties it in Acts 2 and 4 and outranks it in 3 and 5 (Act 1's
sits under, and is not the contract a hire competes with).

**The Elite fields one more body than the Skirmish** (2026-10-26, per user direction, for playtest:
players took the Elite every time). `ELITE_EXTRA_ENEMIES` = 1, on top of Act 1's roster cap: five
against the Skirmish's four from Act 2, the roster plus one in Act 1. It pays 3 Gems to the
Skirmish's 2 (`docs/gems.md` §4).

**Revised 2026-11-20, per user direction, to pay back the cut reward row** (`docs/run-loop.md`
"Two reward rows"): **no fight fields more bodies than the player has, in every act**
(`encounterHeroCountOverride`; it was Act 1 only, on the premise that the roster is full by Act 2,
which stopped holding when the Recruit node became the only way in), and **the Elite's extra
body starts in Act 2** (`ELITE_EXTRA_ENEMIES_FROM_ACT`): in Act 1 it fields the Skirmish's count.
Measured on 3,000 runs against the two-row layout: Act 1 59 → 70%, Act 2 31 → 46%, Act 1's Elite
50 → 75%. What to watch: whether Act 1's Elite is taken every time again, and whether a small
roster becomes a strategy now that it always means a small enemy party.

**From Act 2 an Elite's enemies carry one more item** (2026-10-26, per user direction: the extra
body measured −8 points of Elite wins in Act 1 and only −1 to −2.5 after). `ELITE_EXTRA_GEAR` = 1
from `ELITE_EXTRA_GEAR_FROM_ACT` = 2, on the Elite's own curve a tier ahead, capped at the three
sockets: 1 / 2 / 3 items in Acts 2 / 3 / 4. Chosen over a stat bonus, which the node kind no
longer carries (below), and over a higher level offset. A contract keeps what it fought in, so an
Elite's contract arrives better armed too.

**Why the Guardian sits under par.** The old curve paid Acts 1–2 *zero* steps and Act 2 was
still the wall. A level cannot pay zero: the lowest honest reading of a Guardian is a few
levels under the player, and that is where the fit landed (§6). The escort tier
(`SPAWN_TIER_BY_ACT`, Mid from Act 2) is a step function — Early escorts at Act 2 measured
91–94% cleared, Mid 70–79% — so the level is the fine dial and the tier the coarse one.

## 5. The loadout seam

`EncounterOptions.loadout: EnemyLoadout` — `{ gear?: rarity weights, passiveIds?: [...] }` —
applied to every enemy the generator builds (`applyLoadout`), the champion included, and the
same shape the opener's escorts already used for their item (`escortLoadout`). `RosterEntry`
already carries both fields and the scout sheet already lists equipment, so nothing new is
stored or drawn.

**Wired today: gear only, from Act 3** (`ENEMY_GEAR_BY_ACT`, `enemyLoadoutFor`): one item in
Act 3 and two in Act 4 (no two of a family, `EnemyLoadout.gearCount`) per hero-pool enemy, Guardian escort and champion, rolled on the node's own rarity curve
(`LOOT_SOURCE` — the Elite's and the Guardian's a tier ahead). A contract hero keeps the piece
it fought in (`docs/gear-absorption.md` §7). Passives are the seam's other half and nothing hands them out yet.

Why gear has to exist at all: level alone falls behind. The player's stat total in Act 5 is
base + growth + up to three items + four Banners + Boons + a Class; an enemy at Act 5's level
has base + growth. The old curve's 13 steps (+390) covered that gap by fiat; a level cannot
(the cap is 30), and the sim shows it — Acts 4–5 at 82 / 97% cleared with levels alone. Gear
is the axis that grows the way the player's does, because it is the player's axis.

## 6. Measured (sim pass 9, 3000 runs, seed 1, greedy pilot)

| | baseline (steps) | levels only, first table | **shipped** |
|---|---|---|---|
| full-clear | 43.6% | 20.3% | **42.4%** |
| Act 1 / 2 / 3 / 4 / 5 cleared | 85 / 85 / 96 / 76 / 82 | 67 / 50 / 88 / 76 / 92 | **79 / 79 / 98 / 76 / 92** |
| Guardian, Act 2 / 4 / 5 | 85 / 76 / 82 | 52 / 76 / 92 | **81 / 77 / 92** |

The first table (Skirmish +1, Elite +2, escorts +1, champion +3, hero-grade champions, no
gear) was the honest one and halved the full-clear: a level is worth more than a step's stat
total says, because a grade concentrates growth in the stats the body swings with where a step
spread +10 over random stats with HP double-weighted. The shipped table gets back to the
baseline's full-clear with the Guardian a little under par, the champion front-loaded, and gear
from Act 4.

The two dials this pass left for playtest have both been acted on:

- **Act 1 at 79% (was 85).** Answered by the act term (§4, Act 1 −2) rather than `skirmish` −1,
  which would have put a Skirmish contract a level *under* a hire from Act 3 — the inversion
  `test/recruitment` guards.
- **Act 5 at 92% (was 82).** Act 5 was deleted with the move to four acts; the last seal is
  Act 4's, whose champion grows on C.

## 7. Locked invariants this reverses

| Was | Now |
|---|---|
| "Encounters scale by act on two tracks … an accelerating `ACT_STEP_CURVE`" | One axis: level, per node, off par. `ScalingTrack`, `BASELINE_ACT`, `ACT_STEP_*`, `CHAMPION_STEP_MULTIPLIER`, `ENEMY_LEVEL_BY_ACT`, `ENEMY_LEVEL_LAG` are gone. |
| Elite +10×2, Guardian +20×3 node-kind stat bonuses | The kind sets the SIZE and the level offset; no stat bonus. |
| "level is inert for a Guardian's champion" | A champion grows — on `CHAMPION_GRADES`, all E — and carries gear from Act 4. |
| "an enemy spawn never rolls [its grades]" (`titanspawn.ts`) | Every spawn rolls its line's grades to the node's level. |
| "a contract hero arrives at the act's enemy level (6/12/17/22/26)" | At its NODE's level: the Skirmish's is par, the Elite's par + 1. |
| "a contract hero outranks a hire on level" (strict) | The Elite's outranks; the Skirmish's never trails (ties from Act 3). Finished-vs-raw and Mastery still separate them. |
| `BrokenSeal` snapshots `statGrants` only | Also `growthStatGrants`, so the finale fields the champion at the growth it was beaten at. Save v17. |
| `generateFinaleEncounter` rolls nothing | It rolls the Endbringer's growth, at the node's seed. |
