import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { initUiScale } from './uiScale';
import { allArtUrls, locationArtUrls, prefetchImages, preloadImages } from '../view/shared/preload';
import { useReloadOnNewBuild } from './useReloadOnNewBuild';
import { clearSave, flushSave, persistStorage, readResume, readSave, readSaveFromMirror, saveHealth, writeSave, type SaveHealth, type SaveRead } from './saveStorage';
import { eraseAllData, readProfile, updateProfile } from './profileStorage';
import { usePlaytime } from './usePlaytime';
import type { StatKey, TypeId } from '../engine/content';
import { saveSummary, type SaveCheckpoint, type SavedRun } from '../run/save';
import { isResumable, resumeTarget, type CombatSnapshot, type ResumePayload, type RunScreen, type ScrollProgress } from '../run/resume';
import {
  recordActReached,
  recordRunEnded,
  recordRunStarted,
  recordSpawnFought,
  recordTipSeen,
  recordTrialCleared,
  TRIAL_CLEAR_STARDUST,
  resetTips,
  type Profile,
  type RunEnd,
} from '../run/profile';
import { recordThoughtSeen, type ThoughtDefinition } from '../run/thoughts';
import { FightScreen } from '../view/combat/FightScreen';
import { TitleScreen } from '../view/run/TitleScreen';
import { LaunchScreen } from '../view/run/LaunchScreen';
import { DraftScreen } from '../view/run/DraftScreen';
import { MapScreen } from '../view/run/MapScreen';
import { CampNodeScreen } from '../view/run/CampNodeScreen';
import { CampGearCounter, CampGemCounter } from '../view/run/CampCounters';
import { BoonNodeScreen } from '../view/run/BoonNodeScreen';
import { TutorNodeScreen } from '../view/run/TutorNodeScreen';
import { MentorNodeScreen } from '../view/run/MentorNodeScreen';
import { PatronCapstoneScreen, PatronNodeScreen } from '../view/run/PatronNodeScreen';
import { patrons } from '../data/patrons';
import { capstoneCandidates, meetPatron, patronAtSeat, seatIndexFor } from '../run/patrons';
import { NodeRewardScreen } from '../view/run/NodeRewardScreen';
import { ItemWhoScreen } from '../view/run/ItemWhoScreen';
import { GemNodeScreen } from '../view/run/GemNodeScreen';
import { ManaWellScreen } from '../view/run/ManaWellScreen';
import { BlessingShrineScreen } from '../view/run/BlessingShrineScreen';
import { ForgeNodeScreen } from '../view/run/ForgeNodeScreen';
import { LeyLineScreen } from '../view/run/LeyLineScreen';
import { RestNodeScreen } from '../view/run/RestNodeScreen';
import { GuardianBannerScreen } from '../view/run/GuardianBannerScreen';
import { LevelUpScreen } from '../view/run/LevelUpScreen';
import { levelPayoffOwed } from '../view/run/levelUpFlow';
import { AcademyNodeScreen } from '../view/run/AcademyNodeScreen';
import { RecruitNodeScreen, type RecruitOffer } from '../view/run/RecruitNodeScreen';
import { seededRandom } from '../view/shared/seededRandom';
import { CopyNodeScreen, CopyPickScreen, HeroFightPickScreen } from '../view/run/CopyScreens';
import { TYPES as TYPE_CHART } from '../data/typechart';
import { RecruitFanfare } from '../view/run/RecruitFanfare';
import { EventNodeScreen } from '../view/run/EventNodeScreen';
import { runEvents } from '../data/events';
import { rollRunEvent } from '../run/events';
import { turnedCurse } from '../run/curse';
import { SandboxBattleScreen } from '../view/run/SandboxBattleScreen';
import { TrialsDevScreen } from '../view/run/TrialsDevScreen';
import { ConstructedScreen } from '../view/run/ConstructedScreen';
import { GauntletScreen } from '../view/run/GauntletScreen';
import { VersusScreen } from '../view/versus/VersusScreen';
import { ChampionScreen } from '../view/run/ChampionScreen';
import { RunSummaryScreen } from '../view/run/RunSummaryScreen';
import { victoryStars } from '../view/run/victoryStars';
import { heroes } from '../data/heroes';
import { moves } from '../data/moves';
import { allCombatants, rosterHeroes } from '../data/content';
import { FIRST_CYCLE, cycleLoreTipId, cycleOf, openCycle } from '../run/cycles';
import { isWarden, recordWardens, wardensFromRun } from '../run/wardens';
import type { CombatState } from '../engine/state';
import { koRosterIdsOf } from '../run/buildCombatState';
import { recordWounds, mendRoster } from '../run/wounds';
import { entryHp } from '../view/shared/WoundBar';
import { enemies, finaleEnemies, ENDBRINGER_ID, MANTICORE_ID, titanEyes, EYE_PHASES } from '../data/enemies';
import { relics } from '../data/relics';
import { ActIntroScreen } from '../view/run/ActIntroScreen';
import { PactSealScreen } from '../view/run/PactSealScreen';
import { HeraldScreen, type HeraldCompanion } from '../view/run/HeraldScreen';
import { TitanBoundScreen } from '../view/run/TitanBoundScreen';
import { PactForging } from '../view/run/PactForging';
import { equipment, EQUIPMENT_DROP_POOL, rollEquipmentDrops } from '../data/equipment';
import {
  equipItem,
  pickWeightedEquipment,
  rarityWeightsFor,
  BASE_ITEM_SLOTS,
  EQUIPMENT_DROP_CHANCE,
  LOOT_SOURCE,
  type EquipmentDefinition,
} from '../run/equipment';
import { createRunState, createRosterEntry, addRosterEntry, FINALE_ACT, ROSTER_CAP, SEAL_ACTS, TOTAL_ACTS } from '../run/state';
import { blessOpeningPair } from '../run/blessings';
import {
  freshRosterId,
  heroPool,
} from '../run/recruitment';
import { recruitNodeEntry, recruitTypeOffers, recruitableOfType, rollRecruitHero } from '../run/recruitNode';
import { MASTERY_CAP, MasteryError, anyMasteryEligible } from '../run/mastery';
import { GEM_CACHE_COUNT, SCRIBE_GEMS, placeGem, rollGemDrop, rollGems, type Gem } from '../run/gems';
import { campBundle, rollCampDoors } from '../run/camp';
import type { MvpPick } from '../run/mvp';
import { grantConsumable, rollConsumableDrop, spendConsumables, type ConsumableKind, type ConsumablePurse, type PotionKind } from '../run/consumables';
import { generateMap, PATRON_ROWS, type MapNodeType, type RewardNodeType } from '../run/map';
import { firstUnseenTip, type ScreenTipId } from '../run/tips';
import { FIGHT_BASICS_TIP_ID, SCREEN_TIPS, WELCOME_TIP } from '../data/tips';
import { TipOverlay } from '../view/run/TipOverlay';
import { SaveTroubleBanner } from '../view/run/SaveTroubleBanner';
import { InstallOverlay } from '../view/run/InstallOverlay';
import { currentInstallPlatform } from './installPrompt';
import { INSTALL_TIP_ID } from '../run/installHint';
import { LoreScreen } from '../view/run/LoreScreen';
import { TutorialScreen } from '../view/story/TutorialScreen';
import { sky, TUTORIAL_STAR } from '../data/sky';
import { recordScenarioLit } from '../run/sky';
import { generateStarterOptions } from '../run/draft';
import { encounterPools, libraryRows } from '../run/deck';
import {
  generateEncounter,
  generateFinaleEncounter,

  type EncounterNodeType,
  type Encounter,
} from '../run/enemyGen';
import { CHAMPION_LEVEL_BONUS, encounterScaling, enemyLevelFor, enemyLoadoutFor } from '../run/difficulty';
import { ENCOUNTERS_PER_ACT, MAX_LEVEL, MAX_XP, applySeededEncounterLevels, encounterXpKind, levelOf, levelRandomFor, xpForEncounter, xpForLevel, type HeroLevelUp } from '../run/growth';
import { learnReserveMoves } from '../run/reserve';
import { actOneLocationFor, arenaLocationIds, generateItinerary, locationDue, locationForAct, locationForType, locationPool, seatNextLocation } from '../run/locations';
import { encounterKindOf, encounterSeedFor, heroFightTypes, nodeEncounter, scoutedParty } from '../run/encounters';
import { locations } from '../data/locations';
import { LocationProvider } from '../view/shared/LocationContext';
import { ProfileProvider } from '../view/shared/ProfileContext';
import { starShopCatalog } from '../data/starShop';
import { buyOffer, stardustBalance, starfall, starfallTen, type StarShopOffer } from '../run/starShop';
import { NODE_TINT_MANA, NODE_TINT_VITAL } from '../view/shared/NodeStage';
import { hasMusic, setTrack, type MusicId } from '../audio/music';
import { playSfx } from '../audio/sfx';
import { openingSquad } from '../run/squad';
import {
  advanceToNode,
  advanceToNextAct,
  anyoneCanReceive,
  absorbItem,
  RunProgressError,
  leaveItem,
  recordBrokenSeal,
  grantRelicReward,
  recordPermanentStatGains,
} from '../run/runProgress';
import { buildSandboxSide, createEmptySandboxSide, type SandboxSideConfig } from '../run/sandbox';
import { constructedHeroIds, constructedSide, TEAM_SIZE, type Team } from '../run/constructed';
import { constructedContent, gauntletContent, trials } from '../data/trials';
import { draftPick, endGauntlet, enterGauntlet, freeEntryAvailable, gauntletAiPilot, gauntletLocationId, gauntletOpponent, localDay, recordGauntletFight, settleLeftFight, startGauntletFight, type GauntletResult } from '../run/gauntlet';
import { createStatusTestSides } from '../run/statusTestFight';
import { atEvolution, currentEvolutionPathId, fullMovepool } from '../run/progression';
import { progressionTable } from '../data/progression';
import type { RunState, RosterEntry } from '../run/state';
import type { Squad } from '../run/squad';
import { statScaleFor } from '../run/statScale';
import { RoadGate } from '../view/run/RoadEncounter';
import { eventIcon } from '../view/run/mapNodeArt';
import { flushTelemetry, telemetryFight, telemetryRunEnded, telemetryRunStarted } from './telemetry';

/** The screen machine (run/resume.ts), so a save can carry the screen it was written on. */
type Screen = RunScreen;

/** Screens outside an act get no ambient Location (LocationContext). Listed as the exceptions so new node screens inherit the place by default. */
const FIGHT_SCREENS: ReadonlySet<Screen['kind']> = new Set(['fight', 'sandboxFight', 'statusTestFight', 'constructedFight', 'gauntletFight', 'trialsFight']);

const PLACELESS_SCREENS: ReadonlySet<Screen['kind']> = new Set([
  'title',
  'tutorial',
  'lore',
  // The lore cards drop the title's track and leave the cold open in silence; the draft and the
  // pact forged at its end name their own (`starterScreen`), and Act I's music then starts where
  // it always does, on the arrival screen.
  'draft',
  'blessing',
  // Between two acts, and the property of neither.
  'pactSeal',

  // After the last fight: the Threshold's track drops and the binding plays in silence.
  'titanBound',
  'quickBattle',
  'sandboxBattle',
  'sandboxFight',
  'trialsDev',
  'trialsFight',
  'constructed',
  'constructedFight',
  'gauntlet',
  'gauntletFight',
  'versus',
  'statusTestFight',
  'champions',
  'runComplete',
  'runFailed',
]);

