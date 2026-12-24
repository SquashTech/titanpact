// The hallway fights, authored per Location (docs/doodles.md §2): a hallway node draws one of its
// Location's encounters for the act, by name, and the tap card shows it. A Location with none
// for the act draws two bare Doodles as before.

export interface DoodleEncounterDefinition {
  id: string;
  name: string;
  /** Null fields in any Location. */
  locationId: string | null;
  acts: readonly number[];
  /** Fields only as Act 1's first fight, and always there. */
  opener?: true;
  /** Fielded in this order, leads first, each by its Early id: the act's tier picks the body (doodleAtTier). Fewer than two are topped up with the Location's bare Doodles. */
  doodleIds: readonly string[];
}

const ALL_ACTS = [1, 2, 3, 4] as const;
/** The campaign walks the Necropolis at chapter 5's tier too. */
const THROUGH_FIVE = [1, 2, 3, 4, 5] as const;

export const doodleEncounters: Record<string, DoodleEncounterDefinition> = {
  // Every run meets Ink at once, beside a Doodle of the place.
  firstDraft:   { id: 'firstDraft',   name: 'First Draft',   locationId: null, acts: [1], opener: true, doodleIds: ['scribble'] },

  // Wild's Edge: a Basic Doodle beside a bare one of whatever element the campaign asks for.
  meadowGuard:  { id: 'meadowGuard',  name: 'Meadow Guard',  locationId: 'wildsEdge', acts: [1], doodleIds: ['gnubble'] },
  shortHorns:   { id: 'shortHorns',   name: 'Short Horns',   locationId: 'wildsEdge', acts: [1], doodleIds: ['hornlet'] },
  peckingOrder: { id: 'peckingOrder', name: 'Pecking Order', locationId: 'wildsEdge', acts: [1], doodleIds: ['pecklet'] },

  // The Molten Foundry (docs/doodles.md "The Molten Foundry slice").
  tinderPack:   { id: 'tinderPack',   name: 'Tinder Pack',   locationId: 'moltenFoundry', acts: ALL_ACTS, doodleIds: ['kindler', 'emberling'] },
  rivetedLine:  { id: 'rivetedLine',  name: 'Riveted Line',  locationId: 'moltenFoundry', acts: ALL_ACTS, doodleIds: ['rivetWarden', 'boilerpop'] },
  shortFuse:    { id: 'shortFuse',    name: 'Short Fuse',    locationId: 'moltenFoundry', acts: ALL_ACTS, doodleIds: ['boilerpop', 'boilerpop'] },
  furnaceHeart: { id: 'furnaceHeart', name: 'Furnace Heart', locationId: 'moltenFoundry', acts: ALL_ACTS, doodleIds: ['anvil', 'tinker'] },
  marginNotes:  { id: 'marginNotes',  name: 'Margin Notes',  locationId: 'moltenFoundry', acts: ALL_ACTS, doodleIds: ['scribble', 'kindler'] },
  forgeWatch:   { id: 'forgeWatch',   name: 'Forge Watch',   locationId: 'moltenFoundry', acts: ALL_ACTS, doodleIds: ['rivetWarden', 'anvil'] },

  // The Forbidden Forest (docs/doodles.md "The Forbidden Forest slice").
  greenThumb:   { id: 'greenThumb',   name: 'Green Thumb',   locationId: 'forbiddenForest', acts: ALL_ACTS, doodleIds: ['seedsower', 'sproutling'] },
  hedgeWall:    { id: 'hedgeWall',    name: 'Hedge Wall',    locationId: 'forbiddenForest', acts: ALL_ACTS, doodleIds: ['brambleback', 'lampkin'] },
  burrAndBite:  { id: 'burrAndBite',  name: 'Burr and Bite', locationId: 'forbiddenForest', acts: ALL_ACTS, doodleIds: ['burrfox', 'cubling'] },
  mothToFlame:  { id: 'mothToFlame',  name: 'Moth to Flame', locationId: 'forbiddenForest', acts: ALL_ACTS, doodleIds: ['flashbug', 'flashbug'] },
  thicket:      { id: 'thicket',      name: 'Thicket',       locationId: 'forbiddenForest', acts: ALL_ACTS, doodleIds: ['brambleback', 'burrfox'] },
  lanternPath:  { id: 'lanternPath',  name: 'Lantern Path',  locationId: 'forbiddenForest', acts: ALL_ACTS, doodleIds: ['lampkin', 'flashbug'] },
  pressedLeaves:{ id: 'pressedLeaves',name: 'Pressed Leaves',locationId: 'forbiddenForest', acts: ALL_ACTS, doodleIds: ['scribble', 'seedsower'] },

  // The Storm Coast (docs/doodles.md "The Storm Coast slice").
  squallLine:   { id: 'squallLine',   name: 'Squall Line',   locationId: 'stormCoast', acts: ALL_ACTS, doodleIds: ['raincaller', 'puddling'] },
  cracklingShore:{ id: 'cracklingShore', name: 'Crackling Shore', locationId: 'stormCoast', acts: ALL_ACTS, doodleIds: ['staticrab', 'arcling'] },
  tideLine:     { id: 'tideLine',     name: 'Tide Line',     locationId: 'stormCoast', acts: ALL_ACTS, doodleIds: ['cairnguard', 'tidekin'] },
  sandbar:      { id: 'sandbar',      name: 'Sandbar',       locationId: 'stormCoast', acts: ALL_ACTS, doodleIds: ['sandkeep', 'tidekin'] },
  rockpool:     { id: 'rockpool',     name: 'Rockpool',      locationId: 'stormCoast', acts: ALL_ACTS, doodleIds: ['cairnguard', 'staticrab'] },
  roughSeas:    { id: 'roughSeas',    name: 'Rough Seas',    locationId: 'stormCoast', acts: ALL_ACTS, doodleIds: ['raincaller', 'sandkeep'] },
  wetInk:       { id: 'wetInk',       name: 'Wet Ink',       locationId: 'stormCoast', acts: ALL_ACTS, doodleIds: ['scribble', 'raincaller'] },

  // The Blighted Shrine (docs/doodles.md "The Blighted Shrine slice").
  candlelit:    { id: 'candlelit',    name: 'Candlelit',     locationId: 'blightedShrine', acts: THROUGH_FIVE, doodleIds: ['candlewick', 'tocklet'] },
  rotAndRuin:   { id: 'rotAndRuin',   name: 'Rot and Ruin',  locationId: 'blightedShrine', acts: THROUGH_FIVE, doodleIds: ['gloomcap', 'candlewick'] },
  shrineSteps:  { id: 'shrineSteps',  name: 'Shrine Steps',  locationId: 'blightedShrine', acts: THROUGH_FIVE, doodleIds: ['gargoylet', 'hushowl'] },
  bumpInTheNight:{ id: 'bumpInTheNight', name: 'Bump in the Night', locationId: 'blightedShrine', acts: THROUGH_FIVE, doodleIds: ['peekaboo', 'whimling'] },
  reliquary:    { id: 'reliquary',    name: 'Reliquary',     locationId: 'blightedShrine', acts: THROUGH_FIVE, doodleIds: ['lockjaw', 'gloomcap'] },
  owlLight:     { id: 'owlLight',     name: 'Owl Light',     locationId: 'blightedShrine', acts: THROUGH_FIVE, doodleIds: ['hushowl', 'peekaboo'] },
  smudgedPrayer:{ id: 'smudgedPrayer',name: 'Smudged Prayer',locationId: 'blightedShrine', acts: THROUGH_FIVE, doodleIds: ['scribble', 'gloomcap'] },

  // The Necropolis (docs/doodles.md "The Necropolis slice").
  graveyardShift:{ id: 'graveyardShift', name: 'Graveyard Shift', locationId: 'necropolis', acts: THROUGH_FIVE, doodleIds: ['stopclock', 'wispling'] },
  coldComfort:  { id: 'coldComfort',  name: 'Cold Comfort',  locationId: 'necropolis', acts: THROUGH_FIVE, doodleIds: ['frostbones', 'sorrowdrop'] },
  wailAndWoe:   { id: 'wailAndWoe',   name: 'Wail and Woe',  locationId: 'necropolis', acts: THROUGH_FIVE, doodleIds: ['wailette', 'stopclock'] },
  thinIce:      { id: 'thinIce',      name: 'Thin Ice',      locationId: 'necropolis', acts: THROUGH_FIVE, doodleIds: ['shivers', 'sleetling'] },
  cryptGate:    { id: 'cryptGate',    name: 'Crypt Gate',    locationId: 'necropolis', acts: THROUGH_FIVE, doodleIds: ['frostbones', 'wailette'] },
  theWake:      { id: 'theWake',      name: 'The Wake',      locationId: 'necropolis', acts: THROUGH_FIVE, doodleIds: ['sorrowdrop', 'shivers'] },
  epitaph:      { id: 'epitaph',      name: 'Epitaph',       locationId: 'necropolis', acts: THROUGH_FIVE, doodleIds: ['scribble', 'wailette'] },

  // The Holy Sanctum (docs/doodles.md "The Holy Sanctum slice").
  vespers:      { id: 'vespers',      name: 'Vespers',       locationId: 'holySanctum', acts: THROUGH_FIVE, doodleIds: ['chimelet', 'gleamling'] },
  choirLoft:    { id: 'choirLoft',    name: 'Choir Loft',    locationId: 'holySanctum', acts: THROUGH_FIVE, doodleIds: ['hymnet', 'psalter'] },
  altarGuard:   { id: 'altarGuard',   name: 'Altar Guard',   locationId: 'holySanctum', acts: THROUGH_FIVE, doodleIds: ['haloward', 'chimelet'] },
  candlemoth:   { id: 'candlemoth',   name: 'Candlemoth',    locationId: 'holySanctum', acts: THROUGH_FIVE, doodleIds: ['mothlight', 'whimling'] },
  pilgrimage:   { id: 'pilgrimage',   name: 'Pilgrimage',    locationId: 'holySanctum', acts: THROUGH_FIVE, doodleIds: ['psalter', 'haloward'] },
  eveningPrayer:{ id: 'eveningPrayer',name: 'Evening Prayer',locationId: 'holySanctum', acts: THROUGH_FIVE, doodleIds: ['hymnet', 'mothlight'] },
  marginalia:   { id: 'marginalia',   name: 'Marginalia',    locationId: 'holySanctum', acts: THROUGH_FIVE, doodleIds: ['scribble', 'psalter'] },

  // Runepeak (docs/doodles.md "The Runepeak slice").
  runeCircle:   { id: 'runeCircle',   name: 'Rune Circle',   locationId: 'thunderAerie', acts: THROUGH_FIVE, doodleIds: ['glyphstone', 'runeling'] },
  stoneCircle:  { id: 'stoneCircle',  name: 'Stone Circle',  locationId: 'thunderAerie', acts: THROUGH_FIVE, doodleIds: ['menhir', 'glyphstone'] },
  thinAir:      { id: 'thinAir',      name: 'Thin Air',      locationId: 'thunderAerie', acts: THROUGH_FIVE, doodleIds: ['rocklet', 'arcling'] },
  alpineMeadow: { id: 'alpineMeadow', name: 'Alpine Meadow', locationId: 'thunderAerie', acts: THROUGH_FIVE, doodleIds: ['edelweiss', 'menhir'] },
  featherfall:  { id: 'featherfall',  name: 'Featherfall',   locationId: 'thunderAerie', acts: THROUGH_FIVE, doodleIds: ['runepuff', 'rocklet'] },
  highPasture:  { id: 'highPasture',  name: 'High Pasture',  locationId: 'thunderAerie', acts: THROUGH_FIVE, doodleIds: ['edelweiss', 'runepuff'] },
  scrawledRunes:{ id: 'scrawledRunes',name: 'Scrawled Runes',locationId: 'thunderAerie', acts: THROUGH_FIVE, doodleIds: ['scribble', 'rocklet'] },

  // The Clockwork Vault (docs/doodles.md "The Clockwork Vault slice").
  nightLatch:   { id: 'nightLatch',   name: 'Night Latch',   locationId: 'clockworkVault', acts: THROUGH_FIVE, doodleIds: ['lockjaw', 'keyhole'] },
  bloodLedger:  { id: 'bloodLedger',  name: 'Blood Ledger',  locationId: 'clockworkVault', acts: THROUGH_FIVE, doodleIds: ['keyhole', 'nibbit'] },
  woundTight:   { id: 'woundTight',   name: 'Wound Tight',   locationId: 'clockworkVault', acts: THROUGH_FIVE, doodleIds: ['tocklet', 'cogling'] },
  strongroom:   { id: 'strongroom',   name: 'Strongroom',    locationId: 'clockworkVault', acts: THROUGH_FIVE, doodleIds: ['lockjaw', 'tocklet'] },
  jackInTheBox: { id: 'jackInTheBox', name: 'Jack in the Box', locationId: 'clockworkVault', acts: THROUGH_FIVE, doodleIds: ['gloomspring', 'nibbit'] },
  pickpocket:   { id: 'pickpocket',   name: 'Pickpocket',    locationId: 'clockworkVault', acts: THROUGH_FIVE, doodleIds: ['nibbit', 'duskling'] },
  blottedLedger:{ id: 'blottedLedger',name: 'Blotted Ledger',locationId: 'clockworkVault', acts: THROUGH_FIVE, doodleIds: ['scribble', 'tocklet'] },

  // The Ember Savanna (docs/doodles.md "The Ember Savanna slice").
  grassfire:    { id: 'grassfire',    name: 'Grassfire',     locationId: 'emberSavanna', acts: THROUGH_FIVE, doodleIds: ['kindler', 'cackle'] },
  wallow:       { id: 'wallow',       name: 'Wallow',        locationId: 'emberSavanna', acts: THROUGH_FIVE, doodleIds: ['hornlet', 'tidekin'] },
  moundCountry: { id: 'moundCountry', name: 'Mound Country', locationId: 'emberSavanna', acts: THROUGH_FIVE, doodleIds: ['kilnmound', 'cinderhog'] },
  sentryDuty:   { id: 'sentryDuty',   name: 'Sentry Duty',   locationId: 'emberSavanna', acts: THROUGH_FIVE, doodleIds: ['flarekat', 'pecklet'] },
  tallGrass:    { id: 'tallGrass',    name: 'Tall Grass',    locationId: 'emberSavanna', acts: THROUGH_FIVE, doodleIds: ['brambleback', 'gnubble'] },
  migration:    { id: 'migration',    name: 'Migration',     locationId: 'emberSavanna', acts: THROUGH_FIVE, doodleIds: ['gnubble', 'pecklet'] },
  stampede:     { id: 'stampede',     name: 'Stampede',      locationId: 'emberSavanna', acts: THROUGH_FIVE, doodleIds: ['hornlet', 'cackle'] },
  wateringHole: { id: 'wateringHole', name: 'Watering Hole', locationId: 'emberSavanna', acts: THROUGH_FIVE, doodleIds: ['raincaller', 'seedsower'] },
  scorchedSketch:{ id: 'scorchedSketch', name: 'Scorched Sketch', locationId: 'emberSavanna', acts: THROUGH_FIVE, doodleIds: ['scribble', 'kilnmound'] },
};
