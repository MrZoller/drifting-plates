// The moments a pinned place's card names, and the links that go to them: "It was last under the sea
// about 15 million years ago. An ice sheet covered it for about 20 million of those years."
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DEEP, ICE, LAND, NONE, SHALLOW, SHORE, Sea, readingAt, seaStory, seaSummary } from '../src/sea.js';
import { readout } from '../src/readout.js';
import { encodeLink } from '../src/link.js';
import { Places } from '../src/places.js';
import { drawable } from '../src/draw-place.js';
import { pinPosition } from '../src/pin.js';
import { vecToLonLat } from '../src/geo/rotate.js';
import { loadBundle, pinAt } from '../checks/accuracy.mjs';
import { bundleBytes } from '../checks/bundle.mjs';

const read = (name) => fs.readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
const dir = new URL('../public/data/v1', import.meta.url).pathname;

// maps every 5 million years from today to 60 million years ago
const ages = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60];
const reads = (text) => Uint8Array.from(text, (c) => ({ '.': NONE, L: LAND, n: SHORE, s: SHALLOW, D: DEEP, I: ICE })[c]);
const count = (text, words) => text.split(words).length - 1;

test('the line on a place’s record names the moments it can be followed to', () => {
  // land today, under the sea from 15 to 25 million years ago, under ice from 45 to 50
  const story = seaStory(reads('LLLssDLLLIILL'), ages);
  assert.equal(story.line, 'Under the sea for about 15 million of the last 60 million years. It was last under the sea about 15 million years ago. An ice sheet covered it for about 10 million of those years.');
  assert.deepEqual(story.jumps, [
    { kind: 'sea', age: 15, words: 'about 15 million years ago' },
    { kind: 'ice', age: 45, words: 'An ice sheet covered it' },
  ]);
  // the words are the line's own, once each, so making them links changes no letter of it
  for (const jump of story.jumps) assert.equal(count(story.line, jump.words), 1, jump.words);
  assert.equal(seaSummary(reads('LLLssDLLLIILL'), ages), story.line, 'the line alone is the same line');
  // each age is the map that last shows the place so, not the edge of the stretch it stands for
  assert.equal(readingAt(reads('LLLssDLLLIILL'), ages, 15), SHALLOW);
  assert.equal(readingAt(reads('LLLssDLLLIILL'), ages, 45), ICE);
});

test('a moment is named only where the line gives it a time to go to', () => {
  // under water today: the line says so, and there is no last time
  const wet = seaStory(reads('ssLLLLLLLLLLL'), ages);
  assert.match(wet.line, /It is under water today\.$/);
  assert.deepEqual(wet.jumps, []);
  // under an ice sheet today
  const iced = seaStory(reads('IILLLLLLLLLLL'), ages);
  assert.match(iced.line, /It lies under an ice sheet today\.$/);
  assert.deepEqual(iced.jumps, []);
  // never under the sea, once under ice: the ice alone
  const dry = seaStory(reads('LLLLLLILLLLLL'), ages);
  assert.equal(dry.line, 'Never under the sea in the last 60 million years. An ice sheet covered it for about 5 million of those years.');
  assert.deepEqual(dry.jumps, [{ kind: 'ice', age: 30, words: 'An ice sheet covered it' }]);
  // dry all along, and no record at all
  assert.deepEqual(seaStory(reads('LLLLLLLLLLLLL'), ages).jumps, []);
  assert.deepEqual(seaStory(reads('L............'), ages), { line: '', jumps: [] });
  // under ice in two stretches: the later one
  assert.equal(seaStory(reads('LLILLLLLIILLL'), ages).jumps[0].age, 10);
});

// The list of larger places and the bundle, as the page holds them.
const bundle = loadBundle(dir);
const sea = new Sea('').use(JSON.parse(read('public/data/v1/sea.json')), new Uint8Array(bundleBytes(`${dir}/sea.bin`)));
const places = new Places('');
{
  const first = JSON.parse(read('public/data/v1/places-1.json'));
  places.countries = first.countries;
  places.regions = first.regions;
  places.add(first.rows, true);
}

test('for every place that can be drawn, each link lands where the card then says what the link said', () => {
  const maps = sea.meta.ages;
  const said = { sea: /It lay under (a shallow sea|deep ocean)\.$/, ice: /It lay under an ice sheet\.$/ };
  const tally = { places: 0, with_a_link: 0, sea: 0, ice: 0, older_than_the_ground: 0 };
  for (const row of places.rows.filter(drawable)) {
    const pin = pinAt(bundle, row.lon, row.lat);
    pin.name = row.name;
    const history = sea.history(pin.lat, pin.lon);
    const story = seaStory(history, maps);
    tally.places += 1;
    let links = 0;
    for (const jump of story.jumps) {
      assert.equal(count(story.line, jump.words), 1, `${row.name}: "${jump.words}" stands once in its line`);
      assert.ok(maps.includes(jump.age) && jump.age > 0, `${row.name}: ${jump.age} is one of the maps`);
      // the page offers the link only where the plate model follows the ground that far back
      if (jump.age > pin.until) {
        tally.older_than_the_ground += 1;
        continue;
      }
      links += 1;
      tally[jump.kind] += 1;
      const there = pinPosition(bundle.motion, pin, jump.age);
      assert.ok(there, `${row.name} has a position ${jump.age} million years ago`);
      const card = readout(pin, jump.age, vecToLonLat(there)[1], { then: readingAt(history, maps, jump.age), summary: story.line });
      assert.match(card.main, said[jump.kind], `${row.name} at ${jump.age}: ${card.main}`);
      assert.ok(card.main.startsWith(`${jump.age} million years ago, ${row.name} sat `));
    }
    if (links) tally.with_a_link += 1;
  }
  assert.equal(tally.places, 840);
  // most places have somewhere to go: nearly eight in ten were under the sea, and more than four in ten under ice
  assert.ok(tally.with_a_link / tally.places > 0.85, JSON.stringify(tally));
  assert.ok(tally.sea / tally.places > 0.75 && tally.ice / tally.places > 0.4, JSON.stringify(tally));
  // and some moments the maps name are older than the ground the plate model follows: those stay plain words
  assert.ok(tally.older_than_the_ground > 50 && tally.older_than_the_ground < 200, JSON.stringify(tally));
});

