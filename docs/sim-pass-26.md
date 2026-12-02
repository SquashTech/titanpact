# sim-pass-26.md — The game after the seats overhaul

> **2026-12-01.** 1,000 runs a pilot, seed 26, `--workers 2`, on `7cc87fec` (hero fights −2, the
> Guardian's escorts −1, per user direction) with the supply front-loaded (`25af5b8c`). Greedy is
> the skilled pilot (`--pilot` default), chart the weaker one. **Directional**: this finds
> mechanical faults and shapes; balance is decided by playing.
>
> New in the sim for this pass: the copy screens are priced (`heroFightPick` 10s, `copyPick` 15s,
> `copyReward` 8s — they were free, so run length under-read), a **projected full run** (each act
> timed over the runs that finished it), a **§10 report section** (copies, Evolutions, roster and
> reserve at each act's close, item fills against replacements, firings per item), and **the
> pilot now replaces a held item** when the new one is worth more to that hero — it only ever
> filled empty seats, so every item after the sixth was left.

## 1. Outcomes

| Act | greedy clear | chart clear | hero fights won (greedy) | Guardian won (greedy) |
|---|---|---|---|---|
| 1 | 79.5% | 43.0% | 92.7% | 99.7% |
| 2 | 59.0% | 19.1% | 85.2% | 98.1% |
| 3 | 45.6% | 18.3% | 79.7% | 99.1% |
| 4 | 27.1% | 6.7% | 70.1% | 98.3% |
| Finale | **1.7%** (58 entered) | — | | |

Full clear: greedy 0.1%, chart 0%.

- **Every loss is a hero fight or the finale.** 96% of runs end on a `skirmish`, the rest at the
  finale; a Guardian ended ~1 run in 1,000.
- **The Guardian is not the peak** after the level change: it still wins 98–100% at a stat
  ratio of ~2.0. Three bodies against six do not move on two levels. The lever is structural
  (more escorts, the champion's line, a field or affix on it) — open.
- **The finale is now the wall**: 1.7% at a stat ratio of 0.58, 12 rounds, the side ending at
  0.4% HP. It was fitted when a run reached it at par 24 with Gems, Boons, Banners, three sockets
  and a full Evolution count; a seats-era roster reaches it with ~1.35 Evolutions (§4) and one
  item a hero. Its re-fit is the next balance call.
- **Hero fights compound by act**: 93 → 85 → 80 → 70% win, ratio 1.55 → 1.15, end HP 55 → 32%.
  With HP and Mana carrying, three an act are the attrition; that is the act's shape now.

## 2. Run length

Projected full run (each act timed over the runs that finished it):

| Profile | Act 1 | Act 2 | Act 3 | Act 4 | Finale | Total |
|---|---|---|---|---|---|---|
| Reader (taps every beat) | 13.5 | 17.3 | 17.4 | 17.1 | 8.4 | **73.7 min** |
| Auto | 9.5 | 12.0 | 12.1 | 11.9 | 5.6 | 51.2 |
| Veteran (Fast) | 5.8 | 7.0 | 7.2 | 7.0 | 2.9 | 29.9 |

Against the four-act measurement of 2026-10-02 (~63 min Reader), **a run is ~10 minutes longer**,
almost all of it the five fights an act (2026-11-24) — acts 2–4 run ~17 minutes each. The chart
pilot projects 80 min (longer fights, 9.5 rounds in Act 2). The fight's own minutes dominate; the
out-of-fight screens per act are ~6–7 min. If 45 minutes is still the target, the cut is a fight
an act, not a screen.

## 3. Heroes

Win rate by hero is tight: **89.2–97.4%** across all 84 (mean 93.3), because a win is the team's.
The table to read is the per-hero trade ratio (damage dealt / taken a round on the field).

- **Most out-trading**: Scree 3.54, Abacus 2.93, Jinx 2.79, Whirr 2.76, Squall 2.55, Keen 2.47.
  Scree trades 3.5 : 1 at 10.6% die rate — the cleanest outlier.
- **Under 1.0** are the supports (Aegis 0.67, Solace 0.82, Mellow 0.90, Argent 0.95, Sentinel
  0.92) and Reverie (0.92) — the healers win 93–96%, so the ratio is reading role, not weakness.
  Reverie is the one attacker in the list.
- **Lowest win**: Mordrax 89.2% (ratio 1.20, die 24%), Widow 89.6%, Tusk 90.4% (die 30%), Dread
  90.4% (rest 9.1%). Mordrax is the trap-pick candidate (also front-loaded: 1.10 → 0.92 by half
  in the 10-03 pass shape).
- **Bellows rests 30.7% of its rounds** and is still the pilot's most-held hero (269 runs): the
  sim's power score loves its 610 base. A pilot artefact for pick rate, a real number for rest.
- **Rarely held** (copies come from heroes beaten, so pick rate is the enemy draw's): Tempest
  22 runs, Dread 24, Riptide 26, Petra 28, Valor 29 — too few to read.

## 4. Copies, heroes and Evolutions

Per run that entered the act (greedy):

| Act | copies onto a held hero | copies of a new hero | copy node held / new | Evolutions |
|---|---|---|---|---|
| 1 | 0.44 | 2.13 | 0.10 / 0.45 | 0.16 |
| 2 | 0.91 | 1.37 | 0.10 / 0.32 | 0.28 |
| 3 | 0.91 | 1.20 | 0.12 / 0.35 | 0.36 |
| 4 | 0.72 | 0.92 | 0.06 / 0.34 | 0.20 |

As each act closes: seated 4.6 / 5.8 / 6.0 / 6.0 / 6.0, reserve 0 / 1.0 / 2.9 / 4.8 / 5.5,
**Evolved (seated) 0.16 / 0.42 / 0.72 / 0.89 / 1.05**, mastered ~0, copies held 5.7 → 18.3.

- **Heroes come easily, Evolutions don't.** A run reaching the finale holds ~11.5 heroes and
  18 copies — about 1.6 copies a hero — and **evolves one** of its six. Most copies are a NEW
  hero (2.1 vs 0.4 in Act 1), because a hero fight offers whoever was beaten, and the beaten
  rarely include a hero already held.
- **The copy node** pays its two copies to a hero not held 3–4 times in 5.
- **Mastery (six copies) is effectively unreachable**: 0.01 a run.
- This is the biggest structural finding: three copies to evolve is priced for a supply that
  concentrates, and the supply scatters. The levers, if wanted: the copy node aims at a held
  hero (its pick is already "a type the player fields"), the hero-fight pick favours held heroes
  in its draw, or the triple comes down. Its fold into the finale (§1) is direct — the finale
  was fitted against an evolved roster.
- Caveat: the pilot takes a held copy when one is offered, else the strongest new hero; a
  player chasing triples would concentrate more. The ceiling is the draw, not the pilot.

## 5. Items

- **Seats fill on schedule**: 2.2 seats with an item at Act 1's close, 4.6 at Act 2's, 5.8 at
  Act 3's — the front-load (`25af5b8c`) does what it was for.
- **Churn from Act 3**: fills 1.73 / 2.04 / 0.64 / 0.15 an act against replacements 0.02 /
  0.32 / 0.89 / 1.29. Replacements are overwhelmingly upward (common → Legendary/Mythic tops the
  list); a sideways or down swap is the pilot's valuation, not a reason.
- **Firings fall with rarity, steeply**: Commons fire 0.33–0.59 a fight held, Rares 0.24–0.38,
  Epics 0.05–0.18, Legendaries 0.09–0.13, **Mythics 0.04–0.10** (Crown of Thought 0.04,
  Worldbreaker 0.05 — one firing in twenty fights). A higher charge cost buys a bigger move, but a
  Mythic that fires once a run is a stat stick with no stats. **This is the item finding**:
  charge cost by rarity wants re-pricing so the big ones fire at least once a fight that lasts.
- **Never held in a fight** (5 of 60): Mana Prism, Heart Locket, Moon Locket, Undying Ember,
  Phoenix Plume — the triggers. The pilot values a reactive item at ~0, so this is likely the
  sim's blind spot, not the items'; it means the lockets are unmeasured.
- Items fired 0.6 a fight player-side, 0.1 enemy (only Guardians and the Herald hold one).

## 6. What to decide (designer's)

1. **The finale re-fit** — 1.7% at ratio 0.58 against a seats-era roster.
2. **Evolution supply** — one Evolution a run; aim the copy node, bias the hero-fight draw, or
   lower the triple.
3. **Mythic/Legendary charge costs** — fire rate 0.04–0.13 a fight.
4. **Run length** — ~74 min Reader, ~51 Auto; the fifth fight an act is where the time went.
5. **The Guardian as the peak** — levels did not do it; a structural lever if still wanted.

Smaller: Scree's 3.5 trade ratio; Mordrax at the bottom; the pilot cannot value reactive items.
