# The item catalog, first draft

Drafted 2026-12-09 to `docs/item-triggers.md` and BUILT as drafted the same day (its §7 phase 3 lists
the calls made). Nothing here is priced by play yet.

## The rules it is written to

- **Typed** (per user direction): every item has an element. It is offered only while a held hero
  fields that type, and its payoff takes the element (and STAB on a holder of that type).
- **The object decides the stat** (per user direction).
  - A **blade** (dagger, sword, spear, greataxe, bow, boots) hits with Attack.
  - A **focus** (wand, staff, orb, tome, crest) hits with Intelligence.
  - A **charm** (ring, locket, shield, plate, idol) deals no damage, so it fits on its trigger alone.
- **Four a type, 56 in all:** two Early, one Mid, one Late. Across a type's four there is a blade, a
  focus and a charm, so each type has something for an Attack hero, an Intelligence hero and a
  support.
- **Triggers come from the type's own verbs:** Fire Burns, Nature Poisons and Renews, Mind lowers
  Wisdom, Beast Bleeds. An item mostly fits the heroes of its own type, which is the point of typing it.
- **Payoff size, first pass:** a damaging payoff is 60 / 80 / 110 power at Early / Mid / Late for a
  count of 2. A count of 1 on a trigger that happens most rounds pays about half. A spread payoff pays
  about two-thirds of a single hit.
- **Three of the four lockets join their types.** Heart Locket goes to Light, Moon Locket to Arcane and
  Phoenix Plume to Fire, each once a fight. Undying Ember is cut, because Phoenix Plume already does its
  job.

"×2" means the trigger must happen twice to fill the meter. A **payoff never fills a meter**, its own
or another item's, so an item that Renews cannot set off a "Renew ×2" item.

## The table

