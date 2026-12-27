// The accuracy checks, run with the site's own code on the data bundle the site ships.
//
// Nothing here knows pyGPlates. A place is put on its crust, and moved through time, by the same
// functions the page calls for a visitor's pin (src/pin.js). The answers to compare with come from
// outside: pyGPlates for the point test, a list of textbook facts for the known events.
//
// Used by run.mjs, which the data build calls as its last step, and by tests/accuracy.test.js.

import fs from 'node:fs';
import path from 'node:path';
import { kmBetween, loadMotion, lonLatToVec, plateRotation, rotate, vecToLonLat } from '../src/geo/rotate.js';
import { loadMesh } from '../src/geo/mesh.js';
import { loadFrame } from '../src/geo/frame.js';
import { cmAYear, kmSince, travelOf } from '../src/travel.js';
import { crustToday, makePin, pinPosition } from '../src/pin.js';
import { bundleBytes } from './bundle.mjs';

export const LIMIT_KM = 10;          // the spec's rule: no pair may differ by more
export const SAME_PLATE = 0.98;      // of the places, the share the site must put on the plate pyGPlates does

export function loadBundle(dir) {
  const bytes = (name) => bundleBytes(path.join(dir, name));
  const json = (name) => JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8'));
  const motion = loadMotion(json('motion.json'), bytes('motion.bin'));
  const mesh = loadMesh(json('mesh.json'), bytes('mesh.bin'));
  return { motion, mesh, frame: loadFrame(json('frame.json')), manifest: json('manifest.json') };
}

// A place as the page would pin it: found on the mesh as drawn today, then followed on its plate.
export function pinAt({ mesh, motion }, lon, lat) {
  const crust = crustToday(mesh, motion, lonLatToVec(lon, lat));
  return crust ? makePin(motion, crust) : null;
}

function summary(rows) {
  const km = rows.map((r) => r.km).sort((a, b) => a - b);
  const at = (p) => (km.length ? km[Math.min(km.length - 1, Math.floor(p * km.length))] : 0);
  const worst = rows.reduce((w, r) => (r.km > w.km ? r : w), { km: 0 });
  const round = (v) => Math.round(v * 1000) / 1000;
  return { pairs: rows.length, median_km: round(at(0.5)), p99_km: round(at(0.99)), worst_km: round(worst.km), worst: worst.what ?? null };
}

// The point test. reference: { places, whole_ages, half_ages, odd_ages, cases: [[place, age, lon, lat]], hard: [{ plate, age, lon, lat, pygplates }] }
//
// Each place is pinned by the site. Where the site puts it on the plate pyGPlates does, every age is
// compared, and none may be more than the limit apart. A place the site puts on a neighboring plate
// is counted, not compared: it lies where two outlines meet, and the two answers are about different crust.
// A place the site finds no ground for at all is neither: it is a miss.
// pin: how a place is pinned. It is the page's own way unless a test of this check says otherwise.
export function pointTest(bundle, reference, limit = LIMIT_KM, pin = pinAt) {
  const { motion } = bundle;
  const kinds = new Map([...reference.whole_ages.map((a) => [a, 'whole']), ...reference.half_ages.map((a) => [a, 'half']), ...reference.odd_ages.map((a) => [a, 'beside a change of course'])]);
  const pins = reference.places.map((p) => pin(bundle, p.lon, p.lat));
  const same = reference.places.map((p, i) => Boolean(pins[i]) && pins[i].plateId === p.plate);
  const rows = { whole: [], half: [], 'beside a change of course': [] };
  const unanswered = reference.places.filter((_, i) => !pins[i]).map((p) => `${p.name}: the globe has no ground there today`);
  for (const [index, age, lon, lat] of reference.cases) {
    if (!same[index]) continue;
    const place = reference.places[index];
    const what = `${place.name} at ${age} Ma`;
    const there = pinPosition(motion, pins[index], age);
    if (!there) { unanswered.push(what); continue; }
    rows[kinds.get(age)].push({ km: kmBetween(there, lonLatToVec(lon, lat)), what });
  }
  // the hardest plate-moments name their plate, so they test the stored motion alone
  const hard = [];
  for (const c of reference.hard) {
    const what = `plate ${c.plate} at ${c.age} Ma`;
    const q = plateRotation(motion, c.plate, c.age);
    if (!q) { unanswered.push(what); continue; }
    hard.push({ km: kmBetween(rotate(q, lonLatToVec(c.lon, c.lat)), lonLatToVec(c.pygplates[0], c.pygplates[1])), what });
  }
  const sets = { whole_ages: summary(rows.whole), half_way_ages: summary(rows.half), ages_beside_a_change_of_course: summary(rows['beside a change of course']), hardest_plate_moments: summary(hard) };
  const worst = Math.max(...Object.values(sets).map((s) => s.worst_km));
  const onSamePlate = same.filter(Boolean).length;
  const elsewhere = reference.places.flatMap((p, i) => (same[i] || !pins[i] ? [] : [{ name: p.name, lon: p.lon, lat: p.lat, pygplates_plate: p.plate, site_plate: pins[i].plateId }]));
  return {
    limit_km: limit,
    places: reference.places.length,
    ages: kinds.size,
    pairs: Object.values(sets).reduce((n, s) => n + s.pairs, 0),
    worst_km: worst,
    sets,
    places_on_the_same_plate: onSamePlate,
    places_on_a_neighboring_plate: elsewhere,
    unanswered,
    passed: worst <= limit && unanswered.length === 0 && onSamePlate / reference.places.length >= SAME_PLATE
      && sets.hardest_plate_moments.pairs === reference.hard.length,
  };
}

