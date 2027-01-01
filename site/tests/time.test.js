import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PERIODS, SPAN, ageToX, xToAge, periodAt, periodAtX, periodSpan, letteringOn, contrast, ageWords, snapAge, certaintyAt, oldestRest } from '../src/time.js';
import { BEGINS, readout, coordinateName } from '../src/readout.js';

test('periods tile the whole span with no gaps', () => {
  assert.equal(PERIODS[0].base, SPAN);
  assert.equal(PERIODS.at(-1).top, 0);
  for (let i = 1; i < PERIODS.length; i += 1) assert.equal(PERIODS[i].base, PERIODS[i - 1].top);
  assert.equal(PERIODS[0].x0, 0);
  assert.ok(Math.abs(PERIODS.at(-1).x1 - 1) < 1e-12);
});

test('timeline position and age are inverses, and position rises toward today', () => {
  let last = -1;
  for (let age = SPAN; age >= 0; age -= 0.5) {
    const x = ageToX(age);
    assert.ok(x > last - 1e-12, `position should not fall at ${age}`);
    last = x;
    assert.ok(Math.abs(xToAge(x) - age) < 1e-6, `round trip at ${age}`);
  }
  assert.equal(ageToX(0), 1);
  assert.equal(ageToX(SPAN), 0);
});

test('period lookup at boundaries and inside', () => {
  assert.equal(periodAt(0).name, 'Quaternary');
  assert.equal(periodAt(250).name, 'Triassic');
  assert.equal(periodAt(252).name, 'Permian');
  assert.equal(periodAt(100).name, 'Cretaceous');
  assert.equal(periodAt(800).name, 'Tonian');
  assert.equal(certaintyAt(100).line, 'solid');
  assert.equal(certaintyAt(300).line, 'dashed');
  assert.equal(certaintyAt(700).line, 'dotted');
});

test('a position on the timeline names its period, and a period says when it ran', () => {
  assert.equal(periodAtX(0).name, 'Tonian');
  assert.equal(periodAtX(1).name, 'Quaternary');
  assert.equal(periodAtX(-3).name, 'Tonian');
  assert.equal(periodAtX(7).name, 'Quaternary');
  for (const p of PERIODS) assert.equal(periodAtX((p.x0 + p.x1) / 2).name, p.name);
  const span = (name) => periodSpan(PERIODS.find((p) => p.name === name));
  assert.equal(span('Tonian'), '1 billion to 720 million years ago');
  assert.equal(span('Cambrian'), '539 to 487 million years ago');
  assert.equal(span('Jurassic'), '201 to 143 million years ago');
  assert.equal(span('Neogene'), '23 to 2.6 million years ago');
  assert.equal(span('Quaternary'), '2.6 million years ago to today');
});

test('a period name can be read on its own color', () => {
  for (const p of PERIODS) {
    assert.ok(contrast(p.color, letteringOn(p.color)) >= 4.5, `${p.name} lettering has too little contrast`);
  }
  assert.equal(letteringOn('#812B92'), '#fbfaf7', 'light lettering on the dark Triassic');
  assert.equal(letteringOn('#F9F97F'), '#1b1d1e', 'ink on the pale Quaternary');
});

test('time is written in words', () => {
  assert.equal(ageWords(0), 'Today');
  assert.equal(ageWords(250), '250 million years ago');
  assert.equal(ageWords(2.6), '2.6 million years ago');
  assert.equal(ageWords(5), '5 million years ago');
  assert.equal(ageWords(0.5), '500,000 years ago');
  assert.equal(ageWords(1000), '1 billion years ago');
  assert.equal(snapAge(249.6), 250);
  assert.equal(snapAge(3.44), 3.4);
  assert.equal(snapAge(0.02), 0);
});

test('readout sentences come from fixed templates', () => {
  const pin = { name: 'San Antonio', lat: 29.42, until: 1000, since: 0 };
  assert.equal(readout(pin, 0, 29.42).main, 'San Antonio today, about 29° north of the equator.');
  const r = readout(pin, 250, 4.2);
  assert.equal(r.main, '250 million years ago, San Antonio sat about 4° north of the equator, in the tropics.');
  assert.ok(r.note.startsWith('It has since moved 25° north.'));
  assert.ok(r.note.includes('inferred'));
  assert.equal(readout(pin, 100, -0.3).main, '100 million years ago, San Antonio sat on the equator.');
  assert.equal(readout(pin, 100, -70).main, '100 million years ago, San Antonio sat about 70° south of the equator, inside the Antarctic Circle as it lies today.');
  const young = readout({ name: 'Reykjavik', lat: 64.1, until: 15, since: 0 }, 60, null);
  assert.equal(young.main, 'This ground did not exist yet.');
  assert.ok(young.note.includes('15 million years ago'));
  assert.equal(coordinateName(-33.87, 151.21), '33.9° S, 151.2° E');
  const spot = { name: 'Near Lima', subject: 'this spot near Lima', lat: -12, until: 1000, since: 0 };
  assert.equal(readout(spot, 0, -12).main, 'This spot near Lima today, about 12° south of the equator.');
  assert.equal(readout(spot, 90, -20).main, '90 million years ago, this spot near Lima sat about 20° south of the equator, in the tropics.');
});

