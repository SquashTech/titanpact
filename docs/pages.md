# pages.md — Pages and the Shop

> **2026-12-02, DRAFT.** The direction is decided per user direction: an in-run currency, **Pages**, and
> **one Shop an act that replaces the Camp**, selling heroes and items with a reroll. Everything marked
> *first pass* is a proposal; §7 lists what is open. Phases 1–3 are built (§6).

## 0. Why this exists

Pass 26 (`docs/sim-pass-26.md` §4) found that heroes come easily but Evolutions don't: a run that
reaches the finale holds ~11.5 heroes and 18 copies and evolves **one** of its six. A hero fight
offers whoever was beaten, so copies land on heroes you don't hold yet. Three copies to evolve is
priced for a supply that concentrates, and the current supply doesn't.

Auto-battlers solved this already. Teamfight Tactics also evolves at three copies, and its shop and
reroll are how a player gathers copies of the heroes they're building. Balatro is the closer model
for a run of this length: one shop between stretches of play, a few wares, a reroll whose price
climbs within a visit, and packs sold as wares.

Gold was deleted on 2026-11-13 (`docs/guild-hall-overhaul.md` §1) because it bought bare numbers:
Gems, stat gear, a mend. A visit was a dozen small purchases and a budget held in the head. A shop
of **verbs and heroes** doesn't have that problem; every ware is a different thing to want.

## 1. Pages

- **Fights pay Pages** (per user direction): a hero fight, a Doodle fight and the Guardian each pay
  a set amount by kind, shown on the victory screen beside the XP.
- **The victory screen is rebuilt to lead with level-ups** (per user direction). The heroes that
  levelled are the focus; the +Pages figure sits quietly with the rest. Three rewards from a hero
  fight (XP, a copy, Pages) stay on one screen, so the "one node, one reward" rule
  (`docs/seats-and-copies.md` §1) gets a named exception for fights rather than an extra screen.
- **Pages bank** across acts and never expire inside a run. There's **no interest**, since keeping a
  number in your head was the busy work gold was deleted for.
- Map nodes do not pay Pages *(first pass)*. The map pays things; fights pay Pages.

**Income, first pass:**

| Source | Pages |
|---|---|
| Doodle fight | 1 |
| Hero fight | 2 |
| Guardian | 3 |

That is roughly 10 Pages an act at five fights an act, about one copy and a reroll or two a visit.
The figures are placeholders to be set by the sim (§6) and then by play.

## 2. The Shop

**One an act, in the Camp's seat** (per user direction): the forced row before the Guardian. The
Camp's bundles and doors go.

**Wares, first pass:** five slots, each bought once.

| Slot | Ware |
|---|---|
| 3 | A **hero copy**: a held hero, or a new one of a type you field |
| 1 | An **item**, on the act's standard rarity curve |
| 1 | A **pack** (§3) |

- **Copies lean toward held heroes.** TFT doesn't weight its shop, but TFT shows a shop every round
  and this game shows four a run, so without a lean a reroll rarely turns up the third copy. A
  *first-pass* lean: each copy slot is a held hero below the cap half the time.
- **Buying a copy** goes through the existing copy landing: it merges into the held hero (a triple
  raises the Evolution there) or joins as a new hero, to a seat or the reserve.
- **Buying an item** goes through the who-screen into a seat, replacing what's there if it's full.

**Prices, first pass:**

| Ware | Pages |
|---|---|
| Hero copy | 3 |
| Item | Common 2 · Rare 3 · Epic 4 · Legendary 6 · Mythic 8 |
| Pack | 4 |
| Reroll | 1, then +1 a reroll within a visit, back to 1 at the next Shop |

The reroll redraws every unbought slot. The climbing price is what keeps a visit short.

## 3. Packs

> **2026-12-03, per user direction (`docs/packs.md`): a pack deals ALL THREE copies**, at 7 Pages.
> The "Keep" column below is superseded.

A pack is a ware you open on the spot: it shows a few things and you keep one. This is your packs
idea folded into the Shop, so heroes still come from one place to think about. *First pass:*

| Pack | Opens | Keep |
|---|---|---|
| **Type pack** | 3 heroes of one type (named on the ware) | 1 copy |
| **Bookmark** | 3 heroes you hold, below the cap | 1 copy |

The pack names and art are open. A storybook name per pack would fit the Pages theme.

## 4. The copy node — retargeted (built 2026-12-02)

The copy node now pays its two copies to **a hero you already hold** below the cap. If every hero
you hold is capped, it falls back to a hero of a type you field (`copyNodeHeroId`,
`src/run/copies.ts`). It stands on its own today and is the Bookmark's shape on the map. Whether it
stays a map node once the Shop is built is open (§7).

