import * as assert from 'assert';
import { test } from './harness';
import { MANUAL_CHAPTERS, MANUAL_PAGES, manualPage, manualPagesFor } from '../src/data/howToPlay';
import { statuses } from '../src/data/statuses';
import { fieldEffects } from '../src/data/fieldEffects';
import { passives } from '../src/data/passives';
import { MAP_NODE_TYPES } from '../src/run/map';
import { TYPES, WHEEL_ELEMENTS } from '../src/data/typechart';
import { ELEMENT_LINES, fieldOwner } from '../src/data/elementLines';
import { decodeProfile } from '../src/run/profile';

const EMBLEM_KINDS = ['node', 'status', 'kind', 'stat', 'resource', 'arrow', 'type', 'field', 'passive', 'glyph'];
const DRAWN = ['spread', 'switch', 'leads', 'lock', 'clock', 'banner', 'road', 'cycle', 'paw'];

test('manual: ids are unique, and every page has words and an emblem the view can draw', () => {
  const ids = MANUAL_PAGES.map((p) => p.id);
  assert.strictEqual(new Set(ids).size, ids.length);
  for (const page of MANUAL_PAGES) {
    assert.ok(page.title.length > 0 && page.pages.length > 0 && page.pages.every((t) => t.length > 0), `${page.id} has words`);
    assert.ok(page.emblem.length >= 1 && page.emblem.length <= 2, `${page.id} wears one or two marks`);
    for (const mark of page.emblem) {
      const [kind, value] = mark.split(':');
      assert.ok(EMBLEM_KINDS.includes(kind), `${page.id}: ${mark}`);
      if (kind === 'node') assert.ok((MAP_NODE_TYPES as readonly string[]).includes(value), `${page.id}: ${mark}`);
      if (kind === 'status') assert.ok(statuses[value], `${page.id}: ${mark}`);
      if (kind === 'field') assert.ok(fieldEffects[value], `${page.id}: ${mark}`);
      if (kind === 'type') assert.ok((TYPES as readonly string[]).includes(value), `${page.id}: ${mark}`);
      if (kind === 'passive') assert.ok(passives[value], `${page.id}: ${mark}`);
      if (kind === 'glyph') assert.ok(DRAWN.includes(value), `${page.id}: ${mark}`);
    }
  }
  assert.throws(() => manualPage('howto.nope'));
});

test('manual: every chapter has its pages, one concept a chapter', () => {
  const of = (id: string) => MANUAL_PAGES.filter((p) => p.lesson === id).map((p) => p.id);
  for (const chapter of MANUAL_CHAPTERS) assert.ok(of(chapter).length >= 1 && of(chapter).length <= 6, `${chapter} holds ${of(chapter).length} pages`);
  assert.deepStrictEqual(of('chapter.move'), ['howto.combat']);
  assert.deepStrictEqual(of('chapter.mana'), ['howto.mana', 'howto.rest']);
  assert.deepStrictEqual(of('chapter.burn'), ['howto.statuses', 'howto.status.Burn']);
  assert.deepStrictEqual(of('chapter.open'), ['howto.leads', 'howto.passives']);
});

test('manual: the campaign and the roguelike each read a whole book of their own', () => {
  for (const mode of ['run', 'campaign'] as const) {
    const book = manualPagesFor(mode);
    for (const chapter of MANUAL_CHAPTERS) assert.ok(book.some((p) => p.lesson === chapter), `${mode} has a page in ${chapter}`);
    assert.strictEqual(new Set(book.map((p) => p.title)).size, book.length, `${mode} titles each page once`);
  }
  for (const p of manualPagesFor('campaign')) for (const text of p.pages) assert.ok(!/\bcopies\b|\bPages\b|\bCycle|\bHoard\b|\bpack\b/.test(text), `${p.id} speaks of the roguelike`);
});

test('manual: a status has a page, and every page sits in a chapter or among the run pages', () => {
  for (const status of Object.values(statuses).filter((s) => s.id !== `${s.forceType}Force`)) assert.ok(MANUAL_PAGES.some((p) => p.id === `howto.status.${status.id}`), status.id);
  for (const page of MANUAL_PAGES) assert.ok(page.lesson === undefined || (MANUAL_CHAPTERS as readonly string[]).includes(page.lesson), `${page.id} names a chapter that does not exist`);
});

test('manual: a profile from when runs filed pages still decodes', () => {
  const old = decodeProfile({ version: 3, manualPages: ['howto.status.Poison'], manualUnshown: ['howto.status.Poison'], manualComplete: true });
  assert.ok(!('manualPages' in old) && !('manualUnshown' in old) && !('manualComplete' in old));
});

test('manual: every wheel element has one mark, and all but Steel one field, none shared, each with its page', () => {
  const marks = WHEEL_ELEMENTS.map((t) => ELEMENT_LINES[t]?.mark);
  const fields = WHEEL_ELEMENTS.filter((t) => t !== 'Steel').map((t) => ELEMENT_LINES[t]?.field);
  assert.strictEqual(ELEMENT_LINES.Steel?.field, undefined);
  for (const id of marks) assert.ok(id && statuses[id] && MANUAL_PAGES.some((p) => p.id === `howto.status.${id}`), `mark ${id}`);
  for (const id of fields) assert.ok(id && fieldEffects[id] && MANUAL_PAGES.some((p) => p.id === `howto.field.${id}`), `field ${id}`);
  assert.strictEqual(new Set(marks).size, marks.length);
  assert.strictEqual(new Set(fields).size, fields.length);
  for (const field of Object.values(fieldEffects)) assert.strictEqual(fieldOwner(field.id), field.flavorType, field.id);
  assert.strictEqual(ELEMENT_LINES.Basic?.mark, undefined);
});
