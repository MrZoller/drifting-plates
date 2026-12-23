// The site's own plate-motion maths. No pyGPlates, no network: stored quaternions, blended.
//
// A plate's position at any age is one rotation of the present-day globe. The build stores that
// rotation as a quaternion for every whole million years. Between two stored steps the site
// blends along the shortest arc (slerp). Pins and the surface use this same function.

const DEG = Math.PI / 180;

export function lonLatToVec(lon, lat) {
  const c = Math.cos(lat * DEG);
  return [c * Math.cos(lon * DEG), c * Math.sin(lon * DEG), Math.sin(lat * DEG)];
}

export function vecToLonLat([x, y, z]) {
  return [Math.atan2(y, x) / DEG, Math.asin(Math.max(-1, Math.min(1, z))) / DEG];
}

// Blend two unit quaternions [x, y, z, w]. t = 0 gives a, t = 1 gives b.
export function slerp(a, b, t) {
  let dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  const sign = dot < 0 ? -1 : 1;
  dot *= sign;
  let ka = 1 - t;
  let kb = t;
  if (dot < 0.9999999) {
    const theta = Math.acos(dot);
    const s = Math.sin(theta);
    ka = Math.sin((1 - t) * theta) / s;
    kb = Math.sin(t * theta) / s;
  }
  kb *= sign;
  const q = [ka * a[0] + kb * b[0], ka * a[1] + kb * b[1], ka * a[2] + kb * b[2], ka * a[3] + kb * b[3]];
  const n = Math.hypot(q[0], q[1], q[2], q[3]);
  return [q[0] / n, q[1] / n, q[2] / n, q[3] / n];
}

// Rotate vector v by unit quaternion q.
export function rotate(q, v) {
  const [x, y, z, w] = q;
  const tx = 2 * (y * v[2] - z * v[1]);
  const ty = 2 * (z * v[0] - x * v[2]);
  const tz = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * tx + (y * tz - z * ty), v[1] + w * ty + (z * tx - x * tz), v[2] + w * tz + (x * ty - y * tx)];
}

// The same two steps with every intermediate rounded to 32-bit floats, as a graphics chip would.
const f = Math.fround;
export function slerp32(a, b, t) {
  let dot = f(f(f(a[0] * b[0]) + f(a[1] * b[1])) + f(f(a[2] * b[2]) + f(a[3] * b[3])));
  const sign = dot < 0 ? -1 : 1;
  dot = f(dot * sign);
  let ka = f(1 - t);
  let kb = f(t);
  if (dot < 0.99999) {
    const theta = f(Math.acos(dot));
    const s = f(Math.sin(theta));
    ka = f(f(Math.sin(f(f(1 - t) * theta))) / s);
    kb = f(f(Math.sin(f(t * theta))) / s);
  }
  kb = f(kb * sign);
  const q = [0, 1, 2, 3].map((i) => f(f(ka * a[i]) + f(kb * b[i])));
  const n = f(Math.sqrt(f(f(f(q[0] * q[0]) + f(q[1] * q[1])) + f(f(q[2] * q[2]) + f(q[3] * q[3])))));
  return q.map((c) => f(c / n));
}

export function rotate32(q, v) {
  const [x, y, z, w] = q;
  const tx = f(2 * f(f(y * v[2]) - f(z * v[1])));
  const ty = f(2 * f(f(z * v[0]) - f(x * v[2])));
  const tz = f(2 * f(f(x * v[1]) - f(y * v[0])));
  return [
    f(f(v[0] + f(w * tx)) + f(f(y * tz) - f(z * ty))),
    f(f(v[1] + f(w * ty)) + f(f(z * tx) - f(x * tz))),
    f(f(v[2] + f(w * tz)) + f(f(x * ty) - f(y * tx))),
  ];
}

// A loaded rotation table: { plateIndex: Map(plateId -> row), ages: count, data: Float32Array }.
export function loadTable(meta, buffer) {
  const data = new Float32Array(buffer.buffer, buffer.byteOffset, buffer.byteLength / 4);
  const ages = meta.last_age - meta.first_age + 1;
  const plateIndex = new Map(meta.plate_ids.map((id, i) => [id, i]));
  return { plateIndex, ages, data, firstAge: meta.first_age };
}

function stored(table, row, step) {
  const o = (row * table.ages + step) * 4;
  return [table.data[o], table.data[o + 1], table.data[o + 2], table.data[o + 3]];
}

// Where was the present-day point (lon, lat) on plate plateId at the given age (million years ago)?
export function reconstruct(table, plateId, age, lon, lat, { float32 = false } = {}) {
  const row = table.plateIndex.get(plateId);
  if (row === undefined) throw new Error(`no rotations for plate ${plateId}`);
  const step = Math.min(Math.floor(age - table.firstAge), table.ages - 1);
  const t = age - table.firstAge - step;
  const a = stored(table, row, step);
  let q = a;
  if (t > 0 && step + 1 < table.ages) {
    const b = stored(table, row, step + 1);
    q = float32 ? slerp32(a, b, f(t)) : slerp(a, b, t);
  }
  const v = lonLatToVec(lon, lat);
  return vecToLonLat(float32 ? rotate32(q, v.map(f)) : rotate(q, v));
}

// Keyframes: each plate keeps only the rotations it needs, as rows of [age, x, y, z, w] with
// ages increasing. The build picks them so a blend between neighbours stays within tolerance.
export function loadKeyframes(meta, buffer) {
  const data = new Float32Array(buffer.buffer, buffer.byteOffset, buffer.byteLength / 4);
  const plates = new Map(Object.entries(meta.plates).map(([id, p]) => [Number(id), p]));
  return { data, plates };
}

// Rotation of a plate at any age, or null when the model defines none that far back.
export function plateRotation(kf, plateId, age) {
  const p = kf.plates.get(plateId);
  if (!p || age > p.reaches_ma) return null;
  const row = (i) => {
    const o = (p.offset + i) * 5;
    return { age: kf.data[o], q: [kf.data[o + 1], kf.data[o + 2], kf.data[o + 3], kf.data[o + 4]] };
  };
  let lo = 0;
  let hi = p.count - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (kf.data[(p.offset + mid) * 5] <= age) lo = mid; else hi = mid - 1;
  }
  const a = row(lo);
  if (lo === p.count - 1 || age <= a.age) return a.q;
  const b = row(lo + 1);
  return slerp(a.q, b.q, (age - a.age) / (b.age - a.age));
}

export function reconstructKeyed(kf, plateId, age, lon, lat) {
  const q = plateRotation(kf, plateId, age);
  return q ? vecToLonLat(rotate(q, lonLatToVec(lon, lat))) : null;
}
