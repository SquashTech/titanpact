// Level-up move pools, and every hero's three Evolution paths as Classes (docs/evolution-classes.md).
// A graft's `learnableMoveIds` join the level-up pool rather than being handed over.

import type { EvolutionNode, ProgressionTable } from '../run/progression';
import type { EvolutionClassId } from '../run/evolutionClasses';
import type { TypeId } from '../engine/content';
import { heroes } from './heroes';
import { moves } from './moves';
import { spawnMoveTiers, spawnSlate } from './titanspawn';

const moveTiers: ProgressionTable['moveTiers'] = {
    // FLOOR (test/moveTiers.test.ts, movePoolFloor): after the starting kit is filtered out, every
    // pool holds MOVE_CAP more than the level curve can draw FROM EACH OFFERABLE SET — Early expires
    // when Mid opens, so the sets are Early alone (2 offers), Mid alone (2) and Mid+Late (6), and an
    // offer is spent whether it is taken or declined. The MOVE_CAP on top is the loadout: a move the
    // hero is holding is filtered out of its own pool, however it got there. In practice: 6 Early,
    // 6 Mid, 4 Late.
    // Every pool also carries OFF-TYPE entries, drawn from the commodity layer — the single-target
    // attacks and the buffs that carry no engine role. Three rules: pick on the stat the hero
    // actually attacks with, keep to the off-type colours the pool already telegraphs at Early, and
    // never pick the move an Evolution path already hands over (test/roster.test.ts) — telegraph a
    // graft with a DIFFERENT move of that type, or not at all. A move whose power or price is
    // conditional on a status needs a reliable applier of that status in the same pool.
    // --- Fire ---
    // Fire's physical column is four moves past Cinder's kit, so the Early band is Iron
    // off-type by necessity (2026-09-19, mono-Fire); Iron's guard column is Ironclad's line.
    cinderKnight: [
      'kindle',
      'moltenLash',
      'firebrand',
      'blazingRetreat',
      'volcanicSurge',
      'heavyBlow',
      'ironFist',
      'openingStrike',
      'pinDown',
      'holyStrike',
      'momentumSwing',
      'serratedSlice',
      'rendArmor',
      'metallicBlade',
      'onslaught',
      'swingingChain',
    ],
    crimson: [
      'flashpoint',
      'infuse',
      'setAlight',
      'scorch',
      'immolate',
      'firestorm',
      'inferno',
      'purify',
      'spreadingBlaze',
      'magicBolt',
      'psiBolt',
      'wisp',
      'sparkFlash',
      'backdraft',
      'radiantBeam',
      'cerebralShock',
      'solarFlare',
      'flareUp',
      'heatHaze',
    ],
    brimstone: [
      'flashpoint',
      'ember',
      'sparkFlash',
      'spreadingBlaze',
      'backdraft',
      'umbralBeam',
      'umbralWave',
      'setAlight',
      'enfeeble',
      'wisp',
      'magicBolt',
      'stokeTheFlames',
      'jolt',
      'chainLightning',
      'poltergeist',
      'thunderbolt',
      'banish',
      'flareUp',
      'heatHaze',
      'ionCascade',
      'grimHarvest',
    ],
    // Drake: Fire's physical column past its kit, then the dragon's body — Beast claws, Iron weight,
    // and one Storm and two Stone Early moves to telegraph Wyvern and Cinderscale.
    drake: [
      'stokeTheFlames',
      'claw',
      'thunderclap',
      'rockToss',
      'gravelSpray',
      'heavyBlow',
      'firebrand',
      'moltenLash',
      'gore',
      'momentumSwing',
      'rendArmor',
      'volcanicSurge',
      'swingingChain',
      'onslaught',
      'rendingLeap',
    ],
    // --- Water ---
    tidecaller: [
    'refresh','siphon', 'torrent', 'engulf', 'crest', 'deluge', 'oasis', 'tsunami', 'highTide', 'seawall', 'undertow', 'iceShard', 'psiBolt', 'glimmer', 'jolt', 'aquaSlice', 'shockBubble', 'waveShred', 'undercurrent', 'cleansingRain', 'rainfall', 'drench'],
    pincer: [
      'openingStrike',
      'aquaSlice',
      'waveShred',
      'washAway',
      'shockBubble',
      'rendArmor',
      'refresh',
      'ironFist',
      'heavyBlow',
      'serratedSlice',
      'rockToss',
      'claw',
      'mudBall',
      'oasis',
      'crest',
      'highTide',
      'seawall',
      'titanicCrush',
      'undercurrent',
      'cleansingRain', 'rainfall', 'drench',
    ],
    // Water's whole magical column, minus Tsunami (Tidebreaker's grant). Deep Chill and Jolt
    // telegraph the two grafts; Tsunami is what the mono path pays with.
    leviathan: [
      // Trimmed so a Downpour setter is likely (2026-10-08): Early 3 and Mid 4, one setter in each —
      // 1 − (1/3 × 1/2) ≈ 83% to be offered at least one. Deep Chill and Shock Bubble telegraph the grafts.
      'deepChill', 'jolt', 'rainfall',
      'rainmaker', 'drench', 'torrent', 'shockBubble',
      'maelstrom', 'highTide', 'seawall', 'thunderbolt',
    ],
    // Nautilus: Water's support and control half, with one Mind and one Shadow Early move to
    // telegraph Inkmind and Mimic.
    nautilus: [
      'lull',
      'siphon',
      'refresh',
      'tideGuard',
      'undercurrent',
      'psiBolt',
      'weaken',
      'torrent',
      'engulf',
      'deluge',
      'washAway',
      'shockBubble',
      'cleansingRain',
      'tsunami',
      'maelstrom',
      'highTide',
      'seawall', 'rainfall', 'drench',
    ],
    // --- Frost ---
    glacialWarden: [
      'rimeWind',
      'snowBlast',
      'frostArmor',
      'glaciate',
      'permafrost',
      'iceShell',
      'rimeCoat',
      'quickFreeze',
      'frigidAir',
      'absoluteZero',
      'avalanche',
      'purify',
      'siphon',
      'magicBolt',
      'jolt',
      'glimmer',
      'torrent',
      'radiantBeam',
      'frostWall',
      'solarFlare',
      'hoarfrostEdge',
      'blindingSnow',
    ],
    // Physical Frost plus physical off-type coverage. The magical half of the slate (Snow Blast,
    // Glaciate, Frigid Air, Quick Freeze, Avalanche, Absolute Zero) belongs to Flurry, who swings
    // with Intelligence; Permafrost stays because a Freeze rider costs nothing off a 40 Int. Frost
    // authors only two physical Mid and two physical Late, so the rest is deliberately off-type —
    // the FLOOR is worth more than tidiness, and Stone/Iron reach what Frost is resisted by.
    rime: [
      'secondWind',
      'icicleThrust', 'coldSnap', 'permafrost', 'iceShell', 'rimeCoat', 'rubbleRush', 'serratedSlice', 'spireClaw',
      'iceShatter', 'frostWall', 'titanicCrush', 'swingingChain',
      'claw', 'frostArmor', 'rockToss', 'undertow', 'thunderclap', 'heavyBlow',
      'hoarfrostEdge',
      'blindingSnow',
    ],
    cube: [
    'pinDown','icicleThrust', 'coldSnap', 'deepChill', 'permafrost', 'rimeCoat', 'rockToss', 'openingStrike', 'ironFist', 'frostWall', 'cogBop', 'snowball', 'heavyBlow', 'iceShatter', 'rubbleRush', 'momentumSwing', 'serratedSlice', 'titanicCrush', 'hoarfrostEdge'],
    // --- Storm ---
    stormRanger: [
      'takeAim',
      'stormArrow',
      'ironArrow',
      'thunderclap',
      'pinningShot',
      'stormpiercer',
      'stormLash',
      'tailwind',
      'overcharge',
      'heavyBlow',
      'charge',
      'ionize',
      'fadeStrike',
      'iceShard',
      'stormSurge',
      'rockToss',
      'faultLine',
      'cutthroat',
      'bodyCrush',
      'duskBlade',
      'staticCharge',
      'rideTheLightning',
    ],
    // The mixed pool: Storm's physical column (Thunderclap 45 -> Storm Lash 55 + Conduct ->
    // Overcharge 80, free once both foes are marked) alongside the magical one, because 70/70
    // means picking whichever of the target's Defense and Wisdom is lower. Ten, not eight —
    // two columns need the room.
    tempest: [
      'charge',
      'thunderclap',
      'zap',
      'stormLash',
      'ionize',
      'electricBurst',
      'overcharge',
      'thunderbolt',
      'stormSurge',
      'ionicZap',
      'magicBolt',
      'ironFist',
      'undertow',
      'chainLightning',
      'shockSlice',
      'tailwind',
      'staticCharge',
      'stunningBolt',
      'ionCascade',
    ],
    // Skyshear: the magical column entire, with Arcane, Light and Frost as the off-type — a caster's
    // colours, none of it on Rimewing's or Sunward's line.
    skyshear: [
      'charge',
      'zap',
      'risingStatic',
      'magicBolt',
      'blind',
      'focus',
      'snowBlast',
      'arcFlash',
      'ionize',
      'stunningBolt',
      'electricBurst',
      'arcPulse',
      'blindingSnow',
      'ionicZap',
      'thunderbolt',
      'ionCascade',
      'twinCast',
    ],
    // --- Stone ---
    crag: [
      'secondWind',
      'faultLine',
      'rubbleRush',
      'retribution',
      'boulderSlam',
      'provoke',
      'weaken',
      'bodyCrush',
      'heavyBlow',
      'iceShard',
      'claw',
      'mudBall',
      'bodyBlow',
      'bastion',
      'spireClaw',
      'stoneheart',
      'rampart',
      'eviscerate',
      'gravelSpray', 'digIn', 'tectonicSlam',
    ],
    sentinel: [
      'fortify',
      'bodyBlow',
      'retribution',
      'boulderSlam',
      'stoneheart',
      'toughenUp',
      'faultLine',
      'openingStrike',
      'holyStrike',
      'rockToss',
      'iceShard',
      'rubbleRush',
      'spireClaw',
      'titanicCrush',
      'rampart',
      'deityBlade',
      'gravelSpray',
      'bodyguard',
      'hallow',
      'sunlance', 'digIn', 'tectonicSlam',
    ],
    // Both of Stone's columns, since the line swings both. Ember, Singe and Magic Bolt telegraph
    // the grafts; Titanic Crush is Quakebringer's grant, so it is not here.
    slate: [
      'rockToss',
      'focus', 'mudBall', 'gravelSpray', 'ember', 'singe', 'magicBolt',
      'faultLine',  'rubbleRush', 'spireClaw', 'bodyBlow', 'retribution',
      'landslide', 'boulderSlam', 'stoneheart', 'bodyCrush', 'digIn', 'tectonicSlam',
    ],
    // --- Nature ---
    wildOracle: [
      'prayer',
      'toxicSpores',
      'vineLash',
      'blight',
      'corrode',
      'magicGrowth',
      'miasma',
      'forceOfNature',
      'wildBloom',
      'animalSpirit',
      'glimmer',
      'jolt',
      'siphon',
      'tremor',
      'vengeance',
      'rockfall',
      'overgrowth',
      'sow',
      'rootbind',
      'leech',
      'greenwood',
    ],
    mordax: [
      'ivySpike',
      'thornWhip',
      'leafSlice',
      'branchSlam',
      'overgrowth',
      'toxicSpores',
      'weaken',
      'lacerate',
      'ironFist',
      'venomBite',
      'mudBall',
      'thunderclap',
      'blight',
      'thrash',
      'bodyBlow',
      'bodyCrush',
      'apexPredator',
      'sow',
      'rootbind',
      'verdantLash',
    ],
    hollowbark: [
      'secondWind',
      'vineLash',
      'blight',
      'leafSlice',
      'thornWhip',
      'branchSlam',
      'regrowth',
      'weaken',
      'stoneheart',
      'rockToss',
      'phantomStrike',
      'mudBall',
      'iceShard',
      'magicGrowth',
      'spookySlice',
      'rubbleRush',
      'overgrowth',
      'wailingFlight',
      'sow',
      'verdantLash',
    ],
    // Tixwick: Nature's blades, then the Bleed column the mantis cuts for — Shadow knives, Beast
    // claws, and Lacerate as the reliable opener Maul and Eviscerate need.
    tixwick: [
      'hone',
      'pinDown',
      'ivySpike',
      'vineLash',
      'claw',
      'hamstring',
      'fadeStrike',
      'backstab',
      'sharpen',
      'thornWhip',
      'leafSlice',
      'lacerate',
      'maul',
      'shadowSlice',
      'rend',
      'cutthroat',
      'duskBlade',
      'eviscerate',
      'thousandCuts',
      'rendingLeap',
    ],
    // --- Light ---
    dawnwarden: [
      'prayer',
      'purify',
      'radiantBeam',
      'blind',
      'bless',
      'vigil',
      'consecrate',
      'benediction',
      'smite',
      'radiance',
      'blindingFlash',
      'solarFlare',
      'divineGrace',
      'judgment',
      'exalt',
      'psiBolt',
      'magicBolt',
      'regrowth',
      'jolt',
      'corrode',
      'hallow',
      'dawnlight',
    ],
    aegis: [
      'prayer',
    'secondWind','holySlice', 'blind', 'purify', 'bless', 'vigil', 'exalt', 'consecrate', 'benediction', 'divineGrace', 'reinforce', 'pistonPunch', 'vineLash', 'toughenUp', 'rockToss', 'radiantBeam', 'radiance', 'smite', 'solarFlare', 'judgment', 'hallow', 'sunlance', 'bodyguard'],
    // Light's magical attacks and the Daze riders, minus Solar Flare (Sunborne's grant). Jolt and
    // Stunning Bolt telegraph Storm, Wisp telegraphs Spirit; Thunderbolt is the Late off-type.
    empyrean: [
      'blind',
      'bless', 'purify', 'vigil', 'jolt', 'wisp', 'magicBolt',
      'radiantBeam', 'smite', 'blindingFlash', 'radiance', 'benediction', 'stunningBolt',
      'judgment', 'exalt', 'divineGrace', 'thunderbolt',
    ],
    // --- Shadow ---
    // Widow (mono-Shadow since 2026-09-19): the knife column, with the Beast it was born beside
    // kept as off-type telegraph — Venom Bite, Pounce, Howl, the two Bleed riders and Rending
    // Leap. Carapace's line is the mauler's half of the slate, so none of it sits here.
    widow: [
      'hone',
      'lieInWait',
      'hamstring',
      'fadeStrike',
      'phantomStrike',
      'weaken',
      'pounce',
      'howl',
      'knifeFan',
      'cutthroat',
      'rend',
      'shadowSlice',
      'smokeBomb',
      'shadowstrike',
      'lacerate',
      'toxicFangs',
      'duskBlade',
      'shadowForm',
      'rendingLeap',
      'shadowsweep',
    ],
    marrow: [
    'purify','lieInWait', 'umbralBeam', 'umbralWave', 'poltergeist', 'enfeeble', 'torment', 'soulRend', 'wisp', 'jolt', 'siphon', 'deepChill', 'flicker', 'electricBurst', 'lastRites', 'ionicZap', 'maelstrom', 'grimHarvest', 'stunningBolt', 'seance'],
    // Claw is long-standing off-type coverage; Umbra Bolt is the in-type fix — Shadow has a whole
    // magical column and Nightshade's 65 Intelligence could reach none of it.
    nightshade: [
      'hone',
    'weaken','fadeStrike', 'shadowstrike', 'cutthroat', 'shadowSlice', 'rend', 'duskBlade', 'shadowForm', 'thousandCuts', 'claw', 'umbraBolt', 'vineLash', 'ivySpike', 'iceShard', 'enfeeble', 'leafSlice', 'iceShatter', 'hamstring', 'smokeBomb', 'rendingLeap'],
    // --- Arcane ---
    runescribe: [
      'barrier',
      'infuse',
      'manaFont',
      'study',
      'arcaneBlast',
      'overload',
      'magicCloak',
      'singularity',
      'cataclysm',
      'conjuredSword',
      'manaTap',
      'backfire',
      'psiBolt',
      'jolt',
      'siphon',
      'empower',
      'conduit',
      'resonantBolt',
      'twinCast',
    ],
    zenith: [
      'batteryPack',
      'barrier',
      'infuse','conduit', 'fontOfPower', 'arcaneOverflow', 'empower', 'cataclysm', 'focus', 'arcPulse', 'magicCloak', 'glimmer', 'psiBolt', 'manaTap', 'splash', 'arcaneBlast', 'overload', 'study', 'wickedFear',
      'resonantBolt',
      'twinCast',
    ],
    // The support half of Arcane plus the two nukes a partner will want poured into. Bless, Lull
    // and Wisp are the off-type support colours; Stasis telegraphs the Mind graft alongside Lull.
    pixie: [
      'magicBolt',
      'manaFont', 'focus', 'barrier', 'manaTap', 'bless', 'lull', 'wisp',
      'empower', 'arcPulse', 'study', 'magicCloak', 'overload', 'stasis',
      'conduit', 'arcaneOverflow', 'fontOfPower', 'twinCast', 'cataclysm',
    ],
    // --- Mind ---
    // Psyshock and Psionic Wave are the mid/late damage the pool had none of, and both shred
    // Wisdom, so they double as Entanglement fuel. Phantom Strike and Cog Bop are deliberate
    // OFF-TYPE coverage: no STAB, no Evolution needed, and the only two things a base Reverie
    // can point its 53 Attack at. Lull leaves — the one debuff that feeds nothing.
    mindweaver: [
      'barrier',
      'brainWard',
      'psychicBlow',
      'enervate',
      'psyshock',
      'stasis',
      'mentalFortress',
      'disorient',
      'psionicWave',
      'mindShatter',
      'breakWill',
      'brainFlay',
      'phantomStrike',
      'cogBop',
      'backfire',
      'glimmer',
      'lull',
      'cerebralShock',
      'distort',
      'hindsight',
    ],
    // Mono-Mind since 2026-09-05, so the pool follows the primary type. Weaken stays as the one
    // Shadow keepsake (off-type coverage, and the cheapest debuff in the game); the rest of the
    // Shadow line is what Voidcaller grafts back.
    lucius: [
      'mentalFortress',
      'lull',
      'brainWard',
      'weaken',
      'psychicBlow',
      'psyshock',
      'stasis',
      'cerebralShock',
      'disorient',
      'psionicWave',
      'breakWill',
      'mindShatter',
      'magicBolt',
      'wisp',
      'enervate',
      'psiPulse',
      'arcaneBlast',
      'brainFlay',
      'wickedFear',
      'hindsight',
      'mindLeech',
      'twinCast',
    ],
    trance: [
      'enervate',
      'brainWard',
      'psyshock',
      'stasis',
      'disorient',
      'psionicWave',
      'breakWill',
      'brainFlay',
      'dopamine',
      'magicBolt',
      'wisp',
      'deepChill',
      'siphon',
      'psychicBlow',
      'cerebralShock',
      'mindShatter',
      'distort',
      'psiPulse',
      'hindsight',
      'mindLeech',
    ],
    // --- Spirit ---
    revenant: [
      'unbound',
      'secondWind',
      'spite',
      'soulRend',
      'poltergeist',
      'soulOffering',
      'vengeance',
      'flicker',
      'banish',
      'lastRites',
      'ascendant',
      'psiBolt',
      'siphon',
      'deepChill',
      'stasis',
      'breakWill',
      'soulfire',
      'willOWisp',
      'hindsight',
      'unquiet',
      'seance',
    ],
    sorrow: [
      'hone',
    'secondWind','lieInWait', 'backstab', 'fadeStrike', 'spookySlice', 'cutthroat', 'rend', 'soulOffering', 'wailingFlight', 'duskBlade', 'thousandCuts', 'iceShard', 'undertow', 'frostArmor', 'coldSnap', 'aquaSlice', 'ascendant', 'soulfire', 'hamstring'],
    // The magical line and the HP-priced cards a 230-HP body can afford. Provoke and Bodyguard are
    // the tank's off-type verbs; Fortify and Lie in Wait telegraph the grafts.
    dread: [
      'secondWind',
      'wisp', 'soulfire', 'provoke', 'fortify', 'lieInWait',
      'soulRend', 'poltergeist', 'soulOffering', 'vengeance', 'bodyguard',
      'banish', 'seance', 'lastRites', 'ascendant',
    ],
    // --- Iron ---
    ironWarden: [
      'repairKit',
    'openingStrike','pinDown', 'ironSkin', 'rendArmor', 'livingWall', 'juggernaut', 'rockToss', 'bodyBlow', 'reinforce', 'bastion', 'holyStrike', 'claw', 'metallicBlade', 'heavyBlow', 'momentumSwing', 'onslaught', 'swingingChain', 'stoneheart', 'shieldBash', 'bodyguard'],
    valor: [
      'provoke',
      'openingStrike',
      'heavyBlow',
      'momentumSwing',
      'serratedSlice',
      'reinforce',
      'swingingChain',
      'metallicBlade',
      'juggernaut',
      'undertow',
      'rockToss',
      'pinDown',
      'fortify',
      'ironSkin',
      'rendArmor',
      'bastion',
      'onslaught',
      'deityBlade',
      'shieldBash',
      'parry',
    ],
    gallant: [
      'ironArrow',
      'ironFist',
      'momentumSwing',
      'serratedSlice',
      'metallicBlade',
      'onslaught',
      'rendArmor',
      'swingingChain',
      'holyStrike',
      'thunderclap',
      'sharpen',
      'openingStrike',
      'ironSkin',
      'shrapnel',
      'reinforce',
      'shockSlice',
      'juggernaut',
      'packLeader',
      'parry',
    ],
    // Scallywag (Iron since 2026-09-19, a bundle hero): the cutlass column, with the dirty-fighting
    // Shadow it always carried and Stone for the cannonballs. No Storm here — Stormrunner's line
    // is the whole of it.
    scallywag: [
      'hone',
      'ironArrow',
      'sharpen',
      'ironFist',
      'openingStrike',
      'fadeStrike',
      'backstab',
      'rockToss',
      'momentumSwing',
      'metallicBlade',
      'rendArmor',
      'serratedSlice',
      'parry',
      'cutthroat',
      'shadowSlice',
      'swingingChain',
      'onslaught',
      'juggernaut',
      'boulderSlam',
      'duskBlade',
    ],
    // --- Mech ---
    forgewright: [
      'batteryPack',
      'repairKit',
      'rocketPod',
    'sparkPlug','backfire', 'malfunction', 'meltdown', 'salvage', 'juryRig', 'cogBop', 'overclock', 'reinforce', 'undertow', 'singe', 'ironFist', 'rockToss', 'cogSlam', 'whirlingBlades', 'jackpot', 'overdrive', 'perfectCreation', 'steamVent', 'patchUp', 'shockCoil', 'salvo'],
    steamColossus: [
      'repairKit',
      'rocketPod',
      'sharpen',
      'pistonPunch',
      'cogSlam',
      'whirlingBlades',
      'jackpot',
      'overdrive',
      'perfectCreation',
      'onslaught',
      'thunderclap',
      'rockToss',
      'ironFist',
      'openingStrike',
      'serratedSlice',
      'momentumSwing',
      'rendArmor',
      'salvage',
      'steamVent',
      'sparkPlug',
      'shockCoil',
      'salvo',
      'shieldBash',
    ],
    // Mech's physical column and the Iron heavies a 110-Attack body wants. Pounce telegraphs the
    // Beast graft, Rock Toss the Stone one; Gore is Primal's grant, so it is not here.
    rex: [
      'rocketPod',
      'sparkPlug',
      'pistonPunch', 'cogBop', 'pounce', 'rockToss', 'heavyBlow', 'ironFist',
      'whirlingBlades', 'cogSlam', 'shockCoil', 'juryRig', 'patchUp', 'momentumSwing', 'kickstart',
      'jackpot', 'salvo', 'overdrive', 'onslaught',
    ],
    // Patch: the repair column and Mech's two marks (Jumper Cable in the kit, Short Circuit here),
    // with Light, Water and Arcane support as the off-type. Beacon's and Coolant's lines are the heal
    // columns proper, so they are not here.
    patch: [
      'prayer',
      'batteryPack',
      'repairKit',
      'backfire',
      'overclock',
      'purify',
      'mend',
      'refresh',
      'manaFont',
      'patchUp',
      'salvage',
      'juryRig',
      'shortCircuit',
      'radiantBeam',
      'overdrive',
      'perfectCreation',
      'conduit',
      'exalt',
    ],
    // --- Beast ---
    packAlpha: [
      'prowl',
      'pounce',
      'lacerate',
      'maul',
      'toxicFangs',
      'thrash',
      'packHunt',
      'eviscerate',
      'apexPredator',
      'packLeader',
      'fadeStrike',
      'singe',
      'provoke',
      'vineLash',
      'duskBlade',
      'venomBite',
      'gore',
      'bloodTrail',
      'rendingLeap', 'gash', 'bloodFrenzy',
    ],
    // Ursa: the heavy half of the slate — Gore, Rampage, Thrash, Eviscerate — with Stone's guard
    // column as the off-type (Provoke in the kit telegraphs it; Stoneheart is the payoff).
    ursa: [
      'provoke',
      'howl',
      'pounce',
      'venomBite',
      'rockToss',
      'heavyBlow',
      'gore',
      'rampage',
      'maul',
      'lacerate',
      'thrash',
      'bloodTrail',
      'spireClaw',
      'eviscerate',
      'apexPredator',
      'rendingLeap',
      'packLeader',
      'stoneheart', 'gash', 'bloodFrenzy',
    ],
    coil: [
      'primalRoar',
      'animalSpirit',
      'psyshock',
      'wickedFear',
      'dopamine',
      'enervate',
      'disorient',
      'psionicWave',
      'breakWill',
      'packLeader',
      'umbraBolt',
      'wisp',
      'brainWard',
      'toxicSpores',
      'cerebralShock',
      'psychicBlow',
      'mentalFortress',
      'distort',
      'rootbind',
      'mindLeech',
      'leech', 'gash', 'bloodFrenzy',
    ],
    // Vex: Beast's Bleed column, with the Shadow it will turn into as the off-type — Fade Strike,
    // Backstab and Cutthroat, none of them on Vampyr's line.
    vex: [
      'lieInWait',
      'venomBite',
      'pounce',
      'prowl',
      'fadeStrike',
      'backstab',
      'lacerate',
      'bloodTrail',
      'maul',
      'toxicFangs',
      'gore',
      'cutthroat',
      'packHunt',
      'rendingLeap',
      'eviscerate',
      'apexPredator',
      'packLeader', 'claw', 'bloodFrenzy',
    ],
    // --- Starfall ---
    // Drift: Mind's magical column, with Water's clouding as the off-type. Mind Leech is Stinger's grant.
    drift: [
      'brainWard',
      'enervate', 'distort', 'dopamine', 'refresh', 'inkCloud',
      'psyshock', 'cerebralShock', 'stasis', 'hindsight', 'disorient', 'mentalFortress',
      'psionicWave', 'mindShatter', 'brainFlay', 'breakWill',
    ],
    // Igloo: Frost's walls and the Iron plate that props them up. Frost Wall is Glacier's grant.
    rimehold: [
      'mudBall',
      'deepChill', 'rimeCoat', 'hoarfrostEdge', 'snowBlast', 'pinDown', 'fortify',
      'icicleThrust', 'coldSnap', 'permafrost', 'glaciate', 'blindingSnow', 'reinforce',
      'iceShatter', 'avalanche', 'snowball', 'absoluteZero', 'frostArmor',
    ],
    // Carillon: Light's physical column and its guard. Consecrate is Great Bell's grant.
    carillon: [
      'radiantBlow',
      'vigil', 'purify', 'mend', 'blind', 'hallow', 'provoke', 'fortify', 'secondWind',
      'holySlice', 'sunlance', 'smite', 'radiance', 'benediction', 'shieldBash',
      'deityBlade', 'judgment', 'exalt', 'divineGrace',
    ],
    // Hart: Light's heal column, with Nature's growth as the off-type. Blinding Flash is White Hart's grant.
    hart: [
      'prayer',
      'fullBloom',
      'hallow',
      'purify', 'bless', 'blind', 'vigil', 'refresh', 'regrowth',
      'dawnlight',
      'benediction', 'radiantBeam', 'radiance', 'consecrate', 'smite', 'wildBloom',
      'divineGrace', 'exalt', 'solarFlare', 'forceOfNature',
    ],
    // Ashwing: Fire's magical column with Light's and Water's mending beside it. Immolate is Firebird's grant.
    ashwing: [
      'prayer',
      'flashpoint',
      'setAlight',
      'sparkFlash', 'flareUp', 'stokeTheFlames', 'vigil', 'purify', 'refresh',
      'scorch', 'spreadingBlaze', 'heatHaze', 'backdraft', 'benediction', 'cleansingRain',
      'inferno', 'firestorm', 'divineGrace', 'highTide',
    ],
    // Kappa: Water's physical column and the Iron and Beast brawling around it. Oasis is Deep Pool's grant.
    kappa: [
      'claw',
      'siphon', 'tideGuard', 'heavyBlow', 'ironFist', 'rockToss', 'sharpen',
      'aquaSlice', 'engulf', 'lacerate', 'maul', 'momentumSwing', 'rendArmor',
      'waveShred', 'onslaught', 'eviscerate', 'rendingLeap', 'juggernaut', 'rainfall', 'drench',
    ],
    // Tusk: Frost's physical column with Iron's weight behind it. Snowball is Ice Age's grant.
    tusk: [
      'heavyBlow',
      'frostArmor', 'rimeCoat', 'pinDown', 'ironFist', 'sharpen', 'openingStrike',
      'icicleThrust', 'coldSnap', 'iceShell', 'momentumSwing', 'rendArmor', 'permafrost',
      'iceShatter', 'onslaught', 'swingingChain', 'frostWall', 'juggernaut',
    ],
    // Motley: Mind's debuffs and Light's blinding as the off-type. Psychic Blow is Harlequin's grant.
    motley: [
      'dopamine',
      'enervate', 'distort', 'brainWard', 'blind',
      'psyshock', 'wickedFear', 'cerebralShock', 'disorient', 'hindsight', 'mentalFortress',
      'psionicWave', 'brainFlay', 'breakWill', 'mindShatter',
    ],
    // Scrawl: Arcane's magical column, with Shadow's weakening as the off-type. Twin Cast is Magnum Opus's grant.
    folio: [
      'manaTap',
      'barrier', 'resonantBolt', 'manaFont', 'infuse', 'weaken',
      'arcaneBlast', 'arcPulse', 'overload', 'study', 'magicCloak',
      'singularity', 'cataclysm', 'arcaneOverflow', 'conduit',
    ],
    // Ronin: Iron's physical column, with Shadow's first strike and Spirit's flight as the off-types. Onslaught is Kensei's grant.
    ronin: [
      'heavyBlow',
      'hone',
      'ironArrow',
      'ironFist', 'openingStrike', 'pinDown', 'fortify', 'ironSkin',
      'shrapnel',
      'serratedSlice', 'rendArmor', 'momentumSwing', 'parry', 'shadowstrike',
      'juggernaut', 'swingingChain', 'wailingFlight',
    ],
    // Kong: Beast's physical column, with Stone's brace as the off-type. Pack Leader is Silverback's grant.
    kong: [
      'ivySpike',
      'pounce', 'venomBite', 'prowl', 'mudBall', 'toughenUp', 'heavyBlow',
      'gore', 'rampage', 'thrash', 'packHunt', 'lacerate', 'maul', 'bloodTrail',
      'apexPredator', 'eviscerate', 'rendingLeap', 'titanicCrush', 'boulderSlam', 'gash', 'bloodFrenzy',
    ],
    // Morel: Nature's Poison column and Mind's dulling as the off-type. Wild Bloom is Toadstool's grant.
    morel: [
      'fullBloom',
      'umbraBolt',
      'weaken', 'regrowth', 'sow', 'lull', 'inkCloud', 'enervate',
      'blight', 'corrode', 'rootbind', 'magicGrowth', 'disorient', 'mindLeech',
      'miasma', 'forceOfNature', 'leech', 'breakWill', 'brainFlay',
    ],
    // Scree: Stone's guard column, the Defense swings, and Iron's pins. Rampart is Tor's grant.
    scree: [
      'fortify',
      'rockToss', 'toughenUp', 'mudBall', 'gravelSpray', 'openingStrike', 'pinDown',
      'spireClaw', 'bastion', 'retribution', 'bodyguard', 'faultLine', 'reinforce',
      'bodyCrush', 'stoneheart', 'boulderSlam', 'landslide', 'digIn', 'tectonicSlam',
    ],
    // Aurum: Light's physical column and Iron's weight behind it. Deity Blade is Sunlord's grant.
    aurum: [
      'claw',
      'hallow', 'vigil', 'purify', 'pounce', 'heavyBlow', 'openingStrike', 'sharpen',
      'holySlice', 'sunlance', 'consecrate', 'benediction', 'gore', 'serratedSlice', 'momentumSwing',
      'onslaught', 'apexPredator', 'juggernaut', 'divineGrace', 'exalt',
    ],
    // Jinx: Shadow's knives, with the cat's pounce and Iron's pins as the off-types. Shadowstrike is Black Cat's grant.
    jinx: [
      'hone',
      'pinDown',
      'hamstring', 'backstab', 'openingStrike', 'claw', 'pounce',
      'shadowSlice', 'cutthroat', 'rend', 'smokeBomb', 'lacerate', 'rendArmor', 'maul',
      'duskBlade', 'thousandCuts', 'shadowForm', 'rendingLeap', 'eviscerate',
      'shadowsweep',
    ],
    // Kitsu: Spirit's magical column, with Arcane's bolts as the off-type. Banish is Ninetails' grant.
    kitsu: [
      'flashpoint',
      'unbound',
      'ember', 'soulfire', 'secondWind', 'spite', 'magicBolt', 'focus',
      'soulRend', 'poltergeist', 'flicker', 'vengeance', 'soulOffering', 'arcPulse', 'arcaneBlast',
      'unquiet',
      'seance', 'lastRites', 'ascendant', 'twinCast', 'cataclysm',
      'requiem',
    ],
    // Tinder: Fire's magical Burn column, with Spirit's and Storm's quick casts as the off-types. Firestorm is Headliner's grant.
    tinder: [
      'flashpoint',
      'sparkFlash',
      'setAlight', 'flareUp', 'zap', 'unbound', 'wisp', 'spite',
      'scorch', 'spreadingBlaze', 'heatHaze', 'backdraft', 'immolate', 'flicker', 'stunningBolt',
      'inferno', 'ionicZap', 'banish',
    ],
    // Kiln: Fire's physical wall, with Nature's and Steel's guards beside it. Rampart and Onslaught are its Evolutions'.
    kiln: [
      'kindle', 'setAlight', 'ironSkin', 'toughenUp', 'rockToss', 'heavyBlow', 'digIn',
      'firebrand', 'moltenLash', 'blazingRetreat', 'bastion', 'bodyguard', 'shieldBash', 'bodyBlow', 'livingWall',
      'volcanicSurge', 'boulderSlam', 'juggernaut',
    ],
    // Kettle: Fire's one healer, borrowing Light's and Nature's mending. Vigil, Heat Haze and Wild Bloom are its Evolutions'.
    kettle: [
      'mend', 'hallow', 'dawnlight', 'stokeTheFlames', 'setAlight', 'consecrate', 'purify', 'regrowth',
      'fullBloom', 'washAway', 'scorch', 'flashpoint', 'benediction', 'cleansingRain',
      'divineGrace', 'overgrowth', 'inferno',
    ],
    // Flicker: Fire's physical striker, with Nature's claws and Shadow's knives. Rampage, Blazing Retreat and Shadowstrike are its Evolutions'.
    flicker: [
      'claw', 'pounce', 'prowl', 'hamstring', 'fadeStrike', 'gash',
      'moltenLash', 'firebrand', 'lacerate', 'leafSlice', 'cutthroat', 'bloodTrail', 'scaleRake',
      'volcanicSurge', 'eviscerate', 'rendingLeap', 'duskBlade',
    ],
    // Selkie: Water's mending column, with Light's and Nature's healing beside it. High Tide is Tidewife's grant.
    selkie: [
      'prayer',
      'fullBloom',
      'regrowth',
      'tideGuard', 'inkCloud', 'siphon', 'mend', 'purify', 'vigil',
      'oasis', 'washAway', 'cleansingRain', 'crest', 'engulf', 'benediction', 'wildBloom',
      'seawall', 'tsunami', 'divineGrace', 'overgrowth', 'rainfall', 'drench',
    ],
    // Hush: Frost's magical Freeze column, with Arcane's bolts and Light's glare as the off-types. Absolute Zero is Tundra Hunter's grant.
    hush: [
      'rimeWind',
      'snowBlast', 'hoarfrostEdge', 'rimeCoat', 'focus', 'manaTap', 'glimmer',
      'glaciate', 'quickFreeze', 'permafrost', 'blindingSnow', 'frigidAir', 'arcaneBlast', 'radiantBeam',
      'avalanche', 'cataclysm', 'solarFlare', 'twinCast', 'magicBolt',
    ],
    // Lotus: Nature's magical column, with Arcane's and Light's nukes as the off-types. Force of Nature is Thousand Petals' grant.
    lotus: [
      'fullBloom',
      'psiBolt',
      'sow', 'toxicSpores', 'focus', 'magicBolt', 'glimmer', 'bless',
      'corrode', 'blight', 'magicGrowth', 'wildBloom', 'rootbind', 'radiantBeam', 'arcaneBlast',
      'leech', 'miasma', 'overgrowth', 'solarFlare', 'cataclysm',
      'greenwood',
    ],
    // Sprig: Nature's starter caster, growing and poisoning, with Light's glare as the off-type. Wild Bloom, Thrash and Blinding Flash are its Evolutions'.
    sprig: [
      'sow', 'toxicSpores', 'focus', 'glimmer', 'bless', 'fullBloom',
      'corrode', 'blight', 'magicGrowth', 'rootbind', 'leech', 'radiantBeam',
      'miasma', 'overgrowth', 'solarFlare', 'greenwood',
    ],
    // Nimbus: Storm's magical column, with Water's rain as the off-type. Ionic Zap is Anvilhead's grant.
    nimbus: [
      'charge',
      'risingStatic', 'staticCharge', 'zap', 'tideGuard', 'splash', 'undercurrent',
      'arcFlash',
      'chainLightning', 'stunningBolt', 'ionize', 'electricBurst', 'shockBubble', 'cleansingRain', 'torrent',
      'thunderbolt', 'ionCascade', 'tsunami', 'highTide',
    ],
    // Kite: Storm's marks and tailwinds, with the Beast howl, Water's ink and the Frost and Mind guards beside them. Chain Lightning is Highflyer's grant.
    kite: [
      'batteryPack',
      'zap',
      'toxicSpores', 'charge', 'howl', 'refresh', 'inkCloud', 'brainWard',
      'tailwind', 'ionize', 'stunningBolt', 'blindingSnow', 'electricBurst', 'mentalFortress',
      'stormSurge', 'thunderbolt', 'ionCascade', 'ionicZap',
    ],
    // Raiju: Storm's physical column and every pivot on the table, with Iron's and Shadow's quick blades. Shock Slice is Kaminari's grant.
    raiju: [
      'prowl',
      'openingStrike', 'hamstring', 'sharpen', 'mudBall', 'heavyBlow',
      'rideTheLightning', 'stormLash', 'tailwind', 'livingWall', 'rendArmor', 'shadowstrike',
      'skyfall', 'overcharge', 'stormSurge', 'juggernaut',
    ],
    // Dune: Stone's physical column, with Iron's pins and weight, and Thunderclap — the one Storm
    // move a Stone hero can learn, Stone's answer to Iron. Body Crush is Worldworm's grant.
    dune: [
      'toughenUp',
      'mudBall', 'gravelSpray', 'openingStrike', 'pinDown', 'fortify', 'heavyBlow', 'thunderclap',
      'faultLine',  'spireClaw', 'rendArmor', 'momentumSwing', 'retribution',
      'boulderSlam', 'titanicCrush', 'stoneheart', 'swingingChain', 'digIn', 'tectonicSlam',
    ],
    // Cairn: Stone's guard column, Light's mending beside it, and Stone's magical spread. Body Blow is Menhir's grant.
    cairn: [
      'tideGuard',
      'mudBall', 'provoke', 'vigil', 'mend', 'purify',
      'bastion', 'bodyguard', 'rockfall', 'benediction', 'consecrate',
      'rampart', 'landslide', 'divineGrace', 'digIn', ],
    // Murk: Shadow's physical column with Stone's mud and Nature's moss as the off-types. Shadowstrike is Lurker's grant.
    murk: [
      'hone',
      'toughenUp',
      'fadeStrike', 'backstab', 'mudBall', 'vineLash', 'pinDown',
      'knifeFan',
      'shadowSlice', 'rend', 'smokeBomb', 'rubbleRush', 'thornWhip',
      'duskBlade', 'shadowForm', 'boulderSlam', 'thousandCuts',
    ],
    // Rook: Shadow's magical column, with Mind's hexes as the off-type. Enfeeble is Coven's grant.
    rook: [
      'torment',
      'lull', 'enervate', 'inkCloud', 'distort',
      'umbralBeam', 'wickedFear', 'disorient', 'mindLeech',
      'eclipse', 'umbralWave', 'grimHarvest', 'breakWill',
    ],
    // Koan: Mind has no fists, so Iron's and Stone's counters and Shadow's first strike carry him. Psychokinesis is Third Eye's grant.
    koan: [
      'openingStrike',
      'heavyBlow', 'enervate', 'ironSkin',
      'parry', 'retribution', 'shadowstrike', 'momentumSwing', 'mentalFortress', 'rendArmor',
      'stoneheart', 'onslaught', 'juggernaut', 'fortify',
    ],
    // Thane: Arcane's physical column and its mana buffs, with Iron's blades beside them. Arcane Overflow is Spellsword's grant.
    thane: [
      'sharpen',
      'ironFist', 'openingStrike', 'fortify', 'pinDown', 'infuse', 'manaFont',
      'wardblade', 'magicCloak', 'empower', 'momentumSwing', 'rendArmor', 'serratedSlice', 'parry',
      'conduit', 'onslaught', 'juggernaut', 'swingingChain', 'wailingFlight',
    ],
    // Trove: the bait-and-bite of Stone's guard column, with Arcane's pool-sharing. Font of Power is Bottomless Chest's grant.
    trove: [
      'fortify',
      'barrier', 'manaTap', 'mudBall', 'toughenUp', 'pinDown', 'rockToss',
      'wardblade', 'magicCloak', 'empower', 'bodyguard', 'bodyBlow', 'retribution', 'spireClaw',
      'arcaneOverflow', 'stoneheart', 'onslaught', 'bodyCrush', 'conduit',
    ],
    // Totem: Spirit's support and every type's ally buffs. Banish is Elder Pole's grant.
    totem: [
      'spite',
      'torment', 'secondWind', 'soulfire', 'frostArmor', 'brainWard', 'mend', 'tideGuard',
      'soulOffering', 'poltergeist', 'soulRend', 'reinforce', 'mentalFortress', 'bastion', 'radiance',
      'seance', 'highTide', 'stormSurge', 'frostWall', 'exalt',
    ],
    // Keen: Spirit's magical column, with every other type's spreads as the off-type. Last Rites is Harbinger's grant.
    keen: [
      'rimeWind',
      'spite', 'unbound', 'soulfire', 'inkCloud', 'sparkFlash', 'tremor',
      'willOWisp',
      'soulRend', 'poltergeist', 'flicker', 'arcPulse', 'disorient', 'deluge', 'backdraft',
      'seance', 'banish', 'ascendant', 'psionicWave', 'cataclysm', 'maelstrom',
      'requiem',
    ],
    // Ferra: Iron's one magical row is Conjured Sword, kept off every pool (test/ironMoves), so Storm's current and Arcane's bolts carry her. Conjured Sword is Magnetar's grant.
    ferra: [
      'magicBolt',
      'charge', 'zap', 'focus', 'fortify', 'barrier', 'manaTap',
      'electricBurst', 'stunningBolt', 'arcaneBlast', 'arcPulse', 'livingWall', 'study', 'reinforce',
      'thunderbolt', 'cataclysm', 'twinCast', 'singularity',
    ],
    // Abacus: Mech's magical column with Mind's reading of the far side; Distort sets the Stasis Field Hindsight reads. Perfect Creation is Difference Engine's grant.
    abacus: [
      'batteryPack',
      'repairKit',
      'psiBolt',
      'kickstart', 'lull', 'focus', 'enervate', 'magicBolt', 'overclock',
      'overheat', 'malfunction', 'salvage', 'hindsight', 'cerebralShock', 'stasis', 'psyshock',
      'meltdown', 'psionicWave', 'brainFlay', 'mindShatter',
    ],
    // Whirr: Mech's physical column with Storm's darting and Iron's quick blows; Spark Plug plants what Overcharge and Whirling Blades run on. Overdrive is Gyre's grant.
    whirr: [
      'ironArrow',
      'rocketPod',
      'cogBop', 'steamVent', 'sparkPlug', 'thunderclap', 'openingStrike', 'pinDown',
      'whirlingBlades', 'shockCoil', 'cogSlam', 'shockSlice', 'rideTheLightning', 'momentumSwing',
      'salvo', 'jackpot', 'overcharge', 'skyfall', 'onslaught',
    ],
    // Mellow: Beast's rallying with Water's and Nature's mending and Stone's guard beside it. Reinforce is Gentle Giant's grant.
    mellow: [
      'prayer',
      'refresh',
      'claw', 'tideGuard', 'regrowth', 'toughenUp', 'provoke',
      'bodyguard', 'washAway', 'oasis', 'cleansingRain', 'bastion', 'wildBloom', 'packHunt',
      'highTide', 'rampart', 'overgrowth', 'seawall', 'gash', 'bloodFrenzy',
    ],
    // A spawn's pool is its type's whole slate, so the schedule gates it by band like anyone's.
    ...spawnMoveTiers,
};