// The known events. Each is a fact about where one place was, or how far apart two were.
export function knownEvents(bundle, { places, events }) {
  const { motion } = bundle;
  const pins = new Map(Object.entries(places).map(([name, [lon, lat]]) => [name, pinAt(bundle, lon, lat)]));
  const then = (name, age) => { const pin = pins.get(name); return pin ? pinPosition(motion, pin, age) : null; };
  const rows = events.map((e) => {
    const [[rule, bound]] = Object.entries(e.rule);
    if (e.between) {
      const [a, b] = e.between;
      const [pa, pb, ta, tb] = [then(a, e.age), then(b, e.age), then(a, 0), then(b, 0)];
      if (!pa || !pb) return { fact: e.fact, measure: `${a} to ${b}`, holds: false, why: 'the globe has no ground for one of them at that age' };
      const km = kmBetween(pa, pb);
      const today = kmBetween(ta, tb);
      const holds = rule === 'at_most_of_today' ? km <= bound * today : rule === 'at_least_of_today' ? km >= bound * today : false;
      return { fact: e.fact, measure: `${a} to ${b}`, value: Math.round(km), unit: 'km', today_km: Math.round(today), rule: e.rule, holds };
    }
    const p = then(e.latitude_of, e.age);
    if (!p) return { fact: e.fact, measure: `${e.latitude_of} latitude`, holds: false, why: 'the globe has no ground for it at that age' };
    const lat = vecToLonLat(p)[1];
    const holds = rule === 'south_of' ? lat < bound : rule === 'within_of_equator' ? Math.abs(lat) < bound : false;
    return { fact: e.fact, measure: `${e.latitude_of} latitude`, value: Math.round(lat * 10) / 10, unit: 'degrees', rule: e.rule, holds };
  });
  return { events: rows, held: rows.filter((r) => r.holds).length, passed: rows.every((r) => r.holds) };
}

// Where the site puts a list of places at a list of ages, for the comparison with an outside service.
export function positions(bundle, places, ages) {
  return places.map(([name, lon, lat]) => {
    const pin = pinAt(bundle, lon, lat);
    return { name, lon, lat, at: Object.fromEntries(ages.map((age) => { const p = pin && pinPosition(bundle.motion, pin, age); return [age, p ? vecToLonLat(p).map((v) => Math.round(v * 1e5) / 1e5) : null]; })) };
  });
}

// The travel test. reference: { travel: { places: [{ place, km: [[age, km]], cm: [[age, cm]] }] } }, where
// `place` is a place's number in reference.places, and the numbers are pyGPlates' own, worked out from the
// mantle-frame model's rotation file directly: its path is measured there, with no use of the table the
// site carries. Here the same places are pinned by the site and measured the way the card measures them:
// the site's stored motion, turned into the mantle frame by that table (src/travel.js).
// A distance may differ by TRAVEL_KM or by TRAVEL_SHARE of itself, whichever is more; a speed by TRAVEL_CM.
export const TRAVEL_KM = 10;
export const TRAVEL_SHARE = 0.005;
export const TRAVEL_CM = 0.1;

export function travelTest(bundle, reference, pin = pinAt) {
  const { motion, frame } = bundle;
  const far = [];
  const fast = [];
  const unanswered = [];
  let places = 0;
  for (const row of reference.travel.places) {
    const place = reference.places[row.place];
    const pinned = pin(bundle, place.lon, place.lat);
    if (!pinned || pinned.plateId !== place.plate) continue;        // on a neighboring plate: other crust, as in the point test
    const travel = travelOf(motion, frame, pinned);
    if (!travel) { unanswered.push(`${place.name}: the site measures no travel for it`); continue; }
    places += 1;
    for (const [age, km] of row.km) {
      if (age > travel.reach) { unanswered.push(`${place.name}: no distance at ${age} Ma`); continue; }
      const got = kmSince(travel, age);
      far.push({ what: `${place.name}, since ${age} Ma`, km: Math.abs(got - km), share: km > 0 ? Math.abs(got - km) / km : 0, pygplates: km, site: Math.round(got * 10) / 10 });
    }
    for (const [age, cm] of row.cm) {
      const got = cmAYear(travel, age);
      if (got === null) { unanswered.push(`${place.name}: no speed at ${age} Ma`); continue; }
      fast.push({ what: `${place.name} at ${age} Ma`, cm: Math.abs(got - cm), pygplates: cm, site: Math.round(got * 100) / 100 });
    }
  }
  const worstFar = far.reduce((w, r) => (r.km > w.km ? r : w), { km: 0 });
  const worstShare = far.reduce((w, r) => (r.share > w.share ? r : w), { share: 0 });
  const worstFast = fast.reduce((w, r) => (r.cm > w.cm ? r : w), { cm: 0 });
  const over = far.filter((r) => r.km > TRAVEL_KM && r.share > TRAVEL_SHARE).length + fast.filter((r) => r.cm > TRAVEL_CM).length;
  const round = (v, to) => Math.round(v * to) / to;
  return {
    places, distances: far.length, speeds: fast.length,
    limit: { km: TRAVEL_KM, or_share_of_the_distance: TRAVEL_SHARE, cm_a_year: TRAVEL_CM },
    worst_distance: { ...worstFar, km: round(worstFar.km, 100), share: round(worstFar.share ?? 0, 100000) },
    worst_share_of_a_distance: { ...worstShare, km: round(worstShare.km ?? 0, 100), share: round(worstShare.share, 100000) },
    worst_speed: { ...worstFast, cm: round(worstFast.cm, 1000) },
    fastest_cm_a_year: round(Math.max(0, ...fast.map((r) => r.site)), 10),
    over_the_limit: over, unanswered,
    passed: places > 0 && far.length > 0 && fast.length > 0 && over === 0 && unanswered.length === 0,
  };
}
