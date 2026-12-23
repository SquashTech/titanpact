# playtest-audit.md

**The audit before deep playtesting (2026-12-23): moves, innates, statuses, items.** §1–§5 are the
findings and proposals as first written. **§6 is what was decided and built**, the same day, per user
direction. It follows `docs/move-audit.md`.

**How it was measured.** Paired campaign fights on the same seeds, with and without the thing being
tested, the greedy pilot playing both sides. Directional only. The pilot doesn't plan around items,
hits its own ally with moves that strike everyone, and rarely Provokes, so a low reading is weaker
evidence than a high one. In §2 and §4, gaps under about 3 points of team HP are noise.

## 1. Poison was reworked and its carriers were not

Vine Lash became "35 Pow, always Poisons" on 2026-10-15, when Poison 10 was one
late hit worth about 20 power. On 2026-12-19 Poison became 4 → 8 → 12 → 16 → 20% a round, cured only
by switching. Foes never switch by choice. No record was found of the carriers being re-priced.

What one application takes off a foe, as a share of its max HP:

| Status | On a boss | On a floor, level 12 | On a floor, level 22+ |
|---|---|---|---|
| **Poison** | **40–48%** | 15% | 23–41% |
| Bleed | 18–26% | 7–18% | 7–18% |
| Burn | 16–19% | 6–18% | 6–18% |
| Rune | 13–15% | 6–13% | 6–13% |

So the problem is **bosses**, not hallway fights: a first-dungeon floor ends before Poison has climbed.
A second Poison does nothing while one runs, so the strength is all in the first cast.

One body, one move changed, 150 fights a cell, a level 12 party against a Rank I boss:

| Version | Boss win | Team HP left | Rounds |
|---|---|---|---|
| A plain 40-power hit | 63% | 21% | 10.9 |
| **Vine Lash today** | **97%** | 41% | 6.4 |
| Vine Lash at 25 power | 95% | 37% | 6.5 |
| Vine Lash at 30 mana | 95% | 42% | 6.6 |
| **Vine Lash, 50% to Poison** | **87%** | 34% | 7.6 |
| Vine Lash, 30% to Poison | 79% | 29% | 8.7 |
| Poison stops at 12% | 93% | 38% | 7.2 |
| Poison climbs by 3s to 15% | 93% | 37% | 7.2 |
| Poison climbs by 2s to 10% | 89% | 32% | 8.2 |

Cutting its power or raising its cost does almost nothing. Only the certainty or the curve moves it.

**Proposed:** the Early hits that Poison for certain (Vine Lash, Leaf Dart, Venom Bite) go to **50%**.
Certain Poison stays with Toxic Spores, which spends the turn on it, and with the Mid moves. The curve
stays as it is.

**Conflicts to rule on:** "certain Poison is Nature's" is a written slate rule, and Leaf Dart at 100%
was set per user direction on 2026-12-20. Reed Slice (40 power, 50%) would then beat Vine Lash
outright, so it goes to 30%.

## 2. Moves

### Strong for what they cost

| Move | Now | Why | Proposed |
|---|---|---|---|
| Iron Fist | Early, 40 / 20 mana, ATK ▲ | A full-price hit with a permanent raise on top, in 19 pools. Boss win 93% against a plain hit's 67% | **30 power** (measured 84%) |
| Regrowth | Early, 20 mana, Renew on both | 30% of max HP to each ally. Mend heals one ally for 45 at 25 mana. Not measured | **30 mana**. The Renew payoffs are not in question |
| Flare Up | Early, 40 / 25, certain Burn, ×2 on Scorched Land | Ember is 30% to Burn at 20 mana | 50% to Burn |
| Gash | Early, 35 / 25, certain Bleed, sets Blood Moon | Three jobs in one Early move | Watch in play |
| Corrode | Mid, 50 / 35, Poison and DEF ▼ | The best Mid single on the bench with the Poison riders | Drop DEF ▼, or Poison to 50% |
| Weaken, Toughen Up, Pin Down, Unbound | Two steps for 15 mana | Unbound also makes Focus and Quicken pointless | Watch in play |

### A move another move beats outright

| Never worth taking | Because of |
|---|---|
| Focus, Quicken | Unbound |
| Steep, Dopamine | Refresh |
| Magic Growth (Mid) | Sow (Early) |
| Venom Bite | Vine Lash |
| Poltergeist | Wicked Fear |
| Shock Coil | Metallic Blade |
| Arc Pulse | Spellchain |
| Swinging Chain | Salvo |
| High Tide | Divine Grace |
| Frost Armor | Toughen Up |
| Icicle Thrust | Aqua Slice |
| Iron Skin, Dig In | Quench |

Some of these are in different elements, where a hero may only be able to learn the weaker one. That
makes them dull rather than traps. Undercurrent and Hoarfrost Edge are the same move twice; Runeslash and
Sigil Strike very nearly are.

**Late moves that don't feel Late:** Twin Cast, Thousand Cuts, Wave Shred.

## 3. Items

The catalog's own rule is that an item filling from **one** common event pays about half. Several pay in
full, which is the Iron Gauntlet problem. Fang, Rank I, first dungeon, 200 fights a cell:

| Iron Gauntlet | Floor damage | Floor rounds | Boss damage | Boss win |
|---|---|---|---|---|
| No item | 168 | 2.8 | 498 | 91% |
| **60, today** | 247 | 1.6 | 750 | 98% |
| 40 | 224 | 1.8 | 664 | 98% |
| 30 | 206 | 1.9 | 632 | 97% |

It is not only Fang: Valor fills it every turn with Iron Fist (boss damage 357 → 582). The chain itself
survives at every power tried, so this is a number and not a design problem.

