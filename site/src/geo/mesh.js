// The plate mesh: every piece of crust in the model, in present-day positions, cut into triangles.
// The renderer draws it; this module also answers "which piece of crust is under this point?",
// which is how a tap or a city becomes a pin that rides its plate.

import { unrotate } from './rotate.js';

export function loadMesh(meta, buffer) {
  const n = meta.vertices;
  const bytes = buffer.buffer ?? buffer;
  const start = buffer.byteOffset ?? 0;
  const position = new Int16Array(bytes, start, n * 3);
  const plate = new Uint16Array(bytes, start + n * 6, n);
  const until = new Uint16Array(bytes, start + n * 8, n);
  const since = new Uint16Array(bytes, start + n * 10, n);
  const index = new Uint32Array(bytes, start + meta.index_offset, meta.triangles * 3);
  // A cap around each plate (center and the cosine of its angular radius) lets a search skip most plates.
  const caps = new Float64Array(meta.plates * 4);
  for (let p = 0; p < meta.plates; p += 1) {
    const [first, count] = meta.plate_triangles[p];
    let x = 0, y = 0, z = 0;
    for (let k = first * 3; k < (first + count) * 3; k += 1) {
      const v = index[k] * 3;
      x += position[v]; y += position[v + 1]; z += position[v + 2];
    }
    const len = Math.hypot(x, y, z) || 1;
    x /= len; y /= len; z /= len;
    let cosMin = 1;
    for (let k = first * 3; k < (first + count) * 3; k += 1) {
      const v = index[k] * 3;
      const d = (position[v] * x + position[v + 1] * y + position[v + 2] * z) / Math.hypot(position[v], position[v + 1], position[v + 2]);
      if (d < cosMin) cosMin = d;
    }
    caps.set([x, y, z, cosMin - 1e-6], p * 4);
  }
  return { meta, position, plate, until, since, index, caps, ageScale: meta.age_scale };
}

// The piece of crust under a point of the globe at a given age.
//   world      unit vector of the point as the globe shows it at that age
//   rotations  x, y, z, w per plate number, from fillRotations at the same age
// Returns { plate, present, until, since } with the point's present-day unit vector, or null where
// no crust that still exists today was there. Where pieces overlap, the one drawn last wins, to
// match the picture. Pass `only`, a plate number, to look on that plate alone.
export function findCrust(mesh, rotations, age, world, only = -1) {
  const { position: P, index: I, caps, until, since, ageScale } = mesh;
  const scaled = age * ageScale;
  let best = null;
  for (let p = mesh.meta.plates - 1; p >= 0 && !best; p -= 1) {
    const o = p * 4;
    if (only >= 0 && p !== only) continue;
    if (rotations[o + 3] > 1.5) continue;
    const local = unrotate([rotations[o], rotations[o + 1], rotations[o + 2], rotations[o + 3]], world);
    const [lx, ly, lz] = local;
    if (lx * caps[o] + ly * caps[o + 1] + lz * caps[o + 2] < caps[o + 3]) continue;
    const [first, count] = mesh.meta.plate_triangles[p];
    for (let t = first + count - 1; t >= first; t -= 1) {
      const ia = I[t * 3];
      if (scaled > until[ia] + 1e-6 || scaled < since[ia] - 1e-6) continue;
      const a = ia * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3;
      const ax = P[a], ay = P[a + 1], az = P[a + 2];
      if (ax * lx + ay * ly + az * lz <= 0) continue;
      const bx = P[b], by = P[b + 1], bz = P[b + 2];
      const cx = P[c], cy = P[c + 1], cz = P[c + 2];
      // a triangle with no area contains nothing (and would otherwise pass the edge tests below)
      if (ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx) <= 0) continue;
      // inside when the point is on the inner side of all three edges (triangles run counter-clockwise)
      if (lx * (ay * bz - az * by) + ly * (az * bx - ax * bz) + lz * (ax * by - ay * bx) < 0) continue;
      if (lx * (by * cz - bz * cy) + ly * (bz * cx - bx * cz) + lz * (bx * cy - by * cx) < 0) continue;
      if (lx * (cy * az - cz * ay) + ly * (cz * ax - cx * az) + lz * (cx * ay - cy * ax) < 0) continue;
      best = { plate: p, present: local, until: until[ia] / ageScale, since: since[ia] / ageScale };
      break;
    }
  }
  return best;
}
