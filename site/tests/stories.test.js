import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { REWIND_SECONDS, STEP_SECONDS, STORIES, storyNamed } from '../src/stories.js';
import { FORK, scenarioNamed } from '../src/scenarios.js';
import { loadFuture, placeAhead, scenarioOf } from '../src/geo/future.js';
import { MOMENTS } from '../src/moments.js';
import { CERTAINTY, SPAN, certaintyAt } from '../src/time.js';
import { KIND, loadPlates, stretchesAt } from '../src/globe/plates.js';
import { kmBetween, loadMotion, lonLatToVec, vecToLonLat } from '../src/geo/rotate.js';
import { loadMesh } from '../src/geo/mesh.js';
import { bundleBytes } from '../checks/bundle.mjs';
import { crustToday, makePin, pinPosition } from '../src/pin.js';
import { DEEP, ICE, LAND, NONE, SHALLOW, SHORE, Sea, readingAt, spans, unpack } from '../src/sea.js';
import { travelAt, travelOf } from '../src/travel.js';
import { loadFrame } from '../src/geo/frame.js';
import { LIMITS } from '../src/limits.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const bundle = path.join(here, '..', 'public', 'data', 'v1');
const skip = fs.existsSync(path.join(bundle, 'motion.bin')) ? false : 'the data bundle is not built (python3 pipeline/build.py)';

test('a story is a short run of steps, each one thing to see, in plain words, with a page behind it', () => {
  assert.ok(STORIES.length >= 1);
  assert.equal(new Set(STORIES.map((s) => s.key)).size, STORIES.length);
  for (const story of STORIES) {
    assert.equal(storyNamed(story.key), story);
    assert.ok(story.title.length <= 24, `${story.title} fits the card's head on a phone, beside the step count`);
    assert.ok(story.lead.endsWith('.') && story.lead.length <= 60, `${story.title}: its line in the list is short`);
    assert.ok(story.steps.length >= 4 && story.steps.length <= 10, `${story.title} can be read in a minute or two`);
    for (const [i, step] of story.steps.entries()) {
      const name = `${story.title}, step ${i + 1}`;
      assert.ok(step.age <= SPAN && Number.isInteger(step.age), `${name} is at a whole age`);
      if (step.age < 0) {
        // ahead of today: as far as the fork on the shared path, or beyond it in a scenario that reaches that far
        if (step.scenario) assert.ok(-step.age <= scenarioNamed(step.scenario).ends, `${name}: ${step.scenario} runs that far`);
        else assert.ok(-step.age <= FORK, `${name}: past the fork a step names its scenario`);
        assert.equal(step.at, undefined, `${name}: ground cannot be followed ahead by its place today`);
        // the conditional, as on the scenario cards: what would happen, never what will
        assert.ok(!/\bwill\b/i.test(step.text), `${name} says "would", not "will"`);
        if (step.scenario) assert.ok(/\bwould\b/.test(step.text) && step.text.startsWith(`${scenarioNamed(step.scenario).name}: `), `${name} names its scenario and keeps the conditional`);
      } else {
        assert.equal(step.scenario, undefined, `${name}: only a step ahead of today has a scenario`);
        // a place to follow back, or a way to face: one or the other. A story about a place faces that place unless a step says otherwise
        if (story.pin) assert.ok(!(step.at && step.look), `${name} has at most one place to face`);
        else assert.ok(Boolean(step.at) !== Boolean(step.look), `${name} has one place to face`);
      }
      const [lon, lat] = step.at ?? step.look ?? [0, 0];
      assert.ok(Math.abs(lon) <= 180 && Math.abs(lat) <= 70, `${name} faces somewhere the globe can turn to`);
      // a step that names how a boundary is drawn is one that shows the plates view
      if (/double lines|toothed lines/.test(step.text)) assert.ok(step.plates, `${name}: the marks it names are on the globe`);
      // four lines on a small phone: more than that and the card squeezes the globe the step is about
      assert.ok(step.text.length <= 140 && step.text.endsWith('.'), `${name}: ${step.text.length} characters`);
      assert.ok(!/\b(Ma|Myr|mya|Ga)\b/.test(step.text) && !/—/.test(step.text), `${name} keeps to plain words`);
      assert.ok(step.from[0].length > 3 && step.from[1].startsWith('https://'), `${name} names a page`);
    }
    if (story.pin) {
      assert.ok(story.pin.name.length > 2 && story.pin.context.length > 2, `${story.title}: its place has a name and a state or country`);
      assert.ok(Math.abs(story.pin.at[0]) <= 180 && Math.abs(story.pin.at[1]) <= 85);
      assert.ok(story.steps.every((x) => x.age >= 0), `${story.title}: a place's sea history stops at today, so its story does too`);
    }
    // what the last step offers is a moment that exists
    assert.ok(story.after.label.length <= 24, 'the last button fits beside Back on a phone');
    assert.ok(MOMENTS.some((m) => m.key === story.after.moment), `${story.title} ends by offering a named moment`);
  }
  assert.ok(STEP_SECONDS >= 2 && STEP_SECONDS <= 6, 'a step is long enough to watch and short enough to wait for');
  assert.ok(REWIND_SECONDS < STEP_SECONDS / 2, 'the way back to the fork is quick');
});

test('Pangaea breaks apart runs forward in time and ends today', () => {
  const ages = storyNamed('pangaea').steps.map((s) => s.age);
  assert.deepEqual(ages, [...ages].sort((a, b) => b - a), 'each step is later than the one before');
  assert.equal(new Set(ages).size, ages.length);
  assert.equal(ages[0], 250);
  assert.equal(ages.at(-1), 0);
  assert.equal(storyNamed('pangaea').after.moment, 'fork', 'and then offers the future');
});

