import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { kmBetween, lonLatToVec, vecToLonLat } from '../src/geo/rotate.js';
import { aheadRotation, blockAt, loadFuture, placeAhead, scenarioOf } from '../src/geo/future.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const bundle = path.join(here, '../public/data/v1/future.json');
const skip = fs.existsSync(bundle) ? false : 'the data bundle is not built here';
const fixture = JSON.parse(fs.readFileSync(path.join(here, 'fixtures/future.json'), 'utf8'));
const results = JSON.parse(fs.readFileSync(path.join(here, '../../pipeline/results/future.json'), 'utf8'));
const load = () => loadFuture(JSON.parse(fs.readFileSync(bundle, 'utf8')));

test('two points a hair apart measure a hair apart', () => {
  const a = lonLatToVec(20, 10);
  const b = a.map((c) => c * (1 - 4.4e-7));           // the same direction, a rounding error short of length one
  assert.ok(kmBetween(a, b) < 0.001, `${kmBetween(a, b)} km`);
  assert.ok(Math.abs(kmBetween(lonLatToVec(0, 0), lonLatToVec(90, 0)) - 6371 * Math.PI / 2) < 0.001);
});

test('the pipeline matched pyGPlates, and found Novopangaea alone parting before the fork', () => {
  assert.ok(results.worst_difference_from_pygplates_km < 0.1, `${results.worst_difference_from_pygplates_km} km`);
  const at25 = (block) => results.apart_before_the_fork[block]['+25'];
  for (const block of ['North America', 'South America', 'Greenland', 'Western Eurasia', 'Eastern Eurasia', 'Africa']) {
    assert.equal(at25(block).novopangaea_from_the_other_three_km, 0, block);
  }
  assert.ok(at25('Australia').novopangaea_from_the_other_three_km > 1000);
  assert.ok(at25('East Antarctica').novopangaea_from_the_other_three_km > 1500);
  assert.ok(at25('West Antarctica').novopangaea_from_the_other_three_km > 1500);
  assert.ok(at25('Somalia and Madagascar').novopangaea_from_the_other_three_km < 50);
  for (const block of Object.keys(results.apart_before_the_fork)) assert.ok(at25(block).the_other_three_from_each_other_km <= 12, block);
});

test('the bundle puts places where the published files put them', { skip }, () => {
  const future = load();
  for (const c of fixture.cases) {
    const got = placeAhead(future, scenarioOf(future, c.scenario), c.lon, c.lat, c.ahead);
    assert.ok(got, `${c.place} rides a block`);
    assert.equal(future.blocks[blockAt(future, c.lon, c.lat)].id, c.block, c.place);
    const km = kmBetween(got, lonLatToVec(c.lonlat[0], c.lonlat[1]));
    assert.ok(km < 0.5, `${c.scenario}, ${c.place}, ${c.ahead} million years ahead: ${km} km off`);
  }
});

test('Florida meets West Africa only in Aurica, and only near its end', { skip }, () => {
  const future = load();
  const apart = (key, ahead) => {
    const s = scenarioOf(future, key);
    return kmBetween(placeAhead(future, s, -80.19, 25.76, ahead), placeAhead(future, s, -17.47, 14.72, ahead));
  };
  assert.ok(Math.abs(apart('aurica', 250) - 870) < 3, `${apart('aurica', 250)} km`);
  for (const s of future.scenarios) {
    for (const [ahead, km] of Object.entries(fixture.miami_to_dakar_km[s.name])) assert.ok(Math.abs(apart(s.key, Number(ahead)) - km) < 2, `${s.name} at ${ahead}`);
    for (let ahead = 0; ahead <= s.ends; ahead += 5) {
      if (!(s.key === 'aurica' && ahead > 200)) assert.ok(apart(s.key, ahead) > 2500, `${s.name}, ${ahead} million years ahead: ${apart(s.key, ahead)} km`);
    }
  }
});

test('a scenario starts from today, ends where its data ends, and open ocean rides nothing', { skip }, () => {
  const future = load();
  assert.deepEqual(future.scenarios.map((s) => [s.key, s.ends]), [['novopangaea', 200], ['pangaea-ultima', 250], ['aurica', 250], ['amasia', 200]]);
  assert.equal(future.blocks.length, 10);
  for (const s of future.scenarios) {
    const here0 = vecToLonLat(placeAhead(future, s, -98.49, 29.42, 0));
    assert.ok(Math.abs(here0[0] + 98.49) < 1e-6 && Math.abs(here0[1] - 29.42) < 1e-6, 'today, San Antonio is in San Antonio');
    assert.equal(aheadRotation(s, 0, s.ends + 1), null);
    assert.ok(aheadRotation(s, 0, s.ends));
  }
  for (const [name, lon, lat] of fixture.no_block) assert.equal(blockAt(future, lon, lat), -1, name);
  assert.equal(blockAt(future, -150, 5), -1, 'the middle of the Pacific');
  assert.equal(future.blocks[blockAt(future, 139.69, 35.69)].name, 'Eastern Eurasia', 'Tokyo rides with Asia');
});

test('Novopangaea moves Australia its own way from today; the other three agree to the fork', { skip }, () => {
  const future = load();
  const sydney = (key, ahead) => placeAhead(future, scenarioOf(future, key), 151.21, -33.87, ahead);
  for (const ahead of [5, 10, 25]) {
    assert.ok(kmBetween(sydney('aurica', ahead), sydney('amasia', ahead)) < 1);
    assert.ok(kmBetween(sydney('aurica', ahead), sydney('pangaea-ultima', ahead)) < 1);
  }
  assert.ok(kmBetween(sydney('aurica', 25), sydney('novopangaea', 25)) > 1000);
  assert.ok(kmBetween(sydney('aurica', 50), sydney('amasia', 50)) > 500, 'past the fork they part');
});
