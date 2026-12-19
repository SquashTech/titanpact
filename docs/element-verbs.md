# Element verbs: goals, statuses and fields

**Status: PROPOSED (2026-12-18).** Nothing here is built. It is the "next design pass" that
`docs/campaign.md` §4 names: each element's identity written down as the verbs its kits carry, then
the statuses and fields re-cut to match. Decisions go in §6 with a date and "per user direction".

## 1. What the data shows today

Counted off the move slates and the heroes' innates (2026-12-18):

| Element | Heroes | Moves | Statuses its moves apply | Fields it sets |
|---|---|---|---|---|
| Fire | 10 | 20 | Burn 11 | Scorched Land |
| Water | 12 | 46 | Freeze 7, Shield 5, Renew 2, Bleed, Conduct, Daze | Downpour |
| Nature | 16 | 66 | Poison 9, Bleed 9, Renew 7, Shield 4 | Verdant Earth, Blood Moon, Bedrock |
| Arcane | 12 | 47 | Conduct 7, Daze, Bleed | Magical Surge |
| Spirit | 11 | 44 | Haunt 6, INT/WIS ▼ 12 | Stasis Field |
| Steel | 13 | 47 | Conduct 5, Burn 4 (+4 on itself), Bleed 2, Daze 2 | none |
| Light | 6 | 25 | heals 6, Daze 5, Shield 2 | Sanctuary |
| Shadow | 8 | 21 | Bleed 5, Poison 3, ATK/DEF ▼ | none |

Four problems:
- **Nature is three elements.** It holds old Nature (Poison, Renew), old Stone (walls, Bedrock) and
  old Beast (claws, Bleed, Blood Moon). It has three fields and 66 moves.
- **Steel and Shadow have no field**, and Steel has no verb of its own: it borrows Burn from Fire and
  Conduct from Arcane.
- **The damage-over-time verbs are shared.** Bleed is in six elements, Burn in two, Poison in three.
  A status that belongs to nobody teaches nothing about the element that cast it.
- **Downpour reads at nothing.** "Water is never resisted" mattered on a fifteen-type chart; on the
  wheel only Nature resists Water.

## 2. The model: one mark each, shared tools for all

Anchor: Pokémon. Burn reads as Fire's, Freeze as Ice's and Paralysis as Electric's, while Protect,
stat boosts and healing belong to everyone. Do the same here.

- **Every element owns one MARK**, a status on a foe that only its moves and its heroes' innates
  apply. Seeing the mark tells the player which element is at work.
- **The TOOLS are shared:** Shield, healing, stat stages, Provoke, Ambush and the Forces. They are
  how any element plays defence or burst. Each element's kits lean on one or two of them, but none
  owns them.
- **Every element sets exactly one FIELD**, and the field is its mark or its playstyle turned up
  for five rounds.

A hero may still carry an off-element move (`project_off_type_coverage_policy`): a Fire hero with
a Nature move Poisons. The rule binds moves and innates, not heroes.

## 3. The eight elements

| Element | Goal | Mark | Leans on | Field |
|---|---|---|---|---|
| **Fire** | Pressure. Hurt now, then hit harder while it burns. | **Burn**: 15 → 8 → 4% and out | Force, ATK ▲ | **Scorched Land** (kept) |
| **Water** | Control. Slow them, outlast them. | **Freeze**: Speed halved, cleared by switching | Shield, heals | **Downpour** (reworked, §5) |
| **Nature** | Growth and rot. Heal your side slowly, kill theirs slowly. | **Poison**: rises each round (§3b) | Renew | **Verdant Earth** (kept) |
| **Arcane** | Mana. Cast the most, and starve them of theirs. | **Mana Burn**: loses Mana each round (§3b) | Mana, INT ▲ SPD ▲ | **Magical Surge** (kept) |
| **Spirit** | Tempo. Own the turn order. | **Haunt**: acts last (§3b) | INT ▼ WIS ▼, Haunt readers | **Stasis Field** (kept) |
| **Steel** | Armour and grind. Guard the partner, strip the enemy's buffs. | **Sunder** (new, §4) | Shield, Provoke, ATK ▲ DEF ▲ | **Cold Iron** (new, §5) |
| **Light** | Mend and dazzle. Keep the team up, steal enemy turns. | **Daze**: can't attack this round | heals, Grace | **Sanctuary** (kept) |
| **Shadow** | Ambush and bleed. Strike from cover, leave wounds that won't close. | **Bleed**: 6% a round | Ambush, ATK ▼ DEF ▼ | **Blood Moon** (moved from Nature) |