test('each step of Pangaea breaks apart is true of what this globe draws at that age', { skip }, async () => {
  const read = (name) => bundleBytes(path.join(bundle, name));
  const json = (name) => JSON.parse(fs.readFileSync(path.join(bundle, name), 'utf8'));
  const mesh = loadMesh(json('mesh.json'), read('mesh.bin'));
  const motion = loadMotion(json('motion.json'), read('motion.bin'));
  const seaMeta = json('sea.json');
  const sea = new Sea('').use(seaMeta, await unpack(read('sea.bin')));
  const then = ([lon, lat], age) => pinPosition(motion, makePin(motion, crustToday(mesh, motion, lonLatToVec(lon, lat))), age);
  const km = (a, b, age) => kmBetween(then(a, age), then(b, age));
  const steps = storyNamed('pangaea').steps;
  const [whole, rift, sea1, zipper, parted, india, australia] = steps.map((s) => s.age);

  // every step has ground to turn the globe to
  for (const [i, s] of steps.entries()) assert.ok(then(s.at, s.age), `step ${i + 1}: the place it faces exists then`);
  assert.ok(steps.every((s) => !s.plates), 'this story is told on the plain globe');

  // 1 and 2. North America lies against northwest Africa, and still does when the rifting starts
  const halifax = [-63.57, 44.65];
  const casablanca = [-7.59, 33.57];
  assert.ok(km(halifax, casablanca, whole) < 1000, 'Nova Scotia is beside Morocco');
  assert.ok(km(halifax, casablanca, rift) < 1000, 'and has not left it yet');
  // 3. a narrow sea: they have moved apart, and are still far closer than today
  assert.ok(km(halifax, casablanca, sea1) > km(halifax, casablanca, rift) + 200, 'the gap has opened');
  assert.ok(km(halifax, casablanca, sea1) < 0.25 * km(halifax, casablanca, 0), 'and is narrow');
  // 4. the zipper: the southern tips have parted while the north is still shut
  const capeTown = [18.42, -33.92];
  const marDelPlata = [-57.55, -38.0];
  const natal = [-35.21, -5.79];
  const douala = [9.7, 4.05];
  assert.ok(km(capeTown, marDelPlata, zipper) > km(capeTown, marDelPlata, 150) + 300, 'the south has opened');
  assert.ok(km(natal, douala, zipper) < 400, 'Brazil\'s corner is still in the Gulf of Guinea');
  assert.ok(km(capeTown, marDelPlata, zipper) > 3 * km(natal, douala, zipper), 'so the gap is wider in the south');
  // 5. the last join gives way: Brazil's corner has left Africa
  assert.ok(km(natal, douala, parted) > km(natal, douala, zipper) + 600, 'the equatorial join has parted');
  // 6. India has closed most of the ocean it crossed
  const northIndia = [80, 25];
  const lhasa = [91.11, 29.65];
  assert.ok(km(northIndia, lhasa, india) < 0.4 * km(northIndia, lhasa, parted), 'India has crossed the Tethys');
  // 7. Tasmania is twice as far from Antarctica as when they were joined, and East Antarctica is under ice
  const hobart = [147.33, -42.88];
  const oates = [159, -69.5];
  assert.ok(km(hobart, oates, australia) > 1.8 * km(hobart, oates, 66), 'ocean has opened between them');
  assert.equal(readingAt(sea.history(-78.5, 106.8), seaMeta.ages, australia), ICE, 'an ice sheet lies on East Antarctica');
  // 8. the Atlantic today is an ocean: several thousand km where there were a few hundred
  assert.ok(km(halifax, casablanca, 0) > 4000 && km(natal, douala, 0) > 4000);
});

test('How we know walks the timeline\'s own line: solid, then dashed where the sea floor ends, then dotted', () => {
  const steps = storyNamed('how-we-know').steps;
  assert.equal(steps[0].age, 0);
  assert.equal(steps.at(-1).age, 0, 'it ends at today, where the motion is measured');
  const dashed = steps.find((s) => /turns dashed here/.test(s.text));
  assert.equal(dashed.age, CERTAINTY[0].to, 'the step that says the line turns dashed stands where it does');
  assert.equal(certaintyAt(dashed.age - 1).line, 'solid');
  assert.equal(certaintyAt(dashed.age + 1).line, 'dashed');
  assert.match(dashed.text, new RegExp(`${CERTAINTY[0].to} million years`), 'and gives the same age the timeline uses');
  const latitude = steps.find((s) => /latitude/.test(s.text));
  assert.equal(certaintyAt(latitude.age).line, 'dashed', 'latitude without longitude is the dashed stretch');
  const dotted = steps.find((s) => /dotted/.test(s.text));
  assert.equal(certaintyAt(dotted.age).line, 'dotted');
  // the sea-floor steps are the ones in the plates view, and they come before the record runs out
  assert.ok(steps.filter((s) => s.plates).every((s) => s.age <= CERTAINTY[0].to));
});

