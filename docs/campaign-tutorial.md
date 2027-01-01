# The campaign's guided opening

> **STATUS: BUILT (2026-12-18, per user direction).** The campaign had dropped the roguelike's
> scripted tutorial. The opening is now driven by the game: a glove on the one tap each screen asks
> for, every other tap held, until the first dungeon's Rank I falls. Fight script
> `src/run/campaignTutorial.ts`, screen steps `coachStep` in `src/view/campaign/CampaignApp.tsx`, the
> overlay `src/view/campaign/Coach.tsx`, pinned in `test/campaignTutorial.test.ts`.

> **The first hire is a free pick since 2026-12-22** (`docs/campaign.md` §16b, per user direction): after the
> opening fight two heroes stand beside Quill on the battle painting and the player takes one. Read "the hire"
> below as that hero, and "the Recruit Board" as that scene.

> **The first dungeon is Wild's Edge for every starter since 2026-12-23** (`docs/campaign.md` §17, per user direction). It borrows
> `tutorialDoodles` and `tutorialArrival` from the chapter after it, so the lessons still answer the starter. Its Guardian is Basic, with no
> weakness, so Quill says to bring everyone and wear it down.

> **Fang is the first hero to join, for everyone, since 2026-12-31** (per user direction): being handed a second starter-like hero right after
> choosing a starter felt odd. He comes out of the trees in the ink after the opening fight (`FreeFang`), and the Paint that fight paid
> washes him clean (`meetFang`, 15 of the 50), which teaches cleaning before any rescue. There is no pick, and Crimson, Kappa and
> Mordrax are ordinary rescues. Wild's Edge holds nobody now: his thicket is a plain fight. Quill's scene on the first rescue
> plays in the chapter after, where he says this one has to be fought. An older save past the opening gets Fang when it loads.
> Measured (directional, plain AI both sides): Wild's Edge is still cleared 96 to 99%, but the next chapter takes about twice the tries
> with one hero fewer (`campaign.js --bare`: 1.7 to 3.6 for Cinder, 4.6 to 11 for Riptide, 1.4 to 2.1 for Sprig). If play agrees, the answer
> is one more guaranteed hero from the other triangle: Arcane, Spirit or Steel.

> **Each guided fight's lesson is needed now, 2026-12-31** (per user direction; where a line below disagrees, read this):
> - **Every guided fight opens on the VS card**, tapped through like any other. Lessons used to skip it.
> - **The opening fight says how battle works** (`StoryCue.talk`, `FightTalk`), a tap a line ahead of the glove: this is the Inkmaster's
>   book, so it goes in turns, everyone picks and then everyone acts; then, the turn order ringed, fastest first.
> - **The practice's Doodles stand at 140 HP** (`PRACTICE_DOODLE_HP`): the new hero's hit falls short alone, and Ink Splash landing
>   first is what turns it into a knockout.
> - **The arrival on the first floor stands at 240 HP** (`ARRIVAL_HP`), past what the starter and Fang can do in a round, and its hit is
>   scripted at the starter, so Quill coming in takes it.
> - **The element chart is shown there, mid-fight**, the arrow from the arrival's element to the starter's in red. It left the camp.

> **Fang is fought before he joins, 2026-12-31** (per user direction; where a line above or below disagrees, read this). Joining for free
> skipped the loop the whole campaign runs on: beat an inked hero, then wash them with Paint.
> - **After the opening fight he comes out of the trees in the ink, a Doodle beside him** (`FreeFang`, `fangEncounter`). Quill says the one
>   way to save a hero from the ink is to beat them. The starter and Quill fight the pair, and the wash follows the win.
> - **It replaces the practice fight**, so there are still three guided fights. Its lesson moved here: `FANG_DOODLE_HP`, by starter (235 / 185 /
>   175), sits past the starter's hit alone and inside that hit with Ink Splash.
> - **It explains Basic**: the element chart with only Basic lit, and Quill saying nothing is strong or weak against it.
> - **He has his own HP**, where a later rescue has 1.75 times. At 1.75 the sim beat him 62 to 80% of the time; at his own it is 87 to 93% in
>   about 4.5 rounds, before the guided first round is counted (directional). A loss costs nothing and is played again.
> - **Quill's scene at the next inked hero** says it is just like Fang, but the ink has had longer to work.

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
  glove then sits on Begin, and the cards stay open. On the Recruit Board there is **no glove**
  (2026-12-22, per user direction): Quill's line gives the one rule, the recruit of the starter's own
  element is greyed out, and the pick is the player's.
