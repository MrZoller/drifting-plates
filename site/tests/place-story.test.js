// A place's own story: written from the place's data by fixed sentences, and from nothing else.

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ELSEWHERE, FEWEST, MANTLE, MAPS, MODEL, MOST, ROOM, ROOM_TWO, SPARSE, placeFacts, placeStory } from '../src/place-story.js';
import { STORIES } from '../src/stories.js';
import { LIMITS } from '../src/limits.js';
import { MEASURED } from '../src/travel.js';
import { MOMENTS } from '../src/moments.js';
import { DEEP, ICE, LAND, SHALLOW, SHORE, Sea } from '../src/sea.js';
import { Places } from '../src/places.js';
import { travelAt, travelOf } from '../src/travel.js';
import { vecToLonLat } from '../src/geo/rotate.js';
import { loadBundle, pinAt } from '../checks/accuracy.mjs';
import { bundleBytes } from '../checks/bundle.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const bundle = path.join(here, '..', 'public', 'data', 'v1');
const skip = fs.existsSync(path.join(bundle, 'motion.bin')) ? false : 'the data bundle is not built (python3 pipeline/build.py)';

// Latitudes for every whole million years, drawn straight between the points given: [[age, latitude], ...].
function path_(points) {
  const out = [];
  for (let age = 0; age <= points[points.length - 1][0]; age += 1) {
    const i = Math.max(1, points.findIndex(([at]) => at >= age));
    const [a0, l0] = points[i - 1];
    const [a1, l1] = points[i];
    out.push(l0 + ((l1 - l0) * (age - a0)) / (a1 - a0));
  }
  return out;
}
// The maps: one reading every 5 million years to 540, land unless told otherwise: { 15: SHALLOW, ... }.
const AGES = Array.from({ length: 109 }, (_, i) => i * 5);
const maps = (told = {}) => Uint8Array.from(AGES, (age) => told[age] ?? LAND);
const fact = (facts, kind) => facts.find((f) => f.kind === kind);

// A place like Lagos: ground a billion years old, near the South Pole 425 million years ago, under ice before
// that and under the sea 15 million years ago.
const lagos = {
  name: 'Lagos',
  lats: path_([[0, 6.4], [15, 5], [66, -7], [110, 0], [250, -18], [425, -87], [445, -61], [1000, -53]]),
  sea: maps({ 15: SHALLOW, 20: SHALLOW, 445: ICE, 450: ICE }),
  ages: AGES,
  speed: (age) => (age <= 180 ? 3 : null),
  traveled: { km: 3620, over: 180, whole: true },
};

// What holds of every story, whatever the place.
function sound(story, name) {
  assert.equal(story.key, 'place');
  assert.ok(story.steps.length >= FEWEST && story.steps.length <= MOST, `${name}: ${story.steps.length} steps`);
  assert.ok(story.title.length <= 24, `${name}: "${story.title}" fits the card's head`);
  assert.ok(story.lead.endsWith('.') && story.lead.length <= 60);
  assert.ok(story.after.label.length <= 24);
  assert.equal(story.steps[0].kind, 'start', `${name} starts at the start`);
  assert.equal(story.steps[story.steps.length - 1].age, 0, `${name} ends at today`);
  story.steps.forEach((step, i) => {
    const two = step.from.length > 1;
    assert.ok(step.text.length <= (two ? ROOM_TWO : ROOM) && step.text.endsWith('.'), `${name}: ${step.text.length} characters: ${step.text}`);
    assert.ok(!/\beast\b|\bwest\b|longitude|undefined|NaN|null/.test(step.text), `${name}: ${step.text}`);
    assert.ok(step.from.length >= 1 && step.from.length <= 2);
    for (const [who, page] of step.from) assert.ok(who.length > 3 && page.startsWith('https://'), `${name}: a step names its source`);
    if (i > 0) assert.ok(story.steps[i - 1].age - step.age >= 5, `${name}: steps ${i} and ${i + 1} are a different globe`);
  });
}

