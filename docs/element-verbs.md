# Element verbs: goals, statuses and fields

**Status: DECIDED and BUILT in full (2026-12-19, per user direction, §7a–§7d):** the marks, the
fields, the copy and the measurement. It is the "next design pass" that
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
| **Water** | Control. Slow them, outlast them. | **Freeze**: Speed halved, cleared by switching | Shield, heals | **Downpour** (§5a) |
| **Nature** | Growth and rot. Heal your side slowly, kill theirs slowly. | **Poison**: rises each round (§3b) | Renew | **Verdant Earth** (§5a) |
| **Arcane** | Mana. Cast the most, and make theirs cost them. | **Rune**: stacks to three, and the Arcane side chooses when it goes off (§3d) | Mana, INT ▲ SPD ▲ | **Magical Surge** (§5a) |
| **Spirit** | Tempo. Own the turn order. | **Haunt**: acts last (§3b) | INT ▼ WIS ▼, Haunt readers | **Witching Hour** (§5a) |
| **Steel** | Armour and grind. Guard the partner, strip the enemy's buffs. | **Sunder** (new, §4) | Shield, Provoke, ATK ▲ DEF ▲ | none (§5a) |
| **Light** | Mend and dazzle. Keep the team up, steal enemy turns. | **Daze**: can't attack this round | heals, Grace | **Sanctuary** (kept) |
| **Shadow** | Ambush and bleed. Strike from cover, leave wounds that won't close. | **Bleed**: 6% a round | Ambush, ATK ▼ DEF ▼ | **Blood Moon** (moved from Nature) |

**The three damage-over-time marks differ in shape**, so the player learns the shape along with the
element: Burn is front-loaded (Fire), Poison rises (Nature) and Bleed is steady (Shadow).

**Renew is Nature's tool, not its mark.** It is the growth half of Nature's goal and Sprig's whole
kit. Light and Water heal directly instead; their two Renew moves each would turn into direct heals.

## 3b. Three marks reworked

**Raised by the user (2026-12-18):** Conduct doesn't fit Arcane, and Haunt and Poison need a rework
or a cut.

**Arcane: Conduct is cut.** Conduct is lightning, a leftover of the old Storm type folded into
Arcane, and it never read as magic. **Arcane becomes the Mana element**: its field, Magical Surge,
already doubles everyone's MP Regen.

**Arcane's mark is the Rune** (decided 2026-12-19, per user direction, over Mana Burn, Tithe and
Backlash). **Its trigger and its one-a-foe rule are superseded by §3d.** The user didn't want a mark that
takes Mana away; a Rune pays off a foe *using* it.
- **Rune moves:** Arcane moves with a Rune rider. A Rune move hits as usual and **writes a Rune on
  the foe**. There is no Rune tag (built 2026-12-19): a rider says it already.
- **The Rune:** "The next time it spends Mana, the Rune goes off for 15% of its max HP." As built it
  takes Conduct's figure, not the writing move's power: one number the player can read off the badge,
  with no snapshot of the writer to carry. It goes off after the cast lands, as a hit (a Shield takes
  it), and names its writer for the passives that read it (Live Wire). An item's free payoff spends no
  Mana and never sets it off.
- **The anchor:** Magic: The Gathering's punisher cards (Pain's Reward, Manabarbs) and Pokémon's
  Destiny Bond read as a trap. The foe sees the Rune and chooses whether to cast into it.
- **Why it fits:** Mana is the game's main balance lever, so the element that turns Mana spent into a
  cost reads at once. Its counterplay is the decision it makes: cast through it, Rest, or switch.
- **Arcane's seven Conduct moves** write it now; the rest stay plain hits, Surge setters and ▲ moves.

