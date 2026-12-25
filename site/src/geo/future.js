// The four future scenarios: where each puts a place, any number of million years ahead.
//
// Davies, Green & Duarte (2018) move ten rigid blocks, whole continents, and store where each is
// 25 and 50 million years ahead and then every 50. In between a block turns steadily from one
// stored position to the next. pipeline/future.py reads their files and removes the small offset
// they have at the present, so every place starts where it is.
//
// Each scenario is drawn as published. Three are the same to 25 million years ahead; Novopangaea
// already moves Australia and Antarctica its own way.

import { lonLatToVec, rotate, slerp, unrotate, vecToLonLat } from './rotate.js';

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
  // Each block's ground, summed as vectors weighted by area: its middle, and how much of it there is.
  const middles = json.blocks.map(() => [0, 0, 0]);
  const cells = { width, height, grid };
  eachCell(cells, (b, x, y, z, area) => {
    middles[b][0] += area * x;
    middles[b][1] += area * y;
    middles[b][2] += area * z;
  });
  return {
    blocks: json.blocks,
    scenarios: json.scenarios.map((s) => ({ ...s, rotations: s.rotations.map((rows) => rows.map(unit)) })),
    grid, width, height, middles,
  };
}

// Calls back for every cell of the grid that rides a block: the block, the cell's middle as a unit
// vector, and the cell's share of area. The sines and cosines are worked out once per row and column.
function eachCell({ width, height, grid }, visit) {
  const cosLon = new Float64Array(width);
  const sinLon = new Float64Array(width);
  for (let x = 0; x < width; x += 1) {
    const lon = (((x + 0.5) / width) * 360 - 180) * Math.PI / 180;
    cosLon[x] = Math.cos(lon);
    sinLon[x] = Math.sin(lon);
  }
  for (let y = 0; y < height; y += 1) {
    const lat = (90 - ((y + 0.5) / height) * 180) * Math.PI / 180;
    const c = Math.cos(lat);
    const s = Math.sin(lat);
    for (let x = 0; x < width; x += 1) {
      const b = grid[y * width + x] - 1;
      if (b >= 0) visit(b, c * cosLon[x], c * sinLon[x], s, c);
    }
  }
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

// Every block's rotation `ahead` million years on, in the order of future.blocks.
export function turnsAhead(future, scenario, ahead) {
  const at = Math.min(ahead, scenario.ends);
  return future.blocks.map((_, b) => aheadRotation(scenario, b, at));
}

// The block whose ground lies under a spot of the globe once every block has been turned, and where
// that ground is today. Turning the spot back by each block's rotation and asking the grid is the
// same question the globe's shader asks for every pixel. Where two blocks overlap, the first wins.
export function blockUnder(future, turns, world) {
  for (let b = 0; b < turns.length; b += 1) {
    const present = unrotate(turns[b], world);
    const [lon, lat] = vecToLonLat(present);
    if (blockAt(future, lon, lat) === b) return { block: b, present };
  }
  return null;
}

// How much of the land a viewer has in front of them, 0 to 1. Each block counts by its area and by
// how squarely its middle faces the viewer; a block near the edge of the ball or round the back counts
// for nothing. A rough measure from ten points, enough to tell "the continents have gone round the
// back" from "there is land to look at". view: the point of the globe nearest the viewer.
const EDGE = 0.3;              // the cosine beyond which a block's middle is too near the edge to count
export function landInView(future, turns, view) {
  let facing = 0;
  let all = 0;
  turns.forEach((q, b) => {
    const m = future.middles[b];
    const v = rotate(q, m);
    const size = Math.hypot(m[0], m[1], m[2]);
    facing += Math.max(0, (v[0] * view[0] + v[1] * view[1] + v[2] * view[2]) - EDGE * size) / (1 - EDGE);
    all += size;
  });
  return all ? facing / all : 0;
}

// Where to look from to have the most land in front: [longitude, latitude], the best of a few
// hundred directions spread evenly over the globe, none too near a pole. Two of the scenarios
// gather the continents on the far side of the globe from where most of them are today.
const LOOKS = Array.from({ length: 400 }, (_, i) => {
  const z = 1 - (2 * i + 1) / 400;
  const lon = i * Math.PI * (3 - Math.sqrt(5));
  const r = Math.sqrt(1 - z * z);
  return [r * Math.cos(lon), r * Math.sin(lon), z];
}).filter((v) => Math.abs(v[2]) < Math.sin(55 * Math.PI / 180));
export function landView(future, turns) {
  const turned = turns.map((q, b) => rotate(q, future.middles[b]));
  const sizes = future.middles.map((m) => Math.hypot(m[0], m[1], m[2]));
  let best = LOOKS[0];
  let most = -1;
  for (const view of LOOKS) {
    let facing = 0;
    for (let b = 0; b < turned.length; b += 1) facing += Math.max(0, turned[b][0] * view[0] + turned[b][1] * view[1] + turned[b][2] * view[2] - EDGE * sizes[b]);
    if (facing > most) { most = facing; best = view; }
  }
  return vecToLonLat(best);
}

// One picture per block for the globe's shader: full where today's ground rides the block, empty
// elsewhere, and a little soft at the edge so a block's cut edge is drawn rounded, not in steps.
// Returns bytes, block after block, each `height` rows of `width` from the north pole and 180 west.
export function blockMasks(future) {
  const { width, height, grid } = future;
  const n = future.blocks.length;
  const out = new Uint8Array(width * height * n);
  const row = new Float32Array(width);
  const hard = new Float32Array(width * height);
  for (let b = 0; b < n; b += 1) {
    for (let i = 0; i < hard.length; i += 1) hard[i] = grid[i] === b + 1 ? 255 : 0;
    // a 1-2-1 blur each way; east-west it wraps round the globe
    for (let y = 0; y < height; y += 1) {
      const at = y * width;
      for (let x = 0; x < width; x += 1) row[x] = (hard[at + (x + width - 1) % width] + 2 * hard[at + x] + hard[at + (x + 1) % width]) / 4;
      hard.set(row, at);
    }
    const to = b * width * height;
    for (let y = 0; y < height; y += 1) {
      const up = Math.max(0, y - 1) * width;
      const down = Math.min(height - 1, y + 1) * width;
      for (let x = 0; x < width; x += 1) out[to + y * width + x] = Math.round((hard[up + x] + 2 * hard[y * width + x] + hard[down + x]) / 4);
    }
  }
  return out;
}

// A circle round each block that holds all its ground: its middle as a unit vector and the cosine of
// its reach, four numbers per block. The shader asks ten blocks about every pixel; this lets it drop
// most of them with one multiplication, before any lookup. The reach has two degrees to spare, for
// the softened edge of the block's picture.
export function blockCaps(future) {
  const out = new Float32Array(future.blocks.length * 4);
  const centers = future.middles.map((m) => {
    const n = Math.hypot(m[0], m[1], m[2]) || 1;
    return m.map((c) => c / n);
  });
  const least = centers.map(() => 1);
  eachCell(future, (b, x, y, z) => {
    const c = centers[b];
    const dot = x * c[0] + y * c[1] + z * c[2];
    if (dot < least[b]) least[b] = dot;
  });
  centers.forEach((c, b) => {
    const reach = Math.acos(Math.max(-1, Math.min(1, least[b]))) + 2 * Math.PI / 180;
    out.set([c[0], c[1], c[2], reach >= Math.PI ? -1 : Math.cos(reach)], b * 4);
  });
  return out;
}

// The direction of each block's pencil strokes: a unit vector fixed to the block, three numbers per
// block. Strokes run where the ground is at one distance from it, so they turn with the block; a
// block that has swung round shows it in its hatching. At each block's middle they run from the
// south-west to the north-east, the way a right hand shades.
export function strokeGrains(future) {
  const out = new Float32Array(future.blocks.length * 3);
  future.middles.forEach((m, b) => {
    const n = Math.hypot(m[0], m[1], m[2]) || 1;
    const [x, y, z] = m.map((c) => c / n);
    let east = [-y, x, 0];
    const e = Math.hypot(east[0], east[1]);
    east = e < 1e-6 ? [1, 0, 0] : east.map((c) => c / e);
    const north = [y * east[2] - z * east[1], z * east[0] - x * east[2], x * east[1] - y * east[0]];
    const g = [east[0] - north[0], east[1] - north[1], east[2] - north[2]];
    const len = Math.hypot(g[0], g[1], g[2]);
    out.set(g.map((c) => c / len), b * 3);
  });
  return out;
}