test('a place with a long record gets seven steps, in the order they happened, ending at today', () => {
  const story = placeStory(lagos);
  sound(story, 'Lagos');
  assert.equal(story.title, 'Lagos through time');
  assert.deepEqual(story.steps.map((s) => [s.kind, s.age]), [['start', 1000], ['ice', 445], ['south', 425], ['pangaea', 250], ['impact', 66], ['sea', 15], ['today', 0]]);
  assert.deepEqual(story.steps.map((s) => s.text), [
    'Start 1 billion years ago, as far back as this globe goes. Sparse evidence puts Lagos about 53° south of the equator.',
    '445 million years ago an ice sheet covers Lagos. No later map shows ice here.',
    '425 million years ago Lagos is about 87° south of the equator, inside today’s Antarctic Circle. On this globe it is never farther south.',
    '250 million years ago most of the world’s land is one continent, Pangaea. Lagos is about 18° south of the equator.',
    '66 million years ago, on the dinosaurs’ last day, Lagos is about 7° south of the equator.',
    '15 million years ago Lagos lies under a shallow sea. No later map shows the sea here.',
    'Today Lagos is about 6° north of the equator. It has traveled about 3,600 km over the mantle in 180 million years.',
  ]);
  // more could be said of it than a story holds: the least telling give way
  const facts = placeFacts(lagos);
  assert.ok(facts.length > MOST);
  assert.equal(fact(facts, 'equator').text, 'About 37 million years ago Lagos crosses the equator, heading north. It has been north of it ever since.');
});

test('each step names the dataset its numbers were read from', () => {
  const by = Object.fromEntries(placeFacts({ ...lagos, speed: (age) => (age === 120 ? 9 : 3) }).map((f) => [f.kind, f.from]));
  const pangaea = MOMENTS.find((m) => m.key === 'pangaea');
  const impact = MOMENTS.find((m) => m.key === 'impact');
  assert.deepEqual(by.start, [MODEL]);
  assert.deepEqual(by.south, [MODEL]);
  assert.deepEqual(by.equator, [MODEL]);
  assert.deepEqual(by.sea, [MAPS]);
  assert.deepEqual(by.ice, [MAPS]);
  assert.deepEqual(by.pangaea, [pangaea.more, MODEL], 'what is said of the world is the named moment’s, with its source');
  assert.deepEqual(by.impact, [impact.more, MODEL]);
  assert.deepEqual(by.fastest, [MANTLE]);
  assert.deepEqual(by.today, [MANTLE]);
  // and the words about the world are the moment's own
  assert.ok(fact(placeFacts(lagos), 'pangaea').text.includes(pangaea.line.slice(1)));
  assert.ok(fact(placeFacts(lagos), 'impact').text.includes(impact.name.slice(1)));
});

test('the story starts as far back as the globe goes, or as far as the model follows the ground, and says when a position is inferred', () => {
  const start = (lats) => fact(placeFacts({ name: 'Avalon', lats }), 'start');
  assert.equal(start(path_([[0, 50], [1000, -30]])).text, 'Start 1 billion years ago, as far back as this globe goes. Sparse evidence puts Avalon about 30° south of the equator.');
  assert.equal(start(path_([[0, 50], [600, -30]])).text, 'Start 600 million years ago, as far back as the model follows this ground. Sparse evidence puts Avalon about 30° south of the equator.');
  assert.equal(start(path_([[0, 50], [420, -30]])).text, 'Start 420 million years ago, as far back as the model follows this ground. Avalon is about 30° south of the equator.');
  assert.equal(start(path_([[0, 50], [420, -30]])).age, 420);
  assert.deepEqual(placeFacts({ name: 'Avalon', lats: [50] }), [], 'ground with no past has nothing to say');
});

