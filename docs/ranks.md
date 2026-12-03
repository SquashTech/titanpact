# ranks.md — Copies fill ranks

> **2026-12-03, DECIDED per user direction, FOR PLAYTEST. BUILT.** Every number is *first pass*.
> Supersedes the three-copies-to-evolve, six-to-master rule of `docs/seats-and-copies.md` §2.3 and the
> one-move-a-copy rule of `docs/packs.md` §3.

## 0. Why

Copies are where a hero grows, so they have to come in Clash Royale's quantities: a pack that pops
fifteen copies and fills a bar twice over. At those numbers one move a copy would run every pool dry
and bury the player in move screens, so copies fill a **bar**, and a full bar is a **rank**. The
reference is Clash Royale's card levels: more copies each level, and every level pays.

## 1. The ranks

| Rank | Copies to reach | Copies held | Pays |
|---|---|---|---|
| 1 | — | 1 | The hero joins |
| 2 | 2 | 3 | A move |
| 3 | 3 | 6 | +20 HP, +10 MP |
| 4 | 4 | 10 | **The Evolution** |
| 5 | 6 | 16 | A move, or a lighter signature |
| 6 | 8 | 24 | +20 HP, +10 MP |
| 7 | 10 | 34 | A move, or a standard signature |
| 8 | 12 | 46 | +20 HP, +10 MP |
| 9 | 15 | 61 | A move, or the heaviest signature |
| 10 | 20 | 81 | **The innate mastered** |

`RANK_COPIES`, `rankPay`, `src/run/ranks.ts`. No rank is empty (pinned by `test/ranks.test.ts`).

- **The signature is a rank, not a level** (per user direction): rank 5, 7 or 9 by how hard it hits,
  read off its old `signatureLevel` band (≤16, ≤20, else). **A level now pays stats only.**
- **A move rank** teaches a move the hero does not know: from a hero fight, one the beaten enemy knew
  that its pool holds; else one off its pool in the band its level has opened. A move rank with
  nothing left to teach pays nothing.
- **A stat rank** adds flat HP and Mana (`RANK_STAT_GRANT`), summed in `entryStats.ts` beside the
  other grants. Three named tensions, all accepted for playtest: it is a bare number (allowed for the
  reason Gems were: it rides a rank, never a screen of its own; Mana is the standing exception
  anyway); copies become a per-hero stat currency for HP and Mana alone; and it pays back a little of
  what the Evolution's deleted stat lines carried. **Enemies hold ranks too**, read off their pips
  (`copiesForMastery`: rank 4 from Act 4, rank 10 in the finale), so the stat ranks reach them.
- **A new hero** joins with a kit for its level, and what its first ranks teach on top.

## 2. Supply

| Source | Copies |
|---|---|
| A hero fight | 3 of the hero picked (`FIGHT_COPIES`) |
| The copy node | 8 of one hero (`COPY_NODE_COPIES`) |
| A pack (seats and Shop) | 15: 8, 4 and 3 to three heroes, the first leaning to one held (`PACK_SPLIT`) |
| A Shop single | 4 (`SHOP_COPIES`) |

About 50 copies an act. A hero fed every copy it can get evolves in Act 2 and reaches rank 10 late in
Act 4; a spread roster stops near rank 6.

## 3. The feel

Clash Royale's card opening is the bar to clear (per user direction: "everything feels tactile and
satisfying"). `CopyDeal`:

- Each copy flies in and **slams** onto the card held, the slam rising in pitch, a **+N tally**
  popping beside the card, the bar stepping a copy at a time. Cards come quicker after the third.
- A bar that tops out **flashes gold** with a rising ping (`rank.fill`); then the rank is **stamped
  on** from above (`rank.up`): *Rank N*, the word, and what it paid — the move's pill in its type's
  colour, the two stat pills, *Evolve!*, *Signature!* or *Mastered!* — while the card glows, the rays
  turn once and the star badge pops. The bar rolls over and the dealing goes on.
- An Evolution or a mastered innate ends in the burst, then its own screen.
- **The first tap hurries** the rest (every stamp still shown, briefly); the second ends it.
- The bar everywhere: the rank on a star at its left, copies toward the next rank in the track; a
  pick that would rank a hero up turns it green with an arrow; rank 10 reads *MAX*.

## 4. Open, for playtest

- The thresholds, the payouts and the stat size.
- A deal with two stamps runs about nine seconds untouched; a pack is three deals.
- Whether a stat rank should be a stamp alone or also show the hero's new totals.
- The sim pilot never swaps a taught move in from the spares, so it under-reads what ranks pay.

## 5. What it reverses

| Rule | Where | Now |
|---|---|---|
| Three copies evolve, six master the innate | `seats-and-copies.md` §2.3, `CLAUDE.md` | Rank 4 (10 copies), rank 10 (81) |
| A copy teaches one move | `packs.md` §3 | A move rank teaches one |
| The signature is a level's guaranteed learn | `mastery.md` §5, `CLAUDE.md` | A rank's, 5 / 7 / 9 by strength |
| The reserve learns its signature silently | `packs.md` §3 | Nothing is learned from a level |
| A pack deals one copy each of three heroes | `packs.md` §1 | 8, 4 and 3 |
