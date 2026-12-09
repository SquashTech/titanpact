import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import type { HeroDefinition, TypeId } from '../../engine/content';
import type { RosterEntry, RunState } from '../../run/state';
import { formIdFor, knownMoveIds, pathTypes, type EvolutionNode, type EvolutionPath } from '../../run/progression';
import { EVOLUTION_CLASSES, evolutionMoveFor } from '../../run/evolutionClasses';
import { pathTintStyle } from '../shared/pathTint';
import { moves } from '../../data/moves';
import { MoveDetailOverlay } from '../combat/MoveDetailOverlay';
import { TypeBadge } from '../shared/TypeBadge';
import { HeroPortrait } from '../shared/HeroPortrait';
import { TypeWheel } from '../shared/TypeWheel';
import { MoveButtonReplica, useLongPress } from '../shared/MoveTile';
import type { HealCaster } from '../../engine/heal/healPipeline';
import { healCasterForEntry } from '../shared/healCaster';
import { NodeHeader, NodeSky } from '../shared/NodeStage';
import { overlayHost } from '../shared/overlayHost';
import { prefersReducedMotion } from '../shared/reducedMotion';
import { playSfx } from '../../audio/sfx';
import { RosterPeek } from './RosterPeek';
import { CardMerge } from '../shared/CardMerge';
import { EvolutionStar } from '../shared/EvolutionStar';
import { useHasEvolutionStar } from '../shared/ProfileContext';
import { ClassBadge } from '../shared/ClassBadge';
import { getTypeColor } from '../combat/typeColors';
import './evolutionClasses.css';

interface Props {
  hero: HeroDefinition;
  entry: RosterEntry;
  node: EvolutionNode;
  /** Only for the corner roster glyph — checking the team's type coverage before locking a graft in. */
  run: RunState;
  onChoose: (pathId: string) => void;
  /** The copies were dealt on already, ending in the burst: the merge does not play again. */
  merged?: boolean;
}

/** The type a graft COSTS — only a hero born dual has one to give up. */
function tradedType(hero: HeroDefinition, path: EvolutionPath): TypeId | null {
  return path.typeGraft ? hero.types[1] ?? null : null;
}

/**
 * The Evolution choice (docs/evolution-classes.md, 2026-12-09, per user direction): three forms
 * side by side, each its look, its typing and its Class — nothing else to read. A tap picks a form,
 * a hold shows the move its Class teaches, and the button spends the choice. What it paid is
 * stamped on at the end of the transformation.
 */
