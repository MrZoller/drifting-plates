// Plates, their boundaries and how they move, for the plates view.
//
// The pipeline (pipeline/plates.py) asked pyGPlates, at every whole million years, which lines close
// which plate. It stored each boundary line once, on the body that carries it, and each stretch of a
// line that is a boundary with the ages it lasts for and the two plates it parts. This file reads
// that back: at any age, where every boundary lies, and each plate's outline, chained from the
// stretches that name it.
//
// The model changes its lines at whole ages, and means the list at age A to hold back to just after
// A - 1. So a stretch listed from age A is in force from just after A - 1.

import { plateRotation, rotate, slerp } from '../geo/rotate.js';

export const KIND = { ridge: 0, trenchLeft: 1, trenchRight: 2, trench: 3, fault: 4, other: 5 };
const NONE = 65535;
const TYPES = { f4: Float32Array, i2: Int16Array, u4: Uint32Array, u2: Uint16Array, u1: Uint8Array };
const RAD = Math.PI / 180;

export function loadPlates(meta, buffer, motion) {
  const bytes = buffer.buffer ?? buffer;
  const base = buffer.byteOffset ?? 0;
  const a = {};
  for (const [name, [type, offset, count]] of Object.entries(meta.arrays)) a[name] = new TYPES[type](bytes, base + offset, count);
  const stretches = a.stretch_line.length;
  return {
    ...a, motion, bodies: meta.bodies, stretches, linkDeg: meta.link_deg, tints: meta.tints, streakMyr: meta.streak_myr ?? 10,
    lines: new Array(a.line_count.length).fill(null),
  };
}

// A body's rotation at an age: [x, y, z, w]. Held at the ends of what is stored, as the pipeline's check reads it.
export function bodyRotation(plates, body, age) {
  const b = plates.bodies;
  if (b.count[body] === 0) {
    const p = plates.motion.plates.get(b.plate[body]);
    return p ? plateRotation(plates.motion, b.plate[body], Math.min(age, p.reaches_ma)) : [0, 0, 0, 1];
  }
  const d = plates.rows;
  const first = b.offset[body];
  let lo = 0;
  let hi = b.count[body] - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (d[(first + mid) * 5] <= age) lo = mid; else hi = mid - 1;
  }
  const o = (first + lo) * 5;
  const q = [d[o + 1], d[o + 2], d[o + 3], d[o + 4]];
  if (lo === b.count[body] - 1 || age <= d[o]) return q;
  return slerp(q, [d[o + 6], d[o + 7], d[o + 8], d[o + 9]], (age - d[o]) / (d[o + 5] - d[o]));
}

// A stored line's points on its own body, as unit vectors.
function linePoints(plates, i) {
  if (plates.lines[i]) return plates.lines[i];
  const n = plates.line_count[i];
  const out = new Float64Array(n * 3);
  for (let k = 0; k < n; k += 1) {
    const o = (plates.line_start[i] + k) * 2;
    const lon = plates.points[o] / 100 * RAD;
    const lat = plates.points[o + 1] / 100 * RAD;
    out[k * 3] = Math.cos(lat) * Math.cos(lon);
    out[k * 3 + 1] = Math.cos(lat) * Math.sin(lon);
    out[k * 3 + 2] = Math.sin(lat);
  }
  plates.lines[i] = out;
  return out;
}

// The point a share of the way along the arc from a to b, by angle.
function arcPoint(ax, ay, az, bx, by, bz, f) {
  const angle = Math.acos(Math.max(-1, Math.min(1, ax * bx + ay * by + az * bz)));
  if (angle < 1e-9) return [ax, ay, az];
  const ka = Math.sin((1 - f) * angle);
  const kb = Math.sin(f * angle);
  const x = ka * ax + kb * bx;
  const y = ka * ay + kb * by;
  const z = ka * az + kb * bz;
  const n = Math.hypot(x, y, z);
  return [x / n, y / n, z / n];
}

