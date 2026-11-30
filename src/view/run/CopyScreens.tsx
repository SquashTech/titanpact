import { useState, type CSSProperties } from 'react';
import { playSfx } from '../../audio/sfx';
import { rosterHeroes } from '../../data/content';
import { equipment } from '../../data/equipment';
import type { HeroDefinition, TypeId } from '../../engine/content';
import { COPIES_FOR_EVOLUTION, COPIES_FOR_MASTERY, COPY_NODE_COPIES, copyNodeHeroId, heldCopyOf, newCopyEntry, takeCopies } from '../../run/copies';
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
import './recruitNode.css';
import './copyScreens.css';

const COPY_RGB = '155, 201, 255';

/** The copies held toward the next milestone, and the ones this pick would add, glowing. */
function CopyPips({ run, heroId, count }: { run: RunState; heroId: string; count: number }) {
  const held = heldCopyOf(run, heroId)?.copies ?? 0;
  const after = Math.min(held + count, COPIES_FOR_MASTERY);
  const goal = held < COPIES_FOR_EVOLUTION ? COPIES_FOR_EVOLUTION : COPIES_FOR_MASTERY;
  const from = goal === COPIES_FOR_EVOLUTION ? 0 : COPIES_FOR_EVOLUTION;
  return (
    <span className={`copy-pips${after >= goal ? ' is-complete' : ''}`} aria-hidden="true">
      {Array.from({ length: goal - from }, (_, i) => {
        const n = from + i + 1;
        const state = n <= held ? ' is-held' : n <= after ? ' is-coming' : '';
        return <span key={n} className={`copy-pip${state}`} style={{ '--i': i } as CSSProperties} />;
      })}
    </span>
  );
}

/** What taking `count` copies of this hero would do, said on its card. */
function copyCta(run: RunState, heroId: string, count: number): { cta: string; accent: boolean } {
  const held = heldCopyOf(run, heroId);
  if (!held) return { cta: count > 1 ? `New ×${count}` : 'New', accent: false };
  const after = held.copies + count;
  if (held.copies < COPIES_FOR_EVOLUTION && after >= COPIES_FOR_EVOLUTION) return { cta: 'Evolves!', accent: true };
  if (held.copies < COPIES_FOR_MASTERY && after >= COPIES_FOR_MASTERY) return { cta: 'Masters!', accent: true };
  return { cta: `${Math.min(after, COPIES_FOR_MASTERY)} copies`, accent: false };
}

/**
 * Copies landing and what they owe: the Evolution at the third, the mastered innate at the sixth,
 * then the hero's reveal. Shared by the pick after a hero fight and the copy node.
 */
function useCopyLanding(run: RunState, onRunChange: (next: RunState) => void) {
  const flow = useMasteryFlow(run, onRunChange);
  const [landedId, setLandedId] = useState<string | null>(null);

  function take(heroId: string, moveIds: readonly string[], count: number, seed: number) {
    const hero = rosterHeroes[heroId];
    const before = heldCopyOf(run, heroId)?.copies ?? 0;
    const landed = takeCopies(run, hero, moveIds, count, freshRosterId(run, heroId), seededRandom(seed, `copy:${heroId}`));
    onRunChange(landed.run);
    playSfx('class.learn');
    setLandedId(landed.rosterId);
    flow.raise(landed.rosterId, landed.run, before);
  }

  const find = (id: string | null | undefined) => (id ? (heldEntries(run).find((r) => r.rosterId === id) ?? null) : null);
  const evolvingEntry = find(flow.evolving?.rosterId);
  const overflowEntry = find(flow.overflow?.rosterId);
  const masteredEntry = find(flow.mastered?.rosterId);
  const landedEntry = find(landedId);

  function screen(onContinue: () => void) {
    if (flow.evolving && evolvingEntry) {
      return <EvolutionScreen hero={rosterHeroes[evolvingEntry.heroId]} entry={evolvingEntry} node={flow.evolving.node} run={run} onChoose={flow.chooseEvolution} />;
    }
    if (!landedEntry) return null;
    return (
      <>
        <RecruitOath key={landedEntry.chosenPathIds.length} run={run} entry={landedEntry} onContinue={() => !flow.busy && onContinue()} />
        {flow.mastered && masteredEntry && <MasteredInnateOverlay entry={masteredEntry} turn={flow.mastered.turn} onClose={flow.closeMastered} />}
        {flow.overflow && overflowEntry && (
          <MoveOfferOverlay
            run={run}
            entry={overflowEntry}
            moveId={flow.overflow.queue[0]}
            eyebrow={flow.overflow.eyebrow ?? 'The Evolution grants a move, and the kit is full'}
            onResolve={flow.resolveOverflow}
          />
        )}
      </>
    );
  }

  return { take, landed: !!landedEntry || !!flow.evolving, screen };
}