- **The opening fight guides round 1 only**: the starter's best hit on the first Doodle by
  matchup, Quill's on the second, the glove on the move and then its target, Quill calling the
  plan over the field. From round 2 the fight is the player's (in practice the guided round wins it).
- **Three guided fights, not one** (2026-12-20, per user direction): the opening fight, a practice
  fight after the first hire, and the first dungeon's floor 0. Sending Quill out only to swap him
  straight back taught switching as a chore; each fight now teaches one thing when it matters.
- **The practice fight teaches spread moves and holding to inspect** (2026-12-20, per user direction).
  The new hire and Quill lead against the first chapter's
  two Doodles, the starter on the bench. Quill's kit gains **Ink Splash** (Basic, physical, both foes,
  30 power, 30 Mana; `GUIDE_SPREAD_ID`). In round 1 the glove puts the hire's best hit on the first
  Doodle, then HOLDS Ink Splash with a filling ring. The held card opens with **one thing marked, who it
  hits** (`MoveAnatomy`; cut 2026-12-22, per user direction, from four numbered parts that buried the spread):
  the line under the power is ringed, and above the card two real stubs read it, one foe and both foes.
  Once the card is closed the glove taps Ink Splash and it
  hits both. From round 2 the fight is the player's. It pays XP only, is owed once (`practiceDue`, the
  `practice` lesson), is played again on a loss, and after a reload the Camp's Venture forth leads to it.
- **The hire and the practice fight are one scene** (2026-12-22, per user direction: the fight started
  abruptly, with no change of music, and never said how to hold). `JoinScene` replaces the Hired screen for
  the first hire: the hero joins Quill on the first chapter's battle painting, its two Doodles drop in, Quill
  says why there is a fight, then Fight. A loss, or the camp's Play after a reload, comes back to it. The
  practice fight plays the battle theme.
- **The hold is asked for in words** (same day). Quill's turn has lines of its own (`StoryCue.holdLine`,
  `heldLine`): *"Press and hold Ink Splash to see what it does"*, then, its card closed, that any move or hero
  can be held, and to tap it. The glove carries the word **Hold**; a quick tap is answered *Keep holding*, and
  the third opens the card anyway. On the card Quill reads the one line the lesson is about: one long line
  under the power hits both foes.
- **Floor 0 teaches the switch by an arrival** (2026-12-20, per user direction, replacing the round-1
  swap of 2026-12-19). It fields the dungeon's two `tutorialDoodles` and a third on the bench, its
  `tutorialArrival`: Quill's element, which the starter is weak to (Water in the Forest, Nature in the
  Foundry, Fire on the Coast). The starter and the hire lead. In round 1 the starter knocks out the
  first Doodle (fixed rolls) and the arrival walks in; in round 2 the hire calls it, *"That one hits
  Cinder hard. Swap Cinder for Quill."*, and the glove takes Switch and Quill, who resists it. The
  hire's move is the player's. Every recruit gets the lesson.
- **Quill opens the campaign** (2026-12-19, per user direction). Before any save exists he speaks
  three lines, one a tap: the Inkmaster has trapped the player too, every place ends with a Guardian
  and the way out is past the last, and he will teach what he knows. **Quill is a fellow prisoner**
  (2026-12-19, per user direction): the Inkmaster makes him stand beside the Guardians, so when he
  stands across the field it is against his will, and his first line is true. The starter pick carries his
  line on the triangle, and a word on whichever starter is tapped (lines in `src/data/quillLines.ts`).
- **The opening is five taps to the first fight, from ten** (2026-12-22, per user direction): two lines, a starter,
  Choose, Fight. The element chart waits for the first recruit, where a second element is the question and round 1
  has already shown a super-effective hit; the Reader's word is folded into his second line; Set off is gone.
- **Quill speaks only where a step teaches something**: hiring, heading out, why Rank I, the first
  floor, the Rest keeping Paint safe, the Guardian.
- **No glove while Quill talks at the camp, or on the screen before the first fight** (2026-12-21, per
  user direction): Go on and Fight explain themselves.