| Type | Item | Object | Tier | Trigger | Payoff |
|---|---|---|---|---|---|
| Fire | Ember Knife | dagger · ATK | Early | lands a physical hit ×2 | Cinder Slash 60, Burns |
| Fire | Tinder Wand | wand · INT | Early | Burns a foe ×2 | Flare 60 at the Burning foe |
| Fire | Ashen Brazier | orb · INT | Mid | hits both foes ×1 | Firestorm 50 to both, Burn 30% |
| Fire | Phoenix Plume | charm | Late | is knocked out, once a fight | stands back up at 40% HP |
| Water | Tide Ring | charm | Early | heals an ally ×2 | Renew on both allies |
| Water | Coral Spear | spear · ATK | Early | lands a physical hit ×2 | Riptide 60, Speed ▼ |
| Water | Tidecaller Staff | staff · INT | Mid | spends 60 Mana | Tidal Surge 55 to both |
| Water | Abyssal Pearl | charm | Late | takes a hit ×3 | Shield 60 on itself |
| Frost | Rime Dagger | dagger · ATK | Early | lands a physical hit ×2 | Frostbite 60, Speed ▼ |
| Frost | Snowglobe | orb · INT | Early | Freezes a foe ×1 | Shatter 60 at the Frozen foe |
| Frost | Glacier Plate | charm | Mid | takes a hit ×2 | Ice Shell 50 on itself |
| Frost | Winter's Crown | crest · INT | Late | Freezes a foe ×2 | Absolute 110 at it |
| Storm | Spark Wand | wand · INT | Early | Conducts a foe ×2 | Static Snap 60 at it |
| Storm | Gale Boots | boots · ATK | Early | switches in ×1 | Tailwind: partner Speed ▲ |
| Storm | Thunder Spear | spear · ATK | Mid | lands a physical hit ×2 | Bolt Thrust 80, Conducts |
| Storm | Sky Hammer | greataxe · ATK | Late | lands a physical hit ×3 | Skybreaker 120 |
| Stone | Pebble Sling | bow · ATK | Early | hits both foes ×1 | Rockslide 40 to both |
| Stone | Bedrock Buckler | charm | Early | Shields or taunts ×1 | Shield 25 on the partner |
| Stone | Quarry Maul | greataxe · ATK | Mid | takes a hit ×2 | Rebound 80 at the attacker |
| Stone | Mountain Heart | charm | Late | raises its Defense ×2 | Shield 60 on both allies |
| Nature | Thornwhip | spear · ATK | Early | Poisons a foe ×2 | Thornlash 60, Poisons |
| Nature | Seed Pouch | charm | Early | applies Renew ×2 | Bloom: heals the partner 40 |
| Nature | Verdant Staff | staff · INT | Mid | heals an ally ×2 | Verdant Lash 80 at a foe |
| Nature | Worldroot | charm | Late | applies Renew ×3 | sets Verdant Earth, Renew on both allies |
| Light | Dawn Blade | sword · ATK | Early | lands a physical hit ×2 | Radiant Cut 60, Daze 30% |
| Light | Heart Locket | charm | Early | falls under half HP, once a fight | heals a fifth |
| Light | Halo Staff | staff · INT | Mid | Dazes a foe ×1 | Sunlance 80 at it |
| Light | Sunfire Crown | crest · INT | Late | heals an ally ×3 | Solar Flare 75 to both |
| Shadow | Night Knife | dagger · ATK | Early | makes a foe Bleed ×2 | Cutthroat 60 at the Bleeding foe |
| Shadow | Hex Doll | charm | Early | lowers a foe's stat ×2 | that foe's Defense ▼▼ |
| Shadow | Umbral Orb | orb · INT | Mid | lands a magical hit ×2 | Umbral Beam 80, Poisons |
| Shadow | Eclipse Blade | sword · ATK | Late | lands a finishing blow ×1 | Eclipse 110 at the other foe |
| Arcane | Mana Prism | orb · INT | Early | spends 50 Mana | Arcane Bolt 60 |
| Arcane | Moon Locket | charm | Early | falls under a quarter Mana, once a fight | regains 40% Mana |
| Arcane | Runed Tome | tome · INT | Mid | raises its Intelligence ×1 | Arc Pulse 55 to both |
| Arcane | Archon's Staff | staff · INT | Late | spends 100 Mana | Archon Blast 120 |
| Mind | Focus Ring | wand · INT | Early | lowers a foe's Wisdom ×2 | Psyshock 60 at it |
| Mind | Mesmer Pendulum | charm | Early | lowers a foe's stat ×1 | Dazes that foe |
| Mind | Psi Blade | sword · ATK | Mid | lands a physical hit ×2 | Mind Cleave 80, Wisdom ▼ |
| Mind | Crown of Thought | crest · INT | Late | lands a magical hit ×3 | Psychokinesis 120 |
| Spirit | Ghost Lantern | orb · INT | Early | Haunts a foe ×1 | Lantern Light 60 at it |
| Spirit | Spirit Bell | charm | Early | switches in ×1 | partner Speed ▲ |
| Spirit | Grave Scythe | greataxe · ATK | Mid | a foe is knocked out ×1 | Reap: heals itself a quarter |
| Spirit | Wraith Veil | charm | Late | takes a hit ×3 | Barrier on itself |
| Iron | Iron Gauntlet | greataxe · ATK | Early | raises its Attack ×1 | Iron Fist 60 |
| Iron | Kite Shield | charm | Early | takes a hit ×2 | Shield 30 on itself |
| Iron | Rending Axe | greataxe · ATK | Mid | lowers a foe's Defense ×1 | Rend 80 at it |
| Iron | Juggernaut Plate | charm | Late | raises its Defense ×2 | Attack ▲▲ |
| Mech | Cog Wrench | sword · ATK | Early | hits both foes ×1 | Cog Spin 40 to both |
| Mech | Coolant Flask | charm | Early | Burns itself ×1 | puts out its own Burn, heals 30 |
| Mech | Tesla Coil | orb · INT | Mid | Conducts a foe ×2 | Overload 80 at it |
| Mech | Rail Cannon | bow · ATK | Late | spends 80 Mana | Railgun 120 |
| Beast | Wolf Fang | dagger · ATK | Early | lands a physical hit ×2 | Fang 60, Bleeds |
| Beast | War Drum | charm | Early | raises its Attack ×1 | partner Attack ▲ |
| Beast | Hunter's Bow | bow · ATK | Mid | makes a foe Bleed ×2 | Piercing Shot 80 at it |
| Beast | Blood Moon Idol | charm | Late | lands a finishing blow ×1 | sets Blood Moon, heals itself a quarter |

## What to look at first

- **The every-round trap.** "Hits both foes ×1", "switches in ×1" and "raises its Attack ×1" fire
  whenever a hero does its favourite thing. They are priced as passives, at about half size. Watch
  Pebble Sling and Cog Wrench on a spread hero over eight rounds.
- **Thin fits.** Psi Blade (Mind has two physical moves) and the Arcane blades (none) are deliberate:
  they suit a few off-stat heroes and a grafted one. If that reads as dead, replace them.
- **Mana-spent items** (Tidecaller Staff, Mana Prism, Archon's Staff, Rail Cannon) are the ones
  today's rules already use, so they can be compared against the last run.
- **Per action or per target.** A spread Burn lands two Burns. Does it fill "Burns a foe ×2" in one
  move? The draft assumes **per target**. That makes spread setters fill fast, which suits the
  Blaster Class.
- **Names and sprites** are reused where an old item fit (Ember Knife, Spark Wand, Wolf Fang, Sky
  Hammer, Archon's Staff, Psi Blade). The payoff move names are placeholders.
