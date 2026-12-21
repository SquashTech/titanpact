// The campaign's own icons: coins, the dungeon's floors and each element's sigil, drawn as stickers like the items.

import coins from '../../../art/campaign/icons/coins.png';
import fight from '../../../art/campaign/icons/fight.png';
import rest from '../../../art/campaign/icons/rest.png';
import boss from '../../../art/campaign/icons/boss.png';
import board from '../../../art/campaign/icons/board.png';
import shrine from '../../../art/campaign/icons/shrine.png';
import eraser from '../../../art/campaign/icons/eraser.png';
import elite from '../../../art/campaign/icons/elite.png';
import essenceBox from '../../../art/campaign/icons/essenceBox.png';
import tabParty from '../../../art/campaign/icons/tabs/party.png';
import tabShop from '../../../art/campaign/icons/tabs/shop.png';
import tabItems from '../../../art/campaign/icons/tabs/items.png';
import tabCamp from '../../../art/campaign/icons/tabs/camp.png';
import tabExpeditions from '../../../art/campaign/icons/tabs/expeditions.png';
import tabSketchbook from '../../../art/campaign/icons/tabs/sketchbook.png';

import paint from '../../../art/campaign/icons/paint.png';
import candy from '../../../art/campaign/icons/candy.png';
import tabEssence from '../../../art/campaign/icons/essence/Arcane.png';

const ICONS = { coins, paint, candy, fight, rest, boss, elite, essenceBox, board, shrine, eraser, tabShop, tabParty, tabItems, tabCamp, tabExpeditions, tabSketchbook, tabEssence } as const;

export type CampaignIconId = keyof typeof ICONS;

export function campaignIcon(id: CampaignIconId): string {
  return ICONS[id];
}

const SIGILS: Record<string, string> = Object.fromEntries(
  Object.entries(import.meta.glob<string>('../../../art/campaign/icons/sigil/*.png', { eager: true, import: 'default' })).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1, -4), url])
);

const ESSENCE: Record<string, string> = Object.fromEntries(
  Object.entries(import.meta.glob<string>('../../../art/campaign/icons/essence/*.png', { eager: true, import: 'default' })).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1, -4), url])
);

/** The element's essence crystal; undefined for an element without one. */
export function essenceIcon(type: string): string | undefined {
  return ESSENCE[type];
}

/** The element's medallion; undefined for an element without one. */
export function sigilIcon(type: string): string | undefined {
  return SIGILS[type];
}
