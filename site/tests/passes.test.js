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
  const tap = main.slice(main.indexOf('async function onTap'), main.indexOf('// The ground under a tap at the age on screen'));
  const wait = tap.indexOf('await placesSoon()');
  assert.ok(wait > 0 && tap.indexOf('await', wait + 1) < 0, 'one wait');
  assert.ok(tap.indexOf('tappedCrust(world)') > 0 && tap.indexOf('tappedCrust(world)') < wait, 'the ground is found before it');
  for (const reads of ['state.age', 'globe.rotations', 'ahead.turns', 'globe.fromScreen', 'findCrust', 'blockUnder', 'crustToday', 'tappedCrust']) {
    assert.ok(!tap.slice(wait).includes(reads), `${reads} is not read after the wait`);
  }
  const lookup = main.slice(main.indexOf('function tappedCrust'), main.indexOf('// When the list is slow'));
  assert.ok(!/\b(await|async)\b/.test(lookup), 'and finding it does not wait for anything');
  for (const does of ['blockUnder(', 'findCrust(', 'crustToday(']) assert.ok(lookup.includes(does));
});

test('a tap is the choice of place from the moment it is made, and a late name is only a name', () => {
  const main = read('..', 'src', 'main.js');
  // of two taps waiting for the list, the later one has to win: each takes its number before it waits
  assert.match(main, /async function placesSoon\(\) \{\s*placeChoice \+= 1;\s*const mine = placeChoice;[\s\S]*?await [\s\S]*?return mine === placeChoice;\s*\}/);
  // a pin named after the wait is renamed in place: dropping it again would stop the globe following
  // it and cancel a camera move begun in between
  const later = main.slice(main.indexOf('function nameLater'), main.indexOf('// A tag for a pin that was not picked by name'));
  assert.ok(later.includes('state.pin === pin'), 'only if it is still the pin');
  for (const not of ['dropPin(', 'pinToday(', 'cancelFlight', 'state.follow', 'placeChoice', 'flyTo(', 'play(']) {
    assert.ok(!later.includes(not), `the late name does not touch ${not}`);
  }
});

