// First-time tips — CONTENT. Mechanism is src/run/tips.ts; design notes are docs/tutorial.md.
//
// EDITING THIS FILE
//   - Tips are plain game-UI text, not dialogue: nobody is speaking, so no "we", no in-world
//     voice. Say what the thing is and what the player does with it, then stop.
//   - Keep a page to one or two short sentences. A tip that needs a fourth page is two tips.
//   - `SCREEN_TIPS` keys are the ids App.tsx asks for (`SCREEN_TIP_IDS` in run/tips.ts); a
//     test fails if either side has an id the other does not.
//   - `FIGHT_TIPS` are checked at the top of every command phase. Order is priority order.
//   - A page may print a move row's own mark inline: the kinds `[physical]`, `[magical]`, `[heal]`,
//     `[buff]`, `[debuff]`; the arrows `[super]`, `[resist]`; the seats' bars `[single]`, `[spread]`,
//     `[random]`; the figures `[self]`, `[ally]`, `[foe]`. A misspelt token prints literally and
//     fails `test/tips.test.ts`.

import type { InstallPlatform } from '../run/installHint';
import type { FightTip, ScreenTipId, Tip } from '../run/tips';

/**
 * The one piece of lore (docs/lore.md "The fall"), one line a tap. Nothing plays it now: the fall it
 * stood under went with A Tale of Valor's prologue. Everything else the run says about itself it says in its
 * own beats (the arrival, the seal). Told as a story already over: the run is the telling.
 */
export const LORE_LINES: readonly string[] = [
  'One day, pure calamity fell upon our land.',
  'It spread into everything it touched.',
  'Rivers ran black, and crops turned to rot.',
  'Heroes from every walk of life rose to face it.',
  'Not all of them came home.',
  'This is the story of how they sealed the Titan.',
];

/** What a run is, ahead of the tutorial's first fight. The one tip allowed "our": it answers the opening's heroes. */
export const WELCOME_TIP: Tip = {
  id: 'tutorial.welcome',
  title: 'Welcome to',
  look: 'welcome',
  pages: ["Our heroes are trapped inside the Inkmaster's book. Fight your way to the end to free them."],
};

function tip(id: string, title: string, ...pages: string[]): Tip {
  return { id, title, pages };
}

export const SCREEN_TIPS: Readonly<Record<ScreenTipId, Tip>> = {
  bench: tip(
    'bench',
    'Your Bench',
    'The enemy sends out its leads first. Tap two heroes to answer them. The rest wait on the bench, regaining Mana every round.',
    'A green arrow means that hero has the type advantage over the enemy above it. A red arrow means the enemy has it.',
    "Switch swaps in a benched hero before anyone moves, using that hero's turn. Once half your side is knocked out, you can't switch anymore."
  ),
  item: tip(
    'item',
    'Items',
    'Choose which hero gets this item.',
    'Each hero holds one. It goes off on its own, free, once that hero does what the card asks. A hero greyed out has no move that does it.',
    'Giving an item to a hero who already holds one replaces it, and the old item is lost.'
  ),
  library: tip(
    'library',
    'The Library',
    'That was one page. A run is a whole book: draft a team, then fight through five chapters, each ending on a *Guardian*, to the *Last Page*.',
    'Lose, and the run is over. The next one starts a fresh book, with new heroes to draft.'
  ),
};

/**
 * Checked at the top of every command phase; the first unseen one whose conditions all hold is
 * shown. A page may carry a staged picture (src/data/tipScenes.ts) with ONE thing ringed, so the
 * words name that thing — "a move's arrows", never "the number".
 */
/** The round, taught by the Story prologue too (App marks it seen when the prologue is done). */
export const FIGHT_BASICS_TIP_ID = 'fight.basics';

export const RUNES_TIP_ID = 'fight.runes';

/** The Rune's three rules, a page each; How to Play's Rune page opens with them. */
export const RUNE_PAGES: readonly string[] = [
  "- *Runes* [rune] stack on a foe, up to *three*.\n- They do nothing until they're *set off*. More Runes, a bigger blast.",
  '- When an *Arcane* hero *Rests*, every Rune on the other side goes off.\n- Rest comes last, so a Rune written this round goes off too.',
  "- Some moves *set off* the Runes on the foe they hit, each in its own way: damage, lower stats or stolen Mana.\n- Pick one, and each foe shows what its Runes will do.",
];

export const FIGHT_TIPS: readonly FightTip[] = [
  {
    id: FIGHT_BASICS_TIP_ID,
    title: 'Combat',
    when: {},
    pages: [
      'Each round, choose a move and a target for both heroes on the field. Then the round plays out in Speed order.',
      'A move costs the Mana in its gem, paid from the thin blue line under the name. Everyone regains some each round, and Rest recovers all of it.',
      "The arrows under a move's number show how it hits each enemy: [super] double, [resist] half. [single] hits one enemy, [spread] hits both. Hold a move to read what it does.",
    ],
  },
  {
    id: 'fight.ink',
    title: 'Ink',
    when: { foeTypes: ['Ink'] },
    pages: ["*Ink* is the Inkmaster's own type. Its moves hit every hero for [super] double damage, whatever the hero's type."],
  },
  { id: RUNES_TIP_ID, title: 'Runes', when: { fieldStatus: 'Rune' }, pages: RUNE_PAGES },
];

/**
 * The first-launch install card (run/installHint.ts), per platform. `steps` are numbered; a
 * `[share]` or `[menu]` token prints the browser's own glyph. Android's `steps` are the fallback
 * for a browser that never offered its install dialog — when it does, the card is one button.
 */
export const INSTALL_CARD: Readonly<Record<InstallPlatform, { title: string; lead: string; steps: readonly string[]; note?: string }>> = {
  ios: {
    title: 'Install Twofold Heroes',
    lead: 'Twofold Heroes plays best installed as a full screen app.',
    steps: ['Tap [share] Share in the browser bar.', 'Scroll down and tap Add to Home Screen.', 'Open Twofold Heroes from the new icon.'],
    note: "Progress in the browser doesn't carry over to the Home Screen app, so add it before you play.",
  },
  android: {
    title: 'Install Twofold Heroes',
    lead: 'Twofold Heroes plays best installed as a full screen app.',
    steps: ['Tap [menu] at the top right of the browser.', 'Tap Install app or Add to Home screen.', 'Open Twofold Heroes from the new icon.'],
  },
  inApp: {
    title: 'Open in Your Browser',
    lead: "This page is open inside another app, which can't save Twofold Heroes to your home screen.",
    steps: ['Tap [menu] or [share] in this app.', 'Choose Open in browser (Safari or Chrome).'],
  },
};
