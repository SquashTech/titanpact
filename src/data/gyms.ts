// The Readers' gyms (docs/readers.md §3): one fixed team a fight, built on one element's field. A gym never cheats:
// every move is in its hero's learnset by that level, every form and item one the player can own. First-pass, flagged.

import type { FieldEffectId, TypeId } from '../engine/content';

export interface GymHero {
  heroId: string;
  moveIds: readonly string[];
  /** Which of its two forms it wears (data/forms.ts), by index. */
  form?: 0 | 1;
  item?: string;
}

export interface GymBout {
  id: string;
  /** Portrait at art/readers/<art>.png. */
  art: string;
  /** Leads first. */
  team: readonly GymHero[];
  lines: { intro: string; again: string; won: string; field?: string; last: string };
}

export interface Gym {
  id: string;
  reader: string;
  element: TypeId;
  dungeonId: string;
  /** The field this Reader keeps up; Steel has none, so its gym is a straight fight. */
  fieldEffectId?: FieldEffectId;
  /** Joins for good when the second bout is won. */
  signatureHeroId: string;
  /** At the fire of their own chapter's Rest, the first time through: their hero has gone on ahead to the Guardian. */
  meet: readonly string[];
  /** The first fight, then the rematch. */
  bouts: readonly [GymBout, GymBout];
}

/** A gym's levels by its chapter's place on the road past the opening, which has none: between that Guardian and the next, the last well under Quill's 60. */
export const GYM_LEVELS: readonly number[] = [10, 12, 15, 19, 23, 29, 38, 46];
/** The rematches, all open from the book's first ending: a climb to the true ending's 100. */
export const REMATCH_LEVELS: readonly number[] = [68, 72, 76, 80, 84, 88, 92, 96];