**Drafted with the decision, flagged** (the design named no value for these; each follows a
precedent and is the designer's to move):
- **If the foe never casts**, the Rune fades unfired at the end of next round, Haunt's
  duration. Resting it off costs a turn, so it still pays.
- **One Rune a foe.** A new one replaces the old; Runes never stack.
- **Switching clears it**, as Haunt and Conduct.
- **It goes off as a hit**, as Conduct's burst did, so a Shield takes it.
- **No Tithe:** the writer gains nothing when it goes off.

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
- **Decided with the five drafts (2026-12-19, per user direction):**
  - **It lasts until the end of next round**, so every Haunt covers one whole round of turn order,
    even landed on a foe that has already moved.
  - **Under Stasis Field**, which reverses turn order, a Haunted hero still moves last.
  - **Switching clears it**, as before.
  - The splash to the partner and the pass on a knockout are gone.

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
- **Decided (2026-12-19, per user direction):** it caps at 20%, a second Poison does nothing while
  one runs, and switching out cures it. The figures are first-pass dials.
- **Sprig and the Poison innates** (Hollowbark, Morel, Sylva, Mordrax) keep working: they apply
  "Poison" and the new rule takes over.

## 3a. Basic: the beasts leave Nature

**Proposed by the user (2026-12-18):** cut the old Beast heroes out of Nature into a new element,
**Basic**. Four heroes would move: **Fang**, **Ursa**, **Kong** and **Mellow**. Coil and Vex,
the other two old Beasts, were already retyped to Spirit and Shadow. Tixwick, a mantis, was always
Nature and stays.

**Decided and built 2026-12-19, per user direction.** What was settled in the build:
- **Moves:** the twenty old Beast moves are Basic (Claw, Howl, Prowl, Rampage, Thrash, Maul…), and so
  are the four beasts' signatures. Venom Bite and Toxic Fangs stay Nature, since Poison is Nature's.
  Their Bleed riders stay until the status pass (§4) decides who owns Bleed.
- **The pack moves** (Pack Hunt, Pack Leader, Prowl) read a Basic partner now.
- **Grafts:** every path that grafted the old Beast type grafts Basic (Rex's Primal, Vex's
  Nightfeeder, Tusk's Matriarch, Aurum's Pride, Flicker's Wildcat, Raiju's Kamaitachi, Koan's Crane,
  Trove's Mimic, Totem's Spirit Animal, Widow's Carapace, Gallant's Destrier). Kong's Stonefist and
  Mellow's Meadow graft Nature instead, because their moves are Nature's.
- **Nature paths that taught a beast move** took a Nature one: Sylva's Druid and Sprig's Thornback
  teach Rockfall (it left Sylva's level pool), Scree's Pangolin Verdant Lash.
- **Sigils:** a Basic hero's form takes **any element's sigil of the tier**, the one held most
  (`campaignForms.ts`). The chip says "Any sigil". No boss drops a Basic one.
- **Wandering:** a Basic hero can wander in every dungeon.
- **The board:** Mordrax replaced Fang as its Nature regular. Fang wanders like the rest.
- **The roguelike's pieces** (shelved) were kept working: the Manticore holds Reed Slice where Claw
  was, the old Beast Doodle line (Cubling, Ravager, Behemoth) stays Nature with Nature moves, and the
  Blood Trail Trial is Basic.

**The anchor is Pokémon's Normal type:** Snorlax, Ursaring and Kangaskhan are plain animals with no
element, big bodies and wide movepools. Ursa and Kong are already exactly that.

**The name** is Basic (§3c): the plain element, with Ink the other thing
outside the wheel.

**A draft of its rules:**
- **Matchups: 1× in and out against every element**, and 2× from Ink like everyone. This **breaks
  "every element has exactly one weakness"** (§4 of `docs/campaign.md`). Its price is that it never
  hits for 2× either.
- **No mark and no field.** Being plain is its identity. It leans on the shared tools, mostly ATK ▲
  (Howl, Prowl) and ATK ▼ (Mellow), and the beasts' claws become plain hits.
  - That also settles the Bleed question in §8: **Bleed goes to Shadow** with nobody on Nature
    losing it but the claws, which leave with the beasts.
- **Wide movepools.** A Basic hero may carry Early moves of any element, as Normal learns
  everything. Its STAB is on Basic moves only, so off-element moves are coverage, not power.
- **It wanders in every dungeon**, since no dungeon is its element.

**What it sets off:**
- **The wheel was locked on 2026-12-16.** This adds a ninth element, so the lock is reopened by
  decision, not by drift.
- **Four heroes is small.** Light (6) and Shadow (8) are already the rare elements. Basic could
  stay rare, or grow later from new animals.
- **Forms need a sigil of the hero's element** (`docs/campaign.md` §9a), and no boss drops a
  Basic sigil. Either any sigil opens a Basic form, or a boss drops one.
- **Fang is the board's Nature basic.** Replace him with **Mordrax** (a flytrap, Nature fighter) and
  let Fang wander like the rest.
- **Moves:** Claw, Howl, Prowl and the other beast moves are retyped Basic. A Basic move
  hits everything for 1×, so a non-Basic hero carrying one gets plain coverage.
- **Nature drops to 12 heroes:** plants and stone. Bedrock is still cut, as in §5.

## 3c. The neutral element is Basic

**Decided 2026-12-18, per user direction:** the element outside the wheel, 1× in and out, is named
**Basic**, over Colorless. The Recruit Board's always-there heroes, which were called basics in the
code and docs, are now its **regulars** (`BOARD_REGULARS`); nothing the player saw used the word.

**Built:** Basic is in `TYPES` with a colour, a badge (BSC), a ring for its icon and hit effects.
`WHEEL_ELEMENTS` names the wheel's eight, which Basic and Ink both sit outside. Quill's
**Nib Thrust** is Basic (physical, 50 power, 15 Mana), held beside Quillstroke. Fang, Ursa, Kong and
Mellow are Basic since 2026-12-19 (§3a).

## 3d. Runes stack, and the Arcane side sets them off (2026-12-23, per user direction)

"Spends Mana" was the trigger until now, and nearly every action spends Mana, so a Rune played as delayed
damage. The setter's side holds the trigger instead: write Runes, then choose when and how to spend them.

- **One Rune, up to three on a foe.** It does nothing alone and never fades. Switching out clears it.
- **What sets them off decides what they do**, and spends them all:

| Set off by | Reaches | Each foe, at 1 / 2 / 3 Runes |
| --- | --- | --- |
| **Rest**, by any Arcane hero | both foes | loses 10 / 25 / 45% of max HP |
| **Spellburst** (70 → 60 power, no conditional priority) | its target | the same, on top of the hit |
| **Rune Cascade** (no more ×2) | both foes | loses 5 / 15 / 30% |
| **Overwrite** (no longer free) | its target | ATK ▼ INT ▼ a Rune |
| **Rune Heist** (new: Mid, physical, 50 power, 30 Mana) | its target | loses 20 Mana a Rune, to the caster |

- **A boss loses half as much HP.** The blast lands as a hit, so a Shield takes it.
- **Rest resolves last**, so a Rune written the same round goes off too.
- **Magical Surge:** a move writes two Runes at a time, beside its MP Regen ×2.
- **The variety is in the finisher, not the Rune.** Several kinds of Rune would put several marks to memorise on
  the board; one mark keeps the choice on the move the player is about to press.
- **A Shield finisher is held back** until this has been played.
- **Passives** read the hero that sets them off: Live Wire pays Shield 40 (was 20), mastered 80 (was 50).
- **Boards:** Rune Heist joins Tempest (for Sigil Slice), Presto (for Living Wall) and Quiver (for Cutthroat and
  Fault Line).
- **Verbs:** `StatusDefinition.stacksTo`, `MoveDefinition.setsOff`. `detonatesOnManaSpent` and `holdsStatuses` are gone.

**How it is taught.** The badge wears a pip a Rune. A finisher's row prints what a Rune becomes, and picking it
shows the result on each foe, the KO included. A Rest that would set Runes off opens the same panel, so it takes a
second tap. One tip plays the first time a Rune lands in a campaign (`fight.runes`), and How to Play has the page.

**Measured** (`scripts/sim/gyms.ts`, 100 fights a line, directional): Fitz's gym barely moved (91 / 87 / 100 / 99 /
100 / 100%, rematches 65–73%), nothing stuck. No party there held Overwrite, Rune Cascade or Rune Heist, so
**how often the utility finishers are worth it is unmeasured**.

**Watch in play:**
- No enemy but a Reader switches by choice (`docs/readers.md` §3e), so a stack on it is only ever cleared by being set off.
- Whether 45% crowds out the stat and Mana finishers.
- Watchful (Argus) pays a Shield every round a foe is Runed, and a Rune no longer fades.

## 4. The status pass

**Marks (one each):**
- **Burn, Freeze, Daze and Bleed keep their rules** and change owner where the table says. Haunt
  and Poison are reworked (§3b).
- **Superseded by §3b: Conduct is cut, and Arcane's mark is the Rune.**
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
| Arcane's 7 Conduct moves | the Rune tag |
| Water's Conduct move | Freeze |
| Daze on Steel, Water and Arcane (4) | Light keeps it; these become Freeze, a Rune or Sunder |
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

> **§5a (2026-12-23) replaces the rules of Downpour, Verdant Earth, Magical Surge and Stasis Field
> below, and deletes Cold Iron.**

| Field | Element | Change |
|---|---|---|
| Scorched Land | Fire | kept: Burn doesn't fade |
| Verdant Earth | Nature | kept: Renew doubled, overheal becomes Shield |
| Magical Surge | Arcane | kept: MP Regen doubled |
| Stasis Field | Spirit | kept: move order reversed within a bracket |
| Sanctuary | Light | kept: heals +1 priority and ×1.5 |
| **Blood Moon** | **Shadow** | moved from Nature, rules unchanged; its setters (Gash, Blood Frenzy) move with Bleed |
| **Bedrock** | — | **cut** (Nature's third field; Stone's walls lean on Shield and Provoke instead) |
| **Downpour** | Water | **reworked**: Burn can't take hold, Freeze lasts through a switch |
| **Cold Iron** | Steel | **new**: "No hero's stats can be raised or lowered." |

**Cold Iron** is Steel's "mode" field, as Stasis is Spirit's. It shuts off every stage, which
punishes the ▲ engines Steel was built to break. It also stops the debuffs Spirit and Shadow lean on.
Anchored in Pokémon's Magic Room and Wonder Room. Its three setters (a Herald, an Early rider, a
reader) are authored in phase 2 as for every field.

