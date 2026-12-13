# Item triggers: every item fires on its own

DECIDED in shape 2026-12-09, per user direction, after the full run in `docs/playtest-2026-12-09b.md`.
Phases 1–4 are built (§7); phase 5 is measuring by play. Every number below is first-pass.

It replaces the tap of `docs/active-items.md` and the single fill source of `docs/item-charge.md`.

## 1. The decision

- **No item is used by hand.** An item has a **trigger**, a **count** and a **payoff**.
  - Each time its holder does the trigger, the meter fills a step.
  - When the meter is full, the payoff fires on its own, right after the action that filled it.
  - The meter then empties and starts again.
- **The payoff aims at what the trigger touched:** the foe that was hit, the partner that was buffed,
  the hero that was healed. A payoff with nothing to aim at picks the way a move's random target does.
  **A payoff with no one standing to take it holds full and fires next round** (2026-12-10, per user
  direction): the tutorial's Ember Knife fired into an empty field after the hit that filled it
  cleared the wave, spending the fill for nothing. Foes only arrive at a round's end, so next round
  is the first chance.
- **Firing is a beat of its own:** the item's sticker pops off the card, its name is called, then its
  move lands. This is Pokémon's berry pop, and the reason for the change: the player sees what the item
  did.
- **The meter starts empty every fight**, as it does today.
- **Deleted:**
  - the Item key and its Ready state;
  - an item's Speed and its own place in the turn order;
  - the bonus action;
  - the item's turn-order chip.

  Per user direction these were all too confusing, so losing them is a gain.

**Why:** in the 12-09 run the only in-fight decision an item gave was "tap it when it says Ready", which
is not a decision. The real decision is who holds the item, and today that screen hides whether the
holder can make use of it.

## 2. The triggers

A trigger is a passive's trigger condition (`PassiveHook` plus `PassiveTriggerCondition`, already in
the engine), read for the holder and counted. Most triggers are the Class verbs
(`docs/evolution-classes.md` §2), so an item and an Evolution can point a hero the same way.

| Trigger | Hook it reads | First-pass count |
|---|---|---|
| Spends Mana | `MoveUsed`, by cost | 40 Mana |
| Lands a physical hit | `DamageDealt`, source self, physical | 2 |
| Lands a magical hit | `DamageDealt`, source self, magical | 2 |
| Hits both foes with one move | `MoveUsed`, spread | 1 |
| Applies Burn / Poison / Bleed | `StatusApplied`, source self | 2 |
| Lowers a foe's stat | `StatChanged`, negative, on a foe | 2 |
| Raises the partner's stat | `StatChanged`, positive, on the ally | 1 |
| Applies Renew, or heals | `StatusApplied` Renew / `Healed` | 2 |
| Shields or taunts | `StatusApplied` Shield / Provoke | 1 |
| Takes a hit | `DamageDealt`, target self | 2 |
| Switches in | `SwitchedIn` | 1 |
| Lands a finishing blow | `DamageDealt`, `finishingBlow` | 1 |

"Takes a hit" is for tanks and supports, who spend little Mana and were the holders the expensive
items went dead on.

**The lockets already work this way** (Heart Locket, Moon Locket, Undying Ember, Phoenix Plume): a
trigger and a payoff, once a fight. They fold in as items with a count of 1 and a once-a-fight limit.

## 3. Fit is shown (agreed)

A trigger the holder cannot do makes the item dead. The screen that hands an item to a hero lights
every hero whose kit can fill it and dims the rest, without words (the quiet-mark rule). This is
derived from the kit: does any move the hero knows match the trigger? Example: an "applies Burn" item
dims every hero with no Burn move.

**The object decides the stat, and fit is the player's job** (per user direction): a sword hits with
Attack and a staff with Intelligence, whoever holds it. A sword firing off Intelligence makes no sense,
and pairing the right object with the right hero is where careful roster building comes in. So the
fit mark reads the stat as well as the trigger: a sword lights for a hero who swings with Attack, and
dims for one who doesn't.

A hero swapped into a seat inherits the seat's item. If the newcomer can't fill it, the seat
shows the same dim mark (built 2026-12-09).