export function EvolutionScreen({ hero, entry, node, run, onChoose, merged = false }: Props) {
  /** The awakening has played (or was skipped): the choice is on screen. Reduced motion skips it. */
  const [awakened, setAwakened] = useState(() => merged || prefersReducedMotion());
  const [pickedIndex, setPickedIndex] = useState<number | null>(null);
  /** The form held down: its Class move on screen. */
  const [reading, setReading] = useState<{ path: EvolutionPath; moveId: string } | null>(null);
  /** Set once the choice is spent: the cinematic runs over the screen and calls `onChoose` at the end. */
  const [sealingPathId, setSealingPathId] = useState<string | null>(null);
  const sealingPath = node.paths.find((p) => p.id === sealingPathId) ?? null;
  const picked = pickedIndex === null ? null : node.paths[pickedIndex];
  const known = knownMoveIds(entry);
  const moveOf = (path: EvolutionPath) => evolutionMoveFor(path, hero, known);
  const casterFor = (path: EvolutionPath): HealCaster => ({ ...healCasterForEntry(hero, entry, run.relics), types: pathTypes(hero, path) });

  return (
    <div
      className="node-screen evolution-screen"
      style={{ '--path-lead': getTypeColor(hero.types[0]), '--path-trail': getTypeColor(hero.types[1] ?? hero.types[0]) } as CSSProperties}
    >
      {/* Placeless: a painted moon sat behind the readout, and this moment is the hero's, not the act's. */}
      <NodeSky placeless />
      <span className="evolution-sky-rays is-floating" aria-hidden="true" />
      <RosterPeek run={run} />
      <NodeHeader
        compact
        art={
          <span className="evolution-art">
            <span className="evolution-banner-glow" aria-hidden="true" />
            <HeroPortrait heroId={hero.id} className="evolution-banner-portrait" />
          </span>
        }
        eyebrow="Evolution"
        title={`${hero.name} is ready to evolve!`}
        readout="The choice is permanent."
      />

      <div className="evo-forms">
        <div className="evo-form-row">
          {node.paths.map((path, i) => (
            <FormCard
              key={path.id}
              hero={hero}
              path={path}
              picked={pickedIndex === i}
              onPick={() => setPickedIndex(i)}
              onHold={() => {
                const moveId = moveOf(path);
                if (moveId) setReading({ path, moveId });
              }}
            />
          ))}
        </div>
        <div className="evo-forms-commit">
          {picked && (
            <button key={picked.id} className="evolve-button" data-sfx="none" onClick={() => setSealingPathId(picked.id)}>
              <span className="evolve-button-sheen" aria-hidden="true" />
              <span className="evolve-button-rays" aria-hidden="true" />
              <span className="evolve-button-label">
                <span className="evolve-button-kicker">Evolve into</span>
                <span className="evolve-button-name">{picked.name}</span>
              </span>
            </button>
          )}
        </div>
      </div>

      {reading && <MoveDetailOverlay move={moves[reading.moveId]} caster={casterFor(reading.path)} onClose={() => setReading(null)} />}

      {sealingPath && (
        <EvolutionCinematic
          hero={hero}
          path={sealingPath}
          moveId={moveOf(sealingPath)}
          caster={casterFor(sealingPath)}
          onDone={() => onChoose(sealingPath.id)}
        />
      )}

      {!awakened && <CardMerge heroId={hero.id} name={hero.name} type={hero.types[0]} pathId={formIdFor(entry)} kind="evolve" word="Evolve!" onDone={() => setAwakened(true)} />}
    </div>
  );
}

/** The dial behind the stage, px: past the outer ring, and clear of the pips and the plate under it. */
const EVOLVE_WHEEL = 300;

/** One of the three forms: the hero lit in the path's colours, the typing it ends with, and its Class. */
function FormCard({ hero, path, picked, onPick, onHold }: { hero: HeroDefinition; path: EvolutionPath; picked: boolean; onPick: () => void; onHold: () => void }) {
  const traded = tradedType(hero, path);
  const starred = useHasEvolutionStar(hero.id, path.id);
  const press = useLongPress(onHold, onPick);
  return (
    <button
      type="button"
      className={`evo-form-card${starred ? ' is-starred' : ''}${picked ? ' is-picked' : ''}`}
      style={pathTintStyle(hero, path)}
      data-sfx="ui.select"
      aria-pressed={picked}
      {...press}
    >
      <span className="evo-form-name">
        {path.name}
        {starred && <EvolutionStar path={path} className="evolution-path-star" />}
      </span>
      <span className="evo-form-stage">
        <span className="evo-form-aura" aria-hidden="true" />
        <HeroPortrait heroId={hero.id} pathId={path.id} className="evo-form-portrait" />
      </span>
      <span className="evo-form-types">
        {pathTypes(hero, path).map((t) => (
          <TypeBadge key={t} type={t} />
        ))}
      </span>
      {traded && <span className="evo-form-traded">loses {traded}</span>}
      {path.matchesOffense && (
        hero.baseStats.attack > hero.baseStats.intelligence ? (
          <span className="evo-form-rewire">INT matches ATK</span>
        ) : (
          <span className="evo-form-rewire is-attack">ATK matches INT</span>
        )
      )}
      <ClassBadge classId={path.evolutionClass} named className="evo-form-class" />
    </button>
  );
}

