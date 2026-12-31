import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactElement } from 'react';
import { rosterHeroes, allCombatants, campaignProgression } from '../../data/content';
import { moves } from '../../data/moves';
import { enemies } from '../../data/enemies';
import { locations } from '../../data/locations';
import type { CombatState } from '../../engine/state';
import { levelOf } from '../../run/growth';
import { rosterEntryTypes } from '../../run/progression';
import { typeChart } from '../../data/typechart';
import {
 
  INTERLUDES,
  KEEPER_LESSON,
  interludeEncounter,
  interludeOpen,
  interludeTeam,
  unpickedStarters,
  interludeWon,
  winInterlude,
  type Interlude,
  campaignDungeon,
  createCampaign,
  currentFloor,
  currentStops,
  openBox,
  takeItem,
  floorEncounter,
  guideEntry,
  joinHero,
  openingDue,
  STARTING_LEVEL,
  isGuided,
  tutorialEncounter,
  practiceDue,
  practiceEncounter,
  winPractice,
  takeBounty,
  winTutorial,
  loseExpedition,
  partyEntries,
  chapterChoice,
  dungeonBefore,
  dungeonOpen,
  pickChapter,
  rankOpen,
  restFloor,
  startExpedition,
  winFloor,
  TRUE_ENDING_RANK,
  type CampaignState,
  type FloorEncounter,
  type HeroGrowth,
} from '../../run/campaign';
import { FightScreen } from '../combat/FightScreen';
import { ManualModeContext } from '../shared/ManualPages';
import { ReferenceOverlay } from '../shared/ReferenceOverlay';
import { LocationProvider } from '../shared/LocationContext';
import { HeroPortrait } from '../shared/HeroPortrait';
import { TypeBadge } from '../shared/TypeBadge';
import { PlateButton } from '../shared/PlateButton';
import { PlayKey } from './PlayKey';
import { getTypeColorRgb } from '../combat/typeColors';
import { WHEEL_ELEMENTS } from '../../data/typechart';
import { locationBackdrop } from '../shared/locationBackdrops';
import { hasMusic, setTrack } from '../../audio/music';
import { campaignSaveFailing, flushCampaign, loadCampaign, onCampaignSaveHealth, storeCampaign } from '../../app/campaignStorage';
import { SaveTroubleBanner } from '../run/SaveTroubleBanner';
import { UnreadableSave } from './UnreadableSave';
import type { FightSource } from '../../app/campaignRecords';
import { useCampaignTelemetry } from '../../app/useCampaignTelemetry';
import { campaignIcon, essenceIcon, type CampaignIconId } from './campaignIcons';
import { playSfx } from '../../audio/sfx';
import { CampaignHaul } from './CampaignHaul';
import { ItemCard } from './ItemSlot';
import { MovesScreen } from './MovesScreen';
import { PartyTab, type PartyMode } from './PartyTab';
import { EssenceTab, essenceWaiting } from './EssenceTab';
import { useWearLooks } from '../shared/looks';
import { ShopTab } from './ShopTab';
import { SketchbookTab, sketchbookOpen, sketchbookWaiting } from './SketchbookTab';
import { shopOpen } from '../../run/campaignShop';
import { FoundCard } from './TreasurePage';
import { FOUND_TREASURES } from '../../data/treasures';
import { DungeonTrail } from './DungeonTrail';
import { ExploreScreen } from './explore/ExploreScreen';
import { FindsLeft } from './explore/FindsLeft';
import { Roadblocks } from './explore/Roadblocks';
import { fellBack } from '../../run/fightGoals';
import { fallBack, gateShut, isFirstFight, keeperAhead, knownGates, mapOf, memoryOf, pathsOf, startWalk, stopAhead } from '../../run/campaignMap';
import type { Dungeon } from '../../data/dungeons';
import type { LocationMap } from '../../data/maps/types';
import { EssenceBoxOpen } from './EssenceBoxOpen';
import { CampScene } from './CampScene';
import { OpeningCutscene } from './OpeningCutscene';
import { QuillArrival } from './QuillArrival';
import { BookEnding, type CreditLine } from './BookEnding';
import { essenceGiftWaiting, welcomeHome } from '../../run/campaignCamp';
import { equipment } from '../../data/equipment';
import { eraseAllData } from '../../app/profileStorage';
import { useArmedTap } from '../shared/useArmedTap';
import { BountyPick } from './BountyPick';
import { SetOutPage } from './SetOutPage';
import { FirstDoodles } from './FirstDoodles';
import { FreeFang } from './FreeFang';
import { JoinScene } from './JoinScene';
import { hasRoad } from './Road';
import { RoadRescue } from './RoadRescue';
import { WipeLayer, wipeTo } from './Wipe';
import { CleanHero } from './CleanHero';
import { cleanHero, cleanPrice, meetFang, paintHeld } from '../../run/campaignCleaning';
import { HeroHome } from './HeroHome';
import { SableScene } from './SableScene';
import { SABLE, SABLE_LAST } from '../../data/sableLines';
import { SABLE_LESSON, saveFromSable, sableEncounter, sableStep, winSable } from '../../run/sable';
import type { Wash } from './PaintWash';
import { ChoiceIntro, RescueIntro } from './RescueIntro';
import { KeeperScene } from './KeeperScene';
import { RestScene } from './RestScene';
import type { RosterEntry } from '../../run/state';
import { RescuePips } from './InkBlot';
import { INKED_LOOK } from '../../data/looks';
import { CHOICE_LESSON, choiceLesson, FIRST_RESCUE_ID, RESCUE_LESSON, rescueLesson, rescueTally } from '../../run/campaignRescue';
import { chapterLock, ROMAN, chapterName, pageTier, sealClass } from './bookPages';
import { Coach, type CoachStep } from './Coach';
import { LessonCoach, lessonFor } from './lessons';
import { FIGHT_TIPS, RUNES_TIP_ID } from '../../data/tips';
import { ReaderAtFire, ReaderIntro } from './ReaderIntro';
import { ReaderSplash } from './ReaderSplash';
import { readerPortrait } from '../shared/readerArt';
import { ChapterChoice } from './ChapterChoice';
import type { Gym, GymBout } from '../../data/gyms';
import { boutLevel, boutOpen, boutWon, gymAt, gymEncounter, heldInInk, meetReader, nextBout, READER_LESSON, readerAtFire, readerLesson, winBout } from '../../run/gyms';
import { QUILL_INTERLUDE } from '../../data/quillLines';
import { HubGlyph } from '../shared/nodeIcons';
import { AudioSettings } from '../shared/AudioSettings';
import { OfflineStatus } from '../shared/OfflineStatus';
import { guidedFirstFloor, practiceGuide, switchLesson, tutorialGuide } from '../../run/campaignTutorial';
import { APPRENTICE_NAME, apprenticeId } from '../../data/apprentice';
import './panels.css';
import './campaign.css';
import './ExpeditionBook.css';

const content = { heroes: rosterHeroes, moves, progression: campaignProgression };


type Tab = 'shop' | 'party' | 'essence' | 'base' | 'sketchbook';
const TABS: readonly { id: Tab; label: string; icon: CampaignIconId }[] = [
  { id: 'shop', label: 'Shop', icon: 'tabShop' },
  { id: 'party', label: 'Party', icon: 'tabParty' },
  { id: 'base', label: 'Camp', icon: 'tabCamp' },
  { id: 'essence', label: 'Essence', icon: 'tabEssence' },
  { id: 'sketchbook', label: 'Sketchbook', icon: 'tabSketchbook' },
];

