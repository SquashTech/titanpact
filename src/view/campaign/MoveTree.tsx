import { useLayoutEffect, useMemo, useRef, type CSSProperties, type ReactNode } from 'react';
import { moves } from '../../data/moves';
import { rosterHeroes } from '../../data/content';
import type { CampaignState } from '../../run/campaign';
import type { RosterEntry } from '../../run/state';
import { essenceLeft, essenceTypeOf, progressOf, treeFor } from '../../run/moveBoard';
import { leadsOn, nodeLit, nodeReachable, SPHERE_POINTS, type TreeNode } from '../../run/moveTree';
import { formStatus, formsFor } from '../../run/campaignForms';
import { innatePassiveOf, masteredInnateOf } from '../../run/innate';
import { formIdFor } from '../../run/progression';
import { HeroPortrait } from '../shared/HeroPortrait';
import { MoveKindGlyph, StatGlyph } from '../shared/statIcons';
import { moveKindGlyph, STAT_LABELS } from '../shared/moveKind';
import { TypeBadge } from '../shared/TypeBadge';
import { StarField } from '../shared/StarField';
import { getTypeColor } from '../combat/typeColors';
import { essenceIcon } from './campaignIcons';
import { useHoldToPour, type PourInput } from './pour';
import { edgePath, layoutTree, TREE_WIDTH, type Placed } from './moveTreeLayout';
import './moveTree.css';

export type TreeTap = { kind: 'move'; moveId: string } | { kind: 'sphere'; sphereId: string } | { kind: 'form'; formId: string } | { kind: 'root' } | { kind: 'cap' };

const GOLD = '#ffd24a';
const CAP_VIOLET = '#b98cff';

