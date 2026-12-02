# active-items.md — An item is a move you charge up

> **DECIDED 2026-11-30, per user direction. Phases 1 (the engine), 2 (the view), 3 (seats to one, supply front-loaded 2026-12-01), 4 (the catalog) and 5 (the enemies, 2026-12-01) are IN.** Supersedes `docs/seats-and-copies.md` §3 (seats
> and items) and phase 6's catalog wherever they disagree. Until a phase below lands, the rule it
> replaces stands.

## 0. Why

Phase 6's catalog played as boring. A stat stick or a passive card is held, never used, so an item
never becomes a moment and never a decision. The fix is to make most items **active**: Broadsword is
not +30 Attack, it is an Iron attack the hero charges up and unleashes mid-fight as a bonus action.

The reference is **Honkai: Star Rail's ultimates**: acting fills a meter, and a full meter lets you
cut into the turn order with a free action at a moment you choose. The friendly Titanspawn's Call
(deleted 2026-11-09) had the button without the choice. Firing it whenever it was up was always
right. Three things here make the choice real:
- the charge comes from how the holder plays;
- the charge carries across the act;
- the item is one hero's, in one seat.

## 1. Decided (2026-11-30, per user direction)

- **An item is a move, a charge cost and a Speed. Nothing else: no stats.**
- **The charge fills from Mana the holder spends.** Firing costs nothing and empties the meter.
  Paying Mana to fire was rejected: it would make the item just another move competing with the
  hero's own.
- **Firing is a bonus action**, on top of the hero's own action for the round. A round where both
  active heroes fire is six actions on the timeline.
- **The item carries its own Speed** and takes its own place in the turn order.
- **The item appears on the timeline when the player selects a charged item**, not before.
- **The charge is drawn prominently** on each fielded hero in combat.
- **The charge carries across an act's fights**, the way Mana does (2026-11-24), and empties at the
  act's end. Saving a full item for the Guardian is the trade against using it now.
- **A seat holds ONE item, the whole run.** The 2 / 4 / 6 / 8 caps are gone, and with them the
  same item twice in a seat.
- **Enemies may hold items too; most won't.**
- **The exception is reactive items**: an item may instead be a trigger that fires on its own, with
  no charge and no button. Heart Locket's "heal at half HP" is the template.
- **Power is how items scale through a run.** A Mythic's move is the run's biggest moment, and
  supply is re-tuned around fewer, bigger items.

## 2. The rules, in detail

- **The item's hit is a move on the locked formula.** It swings with the holder's Attack or
  Intelligence by category, and it is defended by Defense or Wisdom. It gets STAB when its type is
  one of the holder's. A typed item is still offered only while a held hero fields that type
  (`requiresType`, `heldTypes`, already built), and that gate is what makes the STAB pay.
- **What counts as spent**: any Mana the holder spends on a cast, overflow included, since spent is
  spent. Rest, a switch and the bench spend nothing, so a benched hero charges nothing. That fits
  the no-bench-passives rule.
- **The charge belongs to the seat's item**, so it survives a switch and a deck-screen swap. A new
  hero seated into a charged seat inherits the meter.
