// Non-recruitable AUTHORED enemies: the twelve Guardian champions and the Endbringer. Same shape as
// HeroDefinition but a separate pool from heroes.ts, which is what lets isRecruitable exclude it —
// a KO'd champion never produces a Recruit Contract offer.
//
// The mob layer is not here. Every basic and leader the Locations used to author went with the
// factions (docs/titanspawn-overhaul.md §7); what a `fight`, `battle` or Guardian escort draws now
// is a Titanspawn (data/titanspawn.ts), by the Location's `spawnTypes` and the act's tier.

import type { GrowthStatKey, HeroDefinition } from '../engine/content';
import type { HeroLookup } from '../engine/state';
import { HERALDS_STANDARD_ID, LAID_BARE_ID, WRITES_AGAIN_ID, WRITES_THE_LINE_ID } from './passives';
import type { GrowthGrade } from '../run/growth';

/**
 * A champion is FRONT-LOADED: authored at full strength, so its level buys it little
 * (docs/enemy-levels.md §5). E across the board — a hero line sums to 28, this to 7 — and the
 * same for the Endbringer. Measured: on hero grades the Act 2 Guardian fell to 67% cleared.
 */
export const CHAMPION_GRADES: Record<GrowthStatKey, GrowthGrade> = {
  hp: 'E', attack: 'E', defense: 'E', intelligence: 'E', wisdom: 'E', speed: 'E', manaPool: 'E',
};