// The points of a line between two positions along it (in points, from 0 to n - 1), with long
// arcs filled in so that no step is longer than stepDeg.
function cut(line, from, to, stepDeg) {
  const n = line.length / 3;
  const at = (s) => {
    const i = Math.min(Math.floor(s), n - 2);
    return arcPoint(line[i * 3], line[i * 3 + 1], line[i * 3 + 2], line[i * 3 + 3], line[i * 3 + 4], line[i * 3 + 5], s - i);
  };
  const marks = [at(from)];
  for (let i = Math.floor(from) + 1; i < Math.ceil(to); i += 1) marks.push([line[i * 3], line[i * 3 + 1], line[i * 3 + 2]]);
  marks.push(at(to));
  const out = [marks[0]];
  for (let k = 1; k < marks.length; k += 1) {
    const a = marks[k - 1];
    const b = marks[k];
    const angle = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))) / RAD;
    const steps = Math.max(1, Math.ceil(angle / stepDeg));
    for (let s = 1; s <= steps; s += 1) out.push(s === steps ? b : arcPoint(a[0], a[1], a[2], b[0], b[1], b[2], s / steps));
  }
  return out;
}

// Every boundary stretch in force at an age: { stretch, kind, plates: [a, b], points }, where
// points are unit vectors on the globe as it stands at that age, in the line's own direction.
export function stretchesAt(plates, age, stepDeg = 1.5) {
  const out = [];
  const rotations = new Map();
  for (let j = 0; j < plates.stretches; j += 1) {
    const born = plates.stretch_ages[j * 2];
    if (plates.stretch_ages[j * 2 + 1] < age || !(born - 1 < age || born === 0)) continue;
    const first = plates.stretch_key[j];
    const last = plates.stretch_key[j + 1] - 1;
    let k = first;
    while (k < last && plates.keys[(k + 1) * 3] <= age) k += 1;
    let from = plates.keys[k * 3 + 1];
    let to = plates.keys[k * 3 + 2];
    if (k < last && age > plates.keys[k * 3]) {
      const t = (age - plates.keys[k * 3]) / (plates.keys[(k + 1) * 3] - plates.keys[k * 3]);
      from += (plates.keys[(k + 1) * 3 + 1] - from) * t;
      to += (plates.keys[(k + 1) * 3 + 2] - to) * t;
    }
    const i = plates.stretch_line[j];
    const line = linePoints(plates, i);
    const n = line.length / 3 - 1;
    const body = plates.line_body[i];
    if (!rotations.has(body)) rotations.set(body, bodyRotation(plates, body, age));
    const q = rotations.get(body);
    out.push({
      stretch: j, kind: plates.line_kind[i], plates: [plates.stretch_plates[j * 2], plates.stretch_plates[j * 2 + 1]].filter((p) => p !== NONE),
      points: cut(line, from / 65535 * n, to / 65535 * n, stepDeg).map((p) => rotate(q, p)),
    });
  }
  return out;
}

const chord = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

// Join stretches end to end into closed outlines, the same way pipeline/plates.py does.
function chain(pieces, linkDeg) {
  const left = pieces.slice();
  const rings = [];
  const far = 2 * Math.sin(linkDeg * RAD / 2);
  while (left.length) {
    const ring = left.shift().slice();
    while (left.length) {
      const end = ring[ring.length - 1];
      let best = -1;
      let gap = Infinity;
      for (let j = 0; j < left.length; j += 1) {
        const g = Math.min(chord(left[j][0], end), chord(left[j][left[j].length - 1], end));
        if (g < gap) { gap = g; best = j; }
      }
      if (gap > chord(ring[0], end) || gap > far) break;
      const p = left.splice(best, 1)[0];
      if (chord(p[0], end) <= chord(p[p.length - 1], end)) ring.push(...p); else for (let k = p.length - 1; k >= 0; k -= 1) ring.push(p[k]);
    }
    if (ring.length >= 3) rings.push(ring);
  }
  return rings;
}

// Each plate's outlines at an age, from the stretches that name it: [{ body, id, tint, rings }].
export function outlinesAt(plates, stretches) {
  const mine = new Map();
  for (const s of stretches) {
    for (const body of s.plates) {
      if (!mine.has(body)) mine.set(body, []);
      mine.get(body).push(s.points);
    }
  }
  return [...mine].map(([body, pieces]) => ({
    body, id: plates.bodies.plate[body], tint: plates.bodies.tint[body], rings: chain(pieces, plates.linkDeg),
  }));
}

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// A spot taken to lie outside an outline: opposite the middle of its points. pyGPlates uses the
// same rule, so a plate that covers more than half the globe reads the same way in both.
export function outsideOf(ring) {
  let x = 0;
  let y = 0;
  let z = 0;
  for (const p of ring) { x += p[0]; y += p[1]; z += p[2]; }
  const n = Math.hypot(x, y, z) || 1;
  return [-x / n, -y / n, -z / n];
}

