import { useEffect, useState } from 'react';
import type { RosterEntry } from '../../run/state';
import { rosterHeroes } from '../../data/content';
import { isGuided, partyEntries, type CampaignState } from '../../run/campaign';
import { canClimb, essenceTypeOf, knownMoveIds, treeFor } from '../../run/moveBoard';
import { ESSENCE_GIFT_LESSON, essenceGiftWaiting } from '../../run/campaignCamp';
import { ESSENCE_SPENT, rosterOrder } from './EssenceTab';
import { equipment } from '../../data/equipment';
import { Coach, type CoachStep } from './Coach';
import { shopOpen } from '../../run/campaignShop';
import { KEEPER, quillEssence } from '../../data/quillLines';
import { materialName } from '../../data/treasures';
import { BENCH_LESSON, makeable } from '../../run/treasures';

// A system's first lesson (docs/campaign.md §15): the glove walks one tap at a time, raised the first
// time the system has something to do, and taught once.

interface Lesson {
  id: string;
  /** Whether the lesson has something to show now. */
  ready: (state: CampaignState) => boolean;
  /** Deepest first: the glove takes the first whose point is on screen, and the first one's tap ends the lesson. */
  steps: (state: CampaignState) => CoachStep[];
  /** Ended by this event on the page, not by the last tap. */
  endsOn?: string;
  /** What else ends it early; a stray tap on any free step when absent. */
  leave?: string;
  /** Waits for the next visit to camp when another lesson was just taught. */
  apart?: boolean;
}

/** A bottom tab to open: never the one already open, whose glove would hold the screen for nothing. */
const tab = (id: string) => `.cmp-tab[data-tab="${id}"]:not(.is-on)`;
/** The hero the Essence tab opens on. */
const climber = (state: CampaignState) => rosterOrder(state).find((e) => canClimb(state, e));
const nameOf = (rosterId: string | undefined, state: CampaignState) => {
  const entry = state.roster.find((e) => e.rosterId === rosterId);
  return entry ? rosterHeroes[entry.heroId].name : 'this hero';
};

/** The trunk's last move is still to buy: the one step its tree has open. */
const onTrunk = (entry: RosterEntry | undefined) => !!entry && treeFor(entry.heroId).nodes.some((n) => n.kind === 'move' && n.zone === 'trunk' && !knownMoveIds(entry).includes(n.moveId));

/** Its trunk climbed and neither road begun. */
const atFork = (entry: RosterEntry | undefined) => !!entry && !onTrunk(entry) && (entry.treeSpheres ?? []).length === 0 && knownMoveIds(entry).length <= 3;

const FORK_LINE = 'Two roads, and each ends in a new form! Pick one and start climbing.';

const LESSONS: readonly Lesson[] = [
  {
    id: 'tree',
    // Before the rest, so the essence Quill just gave is spent on the same visit.
    ready: (state) => state.lessons.includes(ESSENCE_GIFT_LESSON) && (!!essenceGiftWaiting(state) || !!climber(state)),
    endsOn: ESSENCE_SPENT,
    leave: '.cmp-tab',
    steps: (state) => {
      const gift = essenceGiftWaiting(state);
      const entry = gift ? state.roster[0] : climber(state);
      const name = nameOf(entry?.rosterId, state);
      const type = entry ? essenceTypeOf(rosterHeroes[entry.heroId]) : '';
      // One step open: the glove holds the player to it. A hero past it is at the fork, and the pick is theirs.
      const first = onTrunk(entry);
      const line = first ? `This is the first move ${name} can learn. Press and hold it to pour essence in!` : FORK_LINE;
      return [
        { point: '.cmp-hold:not(.is-short)', allow: '.cmp-hold, .log-overlay', free: !first, hold: true },
        { point: '.cmp-tree-spot.is-way-up', free: !first, hold: first, line },
        gift ? { point: '.cmp-gift-bubble', line: quillEssence(name, gift) } : { point: tab('essence'), line: `You have ${type} essence to spend! It teaches ${name} new moves.` },
      ];
    },
  },
  {
    id: 'items',
    // Never on the visit that taught the tree.
    apart: true,
    ready: (state) => state.items.length > 0 && state.roster.every((e) => e.equipment.length === 0),
    steps: (state) => {
      const entry = partyEntries(state)[0];
      const name = nameOf(entry?.rosterId, state);
      const item = equipment[state.items[0]]?.name ?? 'it';
      return [
        { point: '.cmp-item-give', line: `Give it to ${name}.` },
        { point: '.cmp-item-tile', line: 'Items work on their own in a fight. Tap one to see it.' },
        { point: `[data-roster="${entry?.rosterId}"] .cmp-held-mark`, line: 'Each hero holds one item. Tap the empty ring.' },
        { point: tab('party'), line: `You found a ${item}! Let me show you how items work.` },
      ];
    },
  },
  {
    id: BENCH_LESSON,
    apart: true,
    ready: (state) => makeable(state.hoard).length > 0 && Object.keys(state.hoard.made).length === 0,
    steps: (state) => {
      const treasure = makeable(state.hoard)[0];
      const material = treasure ? materialName(treasure.lead) : '';
      return [
        { point: '.trs-make:not(.is-trade)', line: 'Every hero gets stronger for this one, and for good!' },
        { point: '.yard-bench', line: `You keep coming home with ${material}, so I built us a workbench. Let's make something!` },
        { point: tab('base'), line: `I've built something at camp! Come and see.` },
      ];
    },
  },
  {
    id: 'palettes',
    apart: true,
    ready: (state) => shopOpen(state) && state.shop.stock.length > 0,
    steps: () => [
      { point: '.cmp-ware.is-palette', free: true, line: 'Colour makes a hero stronger. Own a Palette and the boost is theirs for good, even if they never wear it!' },
      { point: tab('shop'), free: true, line: `${KEEPER.name}'s stall is up! The Shop is open now, so bring your Paint and take a look.` },
    ],
  },
  {
    id: 'fork',
    apart: true,
    ready: (state) => state.lessons.includes('tree') && atFork(climber(state)),
    steps: () => [{ point: '.cmp-tree-spot.is-way-up:not(.is-trunk)', free: true, line: FORK_LINE }],
  },
];

/** The lesson to teach now, if any: never inside the guided opening. */
export function lessonFor(state: CampaignState, justTaught = false): Lesson | null {
  if (isGuided(state)) return null;
  return LESSONS.find((l) => !state.lessons.includes(l.id) && l.ready(state) && !(justTaught && l.apart)) ?? null;
}

/** Held off by a sheet, or by a visitor still talking. */
const OPEN_OVERLAY = '.log-overlay, .cmp-sheet, .cmp-camp-bubble';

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
      if (!lesson.endsOn && target?.closest?.(last)) return void window.setTimeout(onTaught, 0);
      const step = at >= 0 ? steps[at] : null;
      const leaves = lesson.leave ? !!target?.closest?.(lesson.leave) : true;
      if (step?.free && leaves && !target?.closest?.(step.allow ?? step.point)) window.setTimeout(onTaught, 0);
    };
    const spent = () => window.setTimeout(onTaught, 0);
    if (lesson.endsOn) document.addEventListener(lesson.endsOn, spent);
    document.addEventListener('click', done, true);
    return () => {
      document.removeEventListener('click', done, true);
      if (lesson.endsOn) document.removeEventListener(lesson.endsOn, spent);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, at]);

  // Nothing of it on this screen: no glove and no line.
  return at < 0 ? null : <Coach step={steps[at]} guideHeroId={speaker} />;
}