/** What the title holds for a save read at boot. A refused save is dropped, but the reason is kept so the title can say why the run is gone. */
function slotFrom(result: SaveRead | null): { save: SavedRun | null; staleReason: string | null; recovered?: boolean } {
  if (!result) return { save: null, staleReason: null };
  if (result.ok) return { save: result.save, staleReason: null, ...(result.source !== 'main' ? { recovered: true } : {}) };
  clearSave();
  // The title says only that a save was cleared; the reason is for whoever is debugging it.
  console.warn(`Titanpact: refused a stored run — ${result.reason}`);
  return { save: null, staleReason: result.reason };
}

/** What the player is told when a save does not land whole: the fact, and that the run goes on. */
const SAVE_TROUBLE_LINES: Record<Exclude<SaveHealth, 'ok'>, string> = {
  checkpointOnly: 'This device is low on storage, so the run is only being saved on the map. It will save everywhere again once there is room.',
  failed: "Couldn't save — this device is out of storage space. Your run goes on, and it will save again once there is room.",
};

/** Throwaway (unseeded) seed for the entry-point rolls in this file. */
function randomSeed(): number {
  return Math.floor(Math.random() * 2 ** 31);
}

function addHeroes(run: RunState, heroIds: readonly string[], level?: number): RunState {
  for (const heroId of heroIds) {
    const entry = createRosterEntry(heroId, heroId, heroes[heroId].moveIds);
    run = addRosterEntry(run, level === undefined ? entry : { ...entry, xp: xpForLevel(level) });
  }
  return run;
}

/**
 * A fresh run from the drafted pair, standing at Wild's Edge; every act after opens on the
 * location choice (`enterAct`). A first run on an account is this run too — there is no tutorial
 * run, only first-time tips over an ordinary one (docs/tutorial.md).
 */
function createStartingRun(heroIds: readonly string[], cycle: number): RunState {
  return {
    ...blessOpeningPair(addHeroes(createRunState(cycle), heroIds)),
    map: generateMap(randomSeed()),
    locationIds: [actOneLocationFor(cycle)],
  };
}

/**
 * "Visit Location": a normal run whose Act 1 is the chosen place (breaking the Wild's-Edge-first
 * rule on purpose) with a random full roster at level 1. Wild's Edge is then on offer like any
 * other unvisited place, so the run still has a real choice every act.
 */
function createLocationVisitRun(locationId: string): RunState {
  const heroIds = shuffled(Object.keys(heroes)).slice(0, ROSTER_CAP);
  return {
    ...addHeroes(createRunState(), heroIds),
    map: generateMap(randomSeed()),
    locationIds: [locationId],
  };
}

