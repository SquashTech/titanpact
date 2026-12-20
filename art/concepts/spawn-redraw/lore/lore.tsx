import ReactDOM from 'react-dom/client';
import type { ReactNode } from 'react';
import '../../../../src/app/styles.css';
import '../../../../src/app/storybook.css';
import '../../../../src/view/run/openingCards.css';
import guard from '../../../title/opening/guard.png';
import collector from '../../../title/opening/collector.png';
import lastPage from '../../../title/opening/lastPage.png';
import inkmaster from '../../../title/opening/inkmaster.png';
import manticore from '../../../heroes/guardians/manticore.png';
import kraken from '../../../heroes/guardians/kraken.png';
import './lore.css';

const LINES = ['A year has passed, and the Titan wakes.', 'The heroes who sealed it stayed to guard the seals.', 'Now the Titan holds them.', 'We must seal the pact again.'];

function Phone({ label, children }: { label: string; children: ReactNode }) {
  return (
    <figure className="phone-wrap">
      <div className="phone">{children}</div>
      <figcaption>{label}</figcaption>
    </figure>
  );
}

function Pictures() {
  return (
    <div className="opening-cards is-still">
      <div className="opening-card is-guard is-on">
        <div className="opening-card-picture">
          <img className="opening-painting" src={guard} alt="" />
          <div className="opening-figures"><img src={manticore} alt="" style={{ left: '20%' }} /><img src={kraken} alt="" style={{ left: '50%' }} /></div>
        </div>
        <p className="opening-card-line">{LINES[1]}</p>
      </div>
      <div className="lore-mock-cycle">Cycle II · The Remembered</div>
      <span className="lore-mock-tap">Tap to continue</span>
    </div>
  );
}

function Page() {
  return (
    <div className="lore-page">
      <div className="lore-page-paper">
        <img className="lore-page-book" src={lastPage} alt="" />
        <div className="lore-page-head">Chapter the Second</div>
        <div className="lore-page-title">The Remembered</div>
        <div className="lore-page-rule" />
        {LINES.slice(0, 3).map((l, i) => (
          <p key={l} className={`lore-page-line${i === 2 ? ' is-new' : ''}`}>{l}</p>
        ))}
      </div>
      <span className="lore-mock-tap">Tap to continue</span>
    </div>
  );
}

function Desk() {
  return (
    <div className="lore-desk">
      <div className="opening-card-picture lore-desk-picture">
        <img className="opening-painting" src={collector} alt="" />
        <img className="lore-desk-ink" src={inkmaster} alt="" />
      </div>
      <div className="lore-desk-note">
        <p className="lore-desk-line">{LINES[0]}<span className="lore-desk-quill">✒</span></p>
      </div>
      <span className="lore-mock-tap">Tap to continue</span>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <div className="row">
    <Phone label="A · A picture a line"><Pictures /></Phone>
    <Phone label="B · Written down one page"><Page /></Phone>
    <Phone label="C · The Inkmaster writing"><Desk /></Phone>
  </div>
);
