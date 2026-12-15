# Guardian pairs and the Rival

Decided 2026-12-15, per user direction. Built the same day.

## The change

A Guardian fight is **two strong enemies leading together from round one**: the Location's
champion and **the run's Rival**. Nobody waits on the bench. This leans on the doubles game:
the old shape opened on one Doodle alone (one escort in chapters 1–2) and then one champion
alone, which played as two solo fights and read as anticlimactic.

It reverses the 2026-10-16 rule that "every champion, woken or not, waits on the bench for the
first KO, the entrance being the fight's cinematic beat". The champion's entrance line now plays
as the fight opens, right after the VS card. The Guardian's Doodle escorts are deleted.

## The Rival

Anchor: Gary in Pokémon Red/Blue. He picks the starter that beats yours and turns up stronger
each time.

- **Chosen once, at the run's start** (`chooseRival`, `src/run/rival.ts`), stored on
  `RunState.rival`. It is a hero the player did not draft, and when one exists, one whose own
  type hits the first drafted hero for 2× or more.
- **The same hero on the same path every chapter.** It stands at the champion's level and holds
  the chapter's pips and gear (`buildRivalEntry`, `src/run/enemyGen.ts`). Its schedule and
  Evolution are walked off a seed fixed for the run, so each Guardian shows the same rival
  further along: new moves, then its Evolution once the chapter's pips reach it (chapter 4 at
  Base).
- **An older save** with no rival draws one off the map for each chapter, so it is not the
  same hero across chapters.

## What stays

- From Cycle II the seal's Warden still joins, on the bench. That is a Cycles rule, kept apart.
- A woken champion still wears its Mark, and a Long Winter still wards it while its company (now
  the Rival) stands.
- A Guardian fight still takes no Inkmaster reinforcements.

## Removed

`GUARDIAN_ESCORTS_BY_ACT`, `guardianEscortCount`, `WOKEN_ESCORTS_BY_ACT`, `wokenEscortCount`,
`guardianEscortPool`, and the Gathering's escort warband (`castEscortWarband`). Cycle IV's
Guardian no longer fields an engine of escorts.

## Open, for playtest

- **Strength.** The Rival is a full hero at the champion's level, with nothing doubled. Whether
  champion + Rival is harder or easier than escort, escort, champion is a call to make by
  playing. The dials are the Rival's level (now the champion's) and `CHAMPION_GRADE_BY_ACT`.
- **Selling the Rival.** Right now only the name says it is the same hero. Worth deciding:
  a name or title for the rival character, a line at the VS card ("Skyshear again!"), a mark on
  the map's Guardian tap card, and whether beating it pays anything (a copy?).
- **Counter-pick only reads the first drafted hero.** A rival picked against the whole team, or
  re-aimed each chapter at the player's current leads, is the alternative.
