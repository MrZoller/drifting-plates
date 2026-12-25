import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { STEP_SECONDS, STORIES, storyNamed } from '../src/stories.js';
import { MOMENTS } from '../src/moments.js';
import { CERTAINTY, SPAN, certaintyAt } from '../src/time.js';
import { KIND, loadPlates, stretchesAt } from '../src/globe/plates.js';
import { kmBetween, loadMotion, lonLatToVec, vecToLonLat } from '../src/geo/rotate.js';
import { loadMesh } from '../src/geo/mesh.js';
import { crustToday, makePin, pinPosition } from '../src/pin.js';
import { ICE, Sea, readingAt, unpack } from '../src/sea.js';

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
      assert.ok(step.age >= 0 && step.age <= SPAN && Number.isInteger(step.age), `${name} is at a whole age in the past, or today`);
      // a place to follow back, or a way to face: one or the other
      assert.ok(Boolean(step.at) !== Boolean(step.look), `${name} has one place to face`);
      const [lon, lat] = step.at ?? step.look;
      assert.ok(Math.abs(lon) <= 180 && Math.abs(lat) <= 70, `${name} faces somewhere the globe can turn to`);
      // a step that names how a boundary is drawn is one that shows the plates view
      if (/double lines|toothed lines/.test(step.text)) assert.ok(step.plates, `${name}: the marks it names are on the globe`);
      // four lines on a small phone: more than that and the card squeezes the globe the step is about
      assert.ok(step.text.length <= 140 && step.text.endsWith('.'), `${name}: ${step.text.length} characters`);
      assert.ok(!/\b(Ma|Myr|mya|Ga)\b/.test(step.text) && !/—/.test(step.text), `${name} keeps to plain words`);
      assert.ok(step.from[0].length > 3 && step.from[1].startsWith('https://'), `${name} names a page`);
    }
    // what the last step offers is a moment that exists
    assert.ok(story.after.label.length <= 24, 'the last button fits beside Back on a phone');
    assert.ok(MOMENTS.some((m) => m.key === story.after.moment), `${story.title} ends by offering a named moment`);
  }
  assert.ok(STEP_SECONDS >= 2 && STEP_SECONDS <= 6, 'a step is long enough to watch and short enough to wait for');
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
  const read = (name) => { const b = fs.readFileSync(path.join(bundle, name)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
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
  const read = (name) => { const b = fs.readFileSync(path.join(bundle, name)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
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

