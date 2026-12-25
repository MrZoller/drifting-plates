import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { kmBetween, lonLatToVec, rotate, vecToLonLat } from '../src/geo/rotate.js';
import { aheadRotation, blockAt, blockCaps, blockMasks, blockUnder, landInView, landView, loadFuture, placeAhead, scenarioOf, strokeGrains, turnsAhead } from '../src/geo/future.js';
import { FORK, FUTURE, NEAR_FUTURE, SCENARIOS, SHARED, aheadLimit, branchOffset } from '../src/scenarios.js';
import { readoutAhead } from '../src/readout.js';
import { SPAN, ageToTrack, ageWords, snapAge, trackToAge } from '../src/time.js';
import { linesAhead, loadFutureLines, unpackLine } from '../src/globe/future-lines.js';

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

test('the page names the scenarios the bundle holds, each as long as its data runs', { skip }, () => {
  const future = load();
  assert.deepEqual(SCENARIOS.map((s) => [s.key, s.name, s.ends]), future.scenarios.map((s) => [s.key, s.name, s.ends]));
  assert.equal(Math.max(...SCENARIOS.map((s) => s.ends)), FUTURE);
  assert.equal(aheadLimit(null), FORK);
  assert.equal(aheadLimit('amasia'), 200);
});

test('the path shown before a scenario is picked is the one three scenarios share', { skip }, () => {
  const future = load();
  const shared = scenarioOf(future, SHARED);
  let worst = 0;
  // all the ground of every block, not only its middle: a block that turns about its own middle moves its edges
  for (const key of ['aurica', 'amasia']) {
    for (const far of [5, 10, 15, 20, FORK]) {
      for (let y = 0; y < future.height; y += 4) {
        for (let x = 0; x < future.width; x += 4) {
          const b = future.grid[y * future.width + x] - 1;
          if (b < 0) continue;
          const at = lonLatToVec(((x + 0.5) / future.width) * 360 - 180, 90 - ((y + 0.5) / future.height) * 180);
          worst = Math.max(worst, kmBetween(rotate(aheadRotation(shared, b, far), at), rotate(aheadRotation(scenarioOf(future, key), b, far), at)));
        }
      }
    }
  }
  assert.ok(worst < 13, `the three agree within ${worst.toFixed(1)} km to the fork`);
  assert.ok(NEAR_FUTURE.note.includes(String(FORK)));
});

test('the ground under a spot of the future globe is found again by turning it back', { skip }, () => {
  const future = load();
  const aurica = scenarioOf(future, 'aurica');
  const turns = turnsAhead(future, aurica, 250);
  // Miami and Dakar, where Aurica has put them: each is found on its own block, at its own place today
  for (const [name, lon, lat, block] of [['Miami', -80.19, 25.76, 'North America'], ['Dakar', -17.47, 14.69, 'Africa']]) {
    const there = placeAhead(future, aurica, lon, lat, 250);
    const under = blockUnder(future, turns, there);
    assert.ok(under, `${name} is on a block`);
    // where two blocks overlap the first to answer wins, so the block is checked only when it is the place's own
    if (future.blocks[under.block].name === block) assert.ok(kmBetween(under.present, lonLatToVec(lon, lat)) < 1, `${name} turns back to itself`);
  }
  // a turn past a scenario's end is held at its end, not carried on
  assert.deepEqual(turnsAhead(future, scenarioOf(future, 'amasia'), 240), turnsAhead(future, scenarioOf(future, 'amasia'), 200));
  // open ocean today, far from any continent, is under no block
  assert.equal(blockUnder(future, turnsAhead(future, aurica, 0), lonLatToVec(-140, -30)), null);
});

test('there is a view with the most land in it, and two scenarios take it to the far side of the globe', { skip }, () => {
  const future = load();
  // from over the Americas there is land to look at today; from over the middle of the Pacific there is next to none
  const now = turnsAhead(future, scenarioOf(future, 'aurica'), 0);
  assert.ok(landInView(future, now, lonLatToVec(-95, 22)) > 0.15);
  assert.ok(landInView(future, now, lonLatToVec(-150, -20)) < 0.05);
  const today = lonLatToVec(...landView(future, now));
  const moved = {};
  for (const s of future.scenarios) {
    const turns = turnsAhead(future, s, s.ends);
    const [lon, lat] = landView(future, turns);
    const best = landInView(future, turns, lonLatToVec(lon, lat));
    assert.ok(Math.abs(lat) <= 55, 'the view stays clear of the poles');
    assert.ok(best > 0.4, `${s.name}: ${best.toFixed(2)} of the land is in the best view`);
    // no other view tried here shows more
    for (const other of [[-95, 22], [15, 40], [-150, -20], [100, 30], [180, 0]]) {
      assert.ok(landInView(future, turns, lonLatToVec(...other)) <= best + 1e-9);
    }
    moved[s.key] = Math.round(kmBetween(today, lonLatToVec(lon, lat)) / 111.19);
  }
  // from over the Americas, as the site opens, Novopangaea's land ends up out of sight
  assert.ok(landInView(future, turnsAhead(future, scenarioOf(future, 'novopangaea'), 200), lonLatToVec(-95, 22)) < 0.12);
  assert.ok(Math.max(...Object.values(moved)) > 90, `the best view moves, in degrees: ${JSON.stringify(moved)}`);
});

