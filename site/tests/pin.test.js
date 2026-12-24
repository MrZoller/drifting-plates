import test from 'node:test';
import assert from 'node:assert/strict';
import { fillRotations, kmBetween, loadMotion, lonLatToVec } from '../src/geo/rotate.js';
import { findCrust, loadMesh } from '../src/geo/mesh.js';
import { crustToday, makePin, pinPosition } from '../src/pin.js';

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

test('a pin has no position before its ground existed', () => {
  const { mesh, motion } = overlapping();
  const pin = makePin(motion, { ...crustToday(mesh, motion, lonLatToVec(1, 1)), until: 40 }, { name: 'Young' });
  assert.equal(pin.trail.length, 41);
  assert.ok(pinPosition(motion, pin, 40));
  assert.equal(pinPosition(motion, pin, 41), null);
});
