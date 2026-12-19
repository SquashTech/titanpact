# evolution-classes.md — An Evolution is a Class

**Status: BUILT 2026-12-09, per user direction.** Every path carries a Class (`EvolutionPath.evolutionClass`,
the table in `src/data/progression.ts`), the move is pinned per path and checked against the Class by
`test/evolutionClasses.test.ts`, the screen is variant B, and the Class glyph sits on hero cards and
fight nameplates (`ClassBadge.tsx`). Comparison page: `art/concepts/evo-classes/index.html`.

## 0. Why

The Evolution is the run's biggest moment and its hardest screen. Three form cards each carry a name,
a star, a sprite, type chips, a "loses X" tag, an Atk ⇄ Int tag and two reward rows; a tap opens a
showcase with the whole move tile, the passive's rules text, the stat swap and a "Copies can teach"
pool. Comparing three paths fairly means reading all three showcases. The player should be able to
pick what looks most fun in a few seconds.

One-sentence path pitches were tried on paper and rejected (per user direction): they read as
marketing copy. A **Class** says the same thing in one learned word.

Reference: **Fire Emblem promotions.** A Cavalier picks Paladin or Great Knight, and the class name
alone says what it becomes; a promotion grants the same things to every unit that takes it.

## 1. The rule

**An Evolution path is a Class.** It pays three things, and only three:

1. **The look** — the path's sprite, as now.
2. **The type graft**, on two of a hero's three paths, as now.
3. **The Class's move**, always the same KIND of move (§2).

**No path passive.** The deep passive moment is the mastered innate at rank 10 (`docs/ranks.md`).

**An off-stat Class move raises its hand** (2026-12-09, per user direction). The 12-09 playtest found
57 of 252 paths pinning a damaging move on the hero's weaker offensive stat by 20 or more. Grizzly's
Animal Spirit on Ursa (Intelligence 15) previewed 19–23 against Claw's 155+. Re-picking an on-stat move
of the same Class cost too much: Widow's 100-power hit became a 25, 14 paths changed Class, 11 had
nothing, and some off-stat moves are the path itself (Spellsword, Ursa Major). So the move stays, and
the path **raises the weaker of Attack and Intelligence to the stronger**, base and growth, derived
live so growth cannot reopen the gap (`EvolutionPath.matchesOffense`, `matchedOffenseDelta`,
`OFF_STAT_GAP` = 20). The form card says so: *INT matches ATK*. It is the one stat a path grants,
and the old rewire's successor. A swap would have stranded the rest of the kit.

The Class stays on the hero for the run as a small wordless glyph beside its type icons
(the quiet-mark rule), so a team's shape reads at a glance. Enemies evolve by the same rule, so a
scouted Blaster says *expect spread damage*.

## 2. The Classes (first pass)

| Class | Its move | Classifier (test) |
|---|---|---|
| Striker | One heavy single-target hit | damage, single enemy, no self-cost |
| Blaster | Hits both enemies | damage, both enemies |
| Burner | Marks a foe | lands any element's mark on a foe (since 2026-12-19, `docs/element-verbs.md` §7a; it was damage over time) |
| Hexer | Weakens or locks a foe | a stat drop on a foe, or Daze, Freeze, a Rune or Sunder |
| Bulwark | Shields or taunts | Shield, Provoke, Barrier or Ice Shell |
| Mender | Heals | a heal, or Renew |
| Trickster | Moves first or gets out | priority, or switches the user out |
| Berserker | Pays for power | recoil, an HP cost, or a self-Burn |

Eight, each with its own icon and colour, learned once. **A hero's three paths are three different
Classes.**

### Which move: the best of that kind in the path's type (option B)

The Class's move is **the strongest move of its kind in the path's type** — the graft's type on a
graft path, the hero's own on the third — that the hero does not already know. Mid tier first, then
Late, then Early. Picked once per path at authoring time and pinned, so the card and the dossier can
show it and it never re-rolls.

Option A — one generic move per Class that wears the hero's type (the old `typeFollowsUser`
precedent) — is fewer things to learn and is the fallback if B reads as noise in play.

### A type cannot reach every Class — and that is the point

Counted 2026-12-09 off the current slates: no type has a move of every kind. Fire, Storm, Nature,
Shadow and Mech have no Shield move; Frost, Iron, Stone, Shadow, Arcane and Mind no heal; Berserker
exists in five types. So **a path's Class must be one its type supports**, and the graft is how a hero
reaches a Class its own type does not: Pincer (Water) becomes a Bulwark by turning Iron. A test pins
that every path's Class has a move to give.

**Open:** Berserker is thin (five types). Keep it as a rare Class, or fold it into Striker.

## 3. The screen

**Picked 2026-12-09, per user direction: variant B** of the comparison page (three forms side by side, a Class each), over today's cards and a one-at-a-time spotlight.

- **The choice:** three forms, each its sprite, its type chips and its Class (icon and name). Nothing
  else. Press and hold a form for the move it will learn. No reward rows, no stat swap, no pool.
- **The reveal, after the pick:** the transformation, then the Class stamped on, then the move — one
  beat each, on the transformation's closing box. Information arrives while celebrating.
- **The mark:** the Class glyph beside the type icons everywhere the hero is drawn.

## 4. Authoring

A path becomes: a Class, a graft or none, and a look. The move is derived (§2) and pinned. 252 paths
(84 heroes × 3) need a Class; a first pass is drafted from each path's current move and passive, the
classifier test flags any whose type cannot reach it, and the designer adjusts.

## 5. Decided at build (2026-12-09, per user direction) and still open

- **The rewire** (Atk ⇄ Int) is DROPPED. `RosterEntry.offenseSwapped` stays readable on old saves.
- **The path passives** are RETIRED: `src/data/evolutionPassives/` and the older block in
  `data/passives.ts` stay in the catalog with no granter, for a later use.
- **Berserker** stays, the rare Class (11 paths).
- **The name** stays "Class". Old docs that say Class mean the deleted verb grant.
- **A pinned move a hero's own ranks could teach** is taken out of that hero's pool (11 paths, e.g.
  Valor's Living Wall), so the Evolution is the way to it and never pays a move already held. A move
  ranks taught anyway gives way to the next of its Class and type (`evolutionMoveFor`).
- **The base roles** (`data/heroRoles.ts`) in the same vocabulary: later.
- **Power.** A path loses its passive. Today's rank changes (`docs/ranks.md`, a move at every rank,
  +15 MP a rank) may cover it; it is judged in play.

## 6. What it reverses

| Rule | Where | Now |
|---|---|---|
| Every path pays a move and a passive | `docs/evolution-simplification.md` §10, `CLAUDE.md` | A Class's move; no passive |
| A path's move is authored per path | `EvolutionPath.unlocksMoveIds` | Derived from the Class and the type |
| A path is known by its name alone | `CLAUDE.md` (2026-09-16) | By its Class, its name beside it |