test('the card makes those words links, letter for letter, and a press runs time there', () => {
  const main = read('src/main.js');
  // only moments the pin's own ground reaches
  assert.match(main, /pin\.seaJumps = story\.jumps\.filter\(\(jump\) => jump\.age <= pin\.until\);/);
  // only at today, on the line about the whole record
  // the line on the record may follow the age of the sea floor under the pin, so the note ends with it
  assert.match(main, /showNote\(r\.note, shown === 0 && state\.pin\.seaSummary && r\.note\.endsWith\(state\.pin\.seaSummary\) \? state\.pin\.seaJumps \?\? \[\] : \[\]\);/);
  const show = /function showNote\(text, jumps\) \{(.*?)\n\}/s.exec(main)[1];
  // text before, the link with the words as they stand, text after: nothing added, nothing dropped
  assert.match(show, /parts\.push\(rest\.slice\(0, at\)\)/);
  assert.match(show, /a\.textContent = jump\.words;/);
  assert.match(show, /rest = rest\.slice\(at \+ jump\.words\.length\);/);
  assert.match(show, /el\.note\.replaceChildren\(\.\.\.parts\);/);
  // a link, not a button: it wraps with the sentence, and its address is the moment itself
  assert.match(show, /document\.createElement\('a'\)/);
  assert.match(show, /a\.href = encodeLink\(\{ age: jump\.age, pin \}\) \|\| '#';/);
  // its name starts with the words on show
  assert.match(show, /a\.setAttribute\('aria-label', `\$\{jump\.words\}: go to /);
  // pressed in place, time runs there as it does to a named moment; with a key held the browser has the link
  const press = /el\.note\.addEventListener\('click', \(e\) => \{(.*?)\n  \}\);/s.exec(main)[1];
  assert.match(press, /e\.button !== 0 \|\| e\.metaKey \|\| e\.ctrlKey \|\| e\.shiftKey \|\| e\.altKey\) return;/);
  assert.match(press, /e\.preventDefault\(\);\s*ownMoment\(Number\(link\.dataset\.age\)\);/);
  const go = /function ownMoment\(age\) \{(.*?)\n\}/s.exec(main)[1];
  assert.match(go, /play\(age > state\.target \? 1 : -1, \{ stopAt: age, rate: Math\.max\(PLAY_RATE, Math\.abs\(age - state\.target\) \/ JUMP_SECONDS\), through: true \}\);/);
  assert.match(go, /el\.card\.focus\(\{ preventScroll: true \}\);/);
  // the links take the page's own link style and nothing else: no weight or size of their own, which would move the words
  assert.match(show, /a\.className = 'own-moment';/);
  assert.doesNotMatch(read('src/styles.css'), /own-moment/);
});

test('the address in a link is the moment as a view, and never a place found by device location', () => {
  const pin = { lat: 6.455, lon: 3.394, plateId: 760, name: 'Lagos' };
  assert.equal(encodeLink({ age: 445, pin }), '#t=445&p=6.455,3.394&c=760&n=Lagos');
  assert.equal(encodeLink({ age: 15, pin: { ...pin, personal: true } }), '#t=15');
});

test('the device pass found the links on nine screens, taking no room and going where they say', () => {
  const record = JSON.parse(read('../passes/results/sizes.json')).own_moments;
  assert.ok(record, 'the record has the check: python3 passes/sizes.py');
  assert.equal(record.screens.length, 9);
  assert.ok(record.screens.some((r) => r.screen === '320x568') && record.screens.some((r) => r.screen === '844x390') && record.screens.some((r) => r.screen === '1440x900'));
  for (const row of record.screens) {
    assert.equal(row.passed, true, row.screen);
    assert.deepEqual(row.links, ['about 15 million years ago', 'An ice sheet covered it']);
    // with the links taken out and their words left, every box of the card and the globe is where it was
    assert.equal(row['the same with plain words'], true, row.screen);
    assert.equal(row['on a control'], false);
    assert.deepEqual([row.pressed['the sea'].age, row.pressed['the ice'].age], [15, 445]);
    assert.match(row.pressed['the sea'].says, /It lay under a shallow sea\.$/);
    assert.match(row.pressed['the ice'].says, /It lay under an ice sheet\.$/);
    assert.deepEqual(row['back at today'], row.links);
  }
  const more = record.elsewhere;
  assert.equal(more.passed, true);
  assert.deepEqual(Object.keys(more).filter((k) => k !== 'passed'), ['a run where motion is allowed', 'by keyboard', 'the address in the link', 'a moment older than the ground', 'a pin placed by location']);
  assert.ok(more['a run where motion is allowed'].ages >= 5);
  assert.equal(more['by keyboard'].focus, 'card');
  assert.equal(more['the address in the link'].address, '#t=445&p=6.455,3.394&c=760&n=Lagos');
  assert.deepEqual(more['a moment older than the ground'].links, []);
  assert.ok(more['a pin placed by location'].addresses.length === 2 && more['a pin placed by location'].addresses.every((a) => /^#t=\d+$/.test(a)));
});