- **The screen before the first fight stands on the first chapter's painting** (2026-12-21, per user
  direction), Quill and the starter facing its two Doodles. It says what Doodles are (the
  Inkmaster's lost, unfinished drawings, and they do as he says) and goes. The second beat, who the
  starter hits hard, was cut in the review of 2026-12-22: round 1's own bubble says it seconds later, over
  the field it is about.
- **The tutorial walk has no forks** (2026-12-21, per user direction): the first dungeon's first walk
  takes one stop a floor, so no Elite or treat, and Fang's floor is Fang alone. Quill names it: *"Look,
  a lost hero! Defeat Fang in battle, and we will be able to recruit it back at the campsite."* At the
  Guardian he names the party hero whose element hits it hard, and says to keep it in the fight.

- **The Rest is the last stop before the Guardian, and Fang stands alone** (2026-12-28, per user direction): a playtest lost
  the starter to Fang and met the Guardian without it. Wild's Edge runs fight, fight, Fang, fight, Rest, Guardian; the
  Doodle beside Fang is gone and he stands at 1.5x his HP for it. `scripts/sim/firstWalk.ts` (directional, plain AI both
  sides): the starter at the Guardian 54-79% to 93-98%. Every other chapter keeps its rescue after the Rest.

- **Quill explains the first rescue in a scene of its own** (2026-12-23, per user direction), replacing his one
  line over the trail. As the party reaches the first hero in the ink, he knows them, the ink takes hold in front of
  him, and he says what a win does, that the Guardian must fall too, and what a loss costs. Told once
  (`RESCUE_LESSON`); a save past the guided walk gets it at its next rescue, with a word on the other path, and
  never while Quill is gone from the book.

## 3. The steps

| Screen | The glove | Quill |
|---|---|---|
| Quill's intro (no save yet) | two lines, no glove | Trapped too, and the way out is the last page; you're a Reader |
| Starter pick | the starter's card, then Choose | the picked starter's strength; the two walk off on their own |
| Intro | Fight | the existing line |
| Opening fight, round 1 | the move, then its target, for each hero | we fight in turns; fastest first; then the type and the plan |
| Report | Go on | — |
| Fang freed (`FreeFang`) | no glove; Wash clean | who that is; the ink has only just caught him; Paint takes it off |
| The hire joins, the Doodles drop in | — | good timing, let's see what the new hero can do |
| Practice fight, round 1 | the hire's move and target, then a hold on Ink Splash, its card read, then the tap | it won't be enough alone; press and hold; it lands first, so the hit can finish the job |
| Report | To the camp | — |
| Camp | Venture forth | a party of two, head out |
| Expeditions | the first dungeon's Rank I | each rank harder, pays more |
| Lock-in | Set out | — |
| First floor's lead pick | the starter, then the hire, then Battle | — |
| First floor, round 1 | the starter's move and target | — |
| First floor, round 2 | Switch, then Quill | the element chart; it's too sturdy to knock out first, so send me in |
| A floor | Fight | the first floor: one at a time |
| The Rest floor | Rest | — (the stop card says it) |
| The rescue, reached (`RescueIntro`) | — | who that is; the ink has hold; a win frees them, the Guardian keeps them, a loss gives them back |
| The rescue's floor | Fight | — (he has just said it) |
| The boss floor | Face the Guardian | hit it with what it's weak to |
| Rested, floor won, defeat | the one button | — |

The glove reaches down from above when its target is at the canvas's foot (the tab bar).

**Quill's line never covers what the screen is showing** (2026-12-20, per user direction). A screen with a
seat for it (`.cmp-coach-dock`: the trail, above the stop card; the hero sheet, under its stats) takes the
line in its flow; anywhere else the bubble is set down where it covers the least that is tappable, worded
or pictured, nearest the glove. A line that repeats the screen is cut: the Rest's was.

## 3b. The lessons on the map (2026-12-29)

Wild's Edge is a walkable map (`docs/exploration.md` §5b), so the walk's lessons play there. Where the table above says
floor or stop, read this. A save partway through the old trail still gets the trail's own steps.

**On the map the glove points and never holds.** Every tap works, so a player who wanders off is not stuck.

| Lesson | On the map |
|---|---|
| Setting out | the glove on the arrow out of camp: tap an arrow and we'll walk that way |
| The first fight (three Doodles, the lead pick, the switch to Quill) | the meadow, the same script; it stays the lesson until that fight is won |
| New: a way that wants an element | at the crossing, the glove on the way the starter opens; then a word that the others can wait |
| The Rest | the glove on Rest |
| The Guardian | the same line, at its door |
| Going home and coming back | the camp says everyone's rested, and shall we go back |
| Two lost heroes to choose from | cannot come up here: there is one |

Quill walks last in the party, has a card, and heals at the campfire with everyone else, until the Guardian falls.

## 3a. The lessons after the guide leaves (reviewed 2026-12-22)

`src/view/campaign/lessons.tsx`. Each is taught once, the first time it has something to do. One marked
*waits* never follows another on the same visit to camp.

| Lesson | When | Taps |
|---|---|---|
| Items (*waits*) | the first item in the stash | four: Party, the ring, the item, Give |
| Shop (*waits*) | Nibbit is saved, on Chapter 4 (`docs/campaign.md` §8d) | two, free: Nibbit's stall is up, then a Palette's boost lasts worn or not (since 2026-12-23) |
| Tree | the first visit home, with Quill's gift waiting | the gift's bubble, Essence, then held: the hero's third move, its Learn (2026-12-23, per user direction). A hero already at the fork gets the Fork line instead, free |
| Fork (*waits*) | Tree is taught and that hero stands at the fork, neither road begun | Free: the first step of a road, with the line that each road ends in a new form |
| ~~Palettes~~ | folded into the Shop's, 2026-12-23 | |
| Four moves (*waits*) | a hero knows a fifth move | two, free: a carried move, then the one that replaces it |

**Quill brings the starter its own essence** (2026-12-22, per user direction): the first dungeon drops the
element the starter beats, never its own, so its tree sat idle. On the **first visit home**
he gives an Essence Box of **100** of the starter's element (`GIFT_ESSENCE`, first-pass, flagged), once, and the
Tree lesson follows on the same visit.

**One lesson a trip home** (2026-12-23, per user direction, replacing the gift on the second visit): the first teaches the
tree, the second items, as Gnubble moves in, and the Shop waits for Chapter 4. Riptide's third move, the one this lesson
buys, is **Siphon** rather than Refresh (same day): on 200 simulated walks a figure of the Foundry it cleared 33% against
23% at level 7 and 41% against 35% at level 9 (directional). Refresh opens its first road instead.

**The Tree lesson went missing for a player who fought a gym first** (found in play, fixed 2026-12-23). *Waits* was
cleared only by entering a dungeon, so a gym trip came home to Quill's gift with the lesson still waiting. It is
counted by visit now (`state.camp.visits`), and the Tree goes first and waits for nothing but the gift. A tap elsewhere
on the screen no longer ends it.

**The Tree lesson teaches the hold** (2026-12-30): the glove holds the first step, and the lesson ends when essence is spent
(`Lesson.endsOn`), not on a tap.

What the review changed:

- **The Essence lesson had stranded every new player.** It pointed at the old board's buy buttons, which the
  tree no longer draws, and held the Essence tab, already open, for ever. The lesson has a new id, so a save
  that finished the old one is taught the tree. **No step may hold a tab that is already open** (`tab()`).
- **The tree opens on its way up** (`.is-way-up`): the lowest step that is affordable and leads somewhere
  new. The glove points at the same one. A gem under a move already known counts for neither.
- **The Rules hold the campaign** (`ManualPage.mode`, `manualPagesFor`), opened from the camp's Options and in
  a fight. The book still taught copies, ranks, packs, Pages and Cycles; those pages are the roguelike's now.

## 4. Open — for the designer

1. **The victory screen of the opening fight has no glove.** It is the fight screen's own, one button.
2. **Rest has no lesson, and needs none** (2026-12-22): a hero that can't pay for any move is shown one row,
   Rest, and what it does.
3. **The opening fight, the practice and floor 0 all field the first chapter's two Doodles** (the
   Foundry's are two Kindlers in all three); floor 0 adds the arrival.
4. **Ink Splash's 30 power and 30 Mana are a first pass.** At level 5 it takes a Seedsower to about a
   quarter of its HP and a Brambleback to two thirds: weaker per foe than a single hit, stronger in sum.
5. **Party management** (seating, the hero sheet) has no guided step.
6. **A form has no lesson.** The tree's own line names it, and a road that is done glows.
