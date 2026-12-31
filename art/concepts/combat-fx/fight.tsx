import ReactDOM from 'react-dom/client';
import '../../../src/app/styles.css';
import '../../../src/app/storybook.css';
import { FightScreen } from '../../../src/view/combat/FightScreen';
import { LocationProvider } from '../../../src/view/shared/LocationContext';
import { locations } from '../../../src/data/locations';
import { allCombatants } from '../../../src/data/content';
import { progressionTable } from '../../../src/data/progression';
import { buildSandboxSide, createSandboxHeroConfig, type SandboxSideConfig } from '../../../src/run/sandbox';

// ?p=cinderKnight:firestorm+ember,raiju?loc=<locationId>&p=valor,crag,kitsu&e=ursa,kong — a real FightScreen in one Location, for art review.e=ursa,kong — a real FightScreen with chosen moves, for the move-FX pass.
const q = new URLSearchParams(location.search);
const loc = q.get('loc') ?? 'wildsEdge';
const ids = (key: string, fallback: string) => (q.get(key) ?? fallback).split(',');

function side(list: string[]): SandboxSideConfig {
  const heroes = list.map((spec) => {
    const [id, ms] = spec.split(":");
    const base = { ...createSandboxHeroConfig(id, allCombatants[id]), level: 12, bonusStatGrants: { manaPool: 300 } };
    return ms ? { ...base, moveIds: ms.split(/[+ ]/) } : base;
  });
  return { heroes, activeIds: [heroes[0].rosterId, heroes[1]?.rosterId ?? null], relicIds: [] };
}

const player = buildSandboxSide(side(ids('p', 'valor,crag,kitsu')), allCombatants, progressionTable);
const ai = buildSandboxSide(side(ids('e', 'ursa,kong')), allCombatants, progressionTable);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <LocationProvider location={locations[loc] ?? null}>
    <div className="frame">
      <div className="app-shell" style={{ position: 'relative', width: 394, height: 780, left: 0, transform: 'scale(1)' }}>
        <FightScreen playerRun={player.run} playerSquad={player.squad} aiRun={ai.run} aiSquad={ai.squad} goldReward={0} xpGained={0} equipmentReward={null} onResolved={() => {}} />
      </div>
    </div>
  </LocationProvider>
);

// Console helpers for stepping a round: await fx.begin(); await fx.pick('Firestorm', 0); await fx.snap(120)
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const anims = (run: boolean) => document.getAnimations().forEach((a) => (run ? a.play() : a.pause()));
(window as unknown as { fx: unknown }).fx = {
  sleep,
  async begin() {
    await sleep(3500);
    for (let n = 0; n < 12 && document.querySelector('.advance-overlay'); n++) {
      (document.querySelector('.advance-overlay') as HTMLElement).click();
      await sleep(350);
    }
  },
  async pick(name: string, enemy?: number) {
    [...document.querySelectorAll('button')].find((b) => b.textContent?.includes(name))?.click();
    await sleep(300);
    if (enemy !== undefined) (document.querySelectorAll('.team-row.enemy [data-combatant]')[enemy] as HTMLElement)?.click();
    await sleep(400);
  },
  async snap(t: number, tap = true) {
    anims(true);
    if (tap) (document.querySelector('.advance-overlay') as HTMLElement | null)?.click();
    await sleep(t);
    anims(false);
    const l = document.querySelector('.move-fx');
    return [l?.className, l?.children.length, document.querySelector('[class*=banner]')?.textContent?.slice(0, 60)];
  },
};

// Stand-in beats straight into the layer: await fxLab.at('land', 'meteor', 'Fire', 300, 'signature')
import { createElement, Fragment } from 'react';
import { createRoot } from 'react-dom/client';
import { MoveFxLayer } from '../../../src/view/combat/MoveFxLayer';
import { ParticleLayer } from '../../../src/view/combat/particles/ParticleLayer';
const particles = { current: null };
const lab = { root: null as ReturnType<typeof createRoot> | null, n: 0 };
const sides = () => {
  const all = [...document.querySelectorAll<HTMLElement>('[data-combatant]')];
  const on = (enemy: boolean) => all.filter((e) => e.closest('.team-row')?.classList.contains('enemy') === enemy).map((e) => e.dataset.combatant!);
  return { enemy: on(true), ally: on(false) };
};
(window as unknown as { fxLab: unknown }).fxLab = {
  show(phase: 'cast' | 'land', delivery: string, type: string, grand?: string, o: { caster?: string; targets?: string[] } = {}) {
    this.host();
    const { enemy, ally } = sides();
    const own = ['ring', 'rise', 'halo'].includes(delivery);
    const row = ['wall', 'wave', 'chain', 'rain', 'quake', 'pulse', 'sweep', 'ring', 'halo', 'bloom', 'shockwave', 'nova'].includes(delivery);
    const targets = o.targets ?? (own ? (row ? ally : [ally[0]]) : row ? enemy : [enemy[0]]);
    const move = { moveId: 'x', casterId: o.caster ?? ally[0], enemy: false, targetIds: targets, fx: { delivery, type, grand } };
    const beat = phase === 'cast'
      ? { events: [{ type: 'MoveDeclared' }], banner: '', popups: [], bannerMove: move, actionMove: move }
      : { events: [], banner: '', popups: [], actionMove: move, strikeCombatantId: move.casterId, fx: targets.map((id) => ({ combatantId: id, type, kind: 'element' })) };
    this.play(beat);
  },
  host() {
    if (lab.root) return;
    const host = document.createElement('div');
    host.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:5';
    document.querySelector('.battlefield')!.appendChild(host);
    lab.root = createRoot(host);
  },
  play(beat: unknown) {
    this.host();
    const n = ++lab.n;
    lab.root!.render(
      createElement(Fragment, null, createElement(ParticleLayer, { key: 'p', beat, beatSeq: n, fieldRef: particles } as never), createElement(MoveFxLayer, { key: n, beat, particles } as never))
    );
  },
  // Any events at all, as one beat: fxLab.events([{ type: 'StatusTicked', statusId: 'Poison', kind: 'damage', amount: 9, combatantId: 'x' }])
  events(events: unknown[]) {
    this.play({ events, banner: '', popups: [] });
  },
  async at(phase: 'cast' | 'land', delivery: string, type: string, t: number, grand?: string, o?: { caster?: string; targets?: string[] }) {
    anims(true);
    this.show(phase, delivery, type, grand, o);
    await sleep(40);
    const started = performance.now();
    await sleep(Math.max(0, t - 40));
    anims(false);
    return Math.round(performance.now() - started);
  },
  sides,
};