test('each step of How we know is true of what this globe draws at that age', { skip }, () => {
  const read = (name) => bundleBytes(path.join(bundle, name));
  const json = (name) => JSON.parse(fs.readFileSync(path.join(bundle, name), 'utf8'));
  const mesh = loadMesh(json('mesh.json'), read('mesh.bin'));
  const motion = loadMotion(json('motion.json'), read('motion.bin'));
  const plates = loadPlates(json('plates.json'), read('plates.bin'), motion);
  const then = ([lon, lat], age) => pinPosition(motion, makePin(motion, crustToday(mesh, motion, lonLatToVec(lon, lat))), age);
  const km = (a, b, age) => kmBetween(then(a, age), then(b, age));
  const steps = storyNamed('how-we-know').steps;
  for (const [i, s] of steps.entries()) if (s.at) assert.ok(then(s.at, s.age), `step ${i + 1}: the place it faces exists then`);

  // how far the nearest boundary of some kinds is from where a step faces, in km
  const nearest = (step, kinds) => {
    const face = lonLatToVec(...step.look);
    let best = Infinity;
    for (const stretch of stretchesAt(plates, step.age)) {
      if (!kinds.includes(stretch.kind)) continue;
      for (const v of stretch.points) best = Math.min(best, kmBetween(face, v));
    }
    return best;
  };
  const [shapes, ridges, strips, trenches, ends, latitude] = steps;

  // 1. the shapes: the corner of Brazil sat in the Gulf of Guinea before the ocean opened
  assert.ok(km([-35.21, -5.79], [9.7, 4.05], 150) < 400, 'South America fits against Africa');
  // 2. a ridge runs where the step faces, in the middle of the Atlantic
  assert.ok(nearest(ridges, [KIND.ridge]) < 600, 'a ridge is drawn in view');
  // 3. take away the young strips and the ocean narrows: the Atlantic is well short of its width today, with its ridge in view
  const halifax = [-63.57, 44.65];
  const casablanca = [-7.59, 33.57];
  assert.ok(km(halifax, casablanca, strips.age) < 0.65 * km(halifax, casablanca, 0), 'the Atlantic is narrower');
  assert.ok(km(halifax, casablanca, strips.age) > 2000, 'and is still an ocean');
  assert.ok(nearest(strips, [KIND.ridge]) < 1200, 'its ridge is drawn in view');
  // 4 and 5. a trench runs where these steps face
  const trenchKinds = [KIND.trench, KIND.trenchLeft, KIND.trenchRight];
  assert.ok(nearest(trenches, trenchKinds) < 1200, 'a trench is drawn in view');
  assert.ok(nearest(ends, trenchKinds) < 2500);
  // 6. the step about latitude faces ground near the equator: Britain in the tropics, as its rocks say
  assert.ok(Math.abs(vecToLonLat(then(latitude.at, latitude.age))[1]) < 15);
});

test('Four futures shows every scenario the site names, in the order the site lists them, and ranks none itself', () => {
  const story = storyNamed('four-futures');
  const shown = story.steps.filter((s) => s.scenario).map((s) => s.scenario);
  assert.deepEqual(shown, ['novopangaea', 'pangaea-ultima', 'aurica', 'amasia']);
  for (const s of story.steps.filter((x) => x.scenario)) assert.equal(-s.age, scenarioNamed(s.scenario).ends, 'each is shown where it ends');
  assert.equal(story.steps[0].age, 0);
  assert.match(story.steps[0].text, /None is a forecast\./);
  assert.equal(story.steps[1].age, -FORK, 'the second step stands at the fork');
  assert.match(story.steps[1].text, new RegExp(`first ${FORK} million years`));
  assert.equal(story.steps.at(-1).age, 0);
  // the one judgment in it is the authors', and is said to be theirs
  assert.match(story.steps.at(-1).text, /Nobody knows\. The authors think/);
  assert.equal(story.after.moment, 'fork', 'and it ends by handing the pick to the visitor');
});

test('each step of Four futures is true of where the scenarios put the continents', { skip }, () => {
  const future = loadFuture(JSON.parse(fs.readFileSync(path.join(bundle, 'future.json'), 'utf8')));
  const at = (key, [lon, lat], ahead) => placeAhead(future, scenarioOf(future, key), lon, lat, ahead);
  const km = (key, a, b, ahead) => kmBetween(at(key, a, ahead), at(key, b, ahead));
  const lat = (key, place, ahead) => vecToLonLat(at(key, place, ahead))[1];
  const newYork = [-74, 40.7];
  const casablanca = [-7.59, 33.57];
  const losAngeles = [-118.2, 34];
  const tokyo = [139.7, 35.7];
  const shanghai = [121.5, 31.2];
  const sydney = [151.21, -33.87];
  const vostok = [106.8, -78.5];
  const atlantic = (key, ahead) => km(key, newYork, casablanca, ahead);
  const pacific = (key, ahead) => km(key, losAngeles, tokyo, ahead);

  // the fork: three of the four have put no ground anywhere else by then, and Novopangaea has
  for (const place of [newYork, sydney, vostok, [77.2, 28.6], [36.8, -1.3], [-47.9, -15.8]]) {
    for (const key of ['aurica', 'amasia']) assert.ok(kmBetween(at(key, place, FORK), at('pangaea-ultima', place, FORK)) < 15, 'three agree');
  }
  assert.ok(kmBetween(at('novopangaea', sydney, FORK), at('pangaea-ultima', sydney, FORK)) > 500, 'Novopangaea already differs, for Australia');
  // Novopangaea: the Atlantic is wider than today and the Pacific has closed
  assert.ok(atlantic('novopangaea', 200) > atlantic('novopangaea', 0) + 2000, 'the Atlantic has widened');
  assert.ok(pacific('novopangaea', 200) < 2000, 'the Pacific has closed');
  // Pangaea Ultima: North America is back against Africa, and the Pacific is as wide as an ocean gets
  assert.ok(km('pangaea-ultima', newYork, [13.2, -8.8], 250) < 1000, 'New York lies beside Angola');
  assert.ok(pacific('pangaea-ultima', 250) > 15000, 'one great ocean on the other side');
  // Aurica: both oceans have closed, Asia has parted, and Australia is in the middle, near the equator
  assert.ok(atlantic('aurica', 250) < 1500, 'the Atlantic has closed');
  assert.ok(km('aurica', losAngeles, shanghai, 250) < 3500, 'the Pacific has closed');
  assert.ok(km('aurica', [37.6, 55.75], shanghai, 250) > km('aurica', [37.6, 55.75], shanghai, 0) + 2500, 'an ocean has opened between Moscow and Shanghai');
  assert.ok(km('aurica', sydney, losAngeles, 250) < 3500 && km('aurica', sydney, shanghai, 250) < 3500, 'Australia lies between the Americas and East Asia');
  assert.ok(Math.abs(lat('aurica', sydney, 250)) < 10);
  // Amasia: both oceans are still open, cities of the southern hemisphere are well north, and Antarctica has stayed
  assert.ok(atlantic('amasia', 200) > 3000 && pacific('amasia', 200) > 3000, 'the Atlantic and the Pacific are open');
  for (const place of [sydney, [-77, -12], [-70.6, -33.4], [115.86, -31.95]]) assert.ok(lat('amasia', place, 200) > 35, 'the southern continents have gone north');
  for (const place of [newYork, tokyo, [10.75, 59.9], [-97.1, 49.9]]) assert.ok(lat('amasia', place, 200) > 35);
  assert.ok(lat('amasia', vostok, 200) < -70, 'all but Antarctica');
});