test("each block's picture covers its ground and no other's, and its strokes lie along its surface", { skip }, () => {
  const future = load();
  const masks = blockMasks(future);
  const cells = future.width * future.height;
  assert.equal(masks.length, cells * future.blocks.length);
  future.blocks.forEach((block, b) => {
    let inside = 0, outside = 0, mine = 0;
    for (let i = 0; i < cells; i += 1) {
      const full = masks[b * cells + i] > 127;
      if (future.grid[i] === b + 1) { mine += 1; inside += full ? 1 : 0; } else outside += full ? 1 : 0;
    }
    // the edge is softened by one cell, so a few cells at the rim fall either side of half
    assert.ok(inside / mine > 0.995 && outside / mine < 0.005, `${block.name}: ${inside} of ${mine} cells, ${outside} beyond`);
  });
  // every cell of a block lies inside the block's circle, and the circles are not the whole globe
  const caps = blockCaps(future);
  for (let y = 0; y < future.height; y += 3) {
    for (let x = 0; x < future.width; x += 3) {
      const b = future.grid[y * future.width + x] - 1;
      if (b < 0) continue;
      const v = lonLatToVec(((x + 0.5) / future.width) * 360 - 180, 90 - ((y + 0.5) / future.height) * 180);
      assert.ok(v[0] * caps[b * 4] + v[1] * caps[b * 4 + 1] + v[2] * caps[b * 4 + 2] >= caps[b * 4 + 3], `${future.blocks[b].name} holds its own ground`);
    }
  }
  const share = future.blocks.map((_, b) => (1 - caps[b * 4 + 3]) / 2);
  assert.ok(share.reduce((a, c) => a + c, 0) / share.length < 0.2, `a circle covers ${(100 * share.reduce((a, c) => a + c, 0) / share.length).toFixed(0)}% of the globe on average`);
  const grains = strokeGrains(future);
  future.middles.forEach((m, b) => {
    const g = [...grains.slice(b * 3, b * 3 + 3)];
    assert.ok(Math.abs(Math.hypot(...g) - 1) < 1e-5);
    assert.ok(Math.abs(g[0] * m[0] + g[1] * m[1] + g[2] * m[2]) / Math.hypot(...m) < 1e-5, 'the grain lies in the surface at the block\'s middle');
  });
});

test('time ahead of today has its own words, and its own stretch of the timeline', () => {
  assert.equal(ageWords(-150), '150 million years ahead');
  assert.equal(ageWords(-2.5), '2.5 million years ahead');
  assert.equal(ageWords(-0.5), '500,000 years ahead');
  assert.equal(ageWords(0), 'Today');
  assert.equal(ageWords(66), '66 million years ago');
  assert.equal(snapAge(-0.02), 0);
  assert.equal(snapAge(-7.26), -7.3);
  assert.equal(snapAge(-149.6), -150);
  assert.equal(snapAge(-900), -FUTURE);
  // the past keeps its share of the track, and every time comes back from its place on it
  const past = 0.77;
  assert.equal(ageToTrack(SPAN, past), 0);
  assert.ok(Math.abs(ageToTrack(0, past) - past) < 1e-12);
  assert.equal(ageToTrack(-FUTURE, past), 1);
  for (const age of [900, 250, 66, 3, 0, -10, -FORK, -120, -FUTURE]) {
    assert.ok(Math.abs(trackToAge(ageToTrack(age, past), past) - age) < 1e-6, `${age} comes back`);
  }
});

