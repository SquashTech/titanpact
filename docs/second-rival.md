# The second rival

Started 2026-12-31. **The first meeting (§4) is BUILT the same day, per user direction, unplayed**; the later fights are not.
Each part says whether it is decided or proposed. The name **Sable** is a placeholder.

> **The choice is a gift now, 2026-12-31** (per user direction; where §4, §4a, §5, §7 or §8 disagree, read this).
> - **Beaten, Sable calls all three useless and tells the player to take one.** Nobody is in the ink, so the pick joins at once and costs no Paint.
> - **The other two run off, and become rare spawns** (`runawayAt`, `src/run/campaignMap.ts`). Each walk on a map has a 15% chance
>   (`RUNAWAY_CHANCE`, first pass) that one stands, inked, in place of an area's plain Doodles, or of a nest's once its Guardian has
>   fallen. Beating them is an ordinary rescue, but spends no rescue spot. Miss them and they can turn up again on any later walk.
> - **They no longer come home at Quill's last challenge**, and aren't on Sable's team in later fights. So §5's team of five needs two other
>   heroes: **open**.
> - **The three are amphibians, 2027-01-01** (per user direction), facing the lizard starters: Scrawl the axolotl, **Rivet** the armored toad
>   and **Wick** the lantern frog. Rivet and Wick are Warden and Totem redrawn and renamed: same ids (`ironWarden`, `totem`), moves, stats and
>   forms. Warden's passive was called Rivet, so it is **Plate Up** now. Rounds of art are in `art/concepts/amphibians/`.

## 1. What is decided

**Per user direction, 2026-12-31:**

- **A second, villainous rival** joins the campaign, to give it a source of conflict.
- **Its team is Arcane, Steel and Spirit, with Shadow sprinkled in.**
- **Quill's team stays Fire, Water and Nature, with Light and Basic sprinkled in.**
- **The early hero from the other triangle is a choice**, not a fixed Steel hero.

Everything below is proposed, but for §4, which is built as §4a says.

## 2. The gap it fills

Nobody on screen opposes the player on purpose until the Inkmaster. Quill fights because the ink makes him
and says he hates it. The Readers are eccentric, and a gym is a test.

| Boss | Why it fights | What it tests |
|---|---|---|
| Guardian | It guards the chapter | One huge body that breaks the rules |
| Reader | It loves one element | A plan built on that element |
| Quill | He has no choice | The starter's own triangle |
| **Sable** | **They want to win** | **The rest of the party** |

The two triangles are neutral to each other. A party of only Fire, Water, Nature and Basic never hits Sable's Arcane,
Steel or Spirit heroes hard, and is never hit hard by them. The advantage has to come from heroes the player went out and found.

## 3. Who Sable is

- **A Reader who took the Inkmaster's side.** The others were shut in the book and stopped at a chapter. Sable
  made a deal, and commands heroes for him.
- **Quill's mirror.** Quill has no choice and hates it. Sable had one and enjoys it.
- **They want the Pen.** `docs/readers.md` §2 already leans toward the Pen as the real enemy, and the Reader who
  holds it next being the player. Sable is the Reader who would take it gladly.
- **They treat heroes as things.** A hero that loses is left behind. That is the reason to dislike them, and it is
  shown in the first scene, not told.
- **They never fight in person.** Quill fights beside his team. Sable stands behind theirs, as the Readers do.

## 4. The first meeting, and the choice

**Where:** the way home from Wild's Edge, once its Guardian has fallen. It comes before Chapter 2, which is where
the simulated party of two struggles (`docs/campaign-tutorial.md`).

1. **Sable blocks the road** with three heroes: one Arcane, one Spirit, one Steel.
2. **The fight is three against three.** The starter, Fang and Quill, who stays for one more fight and says goodbye after it.
   Two of Sable's lead and the third comes in off the bench, so the player sees all three in action before
   choosing.
3. **Sable loses, and walks off in disgust.** Their heroes are down, with the ink closing over them.
4. **The player reaches one in time.** They tap the one to save. Paint washes it clean, as it did Fang.
5. **The ink drags the other two back to Sable.**

A loss costs nothing and the fight is played again, as at every interlude.

**The two left behind stay on Sable's team.** They come back in each later fight, higher in level and then
evolved, and join for good when Sable is beaten for the last time. The passed-over starters already work this way
with Quill (`unpickedStarters`). So the choice shapes three fights, and nobody is lost for good.

**Is this the second starter pick again?** That pick was cut because it came straight after the first one and drew
on the same triangle. This one comes a chapter later, from the other triangle, and the player has fought all
three first.

### The three

One easy-to-read job each, so the question is what the party lacks. Figures are base stats.

| Hero | Element | Job | Why pick it |
|---|---|---|---|
| **Rivet** | Steel | Wall | 240 HP and 100 Defense, and raises its partner's Defense |
| **Scrawl** | Arcane | Attacker | 105 Intelligence, the party's first big magical hitter unless the starter is one |
| **Wick** | Spirit | Support | Bless from the start, and gives its partner Ambush |

Alternatives, if one doesn't suit a villain's team: **Gallant** for
Steel; **Presto** for Arcane; **Dread** or **Sorrow** for Spirit.

Two of the three are slow. If that feels bad beside Riptide, Sorrow (Speed 100) replaces Wick.

## 4a. As built

Rules in `src/run/sable.ts`, words in `src/data/sableLines.ts`, the scene in `src/view/campaign/SableScene.tsx`. Every number is a first pass.