test('India’s run into Asia runs forward in time, ends today, and follows a pin in the middle of India', () => {
  const story = storyNamed('india');
  const ages = story.steps.map((s) => s.age);
  assert.deepEqual(ages, [...ages].sort((a, b) => b - a), 'no step is earlier than the one before');
  assert.equal(ages[0], 140);
  assert.deepEqual(ages.slice(-2), [0, 0], 'it ends today, with a last look at Everest');
  assert.equal(story.pin.name, 'Nagpur');
  assert.match(story.steps[0].text, /The pin is Nagpur, in the middle of India\.$/, 'the first step says what the pin is');
  assert.equal(story.after.moment, 'fork');
  // The collision is told where the sources put it, and the gap the globe shows then is owned up to in the
  // same step: here, at the named moment, and in the story that passes it.
  const [, , , , meets] = story.steps;
  assert.equal(meets.age, 50);
  assert.match(meets.text, /leading edge reaches Asia.*That edge is gone now, which is why a gap still shows here\.$/);
  const moment = MOMENTS.find((m) => m.key === 'india');
  assert.match(moment.line, /its leading edge has run into Asia\. That edge is gone now, so a gap still shows here\.$/);
  const passing = storyNamed('pangaea').steps.find((s) => s.age === moment.age);
  assert.match(passing.text, /its leading edge has hit Asia\. That edge is gone now, so a gap still shows\.$/);
  // those two rest on one page, which says both things: the collision began 50 million years ago, and India's edge was lost in it
  assert.deepEqual(passing.from, moment.more);
  assert.deepEqual(story.steps.at(-2).from, moment.more);
});

test('each step of India’s run into Asia is true of what this globe draws at that age', { skip }, () => {
  const read = (name) => bundleBytes(path.join(bundle, name));
  const json = (name) => JSON.parse(fs.readFileSync(path.join(bundle, name), 'utf8'));
  const mesh = loadMesh(json('mesh.json'), read('mesh.bin'));
  const motion = loadMotion(json('motion.json'), read('motion.bin'));
  const frame = loadFrame(json('frame.json'));
  const pinOf = ([lon, lat]) => makePin(motion, crustToday(mesh, motion, lonLatToVec(lon, lat)));
  const then = (place, age) => pinPosition(motion, pinOf(place), age);
  const km = (a, b, age) => kmBetween(then(a, age), then(b, age));
  const story = storyNamed('india');
  const [gondwana, leaves, alone, races, meets, pressed, today, everest] = story.steps;
  const nagpur = story.pin.at;
  const latOf = (age) => vecToLonLat(then(nagpur, age))[1];
  const pin = pinOf(nagpur);
  const travel = travelOf(motion, frame, pin);
  const speed = (age) => travelAt(travel, pin, age).cm;

  // every step has ground to turn the globe to, and the story is told on the plain globe
  for (const [i, s] of story.steps.entries()) assert.ok(then(s.at ?? nagpur, s.age), `step ${i + 1}: the place it faces exists then`);
  assert.ok(story.steps.every((s) => !s.plates));
  assert.ok(pin.until >= gondwana.age, 'the pin can be followed back to the start');

  // 1. far to the south, a piece of Gondwana: against Antarctica and Madagascar
  const chennai = [80.27, 13.08];
  const enderby = [50, -67];          // the coast of Antarctica that India's east coast fits against
  const mangalore = [74.85, 12.9];
  const toamasina = [49.4, -18.15];   // Madagascar's east coast
  assert.ok(latOf(gondwana.age) < -40, `Nagpur is at ${latOf(gondwana.age).toFixed(0)}°`);
  assert.ok(km(chennai, enderby, gondwana.age) < 500 && km(mangalore, toamasina, gondwana.age) < 300, 'joined to Antarctica and to Madagascar');
  // 2. it has broken away from Antarctica, with Madagascar still at its side, and moves about 5 centimeters a year
  assert.ok(km(chennai, enderby, leaves.age) > km(chennai, enderby, gondwana.age) + 300, 'a gap has opened to Antarctica');
  assert.ok(km(mangalore, toamasina, leaves.age) < 300, 'Madagascar has come along');
  assert.ok(latOf(leaves.age) > latOf(gondwana.age), 'and it has started north');
  assert.ok(Math.abs(speed(leaves.age) - 5) <= 1.5, `${speed(leaves.age).toFixed(1)} cm a year`);
  assert.match(leaves.text, /about 5 centimeters a year/);
  // 3. Madagascar is parting, and a wide ocean lies between India and Asia
  const thimphu = [89.64, 27.47];     // on India's northern edge today
  const lhasa = [91.11, 29.65];       // on Asia's southern edge today, 280 km away
  assert.ok(km(mangalore, toamasina, alone.age) > km(mangalore, toamasina, 100) + 200, 'India and Madagascar have come apart');
  assert.ok(km(mangalore, toamasina, races.age) > 900, 'and by the next step are far apart');
  assert.ok(km(thimphu, lhasa, alone.age) > 5000, 'an ocean lies between India and Asia');
  // 4. about 15 centimeters a year, and far faster than before or since
  assert.ok(Math.abs(speed(races.age) - 15) <= 2.5, `${speed(races.age).toFixed(1)} cm a year`);
  assert.ok(speed(races.age) > 2.5 * speed(leaves.age) && speed(races.age) > 2.5 * speed(0));
  assert.match(races.text, /about 15 centimeters a year/);
  // 5. India slows: within 5 million years of this step it is moving half as fast. And a gap still shows:
  // the two edges that touch today are some 1,700 km farther apart than they are now.
  assert.ok(speed(meets.age - 5) < 0.55 * speed(meets.age), `from ${speed(meets.age).toFixed(1)} to ${speed(meets.age - 5).toFixed(1)} cm a year`);
  const gap = (age) => km(thimphu, lhasa, age) - km(thimphu, lhasa, 0);
  assert.ok(gap(meets.age) > 1500 && gap(meets.age) < 2000, `${Math.round(gap(meets.age))} km of gap`);
  // 6. by 30 million years ago half of that gap has closed, and what the globe draws of the two is in touch
  assert.ok(gap(pressed.age) < 0.55 * gap(meets.age), `${Math.round(gap(pressed.age))} km left`);
  // 7. it has not stopped: still about 5 centimeters a year, and it has kept that pace since it slowed
  assert.ok(Math.abs(speed(0) - 5) <= 1, `${speed(0).toFixed(1)} cm a year today`);
  for (const age of [10, 20, 30, 40]) assert.ok(Math.abs(speed(age) - 5) <= 1, `${speed(age).toFixed(1)} cm a year, ${age} million years ago`);
  assert.match(today.text, /about 5 centimeters a year/);
  assert.ok(latOf(0) - latOf(gondwana.age) > 60, 'Nagpur has come more than 60 degrees north');
  // 8. the last step looks at Everest, which stands on India's plate
  assert.deepEqual(everest.at, [86.925, 27.988]);
  assert.equal(pinOf(everest.at).plateId, pinOf([85.32, 27.71]).plateId);
});

