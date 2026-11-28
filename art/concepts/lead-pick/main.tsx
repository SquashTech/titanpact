import type { CSSProperties, ReactNode } from 'react';
import ReactDOM from 'react-dom/client';
import '../../../src/app/styles.css';
import '../../../src/app/storybook.css';
import './lead.css';
import { HeroPortrait } from '../../../src/view/shared/HeroPortrait';
import { TypeBadge } from '../../../src/view/shared/TypeBadge';
import { MatchupRow } from '../../../src/view/shared/MatchupArrows';
import { ManaCost } from '../../../src/view/shared/ManaCost';
import { getTypeColor } from '../../../src/view/combat/typeColors';
import field from '../../../art/locations/battle/wildsEdge.png';

type H = { id: string; name: string; lv: number; types: string[]; hp: number; max: number; mp: number; down?: boolean };
const HEROES: H[] = [
  { id: 'ronin', name: 'Ronin', lv: 12, types: ['Iron'], hp: 220, max: 220, mp: 50 },
  { id: 'aegis', name: 'Aegis', lv: 12, types: ['Light'], hp: 160, max: 230, mp: 50 },
  { id: 'brimstone', name: 'Brimstone', lv: 12, types: ['Fire', 'Shadow'], hp: 190, max: 190, mp: 55 },
  { id: 'kitsu', name: 'Kitsu', lv: 12, types: ['Spirit'], hp: 180, max: 180, mp: 50 },
  { id: 'valor', name: 'Valor', lv: 12, types: ['Iron'], hp: 70, max: 220, mp: 30 },
  { id: 'crag', name: 'Crag', lv: 12, types: ['Stone'], hp: 0, max: 240, mp: 50, down: true },
];
const ENEMY = [['Beast'], ['Beast']] as const;
const PICKS = ['ronin', 'kitsu'];

function tier(f: number) {
  return f > 0.5 ? 'is-high' : f > 0.25 ? 'is-mid' : 'is-low';
}

function Hp({ h, thin }: { h: H; thin?: boolean }) {
  const f = h.hp / h.max;
  return (
    <span className={`lp-hp ${tier(f)}${thin ? ' is-thin' : ''}`} style={{ '--f': f } as CSSProperties}>
      {!thin && <b>{h.down ? 'KO' : h.hp}</b>}
    </span>
  );
}

function Plate({ h }: { h: H }) {
  return (
    <span className="lp-plate">
      <Hp h={h} />
      <ManaCost cost={h.mp} size="sm" className="lp-gem" />
    </span>
  );
}

function Types({ h }: { h: H }) {
  return (
    <span className="lp-types">
      {h.types.map((t) => (
        <TypeBadge key={t} type={t} iconOnly />
      ))}
    </span>
  );
}

function Arrows({ h }: { h: H }) {
  return h.down ? <span className="lp-down">Down</span> : <MatchupRow heroTypes={h.types as never} enemyTypes={ENEMY as never} />;
}

function Pick({ id }: { id: string }) {
  const n = PICKS.indexOf(id);
  return n < 0 ? null : <span className="lp-pick">{n + 1}</span>;
}

function Option({ name, note, children }: { name: string; note: string; children: ReactNode }) {
  return (
    <section className="lp-option">
      <h3>{name}</h3>
      <p>{note}</p>
      {children}
    </section>
  );
}

function Enemies({ small }: { small?: boolean }) {
  return (
    <div className={`lp-enemies${small ? ' is-small' : ''}`}>
      {['ursa', 'kong'].map((id) => (
        <div key={id} className="lp-enemy">
          <HeroPortrait heroId={id} className="lp-enemy-art" />
          <span className="lp-enemy-name">{id === 'ursa' ? 'Ursa' : 'Kong'}</span>
        </div>
      ))}
    </div>
  );
}

function Phone({ children, fieldHeight }: { children: ReactNode; fieldHeight: number }) {
  return (
    <div className="lp-phone" style={{ '--field': `${fieldHeight}px` } as CSSProperties}>
      <div className="lp-field" style={{ backgroundImage: `url(${field})` }} />
      {children}
    </div>
  );
}

function Go() {
  return <button className="lp-go">Take the Field</button>;
}

/* A · the six stand on the field */
function OnField() {
  return (
    <Phone fieldHeight={600}>
      <Enemies />
      <div className="lp-formation">
        <div className="lp-front">
          {PICKS.map((id) => {
            const h = HEROES.find((x) => x.id === id)!;
            return (
              <div key={id} className="lp-spot is-filled">
                <HeroPortrait heroId={id} className="lp-spot-art" />
                <span className="lp-spot-name">{h.name}</span>
              </div>
            );
          })}
        </div>
        <div className="lp-ranks">
          {HEROES.map((h) => (
            <div key={h.id} className={`lp-stander${PICKS.includes(h.id) ? ' is-picked' : ''}${h.down ? ' is-down' : ''}`}>
              <span className="lp-stander-arrows">
                <Arrows h={h} />
              </span>
              <HeroPortrait heroId={h.id} className="lp-stander-art" />
              <span className="lp-stander-name">{h.name}</span>
              <Hp h={h} thin />
            </div>
          ))}
        </div>
      </div>
      <div className="lp-console lp-console-strip">
        <Go />
      </div>
    </Phone>
  );
}