**Downpour: "Burn can't take hold, and Freeze lasts through a switch"** (decided 2026-12-19, per
user direction). It turns Water's mark up and puts out Fire's, so it teaches "water puts out fire"
without a damage term. The other option, Pokémon's rain (Water hits ×1.5, Fire ×0.5), was dropped:
it was a type-restricted damage modifier, still an open question in CLAUDE.md, and would have been
the only field that touches damage.
- **Drafted with it, flagged:** a Burn already on a hero when the rain starts is put out, since
  "can't take hold" would otherwise leave a lit Burn running under the rain.

## 5a. Every field is a gameplan (2026-12-23, per user direction)

A field was asking for nothing: Downpour and Cold Iron changed no pick. Each now names the team that wants it.

| Field | Element | Rule | The team it asks for |
| --- | --- | --- | --- |
| Scorched Land | Fire | unchanged | Burn everything, then outlast it |
| **Downpour** | Water | hits on Frozen heroes deal 30% more | Freeze first, then hit |
| **Verdant Earth** | Nature | at each round end a hero on the field with Renew gains ATK ▲ INT ▲ | Renew the hitters and ramp |
| **Magical Surge** | Arcane | MP Regen ×2; a move writes two Runes at a time (§3d) | Stack Runes fast, then set them off |
| **Witching Hour** | Spirit | when it runs out, every Haunted hero is knocked out; until then a Haunted hero can't set another field | Haunt late and run the clock |
| Sanctuary | Light | unchanged | A heal wall |
| Blood Moon | Shadow | unchanged | Bleed; Gash also goes to Widow, Jinx and Pilfer |
| none | Steel | | Big, tough, hits hard, little utility |

