// The move slates of the types the wheel merged on 2026-12-17 (docs/campaign.md §4), so each type's
// suite still reads the slate it was written about.
export const LEGACY_SLATES: Record<string, readonly string[]> = {
  Water: ['aquaSlice', 'cleansingRain', 'crest', 'deluge', 'drench', 'engulf', 'highTide', 'inkCloud', 'maelstrom', 'oasis', 'pinch', 'rainfall', 'rainmaker', 'refresh', 'seawall', 'shockBubble', 'siphon', 'splash', 'tideGuard', 'torrent', 'tsunami', 'undercurrent', 'undertow', 'washAway', 'waveShred'],
  Frost: ['absoluteZero', 'avalanche', 'blindingSnow', 'coldSnap', 'deepChill', 'frigidAir', 'frostArmor', 'frostBolt', 'frostWall', 'glaciate', 'hoarfrostEdge', 'iceShard', 'iceShatter', 'iceShell', 'icicleThrust', 'permafrost', 'quickFreeze', 'rimeCoat', 'rimeWind', 'snowBlast', 'snowball'],
  Storm: ['arcFlash', 'chainLightning', 'charge', 'electricBurst', 'ionCascade', 'ionicZap', 'ionize', 'jolt', 'overcharge', 'pinningShot', 'rideTheLightning', 'risingStatic', 'shockSlice', 'skyfall', 'staticCharge', 'stormArrow', 'stormLash', 'stormSurge', 'stormpiercer', 'stunningBolt', 'tailwind', 'takeAim', 'thunderbolt', 'thunderclap', 'zap'],
  Stone: ['bastion', 'bodyBlow', 'bodyCrush', 'bodyguard', 'boulderSlam', 'digIn', 'faultLine', 'gravelSpray', 'landslide', 'mudBall', 'provoke', 'rampart', 'retribution', 'rockToss', 'rockfall', 'rubbleRush', 'spireClaw', 'stoneheart', 'tectonicSlam', 'titanicCrush', 'toughenUp', 'tremor'],
  Nature: ['blight', 'branchSlam', 'corrode', 'forceOfNature', 'fullBloom', 'greenwood', 'ivySpike', 'leafSlice', 'leech', 'magicGrowth', 'miasma', 'overgrowth', 'reedSlice', 'regrowth', 'rootbind', 'seedShot', 'sow', 'thornWhip', 'toxicSpores', 'verdantLash', 'vineLash', 'wildBloom'],
  Beast: ['animalSpirit', 'apexPredator', 'bloodFrenzy', 'bloodTrail', 'claw', 'eviscerate', 'gash', 'gore', 'howl', 'lacerate', 'maul', 'packHunt', 'packLeader', 'pounce', 'primalRoar', 'prowl', 'rampage', 'rendingLeap', 'scaleRake', 'thrash', 'toxicFangs', 'venomBite'],
  Arcane: ['arcPulse', 'arcaneBlast', 'arcaneOverflow', 'barrier', 'brineHex', 'cataclysm', 'conduit', 'empower', 'focus', 'fontOfPower', 'infuse', 'magicBolt', 'magicCloak', 'manaFont', 'manaTap', 'overload', 'resonantBolt', 'runeslash', 'singularity', 'study', 'twinCast', 'wardblade'],
  Mind: ['brainFlay', 'brainWard', 'breakWill', 'cerebralShock', 'disorient', 'distort', 'dopamine', 'enervate', 'hindsight', 'kiStrike', 'lull', 'mentalFortress', 'mindLeech', 'mindShatter', 'motleysTrick', 'psiBolt', 'psiPulse', 'psionicWave', 'psychicBlow', 'psychokinesis', 'psyshock', 'stasis', 'wickedFear'],
  Spirit: ['ascendant', 'banish', 'flicker', 'lanternLight', 'lastRites', 'phantomStrike', 'poltergeist', 'requiem', 'seance', 'secondWind', 'soulOffering', 'soulRend', 'soulfire', 'spite', 'spookySlice', 'torment', 'unbound', 'unquiet', 'vengeance', 'wailingFlight', 'willOWisp', 'wisp'],
  Iron: ['conjuredSword', 'fortify', 'heavyBlow', 'hone', 'ironArrow', 'ironFist', 'ironSkin', 'juggernaut', 'kata', 'livingWall', 'metallicBlade', 'momentumSwing', 'onslaught', 'openingStrike', 'parry', 'pinDown', 'quiver', 'reinforce', 'rendArmor', 'serratedSlice', 'sharpen', 'shieldBash', 'shrapnel', 'swingingChain'],
  Mech: ['backfire', 'batteryPack', 'cogBop', 'cogSlam', 'jackpot', 'jumperCable', 'juryRig', 'kickstart', 'malfunction', 'meltdown', 'overclock', 'overdrive', 'overheat', 'patchUp', 'perfectCreation', 'pistonPunch', 'repairKit', 'rocketPod', 'salvage', 'salvo', 'shockCoil', 'shortCircuit', 'sparkPlug', 'steamVent', 'whirlingBlades'],
};

export function inLegacySlate(type: string, moveId: string): boolean {
  return LEGACY_SLATES[type]?.includes(moveId) ?? false;
}
