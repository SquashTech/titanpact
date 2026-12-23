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

**Proposed:**

- **The Inkmaster got rid of the Readers by shutting them in his books.** Each leader got as far as one
  chapter and stayed. This is the beat his opening line owes (`docs/campaign.md` §13).
- **Quill is what happens to a Reader who stays too long**: he was written in. It answers how he commands
  heroes with no Reader behind him.
- **A leader recognises him** before he remembers, and at the end the other eight can go home and he can't.
- **Basic while he is himself, Ink once he is fully written in.** Ink hits every element for 2×, so it waits
  for his last challenge or the Library, and that fight is retuned.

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

**Proposed:**

- **A Reader never stands on the battlefield**; they command from outside it, as the player does. Quill fights
  in person because he has been written in.
- **Large portraits, not battle sprites**, in ordinary clothes from outside the book, each with a bookmark ribbon in
  their element's colour. Quill's red scarf already reads as one.
- **The splash:** a book falls open, the party on the left page, the Reader's portrait, name, element and one line
  on the right; the page turns into the fight.
- **The music:** one Reader theme, a lead instrument an element, lifting at the last hero. Quill's is a broken
  version of it.

## 5. To watch

- **One weakness each.** A mono team can fold to one good counter; dual-element forms and coverage moves protect it.
- **Early counters are scarce.** Shadow beats Light, but Shadow heroes come late, so an early gym must be beatable by
  playing around its field.
- **The enemy AI mostly reads the type chart.** `playsEngines` (`src/run/ai.ts`) plays set-up and payoff but is on only
  for the shelved Cycle IV, and it doesn't know what Stasis Field or Cold Iron are for.

## 6. First step

Proposed: the Spirit gym alone, with one Reader's portrait and the splash mocked up, before the other seven.