export const enemies: Record<string, HeroDefinition> = {
  // Wild's Edge's Guardian reinforcement (the Goblin Lord until 2026-09-16, renamed with its
  // figure, per user direction): held on the enemy bench so
  // the fight's first KO brings it in (enemyGen.ts `appendFinalEnemy`, locations.ts `guardianFinalEnemyId`).
  // Never drawn by any generator.
  // Redistributed 2026-09-02, per user direction: -15 Attack and -10 Intelligence into +25 HP,
  // total untouched. He walks on after a KO with the fight already going the player's way, so
  // his job is to take that back over several rounds rather than to two-shot whoever is left.
  // The same trade again 2026-09-15, per user direction: -10 Attack into +20 HP. With gear
  // absorbed and Act 1 two levels lighter he was still the act's wall at 77% and killing two
  // heroes a fight; Attack is the term his whole kit swings with, and HP is what the trade buys
  // (Guardian 77 -> 82%, Act 1 58 -> 62%). A shift into Mana measured WORSE — the pool feeds
  // Archon Blast — and MP Regen barely moved it; Attack is the dial.
  // 2026-09-30, per user direction: -60 HP into +30 Speed (an enemy line pays HP at half). With
  // one escort he leads from round one, and at 450 HP he was still the run's longest boss (8.8
  // rounds against 5-6) — never a threat, only a chore. Now he moves before most of the roster,
  // and dies sooner. The same day: -15 Defense into +15 Attack, and -10 Wisdom taken out
  // outright — 540, the one champion under the line, because Act 1 is always his fight.
  manticore: {
    id: 'manticore',
    name: 'Manticore',
    types: ['Nature'],
    // 540 — the other champions' 550 less the Wisdom taken out 2026-09-30. What still makes this
    // the run's lightest Guardian is the escorts (Act 1 fields Early spawn at 200) and a Beast
    // kit that has to set Bleed up with Claw before Maul pays out, rather than the spread damage
    // that was killing a hero per round (docs/run-loop.md).
    baseStats: { hp: 780, attack: 70, defense: 60, intelligence: 60, wisdom: 50, speed: 105, manaPool: 105, mpRegen: 20 },
    moveIds: ['reedSlice', 'maul', 'enfeeble', 'archonBlast'],
    growthGrades: CHAMPION_GRADES,
  },

  // The Blighted Shrine's Guardian reinforcement, and the Manticore's opposite number: the
  // same 550 total, a magical line where his is physical.
  //
  // EVERY champion is 550 as of 2026-09-06 (was 700 for these five). They are flat numbers meeting
  // a player who grows all run, so a champion authored for "Act 2 or later" is a wall in Act 2 and
  // a speed bump in Act 5 — measured, the Act 2 Guardian won 3-10% of the time against the Act 3
  // one's 30-67%. What separates one act's Guardian from another's is now the escorts beside it
  // (the act's tier of spawn, docs/run-loop.md "The Guardian's escorts") and the act curve on top.
  yugzulach: {
    id: 'yugzulach',
    name: 'Yugzulach',
    types: ['Shadow'],
    baseStats: { hp: 660, attack: 70, defense: 85, intelligence: 85, wisdom: 75, speed: 70, manaPool: 140, mpRegen: 20 },
    moveIds: ['longDrink', 'forgottenCurse', 'duskBlade', 'eclipse'],
    growthGrades: CHAMPION_GRADES,
  },

  // The Forbidden Forest's Guardian reinforcement: the apex of the Renew engine. Overgrowth is
  // Renew 100 on itself, which is ~200 HP healed over the following rounds AND +100 Attack under
  // Verdant Earth AND the switch that turns Branch Slam's 80 base power into 160. Three payouts
  // off one turn is the most any single action in the game does, and Speed 30 — the slowest
  // champion by 20 — is the price: it sets up in front of you, in the open, while you hit it.
  //
  // It sits INSIDE its Location's types (Yugzulach's shape), so the answer that beat the act's
  // spawn still beats the boss. Renew 100 stacking on top of 205 HP is the figure in here most
  // likely to move in a balance pass — it is a first-pass number, not a decision.
  elderBough: {
    id: 'elderBough',
    name: 'Elder Bough',
    types: ['Nature'],
    baseStats: { hp: 820, attack: 85, defense: 90, intelligence: 75, wisdom: 65, speed: 30, manaPool: 150, mpRegen: 20 },
    moveIds: ['wardingSigil', 'abide', 'branchSlam', 'forceOfNature'],
    growthGrades: CHAMPION_GRADES,
  },

  // The Molten Foundry's Guardian reinforcement (the Lava Beast until 2026-09-16, renamed with its
  // figure). It lights its own Scorched Land and then feeds
  // a Burn stack that cannot fall off, 10 a cast on both heroes, while Immolate triples off the
  // stack it just built. Every move is cheap on a 150 pool, so it acts every round and never
  // Rests — a Guardian that grinds rather than one that lands one enormous turn.
  //
  // It deliberately does NOT carry Volcanic Surge, and that is a finding rather than a taste
  // call: the self-inflicted Burn 30 does not decay on the boss's own field either, so a
  // second cast puts 60 a round on a 210 HP body and the fight becomes "outlast its suicide".
  // Measured at 265 -> 190 in two rounds WITH the decay still on, before the 550 pass.
  //
  // Every champion's HP is doubled where its old Ancient half halved every hit (docs/doodles.md §4),
  // so Water's 2x lands here as 1x did, and the answer that carried the act runs out at the Guardian.
  dragon: {
    id: 'dragon',
    name: 'Dragon',
    types: ['Fire'],
    baseStats: { hp: 840, attack: 85, defense: 80, intelligence: 80, wisdom: 60, speed: 35, manaPool: 150, mpRegen: 20 },
    moveIds: ['weightOfAges', 'spreadingBlaze', 'immolate', 'firebrand'],
    growthGrades: CHAMPION_GRADES,
  },

  // The Necropolis's Guardian reinforcement, and the apex of both halves: it Haunts with
  // Poltergeist so the player's damage stops being aimed, and then Vengeance triples once it
  // drops under 25%. 155 HP is the LOWEST of the five champions on purpose — the window is
  // ~39 HP wide, roughly one player turn, and the whole fight is the question of whether that
  // turn kills it or hands it a 180-power swing. The stats that would have been HP are in
  // Attack and Intelligence instead.
  //
  // It does not carry Last Rites, for the reason the Dragon does not carry Volcanic
  // Surge: bp120 that drops the user to 1 HP is a self-destruct dressed as a finisher, and a
  // boss that ends itself makes turtling the answer. Vengeance is the opposite trade — it
  // punishes a sloppy finish instead of performing one.
  skeletonKing: {
    id: 'skeletonKing',
    name: 'Skeleton King',
    types: ['Spirit'],
    baseStats: { hp: 620, attack: 85, defense: 90, intelligence: 90, wisdom: 80, speed: 50, manaPool: 150, mpRegen: 20 },
    moveIds: ['runicBlast', 'poltergeist', 'wailingFlight', 'vengeance'],
    growthGrades: CHAMPION_GRADES,
  },

  // The Storm Coast's Guardian reinforcement (the Leviathan until 2026-09-16, renamed with its
  // figure, so the name says so). 550, matching every other champion.
  kraken: {
    id: 'kraken',
    name: 'Kraken',
    types: ['Water'],
    baseStats: { hp: 700, attack: 75, defense: 80, intelligence: 95, wisdom: 80, speed: 45, manaPool: 150, mpRegen: 20 },
    moveIds: ['aquaSlice', 'maelstrom', 'archonBlast', 'tsunami'],
    growthGrades: CHAMPION_GRADES,
  },

  // The Holy Sanctum's Guardian reinforcement (2026-09-19) — the first bought Location's, so it
  // is met only by a run that paid for it. The Light reader pattern at boss scale: Hallow sets
  // Sanctuary and mends it, and then Smite and Sunlance each land at ×2 on hallowed ground —
  // Sanctuary is a global field, so the player's own Light hero is lifted by it too, and the
  // counterplay is a field of the player's own over it (docs/field-effects.md). Blinding Flash
  // is the pressure: a spread that Dazes. Cheap casts on a 150 pool, so it never Rests; the
  // 60 Attack is Sunlance's hand, a real physical line rather than a token one.
  seraph: {
    id: 'seraph',
    name: 'Seraph',
    types: ['Light'],
    baseStats: { hp: 680, attack: 60, defense: 80, intelligence: 95, wisdom: 90, speed: 55, manaPool: 150, mpRegen: 20 },
    moveIds: ['hallow', 'smite', 'sunlance', 'blindingFlash'],
    growthGrades: CHAMPION_GRADES,
  },

  // The Dreaming Spires' Guardian (2026-09-19). The riddle: Distort bends the moment (−20 Int on
  // one hero, and sets Stasis Field), and Hindsight then lands at ×2 under it — late, at −1
  // priority, which Speed 35 makes no worse. Psychokinesis is the lion's body, a 100-power
  // physical hand, and Disorient scrambles both heroes at once. The slowest champion but the
  // Elder Bough, and like it, it sets up in the open and dares you to break the field first.
  sphinx: {
    id: 'sphinx',
    name: 'Sphinx',
    types: ['Spirit'],
    baseStats: { hp: 720, attack: 70, defense: 80, intelligence: 95, wisdom: 90, speed: 35, manaPool: 150, mpRegen: 20 },
    moveIds: ['distort', 'hindsight', 'psychokinesis', 'disorient'],
    growthGrades: CHAMPION_GRADES,
  },

  // Runepeak's Guardian (2026-09-19). The fastest champion — 90, the fastest authored
  // hero's number, so a Speed hero still ties it and every priority bracket beats it. The kit is
  // the Rune engine: Rune Lash marks one hero, Rune Scatter marks both, and Rune Cascade arcs across
  // the pair at ×2 on anything marked; Skyfall is the dive, 90 physical off 90 Attack. Glass
  // for a Guardian (320 HP, 65 Def — the King keeps the floor) — it is meant to be caught, not outlasted.
  roc: {
    id: 'roc',
    name: 'Roc',
    types: ['Arcane'],
    baseStats: { hp: 640, attack: 90, defense: 65, intelligence: 85, wisdom: 60, speed: 90, manaPool: 150, mpRegen: 20 },
    moveIds: ['stormLash', 'ionize', 'ionCascade', 'skyfall'],
    growthGrades: CHAMPION_GRADES,
  },

  // The Frozen Reach's Guardian (2026-09-19). The Freeze engine at boss scale: Deep Chill freezes
  // one hero for 25, Permafrost both for 45, and then Cold Snap (physical, ×2 on a Frozen hero,
  // spending the mark) and Absolute Zero (120, only on a Frozen hero) are the two payoffs on
  // the two pipelines. Freeze halves Speed and a switch clears it — so the answer is the bench,
  // and the fight is whether you can afford the pivots. The heaviest body of the bought four.
  wendigo: {
    id: 'wendigo',
    name: 'Wendigo',
    types: ['Water'],
    baseStats: { hp: 800, attack: 85, defense: 85, intelligence: 80, wisdom: 60, speed: 40, manaPool: 150, mpRegen: 20 },
    moveIds: ['deepChill', 'coldSnap', 'absoluteZero', 'permafrost'],
    growthGrades: CHAMPION_GRADES,
  },

  // The Clockwork Vault's Guardian (2026-12-20). A wind-up knight: Juggernaut winds it (ATK ▲▲ DEF ▲▲,
  // SPD ▼), Onslaught climbs on every swing, Swinging Chain takes both heroes, and Overheat Sunders
  // whoever wound themselves up in reply. Strip the winding (Sunder, Cold Iron) or outlast it.
  automaton: {
    id: 'automaton',
    name: 'Automaton',
    types: ['Steel'],
    baseStats: { hp: 720, attack: 100, defense: 100, intelligence: 70, wisdom: 60, speed: 40, manaPool: 150, mpRegen: 20 },
    moveIds: ['juggernaut', 'onslaught', 'swingingChain', 'overheat'],
    growthGrades: CHAMPION_GRADES,
  },
  // The Ember Savanna's Guardian (2026-12-20). A fire lion that hits on both hands: Kindle stokes it,
  // Heat Haze wilts both heroes, Molten Lash and Backdraft spend it.
  sunmane: {
    id: 'sunmane',
    name: 'Sunmane',
    types: ['Fire'],
    baseStats: { hp: 680, attack: 100, defense: 70, intelligence: 90, wisdom: 55, speed: 65, manaPool: 150, mpRegen: 20 },
    moveIds: ['kindle', 'moltenLash', 'backdraft', 'heatHaze'],
    growthGrades: CHAMPION_GRADES,
  },

  // --- The Threshold — the Titan's Herald, what walks out when five seals are broken (docs/lore.md §7) ---
  // The finale's last combatant, and an Ink body. It enters LAST,
  // after five unsealed champions, so it is authored as the fight's ending rather than its
  // whole — an enormous, slow, magical body for something that does not need to hurry. It is
  // the Titan's HERALD, not the Titan (2026-09-16, per user direction; art/heroes/titan/herald.png).
  //
  // 900 combat stats against the champions' 700 — a step, not a different number class.
  // Magical-leaning (135 Int / 100 Atk) with one physical hand — Transfix is the standard's
  // point, so a Defense hero is not a bystander in the finale — and
  // Speed 95 for one reason: the fastest authored hero is 90, so nothing outruns it, but
  // it is still a Speed number rather than an exemption and every priority bracket still
  // beats it.
  //
  // The kit (the Ink slate, once Ancient, 2026-09-17): a Titan does not need to hit harder, it makes
  // everything else softer — Erode on both heroes, Transfix taking a turn off one every round
  // it cares to (Speed 95 lands the Daze first), Oblivion the one hit, and Raise the Standard
  // for the company behind it, since it leads Late spawn now (docs/run-loop.md "The final
  // battle"). Enfeeble came off: the slate has its own softening verb. The Standard itself is
  // the ward (docs/titan-eyes.md §10): untouchable while any of the company stands.
  endbringer: {
    id: 'endbringer',
    name: 'Endbringer',
    types: ['Ink'],
    baseStats: { hp: 1360, attack: 100, defense: 115, intelligence: 135, wisdom: 115, speed: 95, manaPool: 200, mpRegen: 25 },
    moveIds: ['raiseTheStandard', 'erode', 'transfix', 'oblivion'],
    passiveIds: [HERALDS_STANDARD_ID],
    growthGrades: CHAMPION_GRADES,
  },
};

