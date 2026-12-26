// The accuracy checks. The data build runs them in full as its last step (pipeline/check.py) and keeps
// a record in pipeline/results/accuracy.json. Here: the part that needs no pyGPlates runs again on the
// bundle, and the record itself is held to the spec's rules, so a build that missed cannot be merged quietly.

import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LIMIT_KM, knownEvents, loadBundle, pinAt, pointTest } from '../checks/accuracy.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const bundle = path.join(here, '..', 'public', 'data', 'v1');
const skip = fs.existsSync(path.join(bundle, 'motion.bin')) ? false : 'the data bundle is not built (python3 pipeline/build.py)';
const read = (...parts) => JSON.parse(fs.readFileSync(path.join(here, ...parts), 'utf8'));
const known = read('..', 'checks', 'known-events.json');
const record = read('..', '..', 'pipeline', 'results', 'accuracy.json');

test('the known events are twelve facts, each with a place the list names and a rule the check knows', () => {
  assert.equal(known.events.length, 12);
  for (const e of known.events) {
    assert.match(e.fact, / at \d+ Ma$/, e.fact);
    assert.ok(e.fact.endsWith(`${e.age} Ma`), `${e.fact}: the age in words is the age measured`);
    for (const name of e.between ?? [e.latitude_of]) assert.ok(known.places[name], `${e.fact}: ${name}`);
    assert.equal(Boolean(e.between), !e.latitude_of, 'about two places, or about one');
    const [[rule, bound]] = Object.entries(e.rule);
    assert.ok((e.between ? ['at_most_of_today', 'at_least_of_today'] : ['south_of', 'within_of_equator']).includes(rule), `${e.fact}: ${rule}`);
    assert.equal(typeof bound, 'number');
  }
});

test('all twelve known events hold on this globe, measured by the code that moves a visitor\'s pin', { skip }, () => {
  const result = knownEvents(loadBundle(bundle), known);
  for (const row of result.events) assert.ok(row.holds, `${row.fact}: ${row.measure} is ${row.value ?? row.why} ${row.unit ?? ''}`);
  assert.equal(result.held, 12);
  // and a fact the globe cannot show is a miss, not a pass: Dakar's ground is younger than Pangaea
  const missing = knownEvents(loadBundle(bundle), { places: { ...known.places, Dakar: [-17.47, 14.72] }, events: [{ fact: 'x at 250 Ma', age: 250, between: ['Miami', 'Dakar'], rule: { at_most_of_today: 0.25 } }] });
  assert.equal(missing.passed, false);
});

test('the point test fails a pair that is too far apart, a plate-moment the bundle cannot answer, and a place on the wrong plate', { skip }, () => {
  const b = loadBundle(bundle);
  const places = [{ name: 'San Antonio', lon: -98.49, lat: 29.42, plate: 101, appears: 600 }];
  const ages = { whole_ages: [100], half_ages: [], odd_ages: [] };
  const hard = [{ plate: 101, age: 100, lon: -98.49, lat: 29.42, pygplates: [-53.8401, 32.7377] }];      // the GPlates Web Service's own answer
  const good = pointTest(b, { ...ages, places, cases: [[0, 100, -53.8401, 32.7377]], hard });
  assert.ok(good.passed && good.worst_km < 1 && good.pairs === 2, JSON.stringify(good.sets));
  assert.equal(pointTest(b, { ...ages, places, cases: [[0, 100, -53.6, 32.7377]], hard }).passed, false, '22 km off');
  assert.equal(pointTest(b, { ...ages, places, cases: [[0, 100, -53.8401, 32.7377]], hard: [{ ...hard[0], plate: 999999 }] }).passed, false, 'no such plate');
  assert.equal(pointTest(b, { ...ages, places: [{ ...places[0], plate: 201 }], cases: [], hard }).passed, false, 'pinned on another plate');
  // A place the globe has no ground for is a miss in its own right, never one of the few allowed on a
  // neighboring plate. Here 60 good places hide one that cannot be pinned (a mesh with a hole in it would do this).
  const sixty = Array.from({ length: 60 }, () => places[0]);
  const holed = (bundle, lon, lat) => (lon === 0 && lat === 0 ? null : pinAt(bundle, lon, lat));
  const lost = pointTest(b, { ...ages, places: [...sixty, { name: 'nowhere', lon: 0, lat: 0, plate: 1, appears: 600 }], cases: [], hard }, LIMIT_KM, holed);
  assert.equal(lost.passed, false);
  assert.deepEqual(lost.unanswered, ['nowhere: the globe has no ground there today']);
  assert.deepEqual(lost.places_on_a_neighboring_plate, []);
});

test('the build\'s record of its accuracy checks shows every check that ran passing, to the spec\'s rules', () => {
  assert.equal(record.passed, true);
  assert.deepEqual(record.missed, []);
  const p = record.point_test;
  assert.equal(p.limit_km, LIMIT_KM);
  assert.equal(LIMIT_KM, 10, 'the spec: no pair more than 10 km apart');
  assert.equal(p.places, 500);
  assert.equal(p.ages, 60);
  assert.equal(p.sets.hardest_plate_moments.pairs, 300);
  assert.ok(p.sets.whole_ages.pairs > 5000 && p.sets.half_way_ages.pairs > 5000 && p.sets.ages_beside_a_change_of_course.pairs > 5000);
  for (const [name, set] of Object.entries(p.sets)) assert.ok(set.worst_km <= LIMIT_KM, `${name}: ${set.worst_km} km`);
  assert.deepEqual(p.unanswered, []);
  assert.ok(p.places_on_the_same_plate / p.places >= 0.98);
  for (const place of p.places_on_a_neighboring_plate) assert.ok(place.km_from_the_edge_of_its_plate <= p.edge_limit_km, `${place.name} is ${place.km_from_the_edge_of_its_plate} km from an edge`);
  assert.equal(p.passed, true);
  assert.equal(record.known_events.events.length, 12);
  assert.ok(record.known_events.events.every((e) => e.holds));
  // the two checks that need other tools may not have run on a given machine; if they ran, they passed
  const service = record.independent_check;
  if (service.ran) assert.ok(service.passed && service.worst_km <= LIMIT_KM && service.compared >= 50, `${service.worst_km} km over ${service.compared}`);
  // a city the service places and the site has lost is a miss by itself, not one pair fewer to compare
  if (service.ran) assert.ok(service.site_has_no_ground === 0 && service.rows.every((r) => !('site' in r)));
  const pictures = record.picture_test;
  if (pictures.ran) assert.ok(pictures.passed && pictures.views === 12);
});

test('the kept pictures are the twelve views the record names', () => {
  const kept = fs.readdirSync(path.join(here, '..', '..', 'pipeline', 'results', 'pictures')).filter((f) => f.endsWith('.webp')).map((f) => f.slice(0, -5)).sort();
  assert.equal(kept.length, 12);
  if (record.picture_test.ran) assert.deepEqual(record.picture_test.rows.map((r) => r.view).sort(), kept);
});

test('the record is of the bundle on this machine', { skip }, () => {
  const sha = (name) => crypto.createHash('sha256').update(fs.readFileSync(path.join(bundle, name))).digest('hex');
  assert.equal(record.bundle.motion_sha256, sha('motion.bin'), 'the motion data changed since the checks ran: python3 pipeline/check.py');
  assert.equal(record.bundle.mesh_sha256, sha('mesh.bin'), 'the plate mesh changed since the checks ran: python3 pipeline/check.py');
});