test('each step of A sea across Texas is true of the sea history this site holds for San Antonio', { skip }, async () => {
  const read = (name) => bundleBytes(path.join(bundle, name));
  const meta = JSON.parse(fs.readFileSync(path.join(bundle, 'sea.json'), 'utf8'));
  const sea = new Sea('').use(meta, await unpack(read('sea.bin')));
  const story = storyNamed('texas-sea');
  const [lon, lat] = story.pin.at;
  const here = sea.history(lat, lon);
  const at = (age) => readingAt(here, meta.ages, age);
  const [today, shore, chalk, aquifer, gulf, pangaea, before, back] = story.steps;
  const isSea = (code) => code === SHALLOW || code === DEEP;

  assert.equal(at(today.age), LAND, 'dry land today');
  assert.equal(at(shore.age), SHORE, 'near the shoreline when the Gulf shore is close by');
  assert.equal(at(chalk.age), SHALLOW, 'under a shallow sea when the chalk settles');
  assert.equal(at(aquifer.age), SHALLOW, 'and when the aquifer\'s limestone forms');
  assert.equal(at(gulf.age), SHORE, 'near the first shore of the new Gulf');
  assert.equal(at(pangaea.age), LAND, 'dry land inside Pangaea');
  assert.ok(isSea(at(before.age)), 'under the sea before that');
  assert.equal(back.age, 0);

  // "dry land for about 125 million years": the stretch of land around the Pangaea step
  const stretches = spans(here, meta.ages);
  const dry = stretches.find((x) => x.code === LAND && x.from <= pangaea.age && x.to >= pangaea.age);
  assert.ok(Math.abs(dry.to - dry.from - 125) <= 10, `${dry.to - dry.from} million years of land`);
  assert.match(pangaea.text, /about 125 million years/);
  // "from about 500 to 340 million years ago": the run of sea around the earlier step, shallow and deep together
  const wet = stretches.filter((x) => isSea(x.code));
  let from = before.age;
  let to = before.age;
  for (let grew = true; grew;) {
    grew = false;
    for (const x of wet) {
      if (x.from <= from && x.to >= from && x.from < from) { from = x.from; grew = true; }
      if (x.from <= to && x.to >= to && x.to > to) { to = x.to; grew = true; }
    }
  }
  assert.ok(Math.abs(from - 340) <= 10 && Math.abs(to - 500) <= 10, `under the sea from ${to} to ${from}`);
  assert.match(before.text, /about 500 to 340 million years ago/);
  // "as much of Texas is": Dallas, El Paso and Midland too
  for (const [la, lo] of [[32.78, -96.8], [31.76, -106.49], [32.0, -102.08]]) assert.ok(isSea(readingAt(sea.history(la, lo), meta.ages, before.age)));
  // "there is no Gulf": the ground of the Gulf coast has no record that far back, because it was not there
  for (const [la, lo] of [[29.76, -95.37], [27.8, -97.4]]) {
    assert.equal(readingAt(sea.history(la, lo), meta.ages, pangaea.age), NONE);
    assert.notEqual(readingAt(sea.history(la, lo), meta.ages, 150), NONE, 'and has one once the Gulf has opened');
  }
});