/** The hero's moves as a tree to climb: buy along lit paths, a form at the top of each road, the mastered innate at the summit. */
export function MoveTree({ state, entry, landed, onTap, onBuy }: { state: CampaignState; entry: RosterEntry; landed: string | null; onTap: (tap: TreeTap) => void; onBuy: (tap: TreeTap) => void }) {
  const hero = rosterHeroes[entry.heroId];
  const tree = treeFor(entry.heroId);
  const layout = useMemo(() => layoutTree(tree), [tree]);
  const got = progressOf(entry, state.forms[entry.rosterId] ?? []);
  const carried = new Set(entry.unlockedMoveIds);
  const forms = formsFor(entry.heroId);
  const type = essenceTypeOf(hero);
  const bank = essenceLeft(state, entry);
  const scroller = useRef<HTMLDivElement>(null);

  const lit = (n: TreeNode) => nodeLit(tree, n, got);
  const open = (n: TreeNode) => !lit(n) && nodeReachable(tree, n, got);
  const formReady = (formId: string) => formStatus(state, entry, formId).kind === 'ready';

  const waits = (n: TreeNode) => open(n) || (n.kind === 'form' && formReady(n.formId));
  const affords = (n: TreeNode) => (n.kind === 'move' ? bank >= n.price : n.kind === 'sphere' ? bank >= n.price && leadsOn(n.id, got.known) : waits(n));
  const aside = (n: TreeNode) => n.kind === 'move' && n.zone === 'spur';
  const frontier = [...layout.placed.values()].filter((p) => waits(p.node)).sort((a, b) => Number(affords(b.node)) - Number(affords(a.node)) || Number(aside(a.node)) - Number(aside(b.node)) || b.y - a.y)[0];
  /** The lowest step that can be taken and leads somewhere new, a side move only when no road has one. */
  const wayUp = frontier && affords(frontier.node) ? frontier.node.id : null;

  // Open on the way up, so it is always in view.
  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const target = frontier ? frontier.y : lit(tree.nodes.find((n) => n.kind === 'cap')!) ? 0 : layout.height;
    el.scrollTop = Math.max(0, target - el.clientHeight * 0.62);
    // Only on a fresh hero: buying must never yank the page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entry.rosterId]);

  const tint = (zone: string) =>
    zone === 'road0' ? getTypeColor(forms[0]?.types[1] ?? forms[0]?.types[0] ?? type) : zone === 'road1' ? getTypeColor(forms[1]?.types[1] ?? forms[1]?.types[0] ?? type) : zone === 'meet' ? GOLD : zone === 'crown' ? CAP_VIOLET : getTypeColor(type);

  return (
    <div className="cmp-tree-frame" style={{ '--tree-el': getTypeColor(type) } as CSSProperties}>
      <StarField className="cmp-tree-stars" />
      <div className="cmp-tree-scroll" ref={scroller}>
      <div className="cmp-tree" style={{ width: TREE_WIDTH, height: layout.height }}>
        {layout.glows.map((g) => (
          <span key={g.zone} className={`cmp-tree-glow is-${g.zone}`} style={{ left: g.x, top: g.y, width: g.r * 2, height: g.r * 2, '--glow': tint(g.zone) } as CSSProperties} aria-hidden="true" />
        ))}
        <svg className="cmp-tree-paths" width={TREE_WIDTH} height={layout.height} aria-hidden="true">
          {layout.edges.map((e) => {
            const on = lit(e.from.node) && lit(e.to.node);
            const next = lit(e.from.node) && !on && (open(e.to.node) || (e.to.node.kind === 'form' && formReady(e.to.node.formId)));
            const fresh = on && e.to.node.id === landed;
            const d = edgePath(e);
            return (
              <g key={`${e.from.node.id}-${e.to.node.id}`} className={`cmp-tree-edge${on ? ' is-lit' : next ? ' is-next' : ''}${fresh ? ' is-fresh' : ''}`}>
                <path className="cmp-tree-edge-bed" d={d} />
                {on && <path className="cmp-tree-edge-glow" d={d} pathLength={1} />}
                <path className="cmp-tree-edge-line" d={d} pathLength={1} />
              </g>
            );
          })}
        </svg>
        {[...layout.placed.values()].map((p) => {
          const n = p.node;
          if (n.kind === 'root')
            return (
              <Spot key={n.id} at={p} className="cmp-tree-root" label={innatePassiveOf(hero)?.name ?? hero.name} labelClass="is-innate" onTap={() => onTap({ kind: 'root' })}>
                <span className="cmp-tree-root-disc">
                  <HeroPortrait heroId={entry.heroId} pathId={formIdFor(entry)} className="cmp-tree-root-hero" />
                </span>
              </Spot>
            );
          if (n.kind === 'cap') {
            const on = lit(n);
            return (
              <Spot key={n.id} at={p} className={`cmp-tree-cap${on ? ' is-lit' : ''}`} label={masteredInnateOf(hero)?.name ?? 'Mastered'} labelClass="is-cap" onTap={() => onTap({ kind: 'cap' })}>
                <span className="cmp-tree-cap-gem">
                  <Sparkle />
                </span>
              </Spot>
            );
          }
          if (n.kind === 'form') {
            const form = forms[n.formIndex];
            const status = formStatus(state, entry, n.formId);
            const lead = getTypeColor(form.types[1] ?? form.types[0]);
            return (
              <Spot key={n.id} at={p} className={`cmp-tree-gate is-${status.kind}`} style={{ '--gate': lead } as CSSProperties} label={form.name} labelClass="is-gate" onTap={() => onTap({ kind: 'form', formId: n.formId })}>
                <span className="cmp-tree-gate-halo" aria-hidden="true" />
                <span className="cmp-tree-gate-frame">
                  <HeroPortrait heroId={entry.heroId} pathId={form.id} className="cmp-tree-gate-hero" />
                  {status.kind === 'locked' && <Padlock />}
                </span>
                <span className="cmp-tree-gate-types">
                  {form.types.map((t) => (
                    <TypeBadge key={t} type={t} iconOnly />
                  ))}
                </span>
                {status.kind === 'ready' && <span className="cmp-tree-gate-cta">Evolve!</span>}
                {status.kind === 'locked' && Number.isFinite(status.moves) && (
                  <span className="cmp-tree-gate-left">
                    {status.moves} to go
                  </span>
                )}
                {status.kind === 'worn' && <span className="cmp-tree-gate-worn" aria-label="Worn" />}
              </Spot>
            );
          }
          if (n.kind === 'sphere') {
            const on = lit(n);
            const next = !on && open(n);
            const price = n.price;
            return (
              <Spot key={n.id} at={p} className={`cmp-tree-sphere${on ? ' is-lit' : next ? ' is-next' : ' is-dark'}${n.id === wayUp ? ' is-way-up' : ''}${n.id === landed ? ' is-landed' : ''}`} label={`+${SPHERE_POINTS} ${STAT_LABELS[n.stat]}`} labelClass="is-sphere" onTap={() => onTap({ kind: 'sphere', sphereId: n.id })} pour={next ? { type, price, short: bank < price, onDone: () => onBuy({ kind: 'sphere', sphereId: n.id }) } : null}>
                <span className="cmp-tree-sphere-gem">
                  <StatGlyph stat={n.stat} tone={on ? 'inherit' : 'stat'} className="cmp-tree-sphere-glyph" />
                </span>
                {next && (
                  <span className={`cmp-tree-price is-small${bank < price ? ' is-short' : ''}`}>
                    <img src={essenceIcon(type)} alt="" draggable={false} />
                    {price}
                  </span>
                )}
                {n.id === landed && <span className="cmp-tree-sphere-pop">+{SPHERE_POINTS} {STAT_LABELS[n.stat]}</span>}
              </Spot>
            );
          }
          const def = moves[n.moveId];
          const on = lit(n);
          const next = !on && open(n);
          const price = n.price;
          const cls = `cmp-tree-move${on ? ' is-lit' : next ? ' is-next' : ' is-dark'}${n.id === wayUp ? ' is-way-up' : ''}${n.zone === 'trunk' ? ' is-trunk' : ''}${n.signature ? ' is-signature' : ''}${n.zone === 'spur' ? ' is-spur' : ''}${n.id === landed ? ' is-landed' : ''}`;
          return (
            <Spot key={n.id} at={p} className={cls} style={{ '--move-el': getTypeColor(def.type) } as CSSProperties} label={def.name} labelClass={n.signature ? 'is-signature' : ''} onTap={() => onTap({ kind: 'move', moveId: n.moveId })} pour={next ? { type, price, short: bank < price, onDone: () => onBuy({ kind: 'move', moveId: n.moveId }) } : null}>
              <span className="cmp-tree-move-disc">
                <MoveKindGlyph kind={moveKindGlyph(def)} className="cmp-tree-move-glyph" />
              </span>
              {on && carried.has(n.moveId) && <span className="cmp-tree-move-carried" aria-label="In battle" />}
              {next && (
                <span className={`cmp-tree-price${bank < price ? ' is-short' : ''}`}>
                  <img src={essenceIcon(type)} alt="" draggable={false} />
                  {price}
                </span>
              )}
            </Spot>
          );
        })}
      </div>
      </div>
    </div>
  );
}

