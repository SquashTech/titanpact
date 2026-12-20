import { useEffect, useState, type CSSProperties, type ReactElement } from 'react';
import { rosterHeroes, allCombatants } from '../../data/content';
import { moves } from '../../data/moves';
import { enemies } from '../../data/enemies';
import { locations } from '../../data/locations';
import { progressionTable } from '../../data/progression';
import type { Dungeon } from '../../data/dungeons';
import type { CombatState } from '../../engine/state';
import { levelOf } from '../../run/growth';
import { formIdFor, rosterEntryTypes } from '../../run/progression';
import type { Sigil } from '../../run/campaignForms';
import {
  PARTY_SIZE,
  boxJackpotAt,
  STARTER_IDS,
  INTERLUDES,
  interludeEncounter,
  interludeOpen,
  interludeTeam,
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
  hirePrice,
  isGuided,
  tutorialEncounter,
  winTutorial,
  wandererPool,
  loseExpedition,
  partyEntries,
  dungeonBefore,
  dungeonOpen,
  rankOpen,
  restFloor,
  setParty,
  startExpedition,
  winFloor,
  type CampaignState,
  type FloorEncounter,
  type HeroGrowth,
} from '../../run/campaign';
import { FightScreen } from '../combat/FightScreen';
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
import campArt from '../../../art/campaign/camp.png';
import { canPourAny, essenceTypeOf } from '../../run/essence';
import { campaignIcon, essenceIcon, type CampaignIconId } from './campaignIcons';
import { playSfx } from '../../audio/sfx';
import { CampaignHaul } from './CampaignHaul';
import { CampaignHeroSheet } from './CampaignHeroSheet';
import { Shrine } from './Shrine';
import { HeldMark, ItemCard, ItemSlot, ItemsTab } from './ItemSlot';
import { useWearLooks } from '../shared/looks';
import { ShopTab } from './ShopTab';
import { shopOpen } from '../../run/campaignShop';
import { DungeonTrail } from './DungeonTrail';
import { EssenceBoxOpen } from './EssenceBoxOpen';
import { equipment } from '../../data/equipment';
import { Coach, CoachLine, type CoachStep } from './Coach';
import { LessonCoach, lessonFor } from './lessons';
import { QUILL_INTERLUDE, QUILL_INTRO, QUILL_ON_STARTER, QUILL_STARTER_ASK } from '../../data/quillLines';
import { GuideHand } from '../story/GuideHand';
import { HubGlyph } from '../shared/nodeIcons';
import { AudioSettings } from '../shared/AudioSettings';
import { OfflineStatus } from '../shared/OfflineStatus';
import { guidedFirstFloor, switchLesson, tutorialGuide } from '../../run/campaignTutorial';
import { APPRENTICE_NAME, apprenticeId, apprentices } from '../../data/apprentice';
import './campaign.css';

const content = { heroes: rosterHeroes, moves, progression: progressionTable };

/** The Items tab stands once the account owns an item. */
const ownsItem = (state: CampaignState) => state.items.length > 0 || state.roster.some((e) => e.equipment.length > 0);

type Tab = 'shop' | 'party' | 'items' | 'base';
const TABS: readonly { id: Tab; label: string; icon: CampaignIconId }[] = [
  { id: 'shop', label: 'Shop', icon: 'tabShop' },
  { id: 'party', label: 'Party', icon: 'tabParty' },
  { id: 'base', label: 'Camp', icon: 'tabCamp' },
  { id: 'items', label: 'Items', icon: 'tabItems' },
];

