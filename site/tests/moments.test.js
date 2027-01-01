import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MOMENTS, momentAt } from '../src/moments.js';
import { shareWords } from '../src/share.js';
import { decodeLink, encodeLink } from '../src/link.js';
import { FORK, FUTURE, SPAN, ageWords } from '../src/time.js';
import { NOT_A_FORECAST } from '../src/scenarios.js';
import { kmBetween, loadMotion, lonLatToVec, vecToLonLat } from '../src/geo/rotate.js';
import { loadMesh } from '../src/geo/mesh.js';
import { bundleBytes } from '../checks/bundle.mjs';
import { crustToday, makePin, pinPosition } from '../src/pin.js';
import { ICE, SHALLOW, Sea, readingAt, unpack } from '../src/sea.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const bundle = path.join(here, '..', 'public', 'data', 'v1');
const skip = fs.existsSync(path.join(bundle, 'motion.bin')) ? false : 'the data bundle is not built (python3 pipeline/build.py)';

test('the named moments run from just ahead of today back into the past, and each says one plain thing', () => {
  assert.ok(MOMENTS.length >= 8 && MOMENTS.length <= 11, 'about eight, with today and the fork');
  assert.deepEqual(MOMENTS.map((m) => m.age), [...MOMENTS.map((m) => m.age)].sort((a, b) => a - b), 'nearest first');
  assert.deepEqual(MOMENTS.slice(0, 2).map((m) => m.key), ['fork', 'today']);
  assert.equal(new Set(MOMENTS.map((m) => m.key)).size, MOMENTS.length);
  for (const m of MOMENTS) {
    assert.ok(m.age <= SPAN && m.age >= -FUTURE, `${m.name} is on the timeline`);
    assert.ok(m.age >= -FORK, `${m.name} needs no scenario picked first`);
    assert.ok(m.name.length <= 28, `${m.name} fits a row on a phone`);
    assert.ok(m.line.length <= 150 && m.line.endsWith('.'), `${m.name}: ${m.line.length} characters`);
    assert.ok(!/\b(Ma|Myr|mya|Ga)\b/.test(m.line) && !/—/.test(m.line), `${m.name} keeps to plain words`);
    // a moment in the past turns the globe to a place and names where its date comes from
    if (m.age > 0) {
      assert.ok(Math.abs(m.at[0]) <= 180 && Math.abs(m.at[1]) <= 90, `${m.name} has a place to face`);
      assert.ok(m.more[0].length > 3 && m.more[1].startsWith('https://'), `${m.name} names a page`);
    } else assert.equal(m.at, null);
  }
  assert.match(MOMENTS.find((m) => m.age === -FORK).line, /scenarios/, 'the future is told as scenarios');
});

test('the sheet named for moments lists the moments first, then the stories under a heading of their own', () => {
  const read = (name) => fs.readFileSync(path.join(here, '..', name), 'utf8');
  const main = read('src/main.js');
  const build = main.slice(main.indexOf('// The moments sheet does what its name says first'), main.indexOf('const openMoments = '));
  assert.ok(build.length > 0, 'the sheet is built in one run of the page\'s script');
  // in the order the list is filled: the way down, the moments, the heading, the stories
  const order = ['el.momentList.append(skipItem);', 'for (const m of MOMENTS) {', 'el.momentList.append(storiesHead);', 'for (const story of STORIES) {'].map((line) => build.indexOf(line));
  assert.ok(order.every((at) => at >= 0), 'each part is put in the list');
  assert.deepEqual(order, [...order].sort((a, b) => a - b), 'and in that order');
  // the heading says what a story is, in words that set it apart from a moment
  assert.match(build, /createElement\('h3'\), \{ textContent: 'Stories' \}\)/);
  assert.match(build, /textContent: 'A story takes you through several moments, one step at a time\.'/);
  // a pinned place's own story leads the stories, not the sheet
  assert.match(main, /storiesHead\.after\(ownItem\);/);
  assert.doesNotMatch(main, /momentList\.prepend\(/);
  // the way down brings the heading up under the sheet's name, however many lines that name takes, and hands the
  // keyboard the first story without scrolling again
  assert.match(build, /textContent: 'Skip to the stories'/);
  assert.match(build, /const name = el\.moments\.querySelector\('\.sheet-head'\)\.getBoundingClientRect\(\);\s+el\.moments\.scrollTop \+= storiesHead\.getBoundingClientRect\(\)\.top \+ storiesHead\.clientTop - name\.bottom;/);
  assert.match(build, /storiesHead\.nextElementSibling\.querySelector\('\.story-row'\)\.focus\(\{ preventScroll: true \}\);/);
  const css = read('src/styles.css');
  assert.match(css, /\.moments \.moments-part \{ border-top-width: 3px;[^}]*\}/, 'a heavier rule sets the stories off');
  assert.match(css, /\.moments-skip \.link \{ min-height: 44px;/, 'big enough to press');
  // "Show me a story" opens the same sheet with the stories alone: no moments, no way down, no heading, and no rule over the first of them
  assert.match(main, /\$\('moments-title'\)\.textContent = storiesOnly \? 'Pick a story' : 'Jump to a moment';/);
  assert.match(css, /\.stories-only \.moments li:not\(:has\(\.story-row\)\) \{ display: none; \}/);
  assert.match(css, /\.stories-only \.moments \.moments-part \+ li \{ border-top: 0; \}/);
  // and the pass that opens the sheet on three screens has passed
  const record = JSON.parse(read('../passes/results/sizes.json')).the_sheet_of_moments;
  assert.ok(Array.isArray(record) && record.length === 3, 'the device pass has looked at the sheet on three screens');
  for (const row of record) assert.ok(row.passed, `${row.screen}: ${JSON.stringify(row.checks)}`);
});