/**
 * The finale (docs/the-last-page.md): the Inkmaster's two Hands, the whole fight. Keyed by EYE_IDS
 * (the ids are the Eyes' they replaced) and held apart from the champion pool.
 * Mono-Ink. Inkwork is their attack: faces of the line he last wrote, so their damage changes
 * type every few rounds. The Left Hand marks and strikes; the Right Hand shields and chips.
 */
/** Red Pen as they rise, the first line, and the next every third round. */
const TITAN_EYE_PASSIVES: readonly string[] = [LAID_BARE_ID, WRITES_THE_LINE_ID, WRITES_AGAIN_ID];

export const titanEyes: Record<string, HeroDefinition> = {
  leftEye: {
    id: 'leftEye',
    name: 'Left Hand',
    types: ['Ink'],
    baseStats: { hp: 2430, attack: 215, defense: 105, intelligence: 215, wisdom: 105, speed: 92, manaPool: 220, mpRegen: 28 },
    moveIds: ['inkwork', 'gaze', 'regard'],
    passiveIds: TITAN_EYE_PASSIVES,
    growthGrades: CHAMPION_GRADES,
  },
  rightEye: {
    id: 'rightEye',
    name: 'Right Hand',
    types: ['Ink'],
    baseStats: { hp: 2835, attack: 170, defense: 125, intelligence: 170, wisdom: 125, speed: 82, manaPool: 220, mpRegen: 28 },
    moveIds: ['inkwork', 'lidded'],
    passiveIds: TITAN_EYE_PASSIVES,
    growthGrades: CHAMPION_GRADES,
  },
};

