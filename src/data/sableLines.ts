// What is said the first time Sable stands in the road (docs/second-rival.md §4).
import type { TypeId } from '../engine/content';

export const SABLE = { name: 'Sable', art: 'sable', element: 'Shadow' as TypeId };

export interface RoadLine {
  by: 'quill' | 'sable';
  line: string;
}

/** `seasoned`: a party that was past the second chapter before Sable found them. */
export const sableMeets = (seasoned: boolean): readonly RoadLine[] => [
  { by: 'quill', line: "Wait. Somebody's in the road, and they've got heroes with them." },
  { by: 'sable', line: seasoned ? "So you're the Reader who keeps beating his Guardians. I thought you'd be taller." : 'So this is the new Reader. One chapter, and already so pleased about it.' },
  { by: 'quill', line: "A Reader? Then you're trapped too! Come with us. We're going to the last page." },
  { by: 'sable', line: "Trapped? The Inkmaster gives me any hero I like. All he wants is for me to stop you." },
  { by: 'quill', line: "Then I'm fighting this one with you. All of us, together!" },
];

export const SABLE_AGAIN: RoadLine = { by: 'sable', line: 'Back for more? Nobody can say I made you.' };

export const SABLE_LAST = "Is that all I've got left? Pathetic!";

/** Beaten: Sable walks off after the first of these, and the ink comes up over the three. */
export const SABLE_LEAVES: readonly RoadLine[] = [
  { by: 'sable', line: "Useless, all three of you! Stay there, then. The ink can have you." },
  { by: 'quill', line: "They just left them! The ink's got all three, and we can only reach one in time." },
  { by: 'quill', line: "Sable will take back whoever we leave, so we'll meet them again. We'll get them all in the end. Who do we save first?" },
];

/** `leaving`: the first chapter is just done, and Quill stops fighting beside the player here. */
export const sableSaved = (hero: string, leaving: boolean): readonly RoadLine[] => [
  { by: 'quill', line: `Got you, ${hero}! Now let's wash that ink off.` },
  ...(leaving ? [{ by: 'quill', line: "And you don't need me in your fights any more. I'll keep the fire going at camp." } as const] : []),
];