**The three damage-over-time marks differ in shape**, so the player learns the shape along with the
element: Burn is front-loaded (Fire), Poison is delayed (Nature) and Bleed is steady (Shadow).

**Renew is Nature's tool, not its mark.** It is the growth half of Nature's goal and Sprig's whole
kit. Light and Water heal directly instead; their two Renew moves each would turn into direct heals.

## 3b. Three marks reworked

**Raised by the user (2026-12-18):** Conduct doesn't fit Arcane, and Haunt and Poison need a rework
or a cut.

**Arcane: Conduct is cut.** Conduct is lightning, a leftover of the old Storm type folded into
Arcane, and it never read as magic. **Arcane becomes the Mana element**: its field, Magical Surge,
already doubles everyone's MP Regen.
- **Its mark, Mana Burn:** "Loses 15 Mana at the end of each round for three rounds."
- **Anchor:** the mana-burn and mana-drain of every card game with a mana curve.
- **Why it fits:** Mana is the game's main balance lever, so the element that bends it reads at once.
- **The watch item:** a starved hero has to Rest. That is a lost turn, like Daze, but slower and
  telegraphed. It must stay timed and never stack past one, or it becomes a lockout. Charges are the
  usual answer for that.
- **The alternative:** keep Conduct's rule and re-dress it as a **Rune** written on the foe that the
  next Arcane hit sets off. That is magic, and only a rename.

**Spirit: Haunt acts last** (decided 2026-12-18, per user direction; the name Haunt is kept).
Today Haunt makes Spirit hits splash to the partner, passes on when its holder falls and is cleared
by switching. That is three rules, and none is about tempo. Spirit becomes **the element that owns
the turn order**, beside its field, Stasis Field.
- **Haunt:** "It moves last, whatever its Speed or priority." The anchor is Pokémon's Quash.
- **Distinct from Daze:** Daze takes the turn away, Haunt only takes away *when* it acts.
- **On its own it is the weakest mark in the game**, as the user said. Its worth comes from what
  reads it, so Spirit is authored around **Haunt payoffs**:
  - **Readers:** moves that hit harder against a Haunted foe (the Hex shape, ×1.5 or ×2 through
    `conditionalPower`).
  - **Innates** that pay off a Haunted foe. First ideas: "Hits on a Haunted foe lower its INT";
    "When a Haunted foe acts, this hero's partner gains SPD ▲"; "A Haunted foe can't use moves with
    priority".
  - **Spread setters:** Haunting both foes is a round in which your whole side moves first, a small
    Trick Room.
- **Open, first pass:**
  - **How long it lasts.** Landed mid-round on a foe that has already moved, it does nothing. The
    draft is "until the end of next round", so every Haunt covers one whole round of turn order.
  - **Under Stasis Field**, which reverses turn order: the draft is that a Haunted hero still moves
    last.
  - **Switching clears it**, as today.

**Nature: Poison is reworked to rise.** Today Poison is a three-round timer that only counts while
its holder is on the field, then bursts, and a second Poison raises the burst without resetting the
timer. It is the hardest status in the game to read.
- **Poison:** "Loses 4% of max HP at the end of the round, then 8%, then 12%, rising each round
  until it switches out." This is Pokémon's Toxic.
- **The three damage-over-time marks then have three shapes**, one each:

| Mark | Element | Shape | Answer |
|---|---|---|---|
| Burn | Fire | falls: 15 → 8 → 4% and out | wait it out, Rest, switch |
| Bleed | Shadow | steady: 6% a round | heal through it |
| Poison | Nature | rises: 4 → 8 → 12% … | switch out |

- **Each shape has its own answer**, which is the lesson: wait out a Burn, out-heal a Bleed, switch
  off a Poison.
- **The numbers are a first pass:** a cap (say 20%) and whether a second Poison does anything are
  open.
- **Sprig and the Poison innates** (Hollowbark, Morel, Sylva, Mordrax) keep working: they apply
  "Poison" and the new rule takes over.

## 3a. Colorless: the beasts leave Nature