## 5. What it reverses

| Rule | Where | Now |
|---|---|---|
| Gold is deleted, nothing in a run is priced | `guild-hall-overhaul.md` §1 | Pages, earned on fights and spent at the Shop |
| The Camp is the forced row before the Guardian | `guild-hall-overhaul.md` §3, §10 | The Shop takes its seat |
| One node, one reward | `seats-and-copies.md` §1 | A fight pays XP, a copy (hero fights) and Pages on one screen |
| The copy node draws any hero of a fielded type | `seats-and-copies.md` §2.2 | It draws a held hero (§4) |

## 6. Build phases

1. **Pages**: `RunState.pages`, income by fight kind, the victory screen rebuilt around level-ups
   with +Pages. Old saves load at 0.
   **The currency is IN (2026-12-02)**: `src/run/pages.ts` (`PAGES_BY_FIGHT`, `grantPages`,
   `spendPages`), paid in `handleFightResolved` and by the sim (`end:pages` in §10), shown as
   the held total counting up a page at a time. **The victory screen is the Risers** (same day, per
   user direction, picked from `art/concepts/victory-levels/`): the heroes a fight levelled come
   forward in gold frames, old level to new; the rest stand in a strip; HP sits on each figure and XP
   is the one bar under it, in blue so it never reads as a hurt hero's amber (`fightResult.css`).
2. **The Shop**: the node in the Camp's seat, wares, prices, reroll, the copy and item landings.
   **IN (2026-12-02)**: the map's `camp` node is `shop` (`src/run/shop.ts`, `ShopScreen`); a
   saved Camp, Camp door or Guild Hall reopens on a fresh Shop at its node. Tap a ware to hold it
   up, then Buy; Leave when nothing is held. A copy lands through the copy pick taken on arrival,
   a pack opens on it with three, an item goes to its who-screen; each hands back to the shelf. The
   Camp (`run/camp.ts`, `data/campBundles.ts`, `CampNodeScreen`) is deleted. The packs (phase 3)
   shipped with it: the Type pack and the Bookmark, shown as the **Roster Pack**.
   **Measured** (1,000 runs, seed 26, greedy, against pass 26): Evolutions per run reaching each
   act's close 0.69 / 1.54 / 2.38 / 2.83 (were 0.16 / 0.42 / 0.72 / 0.89); the pilot walks in with
   7 / 11 / 11 / 11 Pages and leaves ~1, buying ~2 copies, ~0.4 Roster Packs and ~0.5 items a visit.
   **Act clears fell** to 64 / 29 / 28 / 10% (were 80 / 59 / 46 / 27): the Guardian now ends 28.5%
   of runs (was ~0.1%), because the Mend went with the Camp and the act's wounds reach it. That
   makes the Guardian the act's peak, which pass 26 asked for, at a steeper price than the
   designer may want; it is the next balance call. The pilot never buys a Type pack (a sim blind
   spot, not a finding).
3. **Packs**: the Type pack and the Bookmark.
4. **The sim**: a shop policy for the pilot (buy a copy that completes a triple first, then the
   best item upgrade, then reroll while affordable). Measure copies per held hero, Evolutions per
   run, Pages left unspent at the finale, and rerolls per visit. Directional, as always.

## 7. Open

1. **The Mend is CUT** (2026-12-02, per user direction). The Shop sells no heal. A roster stays
   healthy by taking a **Rest** node or by rotating: seating a reserve hero in a wounded one's place.
   The act's end still mends everyone. **The reserve stays wounded** (same day, per user direction):
   a hero benched hurt stays hurt until a Rest or the act's end, so rotation spends fresh heroes —
   new copies and heroes who haven't fought — and a Rest is worth more for it. No code changes:
   `mendRoster` is already the only heal.

2. **Is one Shop an act enough to triple?** Four visits a run. If the sim shows copies still
   scattering, the lean toward held heroes is the dial before adding a second Shop.
3. **Do map nodes pay Pages?** An event, or a Treasure's decline ("Leave it" pays Pages)?
4. **Does the copy node stay** once the Shop sells Bookmarks?
5. **Does the hero-fight copy pick stay?** It's the other copy faucet; with a Shop it could become
   Pages alone. Kept for now.
6. **Selling.** A sell (an item, or a reserve hero) would turn churn back into Pages. Sell was
   deleted with gold.
7. **Run length** is set aside until the mechanics feel right (per user direction, 2026-12-02).
