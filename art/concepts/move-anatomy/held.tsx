import ReactDOM from 'react-dom/client';
import '../../../src/app/styles.css';
import '../../../src/app/storybook.css';
import { FightScreen } from '../../../src/view/combat/FightScreen';
import { LocationProvider } from '../../../src/view/shared/LocationContext';
import { locations } from '../../../src/data/locations';
import { moves } from '../../../src/data/moves';
import { allCombatants } from '../../../src/data/content';
import { progressionTable } from '../../../src/data/progression';
import { buildSandboxSide, createSandboxHeroConfig, type SandboxSideConfig } from '../../../src/run/sandbox';

// The proposed spread for Quill's guide kit; not in the game's data yet.
moves.inkSplash = { id: 'inkSplash', name: 'Ink Splash', type: 'Basic', category: 'physical', kind: 'damage', basePower: 30, manaCost: 30, priority: 0, target: 'bothEnemies' } as never;

function side(list: { id: string; moves?: string[] }[]): SandboxSideConfig {
  const heroes = list.map((h) => {
    const c = createSandboxHeroConfig(h.id, allCombatants[h.id]);
    return { ...c, level: 6, moveIds: h.moves ?? c.moveIds };
  });
  return { heroes, activeIds: [heroes[0].rosterId, heroes[1]?.rosterId ?? null], relicIds: [] };
}

const player = buildSandboxSide(side([{ id: 'cinderKnight' }, { id: 'apprenticeWater', moves: ['quillstroke', 'nibThrust', 'inkSplash', 'howl'] }]), allCombatants, progressionTable);
const ai = buildSandboxSide(side([{ id: 'seedsower' }, { id: 'brambleback' }]), allCombatants, progressionTable);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <LocationProvider location={locations.forbiddenForest ?? null}>
    <div className="frame">
      <div className="app-shell" style={{ position: 'relative', width: 394, height: 780, left: 0, transform: 'scale(1)' }}>
        <FightScreen playerRun={player.run} playerSquad={player.squad} aiRun={ai.run} aiSquad={ai.squad} xpGained={0} equipmentReward={null} onResolved={() => {}} />
      </div>
    </div>
  </LocationProvider>
);
