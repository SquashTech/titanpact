// The Rules — CONTENT (docs/the-sky.md §2c). The book is whole from the start, in chapters that follow
// the tutorial's order (docs/the-tutorial.md). Same voice and tokens as the tips
// (src/data/tips.ts); a page's pictures are keyed by its id in tipScenes.ts.
// A page that lists rules lists them: a line opening `- ` is a bullet.

import type { ManualMode, ManualPage } from '../run/manual';
import { statuses } from './statuses';
import { fieldEffects } from './fieldEffects';
import { fieldOwner, markOwner } from './elementLines';
import { RUNE_PAGES } from './tips';

const MOVE = 'chapter.move';
const MANA = 'chapter.mana';
const TYPES = 'chapter.types';
const SPREAD = 'chapter.spread';
const KINDS = 'chapter.kinds';
const BURN = 'chapter.burn';
const SWITCH = 'chapter.switch';
const GEAR = 'chapter.gear';
const GEMS = 'chapter.gems';
const RECRUITS = 'chapter.recruits';
const OPEN = 'chapter.open';
/** The book's chapters, in the tutorial's order; the pages about a run follow them. */
export const MANUAL_CHAPTERS = [MOVE, MANA, TYPES, SPREAD, KINDS, BURN, SWITCH, GEAR, GEMS, RECRUITS, OPEN] as const;
/** A page about a run, in no chapter. */
const RUN = null;

function page(id: string, title: string, lesson: string | null, emblem: readonly string[], ...pages: string[]): ManualPage {
  return { id: `howto.${id}`, title, ...(lesson ? { lesson } : {}), emblem, pages };
}

/** A page true only of the shelved roguelike. */
const runPage = (...args: Parameters<typeof page>): ManualPage => ({ ...page(...args), mode: 'run' });
/** A page true only of the campaign. */
const campPage = (id: string, ...rest: Parameters<typeof page> extends [string, ...infer R] ? R : never): ManualPage => ({ ...page(`camp.${id}`, ...rest), mode: 'campaign' });

/** The lesson that teaches a status, where one does. */
const TAUGHT_BY: Readonly<Record<string, string>> = { Burn: BURN };

/** A status's page, in bullets. A status not here reads its own description, a bullet a sentence. */
const STATUS_WORDS: Readonly<Record<string, readonly string[]>> = {
  Burn: [
    '- At each round end: *15%* of max HP, then *8%*, then *4%*, then out.\n- Another Burn lights it again.\n- *Rest*, *switching* or *Cleanse* puts it out.',
    "- Under *Scorched Land* it doesn't fade.",
  ],
  Poison: [
    '- At each round end: *4%* of max HP, then *8%*, then *12%*, rising up to *20%*.\n- Another Poison does nothing while one runs.',
    '- *Switching out* cures it.',
  ],
  Bleed: [
    "- Loses *6%* of max HP at every round end.\n- It lasts until something clears it. Switching doesn't.",
    "- Under *Blood Moon* a Bleeding hero can't be healed, and hits on it heal the attacker.",
  ],
  Freeze: ["- *Halves* the hero's Speed.\n- Switching out clears it.", '- Under *Downpour* hits on a Frozen hero deal *30%* more damage.'],
  Daze: [
    "- A *Dazed* hero can't attack for the rest of the round.\n- It can still *switch* or *Rest*.",
    '- It only lands if it comes *before* the hero moves: the faster hero dazes.',
  ],
  Renew: [
    '- Heals *10%* of max HP at each round end, for *3 rounds*.\n- Another Renew sets it back to 3.\n- It stays through switching and Cleanse.',
    '- Under *Verdant Earth* a hero on the field with Renew also gains ATK ▲ and INT ▲ each round end.',
  ],
  Shield: [
    "- *Extra health* that takes a move's hits before HP does.\n- A hit that empties it *breaks* it.\n- It can't hold more than the hero's max HP.",
    "- *Burn*, *Bleed* and a move's own cost go *straight through* it.",
  ],
  Rune: [
    ...RUNE_PAGES,
    "- Going off *spends* them all.\n- They don't fade, but *switching out* clears them.\n- A boss loses *half* as much HP.\n- Under *Magical Surge* a move writes *two* at a time.",
  ],
  Sunder: ["- Its *Shield* and its *raised stats* are gone.\n- It can gain neither until the end of the *next round*.\n- Switching out clears it.", '- Its lowered stats stay lowered.'],
  Barrier: ['- Every move the *other side* aims at this hero turns away, for the rest of the round.\n- Its partner can still reach it.'],
  Provoke: ['- *Single-target* moves aimed at either hero on its side hit this hero instead.\n- *Spread* moves are not pulled in.\n- It lasts until the round ends.'],
  Haunt: [
    '- A Haunted hero *moves last*, whatever its Speed or priority.\n- It lasts this round and the next.\n- Switching clears it.',
    "- When the *Witching Hour* runs out, every Haunted hero is *knocked out*. *Switch out* before midnight to save it.\n- A Haunted hero can't set another field over it.",
  ],
  IceShell: ["- Whoever's hit *breaks* this hero's Shield is *Frozen*.\n- It is spent when it fires."],
  Beheld: ["- The Inkmaster has underlined this hero: a *Strike Through* is coming.\n- Switching out rubs the line away. A Shield takes the hit first."],
  Poised: ["- The hero's *next attack* goes ahead of moves it would otherwise follow.\n- Then it's spent.\n- It waits until used, but switching clears it."],
  DrawnBlade: ["- The hero's *next Slice* goes ahead of moves it would otherwise follow.\n- Then it's spent.\n- Switching clears it."],
  Ambush: ["- The hero's *next attack* hits harder: the badge's number is added to its power, whatever its type.\n- Then it's spent.\n- It waits until used, but switching clears it."],
  Edge: ["- Every *Slice* this hero uses hits harder: the badge's number is added to its power, whatever its type.\n- It lasts the whole fight, through switching."],
  Crescendo: ["- For *this round*, every *Arcane* move this hero uses hits harder by the badge's number.\n- It's gone when the round ends."],
  Grace: ["- Every *heal* this hero casts heals more: the badge's number is added to its power.\n- It lasts the whole fight, through switching."],
  Aim: ["- Every *Arrow* this hero looses hits harder: the badge's number is added to its power, whatever its type.\n- It lasts the whole fight, through switching."],
};

