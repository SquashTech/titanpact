import ReactDOM from 'react-dom/client';
import '../../../../src/app/styles.css';
import '../../../../src/app/storybook.css';
import { LoreScreen } from '../../../../src/view/run/LoreScreen';
import { CYCLES } from '../../../../src/run/cycles';
import './lore.css';

const n = Number(new URLSearchParams(location.search).get('c') ?? 2);
const def = CYCLES[n - 1];

ReactDOM.createRoot(document.getElementById('root')!).render(
  <div className="row">
    <div className="phone">
      <LoreScreen title={`Cycle ${def.numeral} · ${def.name}`} cards={def.lore ?? []} onDone={() => alert('done')} />
    </div>
  </div>
);