test('the tap pass: with the place list held back, only the name of a pin ever waits', () => {
  const taps = record('taps');
  assert.ok(taps.passed && taps.errors.length === 0);
  const running = taps.checks['with time running, a tap pins the ground that was under it'];
  assert.deepEqual(running.taps.map((r) => r['list late by, ms']), [0, 700, 3000], 'on time, inside the wait, and past it');
  for (const r of running.taps) assert.ok(r['apart, degrees'] <= taps['close, degrees'], `list ${r['list late by, ms']} ms late: the pin is on the ground that was tapped`);
  assert.ok(Math.min(...running['time moved on while the late ones waited, Myr']) > 30, 'and time really did move on while the taps waited');
  const two = taps.checks['of two taps while the list is slow, the later one is the pin'];
  assert.ok(two['from the second, degrees'] <= taps['close, degrees'] && two['from the first, degrees'] > 1);
  const late = taps.checks['a pin named late is only renamed'];
  assert.match(late['named at first'], /°/);
  assert.doesNotMatch(late['named once the list came'], /°/);
  assert.deepEqual(late['following the pin, before and after'], [true, true]);
  assert.ok(late['still running'] && late['pin moved, degrees'] === 0);
  assert.ok(taps.checks['and the same ahead of today'].passed);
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

test('the postcard pass: a picture for every view, saved as shown, and the page left as it was', () => {
  const pass = record('postcard');
  assert.ok(pass.passed && pass.missed.length === 0);
  const views = pass.checks['a postcard for each view'];
  assert.deepEqual(views.errors, []);
  assert.ok(views.rows.length >= 8);
  for (const row of views.rows) {
    assert.ok(row.drawn && row.wide === 2400 && row.tall === 1260 && row.type === 'image/jpeg', `${row.view}: drawn at the full size`);
    assert.equal(row.fits, true, `${row.view}: every word is inside the card`);
    assert.ok(row.bytes < 900000, `${row.view}: light enough to send`);
    assert.ok(row.paper && row.table && row.globe_colors >= 12, `${row.view}: the card is on its paper and the globe is not blank`);
    assert.equal(row['stage left as it was'], true, `${row.view}: the globe is back at its size and facing`);
  }
  const pinned = views.rows.filter((r) => /a pin|plates view|long name/.test(r.view));
  assert.ok(pinned.length >= 5 && pinned.every((r) => r.pin_red >= 40), 'where there is a pin it is in the picture');
  const saved = pass.checks['save image and copy link'];
  assert.deepEqual(saved.saved.name, saved['the sheet showed'].name);
  assert.equal(saved.saved.bytes, saved['the sheet showed'].bytes, 'the file saved is the picture shown');
  // the link handed over is the page's own view, carried before the # sign for the host to read, and it opens that view again
  const [page, view] = saved['the address'].split('#');
  assert.equal(saved.copied, `${page}at?${view}`);
  assert.ok(view.startsWith('t=90&p=29.424,-98.494') && !saved.copied.includes('#'));
  assert.deepEqual(saved['opening what was copied'], { address: saved['the address'], time: 90, place: 'San Antonio' });
  const own = pass.checks['a pin placed by location'];
  assert.ok(own['the pin is the device\'s own'] && !own.copied.includes('p='), 'a place found by device location stays out of the link');
  assert.match(own['the sheet says'], /Your location is not in it\. The picture does show your pin/);
  const moment = pass.checks['one moment, and the sheet closes cleanly'];
  assert.equal(moment['when the sheet opened'].playing, 0, 'opening the sheet stops time');
  const opened = moment['when the sheet opened'];
  const keyed = Object.entries(moment['after the keys that move time']);
  assert.deepEqual(keyed.map(([focus]) => focus), ['close-share', 'share-link', 'share-sheet'], 'the keys are pressed from each place the focus can be');
  for (const [focus, after] of keyed) {
    assert.deepEqual(after, { age: opened.age, playing: 0, open: true, link: opened.link, when: opened.when, facing: opened.facing },
      `the keys that move time, pressed with the focus on ${focus}, leave the time, the link, the postcard and the globe alone`);
    assert.match(after.link, /t=\d/, 'and the link compared is the one the page wrote once time had stopped');
  }
  assert.deepEqual(moment['after Escape'], { open: false, focus: 'share', src: null, file: null });
  const keeps = pass.checks['the postcard keeps up with the page'];
  assert.deepEqual(keeps['left alone']['when it appeared'], keeps['left alone']['three seconds on'], 'left alone, the postcard is drawn once');
  const late = keeps['a map that arrives late'];
  assert.ok(late['maps still on their way when the sheet opened'] >= 1 && late['drawn before they came'], 'the sheet was opened before the maps of that age were in');
  assert.ok(late.after.made > late.before.made && late.after.picture !== late.before.picture, 'the postcard is drawn again when they come, though nothing eases');
  assert.ok(late['how far apart the globes are, of 255']['the early one from the late one'] > 3, 'and it is a different picture');
  assert.ok(late['how far apart the globes are, of 255']['the late one from one made afresh'] < 0.5, 'the same as one made once everything is in');
  assert.ok(late.after['save image can be pressed']);
  const run = keeps['a run that was to follow'];
  assert.ok(run['the camera was on its way when Share was pressed']);
  assert.ok(run['time under the sheet, each half second'].length >= 8 && run['time under the sheet, each half second'].every(([playing, age]) => playing === 0 && age === 0), 'time does not start under the sheet');
  assert.deepEqual(run['the postcard'], { drawn: true, when: 'Today', title: 'San Antonio', save: true });
  assert.deepEqual(run['after the sheet closed'], [0, 0], 'and the run is dropped, not put off');
  const idle = keeps['a globe nobody has touched'];
  const turn = idle['degrees turned in 0.7 s'];
  assert.ok(turn.before > 0.5 && turn['under the sheet'] === 0 && turn['under the sheet, later'] === 0 && turn.after > 0.5, 'the slow turn holds still under the sheet and goes on after');
  const [once, later] = idle['postcards made, once the page had everything and 2.5 s on'];
  assert.equal(once, later);
  assert.ok(!idle['the link copied'].includes('#'), 'the link from an untouched page is still the bare address');
  assert.ok(keeps.passed);
  const screens = pass.checks['the sheet fits the screen'];
  assert.ok(screens.rows.length >= 9 && screens.rows.every((r) => r.fits && r.scrolls <= 1), 'the sheet needs no scrolling on any screen measured');
  assert.ok(screens.rows.some((r) => r.kind === 'phone on its side'));
});
