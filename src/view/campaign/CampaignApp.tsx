import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactElement } from 'react';
import { rosterHeroes, allCombatants, campaignProgression } from '../../data/content';
import { moves } from '../../data/moves';
import { enemies } from '../../data/enemies';
import { locations } from '../../data/locations';
import type { Dungeon } from '../../data/dungeons';
import type { CombatState } from '../../engine/state';
import { levelOf } from '../../run/growth';
import { formIdFor, rosterEntryTypes } from '../../run/progression';
import { typeChart } from '../../data/typechart';
import {
  PARTY_SIZE,
  boxJackpotAt,
  INTERLUDES,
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
  hire,
  isGuided,
  tutorialEncounter,
  practiceDue,
  practiceEncounter,
  winPractice,
  takeBounty,
  winTutorial,
  loseExpedition,
  partyEntries,
  dungeonBefore,
  dungeonOpen,
  rankOpen,
  restFloor,
  setParty,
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
import { getTypeColor } from '../combat/typeColors';
import { TYPES, WHEEL_ELEMENTS } from '../../data/typechart';
import type { RosterEntry } from '../../run/state';
import { locationBackdrop } from '../shared/locationBackdrops';
import { hasMusic, setTrack } from '../../audio/music';
import { loadCampaign, storeCampaign } from '../../app/campaignStorage';
import { campaignIcon, essenceIcon, type CampaignIconId } from './campaignIcons';
import { playSfx } from '../../audio/sfx';
import { CampaignHaul } from './CampaignHaul';
import { CampaignHeroSheet } from './CampaignHeroSheet';
import { HeldMark, ItemCard, ItemSlot } from './ItemSlot';
import { EssenceTab, essenceWaiting } from './EssenceTab';
import { useWearLooks } from '../shared/looks';
import { ShopTab } from './ShopTab';
import { SketchbookTab, sketchbookOpen, sketchbookWaiting } from './SketchbookTab';
import { shopOpen } from '../../run/campaignShop';
import { DungeonTrail } from './DungeonTrail';
import { EssenceBoxOpen } from './EssenceBoxOpen';
import { CampScene } from './CampScene';
import { OpeningCutscene } from './OpeningCutscene';
import { QuillArrival } from './QuillArrival';
import { BookEnding, type CreditLine } from './BookEnding';
import { welcomeHome } from '../../run/campaignCamp';
import { equipment } from '../../data/equipment';
import { eraseAllData } from '../../app/profileStorage';
import { useArmedTap } from '../shared/useArmedTap';
import { BountyPick } from './BountyPick';
import { ElementChart } from './ElementChart';
import { Coach, type CoachStep } from './Coach';
import { LessonCoach, lessonFor } from './lessons';
import { QUILL_INTERLUDE } from '../../data/quillLines';
import { HubGlyph } from '../shared/nodeIcons';
import { AudioSettings } from '../shared/AudioSettings';
import { OfflineStatus } from '../shared/OfflineStatus';
import { guidedFirstFloor, practiceGuide, switchLesson, tutorialGuide } from '../../run/campaignTutorial';
import { APPRENTICE_NAME, apprenticeId, apprentices, QUILL_HERO_ID } from '../../data/apprentice';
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
  | { kind: 'chapters' }
  | { kind: 'lockIn'; dungeonId: string; rank: number }
  | { kind: 'dungeon' }
  | { kind: 'fight'; fight: FloorEncounter }
  | { kind: 'floorWon'; report: HeroGrowth[]; coins: number; cleared: boolean; essence: Record<string, number>; met: string | null; item: string | null; paint: number; bookmarks: number; ending?: Ending }
  | { kind: 'ending'; truly: boolean }
  | { kind: 'tutorial'; again: boolean }
  | { kind: 'tutorialFight'; fight: FloorEncounter }
  | { kind: 'tutorialWon'; report: HeroGrowth[]; coins: number; bookmarks: number }
  | { kind: 'practiceFight'; fight: FloorEncounter }
  | { kind: 'practiceWon'; report: HeroGrowth[] }
  | { kind: 'challenge'; interlude: Interlude; again: boolean }
  | { kind: 'challengeFight'; interlude: Interlude; fight: FloorEncounter }
  | { kind: 'challengeWon'; interlude: Interlude; report: HeroGrowth[]; met: string[] }
  | { kind: 'challengeJoin'; interlude: Interlude; met: string[] }
  | { kind: 'hired'; heroId: string; seated: boolean }
  | { kind: 'rested'; banked: number }
  | { kind: 'opened'; essence: Record<string, number> }
  | { kind: 'found'; itemId: string }
  | { kind: 'defeat'; unsecuredLost: number; bankLost: number };

const GO = '.cmp-coach-go .plate-cta';
const ELEMENTS_LESSON = 'elements';

/** The guided opening, until the first dungeon's Rank I falls: the one tap each screen asks for (docs/campaign-tutorial.md). */
function coachStep(state: CampaignState, view: View): CoachStep | null {
  if (!isGuided(state)) return null;
  switch (view.kind) {
    case 'tutorialWon':
    case 'practiceWon':
    case 'hired':
    case 'lockIn':
    case 'rested':
    case 'opened':
    case 'found':
    case 'floorWon':
    case 'defeat':
      return { point: GO };
    case 'home': {
      if (state.hires === 0) {
        const own = rosterHeroes[state.roster[0].heroId].types[0];
        const other = `.cmp-hire:not(:disabled):not([data-type="${own}"])`;
        return view.tab === 'shop'
          ? { point: other, line: `Anyone here will join you for a Bookmark. Take one who isn't ${own}: two elements have an answer for more foes.` }
          : { point: '.cmp-tab[data-tab="shop"]' };
      }
      if (practiceDue(state)) return view.tab === 'base' ? { point: '.cmp-venture', line: "Before we go anywhere, let's see what your new hero can do." } : { point: '.cmp-tab[data-tab="base"]' };
      return view.tab === 'base' ? { point: '.cmp-venture', line: 'A party of two. This camp is the first chapter of his book. Time to turn the page.' } : { point: '.cmp-tab[data-tab="base"]' };
    }
    case 'chapters':
      return { point: `.xb-seal[data-rank="${state.order[0]}:1"]`, line: 'Rank I first. Every rank above it is harder, and pays more.' };
    case 'dungeon': {
      const expedition = state.expedition;
      // A fork is the player's to choose: the coach lets go of the screen.
      if (!expedition || currentStops(state).length > 1) return null;
      const dungeon = campaignDungeon(state, expedition.dungeonId);
      const floor = currentFloor(state, dungeon);
      if (floor === 'boss') {
        const hits = (t: string) => (typeChart[t]?.[dungeon.drops[0]] ?? 1) > 1;
        const entry = partyEntries(state).find((e) => rosterEntryTypes(rosterHeroes[e.heroId], e).some(hits));
        const striker = entry && rosterHeroes[entry.heroId].name;
        const element = entry && rosterEntryTypes(rosterHeroes[entry.heroId], entry).find(hits);
        return { point: GO, line: striker ? `The Guardian. ${striker}'s ${element} attacks hit it hard: keep ${striker} in the fight.` : 'The Guardian. Hit it with what it is weak to.' };
      }
      const stop = currentStops(state)[0];
      if (stop?.kind === 'wanderer' && stop.heroId) return { point: GO, line: `Look, a lost hero! Defeat ${rosterHeroes[stop.heroId].name} in battle, and we will be able to recruit it back at the campsite.` };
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
    </ManualModeContext.Provider>
  );
}

function Campaign({ onExit }: { onExit: () => void }) {
  const [state, setState] = useState<CampaignState | null>(() => loadCampaign());
  const [view, setView] = useState<View>(() => (state?.expedition ? { kind: 'dungeon' } : state?.tutorial ? { kind: 'tutorial', again: false } : { kind: 'home', tab: 'base' }));

  const [openingSeen, setOpeningSeen] = useState(false);

  useEffect(() => {
    if (state) storeCampaign(state);
  }, [state]);
  useWearLooks(state?.wearing);

  const dungeon = state?.expedition ? campaignDungeon(state, state.expedition.dungeonId) : null;
  const location = dungeon ? locations[dungeon.locationId] : null;

  const track = !state && !openingSeen ? 'opening' : view.kind === 'fight' ? (view.fight.boss ? 'boss' : 'battle') : view.kind === 'tutorialFight' ? 'battle' : view.kind === 'challengeFight' ? 'boss' : location && hasMusic(location.id) ? location.id : 'titleScreen';
  useEffect(() => setTrack(track), [track]);

  const coach = state ? coachStep(state, view) : null;
  const [taught, setTaught] = useState(false);
  useEffect(() => {
    if (view.kind === 'dungeon') setTaught(false);
  }, [view.kind]);
  const picking = !!state && state.bounty > 0 && view.kind === 'home';
  /** The chart comes when a second element is the question: ahead of the first recruit. */
  const charting = !!state && isGuided(state) && state.hires === 0 && view.kind === 'home' && view.tab === 'shop' && !state.lessons.includes(ELEMENTS_LESSON);
  const visiting = !!state && (state.camp.homecoming || !!state.camp.gift) && view.kind === 'home' && view.tab === 'base';
  const lesson = state && !coach && !visiting && !picking && view.kind === 'home' ? lessonFor(state, taught) : null;
  const coached = (screen: ReactElement) =>
    charting ? (
      <>
        {screen}
        <ElementChart onClose={() => setState((s) => s && { ...s, lessons: [...s.lessons, ELEMENTS_LESSON] })} />
      </>
    ) : coach && state ? (
      <>
        {screen}
        <Coach step={coach} guideHeroId={guideEntry(state, content, 0).heroId} />
      </>
    ) : lesson && state ? (
      <>
        {screen}
        <LessonCoach key={lesson.id} lesson={lesson} state={state} speaker={QUILL_PORTRAIT} onTaught={() => {
            setTaught(true);
            setState((s) => (s && !s.lessons.includes(lesson.id) ? { ...s, lessons: [...s.lessons, lesson.id] } : s));
          }} />
      </>
    ) : (
      screen
    );

  if (!state && !openingSeen) return <OpeningCutscene onDone={() => setOpeningSeen(true)} />;
  if (!state)
    return (
      <QuillArrival
        name={APPRENTICE_NAME}
        onPick={(heroId) => {
          setState(createCampaign(content, heroId));
          setView({ kind: 'tutorial', again: false });
        }}
      />
    );

  if (picking) return <BountyPick state={state} onTake={(type) => setState(takeBounty(state, type))} />;

  if (view.kind === 'tutorial') {
    return coached(<TutorialIntro state={state} again={view.again} onFight={() => setView({ kind: 'tutorialFight', fight: tutorialEncounter(state, content) })} />);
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
          cinematicWin
          story={guide.script}
          storyCues={guide.cues}
          onResolved={(outcome) => {
            if (outcome !== 'win') return setView({ kind: 'tutorial', again: true });
            const won = winTutorial(state, content, fight);
            setState(won.state);
            setView({ kind: 'tutorialWon', report: won.report, coins: won.coins, bookmarks: won.bookmarks });
          }}
          onExitToTitle={() => setView({ kind: 'tutorial', again: true })}
          exitLabel="Start the fight again"
        />
      </LocationProvider>
    );
  }
  if (view.kind === 'tutorialWon') {
    return coached(<CampaignHaul state={state} report={view.report} coins={view.coins} bookmarks={view.bookmarks} cleared={false} essence={{}} met={null} continueLabel="To the recruits" onContinue={() => setView({ kind: 'home', tab: 'shop' })} />);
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
          cinematicWin
          story={guide.script}
          storyCues={guide.cues}
          onResolved={(outcome) => {
            if (outcome !== 'win') return setView({ kind: 'practiceFight', fight: practiceEncounter(state, content) });
            const won = winPractice(state, content, fight);
            setState(won.state);
            setView({ kind: 'practiceWon', report: won.report });
          }}
          onExitToTitle={() => setView({ kind: 'home', tab: 'base' })}
          exitLabel="Leave the practice"
        />
      </LocationProvider>
    );
  }
  if (view.kind === 'practiceWon') {
    return coached(<CampaignHaul state={state} report={view.report} coins={0} cleared={false} essence={{}} met={null} continueLabel="To the camp" onContinue={() => setView({ kind: 'home', tab: 'base' })} />);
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
          cinematicWin
          onResolved={(outcome) => {
            if (outcome !== 'win') return setView({ kind: 'challenge', interlude, again: true });
            const won = winInterlude(state, content, interlude, fight);
            setState(won.state);
            setView({ kind: 'challengeWon', interlude, report: won.report, met: won.met });
          }}
          onExitToTitle={() => setView({ kind: 'challenge', interlude, again: true })}
          exitLabel="Leave the challenge"
        />
      </LocationProvider>
    );
  }
  if (view.kind === 'challengeWon') {
    const { interlude } = view;
    return coached(<CampaignHaul state={state} report={view.report} coins={0} cleared={false} essence={{}} met={null} continueLabel="Go on" onContinue={() => setView({ kind: 'challengeJoin', interlude, met: view.met })} />);
  }
  if (view.kind === 'challengeJoin') {
    return coached(
      <div className="cmp-screen cmp-result">
        <div className="cmp-challenge-faces">
          {view.met.map((id) => (
            <HeroPortrait key={id} heroId={id} className="cmp-challenge-face" />
          ))}
        </div>
        <h2 className="cmp-title">{view.met.length > 0 ? 'On the Recruit Board' : 'The way is open'}</h2>
        <p className="cmp-line">{quillSays(state, view.interlude, 'won')}</p>
        <div className="cmp-actions">
          <PlateButton className="cmp-coach-go" onClick={() => setView({ kind: 'home', tab: view.met.length > 0 ? 'shop' : 'base' })}>
            {view.met.length > 0 ? 'To the recruits' : 'Go on'}
          </PlateButton>
        </div>
      </div>
    );
  }

  if (view.kind === 'fight' && dungeon && location) {
    const fight = view.fight;
    const lesson = isGuided(state) && state.expedition?.floor === 0 && !fight.boss ? switchLesson(fight, state.party[0], allCombatants, moves, state.expedition.seed + 17) : null;
    return (
      <LocationProvider location={location}>
        <FightScreen
          playerRun={fight.player.run}
          playerSquad={fight.player.squad}
          aiRun={fight.ai.run}
          aiSquad={fight.ai.squad}
          xpGained={0}
          equipmentReward={null}
          cinematicWin
          story={lesson?.script}
          storyCues={lesson?.cues}
          onResolved={(outcome, combat: CombatState) => {
            if (outcome === 'win') {
              const won = winFloor(state, content, dungeon, fight, combat, allCombatants);
              const rank = state.expedition!.rank;
              const ending: Ending = dungeon.finale && won.cleared && !state.clears[`${dungeon.id}:${rank}`] ? (rank === TRUE_ENDING_RANK ? 'true' : 'first') : null;
              setState(won.state);
              setView({ kind: 'floorWon', report: won.report, coins: won.coins, cleared: won.cleared, essence: won.essence, met: won.met, item: won.item, paint: won.paint, bookmarks: won.bookmarks, ending });
            } else {
              const lost = loseExpedition(state, dungeon);
              setState(lost.state);
              setView({ kind: 'defeat', unsecuredLost: lost.unsecuredLost, bankLost: lost.bankLost });
            }
          }}
          onExitToTitle={() => {
            const lost = loseExpedition(state, dungeon);
            setState(lost.state);
            setView({ kind: 'defeat', unsecuredLost: lost.unsecuredLost, bankLost: lost.bankLost });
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
        coins={view.coins}
        cleared={view.cleared}
        essence={view.essence}
        met={view.met}
        item={view.item}
        paint={view.paint}
        bookmarks={view.bookmarks}
        continueLabel={view.cleared ? 'Back to camp' : 'Go on'}
        onContinue={() => setView(view.ending ? { kind: 'ending', truly: view.ending === 'true' } : view.cleared ? { kind: 'home', tab: 'base' } : { kind: 'dungeon' })}
      />
    );
  }
  if (view.kind === 'ending') {
    return <BookEnding credits={creditsFor(state)} truly={view.truly} onDone={() => setView({ kind: 'home', tab: 'base' })} />;
  }
  if (view.kind === 'hired') {
    const hero = rosterHeroes[view.heroId];
    return coached(
      <div className="cmp-screen cmp-result">
        <HeroPortrait heroId={view.heroId} className="cmp-result-icon" />
        <h2 className="cmp-title">{hero.name} joins you</h2>
        {!view.seated && <p className="cmp-line">The party is full, so {hero.name} waits with the collection.</p>}
        <div className="cmp-actions">
          {practiceDue(state) ? (
            <PlateButton className="cmp-coach-go" onClick={() => setView({ kind: 'practiceFight', fight: practiceEncounter(state, content) })}>Try them out</PlateButton>
          ) : (
            <PlateButton className="cmp-coach-go" onClick={() => setView({ kind: 'home', tab: 'party' })}>To the party</PlateButton>
          )}
        </div>
      </div>
    );
  }
  if (view.kind === 'rested') {
    return coached(
      <div className="cmp-screen cmp-result">
        <img className="cmp-result-icon" src={campaignIcon('rest')} alt="" draggable={false} />
        <h2 className="cmp-title">Rested</h2>
        <p className="cmp-line">The party is whole again{view.banked > 0 ? `, and ${view.banked} coins are safe` : ''}.</p>
        <div className="cmp-actions">
          <PlateButton className="cmp-coach-go" onClick={() => setView({ kind: 'dungeon' })}>Go on</PlateButton>
        </div>
      </div>
    );
  }
  if (view.kind === 'defeat') {
    return coached(
      <div className="cmp-screen cmp-result is-defeat">
        <h2 className="cmp-title">Defeated</h2>
        <p className="cmp-line">
          {view.unsecuredLost > 0 ? `You dropped ${view.unsecuredLost} coins on the way out` : 'You made it home'}
          {view.bankLost > 0 ? `, and ${view.bankLost} more went to patching the party up.` : '.'}
        </p>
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
      <LockIn
        state={state}
        dungeon={target}
        rank={view.rank}
        onChange={setState}
        onBack={() => setView({ kind: 'chapters' })}
        onSetOut={() => {
          setState(startExpedition(state, content, target, view.rank));
          setView({ kind: 'dungeon' });
        }}
      />
    );
  }
  if (view.kind === 'opened') {
    const perFoe = dungeon && state.expedition ? dungeon.ranks.find((r) => r.rank === state.expedition!.rank)?.essencePerFoe ?? 1 : 1;
    return coached(
      <div className="cmp-screen cmp-result">
        <EssenceBoxOpen essence={view.essence} jackpotAt={boxJackpotAt(perFoe)} goLabel="Go on" onDone={() => setView({ kind: 'dungeon' })} />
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
  if (view.kind === 'dungeon' && dungeon && location && state.expedition) {
    return coached(
      <DungeonTrail
        key={state.expedition.floor}
        state={state}
        dungeon={dungeon}
        onTake={(stopIndex) => {
          const stop = currentStops(state)[stopIndex];
          if (!stop) return;
          if (stop.kind === 'rest') {
            const rested = restFloor(state);
            setState(rested.state);
            return setView({ kind: 'rested', banked: rested.banked });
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
          setView({ kind: 'fight', fight: isGuided(state) && state.expedition?.floor === 0 && !fight.boss ? guidedFirstFloor(state, dungeon, fight) : fight });
        }}
      />
    );
  }

  if (view.kind === 'chapters') {
    return coached(
      <div className="cmp-screen cmp-home">
        <div className="cmp-page">
          <ExpeditionsTab state={state} onPick={(dungeonId, rank) => setView({ kind: 'lockIn', dungeonId, rank })} onChallenge={(interlude) => setView({ kind: 'challenge', interlude, again: false })} />
        </div>
        <div className="cmp-actions cmp-chapters-back">
          <button className="cmp-quiet-button" onClick={() => setView({ kind: 'home', tab: 'base' })}>
            Back to camp
          </button>
        </div>
      </div>
    );
  }

  const tab = view.kind === 'home' ? view.tab : 'base';
  return coached(
    <div className="cmp-screen cmp-home">
      <div className="cmp-page">
        {tab === 'party' && <PartyTab state={state} onChange={setState} onEditMoves={(rosterId) => setView({ kind: 'home', tab: 'essence', focus: rosterId })} />}
        {tab === 'essence' && <EssenceTab key={view.kind === 'home' ? view.focus : undefined} state={state} focus={view.kind === 'home' ? view.focus : undefined} onChange={setState} />}
        {tab === 'shop' && (
          <ShopTab
            state={state}
            onChange={setState}
            onHire={(heroId) => {
              const next = hire(state, content, heroId);
              if (next === state) return;
              setState(next);
              setView({ kind: 'hired', heroId, seated: next.party.includes(heroId) });
            }}
          />
        )}
        {tab === 'sketchbook' && <SketchbookTab state={state} onChange={setState} />}
        {tab === 'base' && <CampTab state={state} onChange={setState} onExit={onExit} onVenture={() => setView(practiceDue(state) ? { kind: 'practiceFight', fight: practiceEncounter(state, content) } : { kind: 'chapters' })} />}
      </div>
      <nav className="cmp-tabs">
        {TABS.map((t) => ({ ...t, locked: (t.id === 'shop' && !shopOpen(state) && Object.keys(state.met).length === 0) || (t.id === 'sketchbook' && !sketchbookOpen(state)) })).map((t) => (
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

/** Before the first fight: the two of them face the chapter's Doodles on its own painting. */
function TutorialIntro({ state, again, onFight }: { state: CampaignState; again: boolean; onFight: () => void }) {
  const starter = rosterHeroes[state.roster[0].heroId];
  const guideId = guideEntry(state, content, 0).heroId;
  const dungeon = campaignDungeon(state, state.order[0]);
  return (
    <div className="cmp-screen cmp-face-off" style={{ backgroundImage: `url(${locationBackdrop(dungeon.locationId) ?? ''})` }}>
      <div className="cmp-face-off-ground">
        <HeroPortrait heroId={guideId} className="cmp-face-off-hero" />
        <HeroPortrait heroId={starter.id} className="cmp-face-off-hero" />
        <span className="cmp-face-off-gap" />
        {dungeon.tutorialDoodles.map((id, i) => (
          <HeroPortrait key={i} heroId={id} seed={`${id}${i}`} className="cmp-face-off-hero is-foe" />
        ))}
      </div>
      <div className="qar-foot">
        <div className="qar-bubble is-on">
          <b>{APPRENTICE_NAME}</b>
          <span>
            {again
              ? `“Up you get. Again, and lead with ${starter.name} this time.”`
              : '“Doodles, already! They belong to the Inkmaster: lost drawings he never finished, and every one of them does as he says.”'}
          </span>
        </div>
        <div className="qar-go is-on">
          <PlateButton className="cmp-coach-go" onClick={onFight}>
            <PlateIcon kind="fight" />
            Fight
          </PlateButton>
        </div>
      </div>
    </div>
  );
}

type CollectionSort = 'level' | 'element';
const SORT_LABEL: Record<CollectionSort, string> = { level: 'Level', element: 'Element' };

/** A hero as a card: its worn look on its element's colour, its typing on top and its level below. */
function HeroCard({ entry, lifted, onTap }: { entry: RosterEntry; lifted?: boolean; onTap: () => void }) {
  const hero = rosterHeroes[entry.heroId];
  const types = rosterEntryTypes(hero, entry);
  return (
    <button className={`cmp-card${lifted ? ' is-lifted' : ''}${entry.down ? ' is-down' : ''}`} style={{ '--card-el': getTypeColor(types[0]) } as CSSProperties} onClick={onTap}>
      <span className="cmp-card-types">
        {types.map((t) => (
          <TypeBadge key={t} type={t} iconOnly />
        ))}
      </span>
      <HeroPortrait heroId={entry.heroId} pathId={formIdFor(entry)} className="cmp-card-portrait" />
      <span className="cmp-card-level">Lv {levelOf(entry)}</span>
    </button>
  );
}

/** Clash Royale's deck screen: the six who go on top, every other hero below; Use, then the seat it takes. */
function PartyTab({ state, onChange, onEditMoves }: { state: CampaignState; onChange: (next: CampaignState) => void; onEditMoves: (rosterId: string) => void }) {
  const [menu, setMenu] = useState<string | null>(null);
  const [using, setUsing] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [sort, setSort] = useState<CollectionSort>('level');
  const inParty = new Set(state.party);
  const byId = (id: string) => state.roster.find((e) => e.rosterId === id)!;
  const element = (e: RosterEntry) => TYPES.indexOf(rosterHeroes[e.heroId].types[0] as (typeof TYPES)[number]);
  const collection = state.roster
    .filter((e) => !inParty.has(e.rosterId))
    .sort((a, b) => (sort === 'element' ? element(a) - element(b) : 0) || xpOrder(b) - xpOrder(a) || rosterHeroes[a.heroId].name.localeCompare(rosterHeroes[b.heroId].name));

  const held = new Set(state.roster.map((e) => e.heroId));
  const notFound = Object.values(rosterHeroes)
    .filter((h) => !held.has(h.id) && h.id !== QUILL_HERO_ID)
    .sort((a, b) => TYPES.indexOf(a.types[0] as (typeof TYPES)[number]) - TYPES.indexOf(b.types[0] as (typeof TYPES)[number]) || Number(b.id in state.met) - Number(a.id in state.met) || a.name.localeCompare(b.name));

  const seat = (index: number) => {
    if (!using) return;
    const party = [...state.party];
    if (index < party.length) party[index] = using;
    else party.push(using);
    onChange(setParty(state, party));
    setUsing(null);
  };
  const use = (rosterId: string) => {
    setMenu(null);
    if (state.party.length < PARTY_SIZE) onChange(setParty(state, [...state.party, rosterId]));
    else setUsing(rosterId);
  };
  const menuFor = (rosterId: string, seated: boolean) =>
    menu === rosterId && (
      <span className="cmp-card-menu">
        {!seated && <button onClick={() => use(rosterId)}>Use</button>}
        {seated && state.party.length > 1 && (
          <button
            onClick={() => {
              onChange(setParty(state, state.party.filter((id) => id !== rosterId)));
              setMenu(null);
            }}
          >
            Remove
          </button>
        )}
        <button
          className="is-info"
          onClick={() => {
            setInfo(rosterId);
            setMenu(null);
          }}
        >
          Info
        </button>
      </span>
    );

  return (
    <div className="cmp-tab-page cmp-deck-page" onClick={() => setMenu(null)}>
      <h2 className="cmp-title">Party</h2>
      <div className={`cmp-deck${using ? ' is-choosing' : ''}`}>
        {Array.from({ length: PARTY_SIZE }, (_, i) => {
          const id = state.party[i];
          if (!id) return <button key={`open${i}`} className="cmp-card is-open" onClick={() => seat(i)} />;
          return (
            <span key={id} className="cmp-card-slot" data-roster={id} onClick={(e) => e.stopPropagation()}>
              <HeroCard entry={byId(id)} onTap={() => (using ? seat(i) : setMenu(menu === id ? null : id))} />
              <HeldMark state={state} entry={byId(id)} onChange={onChange} hanging />
              {menuFor(id, true)}
            </span>
          );
        })}
      </div>
      {using ? (
        <div className="cmp-using" onClick={(e) => e.stopPropagation()}>
          <HeroCard entry={byId(using)} lifted onTap={() => setUsing(null)} />
          <button className="cmp-quiet-button" onClick={() => setUsing(null)}>
            Cancel
          </button>
        </div>
      ) : (
        collection.length > 0 && (
          <>
            <div className="cmp-collection-head">
              <h3 className="cmp-subtitle">Collection</h3>
              <button className="cmp-sort" onClick={() => setSort(sort === 'level' ? 'element' : 'level')}>
                {SORT_LABEL[sort]}
              </button>
            </div>
            <div className="cmp-collection">
              {collection.map((e) => (
                <span key={e.rosterId} className="cmp-card-slot" data-roster={e.rosterId} onClick={(ev) => ev.stopPropagation()}>
                  <HeroCard entry={e} onTap={() => setMenu(menu === e.rosterId ? null : e.rosterId)} />
                  <HeldMark state={state} entry={e} onChange={onChange} />
                  {menuFor(e.rosterId, false)}
                </span>
              ))}
            </div>
          </>
        )
      )}
      {!using && notFound.length > 0 && (
        <>
          <h3 className="cmp-subtitle">Not found</h3>
          <div className="cmp-collection cmp-not-found">
            {notFound.map((h) => {
              const beaten = h.id in state.met;
              return (
                <span key={h.id} className={`cmp-card ${beaten ? 'is-beaten' : 'is-unseen'}`} data-hero={h.id} style={{ '--card-el': getTypeColor(h.types[0]) } as CSSProperties}>
                  {beaten && (
                    <span className="cmp-card-types">
                      <TypeBadge type={h.types[0]} iconOnly />
                    </span>
                  )}
                  <HeroPortrait heroId={h.id} className="cmp-card-portrait" look={null} />
                </span>
              );
            })}
          </div>
        </>
      )}
      {info && <CampaignHeroSheet state={state} rosterId={info} onChange={onChange} onClose={() => setInfo(null)} onEditMoves={() => onEditMoves(info)} />}
    </div>
  );
}

const xpOrder = (e: RosterEntry) => e.xp;

function CampTab({ state, onChange, onExit, onVenture }: { state: CampaignState; onChange: (next: CampaignState) => void; onExit: () => void; onVenture: () => void }) {
  const [options, setOptions] = useState(false);
  useEffect(() => {
    if (state.camp.homecoming && !isGuided(state)) onChange(welcomeHome(state));
  }, [state, onChange]);
  return (
    <div className="cmp-tab-page cmp-camp">
      <CampScene state={state} onChange={onChange} />
      <div className="cmp-camp-top">
        <button className="cmp-menu-button" aria-label="Options" onClick={() => setOptions(true)}>
          <HubGlyph name="menu" />
        </button>
        <div className="cmp-purse">
          {state.candy > 0 && (
            <div className="cmp-coins is-candy">
              <img src={campaignIcon('candy')} alt="Exp. Candy" draggable={false} />
              {state.candy}
            </div>
          )}
          {state.bookmarks > 0 && (
            <div className="cmp-coins is-bookmark">
              <img src={campaignIcon('bookmark')} alt="Bookmarks" draggable={false} />
              {state.bookmarks}
            </div>
          )}
          {state.paint > 0 && (
            <div className="cmp-coins is-paint">
              <img src={campaignIcon('paint')} alt="Paint Drops" draggable={false} />
              {state.paint}
            </div>
          )}
          <div className="cmp-coins">
            <img src={campaignIcon('coins')} alt="" draggable={false} />
            {state.coins}
          </div>
        </div>
      </div>
      <EssenceRow essence={state.essence} />
      {options && <CampOptions onClose={() => setOptions(false)} onExit={onExit} />}
      <div className="cmp-camp-foot">
        {(state.hires > 0 || !isGuided(state)) && (
          <PlateButton className="cmp-venture" onClick={onVenture}>
            Play
          </PlateButton>
        )}
      </div>
    </div>
  );
}

/** Sound, the connection and the rules; in a dev build, a way out to the old title and its Dev menu. */
function CampOptions({ onClose, onExit }: { onClose: () => void; onExit: () => void }) {
  const [rules, setRules] = useState(false);
  const erase = useArmedTap(() => {
    eraseAllData();
    window.location.reload();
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
          <span key={type} className={`cmp-essence${n > 0 ? '' : ' is-empty'}`} title={`${type} essence`}>
            <img src={essenceIcon(type)} alt="" draggable={false} />
            <span className="cmp-essence-count">{n}</span>
          </span>
        );
      })}
    </div>
  );
}

type BookPage = { kind: 'chapter'; id: string; place: number } | { kind: 'interlude'; interlude: Interlude; place: number };

const PAGE_GAP = 18;

/** The Inkmaster's Book: a chapter a page, turned sideways, with every chapter a tab on the fore edge. */
function ExpeditionsTab({ state, onPick, onChallenge }: { state: CampaignState; onPick: (dungeonId: string, rank: number) => void; onChallenge: (interlude: Interlude) => void }) {
  const interludesAt = (place: number): BookPage[] =>
    INTERLUDES.filter((i) => (place < state.order.length ? i.place === place : i.place >= place)).map((interlude) => ({ kind: 'interlude', interlude, place }));
  const pages: BookPage[] = [...state.order.flatMap((id, place): BookPage[] => [...interludesAt(place), { kind: 'chapter', id, place }]), ...interludesAt(state.order.length)];
  const pageOpen = (page: BookPage) => (page.kind === 'chapter' ? dungeonOpen(state, page.id) || !dungeonBefore(state, page.id) : interludeOpen(state, page.interlude));
  const reading = pages.reduce((last, page, i) => (pageOpen(page) ? i : last), 0);
  const [at, setAt] = useState(reading);
  const strip = useRef<HTMLDivElement>(null);

  const turnTo = (i: number, smooth: boolean) => {
    const el = strip.current;
    if (el) el.scrollTo({ left: i * (el.clientWidth + PAGE_GAP), behavior: smooth ? 'smooth' : 'auto' });
  };
  useLayoutEffect(() => turnTo(reading, false), []);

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
        {pages.map((page, i) => (page.kind === 'chapter' ? chapterPage(page.id, page.place, i) : interludePage(page.interlude, page.place, i)))}
      </div>
      <div className="xb-thumbs">
        {pages.map((page, i) => {
          const open = pageOpen(page);
          if (page.kind === 'interlude')
            return <button key={page.interlude.id} className={`xb-thumb is-interlude${open ? '' : ' is-locked'}${i === at ? ' is-on' : ''}`} aria-label={QUILL_INTERLUDE[page.interlude.id].name} onClick={() => turnTo(i, true)} />;
          const dungeon = campaignDungeon(state, page.id);
          const done = (state.cleared[page.id] ?? 0) >= dungeon.ranks.length;
          return (
            <button key={page.id} className={`xb-thumb${open ? '' : ' is-locked'}${i === at ? ' is-on' : ''}`} style={{ '--tint': locations[dungeon.locationId].tintRgb } as CSSProperties} aria-label={chapterName(dungeon, page.place)} onClick={() => turnTo(i, true)}>
              {dungeon.finale ? '✦' : page.place + 2}
              {done && <span className="xb-thumb-star">★</span>}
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
    const before = dungeonBefore(state, id);
    const lock = !before ? '' : INTERLUDES.some((i) => i.place === place && interludeOpen(state, i)) ? `Beat ${APPRENTICE_NAME} to open` : `Clear ${locations[campaignDungeon(state, before).locationId].name} Rank I to open`;
    return (
      <div key={id} className={`xb-page xb-tier-${pageTier(place, dungeon.finale)}${open ? '' : ' is-locked'}`} style={{ '--tint': location.tintRgb } as CSSProperties}>
        {index === reading && <span className="xb-ribbon" aria-hidden="true" />}
        <span className="xb-chapter">{chapterName(dungeon, place)}</span>
        <h3 className="xb-name">{location.name}</h3>
        <div className="xb-plate" style={{ backgroundImage: `url(${locationBackdrop(location.id, 'map') ?? ''})` }}>
          <span className="xb-types">
            {(dungeon.finale ? [] : location.spawnTypes ?? []).map((t) => {
              const icon = essenceIcon(t);
              return icon ? <img key={t} src={icon} alt={t} draggable={false} /> : null;
            })}
          </span>
          {location.guardianFinalEnemyId && <HeroPortrait heroId={location.guardianFinalEnemyId} className="xb-guardian" />}
        </div>
        {open ? (
          <div className="xb-seals">
            {dungeon.ranks.map((rank) => {
              const can = rankOpen(state, dungeon, rank.rank);
              const done = cleared >= rank.rank;
              return (
                <button key={rank.rank} data-rank={`${id}:${rank.rank}`} className={`xb-seal xb-r${Math.min(rank.rank, 3)}${done ? ' is-cleared' : ''}${can ? '' : ' is-locked'}${can && !done ? ' is-next' : ''}`} disabled={!can} onClick={() => onPick(id, rank.rank)}>
                  {rank.rank >= 3 && <span className="xb-rays" aria-hidden="true" />}
                  <span className="xb-disc">{ROMAN[rank.rank]}</span>
                  <span className="xb-level">Lv {rank.recommendedLevel}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <span className="xb-clasp">{lock}</span>
        )}
      </div>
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

/** Paper for the first chapters, a gilt frame through the middle, dark leaf and gold from the seventh on. */
function pageTier(place: number, finale?: boolean): number {
  return finale || place >= 6 ? 3 : place >= 3 ? 2 : 1;
}

/** Which ending a Library clear owes: the first, the true one at its level 100 rank, or none. */
type Ending = 'first' | 'true' | null;

function chapterName(dungeon: { finale?: boolean }, place: number): string {
  return dungeon.finale ? 'The End of the Book' : `Chapter ${place + 2}`;
}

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
  return [{ head: 'Chapter 1 · The Camp', name: 'Where it started' }, ...chapters, { head: 'The End of the Book', name: 'The Inkmaster' }, { head: 'Who read it', name: party }, { head: 'And', name: APPRENTICE_NAME }];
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

const ROMAN = ['', 'I', 'II', 'III', 'IV'];

function LockIn({ state, dungeon, rank, onChange, onBack, onSetOut }: { state: CampaignState; dungeon: Dungeon; rank: number; onChange: (next: CampaignState) => void; onBack: () => void; onSetOut: () => void }) {
  const location = locations[dungeon.locationId];
  return (
    <div className="cmp-screen cmp-lockin">
      <h2 className="cmp-title">
        {location.name} · Rank {ROMAN[rank]}
      </h2>
      <div className="cmp-list">
        {partyEntries(state).map((entry) => {
          const hero = rosterHeroes[entry.heroId];
          return (
            <div key={entry.rosterId} className="cmp-hero-row is-static">
              <HeroPortrait heroId={entry.heroId} pathId={formIdFor(entry)} className="cmp-row-portrait" />
              <span className="cmp-row-body">
                <span className="cmp-name">{hero.name}</span>
                <span className="cmp-row-meta">
                  {rosterEntryTypes(hero, entry).map((t) => (
                    <TypeBadge key={t} type={t} iconOnly />
                  ))}
                  <span className="cmp-level">Lv {levelOf(entry)}</span>
                </span>
              </span>
              <ItemSlot state={state} rosterId={entry.rosterId} onChange={onChange} />
            </div>
          );
        })}
        {isGuided(state) && <GuideRow state={state} />}
      </div>
      <div className="cmp-actions">
        <PlateButton className="cmp-coach-go" onClick={onSetOut}>Set out</PlateButton>
        <button className="cmp-quiet-button" onClick={onBack}>
          Back
        </button>
      </div>
    </div>
  );
}

function PlateIcon({ kind }: { kind: 'fight' | 'rest' | 'boss' }) {
  return <img className="cmp-plate-icon" src={campaignIcon(kind)} alt="" draggable={false} />;
}

/** The Rival beside a lone starter, on the lock-in: it goes too, and it earns nothing. */
function GuideRow({ state }: { state: CampaignState }) {
  const guide = guideEntry(state, content, 0);
  return (
    <div className="cmp-hero-row is-static is-guide">
      <HeroPortrait heroId={guide.heroId} className="cmp-row-portrait" />
      <span className="cmp-row-body">
        <span className="cmp-name">{APPRENTICE_NAME}</span>
        <span className="cmp-row-meta">
          {apprentices[guide.heroId].types.map((t) => (
            <TypeBadge key={t} type={t} iconOnly />
          ))}
          <span className="cmp-level">Lv {levelOf(guide)}</span>
        </span>
      </span>
    </div>
  );
}