/** A description as bullets, a sentence each. */
function asBullets(description: string): string {
  return description
    .split(/(?<=\.)\s+(?=[A-Z])/)
    .map((sentence) => `- ${sentence}`)
    .join('\n');
}

function statusPage(statusId: string): ManualPage {
  const status = statuses[statusId];
  const owner = markOwner(statusId);
  return {
    id: `howto.status.${statusId}`,
    title: status.name,
    ...(TAUGHT_BY[statusId] ? { lesson: TAUGHT_BY[statusId] } : {}),
    emblem: owner ? [`status:${statusId}`, `type:${owner}`] : [`status:${statusId}`],
    pages: withLead(owner ? `*${owner}*'s mark: only its moves put it on a foe.` : null, STATUS_WORDS[statusId] ?? [asBullets(status.description ?? '')]),
  };
}

/** A field's page: whose it is, then its rule. */
function fieldPage(fieldId: string): ManualPage {
  const field = fieldEffects[fieldId];
  const owner = fieldOwner(fieldId);
  const whose = owner === 'Ink' ? "The *Inkmaster*'s field." : owner ? `*${owner}*'s field.` : null;
  return {
    id: `howto.field.${fieldId}`,
    title: field.name,
    emblem: owner ? [`field:${fieldId}`, `type:${owner}`] : [`field:${fieldId}`],
    pages: withLead(whose, [asBullets(field.description)]),
  };
}

/** A lead line on top of the first page, so each page keeps its picture. */
function withLead(lead: string | null, pages: readonly string[]): string[] {
  return lead ? [`${lead}\n${pages[0]}`, ...pages.slice(1)] : [...pages];
}

const FIELD_PAGES = Object.keys(fieldEffects).map(fieldPage);

/** Every status a fighter can carry, an Elemental Force aside: those are an item's, read on the item. */
const STATUS_PAGES = Object.values(statuses)
  .filter((status) => status.id !== `${status.forceType}Force` && status.description)
  .map((status) => statusPage(status.id));

const taughtIn = (lesson: string) => STATUS_PAGES.filter((p) => p.lesson === lesson);