/** Beat boundaries for the evolution cinematic, in ms from the press; the morph's own swaps follow. */
const EVOLVE_BEATS = { charge: 1400, morph: 2400, revealHold: 380, done: 5200 } as const;

/**
 * The gaps between the morph's swaps (ms), old form ⇄ new, closing in until they blur. Odd in
 * count, so the last swap leaves the NEW silhouette up for the burst to break open.
 */
const MORPH_GAPS = [440, 360, 300, 250, 210, 175, 145, 120, 100, 84, 70, 60, 52, 46, 42, 40, 40, 40, 40] as const;
const MORPH_MS = MORPH_GAPS.reduce((sum, gap) => sum + gap, 0);

type EvolveBeat = 'intro' | 'charge' | 'morph' | 'burst' | 'reveal';

// Golden-angle scatter, stable with no seed: light drawn IN to the hero, and sparks thrown OUT.
const EVOLVE_MOTES = Array.from({ length: 18 }, (_, i) => {
  const seed = i * 137.51;
  return { angle: seed % 360, distance: 120 + ((seed * 0.37) % 70), delay: (seed * 0.011) % 1.1 };
});
const EVOLVE_SPARKS = Array.from({ length: 22 }, (_, i) => {
  const seed = i * 137.51;
  return { angle: seed % 360, distance: 90 + ((seed * 0.53) % 110), size: 6 + ((seed * 0.19) % 8), trail: i % 3 === 0 };
});

/**
 * What the choice looks like when it lands (2026-10-07, per user direction — "big and epic, like
 * Pokémon"). The hero is announced EVOLVING in its own colours with light drawn in to it; it
 * CHARGES to a white silhouette as the chart spins up; then the MORPH — old form and new
 * swapping in silhouette, faster and faster, a tick under each swap — until it BURSTS in a
 * white-out and the new form is REVEALED in colour, throwing sparks, under the path's name and
 * the typing it lands on. The first tap jumps to the reveal, the second (or the timer) moves on.
 */