test('the farthest south and north are steps only where they are somewhere else, and claim no more than the record holds', () => {
  const ends = (lats, name = 'Avalon') => placeFacts({ name, lats }).filter((f) => f.kind === 'south' || f.kind === 'north');
  // farthest south 300 million years ago, and nothing farther before
  let [south] = ends(path_([[0, 40], [300, -60], [500, 0]]));
  assert.equal(south.text, '300 million years ago Avalon is about 60° south of the equator. On this globe it is never farther south.');
  assert.equal(south.age, 300);
  // The globe puts it farther south before 540 million years ago, where positions are inferred: the step is
  // still the farthest of the better-known time, and says only that.
  [south] = ends(path_([[0, 40], [300, -60], [500, 0], [800, -75]]));
  assert.equal(south.text, '300 million years ago Avalon is about 60° south of the equator. It has not been farther south since.');
  // at the pole there is no farther
  [south] = ends(path_([[0, 40], [300, -89], [500, 0]]));
  assert.equal(south.text, '300 million years ago Avalon is at the South Pole.');
  // inside a polar circle, and in the tropics for a place that is outside them today
  assert.match(ends(path_([[0, 40], [300, -70], [500, 0]]))[0].text, /about 70° south of the equator, inside today’s Antarctic Circle\. On this globe/);
  assert.match(ends(path_([[0, -40], [300, 10], [500, -30]]))[0].text, /about 10° north of the equator, in the tropics\. On this globe it is never farther north\./);
  assert.match(ends(path_([[0, 75], [300, 0], [500, 40]]))[0].text, /Avalon is on the equator\. On this globe it is never farther south\./);
  // both ends, the one farther from today first
  const both = ends(path_([[0, 10], [200, 60], [400, -70], [500, -20]]));
  assert.deepEqual(both.map((f) => [f.kind, f.age, f.rank]), [['south', 400, 1], ['north', 200, 7]]);
  // within ten degrees of where it is today is not somewhere else
  assert.deepEqual(ends(path_([[0, 40], [300, 31], [500, 35]])), []);
  // nor is an end that is the start again: close to it in time and in latitude
  assert.deepEqual(ends(path_([[0, 40], [440, -23], [450, -22]])).map((f) => f.kind), []);
  assert.deepEqual(ends(path_([[0, 40], [300, -30], [450, -22]])).map((f) => [f.kind, f.age]), [['south', 300]]);
  // where the words run past the room a step has, the lesser fact gives way
  assert.equal(ends(path_([[0, 40], [300, -70], [500, 0]]), 'Thiruvananthapuram')[0].text, '300 million years ago Thiruvananthapuram is about 70° south of the equator. On this globe it is never farther south.');
});

test('the last sea and the last ice come from the maps: the last map that shows it, and none that covers it today', () => {
  const told = (sea, extra = {}) => placeFacts({ name: 'Avalon', lats: path_([[0, 40], [500, 40]]), sea: maps(sea), ages: AGES, ...extra });
  assert.equal(fact(told({ 80: SHALLOW, 85: SHALLOW, 300: DEEP }), 'sea').text, '80 million years ago Avalon lies under a shallow sea. No later map shows the sea here.');
  assert.equal(fact(told({ 80: DEEP }), 'sea').text, '80 million years ago Avalon lies under deep ocean. No later map shows the sea here.');
  assert.equal(fact(told({ 80: SHORE }), 'sea'), undefined, 'near the shoreline is not under the sea');
  assert.equal(fact(told({ 0: SHALLOW, 5: SHALLOW, 80: SHALLOW }), 'sea'), undefined, 'under water today: there is no last time');
  assert.equal(fact(told({ 290: ICE, 295: ICE, 445: ICE }), 'ice').text, '290 million years ago an ice sheet covers Avalon. No later map shows ice here.');
  assert.ok(!fact(told({ 290: ICE }), 'ice').text.includes('°'), 'the ice is given no latitude: the maps and the model are two reconstructions');
  assert.equal(fact(told({ 0: ICE, 5: ICE, 290: ICE }), 'ice'), undefined, 'under ice today');
  // a map older than the model follows the ground is no step: the globe could not show the place there
  const young = placeFacts({ name: 'Avalon', lats: path_([[0, 40], [250, 40]]), sea: maps({ 300: SHALLOW, 350: ICE }), ages: AGES });
  assert.equal(fact(young, 'sea'), undefined);
  assert.equal(fact(young, 'ice'), undefined);
  // and with no maps the story is told without them
  assert.equal(fact(placeFacts({ name: 'Avalon', lats: path_([[0, 40], [500, 40]]) }), 'sea'), undefined);
});

