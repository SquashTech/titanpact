import { useEffect, useState } from 'react';
import { rosterHeroes } from '../../data/content';
import { erasersOnSale, isGuided, partyEntries, type CampaignState } from '../../run/campaign';
import { canPourAny, essenceTypeOf, stepsHeld } from '../../run/essence';
import { formStatus, formsFor } from '../../run/campaignForms';
import { equipment } from '../../data/equipment';
import { Coach, type CoachStep } from './Coach';
import { LOOK_PRICE, shopOpen } from '../../run/campaignShop';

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
        { point: '.cmp-sheet-item .cmp-item-medal-slot', line: 'Each hero holds one item. You can change it here, or just before you set out. Tap the slot.' },
        { point: `.cmp-card-slot[data-roster="${entry?.rosterId}"] .cmp-card-menu .is-info` },
        { point: `.cmp-card-slot[data-roster="${entry?.rosterId}"] .cmp-card`, line: `Open ${name}'s sheet.` },
        { point: '.cmp-tab[data-tab="party"]', line: `You found a ${item}! Let me show you how items work.` },
      ];
    },
  },
  {
    id: 'itemsTab',
    ready: (state) => state.lessons.includes('items') && state.items.length + state.roster.filter((e) => e.equipment.length > 0).length > 1,
    steps: () => [
      { point: '.cmp-items-hero:not(:disabled):not(:has(.cmp-items-hero-item))', allow: '.cmp-items-hero:not(:disabled), .cmp-item-picker .cmp-quiet-button', line: 'Tap a hero to give it to them. What they held comes back here.' },
      { point: '.cmp-items-hero:not(:disabled)', line: 'Tap a hero to give it to them. What they held comes back here.' },
      { point: '.cmp-items-page .cmp-item-tile', line: 'They sort by element, and a face means a hero holds one. Tap one.' },
      { point: '.cmp-tab[data-tab="items"]', line: 'Another item! Every item you own is kept here.' },
    ],
  },
  {
    id: 'essence',
    ready: (state) => state.roster.every((e) => stepsHeld(e) === 0) && !!pourable(state),
    steps: (state) => {
      const entry = pourable(state);
      const name = nameOf(entry?.rosterId, state);
      const type = entry ? essenceTypeOf(rosterHeroes[entry.heroId]) : '';
      return [
        { point: '.cmp-pour-button:not(.is-off)', free: true, line: `Each tap pours ${type} essence into a stat, for good. Pick whichever you like, or save it for later.` },
        { point: '.cmp-sheet .tab-button[data-tab="essence"]', line: 'Essence has its own page.' },
        { point: `.cmp-card-slot[data-roster="${entry?.rosterId}"] .cmp-card-menu .is-info`, line: `Info opens ${name}'s sheet.` },
        { point: `.cmp-card-slot[data-roster="${entry?.rosterId}"] .cmp-card`, line: `That crystal means ${name} can grow stronger with ${type} essence. Tap ${name}.` },
        { point: '.cmp-tab[data-tab="party"]', line: "You've found essence! Let me show you what it's for." },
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
        { point: '.cmp-erase-button', free: true, line: 'An eraser rubs out every step poured into a hero and gives all the essence back.' },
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
    ready: (state) => state.lessons.includes('shop') && state.coins >= LOOK_PRICE && Object.keys(state.looks).length === 0,
    steps: (state) => {
      const entry = partyEntries(state)[0];
      const name = nameOf(entry?.rosterId, state);
      return [
        { point: '.cmp-look.is-locked', free: true, line: `Tap a look to try it on. If you like it, buy it and ${name} keeps it.` },
        { point: '.cmp-sheet .tab-button[data-tab="looks"]', free: true, line: 'Looks have their own page.' },
        { point: `.cmp-card-slot[data-roster="${entry?.rosterId}"] .cmp-card-menu .is-info`, free: true },
        { point: `.cmp-card-slot[data-roster="${entry?.rosterId}"] .cmp-card`, free: true, line: `Open ${name}'s sheet.` },
        { point: '.cmp-tab[data-tab="party"]', free: true, line: 'Your heroes can wear new looks! Let me show you.' },
      ];
    },
  },
];

/** The lesson to teach now, if any: never inside the guided opening. */
export function lessonFor(state: CampaignState, justTaught = false): Lesson | null {
  if (isGuided(state)) return null;
  return LESSONS.find((l) => !state.lessons.includes(l.id) && l.ready(state) && !(justTaught && l.apart)) ?? null;
}

/** Runs one lesson: re-finds its step as the screen changes, and calls `onTaught` on the last tap. */
export function LessonCoach({ lesson, state, speaker, onTaught }: { lesson: Lesson; state: CampaignState; speaker: string; onTaught: () => void }) {
  const steps = lesson.steps(state);
  const [at, setAt] = useState(steps.length - 1);
  const key = steps.map((s) => s.point).join('|');

  useEffect(() => {
    const find = () => {
      setAt(steps.findIndex((s) => document.querySelector(s.point)));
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
      // After the tap's own work lands, so a pour and the lesson's end don't write over each other.
      if (target?.closest?.(last)) return void window.setTimeout(onTaught, 0);
      const step = at >= 0 ? steps[at] : null;
      if (step?.free && !target?.closest?.(step.allow ?? step.point)) window.setTimeout(onTaught, 0);
    };
    document.addEventListener('pointerdown', done, true);
    return () => document.removeEventListener('pointerdown', done, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, at]);

  // Nothing of it on this screen: no glove and no line.
  return at < 0 ? null : <Coach step={steps[at]} guideHeroId={speaker} />;
}
