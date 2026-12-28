// A pin's speed and distance: the frame they are measured in, the measuring, and the sentence on the card.

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { frameTurn, loadFrame, overMantle } from '../src/geo/frame.js';
import { kmBetween, loadMotion, lonLatToVec, slerp } from '../src/geo/rotate.js';
import { MEASURED, TOO_FAST, cmAYear, kmSince, travelAt, travelOf } from '../src/travel.js';
import { travelLine } from '../src/readout.js';
import { CERTAINTY } from '../src/time.js';
import { loadBundle, pinAt } from '../checks/accuracy.mjs';

const read = (name) => fs.readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
const json = (name) => JSON.parse(read(name));
const about = (z, degrees) => { const h = (degrees * Math.PI) / 360; return [0, 0, z * Math.sin(h), Math.cos(h)]; };
const STILL = [0, 0, 0, 1];
// one plate, turning about the pole at a steady rate: `degrees` in 200 million years
const turning = (degrees) => loadMotion({ ids: [101], offset: [0], count: [2], reaches: [200] }, new Float32Array([0, ...STILL, 200, ...about(1, degrees)]));
const onEquator = (until = 1000) => ({ present: lonLatToVec(0, 0), plateId: 101, until });
const KM_PER_DEGREE = (6371 * Math.PI) / 180;
const near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what ?? ''} ${a} is not within ${by} of ${b}`);

// ---- the frame

test('the frame\'s turn is the table\'s at a whole age and a blend of its neighbors between', () => {
  const frame = loadFrame({ step_ma: 1, turns: [STILL, about(1, 2), about(1, 6)] });
  assert.equal(frame.reach, 2);
  assert.deepEqual(frameTurn(frame, 0), STILL);
  near(kmBetween(overMantle(frame, 1, lonLatToVec(0, 0)), lonLatToVec(2, 0)), 0, 1e-6);
  near(kmBetween(overMantle(frame, 1.5, lonLatToVec(0, 0)), lonLatToVec(4, 0)), 0, 1e-6, 'half-way');
  assert.deepEqual(frameTurn(frame, 1.5), slerp(about(1, 2), about(1, 6), 0.5));
  // past its end it holds its last turn, and before today its first: nothing is made up beyond the table
  assert.deepEqual(frameTurn(frame, 9), frameTurn(frame, 2));
  assert.deepEqual(frameTurn(frame, -3), STILL);
});

test('the table the site ships reaches 200 million years, a million at a time, and starts from no turn at all', () => {
  const table = json('public/data/v1/frame.json');
  assert.equal(table.step_ma, 1);
  assert.equal(table.turns.length, 201);
  assert.deepEqual(table.turns[0], [0, 0, 0, 1], 'today the two frames are the same frame');
  for (const q of table.turns) near(Math.hypot(...q), 1, 1e-6, 'a rotation');
  // no jump from one million years to the next: the frames part by a few kilometers a million years, not by hundreds
  for (let n = 1; n < table.turns.length; n += 1) {
    const dot = Math.min(1, Math.abs(table.turns[n].reduce((s, v, i) => s + v * table.turns[n - 1][i], 0)));
    assert.ok(2 * Math.acos(dot) * 6371 < 130, `between ${n - 1} and ${n} million years`);
  }
  assert.ok(loadFrame(table).reach >= MEASURED + 2.5, 'room to average a speed at the oldest age a number is given for');
  // the pipeline's own record: one turn for every plate, which is what lets a single table stand for a whole model
  const made = json('../pipeline/results/frame.json');
  assert.equal(made.passed, true);
  assert.ok(made.plates_in_both >= 400 && made.plate_moments_compared >= 50000);
  assert.ok(made.worst_between_plates.km <= made.limit_km && made.worst_blend.km <= made.limit_km);
  assert.ok(made.turn_degrees_at['10'] > 3, 'and the turn is not small: several degrees in the last 10 million years');
});

// ---- the measuring

test('a place is measured against the mantle: its own motion and the frame\'s turn together', () => {
  const still = loadFrame({ step_ma: 1, turns: Array.from({ length: 201 }, () => STILL) });
  // 20 degrees in 200 million years on the equator: 0.1 degree, 11.1 km, each million years
  const travel = travelOf(turning(20), still, onEquator());
  assert.equal(travel.reach, 200);
  near(kmSince(travel, 100), 10 * KM_PER_DEGREE, 0.01);
  near(kmSince(travel, 37.25), 3.725 * KM_PER_DEGREE, 0.01, 'between two measured points');
  assert.equal(kmSince(travel, 0), 0);
  near(cmAYear(travel, 60), KM_PER_DEGREE / 100, 1e-4, 'a tenth of a degree a million years is about 1.1 cm a year');
  near(cmAYear(travel, 0), KM_PER_DEGREE / 100, 1e-4, 'at today, over the last two and a half million years');
  // a frame that turns the other way just as fast: against the mantle the place has not moved
  const back = loadFrame({ step_ma: 1, turns: Array.from({ length: 201 }, (_, n) => about(-1, n / 10)) });
  const none = travelOf(turning(20), back, onEquator());
  near(kmSince(none, 180), 0, 0.01);
  near(cmAYear(none, 90), 0, 1e-4);
  // and one that turns the same way: twice as far
  const along = loadFrame({ step_ma: 1, turns: Array.from({ length: 201 }, (_, n) => about(1, n / 10)) });
  near(kmSince(travelOf(turning(20), along, onEquator()), 180), 36 * KM_PER_DEGREE, 0.05);
});

test('nothing is measured past where the ground or the table ends, and ground under a million years old is not measured at all', () => {
  const still = loadFrame({ step_ma: 1, turns: Array.from({ length: 201 }, () => STILL) });
  const young = travelOf(turning(20), still, onEquator(83));
  assert.equal(young.reach, 83);
  near(kmSince(young, 500), 8.3 * KM_PER_DEGREE, 0.01, 'no further back than the ground goes');
  near(cmAYear(young, 82), KM_PER_DEGREE / 100, 1e-4, 'a speed near the start is averaged over what there is');
  assert.equal(travelOf(turning(20), still, onEquator(0.4)), null);
  assert.equal(travelOf(turning(20), still, onEquator(0)), null);
  assert.equal(travelOf(turning(20), still, onEquator(1000)).reach, 200, 'no further back than the table');
});

test('numbers are given for the last 180 million years only: not before, not ahead of today, not before the ground existed', () => {
  assert.equal(MEASURED, 180);
  assert.equal(MEASURED, CERTAINTY[0].to, 'as far back as the timeline draws its line solid');
  const still = loadFrame({ step_ma: 1, turns: Array.from({ length: 201 }, () => STILL) });
  const pin = onEquator();
  const travel = travelOf(turning(20), still, pin);
  assert.equal(travelAt(travel, pin, 180.5), null);
  assert.equal(travelAt(travel, pin, 400), null);
  assert.equal(travelAt(travel, pin, -25), null);
  assert.equal(travelAt(null, pin, 90), null, 'and nothing until the table has arrived');
  // in the past: the speed at that time, and no distance (it would sit beside a change in latitude measured another way)
  const then = travelAt(travel, pin, 90);
  assert.deepEqual([then.km, then.over, then.whole], [null, null, false]);
  near(then.cm, KM_PER_DEGREE / 100, 1e-4);
  // today: how fast now, and how far over the whole measured span
  const today = travelAt(travel, pin, 0);
  near(today.km, 18 * KM_PER_DEGREE, 0.01);
  assert.deepEqual([today.over, today.whole], [180, true]);
  // young ground: over as long as it has existed, and said to be
  const young = onEquator(83);
  const born = travelAt(travelOf(turning(20), still, young), young, 0);
  assert.deepEqual([born.over, born.whole], [83, false]);
  assert.equal(travelAt(travelOf(turning(20), still, young), young, 120), null);
  // a guard: were a model to have a plate lurch, no speed is given. In the past that leaves nothing to say;
  // at today the distance stays. Here 3 degrees a million years, about 33 cm a year; nothing in the site's
  // own model comes to 20.
  const ages = Array.from({ length: 21 }, (_, n) => n * 10);
  const racing = loadMotion({ ids: [101], offset: [0], count: [ages.length], reaches: [200] }, new Float32Array(ages.flatMap((age) => [age, ...about(1, age * 3)])));
  assert.equal(travelAt(travelOf(racing, still, pin), pin, 90), null);
  const lurch = travelAt(travelOf(racing, still, pin), pin, 0);
  assert.ok(lurch.km > 40000 && lurch.cm === null, JSON.stringify(lurch));
  assert.equal(TOO_FAST, 20);
});

// ---- the sentence

test('the card says how fast and how far in fixed sentences, and the first always names the yardstick', () => {
  const said = (age, s) => travelLine(age, s);
  // in the past: the speed at that time, with "then" to say so, and nothing after it
  assert.deepEqual(said(90, { km: null, over: null, whole: false, cm: 5.6 }), { first: 'It was then moving about 6 cm a year over the mantle.', more: '' });
  assert.deepEqual(said(90, { km: 2648, over: null, whole: false, cm: 5.6 }).more, '', 'whatever it is handed, no distance is said in the past');
  assert.deepEqual(said(0, { km: 6454, over: 180, whole: true, cm: 0.7 }), { first: 'It is moving about 1 cm a year over the mantle.', more: 'It has traveled about 6,500 km in 180 million years.' });
  assert.deepEqual(said(0, { km: 4931, over: 83, whole: false, cm: 7.02 }), { first: 'It is moving about 7 cm a year over the mantle.', more: 'It has traveled about 4,900 km since its ground formed, 83 million years ago.' });
  // no speed at today: the distance is then the first sentence, and carries the yardstick itself
  assert.deepEqual(said(0, { km: 6454, over: 180, whole: true, cm: null }), { first: 'It has traveled about 6,500 km over the mantle in 180 million years.', more: '' });
  // no speed in the past: nothing to say
  assert.equal(said(90, { km: null, over: null, whole: false, cm: null }), null);
  assert.equal(said(90, null), null);
  for (const s of [said(90, { km: null, over: null, whole: false, cm: 1 }), said(0, { km: 1, over: 180, whole: true, cm: 1 }), said(0, { km: 1, over: 180, whole: true, cm: null })]) {
    assert.match(s.first, /over the mantle/, 'a short screen shows the first sentence alone');
  }
});

test('distances are rounded to what the model can bear, and speeds to whole centimeters', () => {
  const far = (km) => travelLine(0, { km, over: 40, whole: false, cm: 3 }).more.replace(' since its ground formed, 40 million years ago.', '');
  assert.equal(far(3), 'It has traveled less than 10 km');
  assert.equal(far(9.99), 'It has traveled less than 10 km');
  assert.equal(far(14), 'It has traveled about 10 km');
  assert.equal(far(551), 'It has traveled about 550 km');
  assert.equal(far(994), 'It has traveled about 990 km');
  assert.equal(far(995), 'It has traveled about 1,000 km', 'from here on, to the nearest hundred');
  assert.equal(far(1049), 'It has traveled about 1,000 km');
  assert.equal(far(1050), 'It has traveled about 1,100 km');
  assert.equal(far(6449), 'It has traveled about 6,400 km');
  assert.equal(far(12036), 'It has traveled about 12,000 km');
  const fast = (cm) => travelLine(90, { km: null, over: null, whole: false, cm }).first;
  assert.equal(fast(0.2), 'It was then moving less than 1 cm a year over the mantle.');
  assert.equal(fast(0.49), 'It was then moving less than 1 cm a year over the mantle.');
  assert.equal(fast(0.5), 'It was then moving about 1 cm a year over the mantle.');
  assert.equal(fast(2.49), 'It was then moving about 2 cm a year over the mantle.');
  assert.equal(fast(2.5), 'It was then moving about 3 cm a year over the mantle.');
  assert.equal(fast(6.9), 'It was then moving about 7 cm a year over the mantle.');
  assert.equal(fast(12.6), 'It was then moving about 13 cm a year over the mantle.');
});

// ---- the site's own data

test('with the site\'s data, the speeds are the ones measured today and the distances are sane', () => {
  const bundle = loadBundle(new URL('../public/data/v1', import.meta.url).pathname);
  const at = (lat, lon, age) => { const pin = pinAt(bundle, lon, lat); return travelAt(travelOf(bundle.motion, bundle.frame, pin), pin, age); };
  // Geoscience Australia gives the Australian plate as moving around seven centimeters a year
  const sydney = at(-33.87, 151.21, 0);
  assert.ok(sydney.cm > 6 && sydney.cm < 8, `Sydney today: ${sydney.cm}`);
  // measured along the trail the globe draws instead, it would be under 3: the reason for the second frame
  const pin = pinAt(bundle, 151.21, -33.87);
  assert.ok(kmBetween(pin.trail[0], pin.trail[2]) / 2 / 10 < 3.5);
  const honolulu = at(21.307, -157.858, 0);
  assert.ok(honolulu.cm > 6 && honolulu.cm < 9 && honolulu.whole === false && honolulu.over < 100, 'the Pacific plate, on young ground');
  const london = at(51.507, -0.128, 0);
  assert.ok(london.cm > 1 && london.cm < 3 && london.whole && london.over === 180);
  assert.ok(london.km > 2500 && london.km < 5500, `London in 180 million years: ${london.km}`);
  const sanAntonio = at(29.424, -98.494, 0);
  assert.ok(sanAntonio.km > 5500 && sanAntonio.km < 7500 && sanAntonio.over === 180, `San Antonio in 180 million years: ${sanAntonio.km}`);
  // India's run north, the fastest any continent is known to have moved
  const mumbai = at(19.076, 72.878, 60);
  assert.ok(mumbai.cm > 10 && mumbai.cm < TOO_FAST, `Mumbai 60 million years ago: ${mumbai.cm}`);
  // the methods page gives two of these as its examples, and the trail's own speeds as the reason for the second frame
  const methods = read('methods.html');
  const today = (lat, lon) => travelLine(0, at(lat, lon, 0)).first;
  assert.equal(today(-33.87, 151.21), 'It is moving about 7 cm a year over the mantle.');
  assert.equal(today(29.424, -98.494), 'It is moving about 1 cm a year over the mantle.');
  assert.ok(methods.includes('the card gives Sydney about 7 cm a year today and San Antonio about 1'));
  // the length of the last 10 million years of the trail the globe draws, as a speed
  const alongTrail = (lat, lon) => { const p = pinAt(bundle, lon, lat); let km = 0; for (let n = 0; n < 10; n += 1) km += kmBetween(p.trail[n], p.trail[n + 1]); return km / 10 / 10; };
  assert.ok(alongTrail(-33.87, 151.21) < 3 && alongTrail(29.424, -98.494) > 5);
  assert.ok(methods.includes('Sydney covers less than 3 cm a year and San Antonio more than 5'));
  // Iceland's ground is younger than a million years where Reykjavik stands: nothing to measure
  const reykjavik = pinAt(bundle, -21.94, 64.15);
  assert.equal(travelAt(travelOf(bundle.motion, bundle.frame, reykjavik), reykjavik, 0), null);
});

// London, 77 million years ago: the case that showed the card contradicting itself. It read "It has since
// moved 10 degrees north", then "It was moving about 3 cm a year over the mantle. It has traveled about 880 km
// since." Ten degrees of latitude is 1,110 km. Nothing was miscounted: the latitude is measured against the
// spin axis, as the globe is drawn, and the distance over the mantle. And 3 cm a year was the speed at that
// time, not the average since.
test('London, 77 million years ago: a distance over the mantle does not sit beside a change in latitude', () => {
  const bundle = loadBundle(new URL('../public/data/v1', import.meta.url).pathname);
  const pin = pinAt(bundle, -0.128, 51.507);
  const travel = travelOf(bundle.motion, bundle.frame, pin);
  const latitude = (v) => (Math.asin(v[2] / Math.hypot(...v)) * 180) / Math.PI;
  // what the card's other sentences say, from the globe's own coordinates
  const [then, now] = [latitude(pin.trail[77]), latitude(pin.trail[0])];
  assert.deepEqual([Math.round(then), Math.round(now)], [42, 52], 'sat about 42 degrees north; today about 52');
  const north = Math.round(now) - Math.round(then);
  assert.equal(north, 10, 'It has since moved 10 degrees north');
  const northKm = (Math.abs(now - then) * Math.PI * 6371) / 180;
  near(northKm, 1110, 15);
  // what the first version put beside it: the path over the mantle since then, which is shorter than that move north
  const overMantle = kmSince(travel, 77);
  near(overMantle, 877, 10);
  assert.ok(overMantle < northKm - 200, 'two yardsticks: side by side they read as a contradiction');
  // the speed at that time, an average over the 5 million years around it, is not the average since
  const pace = cmAYear(travel, 77);
  near(pace, 2.6, 0.15);
  near(overMantle / 77 / 10, 1.1, 0.1, 'the average since');
  // the methods page gives this case, with these numbers, as its reason
  assert.ok(read('methods.html').includes('London has moved 10° north since 77 million years ago, which is 1,110 km, and has traveled 880 km over the mantle'));
  assert.equal(Math.round(overMantle / 10) * 10, 880);
  // so in the past the card gives the speed then, and no distance
  const said = travelAt(travel, pin, 77);
  assert.equal(said.km, null);
  assert.deepEqual(travelLine(77, said), { first: 'It was then moving about 3 cm a year over the mantle.', more: '' });
  // at today, where the card says nothing of a change in latitude, the speed now and the whole distance
  const today = travelLine(0, travelAt(travel, pin, 0));
  assert.deepEqual(today, { first: 'It is moving about 2 cm a year over the mantle.', more: 'It has traveled about 3,900 km in 180 million years.' });
});

test('no moment in the past gives a distance, for any place: the card never sets one beside a latitude change', () => {
  const bundle = loadBundle(new URL('../public/data/v1', import.meta.url).pathname);
  let moments = 0;
  for (const [lat, lon] of [[51.507, -0.128], [29.424, -98.494], [-33.87, 151.21], [19.076, 72.878], [21.307, -157.858], [-33.92, 18.42], [35.68, 139.69], [-77.85, 166.67]]) {
    const pin = pinAt(bundle, lon, lat);
    const travel = travelOf(bundle.motion, bundle.frame, pin);
    for (let age = 1; age <= 180; age += 1) {
      const said = travelAt(travel, pin, age);
      if (!said) continue;
      moments += 1;
      assert.equal(said.km, null);
      const line = travelLine(age, said);
      assert.match(line.first, /^It was then moving (about \d+|less than 1) cm a year over the mantle\.$/);
      assert.equal(line.more, '');
    }
  }
  assert.ok(moments > 1000);
});

test('pyGPlates, measuring in the mantle-frame model itself, agrees with the site', () => {
  const record = json('../pipeline/results/accuracy.json').travel_test;
  assert.equal(record.passed, true);
  assert.ok(record.places >= 400 && record.distances >= 2000 && record.speeds >= 1500);
  assert.deepEqual(record.limit, { km: 10, or_share_of_the_distance: 0.005, cm_a_year: 0.1 });
  assert.ok(record.worst_distance.km <= 10 && record.worst_speed.cm <= 0.1);
  assert.equal(record.over_the_limit, 0);
  assert.deepEqual(record.unanswered, []);
  assert.ok(record.fastest_cm_a_year < TOO_FAST, 'no place in the test is fast enough to be taken for a lurch');
});

// ---- on the page

test('the card carries the line in its own place, fitted to the room it has, and not where two yardsticks would sit side by side', () => {
  const html = read('index.html');
  assert.match(html, /<p class="readout-note" id="readout-note"><\/p>\s*<p class="readout-note" id="readout-travel" hidden><span id="travel-first"><\/span> <span class="more" id="travel-more"><\/span><\/p>/);
  const main = read('src/main.js');
  // never ahead of today, never where the ground did not exist, and never in the plates view, whose streaks are drawn against the spin axis
  assert.match(main, /const travel = shown >= 0 && !r\.missing && !state\.plates \? travelLine\(shown, travelAt\(state\.pin\.travel, state\.pin, shown\)\) : null;/);
  assert.match(main, /if \(state\.pin\) setReadout\(pinNow\(\)\);\s+\/\/ the card says a speed only out of the plates view/);
  // the table is fetched with the first pin, not with the page
  assert.equal((main.match(/frame\.json/g) ?? []).length, 2);
  assert.ok(main.indexOf('frame.json') > main.indexOf('function attachTravel()'));
  // how much of the line shows is measured by the page, not ruled by the size of the screen
  const css = read('src/styles.css');
  assert.match(css, /#readout-travel\[data-room="speed"\] \.more, #readout-travel\[data-room="none"\] \{ display: none; \}/);
  assert.doesNotMatch(css, /@media[^{]*\{\s*#readout-travel/, 'no rule by screen size: the fine grid of real page sizes showed none holds');
  assert.match(main, /const ROOM = \['both', 'speed', 'none'\];/);
  assert.match(main, /const over = \(\) => el\.card\.scrollHeight > el\.card\.clientHeight \|\| document\.documentElement\.scrollHeight > window\.innerHeight;/);
  assert.match(main, /for \(let room = 0; ; room \+= 1\) \{/, 'each fit starts from the fullest, so the choice does not depend on what showed before');
  assert.ok(main.indexOf('if (holds !== cardHolds)') > main.indexOf("el.goAhead.textContent = state.age < -0.5"), 'and is made once the card\'s buttons are in place');
  // fitted again when the card's box changes, when the window does (beside the globe the card's box need not), when the globe's share does, and when the fonts arrive
  assert.match(main, /new ResizeObserver\(fitTravel\)\.observe\(el\.card\);\s+window\.addEventListener\('resize', fitTravel\);\s+document\.fonts\?\.ready\.then\(fitTravel\);/);
  assert.match(main, /layoutBackdrop\(\);\s+fitTravel\(\);/);
});

test('the Sources sheet and the methods page credit the model the yardstick comes from', () => {
  const manifest = json('public/data/v1/manifest.json');
  const layer = manifest.sources.find((s) => s.key === 'travel');
  assert.equal(layer.label, 'Speed and distance');
  assert.equal(layer.title, 'A tectonic-rules-based mantle reference frame since 1 billion years ago');
  assert.equal(layer.license, 'CC BY 4.0');
  assert.match(layer.record, /^https:\/\/zenodo\.org\/records\/\d+$/);
  assert.match(layer.processing, /measured against the deep mantle/);
  assert.match(layer.processing, /the same for every plate/);
  assert.ok(manifest.files['frame.json'].bytes < 20000, 'one small table, not a second model');
  assert.equal(manifest.sources.findIndex((s) => s.key === 'travel'), manifest.sources.findIndex((s) => s.key === 'motion') + 1, 'listed beside the model the globe moves by');
});
