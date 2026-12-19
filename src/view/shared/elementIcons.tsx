import type { ReactNode } from 'react';

// One glyph per type, 24x24 grid, `currentColor` only, nothing finer than ~2 units. Each draws the
// domain the type's power comes from (CLAUDE.md), not a material: Iron is an anvil, Mind a profile.
// FLAME is shared with the Burn status on purpose; the Force chip's up-arrow is what says "boosted".
// Storm carries a cloud so Conduct can keep the bare bolt.

export const FLAME = (
  <path
    fillRule="evenodd"
    d="M12 1.2c.6 3.6 2.6 5.5 4.4 7.7 1.6 2 2.4 3.9 2.4 6A6.8 6.8 0 0 1 12 22.8 6.8 6.8 0 0 1 5.2 14.9c.2-2.2 1.4-3.9 2.4-5.7.3 1.4.9 2.4 1.8 3C9 8.4 10 4.6 12 1.2ZM12 12.4c1.7 1.9 2.6 3.2 2.6 4.7a2.6 2.6 0 0 1-5.2 0c0-1.5 1-2.8 2.6-4.7Z"
  />
);

export const ELEMENT_PATHS: Record<string, ReactNode> = {
  Fire: FLAME,
  // Wave crests, not a droplet (the droplet is Mana Pool's glyph).
  Water: (
    <g fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round">
      <path d="M2.4 9c1.9-2.6 3.8-2.6 5.6 0s3.8 2.6 5.6 0 3.8-2.6 5.6 0" />
      <path d="M2.4 16.2c1.9-2.6 3.8-2.6 5.6 0s3.8 2.6 5.6 0 3.8-2.6 5.6 0" />
    </g>
  ),
  // Angular shards, distinct from Freeze's radial snowflake.
  // Boulder; asymmetric so it doesn't read as the Relic Shrine's gem.
  Nature: (
    <>
      <path d="M20.8 3.2C20.8 13.2 13.6 20.4 3.6 20.4 3.6 10.4 10.8 3.2 20.8 3.2Z" />
      <path fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" d="M2 22.4 5.6 18.8" />
    </>
  ),
  Light: (
    <>
      <circle cx="12" cy="12" r="5.4" />
      <rect x="10.8" y="0.6" width="2.4" height="22.8" rx="1.2" />
      <rect x="10.8" y="0.6" width="2.4" height="22.8" rx="1.2" transform="rotate(45 12 12)" />
      <rect x="10.8" y="0.6" width="2.4" height="22.8" rx="1.2" transform="rotate(90 12 12)" />
      <rect x="10.8" y="0.6" width="2.4" height="22.8" rx="1.2" transform="rotate(135 12 12)" />
    </>
  ),
  Shadow: <path d="M14.8 2.2A10.2 10.2 0 1 0 21.6 17.4 8.2 8.2 0 0 1 14.8 2.2Z" />,
  // Orb in an orbit; the four-point spark is Intelligence and the five-point star is Passives.
  Arcane: (
    <>
      <circle cx="12" cy="12" r="4.8" />
      <ellipse
        cx="12"
        cy="12"
        rx="10.6"
        ry="4.6"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.8"
        transform="rotate(-28 12 12)"
      />
    </>
  ),
  // Head in profile.
  // Wisp: orb over two trailing tails, distinct from the Haunt ghost.
  Spirit: (
    <>
      <circle cx="12" cy="6.4" r="4.6" />
      <path d="M6 11.8h12c0 4.2-.9 7.6-2.6 10.2l-1.5-3.4-1.9 2.8-1.9-2.8-1.5 3.4C6.9 19.4 6 16 6 11.8Z" />
    </>
  ),
  // Anvil; the horn is what keeps it from reading as an hourglass.
  Steel: (
    <>
      <path d="M1.6 6.4c2.4-.9 4.6-1.4 6.6-1.4h13.2v4.6H7.8c-2.4 0-4.4-1-6.2-3.2Z" />
      <path d="M9.2 9.6h6.8c0 3.4 1.3 5.7 3.6 7.3v1.2H5.6v-1.2c2.3-1.6 3.6-3.9 3.6-7.3Z" />
      <rect x="4.4" y="18.1" width="15.2" height="3.4" rx="1.2" />
    </>
  ),
  // Cog with six teeth; eight closes the ring into a disc at badge size.
  // Paw print (the map's claw is three gashes).
  // A blank ring: the element drawn without one.
  Basic: <path fillRule="evenodd" d="M12 2.2a9.8 9.8 0 1 1 0 19.6 9.8 9.8 0 0 1 0-19.6Zm0 4.4a5.4 5.4 0 1 0 0 10.8 5.4 5.4 0 0 0 0-10.8Z" />,
  // Funerary urn (the Guardian boss node wears the horned skull).
  Ink: (
    <>
      <rect x="7.4" y="1.4" width="9.2" height="2.8" rx="1.2" />
      <path d="M9.2 4.2h5.6v.6c0 .9.6 1.4 1.5 1.8 2.8 1.5 4.5 4.3 4.5 7.7 0 5-3.7 8.5-8.8 8.5S3.2 19.3 3.2 14.3c0-3.4 1.7-6.2 4.5-7.7.9-.4 1.5-.9 1.5-1.8Z" />
    </>
  ),
};

/** Takes `currentColor`; the caller decides whether it wears the type's color or the surface's. */
export function ElementGlyph({ type, className }: { type: string; className?: string }) {
  const path = ELEMENT_PATHS[type];
  if (!path) return null;
  return (
    <svg
      className={`element-glyph${className ? ` ${className}` : ''}`}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      {path}
    </svg>
  );
}