- **It plays straight after the first clear of Wild's Edge**, and on Play from camp until it is won. The first meeting has only
  *Fight*; after that *Not yet* goes on to the chapters, so nobody is stuck behind it.
- **The three are level 5 with 70% of their HP** (`SABLE_LEVEL`, `SABLE_HP`). At full HP the sim won 30 to 65% of tries in nine
  rounds, too much for an introduction; at 70% it is 75 to 91% in seven. Lowering the level barely helped.
- **The plain AI flies them.** Sable speaks at their last hero but does not plan as a gym's Reader does (`FightReader.easy`).
- **It pays a boss's XP.** Washing the saved hero costs Paint as any rescue does. They join at level 5, ahead of the first
  clear's essence pick, so that can go to them.
- **Until §5's last fight is built, the two left behind come home with Quill's last challenge**, beside the starters, so
  nobody is lost for good. His line there now says it let *everyone* go.
- **An older save** meets them on its next Play, at its party's own level, with any hero it already holds swapped for another
  of that element. Past Quill's last challenge they never come.

**Chapter 2, Rank I, mean tries to clear** (`scripts/sim/campaign.ts --bare --save`, 40 runs a cell, the old trail layout, directional):

| Starter | Nobody | Rivet | Scrawl | Wick |
|---|---|---|---|---|
| Cinder | 3.2 | 1.8 | 1.9 | 1.8 |
| Riptide | 11.2 | 4.6 | 6.5 | 4.2 |
| Sprig | 2.2 | 1.6 | 1.5 | 1.4 |

"Nobody" also goes without the fight's XP. No choice is a trap, and **Riptide's road is still the hard one**. The table was
measured before Tide Guard was buffed the same day (`docs/campaign.md`, the starters).

## 5. The later fights

| Fight | Where | Level | Team |
|---|---|---|---|
| **1. The road home** | After Wild's Edge | About 5 | The three |
| **2. The rematch** | In place of Quill's rematch, before Chapter 8 | 30 | The two left behind, two more of the triangle, and the ace |
| **3. The Library door** | Between the Blighted Shrine and the Library | About 62 | The same five, all evolved and armed |

- **The ace is one Shadow hero, Lucius.** One is enough: Corvin is the Shadow Reader, and a second Shadow team would
  blur them both.
- **The team is the same five each time, not a counter-pick.** The player learns to hate particular heroes, and can
  build against them.
- **Winning the last fight frees all three** still with Sable: the two left behind, and Lucius.
- **How it ends for Sable:** beaten at the Library's door, they ask the Inkmaster for another chance, and he strikes
  them out. The loyal one is thrown away, a chapter before the unwilling one is mourned.

## 6. What changes for Quill

- **He keeps his first challenge (level 14) and his last (level 60).** Both already field the two starters the player
  passed over, so they fit his triangle.
- **He loses the level 30 rematch.** Three Quill fights become two, and Sable adds three, so the campaign gains two
  boss fights, one of them short.
- **His last team stops being a counter-pick** (`counterTeam`) and draws from Fire, Water, Nature, Light and Basic.
- **He knows Sable.** He can always tell a Reader, and Sable is the first to hint that he was one. That seeds the
  reveal early.

## 7. What it reverses or touches

- **The rematch's hook**, *"it picked the rest of my team this time: every one chosen against yours"*, goes with it.
- **Rank III of Chapters 2 to 4** opens on Quill's rematch. It would open on Sable's second fight.
- **"Quill is Basic or Ink, never one of the wheel's elements"** (`docs/readers.md` §2) is about Quill himself. This doc
  reads the new direction as his **team**, so both stand. His later challenges still give him the element that beats
  the starter, which the older line had already ruled out.
- **"Quill drafts his team against the player's party"** (`docs/readers.md` §1) stops being true.
- **Rescues** (`docs/campaign.md` §16b). The three, and Lucius, leave the rescue draw until Sable falls, as the
  starters do. Every hero must still be obtainable, which `test/campaignRescue` checks.
- **Old saves.** One that beat Quill's rematch counts Sable's second fight as won. One past Wild's Edge gets the first
  meeting as an optional card, with any of the three it already owns swapped for another hero of that element.
- **Art:** built, `art/readers/sable.png` and its pose, by the recipe in `docs/readers.md` §4. Three looks were drawn
  (`art/concepts/sable/`): the blade collar is in, and the wide hat was too close to Corvin's.

## 8. Open questions

1. **The name, and what Sable looks like.** Quill is dark-haired in a red scarf, so Sable needs a clearly
   different outline.
2. **Does a win at the road home feel earned if Sable then takes two heroes back?** The risk is that the player feels
   robbed after winning. The line has to put it on the ink and on Sable.
3. **Does anyone say the two will be back?** Saying it makes the choice easier. Not saying it makes it matter more.
   Recommended: Quill says it, since a player who thinks a hero is gone for good may restart.
4. **Is Sable in the postgame?** Struck out at the Library's door, they could be written back for one last fight, like
   the Readers' rematches.
5. **How hard should the first fight be?** It should be hard to lose. It introduces a villain and is not a wall.

## 9. Build order

1. **BUILT: the first meeting and the choice.** It fixes the bare early party, and it is enough to tell whether Sable works.
   Re-measure Chapter 2 with each of the three.
2. **The level 30 fight**, with Quill's rematch retired and the saves carried over.
3. **The last fight, and Sable's ending.**

Play each before starting the next.
