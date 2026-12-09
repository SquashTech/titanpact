# item-charge.md — An item fills from the Mana its hero spends, every fight

> **2026-12-08, DECIDED per user direction, in both modes (the run and Constructed); BUILT.**
> Replaces Durability (`docs/durability.md` §1), which did not suit Constructed, where there is no
> act to carry uses across. The Inkmaster (`docs/spark.md` §3) stands. Every number is *first pass*.

## 1. The rule

- **An item fills from the Mana its holder pays.** A move's paid cost goes onto the holder's own
  item, never a partner's. A grant, regen or a Rest fills nothing.
- **It starts empty every fight** and nothing carries over: not between fights, not between acts.
- **Once full it can be used.** Using it is still free, a bonus action at the item's own Speed, one
  item a hero a round, the holder on the field. Using it empties it.
- **It never fills past full.** Mana paid into a full item is lost, and the overflow does not
  carry into the next filling. That includes Mana spent earlier in the round an item is used in.
- **Charge by rarity** (`ITEM_CHARGE`, `src/data/itemMoves.ts`): Common 30, Rare 60, Epic 80,
  Legendary 100, Mythic 130 (lowered 2026-12-08, per user direction, from 100 / 140 / 200: the big
  items never fired). A spread hit costs 20 more (`SPREAD_CHARGE_MORE`). A row may name its
  own (`ActiveItemRow.charge`); none does yet.
- The fill is drawn as a ring on the card and as `filled/charge` with the Mana glyph on the item's
  key. Reactive items (the lockets) have no charge and are unchanged.

## 2. Why

A small item is meant to be trivial to fill, about one cast. The biggest are meant to ask for real
investment on one hero: several casts on a hero who stays in and pays. The cost lands three ways:
the holder has to stay on the field, it has to cast rather than Rest, and it has to cast what costs
the most. A Mana-hungry caster fills a Mythic; a cheap brawler fills a Common.

## 3. What to watch

- **Big items almost never fire** (sim, 120 runs, 2026-12-08, directional). Commons fired 0.4–0.7
  times a fight their holder was in, Rares 0.15–0.4, Legendaries and Mythics 0.00–0.07. The median
  fight is four rounds and 79% of casts cost 20–39 Mana, so 140 is four to seven casts by one
  hero. Whether that is the "notable investment" or just never is a question for play.
- **A Common used every fight**: at 30 it fires about once a fight in every fight, all run. Under
  repeated use that may be the best value per point in the catalog.
- **Stalling comes back in a small way.** Durability's point was that nothing inside a fight earned
  an item anything. A long fight now fills a big item, and only the Inkmaster's reinforcements and
  its round-20/40 rules limit that.
- **Order inside a round.** An item that is full at the start of a round and used after its hero's
  move wastes that move's Mana.