type View =
  | { kind: 'home'; tab: Tab; focus?: string }
  | { kind: 'moves'; rosterId: string; picked?: string }
  | { kind: 'chapters' }
  | { kind: 'lockIn'; dungeonId: string; rank: number }
  | { kind: 'dungeon' }
  | { kind: 'fight'; fight: FloorEncounter }
  | { kind: 'floorWon'; report: HeroGrowth[]; paint: number; cleared: boolean; essence: Record<string, number>; freed: string | null; saved: string | null; item: string | null; materials: Record<string, number>; ending?: Ending; keeper?: boolean }
  | { kind: 'keeperSaved' }
  | { kind: 'missed'; fight: FloorEncounter }
  | { kind: 'ending'; truly: boolean }
  | { kind: 'tutorial'; again: boolean }
  | { kind: 'tutorialFight'; fight: FloorEncounter }
  | { kind: 'tutorialWon'; report: HeroGrowth[]; paint: number }
  | { kind: 'practiceIntro'; heroId: string; again: boolean }
  | { kind: 'practiceFight'; fight: FloorEncounter }
  | { kind: 'practiceWon'; report: HeroGrowth[] }
  | { kind: 'sable'; step: 'fight' | 'save' }
  | { kind: 'sableFight'; fight: FloorEncounter }
  | { kind: 'sableWon'; report: HeroGrowth[] }
  | { kind: 'challenge'; interlude: Interlude; again: boolean }
  | { kind: 'challengeFight'; interlude: Interlude; fight: FloorEncounter }
  | { kind: 'challengeWon'; interlude: Interlude; report: HeroGrowth[]; joined: string[] }
  | { kind: 'challengeJoin'; interlude: Interlude; joined: string[] }
  | { kind: 'gym'; gym: Gym; bout: GymBout; again: boolean }
  | { kind: 'gymFight'; gym: Gym; bout: GymBout; fight: FloorEncounter }
  | { kind: 'gymWon'; gym: Gym; bout: GymBout; report: HeroGrowth[]; paint: number; joined: string[] }
  | { kind: 'gymDone'; gym: Gym; bout: GymBout; joined: string[] }
  | { kind: 'clean'; heroId: string; freed: boolean; back: View }
  | { kind: 'heroHome'; heroIds: string[]; back?: View; wash?: Wash; go?: string }
  | { kind: 'rested'; party: readonly RosterEntry[]; locationId: string }
  | { kind: 'opened'; essence: Record<string, number> }
  | { kind: 'found'; itemId: string }
  | { kind: 'treasure'; treasureId: string }
  | { kind: 'defeat'; unsecuredLost: number; bankLost: number; lostHero: string | null };

const GO = '.cmp-coach-go :is(.plate-cta, .big-key)';

/** The fight on screen, as the play data names it. */
function fightOn(view: View): FightSource | null {
  switch (view.kind) {
    case 'fight':
      return { of: 'walk', fight: view.fight };
    case 'gymFight':
      return { of: 'reader', fight: view.fight, gym: view.gym, bout: view.bout };
    case 'challengeFight':
      return { of: 'quill', fight: view.fight, interlude: view.interlude };
    case 'tutorialFight':
      return { of: 'tutorial', fight: view.fight };
    case 'practiceFight':
      return { of: 'practice', fight: view.fight };
    case 'sableFight':
      return { of: 'sable', fight: view.fight };
    default:
      return null;
  }
}

/** The practice's lead-in: the hero just freed, on the first chapter's ground. */
function practiceIntro(state: CampaignState, again = false): View {
  return { kind: 'practiceIntro', heroId: partyEntries(state)[1].heroId, again };
}

/** Home, or wherever the player was bound, unless Sable is in the road. */
function homeward(state: CampaignState, bound: View = { kind: 'home', tab: 'base' }): View {
  const step = sableStep(state);
  return step ? { kind: 'sable', step } : bound;
}

/** The Guardian, and which of the party it fears. */
function guardianLine(state: CampaignState, dungeon: Dungeon): string {
  const hits = (t: string) => (typeChart[t]?.[dungeon.drops[0]] ?? 1) > 1;
  const entry = partyEntries(state).find((e) => rosterEntryTypes(rosterHeroes[e.heroId], e).some(hits));
  const striker = entry && rosterHeroes[entry.heroId].name;
  const element = entry && rosterEntryTypes(rosterHeroes[entry.heroId], entry).find(hits);
  return striker ? `The Guardian. ${striker}'s ${element} attacks hit it hard: keep ${striker} in the fight.` : 'The Guardian! Nothing is strong against it, so bring everyone and wear it down.';
}

/** The guided walk of a map: it points and never holds, since where to go is the player's. */
function walkStep(state: CampaignState, dungeon: Dungeon, map: LocationMap): CoachStep | null {
  const walk = state.expedition!.walk!;
  const key = '.xp-dock .big-key';
  if (walk.toward) return { point: key, free: true, line: stopAhead(state, rosterHeroes, dungeon)?.kind === 'boss' ? guardianLine(state, dungeon) : undefined };
  const { kind } = map.spots[walk.at];
  if (kind === 'rest') return { point: key, free: true };
  const { walked } = memoryOf(state, map);
  const ways = pathsOf(map).filter((p) => p.from === walk.at);
  if (!ways.some((p) => !p.gate && !walked.includes(p.key))) return null;
  if (kind === 'camp') return { point: '.xp-next', free: true, line: "Tap the path ahead and we'll walk there. The Guardian waits at the far end." };
  const starter = rosterHeroes[state.roster[0].heroId];
  const own = ways.find((p) => p.gate?.needs === starter.types[0]);
  if (!own) return null;
  return gateShut(state, dungeon, map, own.gate!)
    ? { point: `.xp-badge[data-gate="${own.gate!.id}"]`, free: true, line: `Each of these ways wants an element to open it. ${starter.name} is ${starter.types[0]}, so that one's ours!` }
    : { point: key, free: true, quiet: true, line: "Anything we can't open can wait. Every path stays here for when we come back." };
}

/** The guided opening, until the first dungeon's Rank I falls: the one tap each screen asks for (docs/campaign-tutorial.md). */
function coachStep(state: CampaignState, view: View): CoachStep | null {
  if (!isGuided(state) || (view.kind === 'home' && openingDue(state))) return null;
  switch (view.kind) {
    case 'tutorialWon':
    case 'practiceWon':
    case 'lockIn':
    case 'rested':
    case 'opened':
    case 'found':
    case 'floorWon':
    case 'defeat':
      return { point: GO };
    case 'home': {
      if (practiceDue(state)) return view.tab === 'base' ? { point: '.cmp-venture', line: "Before we go anywhere, let's see what Fang can do." } : { point: '.cmp-tab[data-tab="base"]' };
      return view.tab === 'base' ? { point: '.cmp-venture', line: state.expeditions === 0 ? "A party of two. Wild's Edge is the first chapter of his book, and it starts right behind this camp." : "Everyone's rested. Shall we go back to Wild's Edge?" } : { point: '.cmp-tab[data-tab="base"]' };
    }
    case 'chapters':
      return { point: `.xb-seal[data-rank="${state.order[0]}:1"]`, line: "Wild's Edge. Beat the Guardian at its far end, and the next chapter opens." };
    case 'dungeon': {
      const expedition = state.expedition;
      const map = expedition?.walk && mapOf(expedition.dungeonId);
      if (map) return walkStep(state, campaignDungeon(state, expedition.dungeonId), map);
      // A fork is the player's to choose: the coach lets go of the screen.
      if (!expedition || currentStops(state).length > 1) return null;
      const dungeon = campaignDungeon(state, expedition.dungeonId);
      const floor = currentFloor(state, dungeon);
      if (floor === 'boss') return { point: GO, line: guardianLine(state, dungeon) };
      return { point: GO, line: expedition.floor === 0 ? 'One fight at a time. The Guardian waits at the end of the path.' : undefined };
    }
    default:
      return null;
  }
}

export function CampaignApp({ onExit }: { onExit: () => void }) {
  return (
    <ManualModeContext.Provider value="campaign">
      <Campaign onExit={onExit} />
      <WipeLayer />
      <SaveTrouble />
    </ManualModeContext.Provider>
  );
}

const useSaveFailing = () => useSyncExternalStore(onCampaignSaveHealth, campaignSaveFailing);

function SaveTrouble() {
  const failing = useSaveFailing();
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (!failing) setSeen(false);
  }, [failing]);
  return failing && !seen ? <SaveTroubleBanner line={SAVE_FAILING_LINE} onDismiss={() => setSeen(true)} /> : null;
}

const SAVE_FAILING_LINE = "Your game isn't saving: this device may be out of storage space. You can play on, but closing the game now loses what you do next.";

