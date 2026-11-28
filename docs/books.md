# Books — a proposal to replace Cycles

**Status: PROPOSED, not decided** (2026-11-28). Written up per user direction for a later
session to pick up. Nothing here is built, and `docs/cycles.md` is still the rule in force.

## Why Cycles are in question

Cycles (`docs/cycles.md`, `src/run/cycles.ts`) are a numbered difficulty ladder whose story
was the Titan rising again each year. The Storybook replaced the Titan (`docs/worlds.md`), so
the premise is gone; the Cycle II–IV lore cards were rewritten for the Inkmaster on
2026-11-27 as a patch. The user does not love Cycles any more, as content or as a frame, so
nothing below should be read as committed to keeping their rules.

Cycles do four jobs today, and whatever replaces them has to take each one or drop it on
purpose:

1. **A mastery ladder** for players who have outgrown the base run (Slay the Spire's Ascension).
2. **Unlock gates**: the Gauntlet and the Trials open on the first Cycle I clear; Locations are
   granted by Cycle.
3. **A Stardust faucet and star colours**: a clear pays more on a higher Cycle; stars are
   coloured by Cycle.
4. **Variety**: the Frozen Reach, warbands, the Wardens beside the seals.

## Options weighed (2026-11-28)

- **Rename the ladder** ("Drafts", "Editions"): cheapest, still a fixed numbered ladder.
- **Opt-in rules** (Hades' Pact of Punishment, "Margin Notes" in red pen): self-tuned
  difficulty, but a menu screen and a combinatorial balance space.
- **No scaling in the Library**, all of it in Your Story: simplest, but Your Story's difficulty
  is a power wall bought with collection (AFK Arena), and the Library is the only mode where skill
  is the whole answer. Removing its ladder turns it into a demo.
- **Books** — the user's proposal, preferred in discussion and written up below.

## The proposal

The Library (the draft roguelike) unlocks **Books**: named runs, each with **one to three
rules printed on its cover**, read before the run starts. A book is cleared once, pays Stardust
and lights a star. A last book, **the ultimate challenge**, is designed as its own thing.

Reference games: **Balatro's Challenge Decks** and **The Binding of Isaac's Challenges** —
authored runs with their rules shown up front, cleared once — over Ascension or Heat.

### Shape

- **Content is data**: a `BookDefinition` lists rule ids from an engine vocabulary of run
  rules. A book that wants bespoke logic means the vocabulary needs a new verb.
- **Covers name consequences**, never mechanisms: "Every hero is Fire", "Guardians bring three
  friends", "Nothing mends you between fights".
- **The plain run stays as it is.** Books sit beside it.

### Example shelf (illustrative only)

| Book | Cover rules |
|---|---|
| One Colour | Every hero you meet is one type, rolled on the cover |
| Short Supply | No Rest; the Camp has no Mend door |
| Strangers | No draft; every hero comes from a Recruit |
| Woken Guardians | Guardians fight on hero grades, wear their Mark and bring three friends |
| The Gathering | The Doodles fight as warbands that play their engines |
| The Last Page | The ultimate challenge (below) |

The last two reuse built Cycle machinery (woken Guardians, `data/warbands.ts`,
`AiContext.playsEngines`). Reusing it is allowed, not required — the user does not love Cycles,
so a book should earn its seat on its own, not because the code exists.

## Open questions — for the user, do not resolve silently

1. **Fixed books or stackable rules?** Fixed books are easy to balance and read as places;
   letting the player combine rules (Hades) is more replay and a menu screen. Leaning fixed.
2. **What happens when the shelf is empty?** Balatro kept a stakes ladder beside its challenge
   decks because challenges run out. Options: nothing (the shelf is finite), a "harder edition"
   toggle on a cleared book, or new books over time.
3. **Shelf order**: all open at once, or each clear opens the next (Isaac's drip)?
4. **The Last Page.** Two shapes:
   - every book's rules at once — cheap, but a pile-up rather than a design;
   - a run that ends against the Inkmaster himself, his two Hands as the last phase, with
     something no other book has — gated on clearing every other book.
   Leaning the second.
5. **One Colour bends the draft.** The draft draws one hero per type row; a mono book needs four
   offers from one type's six. Some types may not be winnable alone — roll the type from a
   tested list rather than all fourteen.
6. **What moves off Cycles:**
   - **Unlock gates** — the Gauntlet and the Trials could open on the first plain clear instead.
   - **Star colours** — by book (a shelf of lit spines) instead of by Cycle.
   - **The Wardens** — the account's first winners guarding the seals is the one Cycle feature
     with sentiment; it needs a new home (a book's cover, or Your Story's chapter bosses) or a
     deliberate goodbye.
   - **Location grants** by Cycle (Sanctum, Spires, Aerie, the Frozen Reach) — granted some
     other way, or simply in every run.
   - **Clear bonuses** (50 / 300 / 1500 / 2000 Stardust) — re-priced per book.
   - **Saves**: `RunState.cycle` and `Profile` Cycle progress need a migration.
7. **Is the Library the game, or the place you meet heroes before Your Story?** This decides
   how deep the shelf needs to be.

## The shelf screen — picked 2026-11-28, per user direction

**Covers face out, three to a shelf, and the screen scrolls.** Picked from three mocks (spines,
face out, one open book; `art/concepts/books/index.html`, `b-scroll.html`).

- Each book is a face-out cover: its colour, its name, one figure. A cleared book wears a gold
  star; a locked one is drawn dark with its figure in silhouette.
- Tapping a cover rings it and raises a sheet from the bottom with its cover rules and **Open**.
  Nothing is picked until a cover is tapped, so the shelves fill the screen.
- **It is a rare screen and is built to grow**: the shelves scroll under a sticky "The Library"
  head, and more shelves and books are added over time without a layout change. Empty seats on
  the last shelf are drawn as faint dashed outlines.
- No tally line under the head, and no shelf names.

## Next step when picked up

Settle the open questions above before any code.