/* B · a full-width row each, the console grown tall */
function TallRows() {
  return (
    <Phone fieldHeight={190}>
      <Enemies small />
      <div className="lp-console lp-console-tall">
        <div className="lp-head">Choose your leads</div>
        {HEROES.map((h) => (
          <div key={h.id} className={`lp-row${PICKS.includes(h.id) ? ' is-picked' : ''}${h.down ? ' is-down' : ''}`} style={{ '--plate-color': getTypeColor(h.types[0]) } as CSSProperties}>
            <span className="lp-row-face">
              <HeroPortrait heroId={h.id} className="lp-row-art" />
              <Pick id={h.id} />
            </span>
            <span className="lp-row-mid">
              <span className="lp-row-top">
                <span className="lp-row-name">{h.name}</span>
                <span className="lp-row-lv">Lv {h.lv}</span>
                <Types h={h} />
              </span>
              <Plate h={h} />
            </span>
            <Arrows h={h} />
          </div>
        ))}
        <Go />
      </div>
    </Phone>
  );
}

/* C · team-preview tiles, the sprite carries the tile */
function Tiles() {
  return (
    <Phone fieldHeight={330}>
      <Enemies />
      <div className="lp-console lp-console-mid">
        <div className="lp-head">Choose your leads</div>
        <div className="lp-tiles">
          {HEROES.map((h) => (
            <div key={h.id} className={`lp-tile${PICKS.includes(h.id) ? ' is-picked' : ''}${h.down ? ' is-down' : ''}`} style={{ '--plate-color': getTypeColor(h.types[0]) } as CSSProperties}>
              <span className="lp-tile-arrows">
                <Arrows h={h} />
              </span>
              <HeroPortrait heroId={h.id} className="lp-tile-art" />
              <Types h={h} />
              <Pick id={h.id} />
              <span className="lp-tile-name">{h.name}</span>
              <Hp h={h} />
            </div>
          ))}
        </div>
        <Go />
      </div>
    </Phone>
  );
}

/* D · a row of faces and one big card for the face tapped */
function FacesAndCard() {
  const h = HEROES[0];
  return (
    <Phone fieldHeight={330}>
      <Enemies />
      <div className="lp-console lp-console-mid">
        <div className="lp-faces">
          {HEROES.map((x) => (
            <span key={x.id} className={`lp-face${x.id === h.id ? ' is-focus' : ''}${PICKS.includes(x.id) ? ' is-picked' : ''}${x.down ? ' is-down' : ''}`}>
              <HeroPortrait heroId={x.id} className="lp-face-art" />
              <Hp h={x} thin />
              <Pick id={x.id} />
            </span>
          ))}
        </div>
        <div className="lp-card" style={{ '--plate-color': getTypeColor(h.types[0]) } as CSSProperties}>
          <HeroPortrait heroId={h.id} className="lp-card-art" />
          <div className="lp-card-body">
            <div className="lp-card-name">
              {h.name} <span className="lp-row-lv">Lv {h.lv}</span>
            </div>
            <Types h={h} />
            <div className="lp-card-vs">
              <span>vs Ursa</span>
              <span>vs Kong</span>
              <Arrows h={h} />
            </div>
            <Plate h={h} />
          </div>
        </div>
        <div className="lp-card-actions">
          <button className="lp-lead">Lead</button>
          <Go />
        </div>
      </div>
    </Phone>
  );
}

function Page() {
  return (
    <div className="lp-page">
      <h1>Lead pick</h1>
      <div className="lp-grid">
        <Option name="A · On the field" note="The six stand on your half of the empty field, two ranks of three. Tap one and it steps into a lead spot. The console is just Take the Field.">
          <OnField />
        </Option>
        <Option name="B · Tall rows" note="The console rises to most of the screen while you pick; the field keeps only the enemy leads. One full-width row a hero, nothing squeezed.">
          <TallRows />
        </Option>
        <Option name="C · Sprite tiles" note="Three by two, the sprite carries the tile like a team preview. Arrows ride the top corner, the type chips sit on the art, the HP bar is the tile's floor.">
          <Tiles />
        </Option>
        <Option name="D · Faces and a card" note="A row of six faces with a thin HP line each; the face tapped fills one big card. Roomiest per hero, but a lead is two taps.">
          <FacesAndCard />
        </Option>
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(<Page />);
