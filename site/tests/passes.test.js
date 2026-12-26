// The speed, device, browser and access passes run in a real browser (passes/*.py) and keep a record
// each in passes/results/. Here: the records are held to the spec's targets, so a pass that missed
// cannot be merged quietly; and the parts of the page the passes changed are tested directly.

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { unpack, unpacked } from '../src/unpack.js';
import { Controls } from '../src/globe/controls.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (...parts) => fs.readFileSync(path.join(here, ...parts), 'utf8');
const record = (name) => JSON.parse(read('..', '..', 'passes', 'results', `${name}.json`));
const bundle = path.join(here, '..', 'public', 'data', 'v1');
const skip = fs.existsSync(path.join(bundle, 'motion.bin')) ? false : 'the data bundle is not built (python3 pipeline/build.py)';
const css = read('..', 'src', 'tokens.css') + read('..', 'src', 'styles.css');
const page = read('..', 'index.html');

test('a packed file is unpacked, and a plain one is passed through', async () => {
  const plain = new Uint8Array(5000).map((_, i) => (i * 7) % 251);
  const packed = zlib.gzipSync(plain);
  assert.deepEqual(await unpack(packed), plain);
  assert.deepEqual(await unpack(plain), plain, 'no gzip signature: left as it is');
  const buffer = await unpacked(packed.buffer.slice(packed.byteOffset, packed.byteOffset + packed.byteLength));
  assert.ok(buffer instanceof ArrayBuffer && buffer.byteLength === plain.length, 'an ArrayBuffer of exactly the unpacked bytes');
});

test('every binary file of the bundle is packed by the pipeline, so its size does not depend on the host', { skip }, () => {
  for (const name of ['mesh.bin', 'motion.bin', 'plates.bin', 'sea.bin']) {
    const head = fs.readFileSync(path.join(bundle, name)).subarray(0, 2);
    assert.deepEqual([...head], [0x1f, 0x8b], `${name} is gzip`);
  }
  for (const name of ['mesh', 'motion', 'plates', 'sea']) {
    const meta = JSON.parse(fs.readFileSync(path.join(bundle, `${name}.json`), 'utf8'));
    assert.equal(meta.packed, 'gzip', `${name}.json says so`);
    assert.equal(zlib.gunzipSync(fs.readFileSync(path.join(bundle, `${name}.bin`))).length, meta.unpacked_bytes);
  }
});

test('the speed pass: a first visit stays under 2.5 MB, fetches nothing heavy unasked, and is usable within 3 seconds', () => {
  const speed = record('speed');
  const visit = speed.first_visit;
  assert.equal(visit.budget_bytes, 2_500_000);
  assert.ok(visit.by_itself_in_all.bytes <= visit.budget_bytes, `${visit.by_itself_in_all.bytes} bytes`);
  assert.ok(visit.by_the_first_view.bytes <= visit.by_itself_in_all.bytes);
  assert.deepEqual(visit.heavy_files_fetched_unasked, []);
  assert.ok(!visit.files.some((f) => /paleo-\d|paleo-base|places-|sea\.bin|plates\.bin/.test(f.file)), 'the maps of each age, the place list, the sea history and the plates view wait to be asked for');
  assert.ok(visit.files.some((f) => /paleo-known\.webp/.test(f.file)), 'but the small mask that today\'s ice is drawn from comes with the first view');
  assert.ok(visit.on_first_use.which.some((f) => /places-1/.test(f)) && visit.on_first_use.which.some((f) => /paleo-0/.test(f)), 'and one touch brings the list and the maps');
  assert.equal(speed.time_to_use.target_seconds, 3);
  assert.ok(speed.time_to_use.judged_on.middle <= 3, `${speed.time_to_use.judged_on.middle} s`);
  assert.equal(speed.passed, true);
});

