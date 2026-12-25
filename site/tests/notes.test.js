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

test('every scenario has a card that says what it assumes, what would have to happen and where it comes from', async () => {
  const { SCENARIOS } = await import('../src/scenarios.js');
  const { FOUR_FUTURES, PAPER, SCENARIO_CARDS, SUMMARY } = await import('../src/scenario-cards.js');
  assert.deepEqual(Object.keys(SCENARIO_CARDS), SCENARIOS.map((s) => s.key), 'one card per scenario, in the order the page lists them');
  const said = (c) => [c.closes, c.assumes, ...c.steps, c.ends, c.proposed[0], c.view ?? ''];
  for (const s of SCENARIOS) {
    const c = SCENARIO_CARDS[s.key];
    assert.ok(c.steps.length >= 2 && c.steps.length <= 4, `${s.name}: ${c.steps.length} steps`);
    // where it ends agrees with how far the scenario's data runs
    assert.ok(c.ends.startsWith(`About ${s.ends} million years ahead`), `${s.name} ends when its data does`);
    for (const line of said(c)) {
      assert.ok(!/\bwill\b/i.test(line), `${s.name} says "will": ${line}`);
      assert.ok(!/\b(Ma|Myr|mya|Ga)\b/.test(line), `${s.name} abbreviates time: ${line}`);
      assert.ok(!/—/.test(line), `${s.name} uses a dash where a comma or a full stop would do`);
      assert.ok(line === '' || line === c.closes || /[.]$/.test(line), `${s.name}: "${line}" ends with a full stop`);
    }
    // each step is something that would happen, not something that does
    for (const step of c.steps.slice(1)) assert.ok(/\bwould\b/.test(step), `${s.name}: "${step}" is conditional`);
    if (c.proposed[1]) assert.ok(c.proposed[1].startsWith('https://'));
  }
  // the one line that tells the four apart is different for each
  assert.equal(new Set(SCENARIOS.map((s) => SCENARIO_CARDS[s.key].closes)).size, SCENARIOS.length);
  // only the scenario its authors single out carries their view
  assert.deepEqual(SCENARIOS.filter((s) => SCENARIO_CARDS[s.key].view).map((s) => s.key), ['novopangaea']);
  for (const line of [...FOUR_FUTURES.intro, ...FOUR_FUTURES.made]) assert.ok(!/\bwill\b/i.test(line) && line.endsWith('.'));
  for (const [label, url] of [PAPER, SUMMARY]) assert.ok(label.length > 10 && url.startsWith('https://'));
});