## 4. Rarity is cut (per user direction)

Rarity no longer means anything: an item has no stats, and the 12-09 run showed a higher charge only
made an item fire less. **Common to Mythic is deleted.** What survives is the one thing rarity did
well: **stronger payoffs come later in the run.**

- **An item has a tier, as a move does: Early, Mid or Late.** The tier sets its payoff's power and the
  chapters it can appear in. First pass: Early from Chapter 1, Mid from Chapter 3, Late from Chapter 4.
- **Faucets pay the chapter's tier, never ahead of it.** The Hoard after a Guardian pays the chapter's
  best tier, not "Legendary and Mythic". **No Mythic from the Chapter 1 Guardian**, per user direction.
- **A Late item is a bigger payoff, never a longer wait.** The count is set by the trigger, not the
  tier.

**What this reverses:**
- CLAUDE.md's "Item rarity is a point budget" (already hollow, since items have no stats).
- `RARITY_WEIGHTS_BY_TIER`, `ACT_RARITY_WINDOW` and `ITEM_CHARGE`.
- The rarity plate under the item sticker. **Open:** a plain plate for everything, or a tier plate
  (two or three colours). Build a comparison page.

## 5. Repeated use is allowed (per user direction)

An item may fire many times a fight. A Renew healer with a "two Renews" item fires it every other
round. The brake is the payoff's size, weighed by how often it fires: **price every item over 3, 5 and
8 rounds of its likeliest holder doing its trigger every round**, never on one firing.
- A count of 1 on a trigger that happens every round is a passive in all but name, so it gets a small
  payoff.
- A count of 2 or 3 earns a payoff the size of a move.

**Open:** does "a passive affects each hero at most once a round" cover an item's payoff? The
recommendation is **yes**, since that is the existing ceiling and it stops two items chaining on one
target.

## 6. Questions this raises

- **Typed** (per user direction). Every item has an element, is offered only while a held hero fields
  it, and triggers off its type's own verbs.
- **A payoff never fills a meter**, its own or another item's, so items cannot chain.
- **The first draft is `docs/item-catalog.md`:** 56 items, four a type.
- **Enemies.** Most hold none. The Herald's one item would now fire on its own, which is simpler for
  the AI too.
- **The catalog starts over** (per user direction). The current items are not re-fitted with
  triggers. A new catalog is authored to these rules from the trigger list outward: each item is an
  object (which fixes its stat), a trigger, a count, a tier and a payoff priced under repeated use. Old
  names and sprites may be reused where they fit, as art, not as a starting point.

## 7. Phases

1. **The engine — IN (2026-12-09).** `ActiveItem.trigger` (`ItemTrigger`: a passive's hook and
   condition, a count, and `stepsFrom`, `bySelf`, `statusIds`, `spread`), read by
   `engine/combat/itemTriggers.ts` against each action's events; a full meter queues an `ItemPayoff`
   that resolves next, free, as `ItemFired`. The triggers of §2 are named constructors in
   `data/itemTriggers.ts`. The Item key, the item panel, item Speed, the bonus action, the AI's item
   pick and the item's turn-order entry are deleted. Until phase 3, every current item fills on
   `spendsMana(its old charge)`, so the catalog plays as before but fires itself. Calls made, to
   review:
   - **Once a round reads per ITEM:** an item fires at most once a round. A meter filled again that
     round holds full and fires after the next round's first action. The per-hero passive rule
     (§5) is not applied to payoffs.
   - **Counting is per event**, so per target: a spread Burn is two Burns (item-catalog.md's
     assumption).
   - **Only actions count.** A forced switch-in after a knockout, a DoT tick and anything at the
     round's end fill nothing, so "switches in" counts voluntary switches only.
   - **Aim:** the last thing the filling events touched, if the payoff can reach it; else the
     payoff's single target is drawn at random. A Mana trigger aims at the move's declared target.
   - A holder benched or knocked out keeps its item full and fires nothing.
