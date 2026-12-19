import { useState, type CSSProperties } from 'react';
import type { HeroDefinition, TypeId } from '../../engine/content';
import type { RosterEntry, RunState } from '../../run/state';
import { formIdFor, knownMoveIds, pathTypes, type EvolutionNode, type EvolutionPath } from '../../run/progression';
import { EVOLUTION_CLASSES, evolutionMoveFor } from '../../run/evolutionClasses';
import { pathTintStyle } from '../shared/pathTint';
import { moves } from '../../data/moves';
import { MoveDetailOverlay } from '../combat/MoveDetailOverlay';
import { TypeBadge } from '../shared/TypeBadge';
import { HeroPortrait } from '../shared/HeroPortrait';
import { MoveButtonReplica, useLongPress } from '../shared/MoveTile';
import type { HealCaster } from '../../engine/heal/healPipeline';
import { healCasterForEntry } from '../shared/healCaster';
import { NodeHeader, NodeSky } from '../shared/NodeStage';
import { prefersReducedMotion } from '../shared/reducedMotion';
import { RosterPeek } from './RosterPeek';
import { CardMerge } from '../shared/CardMerge';
import { EvolutionStar } from '../shared/EvolutionStar';
import { useHasEvolutionStar } from '../shared/ProfileContext';
import { ClassBadge } from '../shared/ClassBadge';
import { EvolutionRite } from '../shared/EvolutionRite';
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

/** The run's Evolution, landing: the shared rite with the path's Class and move on the reveal. */
function EvolutionCinematic({ hero, path, moveId, caster, onDone }: { hero: HeroDefinition; path: EvolutionPath; moveId: string | null; caster: HealCaster; onDone: () => void }) {
  return (
    <EvolutionRite heroId={hero.id} pathId={path.id} name={hero.name} formName={path.name} types={pathTypes(hero, path)} tint={pathTintStyle(hero, path)} onDone={onDone}>
      <span className="evo-rite-class">
        <ClassBadge classId={path.evolutionClass} named />
        <span className="evo-rite-class-blurb">{EVOLUTION_CLASSES[path.evolutionClass].blurb}</span>
      </span>
      {moveId && (
        <span className="evo-rite-move" onClick={(e) => e.stopPropagation()}>
          <span className="evo-rite-gift-kind">New move</span>
          <MoveButtonReplica move={moves[moveId]} caster={caster} />
        </span>
      )}
    </EvolutionRite>
  );
}