- **A meter never fills past full.** A full meter is the cue that waiting has a cost.
- **An item resolves like a move.** It stays charged until it resolves; a holder knocked out first
  keeps the charge (see §4). Its bracket is 0 unless authored, and its own Speed orders it within
  the bracket (`priority.ts` reads it as it reads a combatant's Speed).
- **Reactive items** are passive cards on the existing hook-and-condition vocabulary. They carry
  their own `oncePerFight` and never show a meter.

## 3. What it reverses

- **Consumables, "active items aren't fun"** (2026-11-30). The rule stands for generic buttons
  anyone carries. This is the exception, because the item is a hero's and fills from that hero's
  play. "Nothing is a free action in the command phase" gains the same exception.
- **The Companion Call's deletion reason** ("added taps and did not help"). This answers it with a
  choice, and the playtest judges it.
- **`docs/seats-and-copies.md` §3**: the act caps, stacking, "a bare number is fine in a big chunk",
  and `RARITY_BUDGET` as the price list. Power is now the move's power against its charge cost.
- **Phase 6's catalog**: the stat sticks, the charms' Force and most passive cards go. The Banners
  and Heralds as items are re-authored as actives or cut. The lockets, Last Light and Phoenix
  Feather are the reactive kind and stay.
- **Enemy gear from Act 3** (`ENEMY_GEAR_BY_ACT`) as stat gear. Enemies now hold actives rarely
  (§4).

## 4. Shipped on precedent. FLAGGED, say if any is wrong

- **A new item into a full seat REPLACES or is declined.** With a cap of 1, the only alternative is
  never acquiring again. The precedent is the 2026-10-15 Replace (`docs/gear-absorption.md`): the
  lost item is named on the confirm and is gone for nothing.
- **A holder knocked out before its item resolves keeps the charge.** The precedent is a move that
  never happens costing nothing. The alternative, losing the charge, punishes waiting twice.
- **Daze (flinch) stops the hero's move, not its item.** The item is not the hero's turn. This is
  the cheapest reading and the one most open to playtest.
- **Lock-in does not touch items.** It only governs switching.
- **Supply, first pass**: about two item offers an act, eight a run, against six seats. Every offer
  after the first six is a replace-or-decline, which is the decision supply now buys. The faucets
  are Treasure (rarer in the reward rows), the Camp's Gear door and the Hoard after each Guardian.
  The Hoard is the big one, keeping Legendary and Mythic to the act they open.
- **Power and charge cost by rarity, first pass:**

  | Rarity    | BasePower | Charge (Mana spent) | Roughly           |
  |-----------|-----------|---------------------|-------------------|
  | Common    | 60        | 60                  | every 2–3 rounds  |
  | Rare      | 80        | 90                  | every 3 rounds    |
  | Epic      | 100       | 120                 | every 3–4 rounds  |
  | Legendary | 130       | 150                 | once or twice a fight |
  | Mythic    | 160       | 200                 | once a fight, maybe saved for the Guardian |

  A non-damage item (heal, Shield, field, stage) is priced by the move it reuses, at the same
  charge cost. Spread damage pays its usual +20/+15 (`docs/authoring-moves.md`).
- **The brawler problem**: a hero on cheap moves, or one that Rests, charges slowly. The answer on
  paper is that a cheap hero wants a cheap item. If play shows the brawlers starved, the fallback is
  a second faucet (damage taken charges too). That fallback is not built.
- **Enemy holders**: each Guardian from Act 2 and the Herald hold one item, and nothing else does
  (the Elite is off the map). The AI fires on charge, except a heal it holds for under half HP.
  The timeline shows an enemy's item the round it is used, so the beat reads as a threat.

## 5. Open — DO NOT resolve without the designer

- The figures in §4's table, and supply.
- Which phase-6 items survive as reactive exceptions, beyond the lockets, Last Light and Phoenix
  Feather.
- Whether an item may carry a Charge count (`chargesPerFight`) as well as a meter, e.g. a lockout
  item.
- Rerolls as items: a reroll is a map verb, not a combat move. Do they stay reactive map items, or
  leave?
- The Constructed modes (shelved) and the patrons' family steps still name the old families.

## 6. Phases (proposed)

1. **Engine.** An `item` action on `Action` (`engine/combat/actions.ts`), the seat item's charge on
   the combatant, filled where Mana is spent, carried on the roster entry across an act's fights
   like `manaSpent`, and emptied at the act's end. Events: `ItemChargeChanged` and `ItemUsed`, with
   the engine pure. Tests pin the fill, the carry, the bonus action, the order, and keeping the
   charge on a knockout.
   - **IN (2026-11-30).** `ActiveItem` (`engine/content.ts`) on `EquipmentDefinition.active`;
     `Combatant.item` (`CombatItem`, `itemReady`) placed by `combatItemFor` from the seat's first
     active item; `ItemAction` ordered at the item's Speed and bracket (`priority.ts`, and
     `previewOrder` gives a declared item an entry of its own). The firing stands in for
     `MoveUsed` with `ItemUsed`, so a cast passive never reads it while a hit passive does; it
     skips Daze and resets nothing a turn resets; a second item a round, a short meter or a holder
     off the field is `ActionBlocked 'itemNotReady'`. `RosterEntry.itemCharge` carries the meter
     (`recordWounds`), `advanceToNextAct` empties it, `seatFromReserve` moves it with the seat's
     gear, and a seat left open loses it. No item carries `active` yet (phase 4), and neither the
     view nor the AI fires one (phases 2, 5): `test/activeItems.test.ts`.
