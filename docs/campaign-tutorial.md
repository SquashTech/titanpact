# The campaign's guided opening

> **STATUS: BUILT (2026-12-18, per user direction).** The campaign had dropped the roguelike's
> scripted tutorial. The opening is now driven by the game: a glove on the one tap each screen asks
> for, every other tap held, until the first dungeon's Rank I falls. Fight script
> `src/run/campaignTutorial.ts`, screen steps `coachStep` in `src/view/campaign/CampaignApp.tsx`, the
> overlay `src/view/campaign/Coach.tsx`, pinned in `test/campaignTutorial.test.ts`.

## 1. Why

The campaign opens on a starter, one fight, a hire and a first dungeon, and nothing said where to
tap. Reference: Clash Royale's and Pokémon's first minutes — the hand on the one right press, the
rest of the screen held still, a short line from a guide, and the guidance gone the moment the
player has done each thing once.

## 2. Decisions (2026-12-18, per user direction)

- **The game drives the taps until the first dungeon's Rank I is cleared**, the same moment the
  guide leaves (`isGuided`). Nothing is stored: the step is read off the campaign state and the
  screen, so a reload or a lost expedition lands back on the right tap.
- **Every tap but the pointed one is swallowed** while the pointed control is on screen. A step
  whose control isn't drawn holds nothing, so the player is never stranded.
- **Real choices stay the player's.** The starter pick has no glove until a starter is chosen; the
  glove then sits on Begin, and the cards stay open. On the Recruit Board the glove sits on the
  first hire, and any hire is allowed.
- **The opening fight guides round 1 only**: the starter's best hit on the first Doodle by
  matchup, Quill's on the second, the glove on the move and then its target, Quill calling the
  plan over the field. From round 2 the fight is the player's (in practice the guided round wins it).
- **Quill speaks only where a step teaches something**: hiring, heading out, why Rank I, the first
  floor, the Rest keeping coins safe, the Guardian.

## 3. The steps

| Screen | The glove | Quill |
|---|---|---|
| Starter pick | Begin, once a starter is chosen | — |
| Intro | Fight | the existing line |
| Opening fight, round 1 | the move, then its target, for each hero | the type and the plan |
| Report | To the Recruit Board | — |
| Recruit Board | a hire | anyone here fights for coins |
| Hired | To the party | — |
| Party (or Camp) | the Expeditions tab | a party of two, head out |
| Expeditions | the first dungeon's Rank I | each rank harder, pays more |
| Lock-in | Set out | — |
| A floor | Fight | the first floor: one at a time |
| The Rest floor | Rest | it heals and keeps the coins safe |
| The boss floor | Face the Guardian | hit it with what it's weak to |
| Rested, floor won, defeat | the one button | — |

The glove reaches down from above when its target is at the canvas's foot (the tab bar).

## 4. Open — for the designer

1. **The victory screen of the opening fight has no glove.** It is the fight screen's own, one button.
2. **Only round 1 is guided.** Switching, Rest and the bench are not taught by a forced tap; the
   first dungeon's floors are the player's. A guided Rest or switch would need a scripted enemy.
3. **The Shrine and Party management** (seating, the hero sheet) have no guided step; they come
   after the guide leaves.