- **Steel has no field**, the one exception to "every element sets exactly one". Quench is a plain Shield,
  Cold Steel doubles on a Sundered foe, Cold Press is a heavy Defense hit (75 power, 45 Mana), and Greta's
  gym runs without one.
- **Sunder breaks Shields too**, refuses both a Shield and a raise, and lasts until the end of next round.
- **Witching Hour replaces Stasis Field** (id `stasisBubble`); the reversed turn order is gone. The strike is
  a full knockout on both sides, through a Shield. A **boss** (`HeroDefinition.boss`: Guardians, the Inkmaster's
  Hands) loses half its max HP instead. Switching clears Haunt and is the answer. Set on round 1 it strikes at
  the end of round 5.
- **Hindsight** moves the clock on a round: 1 Charge, never past the last round. Stasis the move is Midnight.
- **The clock is loud on purpose**: the strip shows its count, its last round reads *Midnight this round*, and
  a tolling clock stands over each Haunted hero.
- **The AI** Haunts as midnight nears and uses Hindsight only when a foe would still be Haunted at the strike.
- Verbs, all data: `damageTakenWhile`, `addsStacks`, `raisesOnStatusHeal`, `strikesAtEnd`, `locksSettersWith`,
  `MoveDefinition.advancesField`, `StatusDefinition.breaksStatus`. `reversesSpeedOrder` stays with no holder.