test('where it was when Pangaea was whole and on the dinosaurs’ last day, for ground old enough to have been there', () => {
  const facts = (oldest) => placeFacts({ name: 'Avalon', lats: path_([[0, 50], [oldest, 20]]) });
  assert.equal(fact(facts(300), 'pangaea').text, '250 million years ago most of the world’s land is one continent, Pangaea. Avalon is about 25° north of the equator.');
  assert.equal(fact(facts(249), 'pangaea'), undefined);
  assert.equal(fact(facts(100), 'impact').text, '66 million years ago, on the dinosaurs’ last day, Avalon is about 30° north of the equator.');
  assert.equal(fact(facts(65), 'impact'), undefined);
  // these name two sources, whose line wraps on a phone: the words are held to fewer characters, and a long name gives way
  const long = fact(placeFacts({ name: 'Rosignano Solvay-Castiglioncello', lats: path_([[0, 50], [300, 20]]) }), 'pangaea');
  assert.equal(long.text, '250 million years ago most of the world’s land is one continent, Pangaea. This place is about 25° north of the equator.');
  assert.ok(long.text.length <= ROOM_TWO);
});

test('crossing the equator or the edge of the tropics is a step where the place has been on today’s side ever since', () => {
  const facts = (lats) => placeFacts({ name: 'Avalon', lats });
  assert.equal(fact(facts(path_([[0, 30], [100, -20], [300, -20]])), 'equator').text, 'About 61 million years ago Avalon crosses the equator, heading north. It has been north of it ever since.');
  assert.equal(fact(facts(path_([[0, -30], [100, 20], [300, 20]])), 'equator').text, 'About 61 million years ago Avalon crosses the equator, heading south. It has been south of it ever since.');
  // the last crossing, where there were several
  assert.equal(fact(facts(path_([[0, 30], [100, -20], [200, 30], [300, -30]])), 'equator').age, 61);
  assert.equal(fact(facts(path_([[0, 30], [100, -2], [300, 30]])), 'equator'), undefined, 'a touch of the other side is no crossing');
  assert.equal(fact(facts(path_([[0, 0.2], [100, -20], [300, -20]])), 'equator'), undefined, 'a place on the equator today has not left it');
  assert.equal(fact(facts(path_([[0, 30], [500, 30], [900, -30]])), 'equator'), undefined, 'not from sparse evidence: that crossing is 700 million years back');
  assert.equal(fact(facts(path_([[0, 50], [100, 10], [300, 10]])), 'tropics').text, 'About 67 million years ago Avalon leaves the tropics, heading north. It has been outside them ever since.');
  assert.equal(fact(facts(path_([[0, -10], [100, -50], [300, -50]])), 'tropics').text, 'About 34 million years ago Avalon enters the tropics, heading north. It has been in them ever since.');
  assert.equal(fact(facts(path_([[0, 50], [300, 40]])), 'tropics'), undefined);
});

test('when it moved fastest is a step only where that was a good deal faster than now', () => {
  const told = (speed, oldest = 300) => fact(placeFacts({ name: 'Avalon', lats: path_([[0, 40], [oldest, 40]]), speed }), 'fastest');
  assert.equal(told((age) => (age === 67 ? 17.4 : 5)).text, 'About 67 million years ago Avalon is moving about 17 cm a year over the mantle, its fastest in the last 180 million years.');
  assert.equal(told((age) => (age === 67 ? 8 : 5)), undefined, 'not twice what it is now');
  assert.equal(told((age) => (age === 67 ? 4.4 : 1)), undefined, 'four centimeters a year is no great speed');
  assert.equal(told((age) => (age === 67 ? 9 : null)).age, 67, 'no speed today to compare with');
  assert.equal(told((age) => (age === 67 ? 9 : 2), 120).text, 'About 67 million years ago Avalon is moving about 9 cm a year over the mantle, its fastest since its ground formed.');
  assert.equal(told((age) => (age === 20 ? 9 : 2), 40), undefined, 'too short a record to have a fastest');
  assert.equal(told(null), undefined);
});

