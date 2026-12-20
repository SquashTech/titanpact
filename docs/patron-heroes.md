# Patron heroes, and whether they need Achievements

> **STATUS: PROPOSAL (2026-10-16). Nothing here is decided.** The user raised both ideas on
> 2026-10-16, after the map gave each patron a painted scene, an entrance and a voice: *"Down the
> line we should make them playable heroes too, that would be a lot of fun. Perhaps this warrants
> discussing an Achievement system."* Every number below is a placeholder that exists only to show
> a line can be built on budget. §8 lists the questions for the designer.

---

## 0. The conflicts to settle first

Two written rules stand in the way, and one earlier note narrows the idea. None of them should be
worked around quietly.

1. **`docs/patrons.md` decided rule 13: "a patron never stands on a fight stage."** The stated
   reason is Hades': its gods are never mistaken for playable characters because they only ever
   appear as portraits. A patron hero is exactly that mistake made on purpose. One way through:
   the rule holds **inside a run until the unlock**, and a patron hero is a *different object*
   from the patron who visits you: same person, a second shape. Hades II walks part of this line
   (characters you met as NPCs show up later as fighters in other roles). Either way, rule 13
   needs an exception written down, or a rewrite.
2. **`docs/patrons.md` open question, "A patron who joins the Collection,"** already sketched this
   as a few chosen patrons, not all seven, because each is a whole hero to author. The user's line
   reads as all of them. **Which is it: all seven, or a first two or three?** (§8 Q1.)
3. **`docs/cycles.md` §5 already says "Achievements become a separate source of stars (their own
   doc)."** So an achievement layer is a stated direction, not a new idea. The real question is
   whether the patron unlock is the thing that opens it (§6).

---

## 1. The shape, in one line

Reach a patron's capstone (Trust 5) in a run, and that patron joins the Collection as a hero,
authored to every rule the roster follows, and outside the base the way a Starfall hero is
(`HeroDefinition.unlock`).

Slay the Spire is the anchor: a character is unlocked by playing, never bought. Persona's
confidants are the anchor for the relationship: maxing one gives you something that is *theirs*.
The patron is already a five-rung relationship, and this makes the fifth rung's memory last past
the run.

---

## 2. A type for each patron

