// The Readers (docs/readers.md §4): 64px standing at art/readers/<name>.png, and their pose as nine 96px frames at <name>-pose.png.
const files = import.meta.glob<string>('../../../art/readers/*.png', { eager: true, query: '?url', import: 'default' });

export function readerPortrait(art: string): string {
  return files[`../../../art/readers/${art}.png`] ?? '';
}

export function readerPoseSheet(art: string): string {
  return files[`../../../art/readers/${art}-pose.png`] ?? '';
}