test('Ice at the poles runs forward in time, ends today, and stops only at ages one of the ice maps is drawn for', () => {
  const story = storyNamed('ice');
  const ages = story.steps.map((s) => s.age);
  assert.deepEqual(ages, [...ages].sort((a, b) => b - a), 'no step is earlier than the one before');
  assert.deepEqual(ages.slice(-2), [0, 0], 'the last two steps are today, at two places');
  // the ice is read from maps 5 million years apart: a step between two would show a blend of land the story did not check
  assert.ok(ages.every((age) => age % 5 === 0 && age <= 540), 'every step is at the age of a map');
  assert.equal(story.pin, undefined, 'no one place can show both poles: the story follows none');
  assert.ok(story.steps.every((s) => !s.plates), 'and it is told on the plain globe, where the ice is drawn');
  // It ends at today, and does not go on to the fork: the scenarios say nothing about ice.
  assert.deepEqual(story.after, { label: 'Done', moment: 'today' });
  // the two poles, by where each step faces: south, south, south, south, north, south, north, north
  assert.deepEqual(story.steps.slice(2).map((s) => Math.sign(s.look[1])), [-1, -1, 1, -1, 1, 1]);
});

test('each step of Ice at the poles is true of what this globe draws at that age', { skip }, async () => {
  const read = (name) => bundleBytes(path.join(bundle, name));
  const json = (name) => JSON.parse(fs.readFileSync(path.join(bundle, name), 'utf8'));
  const mesh = loadMesh(json('mesh.json'), read('mesh.bin'));
  const motion = loadMotion(json('motion.json'), read('motion.bin'));
  const meta = json('sea.json');
  const sea = new Sea('').use(meta, await unpack(read('sea.bin')));
  const pinOf = ([lon, lat]) => makePin(motion, crustToday(mesh, motion, lonLatToVec(lon, lat)));
  const latThen = (place, age) => vecToLonLat(pinPosition(motion, pinOf(place), age))[1];
  const reads = ([lon, lat], age) => readingAt(sea.history(lat, lon), meta.ages, age);
  const dry = (code) => code === LAND || code === SHORE || code === ICE;
  const story = storyNamed('ice');
  const [sahara, gondwana, bare, forest, arctic, antarctic, north, today] = story.steps;

  // A grid of today's Earth, each cell with its readings from the maps: enough to say where the ice is at an
  // age, how much of a region it covers, and which ground lies nearest a pole.
  const cells = [];
  for (let lat = -88.5; lat <= 89; lat += 3) {
    for (let lon = -178.5; lon <= 179; lon += 3) cells.push({ lon, lat, history: sea.history(lat, lon), w: Math.cos(lat * Math.PI / 180) });
  }
  const at = (cell, age) => readingAt(cell.history, meta.ages, age);
  const iced = (age) => cells.filter((c) => at(c, age) === ICE);
  const share = (inside, age) => {
    const ground = cells.filter((c) => inside(c) && dry(at(c, age)));
    return ground.filter((c) => at(c, age) === ICE).reduce((sum, c) => sum + c.w, 0) / ground.reduce((sum, c) => sum + c.w, 0);
  };
  const inSahara = (c) => c.lon >= -17 && c.lon <= 35 && c.lat >= 16 && c.lat <= 32;
  const inAntarctica = (c) => c.lat < -62;
  // the dry ground nearest the South Pole at an age, with its latitude then
  const southmost = (age) => {
    let best = null;
    for (const c of cells) {
      if (!dry(at(c, age))) continue;
      const pin = pinOf([c.lon, c.lat]);
      if (!pin || pin.until < age) continue;
      const lat = vecToLonLat(pinPosition(motion, pin, age))[1];
      if (!best || lat < best.then) best = { today: c, then: lat, code: at(c, age) };
    }
    return best;
  };

  // 1. the South Pole is in North Africa, under an ice sheet, and so is the ground of the Sahara, where the step faces
  const pole445 = southmost(sahara.age);
  assert.ok(pole445.then < -85 && pole445.code === ICE, `the ground at the pole, ${pole445.then.toFixed(0)}°, is under ice`);
  assert.ok(pole445.today.lat > 15 && pole445.today.lon > -20 && pole445.today.lon < 40, 'and it is ground of North Africa today');
  assert.equal(reads(sahara.at, sahara.age), ICE, 'the Tassili n’Ajjer is under ice');
  assert.ok(latThen(sahara.at, sahara.age) < -70, 'and deep in the south');
  assert.ok(share(inSahara, sahara.age) > 0.95, 'as is the whole of what is now the Sahara');
  // 2. Gondwana lies over the pole under ice: ice at the pole, on Antarctic ground, and on each of the southern lands
  const pole300 = southmost(gondwana.age);
  assert.ok(pole300.then < -85 && pole300.code === ICE);
  assert.ok(inAntarctica(pole300.today), 'the pole is on ground that is Antarctica today');
  assert.equal(reads(gondwana.at, gondwana.age), ICE, 'southern Africa, where the step faces, is under ice');
  for (const [name, place] of [['South America', [-46.63, -23.55]], ['India', [79.09, 21.15]], ['Australia', [138.6, -34.93]], ['Antarctica', [106.8, -78.5]]]) {
    assert.equal(reads(place, gondwana.age), ICE, `${name} too`);
    assert.ok(latThen(place, gondwana.age) < -45, `${name} is far to the south`);
  }
  // 3. the ice goes: no map from 285 to 50 shows any, the maps either side do, and land lies at the pole at this step
  const none = meta.ages.filter((age) => iced(age).length === 0);
  for (let age = 50; age <= 285; age += 5) assert.ok(none.includes(age), `no ice at ${age}`);
  assert.ok(iced(290).length > 0 && iced(45).length > 0, 'ice at 290 and at 45');
  assert.match(bare.text, /from about 285 to 50 million years ago/);
  const pole250 = southmost(bare.age);
  assert.ok(pole250.then < -85 && pole250.code === LAND, 'bare land at the South Pole');
  // 4. Antarctica is at the pole and has no ice; the coast where the forest soil was drilled is inside the polar circle
  const drilled = [-107.09, -73.57];
  assert.equal(iced(forest.age).length, 0);
  const pole90 = southmost(forest.age);
  assert.ok(inAntarctica(pole90.today) && pole90.then < -85 && pole90.code === LAND, 'Antarctic ground lies at the pole, bare');
  assert.ok(latThen(drilled, forest.age) < -66.5, `the drill site is at ${latThen(drilled, forest.age).toFixed(0)}°`);
  // 5. Ellesmere Island is land inside the Arctic Circle, and there is no ice anywhere
  const ellesmere = [-82.8, 78.6];
  assert.equal(iced(arctic.age).length, 0);
  assert.ok(latThen(ellesmere, arctic.age) > 66.5 && dry(reads(ellesmere, arctic.age)), `Ellesmere is at ${latThen(ellesmere, arctic.age).toFixed(0)}°`);
  // 6. ice gathers, then covers the continent: none at 50, part of it from 45, nearly all of it by this step, and ever since
  assert.equal(share(inAntarctica, 50), 0);
  assert.ok(share(inAntarctica, 45) > 0.1 && share(inAntarctica, 35) < 0.9, 'the maps show it gathering before the step');
  // the maps run ahead of the studies here, and the list of limits says by how much
  const early = LIMITS.find((line) => line.startsWith('The atlas can also show ice earlier'));
  assert.match(early, /45 million years ago has ice on about a third of Antarctica, and its map for 40 million on most of it/);
  assert.ok(Math.abs(share(inAntarctica, 45) - 1 / 3) < 0.1, `${Math.round(100 * share(inAntarctica, 45))}% at 45`);
  assert.ok(share(inAntarctica, 40) > 0.6 && share(inAntarctica, 40) < 0.9, `${Math.round(100 * share(inAntarctica, 40))}% at 40`);
  assert.match(early, /about 34 million years ago/);
  assert.match(antarctic.text, /about 34 million years ago/);
  assert.ok(share(inAntarctica, antarctic.age) > 0.95, 'and over the whole continent at the step');
  for (let age = antarctic.age; age >= 0; age -= 5) assert.ok(share(inAntarctica, age) > 0.95, `still there at ${age}`);
  // 7. the north freezes last: no ice north of the equator on any map before 5 million years ago. Today the sheets
  // over North America and Scandinavia are melted back, and Greenland's is the one the map shows.
  const northern = (age) => iced(age).filter((c) => c.lat > 0);
  for (const age of meta.ages.filter((a) => a >= 10 && a <= 45)) assert.equal(northern(age).length, 0, `no northern ice at ${age}`);
  assert.ok(northern(5).length > 0 && northern(0).length > 0);
  assert.ok(northern(0).every((c) => c.lon > -75 && c.lon < -10 && c.lat > 58), 'the only northern ice today is Greenland’s');
  for (const place of [[-73.6, 45.5], [-87.6, 41.9], [-79.4, 43.7], [18.07, 59.33], [10.75, 59.91]]) assert.notEqual(reads(place, 0), ICE);
  // 8. the North Pole is deep sea, and about a quarter of the maps show an ice sheet
  assert.equal(reads([0, 89.5], today.age), DEEP);
  const withIce = meta.ages.filter((age) => iced(age).length > 0).length / meta.ages.length;
  assert.ok(withIce > 0.2 && withIce < 0.3, `${Math.round(100 * withIce)}% of the maps show ice`);
  assert.match(today.text, /about a quarter of the last 540 million years/);
});

