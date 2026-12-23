// The Readers' gyms (docs/readers.md §3): one fixed team a fight, built on one element's field. A gym never cheats:
// every move is in its hero's learnset by that level, every form and item one the player can own. First-pass, flagged.

import type { FieldEffectId, TypeId } from '../engine/content';

export interface GymHero {
  heroId: string;
  moveIds: readonly string[];
  /** Which of its two forms it wears (data/forms.ts), by index. */
  form?: 0 | 1;
  item?: string;
  /** Fielded only from this place on the road, first is 0: how a gym that can stand at any of the first three grows. */
  fromPlace?: number;
}

export interface GymBout {
  id: string;
  /** Portrait at art/readers/<art>.png. */
  art: string;
  /** Leads first. */
  team: readonly GymHero[];
  lines: { intro: string; again: string; won: string; field: string; last: string };
}

export interface Gym {
  id: string;
  reader: string;
  element: TypeId;
  dungeonId: string;
  fieldEffectId: FieldEffectId;
  /** Joins for good when the second bout is won. */
  signatureHeroId: string;
  /** The first fight, then the rematch. */
  bouts: readonly [GymBout, GymBout];
}

/** A gym's levels by its chapter's place on the road, as DUNGEON_SLOTS has the ranks: between that Guardian and the next, the last well under Quill's 60. */
export const GYM_LEVELS: readonly number[] = [8, 12, 15, 19, 23, 29, 38, 46];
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
    bouts: [
      {
        id: 'gym:light',
        art: 'dawn',
        team: [
          { heroId: 'empyrean', moveIds: ['hallow', 'glimmer', 'blind', 'bless'] },
          { heroId: 'aegis', moveIds: ['holyStrike', 'blind', 'bless', 'purify'], fromPlace: 1 },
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
    fieldEffectId: 'coldIron',
    signatureHeroId: 'dozer',
    bouts: [
      {
        id: 'gym:steel',
        art: 'greta',
        team: [
          { heroId: 'ironWarden', moveIds: ['ironFist', 'fortify', 'openingStrike', 'repairKit'] },
          { heroId: 'valor', moveIds: ['heavyBlow', 'sharpen', 'openingStrike', 'provoke'], fromPlace: 1 },
          { heroId: 'dozer', moveIds: ['coldPress', 'heavyBlow', 'quench', 'rockToss'] },
        ],
        lines: {
          intro: "Flex all you want. It won't change a thing.",
          again: "Same as last time, then. Good. I like things the same.",
          won: "Hm. Solid work. No complaints.",
          field: "That sets it. What you are is what you get.",
          last: "One left. One's plenty.",
        },
      },
      {
        id: 'gym:steel:rematch',
        art: 'greta-rewritten',
        team: [
          { heroId: 'valor', moveIds: ['oathstrike', 'onslaught', 'momentumSwing', 'shieldBash'], form: 0, item: 'ironGauntlet' },
          { heroId: 'sentinel', moveIds: ['coldSteel', 'bodyBlow', 'provoke', 'rampart'], form: 0, item: 'juggernautPlate' },
          { heroId: 'ironWarden', moveIds: ['wallStrike', 'livingWall', 'metallicBlade', 'bastion'], form: 0, item: 'kiteShield' },
          { heroId: 'gallant', moveIds: ['fullTilt', 'onslaught', 'momentumSwing', 'parry'], form: 1, item: 'rendingAxe' },
          { heroId: 'ferra', moveIds: ['ferrousCrush', 'overheat', 'thunderbolt', 'arcPulse'], form: 1, item: 'teslaCoil' },
          { heroId: 'dozer', moveIds: ['coldPress', 'coldSteel', 'bodyCrush', 'shieldBash'], form: 0, item: 'railCannon' },
        ],
        lines: {
          intro: "I don't rust. I checked. I check every day.",
          again: "You changed something. I can tell. Put it back.",
          won: "Huh. That one left a dent. I felt it, too. Take Dozer. He never did like standing still.",
          field: "Set. Nothing moves now. Nothing has to.",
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
    bouts: [
      {
        id: 'gym:arcane',
        art: 'fitz',
        team: [
          { heroId: 'zenith', moveIds: ['manaFont', 'magicBolt', 'focus', 'barrier'] },
          { heroId: 'pixie', moveIds: ['resonantBolt', 'infuse', 'magicBolt', 'focus'], fromPlace: 1 },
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
    id: 'spirit',
    reader: 'Edith',
    element: 'Spirit',
    dungeonId: 'holySanctum',
    fieldEffectId: 'stasisBubble',
    signatureHeroId: 'tarry',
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
          intro: 'No rush, dear. The slow ones go first here.',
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
];