**Discarded:** a Steel ATK ▲ field, half HP at midnight for everyone, an INT/WIS drain, Poison rising twice as fast.

**First-pass figures:** 30%, half for a boss, 1 Charge, Cold Press 75/45.

**Measured** (`scripts/sim/gyms.ts`, 100 fights a line, against the build before; directional): nothing stuck.
Fitz, Brand, Dawn and Corvin barely moved. The rematches got harder for Greta (52–60 → 41–51%), Edith (65–73 → 60–64%) and
Fern (50–63 → 40–61%). In 400 of Edith's fights midnight took 386 of the player's heroes and 65 of Edith's,
and found nobody 322 times of 698.

**Watch in play:** Renew stacked under Verdant Earth, which can reach the stage limit in five rounds; and
whether midnight reads as fair the first time it lands.

**Closed the same day:** the Rune's trigger, and Magical Surge's second half with it (§3d).

## 6. Decisions

- **2026-12-18, per user direction:** Haunt is kept by name and reworked to "acts last", with
  Spirit's payoffs reading it (§3b).
- **2026-12-19, per user direction:** the Rivet Warden holds Quench in Iron Skin's seat at every tier,
  so the Foundry sets Cold Iron as its Kindler sets Scorched Land (§7d).
- **2026-12-19, per user direction:** Arcane's mark is the Rune (§3b), over Mana Burn, Tithe and
  Backlash. Conduct is cut.
- **2026-12-19, per user direction:** Downpour is "Burn can't take hold, and Freeze lasts through a
  switch" (§5); the rain damage option is dropped.
- **2026-12-19, per user direction:** the five drafts stand: Bleed goes to Shadow; Sunder is
  Steel's mark; Cold Iron is Steel's field; Poison rises 4 → 8 → 12% to a 20% cap and a second does
  nothing; Haunt lasts until the end of next round and still moves last under Stasis Field.
- **2026-12-19, per user direction:** build the marks (phase 1, §7a).
- **2026-12-18, per user direction:** Quill wears the Scribe sprite (`art/heroes/apprentice/`), and
  Quill's attacks are Ink and Basic (§3c). Quillstroke is Ink at 45 power: 2× on every element
  lands about what the old 75 with STAB did.

## 7. Phases, once decided

1. **Marks:** retag the moves in §4, add Sunder and the Rune, cut Conduct, rework Haunt and Poison,
   and re-author each innate that read a lost mark. Data plus a few engine verbs.
2. **Fields:** move Blood Moon to Shadow, cut Bedrock, rework Downpour, add Cold Iron and its three
   setters.
3. **Copy:** How to Play's status and field pages, and each element's line on the type chart.
4. **Measure:** the tutorial and first-dungeon sims for every starter, as a fault check only.