type View =
  | { kind: 'home'; tab: Tab }
  | { kind: 'chapters' }
  | { kind: 'lockIn'; dungeonId: string; rank: number }
  | { kind: 'dungeon' }
  | { kind: 'fight'; fight: FloorEncounter }
  | { kind: 'floorWon'; report: HeroGrowth[]; coins: number; cleared: boolean; sigil: Sigil | null; essence: Record<string, number>; met: string | null; guideLeft: boolean; eraser: boolean; item: string | null }
  | { kind: 'tutorial'; again: boolean }
  | { kind: 'tutorialFight'; fight: FloorEncounter }
  | { kind: 'tutorialWon'; report: HeroGrowth[]; coins: number }
  | { kind: 'challenge'; interlude: Interlude; again: boolean }
  | { kind: 'challengeFight'; interlude: Interlude; fight: FloorEncounter }
  | { kind: 'challengeWon'; interlude: Interlude; report: HeroGrowth[]; met: string[] }
  | { kind: 'challengeJoin'; interlude: Interlude; met: string[] }
  | { kind: 'shrine' }
  | { kind: 'board' }
  | { kind: 'hired'; heroId: string; seated: boolean }
  | { kind: 'rested'; banked: number }
  | { kind: 'opened'; essence: Record<string, number> }
  | { kind: 'found'; itemId: string }
  | { kind: 'defeat'; unsecuredLost: number; bankLost: number };

const GO = '.cmp-coach-go .plate-cta';

/** The guided opening, until the first dungeon's Rank I falls: the one tap each screen asks for (docs/campaign-tutorial.md). */
function coachStep(state: CampaignState, view: View): CoachStep | null {
  if (!isGuided(state)) return null;
  switch (view.kind) {
    case 'tutorial':
    case 'tutorialWon':
    case 'hired':
    case 'lockIn':
    case 'rested':
    case 'opened':
    case 'found':
    case 'floorWon':
    case 'defeat':
      return { point: GO };
    case 'board':
      return state.hires === 0 ? { point: '.cmp-hire:not(:disabled)', line: 'Anyone here will fight beside you for coins. Pick one.' } : null;
    case 'home': {
      if (state.hires === 0) return view.tab === 'base' ? { point: '.cmp-coach-board' } : { point: '.cmp-tab[data-tab="base"]' };
      return view.tab === 'base' ? { point: '.cmp-venture', line: 'A party of two. This camp is the first chapter of his book. Time to turn the page.' } : { point: '.cmp-tab[data-tab="base"]' };
    }
    case 'chapters':
      return { point: `.cmp-rank[data-rank="${state.order[0]}:1"]`, line: 'Every place in the book is a chapter. Rank I first: every rank above it is harder, and pays more.' };
    case 'dungeon': {
      const expedition = state.expedition;
      // A fork is the player's to choose: the coach lets go of the screen.
      if (!expedition || currentStops(state).length > 1) return null;
      const floor = currentFloor(state, campaignDungeon(state, expedition.dungeonId));
      if (floor === 'boss') return { point: GO, line: 'The Guardian. Hit it with what it is weak to.' };
      return { point: GO, line: expedition.floor === 0 ? 'One floor at a time. The Guardian waits at the top.' : undefined };
    }
    default:
      return null;
  }
}

