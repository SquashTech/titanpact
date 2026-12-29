import type { EnchantmentId, EquipmentDefinition } from '../../run/equipment';
import { parseEquipmentId } from '../../run/equipment';

// Item art (art/equipment), named by item id: a vector drawing (scripts/art/ui-icons.mjs) where one exists, else its own 48x48 sprite;
// the older 32x32 family sprites and their enchanted edits (art/equipment/enchanted/<enchant>/<family>)
// as the fallback; and one 24x24 gem per enchant. Tier never changes the sprite: the box carries it.

function byName(files: Record<string, string>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(files).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1, -'.png'.length), url])
  );
}

const ITEM_ART = byName(
  import.meta.glob<string>('../../../art/equipment/*.png', { eager: true, query: '?url', import: 'default' })
);
const DRAWN_ART = byName(
  import.meta.glob<string>('../../../art/equipment/*.svg', { eager: true, query: '?url', import: 'default' })
);
/** Keyed "<enchant>/<family>". */
const ENCHANTED_ART = Object.fromEntries(
  Object.entries(
    import.meta.glob<string>('../../../art/equipment/enchanted/*/*.png', { eager: true, query: '?no-inline', import: 'default' })
  ).map(([path, url]) => [path.split('/').slice(-2).join('/').slice(0, -'.png'.length), url])
);

const ENCHANT_ART = byName(
  import.meta.glob<string>('../../../art/equipment/enchants/*.png', { eager: true, query: '?url', import: 'default' })
);

/** A catalog item drawn with an older item's sprite, until it has its own. */
const BORROWED_ART: Record<string, string> = {
  wintersCrown: 'winterCrown', thornwhip: 'thornWhip', worldroot: 'worldrootStaff', seedPouch: 'seedOfSpring',
  rimeDagger: 'icicleShiv', coralSpear: 'harpoon', glacierPlate: 'glacierShield', galeBoots: 'thunderBoots',
  pebbleSling: 'sling', bedrockBuckler: 'bastionShield', rendingAxe: 'worldbreaker', juggernautPlate: 'guardianPlate',
  dawnBlade: 'sunblade', sunfireCrown: 'haloOfJudgement', haloStaff: 'sunfireStaff', umbralOrb: 'voidOrb',
  eclipseBlade: 'wraithBlade', mesmerPendulum: 'mesmerRing', focusRing: 'runeWand', ghostLantern: 'spiritLantern',
  spiritBell: 'graveBell', graveScythe: 'duskreaverScythe', wraithVeil: 'ghostRobe', kiteShield: 'towerShield',
  railCannon: 'boltCaster', coolantFlask: 'repairKit', warDrum: 'warHorn', huntersBow: 'windpiercer',
  abyssalPearl: 'maelstromOrb',
};

/** A catalog item's own sprite, else a borrowed one, else its kind's, tinted to its element where that sprite exists. */
export function equipmentArt(item: EquipmentDefinition): string | undefined {
  const { base, enchantId: parsed } = parseEquipmentId(item.id);
  const enchantId = item.look ?? parsed;
  const family = item.familyId ?? base;
  const borrowed = BORROWED_ART[item.id];
  return DRAWN_ART[item.id] ?? ITEM_ART[item.id] ?? (borrowed ? ITEM_ART[borrowed] : undefined) ?? (enchantId ? ENCHANTED_ART[`${enchantId}/${family}`] : undefined) ?? ITEM_ART[family];
}

/** True when the item's element is drawn into its sprite, so no gem is needed to say it. */
export function hasEnchantedArt(item: EquipmentDefinition): boolean {
  const { base, enchantId: parsed } = parseEquipmentId(item.id);
  const enchantId = item.look ?? parsed;
  return !!enchantId && (!!DRAWN_ART[item.id] || !!ITEM_ART[item.id] || !!BORROWED_ART[item.id] || !!ENCHANTED_ART[`${enchantId}/${item.familyId ?? base}`]);
}

export function enchantArt(enchantId: EnchantmentId): string | undefined {
  return ENCHANT_ART[enchantId];
}

/** The enchanted sprites ship as their own files (never inlined), so the preloader fetches them ahead. */
export function enchantedArtUrls(): string[] {
  return Object.values(ENCHANTED_ART);
}