Under the identity filter (**type is the domain a hero's power draws from**), seven patrons spread
over seven different types, which is worth keeping if it can be kept. Every draftable type already
holds six heroes, so a patron is a seventh in its column. That is fine for the deck (three slots a
type, the rest in reserve), but it puts the patron up against the type's best for a deck seat.

| Patron | Proposed | Why | Tension |
|---|---|---|---|
| **Ysolde, the Archmage** | **Arcane** | Arcane Lance, Prism Burst, Starwell, the Astral Staff. | None. Zenith and Glyph are the casters to stand apart from. |
| **Osric, the Priest** | **Light** | Grace, Blessed Light, Absolution. | Light already has the healers Solace and Carillon. Spirit is the alternative if he should read as a funeral priest, not a sun priest. |
| **Morwen, the Hexwright** | **Shadow** | Hex Bolt and Malediction are authored Shadow. | Jinx is Shadow and already has the name of the job. Mind (a hex is a thing done to a mind) is the alternative. |
| **Sable, the Huntress** | **Nature** | Hunter's Arrow and Arrow Storm are authored Nature. | Squall is Storm's archer, and the Deadeyes bundle proposal (Squall, Sliver, Sleet) is three more archers. Beast is the alternative (a hunter's power is the hunt). A fourth archer needs a reason to exist that isn't "arrows". |
| **Brann, the Forgemistress** | **Fire**, an Iron graft path | The forge's power is the fire; steel is what it makes. | Iron primary is just as defensible. Mech is wrong: she is a smith, not a machinist. |
| **Ren, the Swordsman** | **Iron, decided 2026-10-18 per user direction** (`stories.md` §12; was "no obvious home") | Iron holds the sword heroes (Valor, Gallant, Ronin). | **Ronin is already Iron's lone swordsman.** A second one splits a column's identity in two. Gale Sever suggests **Storm** (the cut that moves the air); Moonfang suggests **Shadow** or Spirit. Technique is not a domain, which is the real problem. |
| **Aldous, the Headmaster** | **no obvious home** (Mind proposed) | Teaching and knowledge are Mind's domain. | Arcane (the Academy as an institution of magic) and Light (enlightenment) both fit as well, and nothing in his rungs is typed: he hands out Classes, and a Class wears its holder's type. |

**Second-order:** if Ren goes to Storm and Morwen to Mind, the spread is still seven types. If both
fall back to their precedents (Iron, Shadow), it still is. Only Sable to Beast or Brann to Iron
would collide with another patron, and neither does.

---

## 3. What each would need as a hero

A patron hero is a hero in every respect, with no exemption for being a patron. That means all of
this, pinned by the existing tests:

- **A 550 stat line** (`heroStatTotal`), MP Regen a flat 10, no Burden unless the innate is a cost.
- **Growth grades summing to 28** (`GRADE_BUDGET`), dump stat at E/F, the stats it swings with at C
  or better.
- **A starting kit of two moves**, one attack and one that is not, and a schedule: five offers (two
  Early, two Mid, one Late), `midLevel`, `lateLevel`, `signatureLevel`.
- **One innate** (a verb, never a bare number) and **its mastered form** (`masteredPassiveIds`,
  every figure at least doubled or its reach widened).
- **Three Evolution paths**, each a move and a passive, two of the three grafting a type, each with
  its own look (`art/evolutions/<pathId>`).
- **A signature move**, off every pool.
- **Art**: attack and hurt frames on top of the 48px figure that exists, and three Evolution looks.

### 3.1 The seed: what the patron already owns

Patron moves, passives and Uniques are **in no other pool** (`docs/patrons.md` rule 10). That rule
is the main tension in seeding a kit. If Ren the hero starts with Crescent Cut, then Crescent Cut
is no longer the Swordsman's alone: a student learns at rung 2 a move Ren already holds, and the
move has no tier to sit in a schedule band.

Three ways to seed, cheapest first:

1. **Echo, don't reuse (recommended).** The rungs stay the patron's alone. The hero's kit is new
   moves in its type's slate that *rhyme* with them: Ren's starting attack is a Slice that isn't
   Crescent Cut. The patron is the teacher; the hero is the teacher's own style.
2. **The innate is the rung-3 passive, the mastered innate is the capstone.** This works cleanly
   for two of them. Morwen's Evil Eye (both foes INT ▼ on entering) mastered into Grand Hex
   (ATK ▼ INT ▼ SPD ▼) is exactly the `masteredPassiveIds` shape: the same verb, reach widened.
   Osric's Benediction into Martyr's Grace is the same. It breaks rule 10 for those two cards.
   That may be the right exception: the cards are *who they are*, the way an innate already is.
3. **Reuse the move ids outright.** Simplest to build; it costs rule 10 and makes "a student of
   Ren learns Ren's move" a duplicate rather than a lesson.

**Second-order:** Honed (Edge 15), Keen Eye (Aim 15) and Benediction (Grace 15) are each a Force
on entering. A Force is close to a bare number. As patron gifts they are fine; as an innate they
probably fail "a verb, never a bare number". Starwell (25 Mana on entering) needs checking against
the 2026-10-12 Surging Intellect ruling (a Mana grant from a passive is INT ▲) before it could be
anyone's innate.

### 3.2 First-pass sketches

Each line sums to 550 and each grade row to 28 (S 6, A 5, B 4, C 3, D 2, E 1, F 0). Placeholders,
there only to prove the shapes fit.

| | HP | Atk | Def | Int | Wis | Spd | Mana | Grades (H/A/D/I/W/S/M) |
|---|---|---|---|---|---|---|---|---|
| Ren | 200 | 100 | 50 | 20 | 45 | 85 | 50 | A S C F B S B |
| Ysolde | 190 | 15 | 40 | 110 | 70 | 55 | 70 | A F D S A B S |
| Sable | 200 | 95 | 45 | 25 | 60 | 80 | 45 | B S C E A A B |
| Osric | 230 | 20 | 60 | 45 | 100 | 40 | 55 | A F A B S C A |
| Morwen | 200 | 20 | 45 | 95 | 75 | 65 | 50 | B F C S A A A |
| Brann | 240 | 90 | 85 | 15 | 50 | 30 | 40 | A A S F A C B |
| Aldous | 210 | 30 | 55 | 85 | 85 | 40 | 45 | B E B S S C B |

Sable's Wisdom is high because Windpiercer is Attack + Wisdom: the patron's own bow tells you what
she values. Brann is the slow wall who hits back. Aldous is a late bloomer on two S grades.

| | Innate (idea) | Signature (idea) | Paths: kept / graft / graft |
|---|---|---|---|
| **Ren** | A Slice crits a foe that was hit this round already. The duel, not the number. | a single cut that ignores Shield | mono Kensei / Storm Galeblade / Shadow Moonblade |
| **Ysolde** | Overflow Mana she holds raises her next spell's power. | a lance at both foes, priced in the whole pool (the 100+ whole-pool shape) | mono / Light Starseer / Mind |
| **Sable** | Her first Arrow each fight costs no Charge. | one shot that cannot be redirected | mono / Beast / Storm |
| **Osric** | Benediction re-authored as a verb: a heal he casts also Cleanses one. | Last Rites | mono / Spirit / Iron |
| **Morwen** | Evil Eye (§3.1 option 2) | a curse that copies the foe's worst stage onto its partner | mono / Mind / Spirit |
| **Brann** | **needs a new verb**: something that reads her own sockets (a hit from her is stronger per Mythic she wears, say). Innates are combat passives; a run-layer innate (a merge into her goes two tiers) has no home today. | Quench | mono / Iron / Stone |
| **Aldous** | **needs a new verb, and bumps an invariant.** His identity is Classes, and a Class is "one per hero, replace-not-stack". An innate that gives him two breaks that; an innate that reads allies' Classes (a partner with a Class enters with a stage of its best stat) does not. | Final Examination | mono / Arcane / Light |

**The two hard cases are the same two in §2.** Ren has a home problem; Aldous has a home problem
*and* a kit problem. They are the candidates to leave as patrons only, if the answer to §8 Q1 is
"a few".

---

## 4. The unlock trigger

**Leading idea: reach Trust 5 (the capstone) with that patron in a run.**

- **What it costs nothing:** Trust, the capstone beat and the Promise already exist. The unlock is
  a profile record written at the capstone beat.
- **The Promise makes it nearly deterministic.** The first seat's patron is promised three more
  meetings, so "take Ren at the first seat and keep taking him" unlocks Ren almost surely. That is
  the Slay the Spire shape (play the Silent to open the Defect), and it makes seven runs a checklist.
  Probably fine. It also means the patrons who *can* appear at the first seat are the ones that
  unlock easily. The first seat's pool is still an open question in `docs/patrons.md`, and this
  makes it a second decision.
- **Reach it, or win with it?** The capstone lands before the Act 4 Guardian. Reaching it is not
  clearing the run. `docs/patrons.md` sketched "clearing a run that holds a patron's capstone".
  Reach-only is gentler and makes a loss still count; clear-only makes the unlock mean the run
  worked. Monster Train's clan levels pay on a loss too; Slay the Spire's character unlocks do.
- **Cycle colour.** A star is coloured by the Cycle it was earned on. If the unlock is a star (§6),
  it gets a colour for free, and a Cycle V capstone is the rainbow one.
- **Alternatives, for comparison:** clear a run whose final roster includes the patron's student
  (a student-based trigger that Brann and Aldous, who have none, cannot meet); or meet every patron
  once (Hades' Fated List style: a bigger goal, one unlock for all seven).

---

## 5. A patron on your roster in the same run

Once Ren is a hero, Ren can be drafted, hired, fought in a Skirmish (decked heroes appear as
enemies), and claimed. Meanwhile the Swordsman can walk onto a patron seat. Options:

1. **Barred while on the roster (recommended).** The seat draw skips a patron whose hero is on the
   roster. If he leaves (terminated), he can come back as patron, Trust where it stood. Simple and
   coherent. **Cost:** the Promise. If the promised patron is drafted mid-run, its remaining
   promised seats have to be released, the way they are at Trust 4.
2. **Barred while decked.** Simpler to explain ("you brought him, so he isn't teaching"). Costs a
   whole patron for every run with him decked, which turns decking Ren into a patron-pool decision.
   That's too big a side-effect for a deck slot.
3. **Allowed, on purpose.** The master teaches their own younger self, or the hero-Ren is
   Sable's student and the patron-Ren is somewhere else. It reads as a contradiction unless the
   lore says the hero is the patron *before* they settled down (a Cycle is a year; a patron could
   have been a pact-sealer once). That's the most fun in fiction and the hardest to show.
4. **Allowed, with a rung that knows.** Ren-patron meeting Ren-hero pays something special. This
   breaks patron rule 9 (a rung never reaches into a hero's identity). Recorded as rejected-shaped
   unless the user wants the exception.

**Second-order:** a patron hero met as an **enemy** in a Skirmish, the week after teaching you. The
contract offer would hire him. That's either a nice beat or a lore hole, and it applies to every
option above.

---

## 6. Constellation star, or an achievement layer

### Option A: the Collection card names the condition (cheapest)

`HeroDefinition.unlock` already takes `'starfall'` and a bundle id. A patron hero takes
`unlock: 'patron:<id>'`, met by a profile record. The Collection shows the hero greyed with a line
in place of "Constellation" (the condition, never the mechanism: *Earn Ren's trust*). The Starfall
never draws them, the same rule bundle heroes follow. `heroPool` needs nothing new.

- **Adds:** the unlock, seen where the player looks for heroes. Nothing else.
- **Costs:** one record field, one card line. No new screen.

### Option B: a patron star on the Stars tab

Like `companion:<type>`, a `patron:<id>` star is earned at the capstone. It counts toward the
balance, takes a Cycle colour, and unlocks the hero (Option A's card line still says how).

- **Adds:** the unlock pays the currency too, and the sky shows seven more stars to chase.
- **Costs:** a star becomes two things (a currency and an unlock key), which the companion star
  already is. Nothing structural.

### Option C: an achievement layer (its own screen)

The anchors differ in what an achievement *does*:

- **Hades, the Fated List of Minor Prophecies.** In-game, written in the world's voice, and each
  entry **pays the meta currency**. Many entries are "gain a relationship to its end".
  This is the closest fit to patrons: a prophecy per patron's capstone.
- **Into the Breach.** Achievements pay **coins that unlock squads**. The achievement is the
  faucet and the shop is the sink, which is our stars and Constellation exactly.
- **Slay the Spire.** Achievements are platform trophies only; unlocks come from play, never from
  the list. Proof an unlock does not need an achievement system.
- **Monster Train.** Unlocks come from clan XP (play the clan, level it, open its cards and its
  champion's second path); achievements are platform-only. The clan level is close to Trust.

- **Adds:** a home for every unlock-shaped goal, not just patrons. Companion stars, the Wardens,
  Cycle clears, the Gauntlet. `cycles.md` already wants achievements as a star source, and the
  Records glyph on Play is the natural door. It maps to Game Center / Play Games achievements later.
- **Costs:** a list screen, and dozens of entries to author so the list isn't three lines long. A
  third star faucet, in a currency whose re-price is held (`collection.md` phase 4). And a list of
  goals steers play toward chores. A screen the player has to remember to open is expensive. The
  list only earns its keep if it fires a moment *at* the decision (a Fated-List-style line on
  the capstone beat), not if it waits in a menu.

Cosmetics have a direction now: gradient-map variants, found in runs or pulled from a cosmetic
Starfall (`docs/cosmetics.md`, 2026-10-16).

### Recommendation

**A + B now, C later.** The patron unlock is one record and one star. It needs no new screen, and
it doesn't justify one on its own. Build the achievement layer when there are enough unlock-shaped
goals to fill a list (§8 Q8). Hades is its model, Into the Breach its economics. When it lands,
the patron stars move into it without changing what they pay.

---

## 7. What it would cost to build

- **Content, per patron:** a stat line, grades, a schedule, two starting moves, about six pool
  moves, an innate and its mastered form, three paths (three moves, three passives), a signature.
  Roughly a Tall Grass hero's worth each. Ren and Aldous add a new engine verb or a type decision.
- **Art, per patron:** attack and hurt frames on the existing 48px figure (the action poses in
  `art/npc/poses/` are a head start for the attack frame), and three Evolution looks. About 15–25
  PixelLab generations each on the hero recipe, so 100–175 for all seven. The budget refills on
  the 17th.
- **Code:** the unlock record and `unlock: 'patron:<id>'`, the seat-draw exclusion (§5), a
  Collection card line. Small.
- **Tests that bind it:** `test/roster` (550, 28, the base two a type unaffected because each
  carries `unlock`), `test/evolutionSimplification`, the signature and innate pins.

---

## 8. Open questions for the designer

1. **All seven, or a chosen few first?** `docs/patrons.md` proposed a few; the user's line reads as
   all.
2. **Rule 13** ("a patron never stands on a fight stage"): write an exception for patron heroes, or
   rewrite the rule?
3. **Ren's type** (Iron beside Ronin, Storm, or Shadow) and **Aldous's** (Mind, Arcane, Light), and
   whether either should stay a patron only.
4. **Seeding** (§3.1): echo the patron's moves, make the rung-3 passive the innate and the capstone
   its mastered form (an exception to rule 10), or reuse the ids?
5. **The trigger:** reach Trust 5, or clear a run that reached it? And does the Promise making it
   near-certain matter?
6. **On the roster and on a seat in the same run** (§5): barred while on the roster (recommended),
   barred while decked, or allowed? What happens to an unspent Promise when its patron is drafted?
7. **The patron as an enemy** in a Skirmish, and hireable from it: fine, or does a patron hero
   skip enemy parties?
8. **Achievements:** patron unlock as a Collection-card condition plus a star now, with the
   achievement layer later? If later, what's the bar for building it (how many goals)?
9. **Lore:** is the hero the same person who visits you, or the patron before they became one?
10. **Power:** an unlock earned by effort tempts making it strong (Slay the Spire's Watcher). Should
    a patron hero be authored to the roster's middle on purpose, the north star's "no trap pick"
    cutting both ways?