test('Before Pangaea runs forward from the start of the globe’s record and ends at Pangaea, where the first story begins', () => {
  const story = storyNamed('before-pangaea');
  const ages = story.steps.map((s) => s.age);
  assert.deepEqual(ages, [...ages].sort((a, b) => b - a));
  assert.equal(new Set(ages).size, ages.length, 'each step is later than the one before');
  assert.equal(ages[0], SPAN, 'it starts as far back as the globe goes');
  assert.equal(ages[ages.length - 1], storyNamed('pangaea').steps[0].age, 'and ends where "Pangaea breaks apart" begins');
  assert.equal(ages[ages.length - 1], MOMENTS.find((m) => m.key === 'pangaea').age);
  assert.equal(story.pin, undefined);
  assert.ok(story.steps.every((s) => !s.plates));
  // the making of a supercontinent ends by offering the next one: the fork, where four scenarios for it part
  assert.deepEqual(story.after, { label: 'See what may come next', moment: 'fork' });
  // Four steps are older than the maps, and each of those says so or says whose picture this is. The line under
  // the timeline is dotted there.
  const old = story.steps.filter((s) => s.age > 540);
  assert.equal(old.length, 4);
  for (const s of old) assert.equal(certaintyAt(s.age).word, 'inferred');
  assert.match(old[0].text, /No map is this old.*as one model has them/);
  assert.match(old[2].text, /On this globe/);
  assert.match(old[3].text, /No map is this old, so the globe draws none of it/);
});