function Campaign({ onExit }: { onExit: () => void }) {
  const [loaded] = useState(loadCampaign);
  const [state, setState] = useState<CampaignState | null>(loaded.kind === 'loaded' ? loaded.state : null);
  const [startingOver, setStartingOver] = useState(false);
  const [view, setView] = useState<View>(() => (state?.expedition ? { kind: 'dungeon' } : state?.tutorial ? { kind: 'tutorial', again: false } : { kind: 'home', tab: 'base' }));
  const [partyMode, setPartyMode] = useState<PartyMode>('team');

  const [openingSeen, setOpeningSeen] = useState(false);

  useEffect(() => {
    if (state) storeCampaign(state);
  }, [state]);
  useEffect(() => {
    const hidden = () => {
      if (document.visibilityState === 'hidden') flushCampaign();
    };
    window.addEventListener('pagehide', flushCampaign);
    document.addEventListener('visibilitychange', hidden);
    return () => {
      window.removeEventListener('pagehide', flushCampaign);
      document.removeEventListener('visibilitychange', hidden);
    };
  }, []);
  const recorder = useCampaignTelemetry(state, view.kind === 'home' ? view.tab : view.kind, fightOn(view));
  // The hero in the ink fights in ink: a rescue, or a Reader's own beside the Guardian until the player holds one.
  const inkedId = view.kind === 'fight' && state?.expedition ? (view.fight.boss ? heldInInk(state, state.expedition.dungeonId) : (view.fight.spot?.stop ?? currentStops(state)[view.fight.stopIndex ?? 0])?.heroId) : undefined;
  const wearing = useMemo(() => (inkedId ? { ...state?.wearing, [inkedId]: INKED_LOOK.id } : state?.wearing), [state?.wearing, inkedId]);
  useWearLooks(wearing);

  const dungeon = state?.expedition ? campaignDungeon(state, state.expedition.dungeonId) : null;
  const location = dungeon ? locations[dungeon.locationId] : null;

  const track = !state && !openingSeen ? 'opening' : view.kind === 'fight' ? (view.fight.boss ? 'boss' : inkedId ? 'inkedHero' : 'battle') : view.kind === 'tutorialFight' || view.kind === 'practiceFight' ? 'battle' : view.kind === 'challengeFight' || view.kind === 'sable' || view.kind === 'sableFight' ? 'boss' : view.kind === 'gym' || view.kind === 'gymFight' ? 'reader' : location && hasMusic(location.id) ? location.id : state && !state.tutorial && view.kind !== 'ending' ? 'camp' : 'titleScreen';
  useEffect(() => setTrack(track), [track]);

  /** The Rune's rules, once a campaign, the first time one is on the field. */
  const fightTips = state && {
    nodeType: 'fight' as const,
    seenIds: ['bench', ...FIGHT_TIPS.map((tip) => tip.id).filter((id) => id !== RUNES_TIP_ID || state.lessons.includes(id))],
    onSeen: (id: string) => setState((s) => (s && !s.lessons.includes(id) ? { ...s, lessons: [...s.lessons, id] } : s)),
  };
  const coach = state ? coachStep(state, view) : null;
  /** The camp visit the last lesson was taught on. */
  const [taughtOn, setTaughtOn] = useState<number | null>(null);
  const picking = !!state && state.bounty > 0 && view.kind === 'home';
  /** A lesson waits for the gift in hand, unless the gift is the lesson. */
  const visiting = !!state && (state.camp.homecoming || (!!state.camp.gift && !essenceGiftWaiting(state))) && view.kind === 'home' && view.tab === 'base';
  const lesson = state && !coach && !visiting && !picking && (view.kind === 'home' || view.kind === 'moves') ? lessonFor(state, taughtOn === state.camp.visits) : null;
  const coached = (screen: ReactElement) =>
    coach && state ? (
      <>
        {screen}
        <Coach step={coach} guideHeroId={guideEntry(state, content, 0).heroId} />
      </>
    ) : lesson && state ? (
      <>
        {screen}
        <LessonCoach key={lesson.id} lesson={lesson} state={state} speaker={QUILL_PORTRAIT} onTaught={() => {
            setTaughtOn(state.camp.visits);
            setState((s) => (s && !s.lessons.includes(lesson.id) ? { ...s, lessons: [...s.lessons, lesson.id] } : s));
          }} />
      </>
    ) : (
      screen
    );

  if (!state && loaded.kind === 'unreadable' && !startingOver) return <UnreadableSave onStartOver={() => setStartingOver(true)} />;
  if (!state && !openingSeen) return <OpeningCutscene onDone={() => setOpeningSeen(true)} />;
  if (!state)
    return (
      <QuillArrival
        onPick={(heroId) => {
          setState(createCampaign(content, heroId));
          setView({ kind: 'tutorial', again: false });
        }}
      />
    );

  if (picking) return <BountyPick state={state} onTake={(type) => setState(takeBounty(state, type))} />;

  if (view.kind === 'tutorial') {
    return coached(<FirstDoodles starterId={state.roster[0].heroId} dungeon={campaignDungeon(state, state.order[0])} again={view.again} onFight={() => wipeTo(() => setView({ kind: 'tutorialFight', fight: tutorialEncounter(state, content) }))} />);
  }
  if (view.kind === 'tutorialFight') {
    const fight = view.fight;
    const guide = tutorialGuide(fight, allCombatants, moves, state.seed + 13);
    return (
      <LocationProvider location={locations[campaignDungeon(state, state.order[0]).locationId]}>
        <FightScreen
          playerRun={fight.player.run}
          playerSquad={fight.player.squad}
          aiRun={fight.ai.run}
          aiSquad={fight.ai.squad}
          xpGained={0}
          equipmentReward={null}
          onCommandPhase={recorder.onCommandPhase}
          cinematicWin
          story={guide.script}
          storyCues={guide.cues}
          onResolved={(outcome, combat) => {
            recorder.fightEnded(outcome, combat);
            if (outcome !== 'win') return setView({ kind: 'tutorial', again: true });
            const won = winTutorial(state, content, fight);
            setState(won.state);
            setView({ kind: 'tutorialWon', report: won.report, paint: won.paint });
          }}
          onExitToTitle={() => {
            recorder.fightEnded('giveUp');
            setView({ kind: 'tutorial', again: true });
          }}
          exitLabel="Start the fight again"
        />
      </LocationProvider>
    );
  }
  if (view.kind === 'tutorialWon') {
    return coached(<CampaignHaul state={state} report={view.report} paint={view.paint} cleared={false} essence={{}} continueLabel="Go on" onContinue={() => setView({ kind: 'home', tab: 'base' })} />);
  }

  if (view.kind === 'home' && openingDue(state)) {
    const met = meetFang(state);
    return coached(
      <FreeFang
        starterId={state.roster[0].heroId}
        dungeon={campaignDungeon(state, state.order[0])}
        price={cleanPrice(met)}
        onWash={(fromY) => {
          const next = cleanHero(met, content, FIRST_RESCUE_ID);
          setState(next);
          setView({ kind: 'heroHome', heroIds: [FIRST_RESCUE_ID], back: practiceIntro(next), go: 'Go on', wash: { held: paintHeld(met), price: cleanPrice(met), fromY } });
        }}
      />
    );
  }

  if (view.kind === 'practiceIntro') {
    return <JoinScene heroId={view.heroId} starterId={state.roster[0].heroId} dungeon={campaignDungeon(state, state.order[0])} again={view.again} onFight={() => wipeTo(() => setView({ kind: 'practiceFight', fight: practiceEncounter(state, content) }))} />;
  }
  if (view.kind === 'practiceFight') {
    const fight = view.fight;
    const guide = practiceGuide(fight, allCombatants, moves, state.seed + 19);
    return (
      <LocationProvider location={locations[campaignDungeon(state, state.order[0]).locationId]}>
        <FightScreen
          playerRun={fight.player.run}
          playerSquad={fight.player.squad}
          aiRun={fight.ai.run}
          aiSquad={fight.ai.squad}
          xpGained={0}
          equipmentReward={null}
          onCommandPhase={recorder.onCommandPhase}
          cinematicWin
          story={guide.script}
          storyCues={guide.cues}
          onResolved={(outcome, combat) => {
            recorder.fightEnded(outcome, combat);
            if (outcome !== 'win') return setView(practiceIntro(state, true));
            const won = winPractice(state, content, fight);
            setState(won.state);
            setView({ kind: 'practiceWon', report: won.report });
          }}
          onExitToTitle={() => {
            recorder.fightEnded('giveUp');
            setView({ kind: 'home', tab: 'base' });
          }}
          exitLabel="Leave the practice"
        />
      </LocationProvider>
    );
  }
  if (view.kind === 'practiceWon') {
    return coached(<CampaignHaul state={state} report={view.report} paint={0} cleared={false} essence={{}} continueLabel="To the camp" onContinue={() => setView({ kind: 'home', tab: 'base' })} />);
  }

  if (view.kind === 'sable') {
    return (
      <SableScene
        key={view.step}
        state={state}
        step={view.step}
        onFight={() => {
          setState({ ...state, lessons: [...new Set([...state.lessons, SABLE_LESSON])] });
          setView({ kind: 'sableFight', fight: sableEncounter(state, content) });
        }}
        onLater={() => setView({ kind: 'chapters' })}
        onSave={(heroId) => setState(saveFromSable(state, heroId))}
        onDone={(heroId) => setView({ kind: 'clean', heroId, freed: true, back: { kind: 'home', tab: 'base' } })}
      />
    );
  }
  if (view.kind === 'sableFight') {
    const { fight } = view;
    const leave = () => setView({ kind: 'sable', step: 'fight' });
    return (
      <LocationProvider location={locations[campaignDungeon(state, state.order[0]).locationId]}>
        <FightScreen
          playerRun={fight.player.run}
          playerSquad={fight.player.squad}
          aiRun={fight.ai.run}
          aiSquad={fight.ai.squad}
          tips={fightTips ?? undefined}
          reader={{ name: SABLE.name, art: SABLE.art, element: SABLE.element, easy: true, lines: { last: SABLE_LAST } }}
          xpGained={0}
          equipmentReward={null}
          onCommandPhase={recorder.onCommandPhase}
          cinematicWin
          onResolved={(outcome, combat) => {
            recorder.fightEnded(outcome, combat);
            if (outcome !== 'win') return leave();
            const won = winSable(state, content, fight);
            setState(won.state);
            setView({ kind: 'sableWon', report: won.report });
          }}
          onExitToTitle={() => {
            recorder.fightEnded('giveUp');
            leave();
          }}
          exitLabel="Leave the fight"
        />
      </LocationProvider>
    );
  }
  if (view.kind === 'sableWon') {
    return <CampaignHaul state={state} report={view.report} paint={0} cleared={false} essence={{}} continueLabel="Go on" onContinue={() => setView({ kind: 'sable', step: 'save' })} />;
  }

  if (view.kind === 'challenge') {
    const { interlude } = view;
    return coached(<ChallengeIntro state={state} interlude={interlude} again={view.again} onFight={() => setView({ kind: 'challengeFight', interlude, fight: interludeEncounter(state, content, interlude) })} onBack={() => setView({ kind: 'chapters' })} />);
  }
  if (view.kind === 'challengeFight') {
    const { fight, interlude } = view;
    return (
      <LocationProvider location={interludeGround(state, interlude)}>
        <FightScreen
          playerRun={fight.player.run}
          playerSquad={fight.player.squad}
          aiRun={fight.ai.run}
          aiSquad={fight.ai.squad}
          xpGained={0}
          equipmentReward={null}
          onCommandPhase={recorder.onCommandPhase}
          tips={fightTips ?? undefined}
          cinematicWin
          onResolved={(outcome, combat) => {
            recorder.fightEnded(outcome, combat);
            if (outcome !== 'win') return setView({ kind: 'challenge', interlude, again: true });
            const won = winInterlude(state, content, interlude, fight);
            setState(won.state);
            setView({ kind: 'challengeWon', interlude, report: won.report, joined: won.joined });
          }}
          onExitToTitle={() => {
            recorder.fightEnded('giveUp');
            setView({ kind: 'challenge', interlude, again: true });
          }}
          exitLabel="Leave the challenge"
        />
      </LocationProvider>
    );
  }
  if (view.kind === 'challengeWon') {
    const { interlude } = view;
    return coached(<CampaignHaul state={state} report={view.report} paint={0} cleared={false} essence={{}} continueLabel="Go on" onContinue={() => setView({ kind: 'challengeJoin', interlude, joined: view.joined })} />);
  }
  if (view.kind === 'gym') {
    const { gym, bout } = view;
    return (
      <ReaderSplash
        gym={gym}
        bout={bout}
        team={bout.team}
        level={boutLevel(state, gym, bout)}
        line={view.again ? 'again' : 'intro'}
        onGo={() => setView({ kind: 'gymFight', gym, bout, fight: gymEncounter(state, content, gym, bout) })}
        onBack={() => setView({ kind: 'chapters' })}
      />
    );
  }
  if (view.kind === 'gymFight') {
    const { gym, bout, fight } = view;
    const leave = () => setView({ kind: 'gym', gym, bout, again: true });
    return (
      <LocationProvider location={locations[campaignDungeon(state, gym.dungeonId).locationId]}>
        <FightScreen
          playerRun={fight.player.run}
          playerSquad={fight.player.squad}
          aiRun={fight.ai.run}
          aiSquad={fight.ai.squad}
          tips={fightTips ?? undefined}
          reader={{ name: gym.reader, art: bout.art, element: gym.element, fieldEffectId: gym.fieldEffectId, lines: bout.lines }}
          xpGained={0}
          equipmentReward={null}
          onCommandPhase={recorder.onCommandPhase}
          cinematicWin
          onResolved={(outcome, combat) => {
            recorder.fightEnded(outcome, combat);
            if (outcome !== 'win') return leave();
            const won = winBout(state, content, gym, bout, fight);
            setState(won.state);
            setView({ kind: 'gymWon', gym, bout, report: won.report, paint: won.paint, joined: won.joined });
          }}
          onExitToTitle={() => {
            recorder.fightEnded('giveUp');
            leave();
          }}
          exitLabel="Leave the gym"
        />
      </LocationProvider>
    );
  }
  if (view.kind === 'gymWon') {
    const { gym, bout, joined } = view;
    return <CampaignHaul state={state} report={view.report} paint={view.paint} cleared={false} essence={{}} continueLabel="Go on" onContinue={() => setView({ kind: 'gymDone', gym, bout, joined })} />;
  }
  if (view.kind === 'gymDone') {
    const { gym, bout, joined } = view;
    return <ReaderSplash gym={gym} bout={bout} team={[]} level={0} line="won" onGo={() => setView(joined.length > 0 ? { kind: 'heroHome', heroIds: joined } : { kind: 'home', tab: 'base' })} />;
  }
  if (view.kind === 'challengeJoin') {
    return coached(
      <div className="cmp-screen cmp-result">
        <div className="cmp-challenge-faces">
          {view.joined.map((id) => (
            <HeroPortrait key={id} heroId={id} className="cmp-challenge-face" />
          ))}
        </div>
        <h2 className="cmp-title">The way is open</h2>
        <p className="cmp-line">{quillSays(state, view.interlude, 'won')}</p>
        <div className="cmp-actions">
          <PlateButton className="cmp-coach-go" onClick={() => setView(view.joined.length > 0 ? { kind: 'heroHome', heroIds: view.joined } : { kind: 'home', tab: 'base' })}>
            Go on
          </PlateButton>
        </div>
      </div>
    );
  }

  if (view.kind === 'fight' && dungeon && location) {
    const fight = view.fight;
    const first = fight.spot ? isFirstFight(state, mapOf(dungeon.id)!, fight.spot.id) : isGuided(state) && state.expedition?.floor === 0 && !fight.boss;
    const lesson = first ? switchLesson(fight, state.party[0], allCombatants, moves, state.expedition!.seed + 17) : null;
    return (
      <LocationProvider location={location}>
        <FightScreen
          playerRun={fight.player.run}
          playerSquad={fight.player.squad}
          aiRun={fight.ai.run}
          aiSquad={fight.ai.squad}
          xpGained={0}
          equipmentReward={null}
          onCommandPhase={recorder.onCommandPhase}
          cinematicWin
          aiPilot={fight.plans}
          goal={fight.goal}
          tips={lesson ? undefined : (fightTips ?? undefined)}
          story={lesson?.script}
          storyCues={lesson?.cues}
          onResolved={(outcome, combat: CombatState) => {
            recorder.fightEnded(outcome, combat);
            if (outcome === 'win') {
              const won = winFloor(state, content, dungeon, fight, combat, allCombatants);
              const rank = state.expedition!.rank;
              const ending: Ending = dungeon.finale && won.cleared && !state.clears[`${dungeon.id}:${rank}`] ? (rank === TRUE_ENDING_RANK ? 'true' : 'first') : null;
              setState(won.state);
              setView({ kind: 'floorWon', report: won.report, paint: won.paint, cleared: won.cleared, essence: won.essence, freed: won.freed, saved: won.saved, item: won.item, materials: won.materials, ending, keeper: won.state.shopkeeper && !state.shopkeeper });
            } else if (fellBack(fight.goal, combat)) {
              setState(fallBack(state, combat, allCombatants));
              setView({ kind: 'missed', fight });
            } else {
              const lost = loseExpedition(state, dungeon);
              setState(lost.state);
              setView({ kind: 'defeat', unsecuredLost: lost.unsecuredLost, bankLost: lost.bankLost, lostHero: state.expedition?.freed?.heroId ?? null });
            }
          }}
          onExitToTitle={() => {
            recorder.fightEnded('giveUp');
            const lost = loseExpedition(state, dungeon);
            setState(lost.state);
            setView({ kind: 'defeat', unsecuredLost: lost.unsecuredLost, bankLost: lost.bankLost, lostHero: state.expedition?.freed?.heroId ?? null });
          }}
          exitLabel="Give up the expedition"
        />
      </LocationProvider>
    );
  }

  if (view.kind === 'floorWon') {
    return coached(
      <CampaignHaul
        state={state}
        report={view.report}
        cleared={view.cleared}
        essence={view.essence}
        materials={view.materials}
        freed={view.freed}
        item={view.item}
        paint={view.paint}
        continueLabel={view.cleared && !sableStep(state) ? 'Back to camp' : 'Go on'}
        onContinue={() => {
          const next: View = view.ending ? { kind: 'ending', truly: view.ending === 'true' } : view.cleared ? homeward(state) : { kind: view.keeper ? 'keeperSaved' : 'dungeon' };
          setView(view.saved ? { kind: 'clean', heroId: view.saved, freed: true, back: next } : next);
        }}
      />
    );
  }
  if (view.kind === 'missed') {
    const goal = view.fight.goal!;
    const heroId = (goal.kind === 'keep' ? view.fight.player : view.fight.ai).run.roster.find((e) => e.rosterId === goal.rosterId)!.heroId;
    const { name } = allCombatants[heroId];
    return (
      <div className="cmp-screen cmp-result">
        <HeroPortrait heroId={heroId} className="cmp-lost-hero" />
        <h2 className="cmp-title">{goal.kind === 'keep' ? `${name} fell` : `${name} got away`}</h2>
        <p className="cmp-line">{goal.kind === 'keep' ? 'You carry it clear. It is ready to try again when you are.' : 'It has not gone far. You can try again.'}</p>
        <div className="cmp-actions">
          <PlateButton onClick={() => setView({ kind: 'dungeon' })}>Go on</PlateButton>
        </div>
      </div>
    );
  }
  if (view.kind === 'keeperSaved' && location) {
    return <KeeperScene saved lead={partyEntries(state)[0]} locationId={location.id} onDone={() => setView({ kind: 'dungeon' })} />;
  }
  if (view.kind === 'ending') {
    return <BookEnding credits={creditsFor(state)} truly={view.truly} onDone={() => setView({ kind: 'home', tab: 'base' })} />;
  }
  if (view.kind === 'clean') {
    const { back } = view;
    return (
      <CleanHero
        state={state}
        heroIds={view.freed ? [view.heroId] : state.inked.map((h) => h.heroId)}
        first={view.heroId}
        freed={view.freed}
        onClean={(heroId, fromY) => {
          setState(cleanHero(state, content, heroId));
          setView({ kind: 'heroHome', heroIds: [heroId], back, wash: { held: paintHeld(state), price: cleanPrice(state), fromY } });
        }}
        onLeave={() => setView(back)}
      />
    );
  }
  if (view.kind === 'heroHome') {
    const [heroId, ...rest] = view.heroIds;
    const entry = state.roster.find((e) => e.heroId === heroId)!;
    const after: View = rest.length > 0 ? { ...view, heroIds: rest } : view.back ?? { kind: 'home', tab: 'base' };
    return <HeroHome key={heroId} heroId={heroId} level={levelOf(entry)} seated={state.party.includes(entry.rosterId)} wash={view.wash} go={view.go} onDone={() => setView(after)} />;
  }
  if (view.kind === 'rested') {
    return coached(
      <RestScene party={view.party} locationId={view.locationId} onDone={() => setView({ kind: 'dungeon' })} />
    );
  }
  if (view.kind === 'defeat') {
    return coached(
      <div className="cmp-screen cmp-result is-defeat">
        <h2 className="cmp-title">Defeated</h2>
        <p className="cmp-line">
          {view.unsecuredLost > 0 ? `You spilled ${view.unsecuredLost} Paint on the way out` : 'You made it home'}
          {view.bankLost > 0 ? `, and ${view.bankLost} more leaked away.` : '.'}
        </p>
        {view.lostHero && (
          <>
            <HeroPortrait heroId={view.lostHero} className="cmp-lost-hero" look={INKED_LOOK.id} />
            <p className="cmp-line">The ink took {rosterHeroes[view.lostHero].name} back.</p>
          </>
        )}
        <p className="cmp-line is-quiet">Every hero keeps the experience they earned.</p>
        <div className="cmp-actions">
          <PlateButton className="cmp-coach-go" onClick={() => setView({ kind: 'home', tab: 'base' })}>Back to camp</PlateButton>
        </div>
      </div>
    );
  }
  if (view.kind === 'lockIn') {
    const target = campaignDungeon(state, view.dungeonId);
    return coached(
      <SetOutPage
        state={state}
        dungeon={target}
        rank={view.rank}
        onChange={setState}
        onBack={() => setView({ kind: 'chapters' })}
        onSetOut={() => {
          const map = mapOf(target.id);
          setState(map ? startWalk(state, target, map, view.rank) : startExpedition(state, content, target, view.rank));
          setView({ kind: 'dungeon' });
        }}
      />
    );
  }
  if (view.kind === 'opened') {
    const perFoe = dungeon && state.expedition ? dungeon.ranks.find((r) => r.rank === state.expedition!.rank)?.essencePerFoe ?? 1 : 1;
    return coached(
      <div className="cmp-screen cmp-result">
        <EssenceBoxOpen essence={view.essence} perFoe={perFoe} goLabel="Go on" onDone={() => setView({ kind: 'dungeon' })} />
      </div>
    );
  }
  if (view.kind === 'found') {
    const item = equipment[view.itemId];
    return coached(
      <div className="cmp-screen cmp-result">
        <h2 className="cmp-title">You found {item?.name ?? 'an item'}</h2>
        {item && <ItemCard item={item} />}
        <div className="cmp-actions">
          <PlateButton className="cmp-coach-go" onClick={() => setView({ kind: 'dungeon' })}>Go on</PlateButton>
        </div>
      </div>
    );
  }
  if (view.kind === 'treasure') {
    const treasure = FOUND_TREASURES.find((t) => t.id === view.treasureId)!;
    return coached(
      <div className="cmp-screen cmp-result">
        <h2 className="cmp-title">A Treasure!</h2>
        <div className="cmp-found-treasure">
          <FoundCard treasure={treasure} />
        </div>
        <div className="cmp-actions">
          <PlateButton className="cmp-coach-go" onClick={() => setView({ kind: 'dungeon' })}>Go on</PlateButton>
        </div>
      </div>
    );
  }
  if (view.kind === 'dungeon' && dungeon && location && state.expedition) {
    const host = readerAtFire(state);
    if (host)
      return <ReaderAtFire gym={host} first={!state.lessons.includes(READER_LESSON)} lead={partyEntries(state)[0]} locationId={location.id} onDone={() => setState((s) => s && meetReader(s, host))} />;
    const kept = !!state.expedition.walk;
    const met = kept ? stopAhead(state, rosterHeroes, dungeon) : null;
    const taken = rescueLesson(state, kept ? (met ? [met] : []) : undefined);
    const pair = choiceLesson(state);
    if (taken) {
      const forked = currentStops(state).length > 1 && !pair;
      const told = () => setState((s) => s && { ...s, lessons: [...s.lessons, RESCUE_LESSON] });
      return hasRoad(location.id) ? (
        <RoadRescue heroId={taken} party={partyEntries(state)} locationId={location.id} forked={forked} kept={kept} onDone={told} />
      ) : (
        <RescueIntro heroId={taken} lead={partyEntries(state)[0]} locationId={location.id} forked={forked} kept={kept} onDone={told} />
      );
    }
    if (pair) return <ChoiceIntro heroIds={pair} lead={partyEntries(state)[0]} locationId={location.id} onDone={() => setState((s) => s && { ...s, lessons: [...s.lessons, CHOICE_LESSON] })} />;
    if ((currentStops(state).some((s) => s.keeper) || keeperAhead(state, dungeon)) && !state.lessons.includes(KEEPER_LESSON))
      return <KeeperScene saved={false} lead={partyEntries(state)[0]} locationId={location.id} onDone={() => setState((s) => s && { ...s, lessons: [...s.lessons, KEEPER_LESSON] })} />;
    const map = mapOf(dungeon.id);
    if (map && state.expedition.walk)
      return (
        <ExploreScreen
          state={state}
          dungeon={dungeon}
          map={map}
          coach={coach && <Coach step={coach} guideHeroId={guideEntry(state, content, 0).heroId} />}
          onChange={setState}
          onFight={(fight) => wipeTo(() => setView({ kind: 'fight', fight }))}
          onRested={(next, party) => {
            setState(next);
            setView({ kind: 'rested', party, locationId: dungeon.locationId });
          }}
          onItem={(next, itemId) => {
            setState(next);
            setView({ kind: 'found', itemId });
          }}
          onBox={(next, essence) => {
            setState(next);
            setView({ kind: 'opened', essence });
          }}
          onTreasure={(next, treasureId) => {
            setState(next);
            setView({ kind: 'treasure', treasureId });
          }}
          onHome={(next) => {
            setState(next);
            setView({ kind: 'home', tab: 'base' });
          }}
        />
      );
    return coached(
      <DungeonTrail
        key={state.expedition.floor}
        state={state}
        dungeon={dungeon}
        onTake={(stopIndex) => {
          const stop = currentStops(state)[stopIndex];
          if (!stop) return;
          if (stop.kind === 'rest') {
            const party = [...partyEntries(state), ...(isGuided(state) ? [guideEntry(state, content, 0)] : [])];
            setState(restFloor(state));
            return setView({ kind: 'rested', party, locationId: dungeon.locationId });
          }
          if (stop.kind === 'box') {
            const opened = openBox(state, dungeon, stopIndex);
            setState(opened.state);
            return setView({ kind: 'opened', essence: opened.essence });
          }
          if (stop.kind === 'item') {
            const taken = takeItem(state, stopIndex);
            setState(taken.state);
            return setView(taken.itemId ? { kind: 'found', itemId: taken.itemId } : { kind: 'dungeon' });
          }
          const fight = floorEncounter(state, content, dungeon, location, enemies, stopIndex);
          const enter = () => setView({ kind: 'fight', fight: isGuided(state) && state.expedition?.floor === 0 && !fight.boss ? guidedFirstFloor(state, dungeon, fight) : fight });
          enter();
        }}
      />
    );
  }

  if (view.kind === 'chapters') {
    const met = readerLesson(state);
    if (met)
      return (
        <ReaderIntro
          gym={met}
          lead={partyEntries(state)[0]}
          locationId={campaignDungeon(state, met.dungeonId).locationId}
          onDone={() => setState((s) => s && { ...s, lessons: [...s.lessons, READER_LESSON] })}
        />
      );
    return coached(
      <div className="cmp-screen cmp-home">
        <div className="cmp-page">
          <ExpeditionsTab state={state} onChapter={(id) => setState(pickChapter(state, id))} onPick={(dungeonId, rank) => setView({ kind: 'lockIn', dungeonId, rank })} onChallenge={(interlude) => setView({ kind: 'challenge', interlude, again: false })} onGym={(gym, bout) => setView({ kind: 'gym', gym, bout, again: false })} />
        </div>
        <div className="cmp-actions cmp-chapters-back">
          <button className="cmp-quiet-button" onClick={() => setView({ kind: 'home', tab: 'base' })}>
            Back to camp
          </button>
        </div>
      </div>
    );
  }

  if (view.kind === 'moves') {
    const { rosterId } = view;
    return coached(
      <MovesScreen
        key={rosterId}
        state={state}
        rosterId={rosterId}
        picked={view.picked}
        onChange={setState}
        onStep={(next) => setView({ kind: 'moves', rosterId: next })}
        onParty={() => {
          if (!state.party.includes(rosterId)) setPartyMode('collection');
          setView({ kind: 'home', tab: 'party', focus: rosterId });
        }}
        onLearn={() => setView({ kind: 'home', tab: 'essence', focus: rosterId })}
      />
    );
  }

  const tab = view.kind === 'home' ? view.tab : 'base';
  return coached(
    <div className="cmp-screen cmp-home">
      <div className="cmp-page">
        {tab === 'party' && <PartyTab state={state} onClean={(heroId) => setView({ kind: 'clean', heroId, freed: false, back: { kind: 'home', tab: 'party' } })} focus={view.kind === 'home' ? view.focus : undefined} mode={partyMode} onMode={setPartyMode} onChange={setState} onMoves={(rosterId, picked) => setView({ kind: 'moves', rosterId, picked })} />}
        {tab === 'essence' && <EssenceTab key={view.kind === 'home' ? view.focus : undefined} state={state} focus={view.kind === 'home' ? view.focus : undefined} onChange={setState} onMoves={(rosterId, picked) => setView({ kind: 'moves', rosterId, picked })} />}
        {tab === 'shop' && (
          <ShopTab state={state} onChange={setState} />
        )}
        {tab === 'sketchbook' && <SketchbookTab state={state} onChange={setState} />}
        {tab === 'base' && <CampTab state={state} onClean={(heroId) => setView({ kind: 'clean', heroId, freed: false, back: { kind: 'home', tab: 'base' } })} onChange={setState} onExit={onExit} onVenture={() => setView(practiceDue(state) ? practiceIntro(state) : homeward(state, { kind: 'chapters' }))} />}
      </div>
      <nav className="cmp-tabs">
        {TABS.map((t) => ({ ...t, locked: (t.id === 'shop' && !shopOpen(state)) || (t.id === 'sketchbook' && !sketchbookOpen(state)) })).map((t) => (
          <button
            key={t.id}
            data-tab={t.id}
            disabled={t.locked}
            className={`cmp-tab${t.id === tab ? ' is-on' : ''}${t.locked ? ' is-locked' : ''}${t.id !== tab && ((t.id === 'sketchbook' && sketchbookWaiting(state)) || (t.id === 'essence' && essenceWaiting(state))) ? ' has-pip' : ''}`}
            aria-label={t.label}
            onClick={() => {
              if (t.id === tab) return;
              playSfx('ui.tab');
              setView({ kind: 'home', tab: t.id });
            }}
          >
            <img key={t.id === tab ? 'on' : 'off'} src={campaignIcon(t.icon)} alt="" draggable={false} />
            {t.id === tab && <span className="cmp-tab-label">{t.label}</span>}
          </button>
        ))}
      </nav>
    </div>
  );
}