| Item | Fills on | Now | Proposed |
|---|---|---|---|
| **Iron Gauntlet** | Holder's ATK rises | 60 | **35** |
| **Runed Tome** | Holder's INT rises | 55 on both | **30 on both** |
| **Rending Axe** | A foe's DEF drops | 80 | **45** |
| Halo Staff | A Daze | 80 | 50 |
| Ashen Brazier | A spread move | 50 on both | 30 on both |

Runed Tome is the worst of them: on Argus it took damage from 151 to 464, three quarters of everything
the hero dealt. Only Early items drop on walks today, so the Gauntlet is
the one a playtester holds first. Gym teams already hold the Gauntlet, the Tome, the Axe and the Halo Staff,
so cutting them softens those gyms a little too.

**Items that almost never fire:** Gale Boots, Spirit Bell, Seed Pouch, Worldroot, Heartwood, Tide Ring,
Wraith Veil, Abyssal Pearl, Mainspring, Juggernaut Plate, Mountain Heart, Focus Ring, Night Knife,
Sunfire Crown, Verdant Staff. Several of the tank items wait for three hits taken, and fights end first.
**Proposed:** those fill on two. Heartwood and Mainspring matter most, since each is a Guardian's prize.

**Coral Spear and Rime Dagger are the same item** since Frost folded into Water.

## 4. Innates

Every innate switched off, on, then mastered: 70 fights each, level 22, Rank II. Points of team HP gained.

**Broken: mastering buys nothing.** The mastered card reads word for word like the base:
**Mordrax** (Impale), **Hollowbark** (Barbs), **Morel** (Sporefall). The rework took away the number the
mastered version used to double.

| Hero | Proposed mastered innate |
|---|---|
| Mordrax | Its Poison starts one step up, at 8% |
| Hollowbark | Also Poisons when its partner is hit |
| Morel | Poisoned foes also lose WIS ▼ each round |

**Too strong:** **Mellow**, +17 at base, about double the next hero (+9). Every foe that hits it
loses ATK ▼ and INT ▼ for good. Proposed: only the one the hit used, both when mastered.

**Big jumps on mastery, to watch:** Coil (+9 → +21), Ferra (+2 → +14), Ursa (+5 → +13), Ronin
(+1 → +11), Tixwick (+2 → +10), Vex (+4 → +10).

**Does nothing it needs to:** Mordrax starts with Vine Lash, which already Poisons, so Impale is idle on
his opening kit. At 50% (§1) the two start working together.

**No reading, not proof of weakness:** Sentinel, Tempest, Argus, Rime and Koan measured about zero. Each
hangs on a move or a condition the pilot rarely sets up, so these need a human.

**Working as priced:** Bellows and Leviathan cost their team (−13, −9), and mastering lifts the cost.
Both are Burdens.

## 5. Order of work

1. Mastered innates for Mordrax, Hollowbark and Morel. A fault, whatever the balance.
2. Iron Gauntlet and the four beside it.
3. Early certain Poison to 50%.
4. Iron Fist to 30, Regrowth to 30 mana, Mellow's drop.
5. After a playtest: idle items, beaten moves, the watch lists.

## 6. Decided and built, 2026-12-23 (per user direction)

Groups 1–4 of §5, as proposed. Group 5 waits for a playtest.

| What | Now | Was |
|---|---|---|
| Vine Lash, Leaf Dart, Venom Bite | 50% to Poison | certain |
| Reed Slice | 30% to Poison | 50% |
| Iron Fist | 30 power | 40 |
| Regrowth | 30 mana | 20 |
| Iron Gauntlet | 35 | 60 |
| Rending Axe | 45 | 80 |
| Halo Staff | 50 | 80 |
| Runed Tome, Ashen Brazier | 30 on both | 55, 50 |
| Mordrax, mastered | Poison starts at 8% | same as the base |
| Hollowbark, mastered | Poison the foes already have rises a step each time he is hit | same as the base |
| Morel, mastered | both foes also lose WIS ▼ each round | same as the base |
| Mellow | a physical hit costs ATK ▼, a magical one INT ▼ | both |
| Mellow, mastered | both ▼ | both ▼▼ |

**Two rulings changed.** "Certain Poison is Nature's" no longer covers Early hits: it is Toxic Spores and the
Mid moves. Leaf Dart's certain Poison (2026-12-20) is superseded. Flare Up, Corrode and Gash were
suggestions outside the four groups and are untouched.

**A stronger source lifts a weaker Poison.** A second Poison still does nothing while one runs, unless
it would start higher: Mordrax's 8% lifts a fresh 4%, so his own Vine Lash can't waste it.

**Measured after** (the same boss bench, 150 fights): Vine Lash 97 → 87%, Leaf Dart 87%, Reed Slice 85%, Iron Fist
93 → 85%, against 65–69% for a plain hit. Starters' first boss, per try (200 walks each): Cinder 54 → 63%,
since the Forest's foes Poison about half as much; Riptide 65 → 66%; Sprig 79 → 84%.

**To watch.** Innates re-run at 240 fights: Mellow is still the strongest (+12, +16 mastered) and
Hollowbark is close behind (+10).

**Hollowbark's mastered innate was built twice** (same day, per user direction). The first version, Poisoning when
his partner is hit, added under a point: being hit himself had already Poisoned both foes. Now each hit he
takes, once a round, moves their Poison up a step, so it climbs about twice as fast and still stops at 20%.
Against bosses (300 fights a cell) fights end about 5% sooner than with the base innate (Rank II 5.6 → 5.3
rounds, Rank III 7.1 → 6.8), and win rates don't move beyond noise. It is worth the most when he is the one
being hit, which the pilot doesn't arrange.