/** Fisher-Yates on a copy. */
function shuffled<T>(items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** TEMPORARY DEV/TEST — a full roster with its first hero stood at its Evolution. Remove with its TitleScreen button. */
function createLevel4TestRun(): RunState {
  const base = addHeroes(createRunState(), Object.keys(heroes).slice(0, ROSTER_CAP), 4);
  const worn = ['sword.common', 'staff.common', 'sword.common.blazing'];
  return {
    ...base,
    roster: base.roster.map((entry, i) => {
      const geared = { ...entry, equipment: worn[i] ? equipItem(entry.equipment, worn[i]) : entry.equipment };
      // The first hero stands at its Evolution, so the next level-up report raises it.
      return i === 0 ? atEvolution(geared) : geared;
    }),
    map: generateMap(randomSeed()),
    locationIds: generateItinerary(randomSeed()),
  };
}

/**
 * TEMPORARY DEV/TEST — the final battle, repeatedly (docs/titan-eyes.md §10): a finale-act run with
 * six random heroes at the cap, each FINISHED the way a contract hero is (its Evolution walked,
 * its signature in the kit — generateEncounter's own progression walk), wearing three items on
 * Act 5's elite curve in three distinct families, under five Banners, so the only node open is the
 * Herald and the Eyes behind it. Remove with its TitleScreen row.
 */
function createTitanEyesTestRun(): RunState {
  const seed = randomSeed();
  // Two draws, since an encounter is sized by its node kind and a squad is validated at four.
  const scaling = { level: MAX_LEVEL, mastery: MASTERY_CAP };
  const four = generateEncounter('fight', seed, heroes, { heroCount: 4, scaling, progression: progressionTable });
  const two = generateEncounter('fight', seed + 1, heroes, { heroCount: 2, scaling, progression: progressionTable, excludeHeroIds: four.run.roster.map((r) => r.heroId) });
  const weights = rarityWeightsFor(SEAL_ACTS, 'elite');
  let run = createRunState();
  for (const entry of [...four.run.roster, ...two.run.roster]) {
    let loadout = entry.equipment;
    const families = new Set<string>();
    for (let tries = 0; families.size < BASE_ITEM_SLOTS && tries < 40; tries++) {
      const item = rollEquipmentDrops(1, weights)[0];
      const family = item.familyId ?? item.id;
      if (!item || families.has(family)) continue;
      families.add(family);
      loadout = equipItem(loadout, item.id);
    }
    run = addRosterEntry(run, { ...entry, equipment: loadout });
  }
  const locationIds = generateItinerary(seed);
  run = { ...run, actNumber: FINALE_ACT, map: generateMap(seed, FINALE_ACT), locationIds, encountersWon: SEAL_ACTS * ENCOUNTERS_PER_ACT };
  const bannerIds = Object.keys(relics);
  for (let act = 1; act <= SEAL_ACTS; act++) {
    const location = locationForAct(locationIds, act);
    const championId = location.guardianFinalEnemyId ?? MANTICORE_ID;
    run = recordBrokenSeal(run, { actNumber: act, locationId: location.id, championId, level: enemyLevelFor('boss', act) + CHAMPION_LEVEL_BONUS, statGrants: {}, growthStatGrants: {} });
    run = grantRelicReward(run, bannerIds[Math.floor(Math.random() * bannerIds.length)]);
  }
  return run;
}

/** TEST FIXTURE — arms a Duskling in the run's opener with a Dagger so the equip-inspect UI has an item from turn one. */
function equipTestDagger(encounter: Encounter): Encounter {
  const roster = encounter.run.roster.map((entry) =>
    entry.heroId === 'duskling' ? { ...entry, equipment: equipItem(entry.equipment, equipment['dagger.common'].id) } : entry
  );
  return { ...encounter, run: { ...encounter.run, roster } };
}

/** How many who-screens still queue behind this one — a Loot Pile can hand over two of the same item, so the id alone is not a key. */
function whoScreensBehind(screen: Screen): number {
  let depth = 0;
  for (let cursor = screen; cursor.kind === 'itemWho'; cursor = cursor.next) depth += 1;
  return depth;
}

/** What walks behind the Herald, in seal order: the finale's spawn ahead of the Herald in its roster, each over its seal's land. */
function heraldCompany(screen: Screen, brokenSeals: RunState['brokenSeals']): HeraldCompanion[] {
  let cursor: Screen = screen;
  while (cursor.kind !== 'fight' && 'next' in cursor) cursor = cursor.next;
  if (cursor.kind !== 'fight') return [];
  const roster = cursor.encounter.run.roster;
  const heraldAt = roster.findIndex((entry) => entry.heroId === ENDBRINGER_ID);
  const spawn = heraldAt < 0 ? [] : roster.slice(0, heraldAt);
  const seals = [...brokenSeals].sort((a, b) => a.actNumber - b.actNumber);
  const aligned = seals.length === spawn.length;
  return spawn.map((entry, i) => ({ heroId: entry.heroId, placeName: aligned ? (locations[seals[i].locationId]?.name ?? null) : null }));
}

/** The items still to come in a who-screen chain, in order. */
function whoQueue(screen: Screen): string[] {
  const ids: string[] = [];
  for (let cursor = screen; cursor.kind === 'itemWho'; cursor = cursor.next) ids.push(cursor.itemId);
  return ids;
}

/** Payouts key on the MAP node type: `skirmish` and `battle` both flatten to a `fight` encounter but sit in opposite reward lanes. */
type EncounterMapNodeType = 'fight' | 'skirmish' | 'battle' | 'elite' | 'boss' | 'finale';

function equipmentDropFor(nodeType: EncounterMapNodeType, actNumber: number): EquipmentDefinition | null {
  if (Math.random() >= EQUIPMENT_DROP_CHANCE[nodeType]) return null;
  const weights = rarityWeightsFor(actNumber, LOOT_SOURCE[nodeType]);
  return rollEquipmentDrops(1, weights)[0] ?? null;
}

/** The map, behind the level-up gate if anyone can afford one and the player has not banked the pool. */


/** What a finished run hands the profile: the champion's hall previews it, the summary records it. */
function runEndOf(run: RunState, outcome: RunEnd['outcome']): RunEnd {
  return {
    outcome,
    actReached: run.actNumber,
    // The finale has no Location of its own (locationForAct falls back to Act 1's); the history reads the act instead.
    locationId: run.actNumber <= SEAL_ACTS ? run.locationIds[run.actNumber - 1] ?? null : null,
    encountersWon: run.encountersWon,
    cycle: run.cycle,
    roster: run.roster.map((entry) => ({
      heroId: entry.heroId,
      level: levelOf(entry),
      evolutionPathId: currentEvolutionPathId(entry),
      ...(turnedCurse(entry) ? { curseId: turnedCurse(entry)!.id } : {}),
    })),
  };
}

/** The first-time tips this screen can raise (docs/tutorial.md). The fight's are FightScreen's. */
function screenTipIds(screen: Screen): readonly ScreenTipId[] {
  return screen.kind === 'itemWho' ? ['item'] : [];
}

/** Nothing teaches after the tutorial (docs/the-tutorial.md §2): winning it retires every run tip. */
const TIPS_THE_TUTORIAL_RETIRES: readonly string[] = [FIGHT_BASICS_TIP_ID, 'bench', 'item'];

/** What leaving the tutorial is called. */
const TUTORIAL_EXIT = 'Back to the Title';

export function App() {
  const [playerRun, setPlayerRun] = useState<RunState>(() => createRunState());
  const [screen, setScreen] = useState<Screen>({ kind: 'title' });
  /** The place a Story chapter's beat stands in, for its music and its fights' arena. */
  const [storyPlaceId, setStoryPlaceId] = useState<string | null>(null);
  const [tutorialFighting, setTutorialFighting] = useState(false);
  /** Classic Mode picked on the Story select: the title starts it as Seal the Pact once did. */
  /** How the last Infinite run ended, until Blip has reacted to it in the sky. Session-only. */
  const [skyReturn, setSkyReturn] = useState<'win' | 'loss' | null>(null);
  // Read once: a device does not change platform mid-session, and installing reopens the game.
  const [installPlatform] = useState(currentInstallPlatform);
  const shellRef = useRef<HTMLDivElement>(null);

  // A Guardian's fall bumps `actNumber` before its spoils are handed out, so between that win
  // and the arrival screen the run is standing in a place it has not travelled to yet. The
  // ambient Location — sky and music both — stays with the act just cleared until `enterAct`.
  const [actBreak, setActBreak] = useState(false);

  // Read once at boot. A save this build refuses (older version, content since removed) is
  // dropped rather than left to fail again, but the reason is kept so the title can say why
  // the run the player left is gone instead of silently not offering it. One state, not two,
  // so the read happens in a single lazy initializer.
  const [saveSlot, setSaveSlot] = useState<{ save: SavedRun | null; staleReason: string | null; recovered?: boolean }>(() => slotFrom(readSave()));
  // localStorage came back empty — an evicted Home Screen app — so the IndexedDB mirror is asked.
  useEffect(() => {
    if (saveSlot.save || saveSlot.staleReason) return;
    let live = true;
    void readSaveFromMirror().then((result) => {
      if (live && result) setSaveSlot(slotFrom(result));
    });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Held so the title, its Records screen and the Observatory can render it, and so the Evolution
  // screen can mark the paths already starred (ProfileProvider). Stars only change at a run's end
  // and this is re-read on the way back to the title, so mid-run it is a snapshot, and current.
  // Everything that WRITES the profile goes straight to storage (profileStorage.updateProfile) —
  // playtime flushes on a timer, and putting that in React state would re-render the tree for a
  // number nothing shows.
  const [profile, setProfile] = useState<Profile>(() => readProfile());
  // The heroes a run draws from: every hero (docs/worlds.md §2.1), or the deck an older run was sealed with.
  const runPools = useMemo(() => encounterPools(playerRun, heroes, heroes), [playerRun.deck]);
  const gauntletOpponentTeam = useMemo(() => (profile.gauntlet && profile.gauntlet.team.length === TEAM_SIZE ? gauntletOpponent(gauntletContent, profile.gauntlet).team : null), [profile.gauntlet]);
  const recruitPool = runPools.heroes;
  // The cold launch's loading screen (LaunchScreen): `launched` mounts the title under it for its
  // fade, `launchDone` takes it down. Neither goes back to false this session.
  const [launched, setLaunched] = useState(false);
  const [launchDone, setLaunchDone] = useState(false);
  // Once the title is up, the rest of the game's larger art is fetched quietly (shared/preload.ts).
  useEffect(() => {
    if (launchDone) prefetchImages(allArtUrls());
  }, [launchDone]);

  /** The profile either side of the finished run, so the summary can show what the run added. */
  const [runOutcome, setRunOutcome] = useState<{ before: Profile; after: Profile } | null>(null);
  // The same record the summary writes, read ahead so the hall can light what it will add.
  const championStars = useMemo(() => {
    if (screen.kind !== 'champions') return null;
    const before = readProfile();
    return victoryStars(playerRun, before, recordRunEnded(before, runEndOf(playerRun, 'win'), Date.now()));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen.kind]);

  /** The joining cinematic for the one recruit path that resolves here: terminating a hero to make room. */
  const [recruitFanfare, setRecruitFanfare] = useState<{ heroId: string; source: 'event' } | null>(null);

  // Owned here rather than in SandboxBattleScreen, which unmounts during a sandbox fight.
  const [sandboxSideA, setSandboxSideA] = useState<SandboxSideConfig>(() => createEmptySandboxSide());
  const [sandboxSideB, setSandboxSideB] = useState<SandboxSideConfig>(() => createEmptySandboxSide());

  useEffect(() => {
    if (shellRef.current) return initUiScale(shellRef.current);
  }, []);

  // Every run screen is saved now, so a new build may reload anywhere but where it would cost a
  // moment the save does not hold: a fight's playback between command phases, and the Guild Hall's
  // open tab (docs/save-system.md §4).
  useReloadOnNewBuild(screen.kind === 'title' || (isResumable(screen.kind) && screen.kind !== 'fight'));

  // The last map or act intro, which a save written anywhere else falls back to when its screen
  // cannot be restored. Null until the run has stood on one; the run's start falls back to its intro.
  const fallback = useRef<{ run: RunState; checkpoint: SaveCheckpoint } | null>(null);
  // The board the fight on screen last waited on, cleared when the screen moves off it.
  const combatSnapshot = useRef<{ screen: Screen; snapshot: CombatSnapshot } | null>(null);
  // How the last write went (saveStorage.ts). The banner says so once when it turns bad, and goes
  // when a write lands again; the map and fight menus keep a quiet mark while it stays bad.
  const [saveTrouble, setSaveTrouble] = useState<SaveHealth>('ok');
  const [saveTroubleSeen, setSaveTroubleSeen] = useState(false);
  /** A fight resumed from the save opens on this board, once. */
  const [resumedCombat, setResumedCombat] = useState<{ screen: Screen; snapshot: CombatSnapshot } | null>(null);

  /** Writes the run as it stands on `at`: a checkpoint is itself; anywhere else rides on the last one. */
  function persist(run: RunState, at: Screen) {
    if (!run.map || !isResumable(at.kind)) return;
    let save: SavedRun | null;
    if (at.kind === 'map' || at.kind === 'actIntro') {
      fallback.current = { run, checkpoint: at.kind };
      save = writeSave(run, at.kind);
    } else {
      const base = fallback.current ?? { run, checkpoint: 'actIntro' as const };
      const combat = at.kind === 'fight' && combatSnapshot.current?.screen === at ? combatSnapshot.current.snapshot : undefined;
      const resume: ResumePayload = { screen: at, ...(combat ? { combat } : {}), ...(actBreak ? { actBreak: true } : {}) };
      save = writeSave(run, base.checkpoint, { fallbackRun: base.run, resume });
    }
    if (save) setSaveSlot({ save, staleReason: null });
    const now = saveHealth();
    if (now === 'ok') setSaveTroubleSeen(false);
    setSaveTrouble(now);
  }

  // Autosave. An effect rather than a call inside each transition handler for two reasons:
  // it sees state that has actually committed (several handlers still read the pre-setState
  // `playerRun`), and one place cannot forget a path.
  useEffect(() => {
    if (combatSnapshot.current && combatSnapshot.current.screen !== screen) combatSnapshot.current = null;
    persist(playerRun, screen);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playerRun, screen]);

  // A write the OS interrupted, or one the quota refused, is tried again as the page goes away.
  useEffect(() => {
    const flush = () => {
      if (document.visibilityState === 'hidden') flushSave();
    };
    window.addEventListener('pagehide', flushSave);
    document.addEventListener('visibilitychange', flush);
    return () => {
      window.removeEventListener('pagehide', flushSave);
      document.removeEventListener('visibilitychange', flush);
    };
  }, []);

  /** A fight's board waiting on the player: saved where it stands (D1 — the enemy's picks are seeded off it). */
  function handleCommandPhase(snapshot: CombatSnapshot) {
    if (screen.kind !== 'fight') return;
    combatSnapshot.current = { screen, snapshot };
    persist(playerRun, screen);
  }

  /** onRunChange for a screen that grants once: the grant marks it settled, so a resume goes past it (run/resume.ts). */
  function settlingRunChange(current: Screen) {
    return (next: RunState) => {
      setPlayerRun(next);
      setScreen((at) => (at === current ? ({ ...at, settled: true } as Screen) : at));
    };
  }

  usePlaytime();

  // Re-read on the way back to the title so Records and the Observatory show what the run
  // just banked. Nothing else in the app renders the profile, so nothing else needs this.
  useEffect(() => {
    if (screen.kind !== 'title') return;
    setProfile(readProfile());
    void flushTelemetry();
  }, [screen.kind]);

  // Monotonic in the profile, so an act reached and then abandoned still counts. Keyed on the
  // act alone, not the screen: this must not re-write storage at every screen change. A null
  // map is a run that never started (the title's placeholder, a Quick Battle's throwaway).
  useEffect(() => {
    if (!playerRun.map) return;
    updateProfile((current) => recordActReached(current, playerRun.actNumber));
  }, [playerRun.actNumber, playerRun.map]);

  // A finished run has nothing left to resume; the save would otherwise re-offer the map of a
  // run the player already lost or cleared. `playerRun` is final here: the handler that set this
  // screen committed the run in the same batch, so this render already has it — and it must be
  // read HERE rather than at the fight, because the recruit and level-up gates sit between the
  // last Guardian falling and this screen, and both can still change the roster.
  //
  // useLayoutEffect, not useEffect: the summary reads `runOutcome` to show what the run added to
  // the profile, and a post-paint effect would show the panel once without that block and then
  // reflow it in.
  useLayoutEffect(() => {
    if (screen.kind !== 'runFailed' && screen.kind !== 'runComplete') return;
    clearSave();
    setSaveSlot({ save: null, staleReason: null });
    const now = Date.now();
    const end = runEndOf(playerRun, screen.kind === 'runComplete' ? 'win' : 'loss');
    const before = readProfile();
    // The first Cycle I win is the account's Wardens, forever (run/wardens.ts).
    const band = end.outcome === 'win' && playerRun.cycle === FIRST_CYCLE ? wardensFromRun(playerRun, heroes) : [];
    const after = updateProfile((current) => recordWardens(recordRunEnded(current, end, now), band));
    setRunOutcome({ before, after });
    setSkyReturn(end.outcome);
    telemetryRunEnded({
      ...end,
      durationMs: after.runHistory[0]?.durationMs ?? null,
      locationIds: [...playerRun.locationIds],
    });
  }, [screen.kind]);

  function handleEraseAllData() {
    eraseAllData();
    setProfile(readProfile());
    setSaveSlot({ save: null, staleReason: null });
    fallback.current = null;
  }

  /** A Observatory purchase (run/starShop.ts): written to storage, then the title re-reads it so the balance moves. */
  function handleBuyOffer(offer: StarShopOffer) {
    setProfile(updateProfile((current) => buyOffer(current, starShopCatalog, offer)));
  }

  /** A Starfall, one or ten (docs/collection.md §4): written to storage like a purchase, the heroes drawn handed back for the scene. */
  function handleStarfall(count: 1 | 10): string[] {
    let drawn: string[] = [];
    setProfile(
      updateProfile((current) => {
        if (count === 10) {
          const result = starfallTen(current, starShopCatalog, Array.from({ length: 10 }, () => Math.random()));
          drawn = result.heroIds;
          return result.profile;
        }
        const result = starfall(current, starShopCatalog, Math.random());
        drawn = [result.heroId];
        return result.profile;
      })
    );
    return drawn;
  }

  /** TEMPORARY DEV/TEST — 2,500 Pages on the bonus ledger, so the Observatory can be tried without clearing runs. */
  function handleGrantDevStars() {
    setProfile(updateProfile((current) => ({ ...current, bonusStardust: current.bonusStardust + 2500 })));
  }

  /** The Collection's edit (docs/collection.md §2): the next run drafts from it and is sealed with it. */
  /** A Trial's first win is recorded and paid (docs/constructed.md §7); the dev route's every-hero fights record nothing. */
  function handleTrialResolved(outcome: 'win' | 'loss', trialId: string, teamIndex: number, unlockAll: boolean) {
    const name = trials[trialId]?.name ?? trialId;
    let notice: string | null = null;
    if (outcome === 'win') {
      const first = !profile.trialsCleared.includes(trialId);
      if (first && !unlockAll) setProfile(updateProfile((current) => recordTrialCleared(current, trialId)));
      notice = first && !unlockAll ? `${name} beaten — +${TRIAL_CLEAR_STARDUST} Pages` : `${name} beaten again`;
    }
    setScreen({ kind: 'constructed', startTeam: teamIndex, unlockAll, notice });
  }

  /** The Gauntlet's door. A fight found unfinished is settled first — a loss (docs/gauntlet.md §4). */
  function handleOpenGauntlet() {
    let settled: ReturnType<typeof settleLeftFight> = { profile, result: null, forfeited: false };
    setProfile(
      updateProfile((current) => {
        settled = settleLeftFight(current);
        return settled.profile;
      }),
    );
    setScreen({ kind: 'gauntlet', result: settled.result, notice: settled.forfeited && !settled.result ? 'The fight you left counted as a loss.' : null });
  }

  function handleEnterGauntlet() {
    const seed = Math.floor(Math.random() * 0x100000000);
    setProfile(updateProfile((current) => enterGauntlet(current, gauntletContent, Object.keys(heroPool(heroes, current.purchases)), seed, localDay(Date.now()), stardustBalance(current, starShopCatalog))));
    setScreen({ kind: 'gauntlet' });
  }

  function handleGauntletFight() {
    const run = profile.gauntlet;
    if (!run) return;
    const opponent = gauntletOpponent(gauntletContent, run);
    setProfile(updateProfile(startGauntletFight));
    setScreen({
      kind: 'gauntletFight',
      player: constructedSide(constructedContent, { name: 'Gauntlet', slots: run.team }),
      ai: constructedSide(constructedContent, { name: 'Opponent', slots: opponent.team }, opponent.leads),
      locationId: gauntletLocationId(run, arenaLocationIds()),
      aiPilot: gauntletAiPilot(run),
    });
  }

  function handleGauntletResolved(outcome: 'win' | 'loss', notice: string | null = null) {
    let result: GauntletResult | null = null;
    setProfile(
      updateProfile((current) => {
        const recorded = recordGauntletFight(current, outcome);
        result = recorded.result;
        return recorded.profile;
      }),
    );
    setScreen({ kind: 'gauntlet', result, notice });
  }

  function handleRetireGauntlet() {
    let result: GauntletResult | null = null;
    setProfile(
      updateProfile((current) => {
        const ended = endGauntlet(current);
        result = ended.result;
        return ended.profile;
      }),
    );
    setScreen({ kind: 'gauntlet', result });
  }

  function handleChangeTeams(teams: Team[]) {
    setProfile(updateProfile((current) => ({ ...current, constructedTeams: teams })));
  }

  /** Abandon: the parked run is discarded, not just left behind. */
  function handleAbandonRun() {
    clearSave();
    setSaveSlot({ save: null, staleReason: null });
    setScreen({ kind: 'title' });
  }

  /** The screen the save was written on, past anything it had already granted; else its checkpoint. */
  function handleContinueRun() {
    const parked = saveSlot.save;
    if (!parked) return;
    const checkpointRun = parked.fallbackRun ?? parked.run;
    fallback.current = { run: checkpointRun, checkpoint: parked.checkpoint };
    const resume = readResume(parked);
    if (!resume) {
      setPlayerRun(checkpointRun);
      setScreen({ kind: parked.checkpoint });
      return;
    }
    const target = resumeTarget(resume.screen, parked.run);
    setActBreak(resume.actBreak === true);
    if (target.screen === resume.screen && resume.combat) {
      setResumedCombat({ screen: target.screen, snapshot: resume.combat });
      combatSnapshot.current = { screen: target.screen, snapshot: resume.combat };
    }
    setPlayerRun(target.run);
    setScreen(target.screen);
  }

  /** The Recruit's types and who could answer each, off the run as the node stands (run/recruitNode.ts). */
  function recruitOffers(seed: number): RecruitOffer[] {
    const location = locationForAct(playerRun.locationIds, playerRun.actNumber);
    return recruitTypeOffers(playerRun, recruitPool, location.spawnTypes ?? [], seededRandom(seed, 'types')).map((type) => ({
      type,
      heroIds: recruitableOfType(playerRun, recruitPool, type),
    }));
  }

  /** Who answers a pick of `type` at the Recruit seeded `seed`: the same hero, at the same build, every time it is asked. */
  function recruitEntryFor(seed: number, type: TypeId): RosterEntry | null {
    const heroId = rollRecruitHero(playerRun, recruitPool, type, seededRandom(seed, `hero:${type}`));
    return heroId ? recruitNodeEntry(playerRun, recruitPool[heroId], freshRosterId(playerRun, heroId), seededRandom(seed, `entry:${type}`)) : null;
  }

  /** What an encounter node reads its draw from — the map's preview and the fight both. */
  function encounterContext() {
    return {
      run: playerRun,
      location: locationForAct(playerRun.locationIds, playerRun.actNumber),
      heroes: recruitPool,
      strangers: runPools.strangers,
      allCombatants,
      enemies,
      progression: progressionTable,
      wardens: readProfile().wardens,
    };
  }

  /** A hero fight's offers, each with the party it would field (docs/seats-and-copies.md §2.1). */
  function heroFightOffers(nodeId: string) {
    const node = playerRun.map!.nodes[nodeId];
    const ctx = encounterContext();
    return heroFightTypes(node, ctx, TYPE_CHART).map((type) => ({ type, party: scoutedParty(nodeEncounter(node, ctx, type), allCombatants) }));
  }

  /** The heroes a won hero fight beat that a copy can be taken of: hero-pool heroes, never a spawn. */
  function copyCandidates(defeated: readonly RosterEntry[]) {
    const seen = new Set<string>();
    return defeated.flatMap((entry) => {
      if (!rosterHeroes[entry.heroId] || seen.has(entry.heroId)) return [];
      seen.add(entry.heroId);
      return [{ heroId: entry.heroId, moveIds: [...entry.unlockedMoveIds, ...entry.spareMoveIds] }];
    });
  }

  function handlePickHeroFight(nodeId: string, type: TypeId) {
    const node = playerRun.map!.nodes[nodeId];
    const encounter = nodeEncounter(node, encounterContext(), type);
    setPlayerRun((run) => ({ ...run, fightsStarted: run.fightsStarted + 1 }));
    handleEnterFight(openingSquad(playerRun.roster), nodeId, 'fight', encounter);
  }

  function handleSelectNode(nodeId: string) {
    const node = playerRun.map!.nodes[nodeId];
    const location = locationForAct(playerRun.locationIds, playerRun.actNumber);
    // A hero fight asks which type to fight first.
    if (node.type === 'skirmish' && heroFightTypes(node, encounterContext(), TYPE_CHART).length > 0) {
      setScreen({ kind: 'heroFightPick', nodeId });
      return;
    }
    if (node.type === 'finale') {
      // The Herald at the front, behind it what the five lands turned — one Late spawn per broken
      // seal, drawn from that seal's Location, every pip (docs/run-loop.md "The finale") — and
      // behind THAT, the Titan's Eyes, a phase a pair (docs/titan-eyes.md §10): one fight.
      const encounter = generateFinaleEncounter(
        playerRun.brokenSeals,
        location.guardianFinalEnemyId ?? ENDBRINGER_ID,
        finaleEnemies,
        encounterSeedFor(playerRun.map!, nodeId),
        encounterScaling('finale', FINALE_ACT),
        { spawnTypesFor: (locationId) => locations[locationId]?.spawnTypes ?? null, heraldLeads: true, loadout: enemyLoadoutFor('finale', FINALE_ACT) },
        { phases: EYE_PHASES, pool: titanEyes }
      );
      handleEnterFight(openingSquad(playerRun.roster), nodeId, 'boss', encounter);
    } else if (
      node.type === 'fight' ||
      node.type === 'skirmish' ||
      node.type === 'battle' ||
      node.type === 'elite' ||
      node.type === 'boss'
    ) {
      // The same deterministic draw the map's tile previewed (run/encounters.ts).
      const isMobFight = node.type === 'fight' || node.type === 'battle';
      const encounterKind = encounterKindOf(node.type);
      let encounter = nodeEncounter(node, {
        run: playerRun,
        location,
        heroes: recruitPool,
        strangers: runPools.strangers,
        allCombatants,
        enemies,
        progression: progressionTable,
        wardens: readProfile().wardens,
      });
      const isFirstFight = encounterKind === 'fight' && playerRun.fightsStarted === 0;
      if (isMobFight && isFirstFight) {
        encounter = equipTestDagger(encounter);
      }
      if (encounterKind === 'fight') {
        setPlayerRun((run) => ({ ...run, fightsStarted: run.fightsStarted + 1 }));
      }
      // Leads are picked in the fight, once the enemy's are on the field (FightScreen's lead pick).
      handleEnterFight(openingSquad(playerRun.roster), nodeId, encounterKind, encounter);
    } else if (node.type === 'camp') {
      setScreen({ kind: 'camp', nodeId, doorIds: rollCampDoors(playerRun) });
    } else if (node.type === 'recruitReward') {
      setScreen({ kind: 'recruitNode', nodeId, seed: randomSeed() });
    } else if (node.type === 'copyReward') {
      setScreen({ kind: 'copyNode', nodeId, seed: randomSeed() });
    } else if (node.type === 'manaWellReward') {
      setScreen({ kind: 'manaWell', nodeId });
    } else if (node.type === 'blessingReward') {
      setScreen({ kind: 'blessingShrine', nodeId });
    } else if (node.type === 'forgeReward') {
      setScreen({ kind: 'forge', nodeId });
    } else if (node.type === 'leyLineReward') {
      setScreen({ kind: 'leyLine', nodeId });
    } else if (node.type === 'restReward') {
      setScreen({ kind: 'rest', nodeId });
    } else if (node.type === 'scribeReward') {
      setScreen({ kind: 'scrolls', plan: { source: 'scribe', gems: rollGems(SCRIBE_GEMS, playerRun.actNumber) }, nodeId, bought: false, next: { kind: 'map' } });
    } else if (node.type === 'scrollReward') {
      setScreen({ kind: 'scrolls', plan: { source: 'cache', gems: rollGems(GEM_CACHE_COUNT, playerRun.actNumber) }, nodeId, bought: false, next: { kind: 'map' } });
    } else if (node.type === 'mentorReward') {
      setScreen({ kind: 'mentorNode', nodeId, seed: randomSeed() });
    } else if (node.type === 'passiveReward') {
      setScreen({ kind: 'boonNode', nodeId, seed: randomSeed() });
    } else if (node.type === 'tutorReward') {
      setScreen({ kind: 'tutorNode', nodeId, seed: randomSeed() });
    } else if (node.type === 'academyReward') {
      setScreen({ kind: 'academyNode', nodeId, seed: randomSeed() });
    } else if (node.type === 'patronSeat') {
      const seat = seatIndexFor(playerRun.actNumber, node.row, PATRON_ROWS);
      const patronId = seat === null ? null : patronAtSeat(playerRun, seat, node.col);
      if (!patronId) {
        handleNodeContinue(nodeId);
        return;
      }
      const met = meetPatron(playerRun, patronId, seat);
      setPlayerRun(met.run);
      setScreen({ kind: 'patronNode', nodeId, patronId, rung: met.rung, seed: randomSeed(), stepsDone: 0, next: { kind: 'map' } });
    } else if (node.type === 'event') {
      const rolled = rollRunEvent(runEvents, playerRun.actNumber, location.id);
      // Nothing eligible skips the node rather than stranding the player on an empty screen.
      if (rolled) setScreen({ kind: 'event', nodeId, eventId: rolled.id, seed: randomSeed() });
      else handleNodeContinue(nodeId);
    } else {
      setScreen({ kind: 'reward', nodeId, nodeType: node.type as RewardNodeType, seed: randomSeed() });
    }
  }

  function handleEnterFight(squad: Squad, nodeId: string, nodeType: EncounterNodeType, encounter: Encounter) {
    const mapNodeType = playerRun.map!.nodes[nodeId].type as EncounterMapNodeType;
    const equipmentReward = equipmentDropFor(mapNodeType, playerRun.actNumber);
    setResumedCombat(null);
    const fight: Screen = {
      kind: 'fight',
      nodeId,
      nodeType,
      squad,
      encounter,
      // Read off the win this fight WILL be: the act's base is a function of encounters won and
      // the kind is the tile's, so the figure is known before the fight rather than rolled after it.
      xpGained: xpForEncounter(playerRun.encountersWon + 1, encounterXpKind(mapNodeType)),
      equipmentRewardId: equipmentReward?.id ?? null,
      consumableReward: rollConsumableDrop(mapNodeType),
      gemReward: rollGemDrop(mapNodeType, playerRun.actNumber),
      levelSeed: randomSeed(),
    };
    // The Herald is announced before the fight.
    if (mapNodeType === 'boss' && playerRun.actNumber === SEAL_ACTS) {
      // The capstone (docs/patrons.md): a patron at Trust 4 comes as the last seal's gate opens.
      const owed = capstoneCandidates(playerRun, patrons);
      if (owed.length > 1) return setScreen({ kind: 'patronCapstone', candidates: owed, next: fight });
      if (owed.length === 1) return startCapstone(owed[0], fight);
    }
    setScreen(mapNodeType === 'finale' ? { kind: 'herald', next: fight } : fight);
  }

  function startCapstone(patronId: string, next: Screen) {
    const met = meetPatron(playerRun, patronId, null);
    setPlayerRun(met.run);
    setScreen({ kind: 'patronNode', nodeId: null, patronId, rung: met.rung, seed: randomSeed(), stepsDone: 0, next });
  }

  function handleFightResolved(
    nodeId: string,
    equipmentReward: EquipmentDefinition | null,
    consumableReward: ConsumableKind | null,
    /** The fight's Gem drop, placed after the item's who-screen. */
    gemReward: readonly Gem[],
    /** This fight's enemy side. */
    encounter: Encounter,
    outcome: 'win' | 'loss',
    /** What the fight drank; debited here, so a fight quit and replayed refunds it. */
    consumablesUsed: ConsumablePurse,
    /** The player's own KO'd roster ids at the end, for telemetry. */
    koRosterIds: readonly string[] = [],
    /** The fight's end state — what the roster's wounds are read off (run/wounds.ts). */
    finalState: CombatState | null = null,
    levelSeed: number = randomSeed(),
    /** The fight's MVP (run/mvp.ts), named on the victory screen: its free pip lands here. */
    mvp: MvpPick | null = null
  ) {
    setResumedCombat(null);
    telemetryFight({
      act: playerRun.actNumber,
      node: playerRun.map!.nodes[nodeId].type,
      outcome,
      rounds: finalState?.round ?? null,
      playerKos: koRosterIds.length,
      roster: playerRun.roster.map((entry) => ({ heroId: entry.heroId, level: levelOf(entry) })),
      enemies: encounter.run.roster.map((entry) => entry.heroId),
    });
    if (outcome === 'loss') {
      setScreen({ kind: 'runFailed' });
      return;
    }
    const defeatedRoster = encounter.run.roster;
    setProfile(updateProfile((current) => recordSpawnFought(current, defeatedRoster.map((entry) => entry.heroId))));
    const mapNodeType = playerRun.map!.nodes[nodeId].type;
    const isGuardian = mapNodeType === 'boss';
    const isFinale = mapNodeType === 'finale';
    // EVERY Guardian pays a Banner now that the finale act follows act 5 — the reason act 5's
    // used to pay none (nothing left to spend it on) is void (docs/run-loop.md §4).
    const banner = isGuardian;

    let next = spendConsumables(playerRun, consumablesUsed);
    next = advanceToNode(next, nodeId);
    // HP carries to the next node; the act's end is what makes the roster whole (run/wounds.ts).
    if (finalState) next = recordPermanentStatGains(recordWounds(next, finalState, 'A', rosterHeroes), finalState, 'A');
    // Onto the purse, clamped at the cap — a full flask spills the drop rather than banking it.
    if (consumableReward) next = grantConsumable(next, consumableReward);
    // Every node kind, unlike `fightsStarted` — this one is the run summary's tally, and since
    // 2026-09-10 it is also what the level curve reads (run/growth.ts).
    next = { ...next, encountersWon: next.encountersWon + 1 };
    const mvpEntry = mvp ? next.roster.find((entry) => entry.rosterId === mvp.rosterId) : undefined;
    if (mvpEntry) next = { ...next, lastMvpRosterId: mvpEntry.rosterId };
    // Automatic and roster-wide, benched heroes included: no pool and no allocation. The report
    // is what the screen after the fight reads — the roll is destructive, so it cannot be
    // recovered from the roster afterwards.
    const levelled = applySeededEncounterLevels(next, rosterHeroes, levelSeed, encounterXpKind(mapNodeType), mvpEntry?.rosterId);
    next = learnReserveMoves(levelled.run, rosterHeroes, (id) => levelRandomFor(levelSeed + 1, id));

    let afterScreen: Screen;
    if (isFinale) {
      afterScreen = { kind: 'champions' };
    } else if (isGuardian) {
      // The seal, snapshotted at the power it was beaten at, so the finale can field it
      // again (docs/lore.md §6). The champion rides the Guardian's bench, so it is in the
      // defeated roster under its own id.
      const location = locationForAct(playerRun.locationIds, playerRun.actNumber);
      const champion = defeatedRoster.find((entry) => entry.rosterId === location.guardianFinalEnemyId);
      if (champion) {
        next = recordBrokenSeal(next, {
          actNumber: playerRun.actNumber,
          locationId: location.id,
          championId: champion.heroId,
          level: levelOf(champion),
          statGrants: champion.evolutionStatGrants,
          growthStatGrants: champion.growthStatGrants,
        });
      }
      if (next.actNumber < TOTAL_ACTS) {
        next = advanceToNextAct(next, randomSeed());
        setActBreak(true);
        // The seal grants nothing, so it goes last in the chain — the socket fills, then
        // you arrive somewhere new. The opposite of the Banner's placement, for the same reason.
        afterScreen = { kind: 'pactSeal' };
      } else {
        afterScreen = { kind: 'runComplete' };
      }
    } else {
      // An Elite faced passives, and pays one: the Boon is the chain's last beat.
      afterScreen = mapNodeType === 'elite' ? { kind: 'eliteBoon', seed: randomSeed(), next: { kind: 'map' } } : { kind: 'map' };
    }

    // A drop nobody can take is left on the spot, for a flask; the victory overlay has already shown it.
    const dropId = equipmentReward && anyoneCanReceive(next, equipmentReward, equipment, rosterHeroes) ? equipmentReward.id : null;
    if (equipmentReward && !dropId) next = leaveItem(next, equipmentReward.id, equipment);

    setPlayerRun(next);

    const afterBanner: Screen = banner ? { kind: 'guardianBanner', next: afterScreen } : afterScreen;

    // The drop asks who carries it right behind the levels — the fight's own consequence, ahead of
    // the Banner and everything under it (docs/gear-absorption.md §2).
    // The Gems the fight dropped are placed behind the item, ahead of the Banner — still the fight's own pay.
    const afterGems: Screen =
      gemReward.length > 0 && anyMasteryEligible(next.roster)
        ? { kind: 'scrolls', plan: { source: 'drop', gems: [...gemReward] }, nodeId: null, bought: false, next: afterBanner }
        : afterBanner;
    const afterItem: Screen = dropId ? { kind: 'itemWho', itemId: dropId, next: afterGems } : afterGems;
    // A hero fight pays a copy of one hero beaten, the fight's own pay, ahead of everything else it dropped.
    const candidates = mapNodeType === 'skirmish' ? copyCandidates(defeatedRoster) : [];
    const afterLevels: Screen = candidates.length > 0 ? { kind: 'copyPick', candidates, next: afterItem } : afterItem;
    // What the levels PAY goes first, ahead of the Banner and everything under it: they are what
    // this fight did, and the rest of the chain is what the ACT pays. The report itself lives on
    // the victory screen (FightResultOverlay, stat gains a tap away), so this beat only exists when
    // somebody is owed a move, a signature or an Evolution. A raw hire with a backlog still gets its
    // one entry a fight, level or no level.
    const afterLoss: Screen = levelled.run.roster.some((entry) => levelPayoffOwed(levelled.run, entry.rosterId))
      ? { kind: 'levelUp', report: levelled.report, next: afterLevels, seed: randomSeed() }
      : afterLevels;
    // The Eyes closing is the fight's own last beat, so the collapse and the binding go ahead of
    // even the level report: nothing the fight pays is worth seeing before the Titan is down.
    setScreen(isFinale ? { kind: 'titanBound', next: afterLoss } : afterLoss);
  }

  /** Off the arrival screen: onto the act's map, or — the finale act being one fight — straight to the Herald. */
  function handleEnterAct() {
    const finaleId = playerRun.actNumber === FINALE_ACT ? playerRun.map?.startNodeIds[0] : undefined;
    if (finaleId && playerRun.map!.nodes[finaleId].type === 'finale' && !playerRun.visitedNodeIds.includes(finaleId)) handleSelectNode(finaleId);
    else setScreen({ kind: 'map' });
  }

  /** A Camp door's `step`-th piece, or the map once its pieces are spent. */
  function campStep(campNodeId: string, bundleId: string, step: number, seed: number): Screen {
    const bundle = campBundle(bundleId);
    return bundle && step < bundle.pieces.length ? { kind: 'campDoor', campNodeId, bundleId, step, seed } : { kind: 'map' };
  }

  /** The piece in hand at a Camp door, each on the screen its reward already has. */
  function campDoorPiece(screen: Extract<Screen, { kind: 'campDoor' }>) {
    const piece = campBundle(screen.bundleId)?.pieces[screen.step];
    const next = campStep(screen.campNodeId, screen.bundleId, screen.step + 1, screen.seed);
    const pieceSeed = screen.seed + screen.step;
    if (!piece || piece.kind === 'mend') return null;
    if (piece.kind === 'gems' || piece.kind === 'gear') {
      const Counter = piece.kind === 'gems' ? CampGemCounter : CampGearCounter;
      return (
        <Counter
          key={pieceSeed}
          run={playerRun}
          take={piece.take}
          of={piece.of}
          seed={pieceSeed}
          taken={screen.taken ?? []}
          onTaken={(slot, landed) => {
            setPlayerRun(landed);
            setScreen((at) => (at.kind === 'campDoor' ? { ...at, taken: [...(at.taken ?? []), slot] } : at));
          }}
          onRunChange={setPlayerRun}
          onContinue={() => setScreen(next)}
        />
      );
    }
    if (piece.kind === 'blessing') return <BlessingShrineScreen key={pieceSeed} run={playerRun} onRunChange={settlingRunChange(screen)} onContinue={() => setScreen(next)} />;
    return <BoonNodeScreen key={pieceSeed} run={playerRun} onRunChange={settlingRunChange(screen)} onContinue={() => setScreen(next)} seed={pieceSeed} />;
  }

  function handleNodeContinue(nodeId: string) {
    setPlayerRun((run) => advanceToNode(run, nodeId));
    setScreen({ kind: 'map' });
  }

  /**
   * Claiming an item advances the node, then asks who carries it — one who-screen per item, in
   * order, since the Loot Pile event hands over three at once. An item nobody can take is left, for a flask.
   * `base` is the run to advance from when the caller has just changed it (an event's cost).
   */
  function handleClaimEquipment(nodeId: string, itemIds: string | string[], base: RunState = playerRun) {
    const ids = (Array.isArray(itemIds) ? itemIds : [itemIds]).filter((id) => equipment[id]);
    const advanced = advanceToNode(base, nodeId);
    setPlayerRun(advanced);
    setScreen(whoScreensFor(advanced, ids, { kind: 'map' }));
  }

  /** Chains a who-screen per item ahead of `next`, selling on the spot whatever the roster cannot receive. */
  function whoScreensFor(run: RunState, itemIds: readonly string[], next: Screen): Screen {
    let settled = run;
    const asking: string[] = [];
    for (const id of itemIds) {
      const item = equipment[id];
      if (!item) continue;
      if (anyoneCanReceive(settled, item, equipment, rosterHeroes)) asking.push(id);
      else settled = leaveItem(settled, id, equipment);
    }
    if (settled !== run) setPlayerRun(settled);
    return asking.reduceRight<Screen>((rest, id) => ({ kind: 'itemWho', itemId: id, next: rest }), next);
  }

  /** The title's Dev entry: every tip, and the lore card, shows again on its next occasion. */
  function handleResetTips() {
    setProfile(updateProfile(resetTips));
  }

  /** A tip or the lore card dismissed: account-wide, so it is written straight to storage. */
  /** The tutorial won lights its star and hands back to the title, where its Pages is paid and the tour pulls one Starfall (docs/the-tutorial.md §3). */
  function handleTutorialDone() {
    setProfile(updateProfile((current) => TIPS_THE_TUTORIAL_RETIRES.reduce(recordTipSeen, recordScenarioLit(current, sky, TUTORIAL_STAR))));
    setScreen({ kind: 'title' });
  }

  function markTipSeen(id: string) {
    setProfile(updateProfile((current) => recordTipSeen(current, id)));
  }

  /** One of Blip's firsts: account-wide, written straight to storage like a tip. */
  function markThoughtSeen(thought: ThoughtDefinition) {
    setProfile(updateProfile((current) => recordThoughtSeen(current, thought)));
  }

  /** The Cycle rides `playerRun` across the draft; the run itself is only built on confirm. */
  function handleStartNewRun(cycle: number) {
    // One hero drawn from each of the Library's type rows, then four of those shown (run/draft.ts).
    const optionIds = generateStarterOptions(randomSeed(), libraryRows(heroes));
    setPlayerRun((run) => ({ ...run, cycle }));
    const draft: Screen = { kind: 'draft', optionIds };
    // A later Cycle's lore card ahead of its first draft; Cycle I's fall is the Story prologue's (docs/stories.md §4).
    const def = cycleOf(cycle);
    const lore = cycle === FIRST_CYCLE ? null : { title: `Cycle ${def.numeral} · ${def.name}`, cards: def.lore ?? [], tipId: cycleLoreTipId(cycle) };
    setScreen(!lore || lore.cards.length === 0 || profile.seenTipIds.includes(lore.tipId) ? draft : { kind: 'lore', next: draft, ...lore });
  }

  function handleDraftConfirm(chosenIds: string[]) {
    // No deck: the Library reads every hero (docs/worlds.md §2.1).
    const run = { ...createStartingRun(chosenIds, playerRun.cycle), deck: null };
    setPlayerRun(run);
    // The Blessing played on the draft's own sky (PactForging); the seal, every ring open, frames the run next.
    setScreen({ kind: 'pactSeal' });
    fallback.current = null;
    persistStorage();
    // Sealing the pact is the start, not pressing the title button: a draft backed out of
    // is not a run. An abandoned run still counts here — it was played.
    updateProfile((current) => recordRunStarted(current, Date.now()));
    telemetryRunStarted(run.cycle, chosenIds);
  }

  /** TEMPORARY DEV/TEST — the Academy sits behind the act's last hallway fight. */
  function handleStartAcademyTestRun() {
    fallback.current = null;
    const base = createLevel4TestRun();
    // Stood on the hallway fight, so the Academy right after it is the next step.
    const run = { ...base, currentNodeId: base.map!.rows[6][0] };
    setPlayerRun(run);
    setScreen({ kind: 'academyNode', nodeId: run.map!.rows[7][0], seed: randomSeed() });
  }

  /** TEMPORARY DEV/TEST — see createTitanEyesTestRun. */
  function handleStartTitanEyesTestRun() {
    fallback.current = null;
    setPlayerRun(createTitanEyesTestRun());
    setScreen({ kind: 'map' });
  }

  /** TEMPORARY DEV/TEST — see createLevel4TestRun. */
  function handleStartLevel4TestRun() {
    fallback.current = null;
    setPlayerRun(createLevel4TestRun());
    setScreen({ kind: 'map' });
  }

  /** Random 4v4 straight into FightScreen. Every hero rolls MOVE_CAP moves from its FULL movepool — a throwaway fight is the place to spend on coverage. */
  function handleQuickBattle() {
    const movepools = Object.fromEntries(Object.values(heroes).map((hero) => [hero.id, fullMovepool(progressionTable, hero)]));
    const player = generateEncounter('fight', randomSeed(), heroes, { movepools });
    const ai = generateEncounter('fight', randomSeed(), heroes, { movepools });
    setScreen({ kind: 'quickBattle', player, ai });
  }

  function handleOpenSandbox() {
    setScreen({ kind: 'sandboxBattle' });
  }

  function handleVisitLocation(locationId: string) {
    fallback.current = null;
    setPlayerRun(createLocationVisitRun(locationId));
    enterAct();
  }

  /** The arrival screen — and the moment the act's music is allowed to start (see `trackId`). */
  /**
   * The seal is behind the player; the next act's place is drawn here, at random — a run never
   * knows its next place before this beat — and the arrival screen says where.
   * `run` is passed where the run was built in the same handler, before `playerRun` has caught up.
   */
  function enterAct(run: RunState = playerRun) {
    setActBreak(false);
    if (locationDue(run)) {
      // The pool is the Cycle's: a Location a Cycle granted is drawn beside the base five (docs/cycles.md §6).
      const seated = seatNextLocation(run, randomSeed(), locationPool(run.cycle));
      const placeIds = seated.locationIds.slice(run.locationIds.length);
      void preloadImages(locationArtUrls(placeIds));
      setPlayerRun(seated);
    }
    setScreen({ kind: 'actIntro' });
  }

  function handleSandboxFight(a: SandboxSideConfig, b: SandboxSideConfig) {
    const player = buildSandboxSide(a, heroes, progressionTable);
    const ai = buildSandboxSide(b, heroes, progressionTable);
    setScreen({ kind: 'sandboxFight', player, ai, playerRelics: a.relicIds });
  }

  /** TEMPORARY DEV/TEST — src/run/statusTestFight.ts, through the same buildSandboxSide path as Sandbox Battle. */
  function handleStatusTestFight() {
    const { a, b } = createStatusTestSides();
    setScreen({
      kind: 'statusTestFight',
      player: buildSandboxSide(a, heroes, progressionTable),
      ai: buildSandboxSide(b, heroes, progressionTable),
    });
  }

  // Across an act break the place stays with the act just cleared: the Banner, the contract
  // and the spoils belong to the fight that paid them, and the next act's sky and music
  // are the arrival screen's to start (`enterAct`).
  // The Trials and the Gauntlet are placeless screens that borrow a place for their fights.
  const borrowedLocationId = screen.kind === 'constructedFight' || screen.kind === 'gauntletFight' ? screen.locationId ?? null : null;
  const ambientLocation = borrowedLocationId
    ? locations[borrowedLocationId] ?? null
    : screen.kind === 'tutorial'
      ? (storyPlaceId ? locations[storyPlaceId] ?? null : null)
      : PLACELESS_SCREENS.has(screen.kind) || playerRun.locationIds.length === 0
      ? null
      : locationForAct(playerRun.locationIds, actBreak ? playerRun.actNumber - 1 : playerRun.actNumber);

  // The act's location IS the track off a fight; computed above the screen switch so it survives every other screen.
  // The title is the exception — it is placeless, so it names its own song (audio/chipSongs.ts) — and
  // the Trials' and the Gauntlet's menus carry it on, since they are reached from it.
  const titleTrack = screen.kind === 'title' || screen.kind === 'constructed' || screen.kind === 'gauntlet' || screen.kind === 'versus';
  // The draft, the pact forged at its end (the resumed `blessing` screen) and the seal that opens the run carry the starter track.
  const starterTrack = screen.kind === 'draft' || screen.kind === 'blessing' || (screen.kind === 'pactSeal' && playerRun.brokenSeals.length === 0);
  // A fight plays a fight theme rather than the place's track.
  const fightNodeType = screen.kind === 'fight' ? playerRun.map?.nodes[screen.nodeId]?.type : undefined;
  const fightTrack: MusicId | null = FIGHT_SCREENS.has(screen.kind) || (screen.kind === 'tutorial' && tutorialFighting)
    ? fightNodeType === 'finale' ? 'finale' : fightNodeType === 'boss' ? 'boss' : 'battle'
    : null;
  const trackId: MusicId | null = fightTrack ?? (titleTrack ? 'titleScreen' : starterTrack ? 'starterScreen' : hasMusic(ambientLocation?.id) ? ambientLocation.id : null);
  useEffect(() => {
    setTrack(trackId);
  }, [trackId]);

  return (
    <LocationProvider location={ambientLocation}>
    <ProfileProvider profile={profile}>
    <div className="app-shell" ref={shellRef}>
      {screen.kind === 'title' && launched && (
        <TitleScreen
          profile={profile}
          onRefreshProfile={() => setProfile(readProfile())}
          onEraseAllData={handleEraseAllData}
          onBuyOffer={handleBuyOffer}
          onStarfall={handleStarfall}
          parkedRun={saveSlot.save ? saveSummary(saveSlot.save) : null}
          staleSaveReason={saveSlot.staleReason}
          saveNotice={
            saveSlot.recovered
              ? "The last save was cut off, so the run was restored from the one before it."
              : saveSlot.save && saveTrouble !== 'ok'
                ? SAVE_TROUBLE_LINES[saveTrouble]
                : null
          }
          onContinueRun={handleContinueRun}
          onStartRun={handleStartNewRun}
          openCycle={openCycle(profile)}
          onSeeTip={markTipSeen}
          skyReturn={skyReturn}
          onSkyReturnSeen={() => setSkyReturn(null)}
          onSeeThought={markThoughtSeen}
          onPlayLesson={() => setScreen({ kind: 'tutorial' })}
          held={!!installPlatform && !profile.seenTipIds.includes(INSTALL_TIP_ID)}
          onResetTips={handleResetTips}
          onGrantDevStars={handleGrantDevStars}
          onQuickBattle={handleQuickBattle}
          onOpenSandbox={handleOpenSandbox}
          onOpenTrials={() => setScreen({ kind: 'trialsDev' })}
          onOpenConstructed={(unlockAll) => setScreen({ kind: 'constructed', unlockAll })}
          onOpenGauntlet={handleOpenGauntlet}
          onOpenVersus={(local) => setScreen({ kind: 'versus', local })}
          onVisitLocation={handleVisitLocation}
          onStartLevel4TestRun={handleStartLevel4TestRun}
          onStartAcademyTestRun={handleStartAcademyTestRun}
          onStartStatusTestFight={handleStatusTestFight}
          onStartTitanEyesTestRun={handleStartTitanEyesTestRun}
        />
      )}

      {screen.kind === 'sandboxBattle' && (
        <SandboxBattleScreen
          sideA={sandboxSideA}
          sideB={sandboxSideB}
          onChangeSideA={setSandboxSideA}
          onChangeSideB={setSandboxSideB}
          onStartFight={handleSandboxFight}
          onClose={() => setScreen({ kind: 'title' })}
        />
      )}

      {screen.kind === 'sandboxFight' && (
        <FightScreen
          playerRun={screen.player.run}
          playerSquad={screen.player.squad}
          aiRun={screen.ai.run}
          aiSquad={screen.ai.squad}
          playerRelicIds={screen.playerRelics}
          xpGained={0}
          equipmentReward={null}
          onResolved={() => setScreen({ kind: 'sandboxBattle' })}
        />
      )}

      {screen.kind === 'trialsDev' && (
        <TrialsDevScreen
          onFight={(playerTrialId, opponentTrialId) => {
            const opponent = trials[opponentTrialId];
            setScreen({
              kind: 'trialsFight',
              player: constructedSide(constructedContent, trials[playerTrialId].team),
              ai: constructedSide(constructedContent, opponent.team, opponent.leads),
            });
          }}
          onClose={() => setScreen({ kind: 'title' })}
        />
      )}

      {screen.kind === 'constructed' && (
        <ConstructedScreen
          teams={profile.constructedTeams}
          unlocked={screen.unlockAll ? new Set(Object.keys(heroes)) : constructedHeroIds(profile)}
          startTeam={screen.startTeam ?? null}
          cleared={new Set(profile.trialsCleared)}
          notice={screen.notice ?? null}
          onChangeTeams={handleChangeTeams}
          onFightTrial={(team, trialId, teamIndex) => {
            const trial = trials[trialId];
            setScreen({
              kind: 'constructedFight',
              player: constructedSide(constructedContent, team),
              ai: constructedSide(constructedContent, trial.team, trial.leads),
              locationId: locationForType(trial.type),
              teamIndex,
              trialId,
              unlockAll: screen.unlockAll,
            });
          }}
          onClose={() => setScreen({ kind: 'title' })}
        />
      )}

      {screen.kind === 'constructedFight' && (
        <FightScreen
          playerRun={screen.player.run}
          playerSquad={screen.player.squad}
          aiRun={screen.ai.run}
          aiSquad={screen.ai.squad}
          xpGained={0}
          equipmentReward={null}
          aiPilot
          onResolved={(outcome) => handleTrialResolved(outcome, screen.trialId, screen.teamIndex, !!screen.unlockAll)}
          onExitToTitle={() => setScreen({ kind: 'constructed', startTeam: screen.teamIndex, unlockAll: screen.unlockAll })}
        />
      )}

      {screen.kind === 'gauntlet' && (
        <GauntletScreen
          run={profile.gauntlet}
          stars={profile.evolutionStars}
          freeEntry={freeEntryAvailable(profile, localDay(Date.now()))}
          balance={stardustBalance(profile, starShopCatalog)}
          entered={profile.gauntletEntered}
          clears={profile.gauntletClears}
          result={screen.result ?? null}
          notice={screen.notice ?? null}
          opponent={gauntletOpponentTeam}
          onEnter={handleEnterGauntlet}
          onVersus={() => setScreen({ kind: 'versus' })}
          onDraft={(offerIndex) =>
            setProfile(
              updateProfile((current) =>
                current.gauntlet ? { ...current, gauntlet: draftPick(gauntletContent, Object.keys(heroPool(heroes, current.purchases)), current.evolutionStars, current.gauntlet, offerIndex) } : current
              )
            )
          }
          onFight={handleGauntletFight}
          onRetire={handleRetireGauntlet}
          onDismissResult={() => setScreen({ kind: 'gauntlet' })}
          onClose={() => setScreen({ kind: 'title' })}
        />
      )}

      {screen.kind === 'gauntletFight' && (
        <FightScreen
          playerRun={screen.player.run}
          playerSquad={screen.player.squad}
          aiRun={screen.ai.run}
          aiSquad={screen.ai.squad}
          xpGained={0}
          equipmentReward={null}
          aiPilot={screen.aiPilot}
          onResolved={(outcome) => handleGauntletResolved(outcome)}
          onExitToTitle={() => handleGauntletResolved('loss', 'You conceded — it counts as a loss.')}
          exitLabel="Concede the fight"
        />
      )}

      {screen.kind === 'versus' && <VersusScreen owned={Object.keys(heroPool(heroes, profile.purchases))} local={screen.local} onClose={() => setScreen({ kind: 'title' })} />}

      {screen.kind === 'tutorial' && (
        <TutorialScreen
          welcome={WELCOME_TIP}
          exitLabel={TUTORIAL_EXIT}
          onFinished={handleTutorialDone}
          onQuit={() => setScreen({ kind: 'title' })}
          onPlace={setStoryPlaceId}
          onFighting={setTutorialFighting}
        />
      )}

      {screen.kind === 'trialsFight' && (
        <FightScreen
          playerRun={screen.player.run}
          playerSquad={screen.player.squad}
          aiRun={screen.ai.run}
          aiSquad={screen.ai.squad}
          xpGained={0}
          equipmentReward={null}
          onResolved={() => setScreen({ kind: 'trialsDev' })}
          aiPilot
          onExitToTitle={() => setScreen({ kind: 'trialsDev' })}
        />
      )}

      {screen.kind === 'statusTestFight' && (
        <FightScreen
          playerRun={screen.player.run}
          playerSquad={screen.player.squad}
          aiRun={screen.ai.run}
          aiSquad={screen.ai.squad}
          xpGained={0}
          equipmentReward={null}
          onResolved={() => setScreen({ kind: 'title' })}
        />
      )}

      {screen.kind === 'lore' && (
        <LoreScreen
          title={screen.title}
          cards={screen.cards}
          onDone={() => {
            markTipSeen(screen.tipId);
            setScreen(screen.next);
          }}
        />
      )}

      {screen.kind === 'draft' && <DraftScreen optionIds={screen.optionIds} onConfirm={handleDraftConfirm} />}

      {screen.kind === 'pactSeal' && (
        <PactSealScreen run={playerRun} onContinue={() => enterAct()} />
      )}


      {/* A run saved on the old Blessing screen picks up on the forging that replaced it. */}
      {screen.kind === 'blessing' && <PactForging heroIds={playerRun.roster.map((entry) => entry.heroId)} onDone={() => setScreen({ kind: 'pactSeal' })} />}

      {screen.kind === 'herald' && <HeraldScreen company={heraldCompany(screen.next, playerRun.brokenSeals)} onContinue={() => setScreen(screen.next)} />}


      {screen.kind === 'titanBound' && <TitanBoundScreen run={playerRun} onContinue={() => setScreen(screen.next)} />}

      {screen.kind === 'actIntro' && (
        <ActIntroScreen
          run={playerRun}
          location={locationForAct(playerRun.locationIds, playerRun.actNumber)}
          onEnter={handleEnterAct}
        />
      )}

      {screen.kind === 'map' && (
        <MapScreen
          run={playerRun}
          onRunChange={setPlayerRun}
          onSelectNode={handleSelectNode}
          onSaveAndQuit={() => setScreen({ kind: 'title' })}
          onAbandonRun={handleAbandonRun}
          saveTrouble={saveTrouble === 'ok' ? null : SAVE_TROUBLE_LINES[saveTrouble]}
        />
      )}

      {screen.kind === 'fight' && (
        <FightScreen
          playerRun={playerRun}
          playerSquad={screen.squad}
          aiRun={screen.encounter.run}
          aiSquad={screen.encounter.squad}
          playerRelicIds={playerRun.relics}
          xpGained={screen.xpGained}
          levelSeed={screen.levelSeed}
          equipmentReward={screen.equipmentRewardId ? equipment[screen.equipmentRewardId] ?? null : null}
          consumableReward={screen.consumableReward}
          gemReward={screen.gemReward}
          initialSnapshot={resumedCombat?.screen === screen ? resumedCombat.snapshot : undefined}
          onCommandPhase={handleCommandPhase}
          onResolved={(outcome, finalState, consumablesUsed, mvp) =>
            handleFightResolved(
              screen.nodeId,
              screen.equipmentRewardId ? equipment[screen.equipmentRewardId] ?? null : null,
              screen.consumableReward,
              screen.gemReward,
              screen.encounter,
              outcome,
              consumablesUsed,
              koRosterIdsOf(finalState, 'A'),
              finalState,
              screen.levelSeed,
              mvp
            )
          }
          mvpRules={
            playerRun.map!.nodes[screen.nodeId].type === 'finale'
              ? undefined
              : {
                  ineligible: new Set(playerRun.roster.filter((entry) => entry.xp >= MAX_XP).map((entry) => entry.rosterId)),
                  lastMvpRosterId: playerRun.lastMvpRosterId ?? undefined,
                }
          }
          onSaveAndQuit={() => setScreen({ kind: 'title' })}
          onAbandonRun={handleAbandonRun}
          saveTrouble={saveTrouble === 'ok' ? null : SAVE_TROUBLE_LINES[saveTrouble]}
          tips={{ nodeType: playerRun.map!.nodes[screen.nodeId].type, seenIds: profile.seenTipIds, onSeen: markTipSeen }}
          cinematicWin={playerRun.map!.nodes[screen.nodeId].type === 'finale'}
        />
      )}

      {screen.kind === 'quickBattle' && (
        <FightScreen
          playerRun={screen.player.run}
          playerSquad={screen.player.squad}
          aiRun={screen.ai.run}
          aiSquad={screen.ai.squad}
          xpGained={0}
          equipmentReward={null}
          onResolved={() => setScreen({ kind: 'title' })}
          /* No run behind a Quick Battle: a plain one-tap exit, not the armed quit run fights get. */
          onExitToTitle={() => setScreen({ kind: 'title' })}
        />
      )}

      {screen.kind === 'camp' && (
        <CampNodeScreen
          run={playerRun}
          doorIds={screen.doorIds}
          chosen={screen.chosen}
          onMended={(door, next) => {
            setPlayerRun(next);
            setScreen((at) => (at.kind === 'camp' ? { ...at, chosen: door } : at));
          }}
          onEnter={(door, step) => {
            // The node is walked as a door is entered, so every piece after can hand back to the map.
            setPlayerRun((run) => advanceToNode(run, screen.nodeId));
            setScreen(campStep(screen.nodeId, screen.doorIds[door], step, randomSeed()));
          }}
        />
      )}

      {screen.kind === 'campDoor' && campDoorPiece(screen)}

      {screen.kind === 'heroFightPick' && (
        <HeroFightPickScreen
          offers={heroFightOffers(screen.nodeId)}
          onPick={(type) => handlePickHeroFight(screen.nodeId, type)}
          onBack={() => setScreen({ kind: 'map' })}
        />
      )}

      {screen.kind === 'copyPick' && (
        <CopyPickScreen
          run={playerRun}
          candidates={screen.candidates}
          seed={playerRun.encountersWon}
          onRunChange={(next) => {
            setPlayerRun(next);
            setScreen((at) => (at.kind === 'copyPick' ? { ...at, settled: true } : at));
          }}
          onContinue={() => setScreen(screen.next)}
        />
      )}

      {screen.kind === 'copyNode' && (
        <CopyNodeScreen
          key={screen.seed}
          run={playerRun}
          seed={screen.seed}
          onRunChange={(next) => {
            setPlayerRun(next);
            setScreen((at) => (at.kind === 'copyNode' ? { ...at, settled: true } : at));
          }}
          onContinue={() => handleNodeContinue(screen.nodeId)}
        />
      )}

      {screen.kind === 'recruitNode' && (
        <RecruitNodeScreen
          key={screen.seed}
          run={playerRun}
          offers={recruitOffers(screen.seed)}
          entryFor={(type) => recruitEntryFor(screen.seed, type)}
          pickedType={screen.pickedType ?? null}
          onPick={(type) => setScreen((at) => (at.kind === 'recruitNode' ? { ...at, pickedType: type } : at))}
          onRunChange={(next) => {
            setPlayerRun(next);
            setScreen((at) => (at.kind === 'recruitNode' ? { ...at, settled: true } : at));
          }}
          onContinue={() => handleNodeContinue(screen.nodeId)}
        />
      )}

      {screen.kind === 'reward' && (
        <NodeRewardScreen
          nodeType={screen.nodeType}
          run={playerRun}
          onRunChange={settlingRunChange(screen)}
          onContinue={() => handleNodeContinue(screen.nodeId)}
          seed={screen.seed}
        />
      )}

      {screen.kind === 'scrolls' && (
        <GemNodeScreen
          run={playerRun}
          onRunChange={setPlayerRun}
          plan={screen.plan}
          onDone={() => (screen.nodeId ? handleNodeContinue(screen.nodeId) : setScreen(screen.next))}
          progress={screen.progress}
          onProgress={(progress: ScrollProgress) => setScreen((at) => (at.kind === 'scrolls' ? { ...at, progress } : at))}
        />
      )}

      {screen.kind === 'manaWell' && (
        <ManaWellScreen run={playerRun} onRunChange={settlingRunChange(screen)} onContinue={() => handleNodeContinue(screen.nodeId)} />
      )}

      {screen.kind === 'blessingShrine' && (
        <BlessingShrineScreen run={playerRun} onRunChange={settlingRunChange(screen)} onContinue={() => handleNodeContinue(screen.nodeId)} />
      )}

      {screen.kind === 'forge' && (
        <ForgeNodeScreen run={playerRun} onRunChange={settlingRunChange(screen)} onContinue={() => handleNodeContinue(screen.nodeId)} />
      )}

      {screen.kind === 'leyLine' && (
        <LeyLineScreen run={playerRun} onRunChange={settlingRunChange(screen)} onContinue={() => handleNodeContinue(screen.nodeId)} />
      )}

      {screen.kind === 'rest' && (
        <RestNodeScreen run={playerRun} onRunChange={settlingRunChange(screen)} onContinue={() => handleNodeContinue(screen.nodeId)} />
      )}

      {screen.kind === 'itemWho' && (
        <ItemWhoScreen key={`${screen.itemId}:${whoScreensBehind(screen.next)}`} run={playerRun} itemId={screen.itemId} upcoming={whoQueue(screen.next)} onRunChange={settlingRunChange(screen)} onDone={() => setScreen(screen.next)} />
      )}


      {screen.kind === 'eliteBoon' && (
        <BoonNodeScreen key={screen.seed} run={playerRun} onRunChange={settlingRunChange(screen)} onContinue={() => setScreen(screen.next)} seed={screen.seed} />
      )}

      {screen.kind === 'boonNode' && (
        <BoonNodeScreen run={playerRun} onRunChange={settlingRunChange(screen)} onContinue={() => handleNodeContinue(screen.nodeId)} seed={screen.seed} />
      )}

      {screen.kind === 'tutorNode' && (
        <TutorNodeScreen run={playerRun} onRunChange={settlingRunChange(screen)} onContinue={() => handleNodeContinue(screen.nodeId)} seed={screen.seed} />
      )}

      {screen.kind === 'mentorNode' && (
        <MentorNodeScreen
          run={playerRun}
          onRunChange={settlingRunChange(screen)}
          onContinue={(line) => {
            handleNodeContinue(screen.nodeId);
            // The levels the Mentor paid may owe a move or the signature: the level-up screen pays it.
            if (line && levelPayoffOwed(playerRun, line.rosterId)) setScreen({ kind: 'levelUp', report: [line], next: { kind: 'map' }, seed: randomSeed() });
          }}
          seed={screen.seed}
        />
      )}

      {screen.kind === 'event' &&
        runEvents[screen.eventId] &&
        (() => {
          const { nodeId, eventId, seed } = screen;
          const onEventRunChange = settlingRunChange(screen);
          return (
            <RoadGate run={playerRun} place icon art={eventIcon(eventId)} name={runEvents[eventId].name} lines={[runEvents[eventId].flavor]}>
              <EventNodeScreen
                event={runEvents[eventId]}
                run={playerRun}
                onRunChange={onEventRunChange}
                seed={seed}
                onGrantEquipment={(itemIds, base) => handleClaimEquipment(nodeId, itemIds, base)}
                onRecruited={(heroId) => setRecruitFanfare({ heroId, source: 'event' })}
                onContinue={() => handleNodeContinue(nodeId)}
              />
            </RoadGate>
          );
        })()}

      {screen.kind === 'levelUp' && (
        <LevelUpScreen
          run={playerRun}
          onRunChange={setPlayerRun}
          report={screen.report.filter((hero) => playerRun.roster.some((entry) => entry.rosterId === hero.rosterId))}
          onContinue={() => setScreen(screen.next)}
          memory={{
            seed: screen.seed,
            taken: screen.taken ?? [],
            onTaken: (taken) => setScreen((at) => (at.kind === 'levelUp' ? { ...at, taken } : at)),
            asking: screen.asking ?? null,
            onAsking: (asking) =>
              setScreen((at) => {
                if (at.kind !== 'levelUp') return at;
                const { asking: _closed, ...rest } = at;
                return asking ? { ...rest, asking } : rest;
              }),
          }}
        />
      )}



      {screen.kind === 'guardianBanner' && (
        <GuardianBannerScreen run={playerRun} onRunChange={settlingRunChange(screen)} onContinue={() => setScreen(screen.next)} />
      )}

      {screen.kind === 'patronNode' && (
        <PatronNodeScreen
          key={`${screen.patronId}:${screen.rung}`}
          run={playerRun}
          patronId={screen.patronId}
          rung={screen.rung}
          stepsDone={screen.stepsDone ?? 0}
          seed={screen.seed}
          onStep={(next, stepsDone) => {
            setPlayerRun(next);
            setScreen((at) => (at === screen ? { ...screen, stepsDone } : at));
          }}
          onContinue={() => (screen.nodeId ? handleNodeContinue(screen.nodeId) : setScreen(screen.next))}
        />
      )}

      {screen.kind === 'patronCapstone' && <PatronCapstoneScreen run={playerRun} candidates={screen.candidates} onChoose={(id) => startCapstone(id, screen.next)} />}

      {screen.kind === 'academyNode' && (
        <AcademyNodeScreen run={playerRun} onRunChange={settlingRunChange(screen)} onContinue={() => handleNodeContinue(screen.nodeId)} seed={screen.seed} />
      )}

      {screen.kind === 'champions' && <ChampionScreen run={playerRun} stars={championStars} onContinue={() => setScreen({ kind: 'runComplete' })} />}

      {/* `runOutcome` is set in the layout effect above, so it is already there on the first paint. */}
      {(screen.kind === 'runComplete' || screen.kind === 'runFailed') && runOutcome && (
        <RunSummaryScreen
          outcome={screen.kind === 'runComplete' ? 'win' : 'loss'}
          run={playerRun}
          profileBefore={runOutcome.before}
          profileAfter={runOutcome.after}
          onNewRun={() => handleStartNewRun(playerRun.cycle)}
          onReturnToTitle={() => setScreen({ kind: 'title' })}
        />
      )}

      {recruitFanfare && (
        <RecruitFanfare
          heroId={recruitFanfare.heroId}
          source={recruitFanfare.source}
          onDone={() => setRecruitFanfare(null)}
        />
      )}

      {/* The first-time tip for whatever screen is up. Last in the tree so it paints above
          everything; FightScreen mounts its own for the mid-fight tips. Held back while a recruit's
          fanfare plays, so the two never stack. */}
      {/* The install card, once an account, over the title on its first launch — ahead of any
          play, since an iPhone's Home Screen app does not share the browser's storage. */}
      {screen.kind === 'title' && launchDone && installPlatform && !profile.seenTipIds.includes(INSTALL_TIP_ID) && (
        <InstallOverlay platform={installPlatform} onDone={() => markTipSeen(INSTALL_TIP_ID)} />
      )}
      {saveTrouble !== 'ok' && !saveTroubleSeen && screen.kind !== 'title' && (
        <SaveTroubleBanner line={SAVE_TROUBLE_LINES[saveTrouble]} onDismiss={() => setSaveTroubleSeen(true)} />
      )}
      {(() => {
        if (recruitFanfare) return null;
        const tip = firstUnseenTip(SCREEN_TIPS, screenTipIds(screen), profile.seenTipIds);
        if (!tip) return null;
        return <TipOverlay key={tip.id} tip={tip} onDone={() => markTipSeen(tip.id)} />;
      })()}
      {/* Last, so it sits over the title (and any tip) while it fades off them. */}
      {!launchDone && <LaunchScreen onReveal={() => setLaunched(true)} onDone={() => setLaunchDone(true)} />}
    </div>
    </ProfileProvider>
    </LocationProvider>
  );
}
