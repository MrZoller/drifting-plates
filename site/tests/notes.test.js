import test from 'node:test';
import assert from 'node:assert/strict';
import { PERIODS } from '../src/time.js';
import { PERIOD_NOTES } from '../src/period-notes.js';

test('every period has a short note in plain words, with a page to read more', () => {
  assert.deepEqual(Object.keys(PERIOD_NOTES), PERIODS.map((p) => p.name), 'one note per period, oldest first');
  for (const [name, { note, more }] of Object.entries(PERIOD_NOTES)) {
    assert.ok(note.length >= 100 && note.length <= 205, `${name}: ${note.length} characters`);
    assert.ok(note.endsWith('.'), `${name} ends with a full stop`);
    assert.ok(!/\b(Ma|Myr|mya|Ga)\b/.test(note), `${name} uses an abbreviation for time`);
    assert.ok(!/—/.test(note), `${name} uses a dash where a comma or a full stop would do`);
    assert.equal(more.length, 2);
    assert.ok(more[0].length > 3 && more[1].startsWith('https://'), `${name} links to a page`);
  }
});
