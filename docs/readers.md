# Readers and their gyms

Started 2026-12-23. **Edith's Spirit gym is built, both fights (§3b)**; the other seven are not. Each line says whether it is
decided or proposed.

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

Proposed, except where §3a and §3b say otherwise.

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

  The Blighted Shrine has none: Quill's last challenge stands in front of it instead.
- **Decided (2026-12-23, per user direction): the first fights are required and scale like a Pokémon game's gyms.** The
  first is early game; the last are decently hard, but not quite as hard as Quill's final team. **The rematches are pure
  late game**, there to do before the True Ending.
- **Built: the next chapter waits on the Reader** as well as on Rank I (`gymBefore`, `dungeonOpen`); its page says *Beat
  Edith to open*. A loss costs nothing. A chapter already walked stays open in an old save.
- **Built: levels by place on the road** (`GYM_LEVELS`, `REMATCH_LEVELS`), since the starter decides the order of the
  first three chapters. Each first fight sits between its chapter's Rank I Guardian and the next one's. Every rematch
  opens at the book's first ending (Library Rank I, 65) and needs no Rank III; the True Ending is 100. The teams column is
  the plan for the seven to come; its figures and the levels are a first pass:

| Gym | 1 | 2 | 3 | 4 | 5 | 6 | 7 (Edith) | 8 |
|---|---|---|---|---|---|---|---|---|
| Level | 8 | 12 | 15 | 19 | 23 | 29 | 38 | 46 |
| Heroes | 2 | 3 | 3 | 4 | 4 | 5 | 5 | 6 |
| Extras | none | none | none | none | an item | an item | two items | three items, the ace in a form |
| Rematch | 68 | 72 | 76 | 80 | 84 | 88 | 92 | 96 |

  Quill's own fights sit at 14, 30 and 60, the last with six in forms, all armed. **The first three gyms can each stand at
  place 1, 2 or 3**, so their teams need a version for each place, or one that grows.
- **Beating the rematches does not gate the True Ending**: they are there to be done first, not required (§3a).
- **It pays** Paint and a Sketchbook note; the rematch pays the Reader's own hero (§3a).
- **Copies are allowed.** A gym may field a hero the player owns, in the gym's own Palette.
- **The leaders stay at their gyms.** No hero leaves the rescue pool, so §16b's count holds.

## 3a. The rematch's reward: a signature hero

**Decided (2026-12-23, per user direction):**

- **Each Reader has a signature hero that can't be had any other way. Beating the rematch unlocks it for good.** Not a
  unique item: each Guardian's last version already pays one.
- **Arriving late is fine.** They are special, never necessary: extra things to work toward.

**How it is kept that way:** a signature hero is on the same 550 points and 28 grades as anyone, sits outside the 84
rescues (`src/data/readerHeroes.ts`), never shows under *Not found*, and is never on Quill's team. Its worth is a verb
no other hero has. It stands in both of its Reader's fights, so it is met long before it is won.

## 3b. Edith's gym, as built

Holy Sanctum, Spirit, under Stasis Field. Every number here is a first pass.

| | First fight | Rematch |
|---|---|---|
| Opens on | Rank I; Runepeak waits on it | The book's first ending |
| Level | 38 | 92 |
| Team | Drift, Totem, Dread, Trance, Tarry; Dread and Trance hold an item | the same with Coil, all in forms and holding items |
| Pays | a boss's XP, 75 Paint, a note | the same, and Tarry |

- **Tarry**, the lantern snail: Speed 10, Intelligence 90. **No Hurry**: 30% more damage to a foe that hasn't acted
  this round (60% mastered), so the field that sends the slow first is what turns it on. Signature **Lantern Hour**
  hits and sets Stasis Field. Forms: Lighthouse (Spirit/Light) and Mausoleum (Spirit).
- **The AI keeps the field up** (`AiContext.keepsField`): it sets it again whenever it is down.
- **The Reader speaks twice in a fight**: as the field first goes up, and in a cut-in at their last hero.
- **The splash** is the book falling open, portrait on the top leaf, line and team on the bottom; the same page closes
  the fight. One song, `reader`, for every Reader so far; no instrument an element, no lift at the last hero.

**Measured** (`scripts/sim/gyms.ts`, 40 fights a line, random unbuilt parties at the bout's level, directional): 95% won at
the first fight in 14 rounds, 78% at the rematch in 21. Beside them, Quill's last challenge 98% in 15 and the Sanctum's
Guardians 98 to 100% in 7 to 14: too close to rank Edith's first fight against Quill's last, so that is for playing. No
stuck fights. **Watch the length:** the rematch runs half as long again as the longest Guardian.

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

**As built:** the rematches open at the book's first ending, so the book has gone on rewriting them after it closed.
**Open:** whether winning it turns them back. Edith
remembers her front door, and her portrait stays rewritten.

**Mocked (2026-12-23):** `art/concepts/readers/index.html`, all eight pairs (`v2/<element>-a` first, `-b` rematch). The
splash and the fight cut-ins were built from these (§3b). Round one, in ordinary clothes, is `round-1.html`, with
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

## 6. Next

Play Edith's two fights before drawing the other seven. Each needs a signature hero, a team, its lines and two portraits
(the portraits exist).