test('the timeline knows when it is resting on a named moment', () => {
  assert.equal(momentAt(66).key, 'impact');
  assert.equal(momentAt(66.4).key, 'impact');
  assert.equal(momentAt(67), null);
  assert.equal(momentAt(0).key, 'today');
  assert.equal(momentAt(-FORK).key, 'fork');
});

test('a link carries which way the globe faces, in whole degrees', () => {
  const home = { lon: -95, lat: 22, zoom: 1 };
  assert.equal(encodeLink({ age: 0, pin: null, view: home, home }), '', 'the opening view is not spelled out');
  assert.equal(encodeLink({ age: 0, pin: null, view: null, home }), '');
  assert.equal(encodeLink({ age: 0, pin: null, view: { lon: -80.4, lat: 22.2, zoom: 1 }, home }), '#v=-80,22');
  assert.equal(encodeLink({ age: 66, pin: null, view: home, home }), '#t=66&v=-95,22', 'a link that says anything says the facing too');
  assert.equal(encodeLink({ age: 66, pin: null, view: { lon: -62.1, lat: 24.9, zoom: 1.46 }, home }), '#t=66&v=-62,25,1.5');
  assert.equal(encodeLink({ age: 66, pin: null, view: null, home }), '#t=66', 'no facing is given when the page passes none');
  assert.equal(encodeLink({ age: 0, pin: null, view: { lon: 185, lat: -0.2, zoom: 1 }, home }), '#v=-175,0', 'longitude wraps, and there is no minus zero');
  assert.equal(encodeLink({ age: 0, pin: null, view: { lon: 0, lat: 89, zoom: 9 }, home }), '#v=0,85,4', 'kept within what the globe can show');
  assert.deepEqual(decodeLink('#t=66&v=-62,25,1.5').view, { lon: -62, lat: 25, zoom: 1.5 });
  assert.deepEqual(decodeLink('#v=10,-40').view, { lon: 10, lat: -40, zoom: 1 });
  assert.deepEqual(decodeLink('#v=12,5,9').view, { lon: 12, lat: 5, zoom: 4 });
  for (const bad of ['#v=', '#v=a,b', '#v=200,0', '#v=10,-90', '#v=10', '#v=1,2,3,4']) assert.equal(decodeLink(bad).view, null, bad);
  // and a link from before the facing was kept still opens
  assert.equal(decodeLink('#t=66').view, null);
});

