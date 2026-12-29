// Small walking sprites by hero id, one sheet each (scripts/art/walker-sheets.mjs).
const FILES = import.meta.glob<string>('../../../art/walkers/*.png', { eager: true, query: '?url', import: 'default' });

export const walkerArt: Record<string, string | undefined> = Object.fromEntries(Object.entries(FILES).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1, -'.png'.length), url]));
