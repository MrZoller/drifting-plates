import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEEP, ICE, LAND, NONE, SHALLOW, SHORE, Sea, readingAt, seaSummary, seaThen, spans, unpack } from '../src/sea.js';
import { readout } from '../src/readout.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const bundle = path.join(here, '..', 'public', 'data', 'v1');
const skip = fs.existsSync(path.join(bundle, 'sea.bin')) ? false : 'the data bundle is not built (python3 pipeline/build.py)';

// maps every 5 million years from today to 40 million years ago
const ages = [0, 5, 10, 15, 20, 25, 30, 35, 40];
const reads = (text) => Uint8Array.from(text, (c) => ({ '.': NONE, L: LAND, n: SHORE, s: SHALLOW, D: DEEP, I: ICE })[c]);

test('a history reads as stretches, each map standing for half a step either side', () => {
  assert.deepEqual(spans(reads('LLnssssLL'), ages), [
    { code: LAND, from: 0, to: 7.5 }, { code: SHORE, from: 7.5, to: 12.5 },
    { code: SHALLOW, from: 12.5, to: 32.5 }, { code: LAND, from: 32.5, to: 40 }]);
  assert.deepEqual(spans(reads('D........'), ages), [{ code: DEEP, from: 0, to: 2.5 }, { code: NONE, from: 2.5, to: 40 }]);
});

test('the reading at an age comes from the nearest map, and there is none before the oldest', () => {
  const r = reads('LLnssssLD');
  assert.equal(readingAt(r, ages, 0), LAND);
  assert.equal(readingAt(r, ages, 7.4), LAND);
  assert.equal(readingAt(r, ages, 7.6), SHORE);
  assert.equal(readingAt(r, ages, 40), DEEP);
  assert.equal(readingAt(r, ages, 42), DEEP);
  assert.equal(readingAt(r, ages, 43), null);
  assert.equal(readingAt(r, ages, 600), null);
});

test('the summary line is worked out from the readings', () => {
  assert.equal(seaSummary(reads('LLnssssLL'), ages),
    'Under the sea for about 20 million of the last 40 million years, and near the shoreline for about 5 million more. It was last under the sea about 15 million years ago.');
  assert.equal(seaSummary(reads('LLLLLLLLL'), ages), 'Dry land for all of the last 40 million years.');
  assert.equal(seaSummary(reads('LLnnLLLLL'), ages),
    'Never clearly under the sea in the last 40 million years, though near the shoreline for about 10 million of them.');
  assert.equal(seaSummary(reads('ssssLL...'), ages),
    'Under the sea for about 20 million of the 30 million years on record. It is under water today.');
  assert.equal(seaSummary(reads('D........'), ages), '', 'most of the sea floor has no older record');
  assert.equal(seaSummary(reads('.........'), ages), '');
});

test('the summary line counts time under an ice sheet', () => {
  assert.equal(seaSummary(reads('LLLIIILLL'), ages), 'Never under the sea in the last 40 million years. An ice sheet covered it for about 15 million of those years.');
  assert.equal(seaSummary(reads('IIIILLLLL'), ages), 'Never under the sea in the last 40 million years. It lies under an ice sheet today.');
  assert.equal(seaSummary(reads('LLssIIILL'), ages),
    'Under the sea for about 10 million of the last 40 million years. It was last under the sea about 10 million years ago. An ice sheet covered it for about 15 million of those years.');
  assert.equal(seaThen(ICE), 'It lay under an ice sheet.');
});

test('the readout says what a place was, where the maps say', () => {
  const pin = { name: 'San Antonio', lat: 29.42, until: 1000, since: 0 };
  assert.equal(seaThen(SHALLOW), 'It lay under a shallow sea.');
  assert.equal(seaThen(NONE), '');
  assert.equal(seaThen(null), '');
  assert.equal(readout(pin, 90, 31, { then: SHALLOW, summary: 'x' }).main,
    '90 million years ago, San Antonio sat about 31° north of the equator. It lay under a shallow sea.');
  assert.equal(readout(pin, 250, 4.2, { then: LAND, summary: 'x' }).main,
    '250 million years ago, San Antonio sat about 4° north of the equator, in the tropics. It was dry land.');
  assert.equal(readout(pin, 700, 10, { then: null, summary: 'x' }).main,
    '700 million years ago, San Antonio sat about 10° north of the equator, in the tropics.');
  assert.equal(readout(pin, 0, 29.42, { then: LAND, summary: 'Dry land for all of the last 540 million years.' }).note,
    'Dry land for all of the last 540 million years.');
  assert.equal(readout(pin, 0, 29.42, { then: LAND, summary: '' }).note, 'Move the timeline to see where it has been.');
  assert.equal(readout(pin, 0, 29.42).note, 'Move the timeline to see where it has been.');
});