test('the branches of the fork leave one line at the fork and end level, in the order the scenarios are listed', () => {
  for (const s of SCENARIOS) {
    assert.equal(branchOffset(s.key, 10), 0);
    assert.equal(branchOffset(s.key, FORK), 0);
  }
  const ends = SCENARIOS.map((s) => branchOffset(s.key, s.ends));
  assert.deepEqual([...ends].sort((a, b) => a - b), ends, 'top to bottom as listed');
  assert.ok(Math.abs(ends[0] + ends[3]) < 1e-9 && Math.abs(ends[1] + ends[2]) < 1e-9, 'the fan is even about the line');
  assert.equal(branchOffset(null, 100), 0);
});

test('a readout ahead of today says would, names the scenario, and owns up when no block carries the place', () => {
  const pin = { name: 'San Antonio', lat: 29.42 };
  const r = readoutAhead(pin, 250, 13.3, 'Aurica');
  assert.equal(r.main, '250 million years ahead, in the Aurica scenario, San Antonio would sit about 13° north of the equator, in the tropics.');
  assert.equal(r.note, 'That is 16° south of where it is today. A published scenario, not a forecast.');
  assert.match(readoutAhead(pin, 20, 30.1, null).main, /on the path three of the four scenarios share/);
  const none = readoutAhead({ name: 'Honolulu', lat: 21.3 }, 100, null, 'Amasia');
  assert.equal(none.main, 'The scenarios do not say where Honolulu goes.');
  assert.ok(none.missing);
});

test('a sketched line is read back from its steps, across the date line too, and comes and goes with its stretch of time', () => {
  // 179.5 E, then a step east across the date line to 179.5 W, then north
  assert.deepEqual(unpackLine([1795, 100, 10, 0, 0, 25], 0.1).map(([lon, lat]) => [Math.round(lon * 10) / 10, Math.round(lat * 10) / 10]),
    [[179.5, 10], [-179.5, 10], [-179.5, 12.5]]);
  const lines = loadFutureLines({
    unit_degrees: 0.1, kinds: ['ridge', 'trench'],
    scenarios: { one: [[0, 0, 25, [0, 0, 100, 0]], [1, 25, 50, [0, 100, 0, 100]], [0, 50, 100, [0, 0, 0, 300]]] },
  });
  assert.equal(lines.one.ends, 100);
  // a long step is filled in, so no two points are more than two degrees apart
  for (const line of lines.one.lines) {
    for (let i = 1; i < line.points.length; i += 1) assert.ok(kmBetween(line.points[i - 1], line.points[i]) <= 2.001 * 111.2);
    assert.ok(line.points.every((v) => Math.abs(Math.hypot(...v) - 1) < 1e-9));
  }
  const at = (ahead) => linesAhead(lines, 'one', ahead).map((l) => [l.kind, Math.round(l.alpha * 100) / 100]);
  assert.deepEqual(at(0), [[0, 1]], 'today: the first sketch, at full strength, with no fade from before today');
  assert.deepEqual(at(10), [[0, 1]]);
  assert.deepEqual(at(25), [[0, 0.5], [3, 0.5]], 'at the change one sketch gives way to the next; a trench has no side');
  assert.deepEqual(at(40), [[3, 1]]);
  assert.deepEqual(at(100), [[0, 1]], "at the scenario's end the last sketch still stands");
  assert.deepEqual(linesAhead(lines, 'none', 10), []);
});

test('the sketched ridges and trenches the site shows are the ones the files hold for that time', { skip }, () => {
  const json = JSON.parse(fs.readFileSync(path.join(here, '../public/data/v1/future-lines.json'), 'utf8'));
  const held = JSON.parse(fs.readFileSync(path.join(here, '../../pipeline/results/future-lines.json'), 'utf8')).scenarios;
  const lines = loadFutureLines(json);
  assert.deepEqual(Object.keys(lines).sort(), SCENARIOS.map((s) => s.key).sort());
  for (const s of SCENARIOS) {
    assert.equal(lines[s.key].ends, s.ends, `${s.name}'s sketches run as far as its motion does`);
    for (const [ahead, [ridges, trenches]] of Object.entries(held[s.key].ridges_and_trenches_standing)) {
      const t = Math.min(Number(ahead) + 0.001, s.ends - 0.001);
      const shown = linesAhead(lines, s.key, t).filter((l) => l.alpha >= 0.5);
      assert.deepEqual([shown.filter((l) => l.kind === 0).length, shown.filter((l) => l.kind === 3).length], [ridges, trenches], `${s.name}, ${ahead} million years ahead`);
      assert.ok(ridges + trenches > 0, `${s.name} has a sketch ${ahead} million years ahead`);
    }
    assert.ok(held[s.key].worst_km_from_published < 20, `${s.name}: stored lines keep within ${held[s.key].worst_km_from_published} km of the published ones`);
  }
});
