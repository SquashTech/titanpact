import ReactDOM from 'react-dom/client';
import '../../../src/app/styles.css';
import '../../../src/app/storybook.css';
import { FightScreen } from '../../../src/view/combat/FightScreen';
import { PactSealScreen } from '../../../src/view/run/PactSealScreen';
import { LocationProvider } from '../../../src/view/shared/LocationContext';
import { locations } from '../../../src/data/locations';
import { allCombatants } from '../../../src/data/content';
import { progressionTable } from '../../../src/data/progression';
import { buildSandboxSide, createSandboxHeroConfig, type SandboxSideConfig } from '../../../src/run/sandbox';

// ?p=…&e=…&leads=1 opens on the lead pick; ?seal=N shows the Contents after N chapters.
const q = new URLSearchParams(location.search);
const ids = (key: string, fallback: string) => (q.get(key) ?? fallback).split(',');
const leads = q.has('leads');

function side(list: string[], open: boolean): SandboxSideConfig {
  const heroes = list.map((id) => ({ ...createSandboxHeroConfig(id, allCombatants[id]), level: 12 }));
  return { heroes, activeIds: open ? [null, null] : [heroes[0].rosterId, heroes[1]?.rosterId ?? null], relicIds: [] };
}

const player = buildSandboxSide(side(ids('p', 'ronin,aegis,brimstone,kitsu,valor,crag'), leads), allCombatants, progressionTable);
const ai = buildSandboxSide(side(ids('e', 'ursa,kong'), false), allCombatants, progressionTable);
const sealN = q.get('seal');
const seals = ['wildsEdge', 'forbiddenForest', 'holySanctum', 'frozenReach']
  .slice(0, Number(sealN ?? 0))
  .map((locationId, i) => ({ locationId, championId: ['ursa', 'kong', 'aegis', 'crag'][i], actNumber: i + 1 }));

ReactDOM.createRoot(document.getElementById('root')!).render(
  <LocationProvider location={locations.wildsEdge ?? null}>
    <div className="frame">
      <div className="app-shell" style={{ position: 'relative', width: 394, height: 780, left: 0, transform: 'scale(1)' }}>
        {sealN !== null ? (
          <PactSealScreen run={{ ...player.run, brokenSeals: seals } as never} onContinue={() => {}} />
        ) : (
          <FightScreen playerRun={player.run} playerSquad={player.squad} aiRun={ai.run} aiSquad={ai.squad} xpGained={0} equipmentReward={null} onResolved={() => {}} />
        )}
      </div>
    </div>
  </LocationProvider>
);