/** Quill wears one look in every element, so any body draws him before a starter exists. */
const QUILL_PORTRAIT = apprenticeId('Fire');

function CampTab({ state, onChange, onClean, onExit, onVenture }: { state: CampaignState; onChange: (next: CampaignState) => void; onClean: (heroId: string) => void; onExit: () => void; onVenture: () => void }) {
  const [options, setOptions] = useState(false);
  const failing = useSaveFailing();
  useEffect(() => {
    if (state.camp.homecoming && !isGuided(state)) onChange(welcomeHome(state));
  }, [state, onChange]);
  return (
    <div className="cmp-tab-page cmp-camp">
      <CampScene state={state} onChange={onChange} onClean={onClean} />
      <div className="cmp-camp-top">
        <button className={`cmp-menu-button${failing ? ' has-save-trouble' : ''}`} aria-label={failing ? 'Options, your game is not saving' : 'Options'} onClick={() => setOptions(true)}>
          <HubGlyph name="menu" />
        </button>
        <div className="cmp-purse">
          {state.candy > 0 && (
            <div className="cmp-pill is-candy" data-purse="candy">
              <img src={campaignIcon('candy')} alt="Exp. Candy" draggable={false} />
              {state.candy}
            </div>
          )}
          <div className="cmp-pill" data-purse="paint">
            <img src={campaignIcon('paint')} alt="Paint" draggable={false} />
            {state.paint}
          </div>
        </div>
      </div>
      <EssenceRow essence={state.essence} />
      {options && <CampOptions onClose={() => setOptions(false)} onExit={onExit} />}
      <div className="cmp-camp-foot">
        <PlayKey onPlay={onVenture} />
      </div>
    </div>
  );
}