2. **View.** A charge ring on each fielded hero's plate, lit when full; selecting the item in the
   command phase inserts it into `OrderTrack`; a cast beat of its own.
   - **IN (2026-11-30).** `ItemChargeRing` (`view/combat/ItemCharge.tsx`) sits at each fielded
     figure's foot on the inner side, its rim the item's rarity, gold and pulsing when full.
     Between the crest and the moves, the commanding hero's `ItemStrip` shows the item, its move
     and `charge / cost`, or *Ready*. Pressed when full, it aims like a move and arms the item
     (*Fires this round*); pressed again, it is put back; pressed short, it opens the move. **The
     item is armed before the hero's own action**, because the last hero's action resolves the
     round. The order track gives an armed item a frame of its own (`orderKey`), ringed in gold
     with a spark, and walks it in playback off `ItemUsed`. The firing is a declaration beat of its
     own, *X unleashes Broadsword*, the item drawn where a move's bar would be and no Mana gem. The
     ring follows `ItemChargeChanged`. Checked in the browser on a harness item; the AI still never
     fires one.
3. **Seats to one.** Cap 1 for the whole run, replace-or-decline on receipt, supply re-tuned
   (Treasure weight, the Camp's Gear door, the Hoard).
   - **Cap and replace IN (2026-11-30, per user direction); supply NOT re-tuned.** `MAX_SEAT_ITEMS`
     = 1 and `seatCapForAct` is deleted. On a full seat the receipt is `replace`: the first tap
     names the piece that would be lost (*Lose Sword?*) and the second replaces it, on both the
     ledger and the counter. Leave it stays the decline. A save holding more keeps each seat's first
     item. Enemies are held to the same one, so `ENEMY_GEAR_BY_ACT` is 0/0/0/1/1 (Act 4 was 2).
     Treasure, the Camp's Gear door and the Hoard's two of four still pay what they did, so most
     offers after Act 1 are a replace.
   - **Supply FRONT-LOADED (2026-12-01, per user direction).** Six seats fill by the end of Act 2,
     then supply thins so a late offer is a replace-or-decline. Through `ITEM_RICH_ACTS` = 2 every
     reward row holds a Treasure and the Camp's Mend door carries an item; from Act 3 a Treasure is
     only weighted (78) and the Mend door is a plain Mend, so the Camp's item is a choice against the
     heal. **The Hoard takes one of three** every act (`HOARD_TAKE`; it was two of four). Ceiling, a
     player taking every item: 4 an act in Acts 1–2, about 2 in Acts 3–4. Measured (sim, 300 runs,
     chart pilot, random walk): items 1.1 / 1.7 / 1.3 / 1.0 by act, full clear 0% before and after —
     every death still at a hero fight, so supply is not the wall. No fault.
4. **The catalog, re-authored.** Actives by rarity on §4's table, every one a `MoveDefinition` on
   the shared vocabulary, plus the reactive exceptions. The stat sticks and charms are deleted.
   - **IN (2026-12-01).** 60 items (`data/itemCatalog.ts`): 56 actives off one table
     (`data/itemMoves.ts`, `ACTIVE_ITEM_ROWS`), four a type for the fourteen, a Common, a Rare, an
     Epic and a Legendary or a Mythic (seven of each), plus the four reactive items, Heart Locket,
     Moon Locket, Undying Ember and Phoenix Plume, with their stats taken off. No item grants a
     stat or a Force. Power and charge are §4's table, a spread hit +15 / +20 charge; a support
     item (heal, Shield, Renew, a field, a stage, Mana) is priced by the move it reuses at its
     rarity's charge. Speed is the sprite's: a knife 100, boots 110, a maul 35, a shield 30. Ice
     Shard alone carries priority +1. The moves are in no pool, never a Motley face nor an event's.
   - **An item hits with the stat its sprite does** (2026-12-01, per user direction, replacing a
     shipped rule that followed the holder's higher stat): a dagger, sword, spear, bow, axe, boots,
     leathers, shield or plate with Attack; a wand, staff, orb, tome, ring, robe or crest with
     Intelligence (`CATEGORY_BY_KIND`, `data/itemMoves.ts`). Whoever holds it, an item's hit is the
     sprite's — so a caster's sword is a weak sword, and the pick is part of reading the item.
     **Every type holds a hit of each** (same day, per user direction; `test/equipment` pins it):
     five types had one side only, so one item each changed sprite — the Maelstrom Orb (Water,
     Mythic), Tremor Totem (Stone, Epic), Magnet Core (Iron, Epic) and Blood Moon Idol's Blood Moon
     Rite (Beast, Mythic) hit with Intelligence, the Spellblade (Arcane, Epic) with Attack.
   - **The fight's fourth key** (reshaped 2026-12-01, per user direction): a coin like Back,
     Switch and Rest, the item's silhouette ringed by its meter, a pie of its rarity; full, gold,
     bobbing, *Ready*; used this round, *Using*. A press swaps the hero's moves for the item's: its
     move as a move row (the item's coin where the Mana gem sits, its Speed beside the name, *40/90*
     while it charges) over a panel of the item itself, its art, a wide meter and its Speed. Full,
     pressing the row aims it and the moves come back; Back closes it. The dossier is the move's,
     under the item's name, on a card of its own. Off the field an item reads as that same move row
     and one line on what fills it (`ItemMoveRow`, `ActiveItemFace`). When it fires, the beat
     leads with the item's art, the hero a badge on it, *Cinder's Flame Brand* over the move.
   - **Not done:** the Forge and the enchant variants do not reach the new catalog;
     the old family ladder stays in the lookup for old saves and the patrons. Supply is still
     phase 3's. Measured in a browser fight: a Rare (80) Searing Cut on a level-10 Cinder took 148 of
     a level-10 Fang's 200, so the table is worth a first look in play.
5. **Enemies.** The Guardians' and the Herald's items, and the AI rule.
   - **IN (2026-12-01).** `ENEMY_GEAR_BY_ACT` and the Elite's extra piece are deleted: no
     hero-pool enemy, escort, Warden or finale spawn holds an item. The Guardian's champion holds one
     from Act 2 and the Herald one (`championLoadoutFor`, `run/difficulty.ts`), on its node's
     rarity curve, an active only, fitted to its holder: a type it fields and a hit on the stat it
     swings with (`itemFitsHero` now reads the item's move). The AI fires a full item the round it
     fills (`pickAiItemAction`, `run/ai.ts`), aimed as it aims a move; a heal waits for an ally
     under half HP and an item that would do nothing waits too. The planned item is on the order
     track from the command phase, its own step, and danger sense reads it like a move.
   - **Shipped on precedent, FLAGGED:** **the Herald's item is of a type its company fields.** It is
     mono-Ancient and no item is Ancient, so it borrows from the lands it walked through. A Guardian
     champion's item is a type of its own (its mortal half).
   - **The sim fires items on both sides by the same rule**, and the report counts them (`items
     fired`). Its item policy valued an item by stats alone, so its players left every active
     behind; it now values the move. Measured (200 runs, chart pilot, against the commit before):
     full clear 0% both, Acts 2 / 3 / 4 cleared 43.6 / 26.4 / 10.5% against 32.7 / 20.4 / 9.1%, the
     player firing 0.54 items a fight and the enemy 0.05. The 0% predates this phase: it is the
     catalog losing its stats with supply not yet re-tuned (phase 3). Patrons still hand out the old
     stat family items (§5). In the browser an enemy Common (Wolf Fang, 60) took 107 of a level-10
     Riptide's 210.
6. **Measure, then play.** A sim pass for faults (stranded charge, an item never firing, the
   printed charge against the read one), directional only. Then a playtest.
