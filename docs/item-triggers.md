# Item triggers: every item fires on its own

DECIDED in shape 2026-12-09, per user direction, after the full run in `docs/playtest-2026-12-09b.md`.
Nothing is built. Every number below is first-pass.

It replaces the tap of `docs/active-items.md` and the single fill source of `docs/item-charge.md`.

## 1. The decision

- **No item is used by hand.** An item has a **trigger**, a **count** and a **payoff**.
  - Each time its holder does the trigger, the meter fills a step.
  - When the meter is full, the payoff fires on its own, right after the action that filled it.
  - The meter then empties and starts again.
- **The payoff aims at what the trigger touched:** the foe that was hit, the partner that was buffed,
  the hero that was healed. A payoff with nothing to aim at picks the way a move's random target does.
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

**Open:** a hero swapped into a seat inherits the seat's item. If the newcomer can't fill it, the seat
shows the same dim mark.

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

- **Typed or not.** Today every item has an element and is offered only while a held hero fields that
  type. With a trigger and a stat to fit already, a third gate may be too many. **Open:** should some
  or all items be untyped?
- **How many items.** **Open.** Today there are 56 actives, four a type, plus four lockets.
- **Enemies.** Most hold none. The Herald's one item would now fire on its own, which is simpler for
  the AI too.
- **The catalog starts over** (per user direction). The current items are not re-fitted with
  triggers. A new catalog is authored to these rules from the trigger list outward: each item is an
  object (which fixes its stat), a trigger, a count, a tier and a payoff priced under repeated use. Old
  names and sprites may be reused where they fit, as art, not as a starting point.

## 7. Phases

1. **The engine:** `EquipmentDefinition.trigger` (a hook, a condition and a count), a meter that counts
   steps, the payoff resolved after the action that filled it, an `ItemFired` event, and the
   once-a-round rule. Delete the Item key, Speed and the bonus action.
2. **The view:** the pop beat on `ItemFired`, the meter drawn in steps, fit lit on the hand-over
   screens.
3. **A new catalog, authored from scratch:** a table to review before any of it goes in, with the
   four lockets folded in as count-1 items.
4. **Rarity out, tiers in:** the faucets paying the chapter's tier, the plates redrawn.
5. **Measured by playing.** Use a sim only to find items that never fire or fire every action.
