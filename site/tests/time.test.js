import test from 'node:test';
import assert from 'node:assert/strict';
import { PERIODS, SPAN, ageToX, xToAge, periodAt, ageWords, snapAge, certaintyAt } from '../src/time.js';
import { readout, coordinateName } from '../src/readout.js';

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
