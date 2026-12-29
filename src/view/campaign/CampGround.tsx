// The camp from above: the clearing, its tent and its fire. Everyone on it is drawn over it by where they stand.
import type { ReactNode, Ref } from 'react';
import clearing from '../../../art/campaign/clearing.png';
import tent from '../../../art/campaign/tent.png';
import { CampFire } from './CampFire';
import { FIRE, TENT } from './campYard';
import './Road.css';
import './campGround.css';

export function CampGround({ stage, onClick, children }: { stage?: Ref<HTMLDivElement>; onClick?: (e: React.MouseEvent<HTMLDivElement>) => void; children: ReactNode }) {
  return (
    <div ref={stage} className="road-stage yard-ground" onClick={onClick}>
      <img className="road-ground" src={clearing} alt="The camp: a tent and a fire in a forest clearing" draggable={false} />
      <img className="yard-tent" src={tent} alt="" draggable={false} style={{ left: `${(TENT.x - 32) / 2}%`, top: `${(TENT.y - 58) / 4}%`, zIndex: TENT.y + 100 }} />
      <span className="yard-fire" style={{ left: `${(FIRE.x - 18) / 2}%`, top: `${(FIRE.y - 20) / 4}%`, zIndex: FIRE.y + 100 }}>
        <CampFire viewBox="66 236 36 24" />
      </span>
      {children}
    </div>
  );
}
