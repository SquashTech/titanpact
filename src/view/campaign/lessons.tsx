import { useEffect, useState } from 'react';
import { rosterHeroes } from '../../data/content';
import { erasersOnSale, isGuided, partyEntries, type CampaignState } from '../../run/campaign';
import { canPourAny, essenceTypeOf, stepsHeld } from '../../run/essence';
import { formStatus, formsFor } from '../../run/campaignForms';
import { equipment } from '../../data/equipment';
import { Coach, type CoachStep } from './Coach';
import { PALETTE_PRICE, shopOpen } from '../../run/campaignShop';

// A system's first lesson (docs/campaign.md §15): the glove walks one tap at a time, raised the first
// time the system has something to do, and taught once.

interface Lesson {
  id: string;
  /** Whether the lesson has something to show now. */
  ready: (state: CampaignState) => boolean;
  /** Deepest first: the glove takes the first whose point is on screen, and the first one's tap ends the lesson. */
  steps: (state: CampaignState) => CoachStep[];
  /** Waits for the next visit to camp when another lesson was just taught. */
  apart?: boolean;
}

const pourable = (state: CampaignState) => partyEntries(state).find((e) => canPourAny(state, e, rosterHeroes[e.heroId]));
const poured = (state: CampaignState) => partyEntries(state).find((e) => stepsHeld(e) > 0);
const evolvable = (state: CampaignState) => state.roster.find((e) => formsFor(e.heroId).some((f) => formStatus(state, e, f.id).kind === 'ready'));
const nameOf = (rosterId: string | undefined, state: CampaignState) => {
  const entry = state.roster.find((e) => e.rosterId === rosterId);
  return entry ? rosterHeroes[entry.heroId].name : 'this hero';
};

const LESSONS: readonly Lesson[] = [
  {
    id: 'items',
    ready: (state) => state.items.length > 0 && state.roster.every((e) => e.equipment.length === 0),
    steps: (state) => {
      const entry = partyEntries(state)[0];
      const name = nameOf(entry?.rosterId, state);
      const item = equipment[state.items[0]]?.name ?? 'it';
      return [
        { point: '.cmp-item-give', line: `Give it to ${name}.` },
        { point: '.cmp-item-tile', line: 'Items work on their own in a fight. Tap one to see it.' },
        { point: `.cmp-card-slot[data-roster="${entry?.rosterId}"] .cmp-held-sticker`, line: 'Each hero holds one item, hanging under its card. Tap the empty ring.' },
        { point: '.cmp-tab[data-tab="party"]', line: `You found a ${item}! Let me show you how items work.` },
      ];
    },
  },
  {
    id: 'essence',
    apart: true,
    ready: (state) => state.roster.every((e) => stepsHeld(e) === 0) && !!pourable(state),
    steps: (state) => {
      const entry = pourable(state);
      const name = nameOf(entry?.rosterId, state);
      const type = entry ? essenceTypeOf(rosterHeroes[entry.heroId]) : '';
      return [
        { point: '.cmp-ess-tube:not(.is-off)', free: true, line: `Each tap spends ${type} essence to raise one of ${name}'s stats, for good. Pick whichever you like, or save it for later.` },
        { point: '.cmp-tab[data-tab="essence"]', line: "You've found essence! It makes heroes of its element stronger." },
      ];
    },
  },
  {
    id: 'eraser',
    ready: (state) => erasersOnSale(state) && state.erasers > 0 && !!poured(state),
    steps: (state) => {
      const entry = poured(state);
      const name = nameOf(entry?.rosterId, state);
      return [
        { point: '.cmp-erase-button', free: true, line: 'An eraser undoes every raise on a hero and gives all the essence back.' },
        { point: '.cmp-sheet .tab-button[data-tab="essence"]', free: true, line: 'The eraser is on the Essence page.' },
        { point: `.cmp-card-slot[data-roster="${entry?.rosterId}"] .cmp-card-menu .is-info`, free: true },
        { point: `.cmp-card-slot[data-roster="${entry?.rosterId}"] .cmp-card`, free: true, line: `Want to rebuild ${name}? Open their sheet.` },
        { point: '.cmp-tab[data-tab="party"]', free: true, line: 'You found an eraser! It lets you redo a hero.' },
      ];
    },
  },
  {
    id: 'shrine',
    ready: (state) => !!evolvable(state),
    steps: (state) => {
      const entry = evolvable(state);
      const name = nameOf(entry?.rosterId, state);
      return [
        { point: '.cmp-altar-go', free: true, line: 'Evolve now, or come back whenever you like. The sigil keeps.' },
        { point: '.cmp-altar .cmp-form.is-ready', free: true, line: 'Pick a form. It spends the sigil, and once a form is open, switching to it is free.' },
        { point: `.cmp-shrine-ready[data-roster="${entry?.rosterId}"]`, line: `See that glow? ${name} is ready. Tap ${name}.` },
        { point: '.cmp-door-shrine', line: `${name} can evolve! A Guardian's sigil opens a new form at the Shrine.` },
        { point: '.cmp-tab[data-tab="base"]', line: `${name} can evolve! Let me show you how.` },
      ];
    },
  },
  {
    id: 'shop',
    ready: (state) => shopOpen(state),
    steps: () => [
      { point: '.cmp-shop-ware', free: true, line: 'Tap one to see it. What you buy goes with your items.' },
      { point: '.cmp-tab[data-tab="shop"]', free: true, line: 'The Shop is open! Coins buy items there, and erasers once you find them.' },
    ],
  },
  {
    id: 'looks',
    apart: true,
    ready: (state) => state.lessons.includes('shop') && state.paint >= PALETTE_PRICE && Object.keys(state.looks).length === 0,
    steps: (state) => {
      const entry = partyEntries(state)[0];
      const name = nameOf(entry?.rosterId, state);
      return [
        { point: '.cmp-look.is-locked', free: true, line: `Tap a Palette to try it on. If you like it, paint ${name} for good.` },
        { point: '.cmp-sheet .tab-button[data-tab="looks"]', free: true, line: 'Palettes have their own page.' },
        { point: `.cmp-card-slot[data-roster="${entry?.rosterId}"] .cmp-card-menu .is-info`, free: true },
        { point: `.cmp-card-slot[data-roster="${entry?.rosterId}"] .cmp-card`, free: true, line: `Open ${name}'s sheet.` },
        { point: '.cmp-tab[data-tab="party"]', free: true, line: "You've got enough paint for a Palette! Let me show you." },
      ];
    },
  },
];