test('a shared link describes the view it opens, and never a place found by device location', () => {
  const tagline = 'How the continents moved, and where they may go next.';
  const said = '250 million years ago, San Antonio sat about 4° north of the equator, in the tropics.';
  assert.equal(shareWords({ age: 0, tagline }), tagline);
  assert.equal(shareWords({ age: 250, tagline }), `The continents ${ageWords(250)}.`);
  assert.equal(shareWords({ age: 250, readout: said, tagline }), said);
  assert.equal(shareWords({ age: 250, readout: said, personal: true, tagline }), 'The continents 250 million years ago.', 'the pin is not in the link, so its sentence is not in the words');
  assert.equal(shareWords({ age: 0, readout: 'Where you are today, about 29° north of the equator.', personal: true, tagline }), tagline);
  // ahead of today every version says it is a scenario
  assert.equal(shareWords({ age: -150, scenario: 'Aurica', tagline }), `The continents 150 million years ahead, as Aurica has them. ${NOT_A_FORECAST}`);
  assert.equal(shareWords({ age: -20, tagline }), `The continents 20 million years ahead. ${NOT_A_FORECAST}`);
  assert.ok(shareWords({ age: -150, readout: 'In Aurica, Miami would sit about 9° north of the equator.', scenario: 'Aurica', tagline }).endsWith(NOT_A_FORECAST));
});

// What each line claims, checked against the data the globe draws from. If the model or the maps
// change and a line stops being true of this globe, this is where it shows.
test('each moment\'s line is true of what this globe draws at that age', { skip }, async () => {
  const read = (name) => bundleBytes(path.join(bundle, name));
  const json = (name) => JSON.parse(fs.readFileSync(path.join(bundle, name), 'utf8'));
  const mesh = loadMesh(json('mesh.json'), read('mesh.bin'));
  const motion = loadMotion(json('motion.json'), read('motion.bin'));
  const seaMeta = json('sea.json');
  const sea = new Sea('').use(seaMeta, await unpack(read('sea.bin')));
  const then = ([lon, lat], age) => pinPosition(motion, makePin(motion, crustToday(mesh, motion, lonLatToVec(lon, lat))), age);
  const km = (a, b, age) => kmBetween(then(a, age), then(b, age));
  const reads = ([lon, lat], age) => readingAt(sea.history(lat, lon), seaMeta.ages, age);
  const at = Object.fromEntries(MOMENTS.map((m) => [m.key, m.age]));

  // every past moment has ground to turn the globe to
  for (const m of MOMENTS.filter((x) => x.at)) assert.ok(then(m.at, m.age), `${m.name}: the place it faces exists then`);

  // Rodinia: the old cores of North America, northern Europe, the Amazon and Australia lie within reach of each other
  const cores = [[-90, 55], [28, 60], [-60, -8], [133, -25]];
  for (const c of cores.slice(1)) assert.ok(km(cores[0], c, at.rodinia) < 5000, 'the cores are gathered');
  // Gondwana: its parts are together, and it reaches the South Pole
  const south = [[25, -28], [-60, -8], [78, 18], [133, -25], [80, -75]];
  for (const c of south.slice(1)) assert.ok(km(south[0], c, at.gondwana) < 7000, 'the southern continents are one');
  assert.ok(vecToLonLat(then([-5, 12], at.gondwana))[1] < -65, 'West Africa is near the South Pole');
  // Pangaea: North America lies against Africa. Nova Scotia and Morocco are a few hundred km apart, not an ocean
  const halifax = [-63.57, 44.65];
  const casablanca = [-7.59, 33.57];
  assert.ok(km(halifax, casablanca, at.pangaea) < 1000, 'Nova Scotia is beside Morocco');
  // The Atlantic opens: Nova Scotia has moved off Morocco since Pangaea, and is still far closer than today
  assert.ok(km(halifax, casablanca, at.atlantic) > km(halifax, casablanca, 200) + 200, 'the gap has opened');
  assert.ok(km(halifax, casablanca, at.atlantic) < 1500, 'and is still narrow');
  // A sea across North America: shallow sea from Texas to Manitoba
  for (const place of [[-98.49, 29.42], [-97.14, 49.9]]) assert.equal(reads(place, at.seaway), SHALLOW, 'the middle of the continent is under a shallow sea');
  // The dinosaurs' last day: nothing here to draw; the place is there to face
  // India runs into Asia: India is far closer to Tibet than when it was an island, and no longer racing
  const india = [80, 25];
  const lhasa = [91.11, 29.65];
  assert.ok(km(india, lhasa, at.india) < 0.6 * km(india, lhasa, 66), 'India has closed most of the gap');
  // Australia leaves Antarctica: Tasmania is twice as far from Antarctica as when they were joined, and East Antarctica is under ice
  const hobart = [147.33, -42.88];
  const oates = [159, -69.5];
  assert.ok(km(hobart, oates, at.australia) > 1.8 * km(hobart, oates, 66), 'ocean has opened between them');
  assert.equal(reads([106.8, -78.5], at.australia), ICE, 'an ice sheet lies on East Antarctica');
});
