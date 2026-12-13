import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { playSfx } from '../../audio/sfx';
import { rosterHeroes } from '../../data/content';
import { equipment } from '../../data/equipment';
import { moves } from '../../data/moves';
import type { HeroDefinition, StatKey, TypeId } from '../../engine/content';
import { heroRoles, type HeroRole } from '../../data/heroRoles';
import { StatGlyph, STAT_COLORS } from '../shared/statIcons';
import { COPIES_FOR_EVOLUTION, COPIES_FOR_MASTERY, COPY_NODE_COPIES, copiesAsPages, copyNodeHeroId, copyOffer, heldCopyOf, newCopyEntry, takeCopies } from '../../run/copies';
import { PageCount } from './ShopScreen';
import { prefersReducedMotion } from '../shared/reducedMotion';
import { HeroCard } from '../shared/HeroCard';
import { rankOf, rankPay, ranksCrossed } from '../../run/ranks';
import { freshRosterId } from '../../run/recruitment';
import type { CopyCandidate } from '../../run/resume';
import { heldEntries, type RosterEntry, type RunState } from '../../run/state';
import { statScaleFor } from '../../run/statScale';
import { HeroPickCard, HeroPickGrid } from '../shared/HeroPickCard';
import { NodeMotes } from '../shared/NodeStage';
import { ElementGlyph } from '../shared/elementIcons';
import { getTypeColor } from '../combat/typeColors';
import { seededRandom } from '../shared/seededRandom';
import { EvolutionScreen } from './EvolutionScreen';
import { HeroPreviewOverlay } from './HeroPreviewOverlay';
import { MasteredInnateOverlay } from './MasteredInnateOverlay';
import { useMasteryFlow } from './masteryFlow';
import { MoveOfferOverlay } from './MoveOfferOverlay';
import { RecruitOath } from './RecruitOath';
import { RecruitPoster } from './RecruitDeal';
import { RosterPeek } from './RosterPeek';
import { CopyDeal } from '../shared/CopyDeal';
import { formIdFor, rosterEntryTypes } from '../../run/progression';
import { levelOf } from '../../run/growth';
import './recruitNode.css';
import './copyScreens.css';

const COPY_RGB = '155, 201, 255';

const pagesLabel = (n: number) => `+${n} Page${n === 1 ? '' : 's'}`;

/** Copies that would land as Pages draw no gain on the bar and wear the Pages tag. */
function asPages(run: RunState, heroId: string, count: number): boolean {
  return copiesAsPages(run, heroId, count) > 0 && (!heldCopyOf(run, heroId) || heldCopyOf(run, heroId)!.copies >= COPIES_FOR_MASTERY);
}

/** What taking `count` copies would do, said on the card only when it is a merge. */
export function copyCta(run: RunState, heroId: string, count: number): { cta: string | null; merge: boolean } {
  const held = heldCopyOf(run, heroId);
  const pages = copiesAsPages(run, heroId, count);
  if (!held) return { cta: pages > 0 ? pagesLabel(pages) : 'New', merge: false };
  if (held.copies >= COPIES_FOR_MASTERY) return { cta: pagesLabel(pages), merge: false };
  const after = held.copies + count;
  if (held.copies < COPIES_FOR_EVOLUTION && after >= COPIES_FOR_EVOLUTION) return { cta: 'Evolves!', merge: true };
  if (held.copies < COPIES_FOR_MASTERY && after >= COPIES_FOR_MASTERY) return { cta: 'Masters!', merge: true };
  if (rankOf(after) > rankOf(held.copies)) return { cta: 'Rank up!', merge: true };
  return { cta: null, merge: false };
}

/**
 * Copies landing and what they owe: the deal onto the card held, then the Evolution at the third or
 * the mastered innate at the sixth, and a hero not held before sworn in. Shared by the pick after a
 * hero fight and the copy node.
 */
