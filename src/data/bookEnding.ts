// The book's endings (docs/campaign.md §13): Quill once the pen drops, the Inkmaster's line, and the credits' close.

/** Quill, free of the part he was written into, and what that costs him. One tap a line. */
export const QUILL_LAST_LINES: readonly string[] = [
  'He dropped the pen.',
  "Nothing's writing me now. That's never happened before.",
  "I was never trapped in here like you. I'm part of the book.",
  "So when it lets go of me, there's nothing left to walk out.",
  "Don't make that face. It's the first thing I ever got to choose.",
  'Go on. The last page is yours.',
];

/** The Inkmaster, seen once, answering his first line ("Ah. Someone is reading."). */
export const INKMASTER_LAST_LINE = 'Ah. Someone finished it.';

export const CREDITS_CLOSE: readonly string[] = ['The End of the Book', 'Thank you for reading.'];

/** The true ending, before the pen is picked up: the book wrote him back in, and the same end waits. */
export const QUILL_TRUE_LINES: readonly string[] = [
  'He dropped the pen again.',
  'It wrote me back in. Same part, same page.',
  "And the same ending. When it lets go, there's nothing left of me.",
  "Unless that pen writes somewhere the book doesn't reach.",
];

export const WRITE_HIM_OUT = 'Write him into the margin';

/** Quill, written where the pen doesn't reach. */
export const QUILL_FREED_LINES: readonly string[] = [
  "I'm still here.",
  'You wrote me in the margin.',
  "Nobody's written what happens to me next.",
  "Then I'd better come with you and find out.",
];

export const INKMASTER_TRUE_LINE = 'Ah. A reader who writes back.';
