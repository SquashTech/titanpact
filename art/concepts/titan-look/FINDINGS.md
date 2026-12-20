# The Titan's look: findings (2026-10-18)

Exploration only. Nothing in `src/` has changed. The three comparison pages sit beside this file:
`backdrop.html`, `eyes.html` and `cycle-five.html`. Raw generations are in `raw/`, today's
art exported for comparison is in `current/`. PixelLab cost: 41 generations, all Pixflux or Pixen
locked to the Threshold painting's palette.

## Where the Titan is on screen today

| Where | How it is drawn | Matches the 2026-10-14 split? |
|---|---|---|
| Threshold arrival painting (`art/locations/theThreshold.png`), the rise and the binding push into it | Pixel, fog + magenta | Yes |
| The Herald (`art/heroes/titan/herald.png`) | Pixel | Yes |
| Title fall (`art/title/fallingTitan.png`) | Pixel silhouette | Yes |
| **The finale's arena**: `TitanBody.tsx`, the hide, under both the Herald's and the Eyes' phases | **Vector SVG**, neon veins | **No** |
| **The Eyes**: `guardianFigures.ts` `titanEye`, the title's lens at boss scale | **Vector SVG**, a pink disc | **No** |
| `art/locations/battle/theThreshold.png` (pillared stone floor) | Pixel | Never shown: every Threshold fight is on the Titan |

The two things the player actually fights on and against are the last Titan pieces still in the
geometric language. That gap is most of why the finale lands softer than its painting.

## Cycle V

Not built. `MAX_BUILT_CYCLE` = 4 (`src/run/cycles.ts`). `docs/cycle-five.md` decides the shape (the
Feet, then the Hands, then the Eyes; in space) and leaves the art open. Visually it would need:

- An arena in space: one image, or one a phase if the camera climbs the body between phases (§6).
- Three new figures, each mirrored into a pair: a Foot, a Hand, and the Eyes (shared with the
  finale). Each with idle, attack, hurt and a **broken** frame, since a part that falls stays down.
- The beats: a Foot coming down on the Herald, the climb at each phase boundary, the head falling
  forward, the seal breaking, the dead Titan on the title.

## Questions for you

1. **Arena:** keep the hide (now in pixel), or show the Titan itself behind the fight (its legs, or
   its bowed head)?
2. **Eyes:** which of the four pixel Eyes? A pick still needs attack, hurt and closed frames.
3. **Cycle V's rule conflict:** `cycle-five.md` §4.1 draws the Feet and Hands in the Guardians'
   geometric grammar. The 2026-10-14 split says the Titan's own pieces are pixel. The mocks follow
   the split. Which holds?
4. **"It rises behind"** shows the whole Titan behind its own Feet, which breaks scale in the Feet
   and Hands phases. It may suit the Eyes phase alone, with "On its body" under the first two.

## Kept apart from the eldritch look

The Guardians and the Herald are being explored in a shared eldritch style (dripping, writhing,
wrong anatomy). The Titan options avoid it on purpose: stone, fog, stillness, one colour. A drippy
lidless eyeball was generated and left off the page for that reason (`raw/eye-lidless-*.png`).