## 7a. Phase 1 as built (2026-12-19)

**Engine:** Conduct, `triggerTypes` and `setsOffStatus` are deleted. Four status verbs replace them:
`detonatesOnManaSpent` (the Rune), `actsLast` (Haunt, a bracket under every move), `rising` (Poison)
and `blocksRaises` (Sunder). Two verbs are dead and left in place: `spreadTriggerTypes` and
`passesOnFaint`, Haunt's old rules. `conditionalManaCost.requiresAnyEnemyStatus` lost its one
holder (Metallic Blade).

**Data:** the §4 table, about 45 moves. Every Slice lands its element's mark half the time; Holy
Slice's Daze went from 0.3 to 0.5 so a Light Slice is still a Burner move. Three items changed mark
with their element (Umbral Orb Bleeds, Mesmer Pendulum Haunts, Wolf Fang Poisons), and Coolant
Flask fills on its holder hurting itself, since no Steel move Burns its caster any more.

**Innates re-authored:** Ferra Sunders on entry; Marrow reads Bleed; Tixwick's Slices Poison;
Sorrow's Lament heals for half of what it deals a Haunted foe; Nimbus, Raiju, Skyshear and Tempest
read the Rune. Poison innates (Morel, Sylva) apply plain Poison, and their "Poison N" text is gone.

**Classes:** a Burner now lands any element's mark (`MARKS`, `run/evolutionClasses.ts`). Water,
Light and Steel have no damage over time left, so their Burner paths would have had nothing to pay.
Wyvern and Windshear became Hexers, and Kamaitachi a Blaster on Thrash, since Basic has no mark.

**Flagged, the designer's to move:**
- **The Rune is 15% of max HP**, not the writing move's power (§3b). Superseded by §3d.
- **Widow keeps Poison** beside Bleed (Black Widow Poison, Lethal Bite, Widowbite): Widow's
  identity is both, and "innates bind" says keep. Shadow otherwise applies no Poison.
- **Gash keeps Bleed** as Blood Moon's setter until phase 2 moves Blood Moon to Shadow.
- **Malfunction, Perfect Creation and Crossed Path** stay random-status outliers.
- **Renew on Water and Light signatures** (Lizard Rush, Sealskin Cloak, Daybreak, Antler Crown) is
  left alone: signatures are one hero's.
- **Marrow's Necrosis now overlaps Vex's Sanguine**: both read Bleed.
- **Sunder's figures are first-pass:** the recoil shares (0.25 to 0.33) and Metallic Blade at 35 Mana,
  Whirling Blades at 55, in place of the Conduct discounts.

## 7b. Phase 2 as built (2026-12-19)

**Engine:** three field verbs. `blocksStatuses` refuses a status while the field holds (a
`StatusRefused` naming the field) and puts out any already lit when it is set (`StatusRemoved`,
reason `'field'`). `holdsThroughSwitch` keeps a status on a hero who switches out. `freezesStages`
refuses every stage change both ways (a `StatRefused` naming the field), the Inkmaster's ink
included. A set field carries these rules on `ActiveFieldEffect.rules`, so the status and stage
code reads them without the catalog. `physicalSwingsWithDefense` (Bedrock) is deleted;
`unresistedTypes` has no holder and is left in place.

**Fields:** Blood Moon's flavour is Shadow, and Gash and Blood Frenzy are Shadow moves, so Vex's
Gash now has STAB. Downpour is Burn can't take hold, Freeze lasts through a switch. Bedrock is cut
with Tectonic Slam, the Herald of Stone and Cairn's retired Standing Stone. Cold Iron is set by the
**Herald of Iron**, by **Quench** (Early Steel, Shield 30 on self, 5 Charges, the Dig In shape) and
read by **Cold Steel** (Mid Steel, 50 power, ×2 under the field). Quench and Cold Steel are in
Sentinel's, Iron Warden's and Gallant's pools. The finale writes Steel's chapter as Cold Iron and
Shadow's as Blood Moon.

