# Exploration and Treasures

> **PARTLY DECIDED, NOTHING BUILT** (2026-12-29, per user direction). A throwaway mock-up of the
> Forbidden Forest is in `art/concepts/explore-forest/`. Until a part of this is built, the trail and
> the ranks in `docs/campaign.md` §7 are the rule in force. Every number here is a first-pass figure.

## 1. Why

Progression feels on the rails, and the game lacks a reward a player reads at once as "my team just
got stronger". Essence is the closest, and it needs spending in a tree first.

## 2. Decided

- **Treasures.** A Treasure is a permanent bonus to every hero the player owns, or to every hero of one
  element, those rescued later included. It is never equipped, so it adds no upkeep to a roster of 84.
- **Treasures found whole are fairly rare and hard to get.**
- **Some Treasures can be crafted**, which is where random loot comes in.
- **Farming is optional.**

## 3. Proposed: Treasures and crafting

| | Found | Crafted |
|---|---|---|
| Where | Hidden or guarded on a map | At camp, by someone met on a map |
| Size | Big, one of a kind | Smaller, improved a couple of times, then finished |
| Example | Ember Crown: Fire heroes +10 Attack and Intelligence | Whetstone: all heroes +5 Attack, then +10, then +15 |

- **Materials, not Paint.** Paint would set every Treasure against a Palette and make a second shop.
- **Two materials a place**: a common one from its Doodles, a rare one from its hardest fights. They
  show on the place's page, never in a bag.
- **The drop is random, the result never is.** No rolls on a Treasure, so nothing to compare or discard.
- **The rare drop gets likelier with every miss**, and a Guardian's first defeat always pays one.
- **Leftover materials trade for Paint** once nothing is left to make from them.
- **A shelf at camp** shows the Treasures owned and a gap for each one missing.

## 4. Proposed: what keeps farming optional

- **The story is tuned for a player who never farms** and found about half the Treasures within reach.
- **Enemies never scale to the Treasures owned.** Every Treasure is finite, so the most a player can
  hold at each Guardian is a known figure to tune against.
- **Materials come from ordinary play too**, so a first pass through a place makes something.
- **Repeat fights are at one or two marked nests a beaten area**, near its entrance. They also serve
  a hero who needs to catch up on XP.

## 5. Proposed: the map

- **New areas replace ranks.** Each map opens further as the story goes on, each area with its own
  Guardian and a camp at its gate, so a return visit starts at the new part.
- **Solved ground is never crossed twice.** A tap on anywhere already seen dashes there; only new
  ground is walked.
- **Every stop is a fight, a find, a person or a fork**, and every dead end pays.
- **Doodles come back on a trip home only while an area's Guardian stands.** Then the area is peaceful.

**What ranks carry that areas must take over** (`src/data/dungeons.ts`): enemy levels and tier, Essence
and Paint pay, the rescue spots that hold the roster at 100% possible (`test/campaignRescue`), the
Guardian's kit and its own item, and the first-clear item (`docs/campaign.md` §18).

## 6. Open

- **Tomes on the map.** `docs/campaign.md` §15 has them crafted from Essence at the Library. Finding
  some on maps changes that, or adds to it.
- **Treasure sizes.** They must be felt in the next fight, and later ones must keep up with levels.
- **The Shop's Palettes** also give permanent stats, to one hero. Whether both are wanted.
- **The number of areas.** Ten chapters at up to three each is near 30 laid by hand. One full map is
  proven before the rest are planned.

## 7. What it reverses, once built

- "Stats belong to levels and growth grades" (`docs/campaign.md` §14). Items still carry no stats.
- Ranks and the straight trail (`docs/campaign.md` §7, §7a, §7b), if §5 is decided.
