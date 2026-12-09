# chapters.md — Five chapters of three fights

> **2026-12-03, DECIDED per user direction, FOR PLAYTEST. BUILT.** Every number is *first pass*.
> Replaces four acts of five fights (`docs/run-loop.md` "Five fights an act").

## 0. Why

Acts had too many fights, and too many of them alike. More acts that each end sooner give the run
more peaks and a shorter whole: the constitution's ~45 minutes, which four long acts had passed.
Pokémon's eight gyms with short routes between is the reference; the storybook look names the unit.

## 1. A chapter

| Row | Node |
|---|---|
| 0 | The Doodles (the Location's authored hallway fight) |
| 1 | A pick-1-of-3 reward |
| 2 | The hero fight, a tile a type |
| 3 | The pack seat, two packs |
| 4 | The Shop |
| 5 | The Guardian |

Three fights a chapter, **five chapters** (`SEAL_ACTS` = 5), then the finale: **sixteen fights**
against twenty-one. Wild's Edge and four of the five seal Locations are drawn, so one seal holds.

- **XP** is four fights' worth a chapter (the Guardian pays double): `ENCOUNTER_XP_BY_ACT`
  54 / 279 / 691 / 976 / 1456, par **6 / 11 / 16 / 20 / 24** at the chapters' ends, the finale
  still at 24.
- **XP by fight kind** (2026-12-08, per user direction): the Doodles pay ×0.75, the hero fight ×1.25,
  the Guardian ×2 (`ENCOUNTER_XP_MULTIPLIER`). A chapter still sums to four fights, so its end is
  unmoved; par after the Doodles is a level lower in chapters 4–5. The fight you choose pays more.
- **The Guardian** fields one escort in chapters 1–2 and two after (`GUARDIAN_ESCORTS_BY_ACT`),
  grows on E to chapter 3, D in 4, C in 5 (`CHAMPION_GRADE_BY_ACT`); the chapter's own level term
  is +1 / +2 / +2 in chapters 3–5 (`ACT_LEVEL_ADJUST`); Doodles are Early in 1–2, Mid in 3–4, Late in 5.
- **A spawn's body is scaled by chapter** (2026-12-08, per user direction, `SPAWN_BODY_BY_ACT`
  ×1.15 / 1.4 / 0.8 / 0.85 / 0.65 on its grown combat stats, Mana and regen untouched; hallway
  Doodles, escorts and the Inkmaster's reinforcements alike). The tier is the look and the kit; the
  scale holds a Doodle near 55 / 65 / 75 / 80 / 85% of a hero at par, where the tier jumped 47 →
  46 → 92 → 94 → 128%: Chapters 1–2 were taps and Chapter 3 one-round KOs.
- **Enemy pips** stay `2N − 2`: an enemy evolves from chapter 4.
- **The reward row** holds a Treasure through chapter 3 (`ITEM_RICH_ACTS`).
- **Every chapter refills** wounds, Mana and item uses, as an act did.

## 2. Open, for playtest

- **Attrition**: a refill every three fights makes wounds and item uses light. A middle way is
  wounds carried across two chapters with only items refilling.
- **Copies** fall from about 50 an act to about 28 a chapter, ~140 a run against ~190.
- The Mentor (chapters 1–3) and the Tutor (4–5) roll in the one reward row now.
- Older saves are refused (v24): their itinerary puts the finale where a chapter now stands.

## 2b. Measured

Sim, 600 runs, directional: a full run **~42 minutes** (Reader) against ~57, each chapter 8–9.
Chapter clears 87 / 98 / 78 / 73 / 33%; the finale 0 of 97. Chapter 2 is a walkover (its Guardian
99% with one escort) and chapter 5's Guardian the wall (40%). The finale was already 0% before the
chapters, and five broken seals now field one more Late spawn in its company: it needs its own pass.
No fight ran past the Inkmaster's close.

## 3. What it reverses

| Rule | Where | Now |
|---|---|---|
| Four acts, `SEAL_ACTS` = 4 | `CLAUDE.md`, `xp-overhaul.md` §5 | Five chapters |
| Five fights an act, par 8 / 14 / 19 / 24 | `run-loop.md`, `CLAUDE.md` | Three a chapter, par 6 / 11 / 16 / 20 / 24 |
| Two pack seats and two reward rows an act | `packs.md` §1 | One of each a chapter |
| Two seals hold | `lore.md` §5 | One holds |