/** The entry a candidate card shows: the held hero, or what the copy would arrive as. */
function shownEntry(run: RunState, hero: HeroDefinition, moveIds: readonly string[], count: number): RosterEntry {
  return heldCopyOf(run, hero.id) ?? newCopyEntry(run, hero, hero.id, moveIds, count, seededRandom(0, `shown:${hero.id}`));
}

interface CopyPickProps {
  run: RunState;
  candidates: readonly CopyCandidate[];
  seed: number;
  onRunChange: (next: RunState) => void;
  onContinue: () => void;
}

/** After a won hero fight: one copy of one hero beaten (docs/seats-and-copies.md §2.1). */
export function CopyPickScreen({ run, candidates, seed, onRunChange, onContinue }: CopyPickProps) {
  const landing = useCopyLanding(run, onRunChange);
  const [preview, setPreview] = useState<{ hero: HeroDefinition; entry: RosterEntry } | null>(null);
  const shown = landing.screen(onContinue);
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
          const entry = shownEntry(run, hero, c.moveIds, 1);
          const { cta, accent } = copyCta(run, c.heroId, 1);
          return (
            <HeroPickCard
              key={c.heroId}
              hero={hero}
              entry={entry}
              cta={cta}
              ctaClassName={accent ? 'is-accent is-milestone' : undefined}
              className={accent ? 'is-milestone' : undefined}
              detail={<CopyPips run={run} heroId={c.heroId} count={1} />}
              onActivate={() => landing.take(c.heroId, c.moveIds, 1, seed)}
              onPreview={() => setPreview({ hero, entry })}
              ariaLabel={`${hero.name} — ${cta}`}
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

/** The copy node (docs/seats-and-copies.md §2.2): two copies of one hero of a type the player fields. */
export function CopyNodeScreen({ run, seed, onRunChange, onContinue }: CopyNodeProps) {
  const landing = useCopyLanding(run, onRunChange);
  const [heroId] = useState(() => copyNodeHeroId(run, rosterHeroes, seededRandom(seed, 'copyNode')));
  const [preview, setPreview] = useState<{ hero: HeroDefinition; entry: RosterEntry } | null>(null);
  const shown = landing.screen(onContinue);
  if (landing.landed && shown) return shown;

  const hero = heroId ? rosterHeroes[heroId] : null;
  const entry = hero ? shownEntry(run, hero, hero.moveIds, COPY_NODE_COPIES) : null;
  const { cta, accent } = hero ? copyCta(run, hero.id, COPY_NODE_COPIES) : { cta: '', accent: false };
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
              cta={cta}
              ctaClassName={accent ? 'is-accent is-milestone' : undefined}
              className={accent ? 'is-milestone' : undefined}
              detail={<CopyPips run={run} heroId={hero.id} count={COPY_NODE_COPIES} />}
              onActivate={() => landing.take(hero.id, [], COPY_NODE_COPIES, seed)}
              onPreview={() => setPreview({ hero, entry })}
              ariaLabel={`${hero.name} — ${cta}`}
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