2. **The view — IN (2026-12-09).** On `ItemFired` the holder's sticker jumps off its figure and
   flashes while the banner calls the item (an enemy's, hidden the rest of the fight, shows for its
   beat); the beat holds at least `ITEM_POP_MS` = 700 at every auto-play speed. A meter that counts
   steps is drawn a segment a step (up to eight), a Mana meter as one arc, and the step that fills
   it lights in the beat of the action that filled it. Fit (`run/itemFit.ts activeItemFits`): the
   kit has a move that can do the trigger, AND a hitting payoff swings with a hand the kit swings;
   on the who-screen an unfit hero's face greys and its row sinks, and on the Roster a seat's
   sticker greys when its hero can't fill it (§3's open question, answered that way). Item copy
   names the trigger (`triggerPhrase`: "fires on its own once the hero lands 3 physical hits").
   **Off the field an item is one line, keyword → payoff** (2026-12-13, per user direction): a dark
   trigger pill (glyph, a word or two, ×count — *Hit ×2*, *Spend 50 Mana*, *Conduct*), an arrow, then
   the move row (`ItemTriggerBadge.tsx`); a locket reads its passive the same way (*Below ½ HP → +20%
   HP · Once*). A tap on a keyword opens a bubble with the rule in full, and the card under it never hears the tap.
3. **A new catalog — IN (2026-12-09, per user direction: "continue with phases until finish").**
   The 56 items of `docs/item-catalog.md`, as drafted (`data/itemMoves.ts` rows, `data/itemCatalog.ts`).
   Two trigger constructors joined: `burnsItself` (Coolant Flask) and `foeFalls` (Grave Scythe, any foe
   falling, by anyone). Calls made, to review:
   - **The lockets stay passives.** Heart Locket (Light, Early), Moon Locket (Arcane, Early) and
     Phoenix Plume (Fire, Late) are typed and tiered but still fire off their passive once a fight, with
     no meter and no pop. Undying Ember is cut.
   - **"Heals itself a quarter"** is a heal of power 50 on the heal formula (no move heals by a share
     of max HP). Coolant Flask's cleanse strips every harmful status, not only the Burn.
   - **A payoff for "the partner"** with no ally touched goes to the holder's partner, never back to
     the holder.
   - **Not every type has a hit for both hands** as drafted: Arcane and Spirit have no Attack hit,
     Iron, Beast and Stone no Intelligence hit. Every type keeps a charm. A test pins the gaps.
   - **Enemies take only an item their kit can fill**, else go bare (`rollFittingGear` reads the kit).
   - **A status that cannot land twice on one foe fills in one** (Bleed, Conduct, Freeze, Daze,
     Haunt): a second application on a foe still holding it emits nothing, so the drafted "×2" on Night
     Knife, Hunter's Bow, Spark Wand, Tesla Coil and Winter's Crown almost never filled (sim: 0.01–0.05
     firings a fight). A test pins the rule.
   - Item stickers borrow an old item's sprite where one fits (`equipmentArt.ts BORROWED_ART`), else
     their object's sprite in their element.
4. **Rarity out, tiers in — IN (same day).** `EquipmentDefinition.tier`; every faucet rolls
   `tierWeightsFor(chapter)`: Early only in Chapters 1–2, Early 1 : Mid 2 in Chapter 3, 1 : 2 : 2 in
   Chapter 4, Mid 1 : Late 2 in Chapter 5. The Hoard pays the chapter's best tier only (Early after
   the first two Guardians, Mid after the third, Late after that); the Shop prices 2 / 4 / 6 Pages.
   **The plate is a tier plate** (§4's open question, answered the cheap way): Early, Mid and Late
   draw in the old Common, Epic and Legendary colours, and every card reads the tier's name. The old
   family ladder (the Forge, the Trials' Mythics) keeps its rarities.
5. **Measured by playing.** Use a sim only to find items that never fire or fire every action.
   **First pass (2026-12-09):** [playtest-2026-12-09c](playtest-2026-12-09c.md) played seven fights,
   and the sim found the five status items that never filled (fixed); the run was finished on
   2026-12-10, the Last Page included. Coolant Flask refunding Backfire's cost every cast **stays, per
   user direction (2026-12-10)**. Open from play: a greyed hero isn't told which hand failed, and
   Rail Cannon and Juggernaut Plate rarely fill before a fight ends.