test('today says where the place is and how far it has come', () => {
  const today = (traveled, lat = 6.4) => fact(placeFacts({ name: 'Avalon', lats: path_([[0, lat], [300, 0]]), traveled }), 'today');
  assert.equal(today({ km: 3620, over: 180, whole: true }).text, 'Today Avalon is about 6° north of the equator. It has traveled about 3,600 km over the mantle in 180 million years.');
  assert.equal(today({ km: 437, over: 30, whole: false }).text, 'Today Avalon is about 6° north of the equator. It has traveled about 440 km over the mantle since its ground formed.');
  assert.equal(today({ km: 4, over: 30, whole: false }).text, 'Today Avalon is about 6° north of the equator. It has traveled less than 10 km over the mantle since its ground formed.');
  assert.equal(today(null).text, 'Today Avalon is about 6° north of the equator.');
  assert.deepEqual(today(null).from, [MODEL]);
  assert.equal(today(null, 0.2).text, 'Today Avalon is on the equator.');
});

test('a pin with no place name is called what its card calls it, and a title always fits', () => {
  const lats = path_([[0, 40], [300, -60], [500, 0]]);
  const near = placeStory({ name: 'Near Lima', subject: 'this spot near Lima', lats });
  assert.equal(near.title, 'Near Lima through time');
  assert.match(near.steps[0].text, /This spot near Lima is on the equator\.$/);
  assert.match(near.steps[1].text, /^300 million years ago this spot near Lima is about 60° south/);
  const bare = placeStory({ name: '12.3° N, 45.6° W', subject: 'this spot', lats });
  assert.equal(bare.title, '12.3° N, 45.6° W');
  assert.match(bare.steps[1].text, /^300 million years ago this spot is about 60° south/);
  const far = placeStory({ name: 'Near Rosignano Solvay-Castiglioncello', subject: 'this spot near Rosignano Solvay-Castiglioncello', lats: path_([[0, 40], [300, -70], [500, 0]]) });
  assert.equal(far.title, 'This spot through time');
  assert.equal(far.steps[1].text, '300 million years ago this spot is about 70° south of the equator, inside today’s Antarctic Circle. On this globe it is never farther south.', 'a long name gives way before a fact does');
  assert.equal(placeStory({ ...lagos, name: 'Thiruvananthapuram' }).title, 'Thiruvananthapuram');
  assert.equal(placeStory({ ...lagos, name: 'Rosignano Solvay-Castiglioncello' }).title, 'This place through time');
  for (const story of [near, bare, far]) sound(story, story.title);
});

test('a place whose record is short has no story, and one with three things to say has three steps', () => {
  // ground 30 million years old that has stayed where it is: a start and today
  assert.equal(placeStory({ name: 'Osaka', lats: path_([[0, 35], [30, 41]]), sea: maps(), ages: AGES, speed: () => 2, traveled: { km: 440, over: 30, whole: false } }), null);
  // ground that formed four million years ago: its start would be today again
  assert.equal(placeStory({ name: 'Surtsey', lats: path_([[0, 63], [4, 63]]) }), null);
  const havana = placeStory({ name: 'Havana', lats: path_([[0, 23], [70, 21]]), sea: maps({ 45: DEEP, 50: DEEP }), ages: AGES, speed: () => 2, traveled: { km: 1600, over: 70, whole: false } });
  assert.deepEqual(havana.steps.map((s) => s.kind), ['start', 'sea', 'today'], 'the dinosaurs’ last day is the start again, four million years on');
  sound(havana, 'Havana');
});

// How many of the larger listed places have a story, for the page that says so, and the story the real data
// writes for Lagos, for the record of the device pass. Both are filled in by the test below.
const told = { stories: 0, none: 0, steps: 0 };
const written = {};

