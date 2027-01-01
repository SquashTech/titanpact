# Exploration and Treasures

> **PARTLY DECIDED; BUILT: the Camp and the story scenes from above** (§3c, §3d) **and the first map, the Forbidden
> Forest** (§5b, unplayed), then the Molten Foundry, the Storm Coast and Wild's Edge. Treasures, crafting and the other chapters' maps are not (2026-12-29, per user direction).
> The mock-up is `art/concepts/explore-forest/`. A chapter with no map keeps the trail and the ranks of
> `docs/campaign.md` §7. Every number here is a first-pass figure.

## 1. Why

Progression feels on the rails, and the game lacks a reward a player reads at once as "my team just
got stronger". Essence is the closest, and it needs spending in a tree first.

## 2. Decided

- **Treasures.** A Treasure is a permanent bonus to every hero the player owns, or to every hero of one
  element, those rescued later included. It is never equipped, so it adds no upkeep to a roster of 84.
- **Treasures found whole are fairly rare and hard to get.**
- **Some Treasures can be crafted**, which is where random loot comes in.
- **Farming is optional.**
- **Roadblocks ask for more as the story goes on.** Early ones open to anyone of the right element; later
  ones need a hero of it at a level printed on the roadblock (§4a).
- **New areas and roadblocks replace ranks**, in every chapter.
- **The chapter select says what is left**: which chapters still hide something, and which roadblocks the
  player can and can't break (§5a).
- **The materials list stays short**: enough that where to farm matters, few enough to keep in mind (§3a).
- **Crafting is at the Camp** (§3b), and the Camp is reworked to hold it (§3c).

## 3. Built: Treasures and crafting (2026-12-30, per user direction, unplayed)

**The figures are first-pass**, in `src/run/treasures.ts` and `src/data/treasures.ts`:

- **A step costs** 4 of its own material; then 6 and 4 of the second; then 8, 6 and 3 Gold Leaf.
- **Materials come from map fights**: half the time from an ordinary one, always from a nest or a hard fight, two from a Guardian.
- **Gold Leaf** is a 10% chance on a hard fight or a Guardian, and 10% more for every one that paid none, so never past ten.
- **A found Treasure is +10 Attack, +10 Intelligence and +20 HP to one element's heroes**: one a map past Wild's Edge, behind a
  roadblock in its third area. A spot already emptied when a Treasure moved in gives it on loading.
