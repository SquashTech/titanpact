// The campaign's own icons: Paint, the dungeon's floors and each element's essence, drawn by scripts/art/ui-icons.mjs.

import fight from '../../../art/campaign/icons/fight.svg';
import rest from '../../../art/campaign/icons/rest.svg';
import boss from '../../../art/campaign/icons/boss.svg';
import board from '../../../art/campaign/icons/board.svg';
import elite from '../../../art/campaign/icons/elite.svg';
import pair from '../../../art/campaign/icons/pair.svg';
import essenceBox from '../../../art/campaign/icons/essenceBox.svg';
import tabParty from '../../../art/campaign/icons/tabs/party.svg';
import tabShop from '../../../art/campaign/icons/tabs/shop.svg';
import tabItems from '../../../art/campaign/icons/tabs/items.svg';
import tabCamp from '../../../art/campaign/icons/tabs/camp.svg';
import tabExpeditions from '../../../art/campaign/icons/tabs/expeditions.svg';
import tabSketchbook from '../../../art/campaign/icons/tabs/sketchbook.svg';

import paint from '../../../art/campaign/icons/paint.svg';
import candy from '../../../art/campaign/icons/candy.svg';
import tabEssence from '../../../art/campaign/icons/tabs/essence.svg';

const ICONS = { paint, candy, fight, rest, boss, elite, pair, essenceBox, board, tabShop, tabParty, tabItems, tabCamp, tabExpeditions, tabSketchbook, tabEssence } as const;

export type CampaignIconId = keyof typeof ICONS;

export function campaignIcon(id: CampaignIconId): string {
  return ICONS[id];
}

const byName = (files: Record<string, string>): Record<string, string> => Object.fromEntries(Object.entries(files).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1, -4), url]));
const TREASURE = byName(import.meta.glob<string>('../../../art/campaign/icons/treasure/*.svg', { eager: true, import: 'default' }));
const MATERIAL = byName(import.meta.glob<string>('../../../art/campaign/icons/mat/*.svg', { eager: true, import: 'default' }));

export function treasureIcon(id: string): string | undefined {
  return TREASURE[id];
}

export function materialIcon(id: string): string | undefined {
  return MATERIAL[id];
}

const ESSENCE: Record<string, string> = byName(import.meta.glob<string>('../../../art/campaign/icons/essence/*.svg', { eager: true, import: 'default' }));

/** The element's essence crystal; undefined for an element without one. */
export function essenceIcon(type: string): string | undefined {
  return ESSENCE[type];
}