test('on the real data: every one of the larger listed places gets a sound story or none, and what a step says is what the data holds', { skip }, () => {
  const data = loadBundle(bundle);
  const sea = new Sea('').use(JSON.parse(fs.readFileSync(path.join(bundle, 'sea.json'), 'utf8')), new Uint8Array(bundleBytes(path.join(bundle, 'sea.bin'))));
  const list = JSON.parse(fs.readFileSync(path.join(bundle, 'places-1.json'), 'utf8'));
  const places = new Places('');
  Object.assign(places, { countries: list.countries, regions: list.regions });
  places.add(list.rows, true);
  const ages = sea.meta.ages;
  const wet = (code) => code === SHALLOW || code === DEEP;
  const degrees = (text) => {
    if (/on the equator/.test(text)) return 0;
    const pole = text.match(/at the (North|South) Pole/);
    if (pole) return pole[1] === 'North' ? 89 : -89;
    const m = text.match(/about (\d+)° (north|south) of the equator/);
    return m ? Number(m[1]) * (m[2] === 'north' ? 1 : -1) : null;
  };
  const named = {};
  for (const row of places.rows) {
    const pin = pinAt(data, row.lon, row.lat);
    const travel = travelOf(data.motion, data.frame, pin);
    const lats = pin.trail.map((v) => vecToLonLat(v)[1]);
    const reads = sea.history(pin.lat, pin.lon);
    const story = placeStory({ name: row.name, lats, sea: reads, ages, speed: (age) => travelAt(travel, pin, age)?.cm ?? null, traveled: travelAt(travel, pin, 0) });
    if (!story) {
      told.none += 1;
      continue;
    }
    told.stories += 1;
    named[row.name] ??= story;
    sound(story, row.name);
    for (const step of story.steps) {
      told.steps += 1;
      assert.ok(step.age <= pin.until, `${row.name}: the globe can show the place at ${step.age}`);
      // the latitude a step gives is the pin's latitude at the step's own time, as the card would say it there
      const said = degrees(step.text);
      if (said !== null && step.kind !== 'ice') {
        const lat = lats[step.age];
        assert.ok(Math.abs(Math.abs(said) - Math.abs(lat)) <= (Math.abs(said) === 89 ? 2 : 0.5001) && (Math.round(lat) === 0 || Math.sign(said) === Math.sign(Math.round(lat)) || said === 0), `${row.name} at ${step.age}: says ${said}, is ${lat}`);
      }
      const i = ages.indexOf(step.age);
      if (step.kind === 'sea') assert.ok(wet(reads[i]) && !reads.slice(0, i).some(wet), `${row.name}: under the sea at ${step.age} and on no later map`);
      if (step.kind === 'ice') assert.ok(reads[i] === ICE && !reads.slice(0, i).includes(ICE), `${row.name}: under ice at ${step.age} and on no later map`);
      if (step.kind === 'south' && /never farther south/.test(step.text)) assert.ok(lats.every((lat) => Math.round(lat) >= Math.round(lats[step.age])), `${row.name}: never farther south than at ${step.age}`);
      if (step.kind === 'north' && /never farther north/.test(step.text)) assert.ok(lats.every((lat) => Math.round(lat) <= Math.round(lats[step.age])), `${row.name}: never farther north than at ${step.age}`);
      if (/not been farther south since/.test(step.text)) assert.ok(lats.slice(0, step.age).every((lat) => lat >= lats[step.age]), `${row.name}: not farther south since ${step.age}`);
      if (/not been farther north since/.test(step.text)) assert.ok(lats.slice(0, step.age).every((lat) => lat <= lats[step.age]), `${row.name}: not farther north since ${step.age}`);
      if (step.kind === 'equator' || step.kind === 'tropics') {
        const line = step.kind === 'equator' ? 0 : 23.5;
        const side = (lat) => (line === 0 ? Math.sign(lat) : (Math.abs(lat) < line ? -1 : 1));
        assert.ok(lats.slice(0, step.age).every((lat) => side(lat) !== -side(lats[0])), `${row.name}: on today's side of the line ever since ${step.age}`);
        assert.equal(side(lats[step.age]), -side(lats[0]), `${row.name}: on the other side at ${step.age}`);
      }
    }
  }
  // most places have a story, and most stories are full ones
  assert.ok(told.stories + told.none > 6000);
  assert.ok(told.stories / (told.stories + told.none) > 0.9, `${told.stories} of ${told.stories + told.none} places have a story`);
  assert.ok(told.steps / told.stories > 6, `${(told.steps / told.stories).toFixed(1)} steps a story`);
  // and two that are worth the telling
  assert.equal(named.Lagos.steps.find((s) => s.kind === 'south').text, '425 million years ago Lagos is about 87° south of the equator, inside today’s Antarctic Circle. On this globe it is never farther south.');
  assert.equal(named.Kinshasa.steps.find((s) => s.kind === 'south').text, '381 million years ago Kinshasa is at the South Pole.');
  written.Lagos = named.Lagos;
});