/** Sound, the connection and the rules; in a dev build, a way out to the old title and its Dev menu. */
function CampOptions({ onClose, onExit }: { onClose: () => void; onExit: () => void }) {
  const [rules, setRules] = useState(false);
  const erase = useArmedTap(() => {
    void eraseAllData().then(() => window.location.reload());
  }, true);
  if (rules) return <ReferenceOverlay initialTab="howto" onClose={() => setRules(false)} />;
  return (
    <div className="log-overlay" onClick={onClose}>
      <div className="log-panel options-panel is-gilt-sheet" onClick={(e) => e.stopPropagation()}>
        <h3 className="gilt-dialog-title">Options</h3>
        <div className="options-list">
          <AudioSettings />
          <OfflineStatus />
          <button className="options-item" onClick={() => setRules(true)}>
            <span className="options-item-glyph" aria-hidden="true">
              ?
            </span>
            Rules
          </button>
          {import.meta.env.DEV && (
            <button className="options-item" onClick={onExit}>
              <span className="options-item-glyph" aria-hidden="true">
                ⚙
              </span>
              Dev title
            </button>
          )}
          <button ref={erase.ref} className={`options-item options-item-danger${erase.armed ? ' armed' : ''}`} onClick={erase.onClick}>
            <span className="options-item-glyph" aria-hidden="true">
              <HubGlyph name={erase.armed ? 'warn' : 'discard'} />
            </span>
            {erase.armed ? 'Tap again to erase your save' : 'Delete all data'}
          </button>
          <button className="options-item" onClick={onClose}>
            <span className="options-item-glyph" aria-hidden="true">
              ▶
            </span>
            Back
          </button>
        </div>
      </div>
    </div>
  );
}

