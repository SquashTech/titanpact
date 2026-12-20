import ReactDOM from 'react-dom/client';
import type { ReactNode } from 'react';
import '../../../../src/app/styles.css';
import '../../../../src/app/storybook.css';
import { HeroPortrait } from '../../../../src/view/shared/HeroPortrait';
import { PlateButton } from '../../../../src/view/shared/PlateButton';
import { locations } from '../../../../src/data/locations';
import { allCombatants } from '../../../../src/data/content';
import bookArt from '../../../inkmaster/book.png';
import meadow from '../../../locations/battle/wildsEdge.png';
import './ending.css';

const ROSTER = ['valor', 'crag', 'kitsu', 'ursa', 'kong', 'widow'];
const CHAPTERS: [string, string][] = [['wildsEdge', 'manticore'], ['stormCoast', 'kraken'], ['moltenFoundry', 'dragon'], ['holySanctum', 'seraph']];
const name = (id: string) => allCombatants[id]?.name ?? id;
const place = (id: string) => locations[id]?.name ?? id;

function Phone({ label, children }: { label: string; children: ReactNode }) {
  return (
    <figure className="phone-wrap">
      <div className="phone">{children}</div>
      <figcaption>{label}</figcaption>
    </figure>
  );
}

function TheEnd() {
  return (
    <div className="end-page">
      <div className="end-paper">
        <div className="end-title">The End</div>
        <div className="end-line">The book is shut, and you are out of it.</div>
        <div className="end-roster">
          {ROSTER.map((id) => (
            <div key={id} className="end-hero">
              <HeroPortrait heroId={id} className="end-hero-art" />
              <span>{name(id)}</span>
            </div>
          ))}
        </div>
        <div className="end-contents-head">Contents</div>
        <ol className="end-contents">
          {CHAPTERS.map(([loc, g], i) => (
            <li key={loc}>
              <span className="end-ch">Chapter {i + 1}</span>
              <span className="end-place">{place(loc)}</span>
              <HeroPortrait heroId={g} className="end-guard" />
            </li>
          ))}
        </ol>
        <div className="end-foot">The Inkmaster writes again in a year.</div>
      </div>
      <PlateButton className="end-continue">Continue</PlateButton>
    </div>
  );
}

function Cover() {
  return (
    <div className="cover-page">
      <div className="cover">
        <div className="cover-frame">
          <div className="cover-eyebrow">A tale told by</div>
          <div className="cover-title">{ROSTER.slice(0, 3).map(name).join(', ')}<br />&amp; {ROSTER.slice(3).map(name).join(', ')}</div>
          <div className="cover-heroes">
            {ROSTER.map((id) => <HeroPortrait key={id} heroId={id} className="cover-hero" />)}
          </div>
          <div className="cover-stamps">
            {CHAPTERS.map(([loc, g]) => (
              <div key={loc} className="cover-stamp">
                <HeroPortrait heroId={g} className="cover-stamp-art" />
                <span>{place(loc)}</span>
              </div>
            ))}
          </div>
          <div className="cover-lock">The Inkmaster is shut inside. He writes again in a year.</div>
        </div>
      </div>
      <PlateButton className="end-continue">Continue</PlateButton>
    </div>
  );
}

function OutOfTheBook() {
  return (
    <div className="out-page" style={{ backgroundImage: `url(${meadow})` }}>
      <div className="out-caption">
        <div className="out-eyebrow">The book is shut</div>
        <div className="out-title">You're free</div>
      </div>
      <img className="out-book" src={bookArt} alt="" />
      <div className="out-ribbon" />
      <div className="out-roster">
        {ROSTER.map((id, i) => (
          <HeroPortrait key={id} heroId={id} className={`out-hero out-hero-${i}`} />
        ))}
      </div>
      <div className="out-card">
        <div className="out-names">{ROSTER.map(name).join(' · ')}</div>
        <div className="out-line">Four chapters, four Guardians, and the Inkmaster closed in his own pages. He writes again in a year.</div>
        <PlateButton className="end-continue">Continue</PlateButton>
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <div className="row">
    <Phone label="A · The End page"><TheEnd /></Phone>
    <Phone label="B · The cover"><Cover /></Phone>
    <Phone label="C · Out of the book"><OutOfTheBook /></Phone>
  </div>
);