test('the page holds its heavy downloads until it is first used', () => {
  const main = read('..', 'src', 'main.js');
  const idle = main.slice(main.indexOf('const whenIdle'), main.indexOf('let pastAsked'));
  assert.match(idle, /for \(const sign of signs\) addEventListener\(sign, used/, 'the list and the maps wait for a first sign of use');
  assert.match(idle, /navigator\.connection\?\.saveData !== true/, 'and a browser set to save data waits for the need itself');
  assert.ok(!/whenIdle\(\(\) => (places|paleo)\.load/.test(idle), 'neither is fetched just because the page is idle');
  assert.match(idle, /whenIdle\(\(\) => paleo\.first\(\)/, 'only the small mask today\'s ice is drawn from');
  assert.match(main, /if \(!pastAsked && \(state\.age > 0 \|\| state\.target > 0\)\) wantPast\(\);/, 'the maps are asked for when time first moves');
});

test('the device pass: every view fits its screen, on every screen measured', () => {
  const sizes = record('sizes');
  assert.equal(sizes.passed, true);
  assert.deepEqual(sizes.missed, []);
  assert.ok(sizes.screens_measured >= 30 && sizes.views >= 13 && sizes.stories_walked, `${sizes.screens_measured} screens, ${sizes.views} views`);
  const kinds = new Set(sizes.screens.map((s) => s.kind));
  for (const kind of ['phone', 'phone on its side', 'tablet', 'computer']) assert.ok(kinds.has(kind), kind);
  for (const s of sizes.screens) {
    assert.ok(s.globe_at_least >= sizes.rule.globe_at_least, `${s.screen}: the globe keeps ${s.globe_at_least}`);
    if (s.one_screen) assert.equal(s.page_past_the_screen_by, 0, s.screen);
  }
  // the common short phones show every view without the card having to scroll more than its own margin
  for (const name of ['393x659', '390x664', '360x680', '384x700', '414x719']) {
    const s = sizes.screens.find((x) => x.screen === name);
    assert.ok(s && Object.values(s.card_scrolls_inside_itself).every((hidden) => hidden <= 14), `${name}: ${JSON.stringify(s?.card_scrolls_inside_itself)}`);
  }
  // and so do laptop-sized windows
  for (const name of ['1280x650', '1366x650', '1280x720', '1366x768']) {
    const s = sizes.screens.find((x) => x.screen === name);
    assert.deepEqual(s?.card_scrolls_inside_itself, {}, name);
  }
});

test('the access pass: no violation in any view, the keyboard reaches everything, and colors and contrast hold', () => {
  const access = record('access');
  assert.equal(access.audit.with_violations, 0);
  assert.ok(access.audit.views >= 29 && access.audit.rules.includes('wcag22aa'));
  assert.ok(access.audit.rows.some((r) => r.view === 'without WebGL' && r.picture), 'the view without WebGL was audited, and shows its still picture');
  for (const [name, check] of Object.entries(access.keyboard.checks)) assert.ok(check.passed, name);
  assert.ok(access.colors.closest >= access.colors.apart_at_least);
  assert.ok(access.contrast.lowest >= 4.5, `${access.contrast.lowest} to 1`);
  assert.equal(access.passed, true);
});

test('the browser pass: every engine that ran got through the visit', () => {
  const browsers = record('browsers');
  const ran = browsers.engines.filter((e) => e.ran);
  assert.ok(ran.length >= 1, 'at least one engine besides Chromium');
  for (const e of ran) assert.ok(e.passed && e.pages_passed && e.errors.length === 0, e.engine);
  assert.ok(ran.some((e) => e.globe_passed), 'and at least one of them drew the globe');
});

test('a tap settles which ground it is on before it waits for the place list', () => {
  // The list arrives at the first touch, so the first tap may wait for it. Time can be running while
  // it waits, so everything read from the age on screen is read first; only the name comes after.
  const main = read('..', 'src', 'main.js');
  const tap = main.slice(main.indexOf('async function onTap'), main.indexOf('// A tag for a pin that was not picked by name'));
  const waits = [...tap.matchAll(/await placesSoon\(\)/g)].map((m) => m.index);
  assert.equal(waits.length, 2, 'one wait ahead of today, one in the past');
  assert.ok(tap.indexOf('blockUnder(') < waits[0] && tap.indexOf('findCrust(') < waits[1] && tap.indexOf('findCrust(') > waits[0]);
  for (const reads of ['state.age', 'globe.rotations', 'ahead.turns', 'globe.fromScreen']) {
    assert.ok(tap.lastIndexOf(reads) < waits[tap.lastIndexOf(reads) < waits[0] ? 0 : 1], `${reads} is not read after a wait`);
  }
  assert.match(main, /async function placesSoon\(\) \{[\s\S]*?return asked === placeChoice;/, 'and a tap overtaken by another choice of place is dropped');
});

// ---- the words on a button, and the example in the place box, against what is behind them

function contrast(a, b) {
  const lum = (hex) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
const token = (name) => new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`).exec(css)[1];

test('every color words are set in has contrast of at least 4.5 to 1 with its ground', () => {
  for (const words of ['ink', 'ink-soft', 'link', 'link-hover']) {
    for (const ground of ['table', 'table-front', 'paper']) assert.ok(contrast(token(words), token(ground)) >= 4.5, `${words} on ${ground}`);
  }
  const button = /\.primary \{ background: (#[0-9a-fA-F]{6})/.exec(css)[1];
  assert.ok(contrast(token('ink'), button) >= 4.5, `ink on the main button: ${contrast(token('ink'), button).toFixed(2)}`);
  const example = /#place::placeholder \{ color: (#[0-9a-fA-F]{6})/.exec(css)[1];
  assert.ok(contrast(example, '#ffffff') >= 4.5, `the example in the place box: ${contrast(example, '#ffffff').toFixed(2)}`);
});

// ---- the globe by keyboard

test('with the globe in focus the arrow keys turn it, plus and minus zoom it, and Enter taps its middle', () => {
  const taps = [];
  let changes = 0;
  let grabs = 0;
  const el = { addEventListener() {}, getBoundingClientRect: () => ({ width: 400, height: 300, left: 0, top: 0 }) };
  const view = { lon: 0, lat: 0, zoom: 1 };
  const controls = new Controls(el, view, () => 100, { change: () => { changes += 1; }, grab: () => { grabs += 1; }, tap: (...at) => taps.push(at) });
  const press = (key, more = {}) => { let stopped = false; controls.key({ key, preventDefault() { stopped = true; }, ...more }); return stopped; };
  assert.ok(press('ArrowRight'));
  assert.deepEqual([view.lon, view.lat], [10, 0]);
  press('ArrowUp');
  press('ArrowLeft', { shiftKey: true });
  assert.deepEqual([view.lon, view.lat], [-20, 10], 'Shift turns three times as far');
  press('+');
  assert.equal(view.zoom, 1.25);
  press('ArrowDown');
  assert.equal(view.lat, 10 - 10 / 1.25, 'a nearer globe turns by less');
  press('-');
  assert.equal(view.zoom, 1);
  press('-');
  assert.equal(view.zoom, 1, 'no farther than its resting size');
  press('Enter');
  assert.deepEqual(taps, [[200, 150, true]], 'the middle, marked as a key\'s tap');
  assert.equal(press('a'), false, 'other keys are left alone');
  assert.equal(press('ArrowRight', { ctrlKey: true }), false, 'and so are the browser\'s own shortcuts');
  assert.ok(changes >= 6 && grabs >= 5);
});

test('the globe says what it is and which keys work it', () => {
  const globe = /<canvas id="overlay"[^>]*>/.exec(page)[0];
  assert.match(globe, /tabindex="0"/);
  assert.match(globe, /role="application"/, 'so a screen reader hands it the keys');
  assert.match(globe, /aria-label="The globe\. Arrow keys turn it, plus and minus zoom, and Enter drops a pin at its middle\."/);
  const main = read('..', 'src', 'main.js');
  assert.match(main, /if \(e\.target\.id === 'overlay' && e\.key\.startsWith\('Arrow'\)\) return;/, 'there the arrows turn the globe, and do not also move time');
  // Enter means the middle of the view as the keys have left it. The camera is only moved when a frame
  // is drawn, so Enter straight after an arrow key would otherwise pin the middle of the frame before.
  const tap = main.slice(main.indexOf('async function onTap'), main.indexOf('// When the list is slow'));
  assert.match(tap, /if \(byKey\) globe\.place\(\);\s*const world = globe\.fromScreen\(x, y\);/);
});

// ---- one screen

test('a phone held upright is one screen: the card yields before the page grows', () => {
  const rule = /@media \(max-width: 859px\) and \(min-height: 600px\) \{([\s\S]*?)\n\}/.exec(css)[1];
  assert.match(rule, /height: 100dvh/);
  assert.match(rule, /minmax\(112px, auto\)/, 'the card may shrink, but keeps room for a line or two');
  assert.match(rule, /\.card \{ min-height: 0; overflow: auto;/);
  assert.match(rule, /:not\(:has\(#place:focus\)\)/, 'but not while the place box is being typed in');
});
