import test from 'node:test';
import assert from 'node:assert/strict';
import { fillRotations, kmBetween, loadMotion, lonLatToVec } from '../src/geo/rotate.js';
import { findCrust, loadMesh } from '../src/geo/mesh.js';
import { crustToday, makePin, pinPosition } from '../src/pin.js';
import { decodeLink, encodeLink } from '../src/link.js';

// Two pieces of crust whose present-day outlines overlap exactly, on two plates. Plate 202 is drawn
// on top today. Back in time it turns a quarter of the way round the pole; plate 101 stays put.
function overlapping() {
  const corners = [[-5, -5], [5, -5], [0, 6]];
  const vertices = [...corners, ...corners].map(([lon, lat]) => lonLatToVec(lon, lat));
  const head = 6 * 6 + 6 * 2 * 3;
  const pad = (4 - (head % 4)) % 4;
  const bytes = new ArrayBuffer(head + pad + 6 * 4);
  new Int16Array(bytes, 0, 18).set(vertices.flat().map((c) => Math.round(c * 32767)));
  new Uint16Array(bytes, 36, 6).set([0, 0, 0, 1, 1, 1]);
  new Uint16Array(bytes, 48, 6).fill(10000);
  new Uint16Array(bytes, 60, 6).fill(0);
  new Uint32Array(bytes, head + pad, 6).set([0, 1, 2, 3, 4, 5]);
  const mesh = loadMesh({ vertices: 6, triangles: 2, plates: 2, age_scale: 10, index_offset: head + pad, plate_triangles: [[0, 1], [1, 1]] }, bytes);
  const h = Math.SQRT1_2;
  const rows = [[0, 0, 0, 0, 1], [100, 0, 0, 0, 1], [0, 0, 0, 0, 1], [100, 0, 0, h, h]];
  const motion = loadMotion({ ids: [101, 202], offset: [0, 2], count: [2, 2], reaches: [100, 100] }, new Float32Array(rows.flat()));
  return { mesh, motion };
}

test('a pin dropped by a tap in the past keeps the crust that was tapped', () => {
  const { mesh, motion } = overlapping();
  const where = lonLatToVec(0, 0);
  const then = fillRotations(motion, 100, new Float32Array(8));
  const tapped = findCrust(mesh, then, 100, where);
  assert.equal(motion.ids[tapped.plate], 101, 'at that age only plate 101 is under the finger');
  assert.equal(motion.ids[crustToday(mesh, motion, tapped.present).plate], 202, 'today the other plate is drawn on top there');

  const pin = makePin(motion, tapped, { name: 'Tapped spot' });
  assert.equal(pin.plateId, 101);
  assert.ok(kmBetween(pinPosition(motion, pin, 100), where) < 1, 'the pin sits where the tap was');
  assert.equal(pin.trail.length, 101);
  assert.ok(Math.abs(pin.lat) < 0.01 && Math.abs(pin.lon) < 0.01);

  const wrong = makePin(motion, crustToday(mesh, motion, tapped.present), { name: 'Looked up again' });
  assert.ok(kmBetween(pinPosition(motion, wrong, 100), where) > 9000, 'a second lookup at today\'s positions would put it a quarter turn away');
});

test('a saved pin finds its own plate again, and its link carries the plate', () => {
  const { mesh, motion } = overlapping();
  const where = lonLatToVec(0, 0);
  const tapped = findCrust(mesh, fillRotations(motion, 100, new Float32Array(8)), 100, where);
  const pin = makePin(motion, tapped, { name: 'Near Nowhere' });
  const hash = encodeLink({ age: 100, pin });
  assert.equal(hash, '#t=100&p=0.000,0.000&c=101&n=Near%20Nowhere');
  const back = decodeLink(hash);
  assert.deepEqual(back, { age: 100, scenario: null, pin: { lat: 0, lon: 0, name: 'Near Nowhere', plateId: 101 }, view: null });
  const again = makePin(motion, crustToday(mesh, motion, lonLatToVec(back.pin.lon, back.pin.lat), back.pin.plateId), { name: back.pin.name });
  assert.equal(again.plateId, 101);
  assert.ok(kmBetween(pinPosition(motion, again, 100), where) < 1, 'the restored pin is where the tap was');
  // a plate the bundle does not know, or one with no crust at that spot, falls back to the plate on top
  assert.equal(motion.ids[crustToday(mesh, motion, where, 999).plate], 202);
  assert.equal(motion.ids[crustToday(mesh, motion, where).plate], 202);
});

test('links leave out a pin placed by device location, and drop anything malformed', () => {
  assert.equal(encodeLink({ age: 0, pin: null }), '');
  assert.equal(encodeLink({ age: 66, pin: { lat: 1, lon: 2, name: 'x', plateId: 5, personal: true } }), '#t=66');
  assert.deepEqual(decodeLink('#t=abc&p=95,10'), { age: null, scenario: null, pin: null, view: null });
  assert.deepEqual(decodeLink('#t=5000'), { age: 1000, scenario: null, pin: null, view: null });
  assert.deepEqual(decodeLink('#p=29.42,-98.49&c=x'), { age: null, scenario: null, pin: { lat: 29.42, lon: -98.49, name: '', plateId: null }, view: null });
  assert.deepEqual(decodeLink(''), { age: null, scenario: null, pin: null, view: null });
});

test('a link to a time ahead carries its scenario, and goes no further than the scenario does', () => {
  assert.equal(encodeLink({ age: -150, pin: null, scenario: 'aurica' }), '#t=-150&s=aurica');
  assert.equal(encodeLink({ age: -20, pin: null, scenario: null }), '#t=-20');
  // a scenario picked earlier is no part of a view of the past
  assert.equal(encodeLink({ age: 66, pin: null, scenario: 'aurica' }), '#t=66');
  assert.deepEqual(decodeLink('#t=-150&s=aurica'), { age: -150, scenario: 'aurica', pin: null, view: null });
  // without a scenario time stops at the fork; with one, where that scenario ends
  assert.deepEqual(decodeLink('#t=-150'), { age: -25, scenario: null, pin: null, view: null });
  assert.deepEqual(decodeLink('#t=-150&s=atlantis'), { age: -25, scenario: null, pin: null, view: null });
  assert.deepEqual(decodeLink('#t=-240&s=amasia'), { age: -200, scenario: 'amasia', pin: null, view: null });
  assert.deepEqual(decodeLink('#t=-240&s=aurica'), { age: -240, scenario: 'aurica', pin: null, view: null });
  assert.deepEqual(decodeLink('#t=90&s=aurica'), { age: 90, scenario: null, pin: null, view: null });
});

test('a pin known only by its coordinates carries no name in its link', () => {
  const pin = { lat: 19.7, lon: -99.6, name: '19.7° N, 99.6° W', subject: 'this spot', plateId: 101 };
  const hash = encodeLink({ age: 0, pin });
  assert.equal(hash, '#p=19.700,-99.600&c=101');
  assert.equal(decodeLink(hash).pin.name, '', 'so the restored pin is named and spoken of as it was');
});

test('a pin has no position before its ground existed', () => {
  const { mesh, motion } = overlapping();
  const pin = makePin(motion, { ...crustToday(mesh, motion, lonLatToVec(1, 1)), until: 40 }, { name: 'Young' });
  assert.equal(pin.trail.length, 41);
  assert.ok(pinPosition(motion, pin, 40));
  assert.equal(pinPosition(motion, pin, 41), null);
});