**Proposed by the user (2026-12-18):** cut the old Beast heroes out of Nature into a new element,
**Colorless**. Four heroes would move: **Fang**, **Ursa**, **Kong** and **Mellow**. Coil and Vex,
the other two old Beasts, were already retyped to Spirit and Shadow. Tixwick, a mantis, was always
Nature and stays.

**The anchor is Pokémon's Normal type:** Snorlax, Ursaring and Kangaskhan are plain animals with no
element, big bodies and wide movepools. Ursa and Kong are already exactly that.

**The name** fits the storybook: a hero drawn without colour on the page, with Ink the other thing
outside the wheel. Alternatives are Wild and Plain.

**A draft of its rules:**
- **Matchups: 1× in and out against every element**, and 2× from Ink like everyone. This **breaks
  "every element has exactly one weakness"** (§4 of `docs/campaign.md`). Its price is that it never
  hits for 2× either.
- **No mark and no field.** Being plain is its identity. It leans on the shared tools, mostly ATK ▲
  (Howl, Prowl) and ATK ▼ (Mellow), and the beasts' claws become plain hits.
  - That also settles the Bleed question in §8: **Bleed goes to Shadow** with nobody on Nature
    losing it but the claws, which leave with the beasts.
- **Wide movepools.** A Colorless hero may carry Early moves of any element, as Normal learns
  everything. Its STAB is on Colorless moves only, so off-element moves are coverage, not power.
- **It wanders in every dungeon**, since no dungeon is its element.

**What it sets off:**
- **The wheel was locked on 2026-12-16.** This adds a ninth element, so the lock is reopened by
  decision, not by drift.
- **Four heroes is small.** Light (6) and Shadow (8) are already the rare elements. Colorless could
  stay rare, or grow later from new animals.
- **Forms need a sigil of the hero's element** (`docs/campaign.md` §9a), and no boss drops a
  Colorless sigil. Either any sigil opens a Colorless form, or a boss drops one.
- **Fang is the board's Nature basic.** Replace him with **Mordrax** (a flytrap, Nature fighter) and
  let Fang wander like the rest.
- **Moves:** Claw, Howl, Prowl and the other beast moves are retyped Colorless. A Colorless move
  hits everything for 1×, so a non-Colorless hero carrying one gets plain coverage.
- **Nature drops to 12 heroes:** plants and stone. Bedrock is still cut, as in §5.

## 3c. The neutral element's name

Raised by the user (2026-12-18): Neutral, Basic, Colorless? It is the element of the beasts (§3a)
and of Quill's plain attacks.
- **Colorless** (recommended): in a storybook of coloured elements written in black Ink, it is the
  one drawn without colour. Quill is "written in each chapter's colours", so the word already fits.
- **Plain:** reads well on a move ("a plain hit"), but sounds like a downgrade on a hero.
- **Basic:** the board's starter heroes are already called basics, so the two would clash.
- **Normal:** Pokémon's own word, so too close.
- **Neutral:** names the mechanism (1× both ways), so it suits docs, not player copy.

## 4. The status pass

**Marks (one each):**
- **Burn, Freeze, Poison, Conduct, Haunt, Daze and Bleed keep their rules** and change owner where
  the table says.
- **Superseded by §3b: Conduct is cut.**
- **Conduct is cashed in by Arcane hits only.** Today Steel hits cash it in too; the lightning rod
  is Steel's matchup arrow, not a shared verb.
