// "Back to today", beside the time: the way back when no place is pinned.

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (name) => fs.readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');

test('the time offers the way back to today, after the period\'s name and before its note', () => {
  const html = read('index.html');
  const beside = html.slice(html.indexOf('<div class="when-period"'), html.indexOf('<div class="stage"'));
  const order = ['id="period-button"', '<button type="button" class="link when-today" id="when-today">Back to today</button>', 'id="period-note"'].map((part) => beside.indexOf(part));
  assert.ok(order.every((at) => at >= 0), 'all three are there');
  assert.deepEqual(order, [...order].sort((a, b) => a - b), 'in that order: on a computer it follows the name, and the keyboard reaches them as they read');
  // the same words as the pinned card's own button, because it does the same thing
  assert.match(html, /<button type="button" class="quiet" id="go-today">Back to today<\/button>/);
});

test('it shows only where nothing else offers it: time is not today, and the card is asking for a place', () => {
  const css = read('src/styles.css');
  assert.match(css, /\.when-today \{ display: none; /, 'hidden unless the page\'s own state says otherwise');
  assert.match(css, /#app\.time-moved:has\(#pick:not\(\[hidden\]\)\) \.when-today \{ display: inline-flex; align-items: center; \}/);
  assert.equal((css.match(/\.when-today \{[^}]*display: inline-flex/g) ?? []).length, 1, 'that rule and no other puts it on show');
  // the two states it reads are kept by the page already: no code of its own decides when it shows
  const main = read('src/main.js');
  assert.match(main, /app\.classList\.toggle\('time-moved', shown !== 0\);/);
  assert.match(main, /el\.pick\.hidden = inStory \|\| Boolean\(state\.pin\);/);
  assert.equal((main.match(/when-today/g) ?? []).length, 1, 'only its press is wired');
  assert.equal((main.match(/stage-today/g) ?? []).length, 1);
});

test('pressed, it does what the pinned card\'s button does', () => {
  const main = read('src/main.js');
  assert.match(main, /const backToToday = \(\) => play\(state\.target > 0 \? -1 : 1, \{ stopAt: 0, rate: Math\.max\(PLAY_RATE, Math\.abs\(state\.target\) \/ 2\.5\) \}\);/);
  assert.match(main, /\$\('go-today'\)\.addEventListener\('click', backToToday\);\s+\$\('when-today'\)\.addEventListener\('click', backToToday\);/);
});

test('it takes no room: it is placed over the layout, so the page is laid out as it is without it', () => {
  const css = read('src/styles.css');
  // over the period's name on a phone, 2 px clear of its box; the name's own rule is exactly as it was
  assert.match(css, /\.when-today \{ display: none; position: absolute; right: 0; bottom: calc\(100% \+ 10px\); min-height: 28px; font-size: 13px; white-space: nowrap; \}/);
  assert.match(css, /\.when-period \{ position: relative; flex: 0 0 auto; font-size: 13px; font-weight: 500; color: var\(--ink-soft\); padding-bottom: 3px; \}/);
  // at the end of the period's line on a computer, level with the name
  assert.match(css, /\.when-today \{ top: -6px; bottom: auto; min-height: 28px; font-size: 15px; \}/);
});

test('a phone held on its side has no room beside the time, so the same link sits on the stage there', () => {
  const html = read('index.html');
  assert.match(html, /id="plates" aria-pressed="false">Plates view<\/button>\s+<button [^>]*id="floor-age"[^>]*>Sea-floor age<\/button>\s+<\/div>\s+<button type="button" class="link stage-today" id="stage-today">Back to today<\/button>/);
  const css = read('src/styles.css');
  assert.match(css, /\.stage-today \{ display: none; position: absolute; left: 0; top: 46px; z-index: 3; min-height: 28px; font-size: 12px; white-space: nowrap; \}/);
  // in that layout, and only there, the stage's link shows and the time's does not: one of the two, never both
  const side = css.slice(css.indexOf('@media (min-width: 540px) and (max-height: 519px) {'));
  const block = side.slice(0, side.indexOf('\n}\n'));
  assert.match(block, /#app\.time-moved:has\(#pick:not\(\[hidden\]\)\) \.when-today \{ display: none; \}/);
  assert.match(block, /#app\[data-state='ready'\]\.time-moved:has\(#pick:not\(\[hidden\]\)\) \.stage-today \{ display: inline-flex; align-items: center; \}/);
  assert.equal((css.match(/\.stage-today \{[^}]*display: (?!none)/g) ?? []).length, 1);
  const main = read('src/main.js');
  assert.match(main, /\$\('when-today'\)\.addEventListener\('click', backToToday\);\s+\$\('stage-today'\)\.addEventListener\('click', backToToday\);/);
});

test('the device pass keeps the record of it on phones, phones on their side and computers', () => {
  // the device pass keeps the record: the globe the same size with it and without, on phones, phones on their side and computers
  const record = JSON.parse(read('../passes/results/sizes.json')).back_to_today;
  assert.ok(record.length >= 9 && record.every((r) => r.passed && r['globe with it'] === r['globe without it'] && r.overlaps === null && r.tall >= 24 && r['one at a time']));
  assert.ok(record.every((r) => r.pressed.age === 0 && r['in a story'] === false && !r['today, no pin'] && !r['the past, a place pinned']));
  assert.deepEqual([...new Set(record.map((r) => r.where))].sort(), ['stage-today', 'when-today'], 'both places are covered');
});