/** The eight elements' crystals with what is held; an element not yet found stays faint. */
function EssenceRow({ essence }: { essence: Record<string, number> }) {
  const types = [...WHEEL_ELEMENTS, ...((essence.Basic ?? 0) > 0 ? (['Basic'] as const) : [])];
  return (
    <div className="cmp-essence-row">
      {types.map((type) => {
        const n = essence[type] ?? 0;
        return (
          <span key={type} data-essence={type} className={`cmp-essence${n > 0 ? '' : ' is-empty'}`} title={`${type} essence`}>
            <img src={essenceIcon(type)} alt="" draggable={false} />
            <span className="cmp-essence-count">{n}</span>
          </span>
        );
      })}
    </div>
  );
}

type BookPage = { kind: 'chapter'; id: string; place: number } | { kind: 'choice'; pair: [string, string]; place: number } | { kind: 'interlude'; interlude: Interlude; place: number };

const PAGE_GAP = 18;

/** The Inkmaster's Book: a chapter a page, turned sideways, with every chapter a tab on the fore edge. */
function ExpeditionsTab({ state, onChapter, onPick, onChallenge, onGym }: { state: CampaignState; onChapter: (dungeonId: string) => void; onPick: (dungeonId: string, rank: number) => void; onChallenge: (interlude: Interlude) => void; onGym: (gym: Gym, bout: GymBout) => void }) {
  const interludesAt = (place: number): BookPage[] =>
    INTERLUDES.filter((i) => (place < state.order.length ? i.place === place : i.place >= place)).map((interlude) => ({ kind: 'interlude', interlude, place }));
  const pair = chapterChoice(state);
  const pageAt = (id: string, place: number): BookPage[] => (!pair?.includes(id) ? [{ kind: 'chapter', id, place }] : id === pair[0] ? [{ kind: 'choice', pair, place }] : []);
  const pages: BookPage[] = [...state.order.flatMap((id, place): BookPage[] => [...interludesAt(place), ...pageAt(id, place)]), ...interludesAt(state.order.length)];
  const pageOpen = (page: BookPage) => page.kind === 'choice' || (page.kind === 'chapter' ? dungeonOpen(state, page.id) || !dungeonBefore(state, page.id) : interludeOpen(state, page.interlude));
  const reading = pages.reduce((last, page, i) => (pageOpen(page) ? i : last), 0);
  const [at, setAt] = useState(reading);
  const strip = useRef<HTMLDivElement>(null);

  const turnTo = (i: number, smooth: boolean) => {
    const el = strip.current;
    if (el) el.scrollTo({ left: i * (el.clientWidth + PAGE_GAP), behavior: smooth ? 'smooth' : 'auto' });
  };
  useLayoutEffect(() => turnTo(reading, false), []);
  const [chosen, setChosen] = useState<string | null>(null);
  const choose = (id: string) => {
    playSfx('ui.page');
    setChosen(id);
    onChapter(id);
  };

  return (
    <div className="xb-book">
      <h2 className="xb-title">The Inkmaster's Book</h2>
      <div
        ref={strip}
        className="xb-pages"
        onScroll={(e) => {
          const el = e.currentTarget;
          setAt(Math.round(el.scrollLeft / (el.clientWidth + PAGE_GAP)));
        }}
      >
        {pages.map((page, i) => {
          if (page.kind === 'choice') return <ChapterChoice key="choice" state={state} pair={page.pair} place={page.place} onPick={choose} />;
          return page.kind === 'chapter' ? chapterPage(page.id, page.place, i) : interludePage(page.interlude, page.place, i);
        })}
      </div>
      <div className="xb-thumbs">
        {pages.map((page, i) => {
          const open = pageOpen(page);
          if (page.kind === 'choice') return <button key="choice" className={`xb-thumb is-choice${i === at ? ' is-on' : ''}`} aria-label="Pick the next chapter" onClick={() => turnTo(i, true)}>?</button>;
          if (page.kind === 'interlude')
            return <button key={page.interlude.id} className={`xb-thumb is-interlude${open ? '' : ' is-locked'}${i === at ? ' is-on' : ''}`} aria-label={QUILL_INTERLUDE[page.interlude.id].name} onClick={() => turnTo(i, true)} />;
          const dungeon = campaignDungeon(state, page.id);
          const done = (state.cleared[page.id] ?? 0) >= dungeon.ranks.length;
          const map = mapOf(page.id);
          return (
            <button key={page.id} className={`xb-thumb${open ? '' : ' is-locked'}${i === at ? ' is-on' : ''}`} style={{ '--tint': locations[dungeon.locationId].tintRgb } as CSSProperties} aria-label={chapterName(dungeon, page.place)} onClick={() => turnTo(i, true)}>
              {dungeon.finale ? '✦' : page.place + 1}
              {done && <span className="xb-thumb-star">★</span>}
              {open && map && knownGates(state, rosterHeroes, dungeon, map).some((g) => g.can) && <span className="xb-thumb-ready" role="img" aria-label="A roadblock here can be opened" />}
            </button>
          );
        })}
      </div>
    </div>
  );

  function chapterPage(id: string, place: number, index: number) {
    const dungeon = campaignDungeon(state, id);
    const location = locations[dungeon.locationId];
    const cleared = state.cleared[id] ?? 0;
    const open = pageOpen({ kind: 'chapter', id, place });
    return (
      <div key={id} className={`xb-page xb-tier-${pageTier(place, dungeon.finale)}${open ? '' : ' is-locked'}${id === chosen ? ' is-chosen' : ''}`} style={{ '--tint': location.tintRgb } as CSSProperties}>
        {index === reading && <span className="xb-ribbon" aria-hidden="true" />}
        <span className="xb-chapter">{chapterName(dungeon, place)}</span>
        <h3 className="xb-name">{location.name}</h3>
        <div className="xb-plate" style={{ backgroundImage: `url(${locationBackdrop(location.id, 'map') ?? ''})` }}>
          <span className="xb-types">
            {(dungeon.finale ? [] : location.spawnTypes ?? dungeon.drops).map((t) => {
              const icon = essenceIcon(t);
              return icon ? <img key={t} src={icon} alt={t} draggable={false} /> : null;
            })}
          </span>
          {location.guardianFinalEnemyId && <HeroPortrait heroId={location.guardianFinalEnemyId} className={`xb-guardian${gymAt(id) && boutOpen(state, gymAt(id)!, gymAt(id)!.bouts[0]) ? ' is-aside' : ''}`} />}
          {gymCard(id)}
        </div>
        {open ? (
          <div className="xb-seals">
            {dungeon.ranks.map((rank) => {
              const can = rankOpen(state, dungeon, rank.rank);
              const done = cleared >= rank.rank;
              return (
                <button key={rank.rank} data-rank={`${id}:${rank.rank}`} className={`xb-seal ${sealClass(rank.rank)}${done ? ' is-cleared' : ''}${can ? '' : ' is-locked'}${can && !done ? ' is-next' : ''}`} disabled={!can} onClick={() => onPick(id, rank.rank)}>
                  {rank.rank >= 3 && <span className="xb-rays" aria-hidden="true" />}
                  <span className="xb-disc">{ROMAN[rank.rank]}</span>
                  {mapOf(id) && <span className="xb-seal-name">{mapOf(id)!.areas[rank.rank - 1].name}</span>}
                  <span className="xb-level">Lv {rank.recommendedLevel}</span>
                  <RescuePips {...rescueTally(state, rosterHeroes, id, rank.rank)} />
                  <FindsLeft state={state} dungeonId={id} area={rank.rank} />
                  <Roadblocks state={state} dungeon={dungeon} area={rank.rank} />
                </button>
              );
            })}
          </div>
        ) : (
          <span className="xb-clasp">{chapterLock(state, id)}</span>
        )}
      </div>
    );
  }

  /** The chapter's Reader, once its first rank has fallen: a tap opens the bout that waits, or stands quiet between them. */
  function gymCard(id: string) {
    const gym = gymAt(id);
    if (!gym || !boutOpen(state, gym, gym.bouts[0])) return null;
    const next = nextBout(state, gym);
    const shown = next ?? [...gym.bouts].reverse().find((b) => boutWon(state, b))!;
    return (
      <button className={`xb-reader${next ? ' is-next' : ''}`} style={{ '--el': getTypeColorRgb(gym.element) } as CSSProperties} disabled={!next} onClick={() => next && onGym(gym, next)}>
        <span className="xb-reader-face">
          <img src={readerPortrait(shown.art)} alt="" draggable={false} />
        </span>
        <span className="xb-reader-name">{gym.reader}</span>
        {next ? <span className="xb-level">Lv {boutLevel(state, gym, next)}</span> : <span className="xb-reader-star">★</span>}
      </button>
    );
  }

  function interludePage(interlude: Interlude, place: number, index: number) {
    const open = interludeOpen(state, interlude);
    const won = interludeWon(state, interlude);
    const before = state.order[interlude.place - 1];
    return (
      <div key={interlude.id} className={`xb-page xb-interlude xb-tier-${pageTier(place, false)}${open ? '' : ' is-locked'}`}>
        {index === reading && <span className="xb-ribbon" aria-hidden="true" />}
        <span className="xb-chapter">Interlude</span>
        <h3 className="xb-name">{QUILL_INTERLUDE[interlude.id].name}</h3>
        <div className="xb-plate" style={{ backgroundImage: `url(${locationBackdrop(interludeGround(state, interlude).id, 'map') ?? ''})` }}>
          <HeroPortrait heroId={guideEntry(state, content, 0).heroId} className="xb-guardian" />
          <span className="xb-team">
            {interludeTeam(state, content, interlude)
              .slice(0, unpickedStarters(state).length)
              .map((id) => (
                <HeroPortrait key={id} heroId={id} className="xb-team-face" />
              ))}
          </span>
        </div>
        {open ? (
          <div className="xb-seals">
            <button className={`xb-seal xb-r3 xb-challenge${won ? ' is-cleared' : ' is-next'}`} disabled={won} onClick={() => onChallenge(interlude)}>
              <span className="xb-rays" aria-hidden="true" />
              <span className="xb-disc">
                <img src={campaignIcon('fight')} alt="Challenge" draggable={false} />
              </span>
              <span className="xb-level">Lv {interlude.level}</span>
            </button>
          </div>
        ) : (
          <span className="xb-clasp">
            Clear {locations[campaignDungeon(state, before).locationId].name} Rank {ROMAN[interlude.opensOnRank]} to open
          </span>
        )}
      </div>
    );
  }
}

