# Cosmetics: gradient-map variants

> **STATUS: DIRECTION DECIDED 2026-10-16 (per user direction), NOTHING BUILT.** The look itself is
> unproven until a comparison page shows it on real sprites (§2). Achievements, which would be one
> of the things that pay these out, are in `docs/patron-heroes.md` §6. Stat tracking, which those
> achievements would read, is not yet written up.

---

## 0. Why this shape

A hero is about twelve images: a base form and three Evolution looks, each with an idle, an
attack and a damaged frame. A hand-drawn skin would have to redraw all twelve or vanish the moment
the hero evolves, and at 48px a new hat barely reads. A per-hero palette swap breaks too: an
Evolution brings colours the base form never had, so a colour-for-colour map leaves the evolved
form half-swapped.

So **a cosmetic is a rule applied to any sprite, never a redrawn one.** A gradient map throws away
each pixel's hue, keeps its brightness, and repaints it from a short ramp of colours. Every hero and
every form comes out as that variant of itself (the gold statue of it), the evolutions and every
future hero included, with no new art.

---

## 1. Decided (2026-10-16, per user direction)

1. **A variant is a gradient map**, one ramp of 3–5 colours, applied in the view layer at load and
   cached. The engine never sees it. **4–5 ramps** to start, each wearable on every hero: about 420
   cosmetics at 84 heroes, growing by one ramp per new hero and by one hero-row per new ramp.
2. **Two ways to get one:**
   - **Found in a run, about one run in five.** A hero-pool enemy wears a ramp, and **winning that
     fight unlocks the cosmetic, always.** No contract or claim is needed.
   - **The cosmetic Starfall,** a separate part of the Starfall, pulled with bigger chunks of
     stars. **Open from the start**, not gated behind owning every hero.
3. **Both pull only from owned heroes, and never a duplicate.** Each roll skips variants the
   account already holds. A find only ever lands on an owned hero, and only ever unlocks the
   variant; a free-hero find was proposed and scrapped the same day.
4. **The find is rolled once, at the seal, off the run's seed:** a 20% chance the run holds one,
   and on which recruitable fight. The rate is exact rather than an average over a varying count
   of hero enemies, and a replay is the same run. The chosen fight's party is drawn to include an
   owned hero with a variant still to find. **Classic only**: the Gauntlet and the Trials never find.
5. **A variant is equipped in the Collection, per hero,** and every instance of that hero wears it,
   in every mode: the player's own, **the enemy copies** (a Ronin you might recruit is the Ronin you
   equipped), and **the Guild Hall's hires**. The one exception is the find itself, which wears the
   ramp being found. That ramp can never be the equipped one, since a find skips variants owned.
6. **The find is revealed only when the fight opens** — never on the map preview — and the ramp
   alone says it. If the player also claims the found hero, it wears the found ramp for the rest
   of the run.
7. **The Collection mark**: a small row of wordless swatches on the hero card, one for each ramp
   owned, the equipped one rimmed.
8. **The cosmetic Starfall has two pulls.** A **blind pull, ~10 stars**: any variant not yet owned,
   on any owned hero. A **hero-aimed pull, ~20 stars**: the player picks the hero, and the ramp
   stays blind. Choosing costs about twice the blind price, the hero Starfall's own rule (it costs
   less than choosing) and Marvel Snap's split between its blind Collector's Reserve and its
   targeted Token Shop. At ~20 stars a run in the endgame, ~10 a pull finishes 420 variants in
   about 200 runs. Both prices are first-pass.
9. **Ramps are tiered by rarity.** With no duplicates, tiers don't change the total cost; they set
   the order things arrive, commons first and the rarest last. **A find ignores the tiers**, so a
   find is the way to land a rare ramp early.
10. **Weighting blind pulls toward the heroes the player fields most** comes later, once stat
    tracking exists.
11. **Every ramp brings its own entrance**, played whenever a hero wearing it enters the field.
    It's what makes a variant more than a recolour, and what carries one that lands near the
    hero's own colours (Frostglass on a Frost hero such as Rime). Drafts are on the comparison
    page (§2). Like the patrons' entrances, it lives in the view layer, keyed off the event
    stream's entry onto the field, with no engine change.
    - **The full entrance plays on a hero's first entry each fight**, and a short flash (~0.3s)
      on every entry after that. It can be skipped along with the rest of the fight's pacing.
    - **Enemies play it too**, both the copies wearing the player's equipped variant and the
      find. The found enemy's entrance is the reveal when the fight opens.
    - **Each ramp has its own sound**, as each patron's entrance does.
12. **Completion.** The cosmetic Starfall closes once every owned hero holds every variant, and a
   run rolls no find. Either reopens when a new hero or a new ramp joins the game.

---

## 2. Next: the comparison page

