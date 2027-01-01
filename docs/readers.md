# Readers and their gyms

Started 2026-12-23. **All eight gyms are built, both fights each: Edith (§3b), Dawn, Greta, Fitz (§3c), Brand, Barnaby, Corvin and Fern (§3d).** Each line says whether it is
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

> **One more Reader, on the Inkmaster's side, is proposed** as the campaign's second rival: `docs/second-rival.md`.

**Decided (2026-12-23, per user direction):**

- **The gym leaders are Readers**, like the player. Each specialises in one element.
- **Quill is a Reader too, and he has forgotten it.** He believes he was always part of the book.
- **Quill is Basic or Ink**, never one of the wheel's elements.
- **Quill always carries some Ink attacks**, so he keeps his counter role whatever his element: Ink hits every
  element for 2×.

**Proposed:**

- **The Inkmaster got rid of the Readers by shutting them in his books** (decided 2026-12-23, per user direction; the rest of this list is proposed). Each leader got as far as one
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
  pays off under it. Spirit Haunts and runs out the Witching Hour; Steel is raw stats and has no field (2026-12-23); Light is a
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
  opens at the book's first ending (Library Rank I, 65) and needs no Rank III; the True Ending is 100. Every figure is a first pass:

| Gym | 1 | 2 | 3 | 4 | 5 | 6 | 7 (Edith) | 8 |
|---|---|---|---|---|---|---|---|---|
| Level | 10 | 12 | 15 | 19 | 23 | 29 | 38 | 46 |
| Heroes | 3 | 3 | 3 | 4 | 4 | 5 | 5 | 6 |
| Extras | none | none | none | none | an item | an item | two items | three items, the ace in a form |
| Rematch | 68 | 72 | 76 | 80 | 84 | 88 | 92 | 96 |

  Quill's own fights sit at 14, 30 and 60, the last with six in forms, all armed. **The first three gyms can each stand at
  place 1, 2 or 3**, with the same three
  heroes wherever they stand. They fielded two at place 1 until Wild's Edge went in front of them (2026-12-23, `docs/campaign.md` §17), which brings
  the player there with about four.
- **Decided (2026-12-23, per user direction): the rematches are optional.** They never gate the True Ending.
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

Holy Sanctum, Spirit, under the Witching Hour (Stasis Field until 2026-12-23, `docs/element-verbs.md` §5a). Every number here is a first pass.

| | First fight | Rematch |
|---|---|---|
| Opens on | Rank I; Runepeak waits on it | The book's first ending |
| Level | 38 | 92 |
| Team | Nod, Wick, Dread, Trance, Tarry; Dread and Trance hold an item | the same with Coil, all in forms and holding items |
| Pays | a boss's XP, 75 Paint, a note | the same, and Tarry |

- **Tarry**, the lantern snail: Speed 10, Intelligence 90. **No Hurry**: 30% more damage to a foe that hasn't acted
  this round (60% mastered), so the field that sends the slow first is what turns it on. Signature **Lantern Hour**
  hits and sets the Witching Hour. Forms: Lighthouse (Spirit/Light) and Mausoleum (Spirit).
- **The AI keeps the field up** (`AiContext.keepsField`, read in `src/run/pilot.ts`): it sets it again whenever it is down (§3e).
- **The Reader speaks twice in a fight**: as the field first goes up, and in a cut-in as their last hero comes out, whoever else still stands (2026-12-31, per user direction; it waited for one left standing).
- **The splash** is the book falling open, portrait on the top leaf, line and team on the bottom; the same page closes
  the fight. One song, `reader`, for every Reader so far; no instrument an element, no lift at the last hero.