function EvolutionCinematic({ hero, path, moveId, caster, onDone }: { hero: HeroDefinition; path: EvolutionPath; moveId: string | null; caster: HealCaster; onDone: () => void }) {
  const [beat, setBeat] = useState<EvolveBeat>('intro');
  /** How many swaps the morph has made: odd shows the new form. */
  const [swaps, setSwaps] = useState(0);
  const types = pathTypes(hero, path);
  const revealed = beat === 'reveal';
  const timers = useRef<number[]>([]);

  useEffect(() => {
    if (prefersReducedMotion()) {
      onDone();
      return;
    }
    playSfx('titan.stir');
    const at = (ms: number, fn: () => void) => window.setTimeout(fn, ms);
    const pending = (timers.current = [
      at(EVOLVE_BEATS.charge, () => {
        setBeat('charge');
        playSfx('evolve.charge');
      }),
      at(EVOLVE_BEATS.morph, () => setBeat('morph')),
    ]);
    let t = EVOLVE_BEATS.morph;
    MORPH_GAPS.forEach((gap, i) => {
      t += gap;
      // The tick climbs with the swaps, so the ear hears the same acceleration the eye does.
      pending.push(
        at(t, () => {
          setSwaps(i + 1);
          playSfx('star.tick', { pitch: 0.8 + i * 0.05, gain: 0.8 });
        })
      );
    });
    const burstAt = EVOLVE_BEATS.morph + MORPH_MS + 60;
    pending.push(
      at(burstAt, () => {
        setBeat('burst');
        playSfx('seal.shatter');
      }),
      at(burstAt + EVOLVE_BEATS.revealHold, () => {
        setBeat('reveal');
        playSfx('evolve.fanfare');
      }),
      at(burstAt + EVOLVE_BEATS.revealHold + EVOLVE_BEATS.done, onDone)
    );
    return () => timers.current.forEach(window.clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function skip() {
    if (revealed) {
      onDone();
      return;
    }
    // Skipping still lands on the new form: the player chose it, and should see what it is.
    timers.current.forEach(window.clearTimeout);
    timers.current = [window.setTimeout(onDone, EVOLVE_BEATS.done)];
    setBeat('reveal');
    playSfx('evolve.fanfare');
  }

  const showNew = revealed || beat === 'burst' || swaps % 2 === 1;
  const line = revealed ? (
    <>
      {hero.name} evolved into <strong>{path.name}</strong>!
    </>
  ) : (
    <>{hero.name} is evolving!</>
  );

  // Portalled into overlayHost(), never body (overlayHost.ts): the stage rules pin a screen's
  // children to `position: relative`, which would flatten this into the bottom of the column.
  return createPortal(
    <div className={`evo-rite is-${beat}`} style={pathTintStyle(hero, path)} onClick={skip}>
      <span className="evo-rite-veil" aria-hidden="true" />
      <span className="evo-rite-rush" aria-hidden="true" />
      <span className="evo-rite-rays" aria-hidden="true" />

      <div className="evo-rite-stage">
        {/* The chart spins up through the charge, the hero becoming one thing, and comes back slow
            after the burst with its new typing lit. Unfocused until the reveal. */}
        <TypeWheel className="evo-rite-wheel" size={EVOLVE_WHEEL} focus={revealed ? types : undefined} />
        <span className="evo-rite-ring is-outer" aria-hidden="true" />
        <span className="evo-rite-ring is-inner" aria-hidden="true" />
        <span className="evo-rite-column" aria-hidden="true" />
        {EVOLVE_MOTES.map((m, i) => (
          <span
            key={i}
            className="evo-rite-mote"
            style={{ '--a': `${m.angle}deg`, '--d': `${m.distance}px`, animationDelay: `${m.delay}s` } as CSSProperties}
            aria-hidden="true"
          />
        ))}
        {/* Both forms stand in one place; the morph shows one silhouette at a time. */}
        <HeroPortrait heroId={hero.id} className={`evo-rite-figure is-old${showNew ? '' : ' is-shown'}`} />
        <HeroPortrait heroId={hero.id} pathId={path.id} className={`evo-rite-figure is-new${showNew ? ' is-shown' : ''}`} />
        {/* The reveal's white, as its own layer that only fades: the form under it is never filtered white. */}
        {revealed && <HeroPortrait heroId={hero.id} pathId={path.id} className="evo-rite-figure is-afterglow" />}
        <span className="evo-rite-flash" aria-hidden="true" />
        {revealed &&
          EVOLVE_SPARKS.map((s, i) => (
            <span
              key={i}
              className={`evo-rite-spark${s.trail ? ' is-trail' : ''}`}
              style={{ '--a': `${s.angle}deg`, '--d': `${s.distance}px`, '--s': `${s.size}px` } as CSSProperties}
              aria-hidden="true"
            />
          ))}
      </div>

      <div className="evo-rite-box">
        <span className="evo-rite-line" key={revealed ? 'evolved' : 'evolving'}>
          {line}
        </span>
        {revealed && (
          <span className="evo-rite-types">
            {types.map((t) => (
              <TypeBadge key={t} type={t} />
            ))}
          </span>
        )}
        {revealed && (
          <span className="evo-rite-class">
            <ClassBadge classId={path.evolutionClass} named />
            <span className="evo-rite-class-blurb">{EVOLUTION_CLASSES[path.evolutionClass].blurb}</span>
          </span>
        )}
        {revealed && moveId && (
          <span className="evo-rite-move" onClick={(e) => e.stopPropagation()}>
            <span className="evo-rite-gift-kind">New move</span>
            <MoveButtonReplica move={moves[moveId]} caster={caster} />
          </span>
        )}
        {revealed && <span className="evo-rite-more" aria-hidden="true" />}
      </div>
    </div>,
    overlayHost()
  );
}