export const MANUAL_PAGES: readonly ManualPage[] = [
  page(
    'combat',
    'Turn by Turn',
    MOVE,
    ['stat:speed'],
    'Each round, pick a *move* for each hero, then *who it hits*.',
    '- The round plays out *fastest first*.\n- *Tap* a fighter to read it.\n- *Hold* a move to read all of it.'
  ),
  page('mana', 'Mana', MANA, ['stat:manaPool'], '- A move costs the *Mana* in its gem.\n- Every hero regains some each round.'),
  page(
    'targets',
    'Single and Spread',
    SPREAD,
    ['glyph:spread'],
    'The bars under a move show who it hits:\n- [single] the *one* foe you pick\n- [spread] *both* foes, each at full power'
  ),
  page(
    'reach',
    'Who It Reaches',
    RUN,
    ['glyph:spread'],
    'Figures show who an effect reaches:\n- [self] the hero using it\n- [ally] your side\n- [foe] an enemy',
    'A move that hits everyone also shows [ally]: it hits your partner too.'
  ),
  page(
    'stages',
    'Buffs and Debuffs',
    RUN,
    ['kind:buff', 'kind:debuff'],
    "- [buff] A *buff* raises a stat for the rest of the fight.\n- [debuff] A *debuff* lowers an enemy's.",
    '- An arrow beside a stat shows it was raised or lowered.\n- Arrows stay through a switch.',
    '[stages]'
  ),
  page(
    'types',
    'Types',
    TYPES,
    ['arrow:super', 'arrow:resist'],
    'The arrows under a move show how hard it hits each foe:\n- [super] *double*\n- [resist] *half*\n- two arrows: *four times*, or a *quarter*',
    "- The icon before a move's name is its type.\n- A move of the hero's own type hits *25%* harder."
  ),
  page(
    'sense',
    'Sensing Danger',
    TYPES,
    ['arrow:super'],
    '- A hero that *shudders* over a *red ring* senses a *super effective* hit coming at it this round.\n- No shudder: nothing super effective is aimed at it.',
    '- *Switch* it out, *protect* it, or knock the attacker out *before* it moves.'
  ),

  page(
    'bench',
    'Switching',
    SWITCH,
    ['glyph:switch'],
    '- *Switch* brings in a hero from the *bench*, before anyone moves.\n- Arriving uses its turn.\n- Benched heroes *regain Mana* every round.'
  ),
  page(
    'kinds',
    'Physical and Magical',
    KINDS,
    ['kind:physical', 'kind:magical'],
    '- [physical] *Physical*: Attack against Defense.\n- [magical] *Magical*: Intelligence against Wisdom.\n- Tap a foe to find the defense it lacks.'
  ),
  page('rest', 'Rest', MANA, ['node:restReward'], '- Short of Mana? *Rest*.\n- It skips the turn and *refills all its Mana*.'),
  page(
    'statuses',
    'Status Effects',
    BURN,
    ['status:Burn', 'status:Shield'],
    '- A *status* lasts, marked beside a fighter. Some help, some harm.\n- *Pips* count its rounds. A *number* is its strength.\n- *Tap* a fighter to read them.'
  ),
  ...taughtIn(BURN),

  page(
    'leads',
    'Leads',
    OPEN,
    ['glyph:leads'],
    '- The enemy sends out two *leads* first.\n- Tap two heroes to answer. The rest wait on the bench.',
    '- A *green* arrow: your hero hits the foe above it hard.\n- A *red* arrow: that foe hits your hero hard.'
  ),
  {
    ...page(
      'passives',
      'Passives',
      OPEN,
      ['passive:waystone'],
      '- Every hero has a *passive*. It works *by itself*, and its name shows when it fires.\n- *Tap* a hero to read it.\n- It affects each hero at most *once a round*.'
    ),
  },
  runPage(
    'map',
    'The Map',
    RUN,
    ['node:fight'],
    '- Tap a place ahead to read what happens there.\n- Tap it again to go.',
    'The track across the top shows the way to the Guardian, and how many stops are left before it.'
  ),
  runPage(
    'items',
    'Items',
    GEAR,
    ['node:equipmentReward'],
    '- Each of the *six places* in your party holds one item. Swap a hero out and the item *stays in that place* for whoever comes in.\n- An item is a move its hero uses *free*, on top of its own move.',
    '- An item fills as its hero *spends Mana*. Once full it can be used, and using it empties it.\n- Every item starts *empty* in every fight. The rarer ones take more Mana to fill.'
  ),
  runPage(
    'levels',
    'Levels and Moves',
    RUN,
    ['resource:xp'],
    '- Every hero on your roster gains XP from each won fight, *benched heroes too*.',
    "- Each level can raise a hero's stats.\n- New moves come from *ranks*: collect copies of a hero to rank it up.\n- A hero carries *four* moves; the rest wait on its Moves page."
  ),
  runPage(
    'wounds',
    'Wounds',
    RUN,
    ['stat:hp'],
    '- *HP* and *Mana* carry over from fight to fight within a chapter.\n- Benched heroes still regain Mana in a fight.',
    '- A knocked-out hero sits out.\n- It stands again at a *Rest* site or the *next chapter*.'
  ),

  page('heals', 'Heals', RUN, ['kind:heal'], "- [heal] A *heal* restores an ally's HP.\n- It grows with the healer's *Wisdom*.\n- It can't raise a hero who has been knocked out."),
  runPage(
    'packs',
    'Packs',
    RUN,
    ['node:packReward'],
    '- A *pack* holds *15* copies of three heroes, and you keep every one.\n- Each pack is one kind of hero: *Fighters*, *Casters*, *Supports*, *Tanks*, or one type.',
    'Two packs wait in every chapter. Choose one.'
  ),
  runPage(
    'fork',
    'Hero Fights',
    RUN,
    ['node:skirmish'],
    '- At a *hero fight*, pick which type of heroes to fight.\n- Win, and take *3 copies* of one hero you beat.',
    'Tap the tile to see the three types on offer.'
  ),
  runPage(
    'recruit',
    'Recruiting',
    RECRUITS,
    ['node:recruitReward'],
    '- At a *Recruit*, pick one of three types.\n- A hero of that type from your deck joins, at your level.',
    '- Your roster holds *six*.\n- For a seventh, one has to leave.'
  ),

  runPage(
    'journey',
    'The Infinite',
    RUN,
    ['node:boss'],
    "- Each chapter ends with a *Guardian*.\n- Defeat all five to lock the seal, then win one last fight.",
    'If all your heroes fall, the run is over.'
  ),
  runPage(
    'ranks',
    'Copies and Ranks',
    GEMS,
    ['node:copyReward'],
    '- Copies of a hero fill its bar. A full bar is a new *rank*.\n- Every rank pays: a *move*, more *HP and MP*, or something bigger.',
    '- At rank *4*, the hero Evolves.\n- Its *signature* move comes at rank 5, 7 or 9.\n- At rank *10*, its passive grows stronger.'
  ),
  runPage(
    'shop',
    'The Shop',
    RUN,
    ['node:shop'],
    'The last stop before every *Guardian*. Fights pay *Pages*, and the Shop is where you spend them.',
    '- *Hero copies*: four of one hero.\n- An *item*, priced by its rarity.\n- A *pack*: 15 copies of three heroes.',
    'A reroll redraws the shelf, and costs one more Page each time.'
  ),
  page(
    'ancient',
    'Ink',
    RUN,
    ['type:Ink'],
    '- The *Inkmaster*’s own pieces are *Ink*: his Hands.\n- An Ink move hits every other type *super effectively* (2×).',
    'Every type hits Ink at normal strength (1×), so no matchup protects you from it.'
  ),
  runPage('banner', 'The Hoard', RUN, ['glyph:banner'], '- Beating a Guardian opens its *Hoard*.\n- Pick *two* of *four* of the rarest items, and a hero for each.'),
  runPage(
    'nextAct',
    'The Next Chapter',
    RUN,
    ['glyph:road'],
    '- Each chapter takes you somewhere new, never the same place twice.\n- Each place is home to different types of Doodles and heroes.'
  ),
  page(
    'lockIn',
    'No Way Out',
    RUN,
    ['glyph:lock'],
    "- Once *half* a side has been knocked out, it *can't switch* anymore.\n- A fallen hero is still replaced from the bench."
  ),
  page(
    'field',
    'Field Effects',
    RUN,
    ['field:scorchedLand'],
    '- A *Field Effect* changes the rules for everyone until its pips run out.\n- Tap it to read it.',
    '- Only one is up at a time.\n- A different one replaces it.\n- Each element sets *one*.'
  ),
  ...FIELD_PAGES,
  page(
    'marks',
    'Marks',
    RUN,
    ['status:Burn', 'status:Bleed'],
    '- Each element has one *mark*: a status only its moves put on a foe.\n- See the mark, and you know which element is at work.',
    '- *Basic* has no mark.\n- Shield, heals and buffs belong to every element.'
  ),
  runPage(
    'inkmaster',
    'The Inkmaster',
    RUN,
    ['glyph:clock'],
    '- Leave one foe standing and the *Inkmaster* grows impatient: every *3* rounds it sends a stronger one in.\n- From round *20*, its side grows *stronger* every round.',
    'A fight you are winning is best finished.'
  ),
  runPage(
    'cycles',
    'Cycles',
    RUN,
    ['glyph:cycle'],
    '- Clearing a run opens the next *Cycle*, each harder than the last.\n- From Cycle II, the heroes who first cleared it stand beside its Guardians, and the Guardians wake.'
  ),
  ...STATUS_PAGES.filter((p) => !p.lesson),

  campPage(
    'items',
    'Items',
    GEAR,
    ['node:equipmentReward'],
    "- Each hero holds *one* item, given in the *Party* tab.\n- It works *by itself*, on top of the hero's own move, each time its hero does what the card asks.",
    "- Items change hands freely at camp, and never once the party has set out."
  ),
  campPage(
    'essence',
    'Essence',
    GEMS,
    ['type:Fire'],
    "- Every foe beaten leaves *essence* of its own element. The first clear of a rank pays more, in an element you pick.\n- Spend it in the *Essence* tab. *Every hero* of an element has all of it to spend, so one hero's moves never cost another's.",
    '- *Gems* raise a stat. *Moves* are learned for good.\n- Buy one to reach the next above it.',
    "- Two roads climb the tree, and each ends in a new *form*.\n- Finish the whole tree and the hero's *passive* grows stronger."
  ),
  campPage(
    'moves',
    'Four Moves',
    GEMS,
    ['kind:physical', 'kind:magical'],
    '- A hero takes *four* moves into battle. The rest wait beside its tree.\n- Tap a move under the tree to swap it, for free.'
  ),
  campPage(
    'recruit',
    'Recruiting',
    RECRUITS,
    ['node:recruitReward'],
    '- The Inkmaster holds lost heroes in the chapters, one on a path, past the *Rest*. Beat one to free it.\n- Clear the chapter to *keep* it. Fall first, and the ink takes it back. On a map, the win alone keeps it.\n- Wash off the ink with *Paint* and it joins you. Each hero costs more than the last, up to a limit. One you can\'t pay for yet waits at camp.\n- Each rank holds only so many. A blot on its page is a hero still *lost*.',
    '- *Six* go out together. Everyone else stays at camp, and you can change the six there.'
  ),
  campPage(
    'levels',
    'Levels',
    RUN,
    ['resource:xp'],
    '- All six in the party gain XP from each won fight, *benched heroes too*. Heroes left at camp gain none.\n- Each level raises stats.',
    '- Foes far *below* a hero teach it little. Foes *above* it teach it more.\n- *Exp. Candy* lifts a hero a level, up to your strongest.'
  ),
  campPage(
    'wounds',
    'Wounds and Rest',
    RUN,
    ['stat:hp'],
    '- *HP* carries over from fight to fight. *Mana* is full at the start of each.\n- A knocked-out hero sits out.',
    '- A *Rest* heals everyone and stands the fallen up.\n- Paint found on the road is lost if the party falls. XP and essence are always kept.'
  ),
  campPage(
    'chapters',
    'Chapters and Ranks',
    RUN,
    ['node:boss'],
    '- Each chapter ends with a *Guardian*. Beat it at Rank I, then its *Reader*, to open the next.\n- Every rank above is harder, and pays more.'
  ),
  campPage(
    'readers',
    'Readers',
    RUN,
    ['node:boss'],
    '- A *Reader* commands Heroes, just like you, and builds a team around *one element*.\n- They play *smarter* than anyone else in the book: two Heroes on one target, switches, and hits aimed at your weaknesses.',
    '- Losing to one costs *nothing*.\n- Once the book is finished, each wants a *rematch*. Win it and their own Hero joins you.'
  ),
  campPage('inkmaster', 'The Inkmaster', RUN, ['glyph:clock'], '- From round *20*, the Inkmaster makes his side *stronger* every round.', 'A fight you are winning is best finished.'),
];

/** The book as one game reads it, the campaign's own pages ahead of the shared glossary. */
export function manualPagesFor(mode: ManualMode): readonly ManualPage[] {
  const book = MANUAL_PAGES.filter((p) => !p.mode || p.mode === mode);
  return mode === 'run' ? book : [...book.filter((p) => p.mode), ...book.filter((p) => !p.mode)];
}

const BY_ID: Readonly<Record<string, ManualPage>> = Object.fromEntries(MANUAL_PAGES.map((p) => [p.id, p]));

/** A page by id (`howto.mana`), for a lesson's cue to show. Throws on a typo: a cue must name a real page. */
export function manualPage(id: string): ManualPage {
  const found = BY_ID[id];
  if (!found) throw new Error(`No How to Play page ${id}`);
  return found;
}