Side by side, on real sprites: three or four heroes, each in its base form and one evolved form,
under 4–5 candidate ramps. It shows whether a gradient map holds up on PixelLab sprites generated
with palette locking off, and which ramps read at 48px. Rules for choosing ramps:

- **No magenta.** The Titan's eye is magenta everywhere (`TITAN_EYE`); a magenta hero reads as
  Titan-turned.
- **Nothing that reads as Titanspawn geometry or Ancient colouring.**
**Built 2026-10-16:** `art/concepts/cosmetic-ramps/index.html`, with Drake, Nautilus, Rime and Raiju in
base and all three Evolution looks, any frame, a stretched or raw brightness range, on four stages.
The drafts, none decided (the ●s are a proposed rarity tier):

| Ramp | Tier | Line | Finish |
|---|---|---|---|
| Verdigris | ● | Bronze left out through a hundred years of rain. | |
| Obsidian | ● | Cut from the glass a mountain leaves behind. | |
| Frostglass | ●● | What the Long Winter kept. | |
| Gilded | ●●● | Cast for a hall that will remember them. | |
| Starlit | ●●●● | A piece of the sky the Starfall dropped. | A field of stars inside it, twinkling, a nebula's drift, now and then a shooting star. |
| Ivory (alternate) | ●● | Carved, not born. | |

Starlit was reworked the same day (per user direction: too dark, and not yet a starry sky). It's
now brighter, with stars, nebula patches in teal and deep blue (never magenta) and a shooting
star. A flatter night-sky alternate (the hero's shading pressed flat inside a pale rim, the look
of Fortnite's Galaxy skin) was drawn beside it and **passed over, per user direction**: on a busy
sprite such as Drake's Wyvern the hero's form gets lost. **The shaded Starlit stands.** Not
drawn: stars fixed to the screen rather than the sprite, so the hero moves across a window into
the sky.

**Art note:** the Wyvern look (`art/evolutions/drake-wyvern*.png`) is busy enough to blur under
any flat treatment. It may want touching up regardless.

**The entrance drafts** (about 1.25s each, loop on the page, tap to replay):

| Ramp | Entrance |
|---|---|
| Verdigris | Walks in in its own colours; the patina spreads over it and the old paint flakes away. |
| Obsidian | Shards fly in and snap together, each seam flashing as it closes. |
| Frostglass | Frost runs across the ground, it freezes into being from the feet up, then sheds a burst of ice. |
| Gilded | Molten gold pours up a dark mould, spitting droplets, and a glint crosses the finished cast. |
| Starlit | Falls as a star, strikes in a pillar of light (the Starfall's own beat), and the sky opens outward into its shape. |
| Ivory | A block of ivory, chipped away until the hero stands in it, then the carving takes its shading. |

What the page showed: every Evolution look takes every ramp cleanly, and stretching the brightness
range per sprite reads better than raw. **A ramp erases a graft's colour**: Wyvern's Storm violet
and Inkmind's glow go, so an evolved variant reads by silhouette alone. Obsidian sinks on a dark
stage.

---

## 3. Open questions

1. **Cycle V pays 0 stars on a clear** (`CYCLES`, `src/run/cycles.ts`). The players this sink is
   built for would earn nothing on the hardest Cycle and farm Cycle IV instead. Is the 0
   deliberate?
2. **How many tiers,** and which ramp sits in each, once the comparison page has shown which ramps
   read.
3. **Alignments** (`docs/collection.md` §4 reserved themed Starfalls for cosmetics): a third pull, a
   ramp-aimed slice, or nothing now that the hero-aimed pull exists.
4. **Ramps and the Cycle colours** (proposed and not taken): the five ramps as the star colours,
   each unlocked by clearing its Cycle. Kept independent for now, so a gold skin never reads as
   "cleared Cycle IV".

---

## 4. The campaign's Palettes, repainted (BUILT 2026-12-23, per user direction)

The single ramp made a statue of every hero. **A Palette now paints by region**: the hero's main hue, its other hues
and its greys are told apart from its idle frame, and each takes a ramp of its own, the biggest region the main one.
The outline is one ink all round, and a dark sprite is lifted so it lands mid-ramp. Eleven Palettes, six with a
**finish** that moves at the sprite's own pixel size: Gilded and Obsidian (a glint), Frostglass (sparkles), Starlit
(stars and a shooting star), Molten (cracks of lava), Prism (a rolling rainbow).

`src/view/shared/bakeLook.ts` bakes each frame into one animated PNG, cached by sprite and Palette, so it draws
anywhere a portrait does. The old SVG filter is the stand-in until it is baked, and all of the Inked look. Reduced
motion gets one still frame. A new Palette is a row in `src/data/looks.ts`. Every Palette on ten heroes, old ramps
beneath: `art/concepts/palettes/compare.html`. The entrances in §1.11 are still not built.
