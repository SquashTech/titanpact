import ReactDOM from 'react-dom/client';
import '../../../src/app/styles.css';
import '../../../src/app/storybook.css';
import { FightScreen } from '../../../src/view/combat/FightScreen';
import { LocationProvider } from '../../../src/view/shared/LocationContext';
import { locations } from '../../../src/data/locations';
import { allCombatants, campaignProgression, rosterHeroes } from '../../../src/data/content';
import { moves } from '../../../src/data/moves';
import { buildSandboxSide, createSandboxHeroConfig, type SandboxSideConfig } from '../../../src/run/sandbox';
import { learnsetFor } from '../../../src/run/learnset';

// The Spirit gym on the real fight screen: ?list prints who can hold the Stasis Field plan.
const q = new URLSearchParams(location.search);
const PLAN = ['stasis', 'distort', 'hindsight'];
const list = Object.values(rosterHeroes)
  .filter((h) => h.types.includes('Spirit'))
  .map((h) => ({ id: h.id, name: h.name, speed: h.baseStats.speed, plan: PLAN.filter((m) => campaignProgression.moveTiers[h.id]?.includes(m)), kit: h.moveIds }));
(window as never as { gym: unknown }).gym = list;

function side(ids: string[], kits: Record<string, string[]>, level: number): SandboxSideConfig {
  const heroes = ids.map((id) => {
    const base = createSandboxHeroConfig(id, allCombatants[id]);
    return { ...base, level, moveIds: (kits[id] ?? base.moveIds).filter((m) => moves[m]) };
  });
  return { heroes, activeIds: [heroes[0].rosterId, heroes[1].rosterId], relicIds: [] };
}
const kits = JSON.parse(q.get('kits') ?? '{}');
const player = buildSandboxSide(side((q.get('p') ?? 'cinderKnight,pixie,ronin,aegis,ursa,valor').split(','), kits, 38), allCombatants, campaignProgression);
const ai = buildSandboxSide(side((q.get('e') ?? 'drift,totem,dread,revenant').split(','), kits, 38), allCombatants, campaignProgression);
void learnsetFor;
ReactDOM.createRoot(document.getElementById('root')!).render(
  <LocationProvider location={locations.holySanctum}>
    <div className="frame"><div className="app-shell" style={{ position: 'relative', width: 394, height: 780, left: 0, transform: 'scale(1)' }}>
      <FightScreen playerRun={player.run} playerSquad={player.squad} aiRun={ai.run} aiSquad={ai.squad} xpGained={0} equipmentReward={null} onResolved={() => {}} />
    </div></div>
  </LocationProvider>
);