/** Which ending a Library clear owes: the first, the true one at its level 100 rank, or none. */
type Ending = 'first' | 'true' | null;

/** The credits: every chapter with the Guardian that held it, the party that walked it, and Quill. */
function creditsFor(state: CampaignState): CreditLine[] {
  const chapters = state.order.flatMap((id, place): CreditLine[] => {
    const dungeon = campaignDungeon(state, id);
    if (dungeon.finale) return [];
    const location = locations[dungeon.locationId];
    const guardian = location.guardianFinalEnemyId ? allCombatants[location.guardianFinalEnemyId]?.name : undefined;
    return [{ head: `${chapterName(dungeon, place)} · ${location.name}`, name: guardian ?? location.name }];
  });
  const party = partyEntries(state).map((entry) => rosterHeroes[entry.heroId]?.name).filter(Boolean).join(', ');
  return [...chapters, { head: 'The End of the Book', name: 'The Inkmaster' }, { head: 'Who read it', name: party }, { head: 'And', name: APPRENTICE_NAME }];
}

/** Where an interlude is fought: the ground of the dungeon it guards, or of the last one if none lies past it yet. */
function interludeGround(state: CampaignState, interlude: Interlude) {
  const id = state.order[Math.min(interlude.place, state.order.length - 1)];
  return locations[campaignDungeon(state, id).locationId];
}