export function CampaignApp({ onExit }: { onExit: () => void }) {
  const [state, setState] = useState<CampaignState | null>(() => loadCampaign());
  const [view, setView] = useState<View>(() => (state?.expedition ? { kind: 'dungeon' } : state?.tutorial ? { kind: 'tutorial', again: false } : { kind: 'home', tab: 'base' }));

  const [introSeen, setIntroSeen] = useState(false);

  useEffect(() => {
    if (state) storeCampaign(state);
  }, [state]);
  useWearLooks(state?.wearing);

  const dungeon = state?.expedition ? campaignDungeon(state, state.expedition.dungeonId) : null;
  const location = dungeon ? locations[dungeon.locationId] : null;

  const track = view.kind === 'fight' ? (view.fight.boss ? 'boss' : 'battle') : view.kind === 'tutorialFight' ? 'battle' : view.kind === 'challengeFight' ? 'boss' : location && hasMusic(location.id) ? location.id : 'titleScreen';
  useEffect(() => setTrack(track), [track]);

  const coach = state ? coachStep(state, view) : null;
  const [taught, setTaught] = useState(false);
  useEffect(() => {
    if (view.kind === 'dungeon') setTaught(false);
  }, [view.kind]);
  const lesson = state && !coach && (view.kind === 'home' || view.kind === 'shrine') ? lessonFor(state, taught) : null;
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
            setTaught(true);
            setState((s) => (s && !s.lessons.includes(lesson.id) ? { ...s, lessons: [...s.lessons, lesson.id] } : s));
          }} />
      </>
    ) : (
      screen
    );

  if (!state && !introSeen) return <QuillIntro onDone={() => setIntroSeen(true)} />;
  if (!state)
    return (
      <StarterPick
        onPick={(heroId) => {
          setState(createCampaign(content, heroId));
          setView({ kind: 'tutorial', again: false });
        }}
      />
    );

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
            setView({ kind: 'tutorialWon', report: won.report, coins: won.coins });
          }}
          onExitToTitle={() => setView({ kind: 'tutorial', again: true })}
          exitLabel="Start the fight again"
        />
      </LocationProvider>
    );
  }
  if (view.kind === 'tutorialWon') {
    return coached(<CampaignHaul state={state} onChange={setState} report={view.report} coins={view.coins} cleared={false} sigil={null} essence={{}} met={null} guideLeft={false} eraser={false} guideHeroId={null} continueLabel="To the Recruit Board" onContinue={() => setView({ kind: 'board' })} />);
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
    return coached(<CampaignHaul state={state} onChange={setState} report={view.report} coins={0} cleared={false} sigil={null} essence={{}} met={null} guideLeft={false} eraser={false} guideHeroId={null} continueLabel="Go on" onContinue={() => setView({ kind: 'challengeJoin', interlude, met: view.met })} />);
  }
  if (view.kind === 'challengeJoin') {
    return coached(
      <div className="cmp-screen cmp-result">
        <div className="cmp-challenge-faces">
          {view.met.map((id) => (
            <HeroPortrait key={id} heroId={id} className="cmp-challenge-face" />
          ))}
        </div>
        <h2 className="cmp-title">On the Recruit Board</h2>
        <p className="cmp-line">{quillSays(state, view.interlude, 'won')}</p>
        <div className="cmp-actions">
          <PlateButton className="cmp-coach-go" onClick={() => setView({ kind: 'board' })}>To the Recruit Board</PlateButton>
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
              setState(won.state);
              setView({ kind: 'floorWon', report: won.report, coins: won.coins, cleared: won.cleared, sigil: won.sigil, essence: won.essence, met: won.met, guideLeft: won.guideLeft, eraser: won.eraser, item: won.item });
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
        onChange={setState}
        report={view.report}
        coins={view.coins}
        cleared={view.cleared}
        sigil={view.sigil}
        essence={view.essence}
        met={view.met}
        guideLeft={view.guideLeft}
        eraser={view.eraser}
        item={view.item}
        guideHeroId={guideEntry(state, content, 0).heroId}
        continueLabel={view.cleared ? 'Back to camp' : 'Go on'}
        onContinue={() => setView(view.cleared ? { kind: 'home', tab: 'base' } : { kind: 'dungeon' })}
      />
    );
  }
  if (view.kind === 'shrine') {
    return coached(<Shrine state={state} onChange={setState} onBack={() => setView({ kind: 'home', tab: 'base' })} />);
  }
  if (view.kind === 'board') {
    return coached(
      <RecruitBoard
        state={state}
        onHire={(heroId) => {
          const next = hire(state, content, heroId);
          if (next === state) return;
          setState(next);
          setView({ kind: 'hired', heroId, seated: next.party.includes(heroId) });
        }}
        onBack={() => setView({ kind: 'home', tab: 'base' })}
      />
    );
  }
  if (view.kind === 'hired') {
    const hero = rosterHeroes[view.heroId];
    return coached(
      <div className="cmp-screen cmp-result">
        <HeroPortrait heroId={view.heroId} className="cmp-result-icon" />
        <h2 className="cmp-title">{hero.name} joins you</h2>
        {!view.seated && <p className="cmp-line">The party is full, so {hero.name} waits with the collection.</p>}
        <div className="cmp-actions">
          <PlateButton className="cmp-coach-go" onClick={() => setView({ kind: 'home', tab: 'party' })}>To the party</PlateButton>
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
        {tab === 'party' && <PartyTab state={state} onChange={setState} />}
        {tab === 'items' && <ItemsTab state={state} onChange={setState} />}
        {tab === 'shop' && <ShopTab state={state} onChange={setState} />}
        {tab === 'base' && <CampTab state={state} onExit={onExit} onShrine={() => setView({ kind: 'shrine' })} onBoard={() => setView({ kind: 'board' })} onVenture={() => setView({ kind: 'chapters' })} />}
      </div>
      <nav className="cmp-tabs">
        {TABS.filter((t) => (t.id !== 'items' || ownsItem(state)) && (t.id !== 'shop' || shopOpen(state))).map((t) => (
          <button
            key={t.id}
            data-tab={t.id}
            className={`cmp-tab${t.id === tab ? ' is-on' : ''}`}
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

function StarterPick({ onPick }: { onPick: (heroId: string) => void }) {
  const [picked, setPicked] = useState<string | null>(null);
  return (
    <div className="cmp-screen cmp-starter">
      <h2 className="cmp-title">Choose your first hero</h2>
      <div className="cmp-starter-row">
        {STARTER_IDS.map((id) => {
          const hero = rosterHeroes[id];
          return (
            <button key={id} className={`cmp-starter-card${picked === id ? ' is-picked' : ''}`} onClick={() => setPicked(id)}>
              <HeroPortrait heroId={id} className="cmp-starter-portrait" />
              <span className="cmp-name">{hero.name}</span>
              <TypeBadge type={hero.types[0]} />
            </button>
          );
        })}
      </div>
      <div className="cmp-actions">
        <PlateButton className="cmp-coach-go" disabled={!picked} onClick={() => picked && onPick(picked)}>
          {picked ? `Begin with ${rosterHeroes[picked].name}` : 'Begin'}
        </PlateButton>
      </div>
      <CoachLine heroId={QUILL_PORTRAIT} line={picked ? QUILL_ON_STARTER[picked] ?? QUILL_STARTER_ASK : QUILL_STARTER_ASK} />
      {picked && <GuideHand selector={GO} raised />}
    </div>
  );
}

/** Quill before any save exists: who he is and what the campaign is for, a line a tap. */
function QuillIntro({ onDone }: { onDone: () => void }) {
  const [at, setAt] = useState(0);
  const last = at === QUILL_INTRO.length - 1;
  return (
    <div className="cmp-screen cmp-result">
      <HeroPortrait heroId={QUILL_PORTRAIT} className="cmp-intro-portrait" />
      <h2 className="cmp-title">{APPRENTICE_NAME}</h2>
      <p className="cmp-line" key={at}>“{QUILL_INTRO[at]}”</p>
      <div className="cmp-actions">
        <PlateButton className="cmp-coach-go" onClick={() => (last ? onDone() : setAt(at + 1))}>
          {last ? 'Choose a partner' : 'Go on'}
        </PlateButton>
      </div>
      <GuideHand selector={GO} raised />
    </div>
  );
}

/** Before the first fight: the guide's one line, naming who the starter hits hard. */
function TutorialIntro({ state, again, onFight }: { state: CampaignState; again: boolean; onFight: () => void }) {
  const starter = rosterHeroes[state.roster[0].heroId];
  const guideId = guideEntry(state, content, 0).heroId;
  const prey = campaignDungeon(state, state.order[0]).drops[0];
  return (
    <div className="cmp-screen cmp-result">
      <HeroPortrait heroId={guideId} className="cmp-result-icon" />
      <h2 className="cmp-title">{APPRENTICE_NAME}</h2>
      <p className="cmp-line">
        {again
          ? `“Up you get. Again, and lead with ${starter.name} this time.”`
          : `“Doodles, right on the path. ${starter.name}'s ${starter.types[0]} hits ${prey} hard. I'll keep up.”`}
      </p>
      <div className="cmp-actions">
        <PlateButton className="cmp-coach-go" onClick={onFight}>
          <PlateIcon kind="fight" />
          Fight
        </PlateButton>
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
/** A quiet mark on a hero that has essence to pour and room for it. */
function PourGlint({ state, entry }: { state: CampaignState; entry: RosterEntry }) {
  const hero = rosterHeroes[entry.heroId];
  return canPourAny(state, entry, hero) ? <img className="cmp-pour-glint" src={essenceIcon(essenceTypeOf(hero))} alt="" /> : null;
}

function PartyTab({ state, onChange }: { state: CampaignState; onChange: (next: CampaignState) => void }) {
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
    .filter((h) => !held.has(h.id))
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
              <PourGlint state={state} entry={byId(id)} />
              <HeldMark state={state} entry={byId(id)} onChange={onChange} />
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
                  <PourGlint state={state} entry={e} />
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
      {info && <CampaignHeroSheet state={state} rosterId={info} onChange={onChange} onClose={() => setInfo(null)} />}
    </div>
  );
}

const xpOrder = (e: RosterEntry) => e.xp;

function CampTab({ state, onExit, onShrine, onBoard, onVenture }: { state: CampaignState; onExit: () => void; onShrine: () => void; onBoard: () => void; onVenture: () => void }) {
  const shrine = Object.keys(state.sigils).length > 0 || Object.keys(state.forms).length > 0;
  const board = Object.keys(state.met).length > 0 || state.hires > 0;
  const [options, setOptions] = useState(false);
  return (
    <div className="cmp-tab-page cmp-camp">
      <div className="cmp-camp-top">
        <button className="cmp-menu-button" aria-label="Options" onClick={() => setOptions(true)}>
          <HubGlyph name="menu" />
        </button>
        <div className="cmp-coins">
          <img src={campaignIcon('coins')} alt="" draggable={false} />
          {state.coins}
        </div>
      </div>
      <EssenceRow essence={state.essence} />
      {options && <CampOptions onClose={() => setOptions(false)} onExit={onExit} />}
      <img className="cmp-camp-scene" src={campArt} alt="The camp: a tent and a campfire in a meadow" draggable={false} />
      <div className="cmp-camp-foot">
        {(shrine || board) && (
          <div className="cmp-camp-doors">
            {board && <CampDoor className="cmp-coach-board" icon="board" label="Recruits" onClick={onBoard} />}
            {shrine && <CampDoor className="cmp-door-shrine" icon="shrine" label="Shrine" onClick={onShrine} />}
          </div>
        )}
        {(state.hires > 0 || !isGuided(state)) && (
          <PlateButton className="cmp-venture" onClick={onVenture}>
            Venture forth!
          </PlateButton>
        )}
      </div>
    </div>
  );
}

/** Sound and the connection; in a dev build, a way out to the old title and its Dev menu. */
function CampOptions({ onClose, onExit }: { onClose: () => void; onExit: () => void }) {
  return (
    <div className="log-overlay" onClick={onClose}>
      <div className="log-panel options-panel is-gilt-sheet" onClick={(e) => e.stopPropagation()}>
        <h3 className="gilt-dialog-title">Options</h3>
        <div className="options-list">
          <AudioSettings />
          <OfflineStatus />
          {import.meta.env.DEV && (
            <button className="options-item" onClick={onExit}>
              <span className="options-item-glyph" aria-hidden="true">
                ⚙
              </span>
              Dev title
            </button>
          )}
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

function CampDoor({ icon, label, className, onClick }: { icon: CampaignIconId; label: string; className?: string; onClick: () => void }) {
  return (
    <button
      className={`cmp-camp-door${className ? ` ${className}` : ''}`}
      onClick={() => {
        playSfx('ui.confirm');
        onClick();
      }}
    >
      <img src={campaignIcon(icon)} alt="" draggable={false} />
      <span className="cmp-camp-door-label">{label}</span>
    </button>
  );
}

function ExpeditionsTab({ state, onPick, onChallenge }: { state: CampaignState; onPick: (dungeonId: string, rank: number) => void; onChallenge: (interlude: Interlude) => void }) {
  const interludesAt = (place: number) =>
    INTERLUDES.filter((i) => (place < state.order.length ? i.place === place : i.place >= place)).map((i) => <ChallengeCard key={i.id} state={state} interlude={i} onChallenge={() => onChallenge(i)} />);
  return (
    <div className="cmp-tab-page">
      <h2 className="cmp-title">The Inkmaster's Book</h2>
      {state.order.map((id, place) => [...interludesAt(place), dungeonCard(id, place)])}
      {interludesAt(state.order.length)}
    </div>
  );

  function dungeonCard(id: string, place: number) {
        const dungeon = campaignDungeon(state, id);
        const location = locations[dungeon.locationId];
        const cleared = state.cleared[id] ?? 0;
        const before = dungeonBefore(state, id);
        if (!dungeonOpen(state, id) && before) {
          const lock = INTERLUDES.some((i) => i.place === place && interludeOpen(state, i)) ? `Beat ${APPRENTICE_NAME} to open` : `Clear ${locations[campaignDungeon(state, before).locationId].name} Rank I to open`;
          return (
            <div key={id} className="cmp-dungeon-card is-locked" style={{ '--tint': location.tintRgb, backgroundImage: `url(${locationBackdrop(location.id, 'map') ?? ''})` } as CSSProperties}>
              <div className="cmp-dungeon-head">
                <span className="cmp-name">
                  <span className="cmp-chapter">Chapter {place + 2}</span>
                  {location.name}
                </span>
              </div>
              <span className="cmp-dungeon-lock">{lock}</span>
            </div>
          );
        }
        return (
          <div key={id} className="cmp-dungeon-card" style={{ '--tint': location.tintRgb, backgroundImage: `url(${locationBackdrop(location.id, 'map') ?? ''})` } as CSSProperties}>
            <div className="cmp-dungeon-head">
              <span className="cmp-name">
                <span className="cmp-chapter">Chapter {place + 2}</span>
                {location.name}
              </span>
              <span className="cmp-row-meta">
                {(location.spawnTypes ?? []).map((t) => (
                  <TypeBadge key={t} type={t} iconOnly />
                ))}
              </span>
            </div>
            <div className="cmp-ranks">
              {dungeon.ranks.map((rank) => {
                const open = rankOpen(state, dungeon, rank.rank);
                return (
                  <button key={rank.rank} data-rank={`${id}:${rank.rank}`} className={`cmp-rank${open ? '' : ' is-locked'}${cleared >= rank.rank ? ' is-cleared' : ''}`} disabled={!open} onClick={() => onPick(id, rank.rank)}>
                    <span className="cmp-rank-name">Rank {ROMAN[rank.rank]}</span>
                    <span className="cmp-rank-level">Lv {rank.recommendedLevel}</span>
                    {cleared >= rank.rank && <span className="cmp-rank-mark" aria-label="Cleared">★</span>}
                    {!open && <span className="cmp-rank-lock">Clear Rank {ROMAN[rank.rank - 1]} to open</span>}
                  </button>
                );
              })}
            </div>
          </div>
        );
  }
}

/** Where an interlude is fought: the ground of the dungeon it guards, or of the last one if none lies past it yet. */
function interludeGround(state: CampaignState, interlude: Interlude) {
  const id = state.order[Math.min(interlude.place, state.order.length - 1)];
  return locations[campaignDungeon(state, id).locationId];
}

function quillSays(state: CampaignState, interlude: Interlude, line: 'intro' | 'again' | 'won'): string {
  return `“${QUILL_INTERLUDE[interlude.id][line].replace('{place}', interludeGround(state, interlude).name)}”`;
}

/** An interlude between two dungeons: shut, open, or beaten. */
function ChallengeCard({ state, interlude, onChallenge }: { state: CampaignState; interlude: Interlude; onChallenge: () => void }) {
  const before = state.order[interlude.place - 1];
  const open = interludeOpen(state, interlude);
  const won = interludeWon(state, interlude);
  return (
    <div className={`cmp-dungeon-card cmp-challenge-card${open ? '' : ' is-locked'}`}>
      <div className="cmp-dungeon-head">
        <span className="cmp-name">{QUILL_INTERLUDE[interlude.id].name}</span>
      </div>
      <div className="cmp-challenge-faces">
        <HeroPortrait heroId={guideEntry(state, content, 0).heroId} className="cmp-challenge-face" />
        {interlude.team === 'starters' &&
          interludeTeam(state, content, interlude).map((id) => <HeroPortrait key={id} heroId={id} className="cmp-challenge-face" />)}
      </div>
      {open ? (
        <button className={`cmp-rank cmp-challenge-go${won ? ' is-cleared' : ''}`} disabled={won} onClick={onChallenge}>
          <span className="cmp-rank-name">{won ? 'Beaten' : 'Challenge'}</span>
          <span className="cmp-rank-level">Lv {interlude.level}</span>
          {won && <span className="cmp-rank-mark" aria-label="Beaten">★</span>}
        </button>
      ) : (
        <span className="cmp-dungeon-lock">
          Clear {locations[campaignDungeon(state, before).locationId].name} Rank {ROMAN[interlude.opensOnRank]} to open
        </span>
      )}
    </div>
  );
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

/** Every hero beaten and not yet hired, at the level it was met; below, who each open dungeon still holds. */
function RecruitBoard({ state, onHire, onBack }: { state: CampaignState; onHire: (heroId: string) => void; onBack: () => void }) {
  const price = hirePrice(state);
  const met = Object.entries(state.met).sort(([, a], [, b]) => b - a);
  return (
    <div className="cmp-screen cmp-board">
      <h2 className="cmp-title">Recruit Board</h2>
      <div className="cmp-coins">
        <img src={campaignIcon('coins')} alt="" draggable={false} />
        {state.coins}
      </div>
      <div className="cmp-list">
        {met.map(([heroId, level]) => {
          const hero = rosterHeroes[heroId];
          return (
            <div key={heroId} className="cmp-hero-row is-static">
              <HeroPortrait heroId={heroId} className="cmp-row-portrait" />
              <span className="cmp-row-body">
                <span className="cmp-name">{hero.name}</span>
                <span className="cmp-row-meta">
                  {hero.types.map((t) => (
                    <TypeBadge key={t} type={t} iconOnly />
                  ))}
                  <span className="cmp-level">Lv {level}</span>
                </span>
              </span>
              <button className="cmp-hire" disabled={state.coins < price} onClick={() => onHire(heroId)}>
                <img src={campaignIcon('coins')} alt="" draggable={false} />
                {price}
              </button>
            </div>
          );
        })}
      </div>
      {state.order.filter((id) => dungeonOpen(state, id)).map((id) => {
        const unmet = wandererPool(state, campaignDungeon(state, id), rosterHeroes);
        if (unmet.length === 0) return null;
        return (
          <div key={id} className="cmp-unmet">
            <h3 className="cmp-subtitle">{locations[campaignDungeon(state, id).locationId].name}</h3>
            <div className="cmp-unmet-row">
              {unmet.map((heroId) => (
                <HeroPortrait key={heroId} heroId={heroId} className="cmp-unmet-portrait" />
              ))}
            </div>
          </div>
        );
      })}
      <div className="cmp-actions">
        <button className="cmp-quiet-button" onClick={onBack}>
          Back to camp
        </button>
      </div>
    </div>
  );
}
