// Motion: what the device asks, what the visitor chose, and the control that appears only where the two can differ.

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { LESS_MOTION, motionWords, watchMotion } from '../src/motion.js';

const read = (name) => fs.readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
// a stand-in for the browser's answer, which can change while the page is open
function device(matches) {
  const heard = [];
  return { matches, addEventListener: (kind, f) => heard.push([kind, f]), set(now) { this.matches = now; heard.forEach(([, f]) => f()); }, heard };
}

test('a device that asks for less motion gets it, until the visitor turns motion on', () => {
  const media = device(true);
  let told = 0;
  const motion = watchMotion(media, () => { told += 1; });
  assert.deepEqual([motion.asked, motion.chosen, motion.still], [true, false, true]);
  motion.choose(true);
  assert.deepEqual([motion.asked, motion.chosen, motion.still], [true, true, false]);
  motion.choose(false);
  assert.equal(motion.still, true);
  assert.equal(told, 2, 'the page is told of each choice');
});

test('a device that asks for nothing is never held still, whatever was chosen', () => {
  const motion = watchMotion(device(false));
  assert.deepEqual([motion.asked, motion.still], [false, false]);
  motion.choose(false);
  assert.equal(motion.still, false);
});

test('the page follows the device when its setting changes while the page is open', () => {
  const media = device(false);
  let told = 0;
  const motion = watchMotion(media, () => { told += 1; });
  assert.equal(media.heard[0][0], 'change');
  media.set(true);
  assert.deepEqual([told, motion.asked, motion.still], [1, true, true]);
  media.set(false);
  assert.deepEqual([told, motion.asked, motion.still], [2, false, false]);
  // an older browser has only the older way to listen
  const old = { matches: true, addListener(f) { this.f = f; } };
  let heard = 0;
  const followed = watchMotion(old, () => { heard += 1; });
  old.matches = false;
  old.f();
  assert.deepEqual([heard, followed.asked], [1, false]);
});

test('a change the browser never tells of is found at the page\'s next frame, and told once', () => {
  // Chromium: a page that reads `matches` between the change and the browser's event never gets the event.
  // So the page never reads it directly: it asks `sync`, and whoever finds the change first tells of it.
  const media = device(false);
  let told = 0;
  const motion = watchMotion(media, () => { told += 1; });
  media.matches = true;                     // changed, and no event
  assert.deepEqual([motion.asked, motion.still, told], [false, false, 0], 'not yet known');
  motion.sync();                            // the next frame
  assert.deepEqual([motion.asked, motion.still, told], [true, true, 1]);
  motion.sync();
  media.heard.forEach(([, f]) => f());      // and the event, late
  assert.equal(told, 1, 'told once, not once by each');
  const main = read('src/main.js');
  assert.match(main, /function frame\(time\) \{\n  lessMotion\.sync\(\);/);
  // in the module, `matches` is read in two places only: once at the start, and in sync
  assert.equal((read('src/motion.js').match(/media\.matches/g) ?? []).length, 2);
});

test('the control is there only where the device asks for less motion, and says which way it stands', () => {
  const off = motionWords(watchMotion(device(true)));
  assert.deepEqual([off.show, off.pressed, off.name, off.why], [true, false, 'Motion: off', ', as your device asks']);
  assert.match(off.title, /Your device asks websites for less motion/);
  assert.match(off.title, /for this visit/);
  const chosen = watchMotion(device(true));
  chosen.choose(true);
  const on = motionWords(chosen);
  assert.deepEqual([on.show, on.pressed, on.name, on.why], [true, true, 'Motion: on', '']);
  assert.match(on.title, /turns it off again/);
  // a device that asks for nothing: no control at all
  assert.equal(motionWords(watchMotion(device(false))).show, false);
});

test('the choice lasts for the visit: it is kept in the page and nowhere in the browser', () => {
  const source = read('src/motion.js');
  for (const never of ['Storage', 'cookie', 'indexedDB', 'location', 'history']) assert.ok(!source.includes(never), never);
  assert.match(read('about.html'), /the site stores nothing in your browser/);
  // and a fresh page starts from what the device asks
  assert.equal(watchMotion(device(true)).still, true);
});

test('the page asks one place whether to move, and nothing else reads the device\'s setting', () => {
  const main = read('src/main.js');
  assert.equal(LESS_MOTION, '(prefers-reduced-motion: reduce)');
  assert.match(main, /const lessMotion = watchMotion\(window\.matchMedia\(LESS_MOTION\), \(\) => showMotion\(\)\);/);
  assert.equal((main.match(/matchMedia\(/g) ?? []).length - (main.match(/matchMedia\(LESS_MOTION\)/g) ?? []).length, (main.match(/matchMedia\('\((?!prefers-reduced-motion)/g) ?? []).length, 'no other reading of the reduced-motion setting');
  assert.doesNotMatch(main, /prefers-reduced-motion|reducedMotion/);
  assert.ok((main.match(/lessMotion\.still/g) ?? []).length >= 10, 'every cut the page makes asks the same question');
  // the control: pressing it chooses the opposite of how things stand, and the page's styles follow
  assert.match(main, /el\.motion\.addEventListener\('click', \(\) => lessMotion\.choose\(lessMotion\.still\)\);/);
  assert.match(main, /document\.documentElement\.classList\.toggle\('motion-on', lessMotion\.asked && lessMotion\.chosen\);/);
  // turned off with a run under way: that run is cut to its end, as it would have been had it begun that way
  assert.match(main, /if \(lessMotion\.still && state\.playing && state\.stopAt !== null\) \{\s+state\.target = state\.stopAt;\s+state\.age = state\.stopAt;\s+stopPlaying\(true\);/);
});

test('the control is on the page, hidden until wanted, and the styles honor the choice', () => {
  const html = read('index.html');
  assert.match(html, /<button type="button" class="link stage-control stage-motion" id="motion" aria-pressed="false" hidden><span id="motion-name">Motion: off<\/span><span class="why" id="motion-why">, as your device asks<\/span><\/button>/);
  const css = read('src/styles.css');
  // every rule under the device's setting stands down when the visitor has turned motion on
  const block = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce) {'));
  const rules = block.slice(block.indexOf('{') + 1, block.indexOf('\n}')).trim().split('\n').map((r) => r.trim());
  assert.equal(rules.length, 3);
  for (const rule of rules) assert.match(rule, /^html:not\(\.motion-on\) /, rule);
  assert.equal((css.match(/prefers-reduced-motion/g) ?? []).length, 1);
  // out of the way: a corner of the stage, costing the page no height; the reason shows only where there is room
  assert.match(css, /\.stage-motion \{ position: absolute; right: 0; top: 6px; z-index: 3; \}/);
  assert.match(css, /\.stage-motion \.why \{ display: none; \}\s*@media \(min-width: 1024px\) and \(min-height: 520px\) \{\s*\.stage-motion \.why \{ display: inline; \}/);
  assert.match(css, /\.stage-motion\[hidden\], #app\[data-state='loading'\] \.stage-motion, #app\[data-state='unsupported'\] \.stage-motion \{ display: none; \}/);
  // and the About page says what it is, where a visitor who thinks the site is broken would look
  const about = read('about.html');
  const wrong = about.slice(about.indexOf('<h2 id="wrong">'), about.indexOf('<h2 id="code">'));
  assert.match(wrong, /If the globe jumps where you expected it to move, your device is asking websites for less motion/);
  assert.match(wrong, /“Motion: off”, turns motion on for that visit/);
});
