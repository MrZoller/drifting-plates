import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { kmBetween, loadMotion, lonLatToVec, vecToLonLat } from '../src/geo/rotate.js';
import { bodyRotation, inRing, loadPlates, outlinesAt, outsideOf, stretchesAt, travel } from '../src/globe/plates.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const bundle = path.join(here, '../public/data/v1');
const skip = fs.existsSync(path.join(bundle, 'plates.json')) ? false : 'the data bundle is not built here';
const fixture = JSON.parse(fs.readFileSync(path.join(here, 'fixtures/plates.json'), 'utf8'));
const results = JSON.parse(fs.readFileSync(path.join(here, '../../pipeline/results/plates.json'), 'utf8'));

function load() {
  const json = (name) => JSON.parse(fs.readFileSync(path.join(bundle, name), 'utf8'));
  const bytes = (name) => { const b = fs.readFileSync(path.join(bundle, name)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
  return loadPlates(json('plates.json'), bytes('plates.bin'), loadMotion(json('motion.json'), new Uint8Array(bytes('motion.bin'))));
}

test('a square outline holds its middle and not a spot beside it, wherever its points start', () => {
  const ring = [[-10, -10], [10, -10], [10, 10], [-10, 10]].map(([lon, lat]) => lonLatToVec(lon, lat));
  for (let turn = 0; turn < 4; turn += 1) {
    const r = [...ring.slice(turn), ...ring.slice(0, turn)];
    const outside = outsideOf(r);
    assert.equal(inRing(r, outside, lonLatToVec(2, 3)), true);
    assert.equal(inRing(r, outside, lonLatToVec(30, 3)), false);
    assert.equal(inRing(r, outside, lonLatToVec(-170, -3)), false, 'the far side of the globe is outside');
    assert.equal(inRing([...r].reverse(), outside, lonLatToVec(2, 3)), true, 'either way round');
  }
});

test('a cap round the pole holds the pole', () => {
  const ring = Array.from({ length: 24 }, (_, i) => lonLatToVec(i * 15 - 180, 60));
  assert.equal(inRing(ring, outsideOf(ring), [0, 0, 1]), true);
  assert.equal(inRing(ring, outsideOf(ring), lonLatToVec(10, 40)), false);
});

test('the pipeline checked the boundaries against pyGPlates at every age it tried', () => {
  for (const c of results.against_pygplates) {
    assert.ok(c.model_boundary_within_25_km_of_ours >= 0.97, `${c.age_ma} Ma: ${c.model_boundary_within_25_km_of_ours}`);
    assert.ok(c.ours_within_25_km_of_model_boundary >= 0.99, `${c.age_ma} Ma: ${c.ours_within_25_km_of_model_boundary}`);
    assert.ok(c.median_km < 1);
    if ('probes_on_the_same_plate' in c) assert.ok(c.probes_on_the_same_plate >= 0.995, `${c.age_ma} Ma: ${c.probes_on_the_same_plate}`);
  }
  assert.ok(results.worst_ridge_fit_km < 0.1);
});

test('the bundle puts boundary stretches where the pipeline read them', { skip }, () => {
  const plates = load();
  const byAge = new Map();
  for (const want of fixture.stretches) {
    if (!byAge.has(want.age)) byAge.set(want.age, stretchesAt(plates, want.age, 0.25));
    const all = byAge.get(want.age);
    assert.equal(all.length, want.in_force, `${want.age} Ma: stretches in force`);
    const got = all.find((s) => s.stretch === want.stretch);
    assert.ok(got, `${want.age} Ma: stretch ${want.stretch}`);
    assert.equal(got.kind, want.kind);
    const [first, middle, last] = want.lonlat.map(([lon, lat]) => lonLatToVec(lon, lat));
    assert.ok(kmBetween(got.points[0], first) < 1, `${want.age} Ma, stretch ${want.stretch}: first end off by ${kmBetween(got.points[0], first)} km`);
    assert.ok(kmBetween(got.points[got.points.length - 1], last) < 1, `${want.age} Ma, stretch ${want.stretch}: last end`);
    assert.ok(Math.min(...got.points.map((p) => kmBetween(p, middle))) < 15, `${want.age} Ma, stretch ${want.stretch}: middle`);
  }
});

test('the bundle puts spots on the plates pyGPlates puts them on', { skip }, () => {
  const plates = load();
  const byAge = new Map();
  for (const spot of fixture.spots) {
    if (!byAge.has(spot.age)) byAge.set(spot.age, outlinesAt(plates, stretchesAt(plates, spot.age)));
    const v = lonLatToVec(spot.lon, spot.lat);
    const found = byAge.get(spot.age).filter((p) => p.rings.some((ring) => inRing(ring, outsideOf(ring), v))).map((p) => p.id);
    assert.ok(found.includes(spot.plate), `${spot.age} Ma, ${spot.lon}, ${spot.lat}: wanted plate ${spot.plate}, found ${found}`);
  }
});

test('every plate has an outline, and a streak runs from where a spot was to where it is', { skip }, () => {
  const plates = load();
  for (const age of [0, 55.5, 250, 720]) {
    const outlines = outlinesAt(plates, stretchesAt(plates, age));
    assert.ok(outlines.length >= 9 && outlines.every((p) => p.rings.length >= 1), `${age} Ma`);
    assert.ok(outlines.every((p) => p.tint >= 0 && p.tint < plates.tints));
  }
  // In this model's frame, which is tied to the Earth's spin axis by rock magnetism, the Pacific plate
  // has moved west at about 90 km per million years over the last 10. (Against the deep mantle it moves north-west.)
  const pacific = plates.bodies.plate.indexOf(901);
  assert.ok(pacific >= 0);
  const hawaii = lonLatToVec(-155.5, 19.5);
  const path10 = travel(plates, pacific, 0, hawaii, 10);
  assert.equal(path10.length, 5);
  assert.deepEqual(path10[path10.length - 1], hawaii);
  const km = kmBetween(path10[0], hawaii);
  assert.ok(km > 600 && km < 1100, `Hawaii's spot moved ${km} km in 10 million years`);
  assert.ok(vecToLonLat(path10[0])[0] > -150, 'it came from the east');
  assert.equal(bodyRotation(plates, pacific, 0)[3], 1, 'no rotation today');
});