// Does the arc from a to b (under half a turn) cross the outline an odd number of times?
function oddCrossings(ring, a, b) {
  const n = cross(a, b);
  const mid = [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  let odd = false;
  let p = ring[ring.length - 1];
  let side = dot(n, p);
  for (const q of ring) {
    const next = dot(n, q);
    if ((side > 0) !== (next > 0)) {
      const m = cross(p, q);
      if ((dot(m, a) > 0) !== (dot(m, b) > 0)) {
        const x = cross(n, m);
        // the two great circles meet at x and opposite it; only the meeting on both arcs counts
        if ((dot(x, mid) > 0) === (dot(x, [p[0] + q[0], p[1] + q[1], p[2] + q[2]]) > 0)) odd = !odd;
      }
    }
    p = q;
    side = next;
  }
  return odd;
}

// Is the spot v inside the outline? outside: from outsideOf(ring).
export function inRing(ring, outside, v) {
  const mid = [outside[0] + v[0], outside[1] + v[1], outside[2] + v[2]];
  const n = Math.hypot(mid[0], mid[1], mid[2]);
  if (n < 1e-6) return true;                // the spot is opposite the outside spot: the middle of the outline's own points
  const m = [mid[0] / n, mid[1] / n, mid[2] / n];
  return oddCrossings(ring, outside, m) !== oddCrossings(ring, m, v);
}

// Spots spread evenly over a sphere. Each plate carries its own copy of them, so the marks ride with it.
const SPOT_COUNT = 380;
const SPOTS = Array.from({ length: SPOT_COUNT }, (_, i) => {
  const z = 1 - (2 * i + 1) / SPOT_COUNT;
  const r = Math.sqrt(1 - z * z);
  const turn = i * Math.PI * (3 - Math.sqrt(5));
  return [r * Math.cos(turn), r * Math.sin(turn), z];
});

// One streak per spot that lies on a plate: the path that spot took over the `myr` million years
// before `age`, oldest end first. A plate too small to hold a spot gets one at its middle.
// inside(i, v): is the spot v on the i-th plate of outlines? Left out, the outlines themselves are
// asked, which is exact and slow; the page passes a lookup in the picture it has already drawn.
export function streaksAt(plates, outlines, age, { myr = plates.streakMyr, steps = 4, inside = null } = {}) {
  const out = [];
  outlines.forEach((plate, i) => {
    const now = bodyRotation(plates, plate.body, age);
    const undo = [-now[0], -now[1], -now[2], now[3]];
    const before = [];
    for (let s = steps; s >= 1; s -= 1) before.push(bodyRotation(plates, plate.body, age + myr * s / steps));
    // each outline's reach, as seen from the plate itself, so that a spot is only turned once it may lie inside
    const rings = plate.rings.map((ring) => {
      const outside = outsideOf(ring);
      let reach = 1;
      for (const p of ring) reach = Math.min(reach, -dot(outside, p));
      return { ring, outside, reach, middle: rotate(undo, [-outside[0], -outside[1], -outside[2]]) };
    });
    const holds = inside ? (v) => inside(i, v) : (v) => rings.some((r) => inRing(r.ring, r.outside, v));
    let found = 0;
    const add = (spot, v) => {
      out.push([...before.map((q) => rotate(q, spot)), v]);
      found += 1;
    };
    for (const spot of SPOTS) {
      if (!rings.some((r) => dot(r.middle, spot) >= r.reach - 1e-9)) continue;
      const v = rotate(now, spot);
      if (holds(v)) add(spot, v);
    }
    if (!found) {
      const v = rotate(now, rings[0].middle);
      if (holds(v)) add(rings[0].middle, v);
    }
  });
  return out;
}

// Where the spot v, riding on a body, was `myr` million years before `age`, and steps on the way:
// the path a streak is drawn along, oldest first. Stops short where the body's rotations run out.
export function travel(plates, body, age, v, myr, steps = 4) {
  const q = bodyRotation(plates, body, age);
  const home = rotate([-q[0], -q[1], -q[2], q[3]], v);
  const out = [];
  for (let s = steps; s >= 1; s -= 1) out.push(rotate(bodyRotation(plates, body, age + myr * s / steps), home));
  out.push(v);
  return out;
}