/** Moves an Evolution's line takes from each of these tiers: a hit and a tool, in slate order. */
export const EVOLUTION_LINE_TIERS = ['mid', 'late'] as const;
export const EVOLUTION_LINE_PER_TIER = 2;

/**
 * The line an Evolution opens, by rule rather than by list (docs/evolution-simplification.md §3):
 * of the tiered moves of `type` the hero's own pool does not already hold — damage only on the
 * column the hero swings with after the path (flipped by a rewire), minus what the path hands
 * over — two from Mid and two from Late, one damage move and one other where the tier has both.
 * A rewire takes a second damage move a tier: its hero's own attacks are all on the wrong stat.
 */
export function evolutionLine(heroId: string, type: TypeId, { swapped = false, granted = [] as readonly string[] } = {}): string[] {
  const hero = heroes[heroId];
  const physical = hero.baseStats.attack >= hero.baseStats.intelligence !== swapped;
  const own = new Set([...hero.moveIds, ...(moveTiers[heroId] ?? []), ...granted]);
  const open = spawnSlate(type).filter((id) => {
    const move = moves[id];
    if (own.has(id)) return false;
    return move.kind !== 'damage' || move.category === (physical ? 'physical' : 'magical');
  });
  return EVOLUTION_LINE_TIERS.flatMap((tier) => {
    const inTier = open.filter((id) => moves[id].tier === tier);
    const hits = inTier.filter((id) => moves[id].kind === 'damage').slice(0, swapped ? 2 : 1);
    const tool = inTier.find((id) => moves[id].kind !== 'damage');
    const picked = [...hits, tool].filter((id): id is string => !!id);
    for (const id of inTier) if (picked.length < EVOLUTION_LINE_PER_TIER && !picked.includes(id)) picked.push(id);
    return open.filter((id) => picked.includes(id));
  });
}