/** The lesson to teach now, if any: never inside the guided opening. */
export function lessonFor(state: CampaignState, justTaught = false): Lesson | null {
  if (isGuided(state)) return null;
  return LESSONS.find((l) => !state.lessons.includes(l.id) && l.ready(state) && !(justTaught && l.apart)) ?? null;
}

const OPEN_OVERLAY = '.log-overlay, .cmp-sheet';

/** Runs one lesson: re-finds its step as the screen changes, and calls `onTaught` on the last tap. */
export function LessonCoach({ lesson, state, speaker, onTaught }: { lesson: Lesson; state: CampaignState; speaker: string; onTaught: () => void }) {
  const steps = lesson.steps(state);
  const [at, setAt] = useState(steps.length - 1);
  const key = steps.map((s) => s.point).join('|');

  useEffect(() => {
    const find = () => {
      const i = steps.findIndex((s) => document.querySelector(s.point));
      // Not begun over a sheet or a picker left open: it waits until that closes.
      setAt(i === steps.length - 1 && document.querySelector(OPEN_OVERLAY) ? -1 : i);
    };
    find();
    const timer = window.setInterval(find, 150);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    const last = steps[0].allow ?? steps[0].point;
    const done = (e: Event) => {
      const target = e.target as Element | null;
      // On the finished tap, after its own work lands: ended on the press, the next lesson's glove rose
      // over the button before the release and ate the click.
      if (target?.closest?.(last)) return void window.setTimeout(onTaught, 0);
      const step = at >= 0 ? steps[at] : null;
      if (step?.free && !target?.closest?.(step.allow ?? step.point)) window.setTimeout(onTaught, 0);
    };
    document.addEventListener('click', done, true);
    return () => document.removeEventListener('click', done, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, at]);

  // Nothing of it on this screen: no glove and no line.
  return at < 0 ? null : <Coach step={steps[at]} guideHeroId={speaker} />;
}