/**
 * The campaign's last fight (docs/campaign.md §13): the same two Hands on a champion's scale, a little
 * over one each, since Quill stands behind them and the party is a campaign party, not a run's.
 */
export const libraryHands: Record<string, HeroDefinition> = {
  libraryLeftHand: {
    id: 'libraryLeftHand',
    name: 'Left Hand',
    types: ['Ink'],
    baseStats: { hp: 760, attack: 110, defense: 70, intelligence: 110, wisdom: 70, speed: 85, manaPool: 220, mpRegen: 28 },
    moveIds: ['inkwork', 'gaze', 'regard'],
    passiveIds: TITAN_EYE_PASSIVES,
    growthGrades: CHAMPION_GRADES,
  },
  libraryRightHand: {
    id: 'libraryRightHand',
    name: 'Right Hand',
    types: ['Ink'],
    baseStats: { hp: 920, attack: 90, defense: 85, intelligence: 90, wisdom: 85, speed: 75, manaPool: 220, mpRegen: 28 },
    moveIds: ['inkwork', 'lidded'],
    passiveIds: TITAN_EYE_PASSIVES,
    growthGrades: CHAMPION_GRADES,
  },
};

export const LIBRARY_LEFT_HAND_ID = 'libraryLeftHand';
export const LIBRARY_HAND_IDS: readonly string[] = [LIBRARY_LEFT_HAND_ID, 'libraryRightHand'];