export const gyms: readonly Gym[] = [
  {
    id: 'light',
    reader: 'Dawn',
    element: 'Light',
    dungeonId: 'forbiddenForest',
    fieldEffectId: 'sanctuary',
    signatureHeroId: 'sunup',
    meet: [
      "Sit, sit! The fire's warm, and you look dreadful. I'm Dawn.",
      "You haven't seen a rooster, have you? Sunup went ahead to wake the Guardian, and never came back down.",
      "Mend properly before you go on! My door's just past the top. I'll leave a light on.",
    ],
    bouts: [
      {
        id: 'gym:light',
        art: 'dawn',
        team: [
          { heroId: 'empyrean', moveIds: ['hallow', 'glimmer', 'blind', 'bless'] },
          { heroId: 'aegis', moveIds: ['holyStrike', 'blind', 'bless', 'purify'] },
          { heroId: 'sunup', moveIds: ['cockcrow', 'glimmer', 'mend', 'vigil'] },
        ],
        lines: {
          intro: "Nobody falls while I'm watching.",
          again: "You're back! Did you rest? You look like you didn't rest.",
          won: "You did it! Oh, well done. Mind the step on your way out, and do write.",
          field: "There. Everybody up!",
          last: "Up you get! Rise and shine!",
        },
      },
      {
        id: 'gym:light:rematch',
        art: 'dawn-rewritten',
        team: [
          { heroId: 'carillon', moveIds: ['sunlance', 'greatToll', 'shieldBash', 'smite'], form: 1, item: 'dawnBlade' },
          { heroId: 'hart', moveIds: ['consecrate', 'radiantBeam', 'forceOfNature', 'psychicBlow'], form: 0, item: 'heartLocket' },
          { heroId: 'empyrean', moveIds: ['sundive', 'judgment', 'smite', 'stunningBolt'], form: 0, item: 'sunfireCrown' },
          { heroId: 'aegis', moveIds: ['bulwarkStrike', 'bodyguard', 'sunlance', 'holySlice'], form: 0, item: 'kiteShield' },
          { heroId: 'aurum', moveIds: ['solarPounce', 'sunlance', 'holySlice', 'moltenLash'], form: 1, item: 'rendingAxe' },
          { heroId: 'sunup', moveIds: ['cockcrow', 'divineGrace', 'solarFlare', 'smite'], form: 0, item: 'haloStaff' },
        ],
        lines: {
          intro: "Nobody has fallen here in such a long time. Nobody has slept, either.",
          again: "Stay where it's bright. Please. I can't see you when you go.",
          won: "Is it evening? I'd forgotten there was one. Take Sunup. Somebody should wake up somewhere else.",
          field: "Brighter. There. Now nothing can happen to anyone.",
          last: "No. No, you're not allowed to fall.",
        },
      },
    ],
  },
  {
    id: 'steel',
    reader: 'Greta',
    element: 'Steel',
    dungeonId: 'moltenFoundry',
    signatureHeroId: 'dozer',
    meet: [
      "Greta. That's my fire. Sit, if you're sitting.",
      "I'm short a rhino. Dozer went up this morning to see who was heavier, Dozer or the Guardian.",
      "Find Dozer, and don't go easy. Dozer wouldn't. Then come and see me. The road goes through my yard.",
    ],
    bouts: [
      {
        id: 'gym:steel',
        art: 'greta',
        team: [
          { heroId: 'ironWarden', moveIds: ['ironFist', 'fortify', 'openingStrike', 'repairKit'] },
          { heroId: 'valor', moveIds: ['heavyBlow', 'sharpen', 'openingStrike', 'provoke'] },
          { heroId: 'dozer', moveIds: ['heavyBlow', 'quench', 'rockToss', 'ironSkin'] },
        ],
        lines: {
          intro: "No tricks here. You hit me, I hit you. We'll see who's still up.",
          again: "Same as last time, then. Good. I like things the same.",
          won: "Hm. Solid work. No complaints.",
          last: "Here's my last. One's plenty.",
        },
      },
      {
        id: 'gym:steel:rematch',
        art: 'greta-rewritten',
        team: [
          { heroId: 'valor', moveIds: ['oathstrike', 'onslaught', 'momentumSwing', 'shieldBash'], form: 0, item: 'ironGauntlet' },
          { heroId: 'sentinel', moveIds: ['shieldBash', 'metallicBlade', 'provoke', 'rampart'], form: 0, item: 'juggernautPlate' },
          { heroId: 'ironWarden', moveIds: ['wallStrike', 'livingWall', 'metallicBlade', 'bastion'], form: 0, item: 'kiteShield' },
          { heroId: 'gallant', moveIds: ['fullTilt', 'onslaught', 'momentumSwing', 'parry'], form: 1, item: 'rendingAxe' },
          { heroId: 'ferra', moveIds: ['ferrousCrush', 'overheat', 'conjuredSword', 'thunderbolt'], form: 1, item: 'teslaCoil' },
          { heroId: 'dozer', moveIds: ['coldPress', 'coldSteel', 'bodyCrush', 'shieldBash'], form: 0, item: 'railCannon' },
        ],
        lines: {
          intro: "I don't rust. I checked. I check every day.",
          again: "You changed something. I can tell. Put it back.",
          won: "Huh. That one left a dent. I felt it, too. Take Dozer. He never did like standing still.",
          last: "Hold. That's all we do. We hold.",
        },
      },
    ],
  },
  {
    id: 'arcane',
    reader: 'Fitz',
    element: 'Arcane',
    dungeonId: 'stormCoast',
    fieldEffectId: 'surgingMagic',
    signatureHeroId: 'potluck',
    meet: [
      "Oh, somebody! Is that all your Mana? There's so much of it! I'm Fitz!",
      "Potluck hopped off up there with my whole cauldron! It was just getting interesting!",
      "If it starts to bubble, stand back! Then come and show me everything you've got!",
    ],
    bouts: [
      {
        id: 'gym:arcane',
        art: 'fitz',
        team: [
          { heroId: 'zenith', moveIds: ['manaFont', 'magicBolt', 'focus', 'barrier'] },
          { heroId: 'pixie', moveIds: ['resonantBolt', 'infuse', 'magicBolt', 'focus'] },
          { heroId: 'potluck', moveIds: ['boilOver', 'resonantBolt', 'magicBolt', 'manaFont'] },
        ],
        lines: {
          intro: "So much Mana! Spend it, spend it all!",
          again: "You again! Brilliant! I've added more of everything!",
          won: "Ha! Did you see it go? Did you see it? Come back when I know what I did!",
          field: "It's going! Oh, it's really going!",
          last: "Everything in the pot! All of it!",
        },
      },
      {
        id: 'gym:arcane:rematch',
        art: 'fitz-rewritten',
        team: [
          { heroId: 'zenith', moveIds: ['manaFont', 'culmination', 'firestorm', 'arcPulse'], form: 0, item: 'archonsStaff' },
          { heroId: 'pixie', moveIds: ['fairyRing', 'overload', 'wildBloom', 'empower'], form: 0, item: 'moonLocket' },
          { heroId: 'tempest', moveIds: ['twinbolt', 'thunderbolt', 'chainLightning', 'electricBurst'], form: 0, item: 'thunderSpear' },
          { heroId: 'runescribe', moveIds: ['erasure', 'singularity', 'overload', 'study'], form: 0, item: 'runedTome' },
          { heroId: 'folio', moveIds: ['runeVolley', 'singularity', 'overload', 'arcaneBlast'], form: 0, item: 'sparkWand' },
          { heroId: 'potluck', moveIds: ['boilOver', 'cataclysm', 'resonantBolt', 'empower'], form: 0, item: 'skyHammer' },
        ],
        lines: {
          intro: "It talks now! The Mana! It's got such good ideas!",
          again: "More! Did it say more? One of us said more!",
          won: "Oh. It's gone quiet in here. That's nice, actually. Take Potluck, will you? He needs feeding by someone who sleeps.",
          field: "It wants out! Let it out!",
          last: "I can't find where I stop. Isn't that brilliant?",
        },
      },
    ],
  },
  {
    id: 'fire',
    reader: 'Brand',
    element: 'Fire',
    dungeonId: 'emberSavanna',
    fieldEffectId: 'scorchedLand',
    signatureHeroId: 'taper',
    meet: [
      "Ha! A guest! Mind your sleeves, the fire likes sleeves. I'm Brand!",
      "I sent Taper to light the top of the road. It's lit, all right. Nobody's come back down.",
      "Watch out up there. Taper's fire jumps! Get past it, and you can try mine!",
    ],
    bouts: [
      {
        id: 'gym:fire',
        art: 'brand',
        team: [
          { heroId: 'taper', moveIds: ['longBurn', 'flareUp', 'ember', 'sparkFlash'] },
          { heroId: 'crimson', moveIds: ['ember', 'setAlight', 'magicBolt', 'infuse'] },
          { heroId: 'kiln', moveIds: ['singe', 'setAlight', 'provoke', 'heavyBlow'] },
          { heroId: 'kitsu', moveIds: ['flameDart', 'stokeTheFlames', 'sparkFlash', 'wisp'] },
        ],
        lines: {
          intro: "Everything burns here. You will too!",
          again: "Back for more? Ha! I kept it warm for you!",
          won: "Whoa! You put me out! Nobody puts me out! Do it again sometime!",
          field: "Up it goes! Good luck putting that out!",
          last: "My last spark! One's all I've ever needed!",
        },
      },
      {
        id: 'gym:fire:rematch',
        art: 'brand-rewritten',
        team: [
          { heroId: 'crimson', moveIds: ['spreadingBlaze', 'flashover', 'scorch', 'solarFlare'], form: 0, item: 'focusRing' },
          { heroId: 'kitsu', moveIds: ['tailfireVolley', 'immolate', 'soulRend', 'scorch'], form: 1, item: 'ghostLantern' },
          { heroId: 'tinder', moveIds: ['grandFinale', 'blind', 'blindingFlash', 'ionicZap'], form: 0, item: 'sunfireCrown' },
          { heroId: 'kiln', moveIds: ['firing', 'moltenLash', 'heavyBlow', 'boulderSlam'], form: 0, item: 'tinderWand' },
          { heroId: 'drake', moveIds: ['wyrmfire', 'skyfall', 'moltenLash', 'volcanicSurge'], form: 1, item: 'rendingAxe' },
          { heroId: 'taper', moveIds: ['longBurn', 'inferno', 'radiantBeam', 'solarFlare'], form: 0, item: 'ashenBrazier' },
        ],
        lines: {
          intro: "Come in, come in! Don't touch anything. I touched things.",
          again: "Stay by the door. I mean it. It gets everywhere.",
          won: "Oh, that's cool air. I'd forgotten cool air. Take Taper. That one only burns what it means to.",
          field: "I can't turn it down. I did try.",
          last: "If this one goes out, do I?",
        },
      },
    ],
  },
  {
    id: 'water',
    reader: 'Barnaby',
    element: 'Water',
    dungeonId: 'necropolis',
    fieldEffectId: 'downpour',
    signatureHeroId: 'mizzle',
    meet: [
      "Pull up a crate, friend. The name's Barnaby. Kettle's on, if you don't mind salt.",
      "My penguin's gone up the hill. Mizzle brings the weather along, and it's turned black up there.",
      "When you've weathered it, come and find me. I'll be where the road meets the water.",
    ],
    bouts: [
      {
        id: 'gym:water',
        art: 'barnaby',
        team: [
          { heroId: 'leviathan', moveIds: ['rainfall', 'rainmaker', 'siphon', 'deepChill'] },
          { heroId: 'glacialWarden', moveIds: ['glaciate', 'frostBolt', 'snowBlast', 'deepChill'] },
          { heroId: 'hush', moveIds: ['glaciate', 'frostBolt', 'rimeWind', 'focus'] },
          { heroId: 'mizzle', moveIds: ['rainCheck', 'drench', 'frostBolt', 'splash'], item: 'tideRing' },
        ],
        lines: {
          intro: "The tide takes everyone in the end. Mind your boots.",
          again: "Washed up here again, have you? Good. The kettle's on.",
          won: "Well sailed! I haven't been sunk like that since I had a ship.",
          field: "Here she comes. Hats on, everybody!",
          last: "Last hand on deck! Hold fast!",
        },
      },
      {
        id: 'gym:water:rematch',
        art: 'barnaby-rewritten',
        team: [
          { heroId: 'leviathan', moveIds: ['rainmaker', 'maelstrom', 'deepsurge', 'drench'], form: 0, item: 'abyssalPearl' },
          { heroId: 'glacialWarden', moveIds: ['hoarfrost', 'absoluteZero', 'permafrost', 'singularity'], form: 0, item: 'wintersCrown' },
          { heroId: 'rime', moveIds: ['icefall', 'iceShatter', 'coldSnap', 'permafrost'], form: 1, item: 'rimeDagger' },
          { heroId: 'hush', moveIds: ['silentDescent', 'avalanche', 'umbralBeam', 'cataclysm'], form: 0, item: 'snowglobe' },
          { heroId: 'cube', moveIds: ['coldMass', 'snowball', 'iceShatter', 'frostWall'], form: 1, item: 'glacierPlate' },
          { heroId: 'mizzle', moveIds: ['rainCheck', 'drench', 'tsunami', 'arcPulse'], form: 1, item: 'tidecallerStaff' },
        ],
        lines: {
          intro: "I went looking for the ship. I found it. I'm still down there, I think.",
          again: "There are fish in my beard. We've an understanding.",
          won: "Ah. Dry land. It holds still, doesn't it? Take Mizzle. Every ship wants somebody who can smell rain.",
          field: "Let it in. Let it all in.",
          last: "She's going under. The captain goes too. That's the rule.",
        },
      },
    ],
  },
  {
    id: 'shadow',
    reader: 'Corvin',
    element: 'Shadow',
    dungeonId: 'clockworkVault',
    fieldEffectId: 'bloodMoon',
    signatureHeroId: 'pilfer',
    meet: [
      "Don't get up. I was here before you. Corvin.",
      "Something of mine went up ahead. A raccoon, Pilfer. It takes a lot to keep hold of a thief, and something has.",
      "Count your pockets on the way past. Then knock at my door. Or don't knock. I'll know.",
    ],
    bouts: [
      {
        id: 'gym:shadow',
        art: 'corvin',
        team: [
          { heroId: 'vex', moveIds: ['gash', 'lieInWait', 'cutthroat', 'fadeStrike'] },
          { heroId: 'marrow', moveIds: ['umbralBeam', 'poltergeist', 'umbraBolt', 'wisp'] },
          { heroId: 'widow', moveIds: ['backstab', 'venomBite', 'cutthroat', 'rend'] },
          { heroId: 'lucius', moveIds: ['umbraBolt', 'lieInWait', 'wisp', 'weaken'] },
          { heroId: 'pilfer', moveIds: ['moonlightRobbery', 'shadowSlice', 'cutthroat', 'fadeStrike'], item: 'nightKnife' },
        ],
        lines: {
          intro: "You bleed. We eat. Simple.",
          again: "I left the window open for you. You used the door. Disappointing.",
          won: "You counted the exits before you came in. I like that. Off you go, then.",
          field: "Look up. Pretty, isn't it?",
          last: "My last shadow. One is plenty to hide in.",
        },
      },
      {
        id: 'gym:shadow:rematch',
        art: 'corvin-rewritten',
        team: [
          { heroId: 'vex', moveIds: ['gash', 'bloodFrenzy', 'rendingLeap', 'exsanguinate'], form: 0, item: 'wolfFang' },
          { heroId: 'marrow', moveIds: ['deathdrink', 'poltergeist', 'umbralBeam', 'grimHarvest'], form: 0, item: 'umbralOrb' },
          { heroId: 'widow', moveIds: ['widowbite', 'duskBlade', 'venomBite', 'cutthroat'], form: 0, item: 'nightKnife' },
          { heroId: 'nightshade', moveIds: ['nightfall', 'duskBlade', 'shadowSlice', 'shadowForm'], form: 0, item: 'eclipseBlade' },
          { heroId: 'lucius', moveIds: ['hollowing', 'grimHarvest', 'psyshock', 'umbralBeam'], form: 1, item: 'hexDoll' },
          { heroId: 'pilfer', moveIds: ['moonlightRobbery', 'bloodFrenzy', 'duskBlade', 'onslaught'], form: 0, item: 'galeBoots' },
        ],
        lines: {
          intro: "I hid so well that I can't find me. Have you looked behind you?",
          again: "Don't bring a lamp. There's less of me each time.",
          won: "There's my hand. I wondered where I'd put it. Take Pilfer. Count your spoons.",
          field: "It only comes out for me now.",
          last: "Is that one mine, or is it me?",
        },
      },
    ],
  },
  {
    id: 'spirit',
    reader: 'Edith',
    element: 'Spirit',
    dungeonId: 'holySanctum',
    fieldEffectId: 'stasisBubble',
    signatureHeroId: 'tarry',
    meet: [
      "Hello, dear. I'm Edith. Shuffle up, there's room for everyone.",
      "Tarry set off for the top on Tuesday. A snail, with a lantern. I do believe something was waiting.",
      "If the light looks wrong up there, don't you rush it. Come and sit with me after.",
    ],
    bouts: [
      {
        id: 'gym:spirit',
        art: 'edith',
        team: [
          { heroId: 'drift', moveIds: ['stasis', 'hindsight', 'cerebralShock', 'psyshock'] },
          { heroId: 'totem', moveIds: ['poltergeist', 'soulOffering', 'mentalFortress', 'ancestorsRise'] },
          { heroId: 'dread', moveIds: ['poltergeist', 'vengeance', 'provoke', 'nevermore'], item: 'graveScythe' },
          { heroId: 'trance', moveIds: ['stasis', 'psyshock', 'cerebralShock', 'sandman'], item: 'psiBlade' },
          { heroId: 'tarry', moveIds: ['lanternLight', 'lanternHour', 'radiantBeam', 'secondWind'] },
        ],
        lines: {
          intro: "No rush, dear. We've until midnight.",
          again: 'Back so soon? Sit a while. Think about who you hurry.',
          won: 'Oh, well read, dear. I came in for one chapter, you know. That was a while ago.',
          field: 'There. Now we can all take our time.',
          last: "Oh, well done. Let's not rush the ending.",
        },
      },
      {
        id: 'gym:spirit:rematch',
        art: 'edith-rewritten',
        team: [
          { heroId: 'drift', moveIds: ['stasis', 'hindsight', 'mindShatter', 'psionicWave'], form: 0, item: 'crownOfThought' },
          { heroId: 'totem', moveIds: ['seance', 'poltergeist', 'highTide', 'ancestorsRise'], form: 0, item: 'spiritBell' },
          { heroId: 'dread', moveIds: ['banish', 'vengeance', 'provoke', 'nevermore'], form: 0, item: 'graveScythe' },
          { heroId: 'trance', moveIds: ['stasis', 'brainFlay', 'psionicWave', 'sandman'], form: 0, item: 'mesmerPendulum' },
          { heroId: 'coil', moveIds: ['cerebralShock', 'psionicWave', 'breakWill', 'stranglehold'], form: 0, item: 'psiBlade' },
          { heroId: 'tarry', moveIds: ['seance', 'lanternHour', 'dawnsong', 'lanternLight'], form: 1, item: 'wraithVeil' },
        ],
        lines: {
          intro: "Have you been here before? I'm sure I had a front door once. Never mind. Slowly, now.",
          again: "Stay, dear. Everyone does, in the end. It doesn't hurt.",
          won: "Oh. I remember my front door. It was green. Take Tarry with you, would you? Somebody ought to see the ending.",
          field: 'Hush. The clocks have stopped for us.',
          last: "Is it the last page already? I've only just sat down.",
        },
      },
    ],
  },
  {
    id: 'nature',
    reader: 'Fern',
    element: 'Nature',
    dungeonId: 'thunderAerie',
    fieldEffectId: 'verdantEarth',
    signatureHeroId: 'bumble',
    meet: [
      "Look at you, all scuffed! I'm Fern. Sit in the moss, it likes it.",
      "Bumble went up after the flowers by the Guardian. The buzzing's gone low. That's not a happy buzz.",
      "Knock Bumble about if you must. We grow back! Then come and see how much.",
    ],
    bouts: [
      {
        id: 'gym:nature',
        art: 'fern',
        team: [
          { heroId: 'lotus', moveIds: ['magicGrowth', 'seedShot', 'rainmaker', 'lanternLight'] },
          { heroId: 'mordax', moveIds: ['leafSlice', 'moltenLash', 'coldSteel', 'rootrend'] },
          { heroId: 'wildOracle', moveIds: ['blightbloom', 'corrode', 'wildBloom', 'vengeance'], item: 'seedPouch' },
          { heroId: 'hollowbark', moveIds: ['verdantLash', 'leafSlice', 'thornWhip', 'rubbleRush'], item: 'thornwhip' },
          { heroId: 'crag', moveIds: ['groundsplit', 'rubbleRush', 'spireClaw', 'retribution'] },
          { heroId: 'bumble', moveIds: ['honeyflow', 'verdantLash', 'leafSlice', 'bodyBlow'], form: 0, item: 'verdantStaff' },
        ],
        lines: {
          intro: "Hit us all you like! We grow back.",
          again: "You came back! So did everything you flattened. Look!",
          won: "Oh, you got right down to the roots! That's all right. It's good for them.",
          field: "There! Now everything's coming up!",
          last: "My last seed! That's how it always starts!",
        },
      },
      {
        id: 'gym:nature:rematch',
        art: 'fern-rewritten',
        team: [
          { heroId: 'lotus', moveIds: ['magicGrowth', 'petalfall', 'requiem', 'wildBloom'], form: 0, item: 'worldroot' },
          { heroId: 'sprig', moveIds: ['tailbloom', 'leech', 'solarFlare', 'corrode'], form: 0, item: 'verdantStaff' },
          { heroId: 'mordax', moveIds: ['rootrend', 'branchSlam', 'volcanicSurge', 'salvo'], form: 0, item: 'thornwhip' },
          { heroId: 'hollowbark', moveIds: ['deadfall', 'verdantLash', 'branchSlam', 'waveShred'], form: 0, item: 'quarryMaul' },
          { heroId: 'crag', moveIds: ['groundsplit', 'boulderSlam', 'bodyCrush', 'snowball'], form: 1, item: 'mountainHeart' },
          { heroId: 'bumble', moveIds: ['honeyflow', 'verdantLash', 'branchSlam', 'stoneheart'], form: 1, item: 'galeBoots' },
        ],
        lines: {
          intro: "I sat down for a minute, and it was so comfortable. Everything's so comfortable.",
          again: "Take your shoes off. You'll want your feet in it.",
          won: "Ow! Oh! I can feel my feet! I have feet! Take Bumble. It keeps trying to land on me.",
          field: "Can you feel it? It goes all the way down.",
          last: "Cut that one and I'll only grow another. Won't I?",
        },
      },
    ],
  },
];
