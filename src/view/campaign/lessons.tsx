import { useEffect, useState } from 'react';
import { rosterHeroes } from '../../data/content';
import { FIRST_WANDERER_ID, isGuided, partyEntries, type CampaignState } from '../../run/campaign';
import { canClimb, essenceTypeOf } from '../../run/moveBoard';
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

/** A bottom tab to open: never the one already open, whose glove would hold the screen for nothing. */
const tab = (id: string) => `.cmp-tab[data-tab="${id}"]:not(.is-on)`;
const climber = (state: CampaignState) => partyEntries(state).find((e) => canClimb(state, e));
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
        { point: tab('party'), line: `You found a ${item}! Let me show you how items work.` },
      ];
    },
  },
  {
    id: 'shop',
    ready: (state) => shopOpen(state),
    steps: (state) => {
      const waiting = state.bookmarks > 0 && FIRST_WANDERER_ID in state.met ? rosterHeroes[FIRST_WANDERER_ID].name : null;
      const line = waiting
        ? `I stay by the fire from here, so you'll want another hero. ${waiting} is waiting at the Shop, and coins buy supplies there now.`
        : 'Coins buy items and supplies at the Shop now.';
      return [{ point: tab('shop'), free: true, line }];
    },
  },
  {
    id: 'tree',
    apart: true,
    ready: (state) => !!climber(state),
    steps: (state) => {
      const entry = climber(state);
      const name = nameOf(entry?.rosterId, state);
      const type = entry ? essenceTypeOf(rosterHeroes[entry.heroId]) : '';
      const line = `Two roads, and each ends in a new form for ${name}. Gems and moves are the steps: buy one to reach the next.`;
      return [
        { point: '.cmp-board-buy .plate-cta:not(:disabled)', free: true },
        { point: '.cmp-tree-spot.is-way-up', free: true, line },
        { point: tab('essence'), line: `You have ${type} essence to spend! It teaches ${name} new moves.` },
      ];
    },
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
        { point: tab('party'), free: true, line: "You've got enough paint for a Palette! Let me show you." },
      ];
    },
  },
  {
    id: 'kit',
    apart: true,
    ready: (state) => state.roster.some((e) => e.spareMoveIds.length > 0),
    steps: () => [
      { point: '.cmp-swap-row', free: true, line: 'Now the one that takes its place.' },
      { point: '.cmp-tree-kit.has-spare .cmp-tree-kit-slot', free: true, line: 'Only four moves go into battle. Tap one to swap it for another this hero knows.' },
    ],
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
  const [at, setAt] = useState(-1);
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
