import type { CSSProperties, ReactElement } from 'react';
import { EVOLUTION_CLASSES, type EvolutionClassId } from '../../run/evolutionClasses';
import { progressionTable } from '../../data/progression';
import './classBadge.css';

export const CLASS_COLORS: Record<EvolutionClassId, string> = {
  striker: '#c0392b',
  blaster: '#e67e22',
  burner: '#d35400',
  hexer: '#6c3483',
  bulwark: '#566573',
  mender: '#27ae60',
  trickster: '#2874a6',
  berserker: '#7b241c',
};

const PATHS: Record<EvolutionClassId, ReactElement> = {
  striker: <path d="M4 16 15 5M12 4h4v4" stroke="#fff" strokeWidth="2.6" fill="none" strokeLinecap="round" />,
  blaster: (
    <>
      <circle cx="10" cy="10" r="3" fill="#fff" />
      <path d="M10 2v3M10 15v3M2 10h3M15 10h3M4.5 4.5l2 2M13.5 13.5l2 2M4.5 15.5l2-2M13.5 6.5l2-2" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  burner: <path d="M10 2c1 4 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 2-6 2 1 2 3 2 3 1-2 1-5 1-7z" fill="#fff" />,
  hexer: <path d="M10 3v11M5 9l5 5 5-5" stroke="#fff" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />,
  bulwark: <path d="M10 2 17 5v5c0 4-3 7-7 8-4-1-7-4-7-8V5z" fill="#fff" />,
  mender: <path d="M8 3h4v5h5v4h-5v5H8v-5H3V8h5z" fill="#fff" />,
  trickster: <path d="M3 7h11l-3-3M17 13H6l3 3" stroke="#fff" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />,
  berserker: (
    <>
      <path d="M10 17s-7-4-7-9a3.5 3.5 0 0 1 7-1 3.5 3.5 0 0 1 7 1c0 5-7 9-7 9z" fill="#fff" />
      <path d="M11 5 8 10h3l-2 4" stroke="#c0392b" strokeWidth="1.6" fill="none" />
    </>
  ),
};

/** A Class's mark: the round icon alone (the quiet glyph beside a hero's types), or with its name. */
export function ClassBadge({ classId, named = false, className }: { classId: EvolutionClassId; named?: boolean; className?: string }) {
  const color = CLASS_COLORS[classId];
  const { name } = EVOLUTION_CLASSES[classId];
  return (
    <span className={`class-badge${named ? ' is-named' : ''}${className ? ` ${className}` : ''}`} style={{ '--class-color': color } as CSSProperties} role="img" aria-label={name}>
      <span className="class-badge-icon">
        <svg viewBox="0 0 20 20" aria-hidden="true">
          {PATHS[classId]}
        </svg>
      </span>
      {named && <span className="class-badge-name">{name}</span>}
    </span>
  );
}

const classByPath = new Map<string, EvolutionClassId>(
  Object.values(progressionTable.evolutions).flatMap((nodes) => nodes.flatMap((node) => node.paths.map((path) => [path.id, path.evolutionClass] as const)))
);

/** The Class an evolved form plays as; null for an unevolved hero or a curse's form. */
export function classOfPath(pathId: string | null | undefined): EvolutionClassId | null {
  return pathId ? classByPath.get(pathId) ?? null : null;
}

/** The quiet mark for an evolved hero, or nothing. */
export function PathClassGlyph({ pathId, className }: { pathId: string | null | undefined; className?: string }) {
  const classId = classOfPath(pathId);
  return classId ? <ClassBadge classId={classId} className={className} /> : null;
}
