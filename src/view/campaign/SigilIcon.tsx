import type { Sigil } from '../../run/campaignForms';
import { TypeBadge } from '../shared/TypeBadge';
import { sigilIcon } from './campaignIcons';

export const SIGIL_TIER = ['', 'I', 'II', 'III', 'IV'];

export function sigilName(sigil: Sigil): string {
  return `${sigil.type === 'Basic' ? 'Any' : sigil.type} sigil ${SIGIL_TIER[sigil.tier]}`;
}

/** The element's medallion, its tier on the corner unless the name beside it already says it. */
export function SigilIcon({ sigil, size = 32, tier = true }: { sigil: Sigil; size?: number; tier?: boolean }) {
  const art = sigilIcon(sigil.type);
  return (
    <span className="cmp-sigil-icon" style={{ width: size, height: size }}>
      {art ? <img src={art} alt="" draggable={false} /> : <TypeBadge type={sigil.type} iconOnly />}
      {tier && <span className="cmp-sigil-icon-tier">{SIGIL_TIER[sigil.tier]}</span>}
    </span>
  );
}