/** One row a hero, three paths: name, Class, graft (null keeps the typing), the Class's move (docs/evolution-classes.md). */
type PathRow = readonly [name: string, evolutionClass: EvolutionClassId, graft: TypeId | null, moveId: string];

const evolutionRows: Record<string, readonly [PathRow, PathRow, PathRow]> = {
  cinderKnight: [['Explosive', 'striker', null, 'immolate'], ['Ironclad', 'hexer', 'Steel', 'shieldBash'], ['Thunderblaze', 'trickster', 'Arcane', 'rideTheLightning']],
  crimson: [['Pyroclasm', 'burner', null, 'blazingRetreat'], ['Cinderveil', 'striker', 'Spirit', 'vengeance'], ['Emberweave', 'blaster', 'Arcane', 'arcPulse']],
  brimstone: [['Rotflame', 'burner', null, 'scorch'], ['Ashguard', 'blaster', 'Nature', 'rockfall'], ['Hexfume', 'hexer', 'Nature', 'corrode']],
  drake: [['Hoardwyrm', 'trickster', null, 'blazingRetreat'], ['Wyvern', 'burner', 'Arcane', 'shockSlice'], ['Cinderscale', 'striker', 'Nature', 'faultLine']],
  tidecaller: [['Tidecaller', 'blaster', null, 'maelstrom'], ['Salamander', 'hexer', 'Fire', 'moltenLash'], ['Marshrunner', 'burner', 'Nature', 'corrode']],
  pincer: [['Tideclaw', 'striker', null, 'torrent'], ['Ironshell', 'hexer', 'Steel', 'shieldBash'], ['Reefshell', 'bulwark', 'Nature', 'bastion']],
  leviathan: [['Tidebreaker', 'striker', null, 'crest'], ['Deepfrost', 'hexer', null, 'blindingSnow'], ['Stormwyrm', 'blaster', 'Arcane', 'chainLightning']],
  nautilus: [['Deepgrip', 'mender', null, 'oasis'], ['Inkmind', 'burner', 'Spirit', 'wickedFear'], ['Mimic', 'hexer', 'Shadow', 'smokeBomb']],
  glacialWarden: [['Avalanche', 'hexer', null, 'iceShatter'], ['Blizzard', 'blaster', 'Arcane', 'chainLightning'], ['Snow Spirit', 'striker', 'Spirit', 'vengeance']],
  rime: [['Snowbound', 'striker', null, 'glaciate'], ['Hoarsteel', 'hexer', 'Steel', 'rendArmor'], ['Hydrofreeze', 'burner', null, 'aquaSlice']],
  cube: [['Shatterframe', 'bulwark', null, 'iceShell'], ['Icebreaker', 'hexer', 'Steel', 'shockCoil'], ['Cryolattice', 'striker', 'Arcane', 'arcaneBlast']],
  stormRanger: [['Windshear', 'burner', null, 'shockSlice'], ['Dust Devil', 'trickster', 'Nature', 'stoneheart'], ['Turbine', 'striker', 'Steel', 'cogSlam']],
  tempest: [['Lightning Rod', 'burner', 'Steel', 'serratedSlice'], ['Ionosphere', 'blaster', null, 'arcPulse'], ['Forked', 'striker', null, 'rideTheLightning']],
  skyshear: [['Stormeye', 'blaster', null, 'chainLightning'], ['Rimewing', 'hexer', 'Water', 'permafrost'], ['Farsight', 'striker', 'Spirit', 'psyshock']],
  crag: [['Stonebreaker', 'blaster', null, 'rockfall'], ['Snowcap', 'striker', 'Water', 'glaciate'], ['Rootwarden', 'burner', null, 'corrode']],
  sentinel: [['Talonguard', 'bulwark', null, 'livingWall'], ['Cathedral', 'mender', 'Light', 'benediction'], ['Gloomwatch', 'striker', 'Shadow', 'cutthroat']],
  slate: [['Quakebringer', 'blaster', null, 'rockfall'], ['Magma', 'burner', 'Fire', 'scorch'], ['Runestone', 'striker', 'Arcane', 'arcaneBlast']],
  wildOracle: [['Druid', 'blaster', null, 'thrash'], ['Lightsage', 'hexer', 'Light', 'blindingFlash'], ['Apothecary', 'mender', null, 'fullBloom']],
  mordax: [['Bloomfang', 'burner', null, 'corrode'], ['Ironbark', 'bulwark', 'Steel', 'livingWall'], ['Wildfire', 'striker', 'Fire', 'firebrand']],
  hollowbark: [['Thornheart', 'mender', null, 'fullBloom'], ['Rootstone', 'bulwark', null, 'bastion'], ['Rimewood', 'hexer', 'Water', 'blindingSnow']],
  tixwick: [['Thresher', 'blaster', 'Steel', 'rocketPod'], ['Orchid', 'striker', null, 'verdantLash'], ['Ghost Mantis', 'burner', 'Spirit', 'spookySlice']],
  dawnwarden: [['Dewfall', 'mender', 'Water', 'oasis'], ['Solstice', 'bulwark', 'Water', 'iceShell'], ['Dawnherald', 'hexer', null, 'deityBlade']],
  aegis: [['Vanguard', 'hexer', null, 'blindingFlash'], ['Warforged', 'mender', 'Steel', 'salvage'], ['Cornerstone', 'bulwark', 'Nature', 'bastion']],
  empyrean: [['Sunborne', 'hexer', null, 'deityBlade'], ['Stormwing', 'blaster', 'Arcane', 'chainLightning'], ['Seraph', 'striker', 'Arcane', 'arcaneBlast']],
  widow: [['Venomfang', 'striker', null, 'eclipse'], ['Carapace', 'blaster', 'Nature', 'thrash'], ['Rimeweb', 'hexer', 'Water', 'blindingSnow']],
  marrow: [['Carrion', 'striker', null, 'cutthroat'], ['Ossuary', 'blaster', 'Nature', 'rockfall'], ['Ashenwell', 'burner', 'Fire', 'scorch']],
  nightshade: [['Blackout', 'trickster', 'Arcane', 'rideTheLightning'], ['Penumbra', 'striker', null, 'eclipse'], ['Hemlock', 'burner', 'Nature', 'corrode']],
  runescribe: [['Thaumaturge', 'blaster', null, 'arcPulse'], ['Machinist', 'burner', 'Steel', 'overheat'], ['Blackletter', 'hexer', 'Shadow', 'smokeBomb']],
  zenith: [['Apex', 'striker', null, 'wardblade'], ['Corona', 'burner', 'Fire', 'scorch'], ['Oracle', 'hexer', 'Spirit', 'psyshock']],
  pixie: [['Stardust', 'striker', null, 'arcaneBlast'], ['Glamour', 'mender', 'Nature', 'fullBloom'], ['Wisplight', 'trickster', 'Spirit', 'flicker']],
  mindweaver: [['Construct', 'striker', 'Steel', 'cogSlam'], ['Dustwing', 'burner', 'Nature', 'corrode'], ['Embodied', 'hexer', null, 'psychokinesis']],
  lucius: [['Voidcaller', 'burner', null, 'umbralBeam'], ['Sanguine', 'striker', 'Spirit', 'psychokinesis'], ['Rosetta', 'blaster', 'Nature', 'rockfall']],
  trance: [['Puppeteer', 'burner', null, 'wickedFear'], ['Somnambulist', 'trickster', null, 'flicker'], ['Ringmaster', 'hexer', 'Fire', 'moltenLash']],
  revenant: [['Wraithblade', 'striker', null, 'wailingFlight'], ['Drowned', 'mender', 'Water', 'oasis'], ['Soulbinder', 'blaster', 'Arcane', 'arcPulse']],
  sorrow: [['Banshee', 'trickster', null, 'flicker'], ['Gravestone', 'striker', 'Nature', 'faultLine'], ['Requiem', 'burner', 'Light', 'holySlice']],
  dread: [['Omen', 'trickster', null, 'flicker'], ['Ironfeather', 'bulwark', 'Steel', 'livingWall'], ['Gallows', 'burner', 'Shadow', 'umbralBeam']],
  ironWarden: [['Rootbreaker', 'striker', 'Nature', 'verdantLash'], ['Bulwark', 'bulwark', null, 'parry'], ['Rampart', 'hexer', 'Nature', 'mudBall']],
  valor: [['Forgeheart', 'hexer', 'Fire', 'moltenLash'], ['Shieldwall', 'bulwark', null, 'livingWall'], ['Paladin', 'burner', 'Light', 'holySlice']],
  gallant: [['Charger', 'striker', null, 'shieldBash'], ['Dullahan', 'burner', 'Spirit', 'spookySlice'], ['Destrier', 'berserker', 'Nature', 'rampage']],
  scallywag: [['Corsair', 'striker', null, 'shieldBash'], ['Stormrunner', 'trickster', 'Arcane', 'rideTheLightning'], ['Seawise', 'burner', 'Water', 'aquaSlice']],
  forgewright: [['Runaway', 'berserker', null, 'overheat'], ['Cryogenics', 'bulwark', 'Water', 'iceShell'], ['Furnace', 'burner', 'Fire', 'scorch']],
  steamColossus: [['Redline', 'bulwark', null, 'livingWall'], ['Ghost Ship', 'trickster', 'Spirit', 'flicker'], ['Smokestack', 'burner', 'Shadow', 'umbralBeam']],
  rex: [['Tyrant', 'striker', null, 'malfunction'], ['Primal', 'berserker', 'Nature', 'rampage'], ['Fossil', 'trickster', 'Nature', 'stoneheart']],
  patch: [['Triage', 'hexer', null, 'shockCoil'], ['Beacon', 'bulwark', 'Light', 'benediction'], ['Coolant', 'mender', 'Water', 'oasis']],
  packAlpha: [['Bloodhunt', 'berserker', null, 'rampage'], ['Ironhide', 'striker', 'Steel', 'momentumSwing'], ['Warhowl', 'burner', 'Spirit', 'spookySlice']],
  ursa: [['Grizzly', 'blaster', null, 'animalSpirit'], ['Polar', 'hexer', 'Water', 'blindingSnow'], ['Ursa Major', 'striker', 'Arcane', 'arcaneBlast']],
  coil: [['Quetzal', 'striker', 'Arcane', 'electricBurst'], ['Spitfire', 'hexer', 'Fire', 'moltenLash'], ['Mesmer', 'blaster', null, 'brainFlay']],
  vex: [['Nightfeeder', 'berserker', 'Nature', 'rampage'], ['Vampyr', 'burner', null, 'umbralBeam'], ['Sonar', 'striker', 'Steel', 'cogSlam']],
  drift: [['Stinger', 'striker', null, 'mindLeech'], ['Deepbloom', 'mender', 'Water', 'oasis'], ['Ice Jelly', 'hexer', 'Water', 'blindingSnow']],
  rimehold: [['Snowfort', 'bulwark', null, 'iceShell'], ['Hearthglow', 'burner', 'Fire', 'scorch'], ['Aurora', 'mender', 'Light', 'benediction']],
  carillon: [['Great Bell', 'mender', null, 'consecrate'], ['Bellfounder', 'striker', 'Steel', 'momentumSwing'], ['Knell', 'burner', 'Spirit', 'spookySlice']],
  hart: [['White Hart', 'blaster', null, 'blindingFlash'], ['Greenwood', 'mender', 'Nature', 'magicGrowth'], ['Dream Stag', 'hexer', 'Spirit', 'psyshock']],
  ashwing: [['Firebird', 'burner', null, 'blazingRetreat'], ['Sunbird', 'mender', 'Light', 'consecrate'], ['Ashen', 'striker', 'Spirit', 'vengeance']],
  kappa: [['Deep Pool', 'mender', null, 'oasis'], ['Snapper', 'burner', 'Nature', 'toxicFangs'], ['Yokai', 'trickster', 'Spirit', 'flicker']],
  tusk: [['Ice Age', 'striker', null, 'glaciate'], ['Erratic', 'blaster', 'Nature', 'rockfall'], ['Matriarch', 'berserker', 'Nature', 'rampage']],
  motley: [['Harlequin', 'trickster', null, 'psychicBlow'], ['Conjurer', 'blaster', 'Arcane', 'arcPulse'], ['Iron Mask', 'hexer', 'Steel', 'rendArmor']],
  folio: [['Magnum Opus', 'striker', null, 'wardblade'], ['Illuminated', 'hexer', 'Light', 'blindingFlash'], ['Scrying Pool', 'blaster', 'Water', 'deluge']],
  ronin: [['Kensei', 'striker', null, 'shieldBash'], ['Winter Edge', 'trickster', 'Water', 'quickFreeze'], ['Shinobi', 'burner', 'Shadow', 'umbralBeam']],
  kong: [['Silverback', 'striker', null, 'scaleRake'], ['Stonefist', 'berserker', null, 'rubbleRush'], ['Hanuman', 'burner', 'Light', 'holySlice']],
  morel: [['Toadstool', 'mender', null, 'wildBloom'], ['Deathcap', 'burner', 'Shadow', 'umbralBeam'], ['Fairy Ring', 'striker', 'Arcane', 'arcaneBlast']],
  scree: [['Tor', 'bulwark', null, 'rampart'], ['Ironscale', 'hexer', 'Steel', 'rendArmor'], ['Pangolin', 'striker', null, 'scaleRake']],
  aurum: [['Sunlord', 'hexer', null, 'blindingFlash'], ['Pride', 'berserker', 'Nature', 'rampage'], ['Sunfire', 'striker', 'Fire', 'firebrand']],
  jinx: [['Black Cat', 'trickster', null, 'shadowstrike'], ['Nekomata', 'burner', 'Spirit', 'spookySlice'], ['Lucky Cat', 'striker', 'Steel', 'cogSlam']],
  kitsu: [['Ninetails', 'striker', null, 'inferno'], ['Emberfox', 'burner', null, 'scorch'], ['Trickster', 'hexer', 'Spirit', 'psyshock']],
  kiln: [['Stoneware', 'bulwark', 'Nature', 'rampart'], ['Furnace', 'burner', null, 'spreadingBlaze'], ['Cast Iron', 'striker', 'Steel', 'onslaught']],
  kettle: [['Teahouse', 'bulwark', 'Light', 'vigil'], ['Spiced', 'hexer', null, 'heatHaze'], ['Herbal', 'mender', 'Nature', 'wildBloom']],
  flicker: [['Wildcat', 'berserker', 'Nature', 'rampage'], ['Ember', 'trickster', null, 'blazingRetreat'], ['Duskstalker', 'striker', 'Shadow', 'shadowstrike']],
  tinder: [['Headliner', 'burner', null, 'blazingRetreat'], ['Sparkler', 'blaster', 'Arcane', 'chainLightning'], ['Limelight', 'striker', 'Light', 'radiantBeam']],
  selkie: [['Tidewife', 'mender', null, 'highTide'], ['Seasinger', 'hexer', 'Light', 'blindingFlash'], ['Roane', 'striker', 'Arcane', 'arcaneBlast']],
  hush: [['Tundra Hunter', 'striker', null, 'icicleThrust'], ['Night Owl', 'burner', 'Shadow', 'umbralBeam'], ['Athene', 'hexer', 'Spirit', 'psyshock']],
  lotus: [['Thousand Petals', 'hexer', null, 'thornWhip'], ['Enlightened', 'blaster', 'Spirit', 'psionicWave'], ['Moonpond', 'striker', 'Water', 'crest']],
  sprig: [['Blossom', 'mender', null, 'wildBloom'], ['Thornback', 'blaster', null, 'thrash'], ['Sunleaf', 'hexer', 'Light', 'blindingFlash']],
  nimbus: [['Anvilhead', 'trickster', null, 'rideTheLightning'], ['Raincloud', 'striker', 'Water', 'crest'], ['Sunshower', 'mender', 'Light', 'benediction']],
  kite: [['Highflyer', 'blaster', null, 'chainLightning'], ['Seedwind', 'hexer', 'Nature', 'corrode'], ['Lantern Kite', 'burner', 'Spirit', 'spookySlice']],
  raiju: [['Kaminari', 'striker', null, 'electricBurst'], ['Kamaitachi', 'burner', 'Nature', 'lacerate'], ['Heat Lightning', 'trickster', 'Fire', 'blazingRetreat']],
  dune: [['Worldworm', 'berserker', null, 'rubbleRush'], ['Shimmer', 'striker', 'Spirit', 'psyshock'], ['Sandstorm', 'blaster', 'Arcane', 'chainLightning']],
  cairn: [['Menhir', 'striker', null, 'faultLine'], ['Riverbed', 'bulwark', 'Water', 'seawall'], ['Barrow', 'burner', 'Spirit', 'spookySlice']],
  murk: [['Lurker', 'trickster', null, 'shadowstrike'], ['Bog Iron', 'striker', 'Steel', 'momentumSwing'], ['Drowner', 'burner', 'Water', 'aquaSlice']],
  rook: [['Coven', 'burner', null, 'shadowSlice'], ['Augur', 'hexer', 'Spirit', 'psyshock'], ['Hedge Witch', 'striker', 'Arcane', 'arcaneBlast']],
  koan: [['Third Eye', 'striker', null, 'psyshock'], ['Crane', 'trickster', 'Nature', 'rendingLeap'], ['Bodhi', 'burner', 'Light', 'holySlice']],
  thane: [['Spellsword', 'striker', null, 'arcaneBlast'], ['Rimesworn', 'hexer', 'Water', 'blindingSnow'], ['Stormbrand', 'blaster', null, 'chainLightning']],
  trove: [['Bottomless Chest', 'blaster', null, 'arcPulse'], ['Strongbox', 'hexer', 'Steel', 'rendArmor'], ['Mimic', 'berserker', 'Nature', 'rampage']],
  totem: [['Elder Pole', 'striker', null, 'vengeance'], ['Old Growth', 'mender', 'Nature', 'fullBloom'], ['Spirit Animal', 'blaster', 'Nature', 'thrash']],
  keen: [['Harbinger', 'berserker', null, 'lastRites'], ['Stormwail', 'blaster', 'Arcane', 'chainLightning'], ['Wintermourn', 'hexer', 'Water', 'blindingSnow']],
  ferra: [['Magnetar', 'hexer', null, 'rendArmor'], ['Polarity', 'striker', 'Arcane', 'wardblade'], ['Railgun', 'burner', null, 'overheat']],
  abacus: [['Difference Engine', 'burner', null, 'shortCircuit'], ['Prognosticator', 'hexer', 'Spirit', 'disorient'], ['Arithmancer', 'striker', 'Arcane', 'arcaneBlast']],
  whirr: [['Gyre', 'striker', null, 'malfunction'], ['Sparkwing', 'hexer', 'Arcane', 'stormLash'], ['Nectarwing', 'burner', 'Nature', 'corrode']],
  mellow: [['Gentle Giant', 'blaster', null, 'thrash'], ['Hot Spring', 'burner', 'Water', 'aquaSlice'], ['Meadow', 'mender', null, 'fullBloom']],
};