/** `pour`: what holding it down buys, on a step open to be taken. */
function Spot({ at, className, style, label, labelClass, onTap, pour = null, children }: { at: Placed; className: string; style?: CSSProperties; label: string; labelClass?: string; onTap: () => void; pour?: PourInput | null; children: ReactNode }) {
  const press = useHoldToPour(pour, onTap);
  return (
    <button className={`cmp-tree-spot ${className}`} style={{ left: at.x, top: at.y, ...style }} aria-label={label} {...press} data-node={at.node.id}>
      {children}
      {pour && <span className="cmp-tree-pour" aria-hidden="true" />}
      <span className={`cmp-tree-label ${labelClass ?? ''}`}>{label}</span>
    </button>
  );
}

function Padlock() {
  return (
    <svg className="cmp-tree-lock" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M7 10V7.5a5 5 0 0 1 10 0V10" fill="none" stroke="#233041" strokeWidth="3.2" strokeLinecap="round" />
      <rect x="4" y="10" width="16" height="11" rx="3" fill="#ffd24a" stroke="#233041" strokeWidth="2.4" />
      <circle cx="12" cy="15.5" r="1.8" fill="#233041" />
    </svg>
  );
}

function Sparkle() {
  return (
    <svg className="cmp-tree-sparkle" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 1.5 14.2 9.8 22.5 12 14.2 14.2 12 22.5 9.8 14.2 1.5 12 9.8 9.8Z" fill="#fffdf6" stroke="#233041" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}
