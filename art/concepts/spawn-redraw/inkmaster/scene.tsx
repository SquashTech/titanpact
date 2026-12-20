import ReactDOM from 'react-dom/client';
import { useState } from 'react';
import '../../../../src/app/styles.css';
import '../../../../src/app/storybook.css';
import { TitanRiseScreen } from '../../../../src/view/run/TitanRiseScreen';
import { TitanBoundScreen } from '../../../../src/view/run/TitanBoundScreen';
import { createRunState, createRosterEntry } from '../../../../src/run/state';

const which = new URLSearchParams(location.search).get('s') ?? 'rise';
let run = createRunState();
run = { ...run, roster: ['valor', 'crag', 'kitsu', 'ursa', 'kong', 'widow'].map((id, i) => createRosterEntry('r' + i, id, [])), brokenSeals: [['wildsEdge', 'manticore'], ['stormCoast', 'kraken'], ['moltenFoundry', 'dragon'], ['holySanctum', 'seraph']].map(([locationId, championId], i) => ({ actNumber: i + 1, locationId, championId, level: 10, statGrants: {} })) as never };

function App() {
  const [k, setK] = useState(0);
  return (
    <div className="app-shell" style={{ position: 'relative', width: 375, height: 812, overflow: 'hidden', ['--shell-pad' as string]: '0px' }} onDoubleClick={() => setK(k + 1)}>
      {which === 'rise' ? <TitanRiseScreen key={k} onDone={() => {}} /> : <TitanBoundScreen key={k} run={run} onContinue={() => {}} />}
    </div>
  );
}
ReactDOM.createRoot(document.getElementById('root')!).render(<App />);