test('a packed file unpacks, and one that is not packed is left alone', async () => {
  const plain = Uint8Array.from([1, 2, 3, 4]);
  assert.deepEqual(await unpack(plain.buffer), plain);
  const packed = await new Response(new Blob([plain]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
  assert.deepEqual(await unpack(packed), plain);
});

test('a grid of the wrong size is refused', () => {
  const sea = new Sea('');
  assert.throws(() => sea.use({ ages: [0, 5], rows: 2, cols: 4 }, new Uint8Array(15)));
  // two maps of 2 rows by 4 columns, 90 degrees to a cell: rows north then south, columns from 180 W
  sea.use({ ages: [0, 5], rows: 2, cols: 4, cell_deg: 90 }, Uint8Array.from([1, 2, 3, 4, 4, 3, 2, 1, 1, 1, 2, 2, 3, 3, 4, 4]));
  assert.deepEqual([...sea.history(45, -135)], [1, 1], 'north-west cell');
  assert.deepEqual([...sea.history(-45, 135)], [1, 4], 'south-east cell');
  assert.deepEqual([...sea.history(10, -10)], [2, 1], 'second column of the northern row');
  assert.deepEqual([...sea.history(-90, 180)], [4, 3], 'the south pole on the far edge wraps to the first column');
});

test('the bundle gives each of 400 cities the history the pipeline read for it', { skip }, async () => {
  const meta = JSON.parse(fs.readFileSync(path.join(bundle, 'sea.json'), 'utf8'));
  const sea = new Sea('').use(meta, await unpack(fs.readFileSync(path.join(bundle, 'sea.bin'))));
  const fixture = JSON.parse(fs.readFileSync(path.join(here, 'fixtures', 'sea_cities.json'), 'utf8'));
  assert.deepEqual(meta.ages, fixture.ages);
  assert.equal(fixture.cities.length, 400);
  for (const c of fixture.cities) assert.equal(sea.history(c.lat, c.lon).join(''), c.reads, c.name);
  // the question that started the project: south Texas under the Cretaceous seaway
  const sanAntonio = sea.history(29.42, -98.49);
  assert.equal(readingAt(sanAntonio, meta.ages, 0), LAND);
  for (const age of [85, 90, 95, 100]) assert.equal(readingAt(sanAntonio, meta.ages, age), SHALLOW, `San Antonio at ${age}`);
  assert.equal(readingAt(sea.history(39.74, -104.99), meta.ages, 80), SHALLOW, 'Denver under the same seaway');
  assert.equal(readingAt(sea.history(29.65, 91.1), meta.ages, 100), SHALLOW, 'Lhasa under the Tethys');
  assert.equal(readingAt(sea.history(29.65, 91.1), meta.ages, 0), LAND);
});

test('the bundle puts ice where the atlas draws ice sheets, and nowhere else it should not', { skip }, async () => {
  const meta = JSON.parse(fs.readFileSync(path.join(bundle, 'sea.json'), 'utf8'));
  const sea = new Sea('').use(meta, await unpack(fs.readFileSync(path.join(bundle, 'sea.bin'))));
  const at = (lat, lon, age) => readingAt(sea.history(lat, lon), meta.ages, age);
  const everIce = (lat, lon) => sea.history(lat, lon).includes(ICE);
  // today's two ice sheets
  assert.equal(at(-89.9, 0, 0), ICE, 'the South Pole today');
  assert.equal(at(-78.46, 106.84, 0), ICE, 'Vostok, East Antarctica, today');
  assert.equal(at(72.58, -38.46, 0), ICE, 'the summit of Greenland today');
  // the great southern ice sheet of 300 million years ago
  for (const [name, lat, lon] of [['Cape Town', -33.92, 18.42], ['Johannesburg', -26.2, 28.05], ['Adelaide', -34.93, 138.6], ['Nagpur', 21.15, 79.09], ['Sao Paulo', -23.55, -46.63]]) {
    assert.equal(at(lat, lon, 300), ICE, `${name} at 300 million years ago`);
  }
  // the Saharan ice sheet at the end of the Ordovician
  for (const [name, lat, lon] of [['Tamanrasset', 22.79, 5.53], ['Niamey', 13.51, 2.11], ['Lagos', 6.52, 3.38]]) {
    assert.equal(at(lat, lon, 445), ICE, `${name} at 445 million years ago`);
  }
  // white on the atlas that is not an ice sheet: Tibet's plateau, Arctic sea ice over coasts, mountain crests
  for (const [name, lat, lon] of [['Lhasa', 29.65, 91.1], ['Tiksi', 71.64, 128.87], ['Murmansk', 68.97, 33.09], ['Reykjavik', 64.15, -21.94], ['Chicago', 41.88, -87.63], ['San Antonio', 29.42, -98.49]]) {
    assert.equal(everIce(lat, lon), false, `${name} never reads as ice`);
  }
  // an ice sheet is never read over deep ocean, and most of the record has no ice at all
  const icy = meta.ages.filter((age, a) => sea.bytes.subarray(a * meta.rows * meta.cols, (a + 1) * meta.rows * meta.cols).includes(ICE));
  assert.deepEqual(icy, [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 290, 295, 300, 305, 310, 315, 320, 325, 330, 335, 350, 355, 360, 365, 440, 445, 450, 455, 465]);
});