function useCopyLanding(run: RunState, onRunChange: (next: RunState) => void, onContinue: () => void) {
  const flow = useMasteryFlow(run, onRunChange);
  const [landedId, setLandedId] = useState<string | null>(null);
  const [dealing, setDealing] = useState<{ rosterId: string; from: number; count: number; teaches: readonly string[]; landed: RunState } | null>(null);
  const [joined, setJoined] = useState(false);
  const [converted, setConverted] = useState<{ heroId: string; pages: number } | null>(null);

  function take(heroId: string, moveIds: readonly string[], count: number, seed: number) {
    const hero = rosterHeroes[heroId];
    const before = heldCopyOf(run, heroId)?.copies ?? 0;
    const landed = takeCopies(run, hero, moveIds, count, freshRosterId(run, heroId), seededRandom(seed, `copy:${heroId}`));
    onRunChange(landed.run);
    if (landed.rosterId === null) {
      setConverted({ heroId, pages: landed.pages });
      return;
    }
    setLandedId(landed.rosterId);
    setJoined(before === 0);
    if (before === 0 && count === 1) {
      playSfx('class.learn');
      flow.raise(landed.rosterId, landed.run, before);
      return;
    }
    // A held hero's moves are what its ranks teach; a new one's are its kit, the taught ones last.
    const teaching = ranksCrossed(Math.max(1, before), before + count).filter((r) => ['move', 'signature'].includes(rankPay(hero, r))).length;
    const teaches = before > 0 ? moveIds : moveIds.slice(Math.max(0, moveIds.length - teaching));
    setDealing({ rosterId: landed.rosterId, from: before, count, teaches, landed: landed.run });
  }

  function dealt() {
    if (!dealing) return;
    setDealing(null);
    flow.raise(dealing.rosterId, dealing.landed, dealing.from);
  }

  const find = (id: string | null | undefined) => (id ? (heldEntries(run).find((r) => r.rosterId === id) ?? null) : null);
  const evolvingEntry = find(flow.evolving?.rosterId);
  const overflowEntry = find(flow.overflow?.rosterId);
  const masteredEntry = find(flow.mastered?.rosterId);
  const landedEntry = find(landedId);
  const merged = !!landedId && !joined;
  // A merge owes nothing past its deal and what it raised: the node is done once those are.
  const done = merged && !dealing && !flow.busy;
  useEffect(() => {
    if (done) onContinue();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  function screen() {
    if (converted) return <PagesBurst run={run} heroId={converted.heroId} pages={converted.pages} onDone={onContinue} />;
    if (dealing && landedEntry) {
      const hero = rosterHeroes[landedEntry.heroId];
      return (
        <CopyDeal
          hero={hero}
          teaches={dealing.teaches}
          type={rosterEntryTypes(hero, landedEntry)[0]}
          pathId={formIdFor(landedEntry)}
          level={levelOf(landedEntry)}
          from={dealing.from}
          count={dealing.count}
          onDone={dealt}
        />
      );
    }
    if (flow.evolving && evolvingEntry) {
      return <EvolutionScreen hero={rosterHeroes[evolvingEntry.heroId]} entry={evolvingEntry} node={flow.evolving.node} run={run} merged={merged} onChoose={flow.chooseEvolution} />;
    }
    if (!landedEntry) return null;
    const after = (
      <>
        {flow.mastered && masteredEntry && <MasteredInnateOverlay entry={masteredEntry} turn={flow.mastered.turn} merged={merged} onClose={flow.closeMastered} />}
        {flow.overflow && overflowEntry && (
          <MoveOfferOverlay
            run={run}
            entry={overflowEntry}
            moveId={flow.overflow.queue[0]}
            eyebrow={flow.overflow.eyebrow ?? 'A new move: swap it in, or keep it spare'}
            onResolve={flow.resolveOverflow}
          />
        )}
      </>
    );
    if (!joined) return after;
    return (
      <>
        <RecruitOath key={landedEntry.chosenPathIds.length} run={run} entry={landedEntry} onContinue={() => !flow.busy && onContinue()} />
        {after}
      </>
    );
  }

  return { take, landed: !!landedEntry || !!flow.evolving || !!converted, screen };
}

const ROLE_GLYPH: Record<HeroRole, StatKey> = { fighter: 'attack', caster: 'intelligence', support: 'hp', tank: 'defense' };
const ROLE_LABEL: Record<HeroRole, string> = { fighter: 'Fighter', caster: 'Caster', support: 'Support', tank: 'Tank' };

/** Under a card, only what this copy changes: a new hero's role, or the move it teaches a held one. */
function CopyMoves({ run, heroId, moveIds }: { run: RunState; heroId: string; moveIds: readonly string[] }) {
  if (!heldCopyOf(run, heroId)) {
    const role = heroRoles[heroId];
    if (!role) return null;
    return (
      <span className="copy-moves">
        <span className="copy-role" style={{ '--role-color': STAT_COLORS[ROLE_GLYPH[role]] } as CSSProperties}>
          <StatGlyph stat={ROLE_GLYPH[role]} tone="inherit" />
          {ROLE_LABEL[role]}
        </span>
      </span>
    );
  }
  const taught = moveIds.filter((id) => moves[id]);
  if (taught.length === 0) return null;
  return (
    <span className="copy-moves">
      {taught.map((id) => (
        <span key={id} className="copy-move is-learned" style={{ '--move-color': getTypeColor(moves[id].type) } as CSSProperties}>
          <span className="copy-move-plus" aria-hidden="true">+</span>
          <ElementGlyph type={moves[id].type} />
          {moves[id].name}
        </span>
      ))}
    </span>
  );
}

/** A hero not held yet wears a NEW ribbon on its face, so the line under it can say what it does. */
function copyCardFace(run: RunState, heroId: string, cta: string | null): { overlay?: ReactNode; cta: string | null } {
  if (heldCopyOf(run, heroId)) return { cta };
  return { overlay: <span className="copy-new-ribbon">New</span>, cta: cta === 'New' ? null : cta };
}

/** The entry a candidate card shows: the held hero, or what the copy would arrive as, its copies still to come. */
export function shownEntry(run: RunState, hero: HeroDefinition, moveIds: readonly string[]): RosterEntry {
  return heldCopyOf(run, hero.id) ?? newCopyEntry(run, hero, hero.id, moveIds, 0, seededRandom(0, `shown:${hero.id}`));
}

interface CopyPickProps {
  run: RunState;
  candidates: readonly CopyCandidate[];
  /** One candidate taken on arrival, with no pick: a copy bought at the Shop. */
  auto?: boolean;
  seed: number;
  onRunChange: (next: RunState) => void;
  onContinue: () => void;
}

/** After a won hero fight: one copy of one hero beaten (docs/seats-and-copies.md §2.1). */
export function CopyPickScreen({ run, candidates, auto = false, seed, onRunChange, onContinue }: CopyPickProps) {
  const landing = useCopyLanding(run, onRunChange, onContinue);
  const autoTaken = useRef(false);
  useEffect(() => {
    if (!auto || autoTaken.current || candidates.length !== 1) return;
    autoTaken.current = true;
    landing.take(candidates[0].heroId, candidates[0].moveIds, candidates[0].count ?? 1, seed);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [preview, setPreview] = useState<{ hero: HeroDefinition; entry: RosterEntry } | null>(null);
  const shown = landing.screen();
  if (landing.landed && shown) return shown;

  const offered = candidates.filter((c) => rosterHeroes[c.heroId]);
  return (
    <div className="node-screen rite-screen recruit-node-screen copy-screen" style={{ '--rite-color': `rgb(${COPY_RGB})` } as CSSProperties}>
      <span className="node-sky" aria-hidden="true" />
      <NodeMotes count={10} />
      <RosterPeek run={run} />
      <RecruitPoster text="Take a Copy" />
      <HeroPickGrid count={offered.length} fill className="copy-grid">
        {offered.map((c) => {
          const hero = rosterHeroes[c.heroId];
          const entry = shownEntry(run, hero, c.moveIds);
          const { cta, merge } = copyCta(run, c.heroId, c.count ?? 1);
          const face = copyCardFace(run, c.heroId, cta);
          return (
            <HeroPickCard
              key={c.heroId}
              hero={hero}
              entry={entry}
              cta={face.cta}
              overlay={face.overlay}
              copyGain={asPages(run, c.heroId, c.count ?? 1) ? 0 : (c.count ?? 1)}
              detail={<CopyMoves run={run} heroId={c.heroId} moveIds={c.moveIds} />}
              ctaClassName={merge ? 'is-merge' : asPages(run, c.heroId, c.count ?? 1) ? 'is-pages' : undefined}
              className={merge ? 'is-merging' : undefined}
              onActivate={() => landing.take(c.heroId, c.moveIds, c.count ?? 1, seed)}
              onPreview={() => setPreview({ hero, entry })}
              ariaLabel={cta ? `${hero.name} — ${cta}` : hero.name}
            />
          );
        })}
      </HeroPickGrid>
      {offered.length === 0 && (
        <button className="resolve-button" onClick={onContinue}>
          Continue
        </button>
      )}
      {preview && (
        <HeroPreviewOverlay hero={preview.hero} entry={preview.entry} equipmentLookup={equipment} relicIds={run.relics} scale={statScaleFor(run)} onClose={() => setPreview(null)} />
      )}
    </div>
  );
}

interface CopyNodeProps {
  run: RunState;
  seed: number;
  onRunChange: (next: RunState) => void;
  onContinue: () => void;
}

/** The copy node (docs/seats-and-copies.md §2.2): two copies of a hero already held. */
export function CopyNodeScreen({ run, seed, onRunChange, onContinue }: CopyNodeProps) {
  const landing = useCopyLanding(run, onRunChange, onContinue);
  const [offer] = useState(() => {
    const id = copyNodeHeroId(run, rosterHeroes, seededRandom(seed, 'copyNode'));
    return id ? copyOffer(run, rosterHeroes[id], COPY_NODE_COPIES, seededRandom(seed, 'copyMoves')) : null;
  });
  const heroId = offer?.heroId ?? null;
  const [preview, setPreview] = useState<{ hero: HeroDefinition; entry: RosterEntry } | null>(null);
  const shown = landing.screen();
  if (landing.landed && shown) return shown;

  const hero = heroId ? rosterHeroes[heroId] : null;
  const entry = hero ? shownEntry(run, hero, hero.moveIds) : null;
  const { cta, merge } = hero ? copyCta(run, hero.id, COPY_NODE_COPIES) : { cta: null, merge: false };
  const face: { overlay?: ReactNode; cta: string | null } = hero ? copyCardFace(run, hero.id, cta) : { cta };
  return (
    <div className="node-screen rite-screen recruit-node-screen copy-screen" style={{ '--rite-color': `rgb(${COPY_RGB})` } as CSSProperties}>
      <span className="node-sky" aria-hidden="true" />
      <NodeMotes count={10} />
      <RosterPeek run={run} />
      <RecruitPoster text="Two Copies" />
      {hero && entry ? (
        <>
          <HeroPickGrid count={1} fill className="copy-grid copy-node-grid">
            <HeroPickCard
              hero={hero}
              entry={entry}
              cta={face.cta}
              overlay={face.overlay}
              copyGain={COPY_NODE_COPIES}
              detail={<CopyMoves run={run} heroId={hero.id} moveIds={offer?.moveIds ?? []} />}
              ctaClassName={merge ? 'is-merge' : undefined}
              className={merge ? 'is-merging' : undefined}
              onActivate={() => landing.take(hero.id, offer?.moveIds ?? [], COPY_NODE_COPIES, seed)}
              onPreview={() => setPreview({ hero, entry })}
              ariaLabel={cta ? `${hero.name} — ${cta}` : hero.name}
            />
          </HeroPickGrid>
        </>
      ) : (
        <button className="resolve-button" onClick={onContinue}>
          Continue
        </button>
      )}
      {preview && (
        <HeroPreviewOverlay hero={preview.hero} entry={preview.entry} equipmentLookup={equipment} relicIds={run.relics} scale={statScaleFor(run)} onClose={() => setPreview(null)} />
      )}
    </div>
  );
}

interface HeroFightPickProps {
  /** The types on offer, each with its party's typing. */
  offers: readonly { type: TypeId; party: readonly (readonly TypeId[])[] }[];
  onPick: (type: TypeId) => void;
  onBack: () => void;
}

/** A hero fight's tile, entered: which type to fight (docs/seats-and-copies.md §2.1). */
export function HeroFightPickScreen({ offers, onPick, onBack }: HeroFightPickProps) {
  return (
    <div className="node-screen rite-screen recruit-node-screen copy-screen hero-fight-pick" style={{ '--rite-color': 'var(--ally)' } as CSSProperties}>
      <span className="node-sky" aria-hidden="true" />
      <NodeMotes count={8} />
      <RecruitPoster text="Choose Your Foes" />
      <div className="hero-fight-types">
        {offers.map(({ type, party }, i) => (
          <button
            key={type}
            type="button"
            className="hero-fight-type"
            style={{ '--type-color': getTypeColor(type), '--i': i } as CSSProperties}
            onClick={() => {
              playSfx('ui.select');
              onPick(type);
            }}
          >
            <span className="hero-fight-medal" aria-hidden="true">
              <ElementGlyph type={type} />
            </span>
            <span className="hero-fight-name">{type}</span>
            <span className="hero-fight-party" aria-hidden="true">
              {party.map((types, j) => (
                <span
                  key={j}
                  className="hero-fight-foe"
                  style={{ '--foe-a': getTypeColor(types[0]), '--foe-b': getTypeColor(types[1] ?? types[0]) } as CSSProperties}
                  title={types.join(' / ')}
                >
                  <ElementGlyph type={types[0]} />
                </span>
              ))}
            </span>
          </button>
        ))}
      </div>
      <button className="secondary-button hero-fight-back" onClick={onBack}>
        Back
      </button>
    </div>
  );
}

interface PackOpenProps {
  run: RunState;
  name: string;
  candidates: readonly CopyCandidate[];
  onContinue: () => void;
}

/** A pack opened (docs/packs.md): every hero in it shown, then every copy dealt, one after another. */
export function PackOpenScreen({ run, name, candidates, onContinue }: PackOpenProps) {
  const [preview, setPreview] = useState<{ hero: HeroDefinition; entry: RosterEntry } | null>(null);
  const shown = candidates.filter((c) => rosterHeroes[c.heroId]);
  return (
    <div className="node-screen rite-screen recruit-node-screen copy-screen pack-screen" style={{ '--rite-color': `rgb(${COPY_RGB})` } as CSSProperties}>
      <span className="node-sky" aria-hidden="true" />
      <NodeMotes count={12} />
      <RosterPeek run={run} />
      <RecruitPoster text={name} />
      <HeroPickGrid count={shown.length} fill className="copy-grid">
        {shown.map(({ heroId: id, moveIds, count = 1 }) => {
          const hero = rosterHeroes[id];
          const entry = shownEntry(run, hero, moveIds);
          const { cta, merge } = copyCta(run, id, count);
          const face = copyCardFace(run, id, cta);
          return (
            <HeroPickCard
              key={id}
              hero={hero}
              entry={entry}
              cta={face.cta}
              overlay={face.overlay}
              copyGain={asPages(run, id, count) ? 0 : count}
              detail={<CopyMoves run={run} heroId={id} moveIds={moveIds} />}
              ctaClassName={merge ? 'is-merge' : asPages(run, id, count) ? 'is-pages' : undefined}
              className={merge ? 'is-merging' : undefined}
              onActivate={() => setPreview({ hero, entry })}
              onPreview={() => setPreview({ hero, entry })}
              ariaLabel={cta ? `${hero.name} — ${cta}` : hero.name}
            />
          );
        })}
      </HeroPickGrid>
      <button className="resolve-button" onClick={onContinue}>
        Take Them
      </button>
      {preview && (
        <HeroPreviewOverlay hero={preview.hero} entry={preview.entry} equipmentLookup={equipment} relicIds={run.relics} scale={statScaleFor(run)} onClose={() => setPreview(null)} />
      )}
    </div>
  );
}

const BURST_PAGE_MS = 150;

/** Copies with no room to land, turned into Pages: the card spins down and the Pages fountain out, a coin a Page. */
function PagesBurst({ run, heroId, pages, onDone }: { run: RunState; heroId: string; pages: number; onDone: () => void }) {
  const hero = rosterHeroes[heroId];
  const [shown, setShown] = useState(0);
  const [thrown, setThrown] = useState(0);
  useEffect(() => {
    if (prefersReducedMotion()) {
      onDone();
      return;
    }
    const timers: number[] = [];
    for (let i = 0; i < pages; i++) {
      timers.push(window.setTimeout(() => setThrown(i + 1), 520 + i * BURST_PAGE_MS));
      timers.push(
        window.setTimeout(() => {
          setShown(i + 1);
          playSfx('gold.coin', { pitch: 1 + i * 0.15 });
        }, 520 + i * BURST_PAGE_MS + 560)
      );
    }
    timers.push(window.setTimeout(onDone, 520 + pages * BURST_PAGE_MS + 1500));
    return () => timers.forEach(window.clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="node-screen rite-screen copy-screen pages-burst" onClick={onDone} role="presentation" style={{ '--rite-color': `rgb(${COPY_RGB})` } as CSSProperties}>
      <span className="node-sky" aria-hidden="true" />
      <RosterPeek run={run} />
      <div className="pages-burst-stage">
        {hero && <HeroCard heroId={hero.id} name={hero.name} type={hero.types[0]} size="lg" as="div" className="pages-burst-card" aria-hidden="true" />}
        {Array.from({ length: thrown }, (_, i) => (
          <span key={i} className="pages-burst-page" style={{ '--i': i, '--x': `${((i % 5) - 2) * 34}px` } as CSSProperties} aria-hidden="true">
            <PageCount count={1} />
          </span>
        ))}
      </div>
      {shown > 0 && (
        <span key={shown} className="pages-burst-total">
          <b>+</b>
          <PageCount count={shown} />
        </span>
      )}
    </div>
  );
}