test('each step of Before Pangaea is true of what this globe draws at that age', { skip }, async () => {
  const read = (name) => bundleBytes(path.join(bundle, name));
  const json = (name) => JSON.parse(fs.readFileSync(path.join(bundle, name), 'utf8'));
  const mesh = loadMesh(json('mesh.json'), read('mesh.bin'));
  const motion = loadMotion(json('motion.json'), read('motion.bin'));
  const meta = json('sea.json');
  const sea = new Sea('').use(meta, await unpack(read('sea.bin')));
  const pinOf = ([lon, lat]) => makePin(motion, crustToday(mesh, motion, lonLatToVec(lon, lat)));
  const then = (place, age) => pinPosition(motion, pinOf(place), age);
  const km = (a, b, age) => kmBetween(then(a, age), then(b, age));
  // two places ride as one piece of land between two ages if the distance between them does not change
  const together = (a, b, from, to) => Math.abs(km(a, b, from) - km(a, b, to)) < 20;
  const story = storyNamed('before-pangaea');
  const [start, rodinia, breakup, snowball, gondwana, caledonian, arrives, pangaea] = story.steps;
  // the old cores, by a place on each today
  const northAmerica = [-95, 55];
  const cores = { 'northern Europe': [35, 58], Siberia: [110, 62], Amazonia: [-60, -3], 'West Africa': [-8, 12], 'southern Africa': [24.8, -28.7], Australia: [133.9, -23.7], Antarctica: [106.8, -78.5] };
  const india = [79.1, 21.2];
  const congo = [22, -4];

  // every step that follows a place has ground there to turn to
  for (const [i, s] of story.steps.entries()) if (s.at) assert.ok(pinOf(s.at).until >= s.age && then(s.at, s.age), `step ${i + 1}`);
  // 1. as far back as the globe goes, and older than any map
  assert.equal(readingAt(sea.history(55, -95), meta.ages, start.age), null, 'no map reads at a billion years');
  // 2. many of the cores are gathered around North America's, and stay so: one continent from 900 to 800
  for (const [name, place] of Object.entries(cores)) {
    assert.ok(km(northAmerica, place, rodinia.age) < 7500, `${name} is near: ${Math.round(km(northAmerica, place, rodinia.age))} km`);
    assert.ok(together(northAmerica, place, rodinia.age, 800), `${name} rides with North America`);
  }
  // "many", not all: on this globe India and central Africa are an ocean away
  assert.ok(km(northAmerica, india, rodinia.age) > 9000 && km(northAmerica, congo, rodinia.age) > 9000);
  assert.match(rodinia.text, /many of them/);
  // 3. Australia and Antarctica pull away: they have drawn off by this step, while northern Europe, Amazonia and both
  // African cores have not moved against North America. (Siberia has slid nearer along it, so the step does not say "first".)
  for (const name of ['Australia', 'Antarctica']) assert.ok(km(northAmerica, cores[name], breakup.age) > km(northAmerica, cores[name], 800) + 1500, `${name} has left`);
  for (const name of ['northern Europe', 'Amazonia', 'West Africa', 'southern Africa']) assert.ok(together(northAmerica, cores[name], 800, breakup.age), `${name} has not`);
  assert.match(breakup.text, /Australia and Antarctica pull away/);
  assert.ok(!/first/.test(breakup.text));
  // 4. the globe draws no ice here because it has no map: the step is inside the first of the two long glaciations
  assert.ok(snowball.age <= 717 && snowball.age >= 659);
  assert.equal(readingAt(sea.history(55, -95), meta.ages, snowball.age), null);
  // 5. the maps begin at 540, and by this step the southern lands ride as one
  assert.equal(Math.max(...meta.ages), 540);
  assert.notEqual(readingAt(sea.history(-28.7, 24.8), meta.ages, 540), null);
  assert.equal(readingAt(sea.history(-28.7, 24.8), meta.ages, 546), null);
  const south = [[-60, -3], [-8, 12], [22, -4], [24.8, -28.7], india, [133.9, -23.7], [106.8, -78.5]];
  for (const a of south) for (const b of south) if (a !== b) assert.ok(together(a, b, gondwana.age, pangaea.age), 'the southern cores are one continent from here to Pangaea');
  assert.ok(km([-60, -3], [-8, 12], 650) > km([-60, -3], [-8, 12], gondwana.age) + 3000, 'and were not before: Amazonia and West Africa were far apart');
  // 6. an ocean has closed between North America and northern Europe: Scotland, on North America's side, and
  // Scandinavia were three times as far apart 80 million years before, and are joined from here on
  const scotland = [-4.2, 57.5];
  const stockholm = [18.07, 59.33];
  assert.ok(km(scotland, stockholm, 500) > 3 * km(scotland, stockholm, caledonian.age), `${Math.round(km(scotland, stockholm, 500))} km, then ${Math.round(km(scotland, stockholm, caledonian.age))}`);
  assert.ok(together(scotland, stockholm, caledonian.age, pangaea.age));
  // the two cores settle against each other by under 100 km over the next 70 million years, and then ride as one
  assert.ok(Math.abs(km(northAmerica, cores['northern Europe'], caledonian.age) - km(northAmerica, cores['northern Europe'], pangaea.age)) < 100);
  assert.ok(km(northAmerica, cores['northern Europe'], 500) > 2 * km(northAmerica, cores['northern Europe'], caledonian.age), 'from twice as far apart');
  // 7. Africa has met North America: New York and Casablanca close in from thousands of kilometers and then ride together
  const newYork = [-74, 40.7];
  const casablanca = [-7.6, 33.6];
  assert.ok(km(newYork, casablanca, 400) > 4000 && km(newYork, casablanca, arrives.age) < 2000);
  assert.ok(together(newYork, casablanca, arrives.age, pangaea.age));
  // 8. nearly all the land is one continent: the cores of north and south ride together, and Siberia is alongside
  for (const place of [cores['northern Europe'], cores['West Africa'], cores.Amazonia, india, cores.Antarctica, cores.Australia]) assert.ok(together(northAmerica, place, 260, pangaea.age));
  assert.ok(km(cores['northern Europe'], cores.Siberia, pangaea.age) < 1.05 * km(cores['northern Europe'], cores.Siberia, 0), 'Siberia is as near northern Europe as it is today');
});