**Measured** (`scripts/sim/gyms.ts`, 40 fights a line, random unbuilt parties at the bout's level, directional): 95% won at
the first fight in 14 rounds, 78% at the rematch in 21. Beside them, Quill's last challenge 98% in 15 and the Sanctum's
Guardians 98 to 100% in 7 to 14: too close to rank Edith's first fight against Quill's last, so that is for playing. No
stuck fights. **Watch the length:** the rematch runs half as long again as the longest Guardian.

## 3c. The first three gyms, as built

Every number here is a first pass. Each can be the first gym a player meets, so each teaches one field.

| | Dawn, Light | Greta, Steel | Fitz, Arcane |
|---|---|---|---|
| Chapter and field | Forbidden Forest, Sanctuary | Molten Foundry, no field | Storm Coast, Magical Surge |
| First fight | Empyrean, Sunup, Aegis | Rivet, Dozer, Valor | Zenith, Potluck, Pixie |
| Rematch | Carillon, Hart, Empyrean, Aegis, Aurum, Sunup | Valor, Sentinel, Rivet, Gallant, Ferra, Dozer | Zenith, Pixie, Tempest, Runescribe, Folio, Potluck |
| What it asks | hit one hero until it falls | raise your stats before she sets the field | spend while the Mana is there |

**Their signature heroes** each hit and set their Reader's field with a signature learned at level 7, so it shows even
at the first gym:

- **Sunup**, the rooster. **Rise and Shine**: whoever it heals gains Ambush 20 (40 mastered), and Sanctuary sends heals
  first, so the healed hero swings with it the same round. Signature **Cockcrow** goes at +1 priority. Forms: High Noon
  (Light), Weathervane (Light/Steel).
- **Dozer**, the iron rhino. **True Weight**: 25% more damage to a foe with no stats raised or lowered (50% mastered),
  which Sunder keeps that way. Signature **Cold Press** swings with Defense. Forms: Bullion (Steel), Crucible
  (Steel/Fire).
- **Potluck**, the cauldron toad. **Seconds**: when it gains Mana its partner gains half as much (as much, mastered), the
  round's regen included, which Magical Surge doubles. Signature **Boil Over** hits both foes. Forms: Full Boil (Arcane),
  Witch's Brew (Arcane/Shadow).

**The reader names and lines are first drafts.** A last-hero line never names a hero: the last one standing varies.

**Measured** (`scripts/sim/gyms.ts --gym <id>`, 60 fights a line, random parties of 3, 4 and 5 by place, directional):

| | First fight | Rounds | Rematch | Rounds |
|---|---|---|---|---|
| Dawn | 98 to 100% | 5 to 11 | 75 to 82% | 16 to 19 |
| Greta | 82 to 95% | 8 to 10 | 48 to 58% | 17 |
| Fitz | 95 to 100% | 4 to 6 | 57 to 67% | 10 to 11 |

No stuck fights. Dawn's team first ran 16 rounds early and 28 at the rematch, a wall of healers; the healing now sits
on Sunup and one partner. **Watch:** Greta's rematch is harder than the later Edith's. **Pacing** (`essencePace`, 6 runs a
starter): a Tidecaller player waits about 11 expeditions between the second chapter and the third, 7 of them there before these gyms,
since the Forest's Guardian beats Water.

## 3d. The last four gyms, as built

Every number here is a first pass. Each stands at one fixed place on the road.

| | Brand, Fire | Barnaby, Water | Corvin, Shadow | Fern, Nature |
|---|---|---|---|---|
| Chapter and field | Ember Savanna, Scorched Land | Necropolis, Downpour | Clockwork Vault, Blood Moon | Runepeak, Verdant Earth |
| First fight | Taper, Crimson, Kiln, Kitsu | Leviathan, Flurry, Hush, Mizzle | Vex, Marrow, Widow, Lucius, Pilfer | Lotus, Mordrax, Sylva, Hollowbark, Crag, Bumble |
| Rematch | Crimson, Kitsu, Tinder, Kiln, Drake, Taper | Leviathan, Flurry, Rime, Hush, Floe, Mizzle | Vex, Marrow, Widow, Nightshade, Lucius, Pilfer | Lotus, Sprig, Mordrax, Hollowbark, Crag, Bumble |
| What it asks | Rest or switch the Burn out | choose when to switch, since Freeze follows | keep Bleed off, and heal before it lands | burst one hero down |

- **Taper**, the flame giraffe. **Catching Fire**: when an enemy takes Burn damage its partner is set Burning if it isn't
  (mastered, Taper gains 10 Mana too). Signature **Long Burn** Burns and sets Scorched Land. Forms: Bonfire (Fire),
  Candlelight (Fire/Light). It **leads** Brand's first fight: nobody else can set the field by level 19.
- **Mizzle**, the rain penguin. **Cold Welcome**: an enemy entering the field is Frozen, leads included (mastered, it loses
  DEF ▼ and WIS ▼ too). Signature **Rain Check** Freezes and sets Downpour. Forms: Commodore (Water), Thunderhead
  (Water/Arcane).
- **Pilfer**, the raccoon. **Light Fingers**: a hit on a Bleeding foe steals 15 Mana (30 mastered). Signature **Moonlight
  Robbery** Bleeds both foes and sets Blood Moon. Forms: Mastermind (Shadow), Safecracker (Shadow/Steel).
- **Bumble**, the bumblebee. **Pollinate**: its hits give its partner Renew (itself too, mastered). Signature **Honeyflow**
  heals it for half the damage and sets Verdant Earth. Forms: Queen Bee (Nature), Honeycomb (Nature/Light).

**Measured** (`scripts/sim/gyms.ts --gym <id>`, 60 fights a line, random parties of six, directional):

| | First fight | Rounds | Rematch | Rounds |
|---|---|---|---|---|
| Brand | 93 to 95% | 10 | 43 to 50% | 13 |
| Barnaby | 100% | 7 | 70 to 80% | 14 |
| Corvin | 92% | 10 | 43 to 50% | 11 |
| Fern | 82% | 16 | 58 to 73% | 14 |

No stuck fights. Brand's and Corvin's rematches first read 28 to 35%; their items and hardest moves came down. **Watch:**
Barnaby's first fight reads easier than Brand's before it, and the rematches don't climb in order of level.

## 3e. How a Reader plays

**Decided (2026-12-23, per user direction): Readers play smarter than any other fight in the game.** Every other campaign
foe picks its move by weighted chance, one hero at a time (`src/run/ai.ts`). A Reader is flown by the pilot
(`src/run/pilot.ts`, `together`), at both fights. It reads only what the player can see, never this round's orders.

- **Plans its two heroes as a pair**: both into a foe neither can finish alone, one each when one is enough, and never the
  same status, heal or field twice.
- **Switches by choice**: out of a bad matchup, or before a Rest can set its Runes off for the knockout.
- **Picks who comes in** for a fallen hero by the board, not by the order of the bench.
- **Sets its field** with one hero while it is down, and leaves it alone while it is up.

**Measured** (`scripts/sim/gyms.ts`, 100 fights a line, random unbuilt parties at the bout's level, directional), the old AI
and then this one, nothing stuck:

| | First fight | Rematch |
|---|---|---|
| Dawn (place 1 / 2 / 3) | 99 / 99 / 100 → 87 / 92 / 100% | 82 / 86 / 77 → 29 / 28 / 37% |
| Greta (place 1 / 2 / 3) | 79 / 81 / 96 → 57 / 73 / 86% | 52 / 45 / 50 → 21 / 20 / 17% |
| Fitz (place 1 / 2 / 3) | 91 / 100 / 100 → 81 / 88 / 100% | 70 / 73 / 68 → 32 / 38 / 39% |
| Brand | 95 → 80% | 52 → 30% |
| Barnaby | 100 → 100% | 68 → 56% |
| Corvin | 94 → 87% | 51 → 21% |
| Edith | 91 → 73% | 63 → 29% |
| Fern | 78 → 53% | 62 → 34% |

**After Wild's Edge** (same day, 80 fights a line, parties of 4 / 5 / 6 at the bout's level, first fight, place 1 / 2 / 3): Dawn 90 / 93 / 100%,
Greta 78 / 91 / 98%, Fitz 83 / 95 / 99%. Two levels under, Greta at place 1 is 55%. She runs 12 rounds there.

The figures in §3b to §3d were read against the old AI. **Eased:** Greta's first fight fell to 37% at the first place, so
Dozer holds Iron Skin there instead of Cold Press; the 57 / 73 / 86 is after that. **Watch:** Greta at the first place and
Fern, both required; and the rematches, optional but far harder than they were.

**Quill no longer explains the Readers** (2027-01-01, per user direction: the writing was over-explaining). The stop on the book's
page is gone; the first Reader met says what they are (§4a), and How to Play has a Readers page. **Two lines are decided lore**
(2026-12-23, per user direction) and are still said there: the Inkmaster shut them in too, and Quill can always tell a Reader
and does not know how, a clue to what he is.

## 4a. How a Reader is met

**Decided (2027-01-01, per user direction): the meeting is played, not told**, with small walking sprites, on the chapter's own
map at its own campfire (`ReaderMeeting`, `data/readerMeetings.ts`). The party walks in, the Reader and their hero are in the
middle of something, and the hero goes up the road and is lost to the ink, or is simply gone. Nobody says what the player can see.

- **A script is data**: say, walk, hop, a mark over the head, look up the road, ink, rain, a shake, a wait. One each, none alike.
- **Lines are short and in character**; no line says what an element does or where the gym is.
- **The first Reader met** has two more lines, Quill's and theirs, for the lore above.
- **A tap finishes the line, or skips to the next one.** The bout is unchanged, and a save past the chapter never sees the scene.

**A shut chapter names everyone still to beat** (`chapterLock`): *Beat Fitz to open*, *Beat the Forbidden Forest Reader to
open* before that chapter is cleared, and *…, then Quill, to open* where he stands in the way too.

## 4. How a Reader looks and sounds

**Redrawn (DECIDED and BUILT 2026-12-28, per user direction): full cartoon figures, drawn like the heroes.** The
128px portraits were finer, older-faced and moodier than everything beside them. This replaces "large portraits,
not battle sprites" below; the element pushed to the extreme and the two looks both stand.
- **What sets a Reader apart from a hero:** 64px against a hero's 48 at the same pixel size, so a head taller; a ring of
  their element underfoot at the fire; rays of it behind them everywhere else; and a pose no hero has.
- **Each strikes a pose** (`ReaderPose`, nine 96px frames): Dawn leaps, Greta punches at the page, Fitz points, Edith lifts
  her lantern, Brand's fist goes up, Barnaby orders full ahead, Corvin's cloak opens into wings, Fern jumps. It plays on
  the splash and on both cards mid-fight, landing with a slam. Greta sets no field, so she has only the last-hero card.
- **Recipe:** PixelLab `create_image_pro_flash` at 64px, seed 11, Quill's sprite as style reference with the palette off;
  the rematch and the pose by `edit_image_pro_flash`; the frames between by `animate_image_pixminimax`, first and last
  frame pinned. Loose specks are stripped.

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
- **Nod is the only Spirit hero who can learn Stasis, Distort and Hindsight**, so it is the Spirit gym's natural ace.
  Wick (Speed 20) and Dread (30) are the slow bodies.
- **Every foe but a Reader mostly reads the type chart** (§3e). `playsEngines` (`src/run/ai.ts`) plays set-up and payoff but is on only
  for the shelved Cycle IV, and it knows only the Witching Hour's clock (it Haunts near midnight).

## 6. Next

Play them: every level, team, line and number is a first draft. Then the art and sound that are still one for all: a song an
element in place of the one `reader` theme, which nobody has judged by ear. **Playtesters are wanted around the beginning of
2027** (per user direction).