- **A step a hero**: +5 of a stat (HP 15), healing +5, XP +5%.
- **Spare materials** are 5 Paint each, and only what no Treasure still needs can be traded.
- **The maker is a workbench, not a character** (2027-01-01, per user direction, replacing Tinker, the Foundry's Doodle: a Doodle
  standing there read as the day's visitor with a gift). Whoever walks up has a gift; whatever stands there is a place. It appears
  the first time something can be made, once the visitor has been seen to (`benchBuilt`), and Quill's lesson walks the player
  through making the first one (`BENCH_LESSON`).

| | Found | Crafted |
|---|---|---|
| Where | Hidden or guarded on a map | At camp, by someone met on a map |
| Size | Big, one of a kind | Smaller, improved a couple of times, then finished |
| Example | Ember Crown: Fire heroes +10 Attack and Intelligence | Whetstone: all heroes +5 Attack, then +10, then +15 |

- **Materials, not Paint.** Paint would set every Treasure against a Palette and make a second shop.
- **Ten materials in all** (§3a). They show on the Treasures shelf beside what they make, never in a bag.
- **The drop is random, the result never is.** No rolls on a Treasure, so nothing to compare or discard.
- **Gold Leaf gets likelier with every miss**, and a Guardian's first defeat always pays one.
- **Leftover materials trade for Paint** once nothing is left to make from them.
- **A shelf at camp** shows the Treasures owned and a gap for each one missing.

### 3a. The materials

**One a place, and Gold Leaf from the hardest fights anywhere.** Wild's Edge and the Inkmaster's Library
have none, being the first map and the last. Each material is in **exactly two Treasures**: the one its own
place leads, and one other. That is the whole of what a player has to remember.

| Place | Material | The Treasure it leads | Each step, all heroes | Second material |
|---|---|---|---|---|
| Forbidden Forest | Bramblewood | Bramble Shield | +5 Defense | Forge Iron |
| Molten Foundry | Forge Iron | Whetstone | +5 Attack | Amber |
| Ember Savanna | Amber | Amber Heart | +15 HP | Bramblewood |
| Storm Coast | Sea Glass | Tide Bottle | +5 Mana | Runestone |
| Runepeak | Runestone | Rune Tablet | +5 Intelligence | Sea Glass |
| Necropolis | Candle Wax | Vigil Candle | +5 Wisdom | Silver Bell |
| Holy Sanctum | Silver Bell | Morning Chime | heals restore more | Candle Wax |
| Clockwork Vault | Brass Gear | Pocket Watch | +5 Speed | Black Feather |
| Blighted Shrine | Black Feather | Feather Quill | more XP | Brass Gear |

**Three steps each.** The first needs only its own place, the second adds the other place, and the third
adds Gold Leaf. So a player makes something from the first place they farm, and finishing it sends them to
a second.

### 3b. Crafting is at the Camp, not the Shop (the place decided 2026-12-29, per user direction; the details proposed)

The Shop is Paint, spent on one hero. Crafting is materials, spent on everyone. On one screen each would
hide the other, and the Shop is shut until Chapter 4.

- **A maker with a workbench lives at the camp**, a Doodle met on a map. Tapping either opens the Treasures shelf.
- **When something can be made, its picture is in a bubble over the maker's head**, as a visitor's gift is.
  Nothing has to be remembered or checked, and nothing holds Play.
- **Made and found Treasures show on one stall in the camp** (§3e).
- **An exception to "one visitor a return"** (`docs/campaign.md` §8b): the maker is always there.

### 3c. The world from above, with walking sprites

Raised 2026-12-29 by the user, after HeartGold and SoulSilver: heroes get a small map sprite with four
directions, apart from the bigger battle sprite. **Adopted the same day, per user direction**, for the Camp,
the explorable maps and the story scenes. Mock-ups: `art/concepts/camp-walkers/` (the Camp and Quill's
scenes) and `art/concepts/explore-forest/`. The Camp and the story scenes (§3d) are in the game.

- **Small sprites are the world, battle sprites are fights and cards.** On a map they are drawn at 1.5 times.
- **The Readers and Sable walk too** (2027-01-01, per user direction), made at 44px from their portraits: `art/walkers/<art>.png`.
- **Proposed: Doodles and Guardians keep their big sprites on the map.** They stand still, and the size reads
  as a threat. It also saves making walking sprites for them.
- **Nothing in the Camp needs walking to.** One tap opens the maker; the tabs and Play stay.
- **The Camp is built** (2026-12-29, per user direction; `CampScene`, `CampGround`, `useYard`, `campYard`). The party walks
  home up the road, strolls and settles by the fire or a friend; a tap makes a hero hop, and a tap on the grass calls the
  nearest one over. The workbench joined them 2026-12-30.
- **A form shows its hero's base walking sprite** unless `art/walkers/<pathId>.png` exists.
- **The player's Reader is left out for now** (per user direction). A later project: letting the player
  dress their Reader in clothes, looks and Palettes.

**How the sprites were made** (PixelLab, 13 generations a hero): `create_character` in `pro` mode at 40px
(48 for Crag), low top-down, the battle sprite as `concept_image_url`, the description opening "small chibi
overworld map sprite, Pokemon HeartGold follower style, big head and tiny body, simple bold shapes, dark
outline". That is 10 and keeps the hero's look in every view. The walk is `animate_character` on
`pixminimax` for south, east and north, 1 each; west is east mirrored. Legged heroes take
`template_action: walking`; Coil and Pixie took a written motion instead. A small thing in the hand can
change colour mid-walk (Cinder's shield did).

### 3d. Story scenes in the same style

Per user direction, 2026-12-29, Quill's early scenes included. Mocked up with the game's own lines: his arrival and
the first pick, the first Doodles, the two in the bushes, Fang in the ink, and his gift at the Camp.

**The three road scenes are built** (2026-12-29, per user direction): the first Doodles, the two in the trees and the
one who joins, and Fang (`FirstDoodles`, `OpeningPick`, `JoinScene`, `RoadRescue` on `Road.tsx`). The arrival and
the gift are built too, on the Camp's clearing (`QuillArrival`).

- A walking sheet is `art/walkers/<heroId>.png`, packed by `scripts/art/walker-sheets.mjs`; a hero without one shows
  its battle sprite. A chapter's road is `art/locations/road/<id>.png`, and only Wild's Edge has one, so later scenes
  with Quill still stand on the battle painting.
- The wipe (`Wipe.tsx`) opens the two opening fights and Fang's. Fang's scene still ends on the trail, where the player
  presses Fight.

The rules:

- **The speech box carries the speaker's battle sprite**, since a small sprite has no room for a face.
- **A choice still opens the hero's big card.**
- **Decided (2026-12-29, per user direction): a fight opens through a wipe from the road onto the battle painting.** This reverses `docs/campaign.md` §13,
  where the scene stands on the fight's own painting "so the fight opens on the same ground".
- **The library book opening stays as it is.** It has no figures in it.

### 3e. The Camp never fills up

**Decided (2026-12-29, per user direction): owning a lot of Treasures must not crowd the Camp.** Replaces "made and found
Treasures stand in the camp" (§3b). Proposed:

- **One workbench, one size, for good.** It shows the newest six. A new Treasure flies onto it.
- **Tapping the workbench opens one page**: what every Treasure adds up to, what can be made, then
  everything owned.
- **At most seven figures**: the party of six and one visitor.

### 3f. How the Treasures page looks

Raised 2026-12-29 by the user: the plain white bubble reads as amateurish, on this page and everywhere else it is used.
**Decided (same day, per user direction): hero cards**, picked from `art/concepts/panels/`, and built across the campaign:
a cream tray under a coloured head, ink all round, a picture on a coloured plate, and dark bars for counters. The shared
colours are in `src/view/campaign/panels.css`; a new panel uses those. The Treasures page is `TreasurePage.tsx`.

**The icons, raised the same day by the user: never happy with them after several redraws. Decided: glossy vector drawings, built (2026-12-29, per user
direction).** The cause is
size, not drawing: one 48px pixel drawing is shown at 18 to 52px with hard edges, so rows of pixels drop out. The rule:
**pixel art is for characters and places, and interface icons are smooth vector drawings** (`scripts/art/ui-icons.mjs`), sharp at
any size. PixelLab cannot make these; asked for no pixels at 192px, it still draws them. The pick was from
`art/concepts/icons/`: glossy, where an essence is the symbol itself, over round tokens. **The items follow, by hand in the
same script** (same day, per user direction): all 65 the campaign can drop are in, `art/equipment/<item id>.svg`, each drawn as what its name
says, since about a third of the early items borrowed another's picture. The game uses a drawing where one exists. The drawings live in `scripts/art/item-drawings.mjs`, one line an item, and a test holds that every
item has one.

## 4. Proposed: what keeps farming optional

- **The story is tuned for a player who never farms** and found about half the Treasures within reach.
- **Enemies never scale to the Treasures owned.** Every Treasure is finite, so the most a player can
  hold at each Guardian is a known figure to tune against.
- **Materials come from ordinary play too**, so a first pass through a place makes something.
- **Repeat fights are at one or two marked nests a beaten area**, near its entrance. They also serve
  a hero who needs to catch up on XP.

### 4a. Strong enough for a roadblock

**Decided (2026-12-29, per user direction): a level, printed on the roadblock**: "Fire, Lv 16". A player reads it at once, any hero of the element can
get there, and a hero who falls short is told by how much. The rules below are proposed.

- **The strongest hero owned of that element counts, in the party or not**, so nobody goes home to swap.
- **It never stands on the only way forward.** It hides a prize, so the story never
  stops on an element the player neglected.
- **The number sits at the area's own level or just over it**, so a hero in use passes on the way through
  and only a neglected element needs work.
- **A few late ones ask for an evolved form instead.** Judging by stats or by a total across an element was
  passed over: neither can be read at a glance.

## 5. Proposed: the map

- **How areas open.** Each map opens further as the story goes on, each area with its own
  Guardian and a camp at its gate, so a return visit starts at the new part.
- **Solved ground is never crossed twice.** A tap on anywhere already seen dashes there; only new
  ground is walked.
- **Every stop is a fight, a find, a person or a fork**, and every dead end pays.
- **Doodles come back on a trip home only while an area's Guardian stands.** Then the area is peaceful.

**What ranks carry that areas must take over** (`src/data/dungeons.ts`): enemy levels and tier, Essence
and Paint pay, the rescue spots that hold the roster at 100% possible (`test/campaignRescue`), the
Guardian's kit and its own item, and the first-clear item (`docs/campaign.md` §18).

### 5a. The chapter select (roadblock marks built 2026-12-30; outlines and the gold rim are not)

- **A chapter's page shows its roadblocks**, each as its element and level: green when a hero can break it,
  grey when none can, gone once broken. Only ones the party has stood at.
- **Treasures and heroes not found yet are dark outlines**, for areas already open.
- **A chapter's tab wears a green mark while a roadblock there can be broken**, and a gold rim once
  nothing is left. A chapter with things left but nothing new to do stays plain.
- **The moment counts more than the page**: a level that makes a roadblock breakable says so after the fight.

### 5b. Built: the Forbidden Forest, and how to add a chapter (2026-12-29, per user direction)

An area takes the place of a rank and keeps that rank's figures (`src/data/dungeons.ts`): its levels, pay, rescues,
Guardian and first-clear item. The Forest's are the Forbidden Forest, the Old Wood and the Heartwood; the third was
invented here to hold Rank III.

- **A walk** starts at the camp of the area picked on the chapter page. Any open area can be walked to from any other.
- **Fights stand on the paths** and block them until won. They come back after a trip home while the area's Guardian
  has never been beaten; after that the nest is the place to fight again.
- **A rescued hero is kept the moment the fight is won**, not on the clear. All three of an area's lost heroes are on
  the map, where the trail offers a choice of two. Losing later does not take one back.
- **Finds are taken once, for good**: an item, an Essence Box, or Paint worth three of the area's fights
  (`FIND_PAINT_FIGHTS`), safe at once.
- **Paint from fights is carried**, and banks on going home or beating the Guardian. A defeat loses it as before, and
  keeps finds, rescues and opened paths.
- **Beating the Guardian still ends the walk.**
- **A roadblock's level** is that of a fight in its own area (`step`), so it moves with the difficulty.
- **The chapter page** names each area under its seal, with its lost heroes, finds left and the roadblocks met there (§5a).

**Who is lost where** (2026-12-30, per user direction, after the first playtest: shortcuts weren't worth opening, and heroes came too
fast with too many of one element). For every area past Wild's Edge, and held by a test:

- **One hero stands in the open**, the pace the trail had. The other two are behind roadblocks: one at the area's own level or
  none, one **left for a later visit** (`later` on the spot), `LATER_LEVELS` = 6 over the area's hardest fight. Whoever waits there
  fights and joins at that level. A freed hero is cleaned with Paint before joining (`docs/campaign.md` §16d).
- **Three different elements an area.** A map holds visitors from elsewhere, so a map's rescues need not be its own elements; a
  trail's still are. The 84 spots for 84 heroes stand, moved between chapters.
- **Every roadblock has a hero or a find behind it, and is the only way there.** The nine shortcuts are gone, and with them
  roadblocks opened from their far side.
- **A hero often opens the next way**: the Tide Flats' Water hero turns the tide, the Nature hero behind it grows the bridge to a box.

| Area | In the open | Now | Later |
|---|---|---|---|
| Forbidden Forest | Light | Nature, behind a trunk (Basic) | Steel (Nature) |
| The Old Wood | Nature | Shadow (Fire) | Fire (Nature) |
| The Heartwood | Nature | Light (Fire) | Arcane (Arcane) |
| The Cinder Yard | Fire | Steel (Nature) | Water (Fire) |
| The Casting Hall | Steel | Spirit (Basic) | Fire (Steel) |
| The Dragon's Forge | Fire | Steel (Arcane) | Shadow (Water) |
| The Tide Flats | Water | Nature (Water) | Arcane (Basic) |
| The Wreck Shore | Water | Fire (Water) | Arcane (Arcane) |
| The Sea Stacks | Water | Spirit (Arcane) | Arcane (Spirit) |
| The Watering Hole | Water | Nature (Fire), Basic (Nature) | Fire (Steel) |
| The Burnt Ground | Fire | Nature (Water), Water (Basic) | Basic (Spirit) |
| The Lion's Rise | Basic | Water (Shadow), Fire (Arcane) | Nature (Nature) |
| The Quiet Rows | Spirit | Shadow (Fire) | Water (Shadow) |
| The Frozen Canal | Water | Spirit (Water) | Shadow (Spirit) |
| The Candle Avenue | Shadow | Water (Fire) | Spirit (Steel) |
| The Counting Hall | Steel | Arcane (Fire) | Fire (Spirit) |
| The Great Works | Steel | Basic (Nature) | Fire (Arcane) |
| The Strongroom | Steel | Water (Shadow) | Spirit (Basic) |
| The Cloister | Light | Spirit (Water) | Steel (Light) |
| The Bell Yard | Steel | Light (Basic) | Spirit (Steel) |
| The Choir | Spirit | Steel (Steel) | Light (Arcane) |
| The Carved Meadow | Nature | Arcane (Basic) | Spirit (Nature) |
| The Switchbacks | Arcane | Spirit (Fire) | Nature (Steel) |
| Above the Clouds | Light | Water (Basic) | Arcane (Nature) |
| The Lychgate Steps | Shadow | Steel (Steel) | Arcane (Nature) |
| The Moonlit Pond | Arcane | Shadow (Fire) | Steel (Light) |
| The Hollow Halls | Arcane | Steel (Basic) | Shadow (Steel) |

A changed spot has a new id, so a save from before keeps its heroes and loses nobody.

**Moving the view** (2026-12-29, per user direction, after the first playtest):

- **It starts further out**, at 0.8, so more of an area is in sight. A pinch or the wheel goes in or out, and the zoom chosen is kept.
- **A drag carries on when flicked.** Once the party is out of view its leader's face sits under the map button, and brings the view back.
- **The map button frames the whole area the party is in**, clear of the bars. Dragging on from there reaches the other areas, and the plate names the one in view.
- **Pinching out far enough is the map too.** Marks on the land never shrink past 0.7 of their size.
- **The land runs on past its edges** (2026-12-30, per user direction: the edges were blank zoomed out). 240 is drawn all round
  (`MARGIN`): the ground at each side pulled out wide, so a river runs on, with the area's own trees over it. Nothing there can be
  walked to. An area whose edge cuts a shape through the middle turns its sides over instead (`AreaLand.turned`). The furthest zoom is 0.36, from 0.3.
- **The land clears generously** (2026-12-30, per user direction): most of the way across the map around the party's road, and no scrap
  of paper is left between two clearings or against a side. Paper stays only where a circle 260 wide fits (`LEAST_PAPER`,
  first-pass), so what is still covered is always land worth going to. A lone
  patch about 400 across or smaller goes too, unless something not yet seen is under it.
- **A tap while walking runs the rest of the way**, and a tap skips the opening look at the Guardian.

**The party on its tile, and arrows out of it** (2027-01-01, per user direction: a line of heroes trailing off a tile was visual
noise, and single steps should be one obvious tap):

- **Stopped, the party is one figure.** The line walks single file, then catches up and steps in behind its leader. At a roadblock the
  hero who can open it stands in front instead. All six huddled on the tile was tried and was still a muddle; the cards below show who is along.
- **An arrow for every path out** (`explore/arrows.ts`): one tap is one step, to the next spot or up to a shut roadblock. Stopped in
  front of something, the one arrow goes back. They replace the white ovals on the next spots, and hide while walking or zoomed out to the map.
- **Tapping anywhere further still walks the whole way.**
- A roadblock's badge moves clear of an arrow that would cover it.

**To add a chapter**, two files and two index lines, no code:

1. `src/data/maps/<id>.ts`, listed in `maps/index.ts`: spots, paths and gates (`maps/types.ts` says what each is). One
   area for each of the dungeon's ranks. An area needs a camp, a nest, its fights, a rest, a boss, a few finds and three
   rescues, set out as above.
2. `src/view/campaign/explore/lands/<id>.ts`, listed in `lands/index.ts`: each area's ground, colours, landmarks and
   what is strewn about, and a drawing for every gate id (`gateArt.ts` holds the shared ones).
   Props come from `roadScenery.ts`.

**Leave 300 or more of land under the lowest spots** (`bottom`): the view stops at the land's edge, so a fight nearer to it
stands behind its own bubble. And keep the first fight within a screen's width of the camp.

**The Molten Foundry is built** (2026-12-29, unplayed). Each area has its own shape:

- **The Cinder Yard** zigzags up between lava channels. Nature pulls down a raised bridge to someone
  stranded, Fire lights a boiler for a lift, Steel turns the storeroom's gear, Water cools a pool.
- **The Casting Hall** is a ring around one crucible with an Essence Box in the middle: one side or the other, a fight on each. Water and Fire each open
  something, Steel lifts a press off a rescue, and a Basic hero shoves an ore cart, so Fang has a way to open too.
- **The Dragon's Forge** winds in to the Guardian, who is in sight across the lava from the start. Someone is stranded across
  the lava beside the way in (Water). Arcane starts an engine, Steel forces the hoard door, Fire melts black glass.

**Wild's Edge is built** (2026-12-29, unplayed): one area, since it has one rank, and every player's first map.

- **The way up** is a meadow, a crossing, a bridge, Fang's thicket, a ridge, a campfire and the Manticore. Nothing on it is shut.
- **The crossing** has a way for each starter's element: brambles to burn, a pond to swim, a vine to climb. The starter
  always opens one, the second hero may open another, and at least one waits. Each has a chest behind it.
- **What waits changes after the first clear**: a chest not yet taken becomes an item of its way's own element. The place's own
  essence is Basic, which has no items, so each find names its element (`element` on a find).
- **Fang is named on his spot** (`hero`), because the opening's lessons are about him. He joins at once, so he fights the Guardian too.
- **The lessons** are in `docs/campaign-tutorial.md` §3b. A save partway through the old trail finishes it as a trail.

**The Storm Coast is built** (2026-12-29, unplayed). Each area is a different kind of ground:

- **The Tide Flats** are a beach with a creek across it. Water holds the tide off a sandbar, Fire burns through tarred
  nets, Arcane drains lightning glass, Nature regrows a bridge, and a Basic hero climbs a drop to let a ladder down.
- **The Wreck Shore** goes round a wreck that fills the middle, and Steel opens the hatch to what it carried. Rescues are
  stranded behind a whirlpool (Water) and a waterspout (Arcane), an Essence Box in sea fog (Light).
- **The Sea Stacks** are islands joined by rope bridges. Spirit talks the ferryman across to a ghost ship, Nature parts the
  kelp, Arcane lifts sunken stones out to someone cut off, and Fire lights the lighthouse.

**The other six are built** (2026-12-30, per user direction, unplayed), three areas each, so every chapter but the Inkmaster's
Library is a map. **The Library stays a trail** (2026-12-30, per user direction): it is the finale.

- **Ember Savanna**: the Watering Hole (a ring round the water), the Burnt Ground (a zigzag), the Lion's Rise (three shelves of rock).
- **Necropolis**: the Quiet Rows (a square grid), the Frozen Canal (a street on each bank), the Candle Avenue (one long street).
- **Clockwork Vault**: the Counting Hall (a corridor of rooms), the Great Works (an S round two gears), the Strongroom (a clock face).
- **Holy Sanctum**: the Cloister (a square walk), the Bell Yard (three terraces), the Choir (a cross).
- **Runepeak**: the Carved Meadow (spokes), the Switchbacks (up a cliff), Above the Clouds (a figure eight of floating rocks).
- **Blighted Shrine**: the Lychgate Steps (a stair that forks), the Moonlit Pond (a ring), the Hollow Halls (rooms and passages).

To watch: the last hero in the Hollow Halls asks for a level 100 Steel hero, and three-wide fights near the left edge stand a
little off the land in the zoomed-out view.

A land's colour is sampled from its fight painting; where that comes out wrong, the area names its own `ground`, as this
beach does.

Rules are `src/run/campaignMap.ts`, the screen `explore/ExploreScreen.tsx`, the walking `useWalkers.ts`, the paper over
unseen land `sight.ts` (what is clear) and `fog.ts` (drawing it), the tests `test/campaignMap.test.ts`.

## 6. Open

- **Tomes on the map.** `docs/campaign.md` §15 has them crafted from Essence at the Library. Finding
  some on maps changes that, or adds to it.
- **Treasure sizes.** They must be felt in the next fight, and later ones must keep up with levels.
- **The Shop's Palettes** also give permanent stats, to one hero. Whether both are wanted.
- **Mana and healing Treasures.** A deeper pool and stronger heals change how long a fight lasts, so those
  two want watching first.
- **The number of areas.** Ten chapters at up to three each is near 30 laid by hand. One full map is
  proven before the rest are planned.

## 7. What it reverses, once built

- "Stats belong to levels and growth grades" (`docs/campaign.md` §14). Items still carry no stats.
- Ranks and the straight trail (`docs/campaign.md` §7, §7a, §7b).