export const LEFT_EYE_ID = 'leftEye';
export const RIGHT_EYE_ID = 'rightEye';
/** In the order the encounter fields them. */
export const EYE_IDS: readonly string[] = [LEFT_EYE_ID, RIGHT_EYE_ID];
/** A phase a pair — what the finale's generator takes (enemyGen.ts FinaleEyesOptions); one phase since §10. */
export const EYE_PHASES: readonly (readonly string[])[] = [[LEFT_EYE_ID, RIGHT_EYE_ID]];
export function isTitanEye(heroId: string): boolean {
  return EYE_IDS.includes(heroId) || LIBRARY_HAND_IDS.includes(heroId);
}

/** Pointed at by `LocationDefinition.guardianFinalEnemyId`. */
export const MANTICORE_ID = 'manticore';
export const YUGZULACH_ID = 'yugzulach';
export const KRAKEN_ID = 'kraken';
export const ELDER_BOUGH_ID = 'elderBough';
export const DRAGON_ID = 'dragon';
export const SKELETON_KING_ID = 'skeletonKing';
export const SERAPH_ID = 'seraph';
export const SPHINX_ID = 'sphinx';
export const ROC_ID = 'roc';
export const WENDIGO_ID = 'wendigo';
export const AUTOMATON_ID = 'automaton';
export const SUNMANE_ID = 'sunmane';

/** The Threshold's Herald, an Ink body (docs/doodles.md §4). */
export const ENDBRINGER_ID = 'endbringer';

/** Every Guardian champion, in no particular order — a run breaks five of them; the last four stand only in a run that bought their Location. */
export const CHAMPION_IDS: readonly string[] = [
  MANTICORE_ID,
  YUGZULACH_ID,
  KRAKEN_ID,
  ELDER_BOUGH_ID,
  DRAGON_ID,
  SKELETON_KING_ID,
  SERAPH_ID,
  SPHINX_ID,
  ROC_ID,
  WENDIGO_ID,
  AUTOMATON_ID,
  SUNMANE_ID,
];

// A champion carries NO Mark (docs/innate-passives.md §3, §8): its escorts do, and the seal keeps
// the Titan's off the Guardian itself. Measured — a Marked champion in a 14-round fight was the
// whole of a twelve-point Act 1 loss, and a bare one put it back exactly.

export function unsealedIdFor(championId: string): string {
  return `${championId}Unsealed`;
}

/** A champion or its unsealed twin: the one body, drawn from one sprite. */
export function isGuardianId(heroId: string): boolean {
  return CHAMPION_IDS.some((id) => id === heroId || unsealedIdFor(id) === heroId);
}

/** The seal was half a champion's HP (docs/doodles.md §4), so the one that comes back for the finale comes back with the other half. */
function unseal(champion: HeroDefinition): HeroDefinition {
  return { ...champion, id: unsealedIdFor(champion.id), baseStats: { ...champion.baseStats, hp: champion.baseStats.hp / 2 } };
}

/** Keyed by `unsealedIdFor(championId)`. Folded into `allCombatants` (data/content.ts). */
export const unsealedChampions: HeroLookup = Object.fromEntries(
  CHAMPION_IDS.map((id) => [unsealedIdFor(id), unseal(enemies[id])])
);

/** Everything the finale can field, and nothing else — `generateFinaleEncounter`'s pool. */
export const finaleEnemies: HeroLookup = { ...unsealedChampions, [ENDBRINGER_ID]: enemies[ENDBRINGER_ID] };
