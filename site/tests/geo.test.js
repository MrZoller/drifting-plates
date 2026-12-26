import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { lonLatToVec, vecToLonLat, slerp, rotate, unrotate, loadMotion, fillRotations, plateRotation, kmBetween } from '../src/geo/rotate.js';
import { loadMesh, findCrust } from '../src/geo/mesh.js';
import { bundleBytes } from '../checks/bundle.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const bundle = path.join(here, '..', 'public', 'data', 'v1');
const haveBundle = fs.existsSync(path.join(bundle, 'manifest.json'));
const skip = haveBundle ? false : 'the data bundle is not built (python3 pipeline/build.py)';

test('longitude and latitude survive a round trip through vectors', () => {
  for (const [lon, lat] of [[0, 0], [-98.49, 29.42], [179.9, -89], [-180, 45]]) {
    const [lon2, lat2] = vecToLonLat(lonLatToVec(lon, lat));
    assert.ok(Math.abs(lat2 - lat) < 1e-9);
    assert.ok(Math.abs(((lon2 - lon + 540) % 360) - 180) < 1e-9);
  }
});

test('a rotation and its undoing cancel', () => {
  const q = slerp([0, 0, 0, 1], [0.3, -0.2, 0.5, Math.sqrt(1 - 0.38)], 0.37);
  const v = lonLatToVec(12, 34);
  const back = unrotate(q, rotate(q, v));
  assert.ok(kmBetween(v, back) < 1e-6);
});

test('fillRotations matches plateRotation for every plate, and flags ages a plate does not reach', () => {
  // two plates: one defined to 100 Ma with three keyframes, one defined only today
  const half = Math.SQRT1_2;
  const rows = [[0, 0, 0, 0, 1], [50, 0, 0, half, half], [100, 0, 0, 1, 0], [0, 0, 0, 0, 1]];
  const meta = { ids: [101, 202], offset: [0, 3], count: [3, 1], reaches: [100, 0] };
  const kf = loadMotion(meta, new Float32Array(rows.flat()));
  const out = new Float32Array(8);
  for (const age of [0, 10, 25, 50, 75, 100]) {
    fillRotations(kf, age, out);
    const q = plateRotation(kf, 101, age);
    for (let k = 0; k < 4; k += 1) assert.ok(Math.abs(out[k] - q[k]) < 1e-6);
    assert.equal(out[7] > 1.5, age > 0);
  }
  fillRotations(kf, 25, out);
  const [lon] = vecToLonLat(rotate([out[0], out[1], out[2], out[3]], lonLatToVec(0, 0)));
  assert.ok(Math.abs(lon - 45) < 1e-4, 'a quarter of the way through a half turn about the pole');
  assert.equal(plateRotation(kf, 202, 5), null);
});

test('the bundle places cities on the plates pyGPlates does, and moves them the same way', { skip }, () => {
  const read = (name) => fs.readFileSync(path.join(bundle, name));
  const kf = loadMotion(JSON.parse(read('motion.json')), bundleBytes(path.join(bundle, 'motion.bin')));
  const meshBytes = bundleBytes(path.join(bundle, 'mesh.bin'));
  const mesh = loadMesh(JSON.parse(read('mesh.json')), new Uint8Array(meshBytes).buffer);
  const fixture = JSON.parse(fs.readFileSync(path.join(here, 'fixtures', 'cities_pygplates.json'), 'utf8'));
  const today = fillRotations(kf, 0, new Float32Array(kf.ids.length * 4));
  let samePlate = 0;
  let worst = { km: 0 };
  let compared = 0;
  for (const c of fixture.cases) {
    const hit = findCrust(mesh, today, 0, lonLatToVec(c.lon, c.lat));
    assert.ok(hit, `${c.name} should sit on some crust today`);
    assert.ok(kmBetween(hit.present, lonLatToVec(c.lon, c.lat)) < 0.5, 'a pin keeps its own position, not a mesh corner');
    if (kf.ids[hit.plate] !== c.plate) continue;      // near a boundary the grown outlines overlap
    samePlate += 1;
    for (const [age, [lon, lat]] of Object.entries(c.at)) {
      const q = plateRotation(kf, c.plate, Number(age));
      assert.ok(q, `${c.name} has a rotation at ${age}`);
      const km = kmBetween(rotate(q, lonLatToVec(c.lon, c.lat)), lonLatToVec(lon, lat));
      compared += 1;
      if (km > worst.km) worst = { km, name: c.name, age };
    }
  }
  assert.ok(samePlate / fixture.cases.length > 0.98, `only ${samePlate} of ${fixture.cases.length} cities landed on the plate pyGPlates gives`);
  assert.ok(compared > 1000, `compared ${compared} city-ages`);
  assert.ok(worst.km < 10, `worst case ${worst.name} at ${worst.age} Ma is ${worst.km.toFixed(2)} km from pyGPlates`);
  console.log(`    ${samePlate}/${fixture.cases.length} cities on the same plate; ${compared} city-ages compared; worst ${worst.km.toFixed(3)} km (${worst.name}, ${worst.age} Ma)`);
});

test('a tap in the past finds the crust drawn there', { skip }, () => {
  const read = (name) => fs.readFileSync(path.join(bundle, name));
  const kf = loadMotion(JSON.parse(read('motion.json')), bundleBytes(path.join(bundle, 'motion.bin')));
  const mesh = loadMesh(JSON.parse(read('mesh.json')), bundleBytes(path.join(bundle, 'mesh.bin')));
  const fixture = JSON.parse(fs.readFileSync(path.join(here, 'fixtures', 'cities_pygplates.json'), 'utf8'));
  const rot = fillRotations(kf, 150, new Float32Array(kf.ids.length * 4));
  // Where two plates overlap at that age the tap finds the one drawn on top, as the picture shows.
  const numberOf = new Map(kf.ids.map((id, i) => [id, i]));
  let same = 0;
  let above = 0;
  let tried = 0;
  for (const c of fixture.cases) {
    if (!c.at['150']) continue;
    tried += 1;
    const [lon, lat] = c.at['150'];
    const hit = findCrust(mesh, rot, 150, lonLatToVec(lon, lat));
    if (!hit) continue;
    if (kmBetween(hit.present, lonLatToVec(c.lon, c.lat)) < 25) same += 1;
    else if (hit.plate > numberOf.get(c.plate)) above += 1;
  }
  assert.ok(tried > 200);
  assert.ok(same / tried > 0.9, `${same} of ${tried} cities were found again by tapping where they sat 150 million years ago`);
  assert.ok((same + above) / tried > 0.99, `${tried - same - above} taps found neither the city nor a plate drawn above it`);
  console.log(`    ${same} of ${tried} found again; ${above} lay under an overlapping plate`);
});
