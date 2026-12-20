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

const VARIANTS = [
  ['v-today', '1 · Today', 'The night with its stars. The dots run behind every button and its words.'],
  ['v-clear', '2 · Night, no stars', 'The same deep blue and the commander’s glow at the top, with every star taken out. Nothing behind the text but a smooth dark.'],
  ['v-faint', '3 · A few faint stars', 'Stars kept, but a handful at a third of the brightness and spaced wide, so the night still reads as night and nothing competes with a button.'],
  ['v-nebula', '4 · Nebula', 'No points of light at all: two soft clouds of colour, the commander’s and a deep violet, drift across the night. Night without dots.'],
  ['v-dusk', '5 · Dusk under the field', 'The fight’s ground hands over to a warm dusk in the commander’s colour, which deepens to night at the bottom. No texture anywhere.'],
] as const;

function Phone() {
  const player = buildSandboxSide(side([['tempest', 20], ['tidecaller', 20], ['crag', 20]]), allCombatants, progressionTable);
  const ai = buildSandboxSide(side([['dragon', 20], ['emberling', 17]]), allCombatants, progressionTable);
  return (
    <LocationProvider location={locations.moltenFoundry ?? null}>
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

// Tap through each fight's opening beats to the move list.
const tap = () => {
  document.querySelectorAll<HTMLElement>('.frame').forEach((f) => {
    if (!f.querySelector('.move-list')) f.querySelector<HTMLElement>('.advance-overlay')?.click();
  });
  if ([...document.querySelectorAll('.frame')].some((f) => !f.querySelector('.move-list'))) setTimeout(tap, 400);
};
setTimeout(tap, 800);
