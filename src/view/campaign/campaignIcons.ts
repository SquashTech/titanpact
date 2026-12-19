// The campaign's own icons: coins and the dungeon's floors, drawn as stickers like the items.

import coins from '../../../art/campaign/icons/coins.png';
import fight from '../../../art/campaign/icons/fight.png';
import rest from '../../../art/campaign/icons/rest.png';
import boss from '../../../art/campaign/icons/boss.png';

const ICONS = { coins, fight, rest, boss } as const;

export type CampaignIconId = keyof typeof ICONS;

export function campaignIcon(id: CampaignIconId): string {
  return ICONS[id];
}
