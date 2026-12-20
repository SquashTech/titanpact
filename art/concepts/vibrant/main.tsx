import ReactDOM from 'react-dom/client';
import '../../../src/app/styles.css';
import { FightScreen } from '../../../src/view/combat/FightScreen';
import { LocationProvider } from '../../../src/view/shared/LocationContext';
import { locations } from '../../../src/data/locations';
import { allCombatants } from '../../../src/data/content';
import { progressionTable } from '../../../src/data/progression';
import { buildSandboxSide, createSandboxHeroConfig, type SandboxSideConfig } from '../../../src/run/sandbox';

function side(list: [string, number][]): SandboxSideConfig {
  const heroes = list.map(([id, level]) => ({ ...createSandboxHeroConfig(id, allCombatants[id]), level }));
  return { heroes, activeIds: [heroes[0].rosterId, heroes[1]?.rosterId ?? null], relicIds: [] };
}

const VARIANTS = (window as unknown as { VARIANTS: [string, string, string][] }).VARIANTS;

function Phone() {
  const player = buildSandboxSide(side([['valor', 12], ['crag', 12], ['kitsu', 12]]), allCombatants, progressionTable);
  const ai = buildSandboxSide(side([['ursa', 12], ['kong', 12]]), allCombatants, progressionTable);
  return (
    <LocationProvider location={locations.wildsEdge ?? null}>
      <div className="app-shell" style={{ position: 'relative', width: 394, height: 780, left: 0, transform: 'scale(1)' }}>
        <FightScreen playerRun={player.run} playerSquad={player.squad} aiRun={ai.run} aiSquad={ai.squad} goldReward={0} xpGained={0} equipmentReward={null} onResolved={() => {}} />
      </div>
    </LocationProvider>
  );
}

ReactDOM.createRoot(document.getElementById('grid')!).render(
  <>
    {VARIANTS.map(([cls, title, note]) => (
      <section key={cls}>
        <h2>{title}</h2>
        <p>{note}</p>
        <div className={`frame ${cls}`}><Phone /></div>
      </section>
    ))}
  </>
);

const tap = () => {
  document.querySelectorAll<HTMLElement>('.frame').forEach((f) => {
    if (!f.querySelector('.move-list')) f.querySelector<HTMLElement>('.advance-overlay')?.click();
  });
  if ([...document.querySelectorAll('.frame')].some((f) => !f.querySelector('.move-list'))) setTimeout(tap, 400);
};
setTimeout(tap, 800);
