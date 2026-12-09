# the-last-page.md — The finale: the Inkmaster's Hands

> **2026-12-04, DECIDED per user direction, FOR PLAYTEST. BUILT.** Every number is *first pass*.
> Replaces the Herald-led finale of `docs/titan-eyes.md` §10 (the Herald, its warded company, the
> Eyes as a second phase, Spilled Ink).

## 0. Why

The finale had not been won in the sim for days, through every overhaul since its last fit. Its
company was one Late Doodle per broken seal, which made five once the run had five chapters. The
Herald could not be touched while any of them stood, and Ink doubled every hit it landed, so even a
won first phase left the side nearly dead in front of 3,500 HP of Hands. Measured alone, the Herald
won 99.5%, the Herald with two company 28%, and with five 0%.

The user's direction: rethink the framing and build the fight around it. The Titan is gone, and so
is the Herald. The reference is Smash Bros.' Master Hand and Crazy Hand, a true two-body boss on a
doubles board, with Inscryption's Leshy for a game master who changes the rules as you play.

## 1. The fight

- **The place is The Last Page**, the Location that was The Threshold. The map tile reads *The
  Inkmaster*.
- **Before it**, the Inkmaster's book opens and his two Hands rise out of the ink
  (`TitanRiseScreen`, played where the Herald's screen was).
- **The Hands are the whole fight**, side by side from round one. Nothing is warded, there is no
  company, and there is no second phase.
- **He writes the run's chapters back at it.** As the Hands rise, and every third round after
  (`INK_LINE_CADENCE`), he writes the next line: one per chapter the run crossed, in order, round and
  round. A line is the type of the Guardian beaten in that chapter.
  - **His attacks take its type.** Each Hand's *Inkwork* slot shows two faces a round, drawn from
    the Mid and Late attacks of that type. You see the type coming and can switch in what resists it.
  - **Its field is set**, when the type has one (`LINE_FIELDS`, `src/run/lastPage.ts`). For example,
    Wild's Edge gives Blood Moon, the Foundry Scorched Land, and the Storm Coast Downpour.
  - **He takes its type** (2026-12-08, per user direction): the line is each Hand's second type
    until the next is written (`grantedTypes`), so its weaknesses are his and a matchup pays
    again. It also gives his inked attacks STAB.
  - The banner says it: *The Inkmaster writes / Wild's Edge / He is Beast now.*
- **The Left Hand marks and strikes**: Inkwork, Underline and Strike Through (Ink, aimed only at an
  underlined hero). **The Right Hand shields**: Inkwork and Blotter. Red Pen lays bare raised stats
  as they rise. Forgotten Curse is off the Right Hand: an Ink spread hits everything double, so
  resisting it was impossible and it was the Hands' most-cast move.
- **Lines**: Left HP 2430, Attack and Int 215; Right HP 2835, Attack and Int 170 (×0.8 on 2026-12-08, per
  user direction, paying back the STAB the retype gives). Attack now matches
  Int, since a face can be physical. Mana 220, regen 28.

## 2. The engine

- `PassiveEffect` `{ kind: 'writeLine' }`: the owner's next `Combatant.inkLines` entry sets
  `Combatant.inkType` and its field, with a `LineWritten` event.
- `MetamorphicRule.inked`: faces from damaging Mid and Late moves of the holder's `inkType`. There
  are none before a line is written.
- `RosterEntry.inkLines` is stamped at fight build. `inkLinesFor` (`src/run/lastPage.ts`) reads the
  broken seals; a run with none falls back to Fire, Water and Nature.

## 3. Measured

Replaying 101 sim runs that reached the finale (directional): the old fight won 0%; this one wins
**62%** in about 10 rounds, with about four lines written a fight. A line every second round
measured 57% and writes every chapter in a typical fight, at the cost of a banner pair every two
rounds.

The full sim (600 runs, directional): the finale **67% (68 of 101)**, 10.5 rounds; **full-clear 0 →
11.3%**; a completed run is about 45 minutes. Chapter 5's Guardian (34%) is now the run's wall.

## 4. Open, for playtest

- **STAB on the inked attacks.** The retype makes every Inkwork face ×1.25. Sim, 120 runs,
  directional: the finale 50% (6 of 12) → 19% (4 of 21) with every 2026-12-08 change in. If it
  plays too hard, the Hands' Attack and Int ×0.8 pays it back. Taken the same day, per user direction. With it: 7 of 21 (33%).
- **The cadence.** Three rounds is a breath between lines; two keeps the player moving more.
- **Downpour** makes Water and Frost attacks unresistable, so the Storm Coast's line is the one you
  cannot hide from. That is either a set piece or a fix.
- **Types with no field** (Shadow, Spirit, Storm, Frost) only ink the attacks.
- **The Herald is unused.** Its definition, art, Standard and the Titan's Ward (which Long Winter
  still reads) remain. Deleting the Herald is a cleanup for later.
- **The Hands' ids are still `leftEye` / `rightEye`**, and their files and some code names still
  say Titan or Eye.

## 5. What it reverses

| Rule | Where | Now |
|---|---|---|
| The Herald leads one Late spawn per broken seal, warded while its company stands | `CLAUDE.md`, `titan-eyes.md` §10 | No Herald, no company |
| The Eyes are a second phase behind the Herald, nothing given back | `CLAUDE.md`, `titan-eyes.md` §10 | The Hands are the whole fight |
| Withering Gaze (Spilled Ink) every third round | `titan-eyes.md` §10 | The lines' own fields |
| The Hands' HP doubled with Ink (`docs/doodles.md` phase 1) | `CLAUDE.md` | Re-fit: ×1.5 of that, offense ×2 |
| The Threshold | `lore.md` | The Last Page |