**Flagged, the designer's to move:**
- **Cold Iron holds stages only.** A flat passive delta and a loadout grant still land, since those
  aren't stages; "stats can't be raised or lowered" reads as every stage on both sides.
- **Gash and Blood Frenzy stay in the Basic beasts' pools** (Pack Alpha, Ursa, Kong, Mellow) and
  Coil's and Flicker's, now as off-type Shadow moves.
- **The Blood Moon Idol stays a Nature item.** The catalog pins each element's Early/Mid/Late count,
  so moving it to Shadow needs a swap in the item list.
- **Dig In keeps its Shield** for the Nature walls and Doodles, setting nothing.
- **The Elite's opening field for Nature** is Verdant Earth alone now.

## 7c. Phase 3 as built (2026-12-19)

**The type chart:** tapping an element on the dial now opens with its line, its mark and its field
above the matchups (`ELEMENT_LINES`, `src/data/elementLines.ts`). Basic says it hits nothing hard and
nothing hits it hard; Ink says it is the Inkmaster's and names Spilled Ink.

**How to Play:**
- Every mark's page opens "*Fire*'s mark: only its moves put it on a foe." and wears its element.
- The marks name the field that bends them: Burn under Scorched Land and Downpour, Freeze under
  Downpour, Bleed under Blood Moon, Renew under Verdant Earth, Haunt under Stasis Field. Sunder says
  lowered stats stay lowered.
- A page per field, "*Steel*'s field." then its rule, each with the field drawn on a hero.
- A **Marks** page: one mark an element, Basic has none, and Shield, heals and buffs are everyone's.

**Reworded to name the consequence:** Stasis Field ("Slower heroes move first. A move with priority
still goes ahead."), Sanctuary ("Heals go first, and heal half again as much.") and Bleed ("Loses 6%
of max HP at the end of every round. Switching doesn't stop it.").

A test binds the lines: every wheel element has one mark and one field, none shared, each with its
page, and every field's owner is its flavour type.

## 7d. Phase 4 as measured (2026-12-19)

`scripts/sim/campaign.ts` (`node dist/scripts/sim/campaign.js --runs 300`, one process, about a
second a hundred runs) walks each starter through the tutorial fight, one hire, and the first
dungeon's Rank I until it falls, both sides on run/ai.ts. The hire cycles through every hero, so each
element's kit meets a fight. 900 runs:

- **No crash, no fight that ran out its rounds, no NaN.** Every starter won the tutorial, Cinder in
  1.1 tries on average.
- **Every mark landed**, both ways; the Rune went off 765 times; Burn was refused under Downpour.
- **Every field was set but Cold Iron.** Nobody held Quench below level 20 and no Doodle carried
  it. The Rivet Warden now holds it in Iron Skin's seat (per user direction), and a rerun set Cold
  Iron 249 times on Riptide's walks through the Foundry, with nothing else moved.
- Directional only: Cinder's Forest boss fell 41% of the time and 13 of 300 Cinder walks had not
  cleared after twelve expeditions (the starter plateaus near level 8, and the sim hires once);
  Riptide's Foundry boss ran 12.8 rounds on average; Sprig's Coast fell 97%.

## 8. Tensions

- **Superseded by §3a if the beasts move to Basic:** the beasts leave Nature, and only Tixwick's Slices lose Bleed.
- **Nature loses Bleed, and the beast heroes with it** (Fang, Ursa, Kong, Tixwick). Their claws
  become plain hits or Poison. The other reading keeps Nature wild and gives Shadow only Ambush and
  debuffs. That is cheaper to build, but it leaves Nature as three elements and Shadow without a mark.
- **Steel's Overheat line loses its self-Burn.** That cost was its identity ("power at a price").
  Recoil keeps the price without borrowing Fire's mark.
- **Riptide's Tide Guard is a Shield.** That's fine: Shield is a shared tool.
- **Sunder and Cold Iron both shut off ▲.** One is a single-target round and the other a five-round
  field, so they are two strengths of one idea. If that reads as one idea twice, Cold Iron could be
  "Shields are half again as big" instead.