- **Sunder (new, Steel's mark):** "Its stat raises are gone, and it can't gain any until the round
  ends." From the arrow "cold iron breaks enchantments", it answers Arcane's ▲ stacking and Fire's
  Kindling.
  - It needs one engine verb: clear the holder's positive stages and refuse new ones while held.
    That is the same shape as Unshakeable, aimed the other way.
  - It ends when the round does, the way Daze does. A first pass, flagged.

**Moves that change hands** (about 45 move edits, data only):

| Today | Becomes |
|---|---|
| Nature's 9 Bleed moves (Claw, Gash, Lacerate…) | Poison, or plain damage with ATK ▲ for the beast hunters |
| Steel's 5 Conduct moves (Shock Coil, Spark Plug…) | Sunder |
| Steel's 4 Burn moves and 4 self-Burns (Overheat, Backfire…) | Sunder on the foe; recoil in place of self-Burn |
| Shadow's 3 Poison moves (the Umbra line) | Bleed, or ATK ▼ DEF ▼ |
| Bleed on Water, Arcane, Light and Spirit (one each: the Slices) | plain damage, or that element's mark |
| Daze on Steel, Water and Arcane (4) | Light keeps it; these become Freeze, Conduct or Sunder |
| Renew on Water and Light (4) | direct heals |

**Heroes whose innate reads a mark they would lose** need a look, one at a time, with their own
element's mark in its place. The list is pulled in phase 1, not here.

**Cleanup candidates** (tools, not marks):
- **Poised and Drawn Blade** are both "the next move goes at +1 priority". Merge into Poised.
- **Edge, Aim and Crescendo** are Forces keyed to the Slice, Arrow and Arcane tags. They came from
  the roguelike's hero audit. They could fold into the element Forces, but items and passives use
  them, so keep them unless the tags themselves go.
- **Cannonball, Barrier and Ice Shell** are one hero's or one move's verb. They stay as authored
  outliers.

## 5. The field pass

| Field | Element | Change |
|---|---|---|
| Scorched Land | Fire | kept: Burn doesn't fade |
| Verdant Earth | Nature | kept: Renew doubled, overheal becomes Shield |
| Magical Surge | Arcane | kept: MP Regen doubled |
| Stasis Field | Spirit | kept: move order reversed within a bracket |
| Sanctuary | Light | kept: heals +1 priority and ×1.5 |
| **Blood Moon** | **Shadow** | moved from Nature, rules unchanged; its setters (Gash, Blood Frenzy) move with Bleed |
| **Bedrock** | — | **cut** (Nature's third field; Stone's walls lean on Shield and Provoke instead) |
| **Downpour** | Water | **reworked**, two options below |
| **Cold Iron** | Steel | **new**: "No hero's stats can be raised or lowered." |

**Cold Iron** is Steel's "mode" field, as Stasis is Spirit's. It shuts off every stage, which
punishes the ▲ engines Steel was built to break. It also stops the debuffs Spirit and Shadow lean on.
Anchored in Pokémon's Magic Room and Wonder Room. Its three setters (a Herald, an Early rider, a
reader) are authored in phase 2 as for every field.

**Downpour, two options:**
- **A (recommended): "Burn can't take hold, and Freeze lasts through a switch."** It turns Water's
  mark up and puts out Fire's, so it teaches "water puts out fire" without a damage term.
- **B: "Water attacks deal half again as much; Fire attacks deal half."** This is Pokémon's rain and
  the plainest read. But it is a type-restricted damage modifier, which CLAUDE.md lists as an open
  question, and it would be the only field that touches damage.

## 6. Decisions

- **2026-12-18, per user direction:** Haunt is kept by name and reworked to "acts last", with
  Spirit's payoffs reading it (§3b). Arcane's mark is still open: Tithe, Backlash or Runes.
- **2026-12-18, per user direction:** Quill wears the Scribe sprite (`art/heroes/apprentice/`), and
  Quill's attacks are Ink and the neutral element. Quillstroke is Ink at 45 power: 2× on every
  element lands about what the old 75 with STAB did. The neutral attack waits on §3c's name.

## 7. Phases, once decided

1. **Marks:** retag the moves in §4, add Sunder, make Conduct Arcane-only, and re-author each innate
   that read a lost mark. Data plus one engine verb.
2. **Fields:** move Blood Moon to Shadow, cut Bedrock, rework Downpour, add Cold Iron and its three
   setters.
3. **Copy:** How to Play's status and field pages, and each element's line on the type chart.
4. **Measure:** the tutorial and first-dungeon sims for every starter, as a fault check only.

## 8. Tensions

- **Superseded by §3a if Colorless is taken:** the beasts leave Nature, and only Tixwick's Slices lose Bleed.
- **Nature loses Bleed, and the beast heroes with it** (Fang, Ursa, Kong, Tixwick). Their claws
  become plain hits or Poison. The other reading keeps Nature wild and gives Shadow only Ambush and
  debuffs. That is cheaper to build, but it leaves Nature as three elements and Shadow without a mark.
- **Steel's Overheat line loses its self-Burn.** That cost was its identity ("power at a price").
  Recoil keeps the price without borrowing Fire's mark.
- **Riptide's Tide Guard is a Shield.** That's fine: Shield is a shared tool.
- **Sunder and Cold Iron both shut off ▲.** One is a single-target round and the other a five-round
  field, so they are two strengths of one idea. If that reads as one idea twice, Cold Iron could be
  "Shields are half again as big" instead.
