// The four future scenarios: where each puts a place, any number of million years ahead.
//
// Davies, Green & Duarte (2018) move ten rigid blocks, whole continents, and store where each is
// 25 and 50 million years ahead and then every 50. In between a block turns steadily from one
// stored position to the next. pipeline/future.py reads their files and removes the small offset
// they have at the present, so every place starts where it is.
//
// Each scenario is drawn as published. Three are the same to 25 million years ahead; Novopangaea
// already moves Australia and Antarctica its own way.

import { lonLatToVec, rotate, slerp } from './rotate.js';

export function loadFuture(json) {
  const { width, height, runs } = json.grid;
  const grid = new Uint8Array(width * height);
  let at = 0;
  for (let i = 0; i < runs.length; i += 2) {
    grid.fill(runs[i], at, at + runs[i + 1]);
    at += runs[i + 1];
  }
  const unit = (q) => {
    const n = Math.hypot(q[0], q[1], q[2], q[3]);
    return q.map((c) => c / n);
  };
  return {
    blocks: json.blocks,
    scenarios: json.scenarios.map((s) => ({ ...s, rotations: s.rotations.map((rows) => rows.map(unit)) })),
    grid, width, height,
  };
}

export const scenarioOf = (future, key) => future.scenarios.find((s) => s.key === key) ?? null;

// Which block a spot of today's globe rides, as its place in future.blocks, or -1 for none. Open
// ocean rides nothing, and neither does an island more than 300 km from a continent's outline:
// the scenarios do not say where those go.
export function blockAt(future, lon, lat) {
  const x = Math.min(future.width - 1, Math.max(0, Math.floor((((lon + 180) % 360 + 360) % 360) / 360 * future.width)));
  const y = Math.min(future.height - 1, Math.max(0, Math.floor((90 - lat) / 180 * future.height)));
  return future.grid[y * future.width + x] - 1;
}

// A block's rotation `ahead` million years on: [x, y, z, w], or null past the scenario's end.
export function aheadRotation(scenario, block, ahead) {
  if (ahead > scenario.ends + 1e-9) return null;
  const times = scenario.ahead;
  const rows = scenario.rotations[block];
  if (ahead <= 0) return rows[0];
  let i = 0;
  while (i < times.length - 2 && times[i + 1] <= ahead) i += 1;
  return slerp(rows[i], rows[i + 1], Math.min(1, (ahead - times[i]) / (times[i + 1] - times[i])));
}

// Where a place of today is, `ahead` million years on, as a unit vector. null if it rides no block
// or the scenario has ended.
export function placeAhead(future, scenario, lon, lat, ahead) {
  const block = blockAt(future, lon, lat);
  if (block < 0) return null;
  const q = aheadRotation(scenario, block, ahead);
  return q ? rotate(q, lonLatToVec(lon, lat)) : null;
}
