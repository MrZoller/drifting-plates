// Which side of the globe each part of today's Earth was on, at each time a preview picture is made for.
//
// A link copied from Share gets a picture of the globe of about its time, turned to the side its place
// was on (host/preview.js). The host has no plate model to ask where that was, so the answer is worked
// out here, ahead of time, with the site's own model and the site's own code: today's globe is cut into
// cells `grid` degrees on a side, the ground at the middle of each is followed to each time, and the
// facing nearest to where it was is written down. A cell whose ground did not exist yet, or that no
// block carries in a scenario, gets "-".
//
// Prints one JSON object. mark/previews.py runs this and writes the result into host/previews.js.
// Usage: node site/mark/sides.mjs '{"grid":5,"facings":[-160,-70,20,110],"past":[0,20,…],"ahead":{"aurica":[25,50,…],…},"open":-70}'

import fs from 'node:fs';
import { loadMesh } from '../src/geo/mesh.js';
import { loadMotion, lonLatToVec, vecToLonLat } from '../src/geo/rotate.js';
import { loadFuture, placeAhead, scenarioOf } from '../src/geo/future.js';
import { crustToday, pinPosition } from '../src/pin.js';
import { SPAN } from '../src/time.js';
import { unpacked } from '../src/unpack.js';

const ask = JSON.parse(process.argv[2]);
const data = new URL('../public/data/v1/', import.meta.url);
const json = (name) => JSON.parse(fs.readFileSync(new URL(name, data), 'utf8'));
const bytes = async (name) => { const b = fs.readFileSync(new URL(name, data)); return unpacked(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };

const mesh = loadMesh(json('mesh.json'), await bytes('mesh.bin'));
const motion = loadMotion(json('motion.json'), await bytes('motion.bin'));
const future = loadFuture(json('future.json'));

const turned = (lon) => ((((lon + 180) % 360) + 360) % 360) - 180;
const sideOf = (lon) => ask.facings.reduce((best, f, i) => (Math.abs(turned(lon - f)) < Math.abs(turned(lon - ask.facings[best])) ? i : best), 0);

const rows = 180 / ask.grid;
const cols = 360 / ask.grid;
const cells = [];
for (let r = 0; r < rows; r += 1) {
  for (let c = 0; c < cols; c += 1) {
    const lat = 90 - (r + 0.5) * ask.grid;
    const lon = -180 + (c + 0.5) * ask.grid;
    const crust = crustToday(mesh, motion, lonLatToVec(lon, lat));
    cells.push({ lat, lon, weight: Math.cos(lat * Math.PI / 180),
      pin: crust && { present: crust.present, plateId: motion.ids[crust.plate], until: Math.min(crust.until, SPAN) } });
  }
}

// One time's line of the table, and the side most of the ground that has a side is on: the side a
// link that names no place and no view is shown from.
function line(where, open = null) {
  const seen = ask.facings.map(() => 0);
  const marks = cells.map((cell) => {
    const at = where(cell);
    if (!at) return '-';
    const side = sideOf(vecToLonLat(at)[0]);
    seen[side] += cell.weight;
    return String(side);
  });
  return { marks: marks.join(''), home: open ?? seen.indexOf(Math.max(...seen)) };
}

function part(steps, where, open = () => null) {
  const lines = steps.map((step) => line((cell) => where(cell, step), open(step)));
  return { steps, sides: lines.map((l) => l.marks).join(''), homes: lines.map((l) => l.home).join('') };
}

const out = {
  grid: ask.grid, facings: ask.facings,
  // today every cell has ground on every side alike, so today's own side is the one the site opens on
  past: part(ask.past, (cell, age) => cell.pin && pinPosition(motion, cell.pin, age), (age) => (age === 0 ? sideOf(ask.open) : null)),
  ahead: Object.fromEntries(Object.entries(ask.ahead).map(([key, steps]) => {
    const scenario = scenarioOf(future, key);
    return [key, part(steps, (cell, ahead) => placeAhead(future, scenario, cell.lon, cell.lat, ahead))];
  })),
};
process.stdout.write(JSON.stringify(out));
