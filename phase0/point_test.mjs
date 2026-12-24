// Phase 0 gate: does the site's own maths match pyGPlates?
//
// The spec's point test: 500 places at 20 ages, reconstructed by the site's code and by
// pyGPlates. Any pair more than 10 km apart fails. This also runs the same places halfway
// between stored steps, where the site has to blend, and once more in 32-bit arithmetic.
//
// Usage: node point_test.mjs [model]      (run export_rotations.py first)

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadKeyframes, loadTable, reconstruct, reconstructKeyed } from './site/rotate.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const model = process.argv[2] || 'cao2024';
const dataDir = process.env.DRIFTING_PLATES_DATA || path.join(here, 'data');
const dir = path.join(dataDir, 'build', model);
const LIMIT_KM = 10;
const R = 6371;

const meta = JSON.parse(fs.readFileSync(path.join(dir, 'rotations.json'), 'utf8'));
const table = loadTable(meta, fs.readFileSync(path.join(dir, 'rotations.bin')));
const { places, cases, whole_ages: wholeAges, odd_ages: oddAges = [] } = JSON.parse(fs.readFileSync(path.join(dir, 'cases.json'), 'utf8'));
const hasKeys = fs.existsSync(path.join(dir, 'keyframes.bin'));
const keys = hasKeys ? loadKeyframes(JSON.parse(fs.readFileSync(path.join(dir, 'keyframes.json'), 'utf8')),
  fs.readFileSync(path.join(dir, 'keyframes.bin'))) : null;
const hard = hasKeys ? JSON.parse(fs.readFileSync(path.join(dir, 'cases_hard.json'), 'utf8')).cases : [];

function km(lon1, lat1, lon2, lat2) {
  const d = Math.PI / 180;
  const a = Math.sin(((lat2 - lat1) * d) / 2) ** 2
    + Math.cos(lat1 * d) * Math.cos(lat2 * d) * Math.sin(((lon2 - lon1) * d) / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}

function summarise(errors) {
  const sorted = [...errors].sort((a, b) => a - b);
  const at = (p) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
  return { pairs: sorted.length, median_km: at(0.5), p99_km: at(0.99), max_km: sorted[sorted.length - 1] };
}

const groups = { stored_steps: [], between_steps: [], stored_steps_float32: [], between_steps_float32: [] };
const keyed = { keyframes_whole_ages: [], keyframes_half_ages: [], keyframes_odd_ages: [], keyframes_hard_cases: [] };
const oddSet = new Set(oddAges);
const uniformHard = [];
let noRotation = 0;
let worst = { km: -1 };
const wholeSet = new Set(wholeAges);
for (const [placeIndex, age, lon, lat] of cases) {
  const p = places[placeIndex];
  const kind = wholeSet.has(age) ? 'stored_steps' : 'between_steps';
  const [lon64, lat64] = reconstruct(table, p.plate, age, p.lon, p.lat);
  const [lon32, lat32] = reconstruct(table, p.plate, age, p.lon, p.lat, { float32: true });
  const e64 = km(lon64, lat64, lon, lat);
  groups[kind].push(e64);
  groups[`${kind}_float32`].push(km(lon32, lat32, lon, lat));
  if (e64 > worst.km) worst = { km: e64, place: p.name, plate: p.plate, age, site: [lon64, lat64], pygplates: [lon, lat] };
  if (keys) {
    const r = reconstructKeyed(keys, p.plate, age, p.lon, p.lat);
    if (r === null) noRotation += 1;
    else keyed[wholeSet.has(age) ? 'keyframes_whole_ages' : oddSet.has(age) ? 'keyframes_odd_ages' : 'keyframes_half_ages'].push(km(r[0], r[1], lon, lat));
  }
}
for (const c of hard) {
  const r = reconstructKeyed(keys, c.plate, c.age, c.lon, c.lat);
  if (r === null) noRotation += 1;
  else keyed.keyframes_hard_cases.push(km(r[0], r[1], c.pygplates[0], c.pygplates[1]));
  const u = reconstruct(table, c.plate, c.age, c.lon, c.lat);
  uniformHard.push(km(u[0], u[1], c.pygplates[0], c.pygplates[1]));
}

const result = {
  model,
  limit_km: LIMIT_KM,
  places: places.length,
  ages_tested: { whole: wholeAges.length, half: wholeAges.length, odd: oddAges.length },
  skipped_note: 'A place is not tested at ages before its crust exists.',
  ...Object.fromEntries(Object.entries(groups).map(([k, v]) => [k, summarise(v)])),
  worst_pair: worst,
};
result.one_rotation_per_myr_pass = Object.keys(groups).every((k) => result[k].max_km <= LIMIT_KM);
if (keys) {
  for (const [k, v] of Object.entries(keyed)) result[k] = summarise(v);
  result.one_rotation_per_myr_hard_cases = summarise(uniformHard);
  result.pairs_with_no_rotation_in_the_model = noRotation;
  // Every case has a pyGPlates answer, so a case the keyframes cannot place is missing data, not a skip.
  result.pass = noRotation === 0 && Object.keys(keyed).every((k) => result[k].max_km <= LIMIT_KM);
} else {
  result.pass = result.one_rotation_per_myr_pass;
}

const out = path.join(here, 'results', `point_test_${model}.json`);
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, `${JSON.stringify(result, null, 1)}\n`);
console.log(JSON.stringify(result, null, 1));
process.exit(result.pass ? 0 : 1);
