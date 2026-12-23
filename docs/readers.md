# Readers and their gyms

Started 2026-12-23. Nothing here is built. Each line says whether it is decided or proposed.

## 1. What it is for

**The gap (per user direction):** the campaign has a Rival and raid-like Guardians, but no Gym Battle: a
fight that uses what the player can use, built on purpose around an element or a strategy.

| Boss | What it does |
|---|---|
| Guardian | Breaks the rules: huge HP, a body the player can't own |
| Quill | Drafts his team against the player's party |
| Gym | Has one fixed team and says its theme, so the player builds against it |

## 2. Who the Readers are

**Decided (2026-12-23, per user direction):**

- **The gym leaders are Readers**, like the player. Each specialises in one element.
- **Quill is a Reader too, and he has forgotten it.** He believes he was always part of the book.
- **Quill is Basic or Ink**, never one of the wheel's elements.
- **Quill always carries some Ink attacks**, so he keeps his counter role whatever his element: Ink hits every
  element for 2×.

**Proposed:**

- **The Inkmaster got rid of the Readers by shutting them in his books.** Each leader got as far as one
  chapter and stayed. This is the beat his opening line owes (`docs/campaign.md` §13).
- **Quill is what happens to a Reader who stays too long**: he was written in. It answers how he commands
  heroes with no Reader behind him.
- **A leader recognises him** before he remembers, and at the end the other eight can go home and he can't.
- **Basic while he is himself, Ink once he is fully written in.** Ink hits every element for 2×, so it waits
  for his last challenge or the Library, and that fight is retuned.

**Decided (2026-12-23, per user direction): Quill is the original Inkmaster**, written into the book before the ink's
magic corrupted him. **The Pen could be where that magic comes from** (the designer's lean, same day).

**Proposed, how it works:**

- The Inkmaster was a Reader who picked up the Pen and began to write. He put himself on the page first; the ink took
  the man who kept writing, and the page kept the one who hadn't yet. Quill forgot because he was only written up to
  that day.
- **The Pen is the enemy, not the man.** The first ending already turns on it dropping, and the true ending on the
  player picking it up to write Quill out: the Reader who holds it next is the player. Whether it can be put down, or
  has to be broken, is the ending's question.
- It answers why he is a Reader, why his attacks are Ink, why he carries a quill, and why he can't leave.
- *"I'm part of the book"* stays true, and the true ending's *"Ah. A reader who writes back."* becomes about them both.
- It replaces the proposal above that he is a Reader who stayed too long. That is still the fate that threatens the
  gym leaders (§4).
- To settle: whether beating the Inkmaster frees the man or ends him, and whether the leaders know.

**What it touches in the script and the code:**

- *"You're a Reader, though!"* (`QUILL_INTRO`) and *"I was never trapped in here like you. I'm part of the
  book."* (`QUILL_LAST_LINES`) can stand, because he believes them. The endings need a pass so that the truth lands.
- Quill now fights in the body of the element that beats the starter (`challengerFor`, `guideFor`), and beside
  each Guardian in one of the Location's elements (`rivalFor`). A Basic Quill reverses both, and
  `docs/guardian-pairs.md`'s rule that the Rival covers the Guardian's weakness.

## 3. The gyms

All proposed.

- **A gym can't cheat.** No affixes, inflated HP or permanent field: only heroes, moves, forms and items the
  player could own.
- **Each is built on its element's field.** Every wheel element has a field, a move that sets it and a move that
  pays off under it. Spirit is slow bruisers under Stasis Field; Steel is raw stats under Cold Iron; Light is a
  heal wall under Sanctuary; Shadow is Bleed under Blood Moon.
- **One in each of eight chapters**, in an element its Guardian doesn't hold:

| Chapter | Guardian | Gym |
|---|---|---|
| Forbidden Forest | Nature | Light |
| Molten Foundry | Fire | Steel |
| Storm Coast | Water | Arcane |
| Ember Savanna | Basic | Fire |
| Necropolis | Spirit | Water |
| Clockwork Vault | Steel | Shadow |
| Holy Sanctum | Light | Spirit |
| Runepeak | Arcane | Nature |

  The Blighted Shrine has none, so all eight can be won before the last chapters close.
- **It opens on the chapter's Rank I clear and guards its Rank II.** Rank I still opens the next chapter. It is
  one fight from camp, and a loss costs nothing, as at Quill's challenges.
- **It pays** the leader's bookmark ribbon, kept in the Sketchbook, and an item that sets the gym's field. Only
  Nature (Worldroot) and Shadow (Blood Moon Idol) have such an item now.
- **Copies are allowed.** A gym may field a hero the player owns, in the gym's own Palette.
- **The leaders stay at their gyms.** No hero leaves the rescue pool, so §16b's count holds.

## 4. How a Reader looks and sounds

**Decided (2026-12-23, per user direction):** Readers need telling apart from heroes better, in an art pass at
some point; how is open.

**Wanted, per user direction:** an opening splash and music of their own for Reader battles.

**Decided (2026-12-23, per user direction): a Reader's design heavily exaggerates their element.**

**Proposed:**

- **A Reader never stands on the battlefield**; they command from outside it, as the player does. Quill fights
  in person because he has been written in.
- **Large portraits, not battle sprites**, each with a ribbon scarf in their element's colour, as Quill's red one.
- ~~Ordinary clothes from outside the book.~~ Dropped: the first drafts read as generic (below).
- **The splash:** a book falls open, the party on the left page, the Reader's portrait, name, element and one line
  on the right; the page turns into the fight.
- **The music:** one Reader theme, a lead instrument an element, lifting at the last hero. Quill's is a broken
  version of it.

**Decided (2026-12-23, per user direction): two looks a Reader.** At the first fight they are **dressed for their
element**, still a person; at the rematch they are **rewritten by it**, the chapter turning their body into it. The
player watches what staying in the book does before learning it happened to Quill. Each rematch portrait is redrawn
from its first, so the pair is plainly one person.

**Open:** where the rematch sits. Proposed: the gym guards Rank II, and the rematch opens on that chapter's Rank III
clear. Also open: whether winning the rematch turns them back.

**Mocked (2026-12-23):** `art/concepts/readers/index.html`, all eight pairs (`v2/<element>-a` first, `-b` rematch). The
splash and how a Reader shows in the fight have no pick yet. Round one, in ordinary clothes, is `round-1.html`, with
Quill beside an unhooded Inkmaster. The fight frames are the real screen (`fight.html`). Names and lines are
placeholders.

## 5. To watch

- **One weakness each.** A mono team can fold to one good counter; dual-element forms and coverage moves protect it.
- **Early counters are scarce.** Shadow beats Light, but Shadow heroes come late, so an early gym must be beatable by
  playing around its field.
- **Drift is the only Spirit hero who can learn Stasis, Distort and Hindsight**, so it is the Spirit gym's natural ace.
  Totem (Speed 20) and Dread (30) are the slow bodies.
- **The enemy AI mostly reads the type chart.** `playsEngines` (`src/run/ai.ts`) plays set-up and payoff but is on only
  for the shelved Cycle IV, and it doesn't know what Stasis Field or Cold Iron are for.

## 6. First step

Proposed: the Spirit gym alone, with one Reader's portrait and the splash mocked up, before the other seven.