function quillSays(state: CampaignState, interlude: Interlude, line: 'intro' | 'again' | 'won'): string {
  return `“${QUILL_INTERLUDE[interlude.id][line].replace('{place}', interludeGround(state, interlude).name)}”`;
}

/** Before an interlude: Quill's one line, made to stand in the way. */
function ChallengeIntro({ state, interlude, again, onFight, onBack }: { state: CampaignState; interlude: Interlude; again: boolean; onFight: () => void; onBack: () => void }) {
  return (
    <div className="cmp-screen cmp-result">
      <HeroPortrait heroId={guideEntry(state, content, 0).heroId} className="cmp-result-icon" />
      <h2 className="cmp-title">{APPRENTICE_NAME}</h2>
      <p className="cmp-line">{quillSays(state, interlude, again ? 'again' : 'intro')}</p>
      <div className="cmp-actions">
        <PlateButton className="cmp-coach-go" onClick={onFight}>
          <PlateIcon kind="fight" />
          Fight
        </PlateButton>
        <button className="cmp-quiet-button" onClick={onBack}>
          Not yet
        </button>
      </div>
    </div>
  );
}

function PlateIcon({ kind }: { kind: 'fight' | 'rest' | 'boss' }) {
  return <img className="cmp-plate-icon" src={campaignIcon(kind)} alt="" draggable={false} />;
}