const camel = (name: string) => name.split(/\s+/).map((w, i) => (i === 0 ? w[0].toLowerCase() + w.slice(1) : w[0].toUpperCase() + w.slice(1))).join('');

/** How far apart Attack and Intelligence must be for a Class move on the weaker one to count as off-stat. */
export const OFF_STAT_GAP = 20;

/** A damaging Class move on the hero's weaker offensive stat by OFF_STAT_GAP or more. */
function offStat(heroId: string, moveId: string): boolean {
  const move = moves[moveId];
  const stats = heroes[heroId]?.baseStats;
  if (!move || move.kind !== 'damage' || !stats) return false;
  const swing = move.category === 'physical' ? stats.attack : stats.intelligence;
  const other = move.category === 'physical' ? stats.intelligence : stats.attack;
  return swing + OFF_STAT_GAP <= other;
}

function pathsFor(heroId: string, rows: readonly PathRow[]): EvolutionNode[] {
  return [
    {
      paths: rows.map(([name, evolutionClass, graft, moveId]) => ({
        id: `${heroId}-${camel(name)}`,
        heroId,
        name,
        evolutionClass,
        unlocksMoveIds: [moveId],
        ...(offStat(heroId, moveId) ? { matchesOffense: true as const } : {}),
        ...(graft ? { typeGraft: graft, learnableMoveIds: evolutionLine(heroId, graft, { granted: [moveId] }) } : {}),
      })),
    },
  ];
}

export const progressionTable: ProgressionTable = {
  moveTiers,
  evolutions: Object.fromEntries(Object.entries(evolutionRows).map(([heroId, rows]) => [heroId, pathsFor(heroId, rows)])),
};
