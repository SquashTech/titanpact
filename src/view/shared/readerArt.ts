// The Readers' portraits (docs/readers.md §4), 128px at art/readers/<name>.png.
const files = import.meta.glob<string>('../../../art/readers/*.png', { eager: true, query: '?url', import: 'default' });

export function readerPortrait(art: string): string {
  return files[`../../../art/readers/${art}.png`] ?? '';
}