test('the methods page and the list of limits say how a story is written, with the numbers the code uses', { skip }, () => {
  const read = (file) => fs.readFileSync(path.join(here, '..', file), 'utf8');
  const said = /<h3 id="place-story">How a place’s own story is written<\/h3>\s*<p>(.*?)<\/p>/s.exec(read('methods.html'))[1];
  const count = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'];
  assert.ok(said.includes(`between ${count[FEWEST]} and ${count[MOST]} steps`));
  assert.ok(said.includes(`at least ${ELSEWHERE}° from its latitude today`));
  assert.ok(said.includes(`in the last ${SPARSE} million years`));
  assert.ok(said.includes('by a person or by an AI') && said.includes('filled in on your device') && said.includes('Each step names the source'));
  assert.ok(said.includes('An ice sheet is given no latitude'));
  // "about one place in twenty has no story": of the larger listed places, as the test above counted them
  const share = told.none / (told.stories + told.none);
  assert.ok(share >= 0.035 && share < 0.075, `${(share * 100).toFixed(1)}% have no story`);
  assert.ok(said.includes('About one place in twenty has no story'));
  const limit = LIMITS.find((text) => text.startsWith('A place\'s own story'));
  assert.ok(limit.includes(`before ${SPARSE} million years ago`) && limit.includes(`for the last ${MEASURED} million years`) && limit.includes('has none'));
  // the page adds no source of its own: every page a step can name is one the site already cites
  const cited = `${read('methods.html')} ${JSON.stringify(MOMENTS)} ${JSON.stringify(STORIES)}`;
  for (const [, page] of [MODEL, MAPS, MANTLE]) assert.ok(cited.includes(page) || cited.includes(page.replace('https://doi.org/10.5281/zenodo.', 'https://zenodo.org/records/')), page);
});

test('the card and the player are set up for it: the name is a run of text that becomes a button, with a book after it, and a step can name two sources', () => {
  const read = (file) => fs.readFileSync(path.join(here, '..', file), 'utf8');
  const page = read('index.html');
  // The span around the name is plain in the page as it is served. The book is tied to the name by a space
  // that cannot break, and is not read out: the button's own name says what it does.
  const head = /<h2 class="pin-name"><span class="name-link" id="pin-story"><span id="pin-name"><\/span><span class="story-mark" aria-hidden="true">&nbsp;<svg viewBox="0 0 16 16"><path d="[^"]+"\/><\/svg><\/span><\/span> <span class="pin-where" id="pin-where"><\/span><\/h2>/;
  assert.match(page, head);
  const styles = read('src/styles.css');
  const rule = /\.name-link\[role='button'\] \{([^}]*)\}/.exec(styles)[1];
  assert.ok(!/display|font-size|font-weight|line-height|border/.test(rule), 'it is laid out as the name was');
  assert.match(rule, /margin: 0 -4px; padding: 11px 4px;/, 'room to press, taken from nothing');
  assert.match(styles, /\.name-link\[role='button'\] #pin-name \{ text-decoration: underline;/);
  assert.ok(styles.includes('.story-mark { display: none; }') && styles.includes(".name-link[role='button'] .story-mark { display: inline; }"), 'the book shows only where there is a story');
  assert.match(styles, /\.story-mark svg \{ width: 14px; height: 14px;[^}]*stroke: currentColor;/);
  assert.ok(!/\.name-link[^{]*\{[^}]*display: inline-block/.test(styles), 'nothing that would make the name one box');
  const main = read('src/main.js');
  assert.ok(main.includes("link.setAttribute('role', 'button');") && main.includes("for (const name of ['role', 'tabindex', 'aria-label', 'title']) link.removeAttribute(name);"));
  // Space on the name presses the name, and is not also the page's key for play and stop
  assert.ok(main.includes(`const onButton = e.target instanceof HTMLButtonElement || Boolean(e.target.closest?.('[role="button"]'));`) && main.includes("onButton && e.key === ' '"));
  assert.ok(main.includes("sources.length > 1 ? 'Sources: ' : 'Source: '"));
  assert.ok(main.includes("if (!pin || !sea.ready || !mantle.frame) return null;"), 'no story is offered before the whole record is in');
  // a written story's steps and a place's own are held to the same room
  assert.match(read('tests/stories.test.js'), new RegExp(`step\\.text\\.length <= ${ROOM} `));
});