// ---- where a pinned place's ground begins

test('the oldest age time can rest at, for ground of a given age, is one the timeline can show', () => {
  // whole millions of years from ten on, tenths under ten: the ages snapAge rests on
  assert.equal(oldestRest(47.9), 47);
  assert.equal(oldestRest(10.9), 10);
  assert.equal(oldestRest(83), 83);
  assert.equal(oldestRest(20.100000381469727), 20, 'as the mesh stores 20.1');
  assert.equal(oldestRest(8.37), 8.3);
  assert.equal(oldestRest(9.97), 9.9);
  assert.equal(oldestRest(5), 5);
  assert.equal(oldestRest(0.4), 0.4);
  assert.equal(oldestRest(0), 0);
  assert.equal(oldestRest(1500), SPAN, 'never past the timeline\'s own end');
  for (const until of [0.4, 3.3, 8.37, 9.97, 10.9, 47.9, 67.7, 83, 120.6, 400]) {
    const rest = oldestRest(until);
    assert.equal(snapAge(rest), rest, `${until}: a place time can rest`);
    assert.ok(rest <= until && until - rest < (until < 10 ? 0.1 : 1) + 1e-9, `${until}: the ground exists there, and it is the last such place`);
  }
});

test('at the oldest moment its ground has, a place\'s card says that this is where it begins', () => {
  const floor = { name: 'A spot', subject: 'this spot', lat: -12.4, until: 47.9, since: 0 };
  const there = readout(floor, 47, -21.2);
  assert.equal(there.main, '47 million years ago, this spot sat about 21° south of the equator, in the tropics.');
  assert.equal(there.note, `It has since moved 9° north. ${BEGINS}`);
  assert.equal(BEGINS, 'On this globe its crust had just formed: this is as far back as it goes.');
  // a million years later it is a moment like any other, and a million years earlier the ground is not there
  assert.equal(readout(floor, 46, -21).note, 'It has since moved 9° north.');
  assert.equal(readout(floor, 48, null).main, 'This ground did not exist yet.');
  // young ground rests on a tenth of a million years
  const young = { name: 'Surtsey', lat: 63.3, until: 3.37, since: 0 };
  assert.ok(readout(young, 3.3, 63).note.endsWith(BEGINS));
  assert.ok(!readout(young, 3.2, 63).note.includes(BEGINS));
  // old ground keeps the sentence about how sure its place is, and then says it
  const old = { name: 'Lhasa', lat: 29.7, until: 400.5, since: 0 };
  assert.equal(readout(old, 400, -10).note, `It has since moved 40° north. Its latitude is known from rock magnetism; how far east or west it sat is inferred. ${BEGINS}`);
  // ground as old as the timeline goes has no beginning to speak of: time stops there for every place
  const whole = { name: 'San Antonio', lat: 29.42, until: SPAN, since: 0 };
  assert.ok(!readout(whole, SPAN, 10).note.includes(BEGINS));
});

test('the run back, the card\'s button and the card\'s words all stop at that one age', () => {
  const main = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  // a new pin's first run, and the card's button pressed
  assert.match(main, /const stop = Math\.min\(PANGAEA, oldestRest\(state\.pin\.until\)\);/);
  assert.match(main, /const oldest = oldestRest\(state\.pin\?\.until \?\? SPAN\);/);
  // the button is gone at the age the run stops at, so it is never there with nothing left to do
  assert.match(main, /\$\('go-back'\)\.hidden = state\.age < -0\.5 \|\| shown >= oldestRest\(state\.pin\.until\);/);
  assert.doesNotMatch(main, /Math\.floor\([^)]*until/, 'no second way of rounding the ground\'s age');
  assert.match(fs.readFileSync(new URL('../src/readout.js', import.meta.url), 'utf8'), /if \(pin\.until < SPAN && age >= oldestRest\(pin\.until\)\) note \+= ` \$\{BEGINS\}`;/);
});

test('the device pass pressed the card\'s button on young ground, with motion and without, and keeps the record', () => {
  const record = JSON.parse(fs.readFileSync(new URL('../../passes/results/sizes.json', import.meta.url), 'utf8')).where_the_ground_begins;
  assert.ok(record.length >= 6 && record.every((r) => r.passed));
  assert.deepEqual([...new Set(record.map((r) => r.motion))].sort(), ['allowed', 'as the device asks: less']);
  for (const r of record) {
    assert.equal(r['the run stopped at'], oldestRest(r['its ground formed']), `${r.place}: the run stops at the oldest age its ground has`);
    assert.ok(r['the card says there'].endsWith(BEGINS), `${r.place}: the card says that this is where it begins`);
    assert.equal(r['the button there'], null, `${r.place}: and the button to go further is gone`);
    assert.equal(r['one step older'], 'This ground did not exist yet.');
  }
  // the case that once left the button standing: an age with a fraction above a half, which rests a whole number below it
  assert.ok(record.some((r) => r['its ground formed'] % 1 > 0.5 && r['the run stopped at'] === Math.floor(r['its ground formed'])));
});
