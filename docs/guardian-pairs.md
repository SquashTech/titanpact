# Guardian pairs and the Rival

Decided 2026-12-15, per user direction. Built the same day.

## The change

A Guardian fight is **two strong enemies leading together from round one**: the Location's
champion and **the run's Rival**. Nobody waits on the bench. This leans on the doubles game:
the old shape opened on one Doodle alone (one escort in chapters 1–2) and then one champion
alone, which played as two solo fights and read as anticlimactic.

It reverses the 2026-10-16 rule that "every champion, woken or not, waits on the bench for the
first KO, the entrance being the fight's cinematic beat". The champion's entrance line now plays
as the fight opens, right after the VS card. The Guardian's Doodle escorts are deleted.

## The Rival: the Inkmaster's apprentice

Decided 2026-12-15, per user direction, and built the same day. It replaced a first build, made
earlier that day, that drew the Rival from the hero pool. That build's `RunState.rival` is gone:
nothing about the apprentice is stored.

Anchors: Gary in Pokémon Red/Blue, who turns up stronger every time, and Silvally, one body
whose type and signature move change with what it holds. The apprentice is a character the
Inkmaster writes into each chapter in that chapter's colours.

- **Enemy only, one body a type, one name** (`src/data/apprentice.ts`): fourteen definitions,
  `apprenticeFire` to `apprenticeBeast`, all named **Quill** (and a Basic one, how the campaign fields him early: `docs/campaign.md` §16). The player can never recruit it.
  No hero's primary type changes, so that rule stands untouched.
- **Its type covers the Guardian** (per user direction, `rivalTypeFor`, `src/run/rival.ts`).
  Of the Location's types other than the Guardian's, it takes the one that best resists the
  attacks the Guardian is weak to, the way a VGC pair covers each other. A Location with none of
  its own (Wild's Edge, which fields every type) gives it the best cover of any type.
- **Its signature, Quillstroke, takes its type** (`typeFollowsUser`): 75 power, 45 Mana,
  magical, in no pool.
- **It keeps a move from every chapter** (`rivalFor`). Its kit is the signature, the best attack
  of this chapter's type, then one from each chapter before it, newest first. Each chapter's move is
  fixed, so what it took from the Forest is what it still carries at the Foundry. Early on it fills the
  empty slots from the chapter it stands in. In a sample run, by chapter 5 at the Forest it held
  Quillstroke, Rampage (Beast), Serrated Slice (Iron, from the Foundry) and Psyshock (Mind, from the
  Shrine).
- **Its body**: level is the champion's, its pips and gear are the chapter's, and its stat line is an
  even mixed attacker (HP 200, Atk 70, Def 50, Int 70, Wis 50, Spd 60, Mana 50, all B grades).

**Placeholders, first pass:** the name *Quill*, the signature, the stat line, and **its art, which
borrows Scallywag's sprite** until the apprentice is drawn: one sprite recoloured per type by
gradient map (`docs/cosmetics.md`), after the PixelLab refill on the 17th.

## What stays

- From Cycle II the seal's Warden still joins, on the bench. That is a Cycles rule, kept apart.
- A woken champion still wears its Mark, and a Long Winter still wards it while its company (now
  the Rival) stands.
- A Guardian fight still takes no Inkmaster reinforcements.

## Removed

`GUARDIAN_ESCORTS_BY_ACT`, `guardianEscortCount`, `WOKEN_ESCORTS_BY_ACT`, `wokenEscortCount`,
`guardianEscortPool`, and the Gathering's escort warband (`castEscortWarband`). Cycle IV's
Guardian no longer fields an engine of escorts.

## Open, for playtest

- **Strength.** The Rival is a full hero at the champion's level, with nothing doubled. Whether
  champion + Rival is harder or easier than escort, escort, champion is a call to make by
  playing. The dials are the Rival's level (now the champion's) and `CHAMPION_GRADE_BY_ACT`.
- **Selling the apprentice.** Still open: a line at the VS card, a mark on the map's Guardian
  tap card, whether beating it pays anything, and whether it has a last word at the finale.

## In the campaign: the Reader's own hero, and a Guardian that means it (2026-12-28, per user direction)

**The partner is the chapter's Reader's signature hero, not Quill** (`src/run/signature.ts`). It wears the ink, as a
rescue does, until the player owns it. Its kit is the one its Reader's gym gives it, as far as its level has learned; from
level 20 it is evolved, from 40 it fights with the rematch's kit. **Quill still stands at the Blighted Shrine**, which has
no Reader. Wild's Edge and the first chapter's Rank I still field the Guardian alone.

**The Reader is met first**, at the fire of their own chapter's Rest, the first time through: up to three lines, once, their
hero gone on ahead to the Guardian (`Gym.meet`, `readerAtFire`). Quill's word on what a Reader is comes either side of the
first of them. A save already past a chapter keeps the old introduction on the book's page.

**Guardians attack.** Every authored `bossKits` row holds at least three attacks (the Rank I kits were half shields and
self-heals). **From act 3 a Guardian and its partner plan their turns** (`PLANNING_ACT`): every rank but Rank I of the first
four places. This bends the 2026-12-23 line that Readers alone play the smart pilot: a Guardian gets the planning and the
switching, a Reader alone keeps a field up and gangs up as a pair.

**Measured** (`scripts/sim/guardians.ts`, random parties at the rank's level, directional): turns that hit nobody at Rank I
fell from about 40% to 0-29%, heroes lost rose from under 1 to 1-4 a fight. Sunmane traded 25 Attack for Intelligence and
loses Howl at Rank I, after a first build beat 42% of parties. **Watch:** Ember Savanna (85 / 75 / 65% won by rank), the Clockwork
Vault's Rank II (68%) and Runepeak's Rank III (63%).