test('the device pass walked a place’s own story on a running page and found it as these files say', { skip }, () => {
  const record = JSON.parse(fs.readFileSync(path.join(here, '..', '..', 'passes', 'results', 'sizes.json'), 'utf8')).place_story;
  assert.equal(record.screens.length, 9);
  for (const row of record.screens) {
    assert.equal(row.passed, true, row.screen);
    for (const place of ['Lagos', 'the longest name']) {
      const mine = row[place];
      const way = mine['the way in'];
      assert.ok(way.offered && way.can_take_focus, `${row.screen}, ${place}: the name is a button`);
      assert.deepEqual(way.book.size, [14, 14]);
      assert.ok(way.book.on_the_names_last_line, `${row.screen}, ${place}: the book is on the line the name ends on`);
      assert.ok(way.press[0] >= 24 && way.press[1] >= 24, `${row.screen}, ${place}: ${way.press} px to press`);
      assert.deepEqual(way.on, [], 'and it lies on no other control');
      assert.equal(mine['the same with a plain name'], true, `${row.screen}, ${place}: nothing under the head moved for it`);
      assert.equal(mine['every step in sight'], true);
      assert.equal(mine.steps, 7);
      assert.deepEqual(mine['after the last'], { face: 'pinned', pin: place === 'Lagos' ? 'Lagos' : 'Rosignano Solvay-Castiglioncello', age: 0, focus: 'card' });
    }
    // the record is of this code and this data: the page said what the real data writes for Lagos
    assert.deepEqual(row.Lagos.says, written.Lagos.steps.map((s) => s.text), row.screen);
    assert.equal(row.Lagos['the way in'].says, 'Lagos: its story, in seven steps');
  }
  const checks = Object.entries(record.elsewhere).filter(([, check]) => typeof check === 'object');
  assert.deepEqual(checks.map(([name]) => name), ['a run where motion is allowed', 'leaving midway', 'by keyboard', 'the row in the list', 'another pin dropped midway',
    'a written story over the pin', 'a place with too short a record', 'a pin placed by location', 'a written story’s last button']);
  for (const [name, check] of checks) assert.equal(check.passed, true, name);
  assert.equal(record.elsewhere.passed, true);
  // A written story's last button goes on to the fork, and a story about a place takes its place along: what comes
  // next is still about the place the story was about, and its name is the way into that place's own story.
  const onward = record.elsewhere['a written story’s last button'];
  assert.equal(onward['it says'], 'See what may come next');
  const place = onward['after a story about a place'];
  assert.deepEqual([place.card, place.pin, place.age, place.focus], ['pinned', 'Nagpur', -25, 'card']);
  assert.match(place['the name says'], /^Nagpur: its story, in \w+ steps$/);
  assert.match(place['the card says'], /^25 million years ahead.*Nagpur/);
  assert.match(place['the notice'], /^Four scenarios part here\./);
  // over a pin placed by device location the story's place takes its place, and the address holds nothing of it
  const located = onward['after one over a pin placed by location'];
  assert.equal(located.pin, 'San Antonio');
  assert.match(located.address, /n=San%20Antonio/);
  assert.doesNotMatch(located.address, /6\.4|3\.39|Lagos/);
  // and a story about no one place leaves the visitor's pin as it was
  assert.deepEqual(onward['after a story about no one place'], { card: 'pinned', pin: 'Lagos', age: -25 });
});
