// A pin: one point of present-day crust, followed through time on its plate.
//
// A pin always keeps the piece of crust it was dropped on. A tap in the past finds the crust
// drawn under the finger at that age; looking the same point up again at today's positions could
// land on a different plate where two present-day outlines overlap, and the pin would jump.

import { fillRotations, plateRotation, rotate, vecToLonLat } from './geo/rotate.js';
import { findCrust } from './geo/mesh.js';
import { SPAN } from './time.js';

// The crust under a present-day point (unit vector), as the globe draws it today. With plateId,
// the crust of that plate there if it has any: this is how a saved pin finds its own plate again
// where two outlines overlap.
export function crustToday(mesh, motion, present, plateId = null) {
  const today = fillRotations(motion, 0, new Float32Array(motion.ids.length * 4));
  const number = plateId === null ? -1 : motion.ids.indexOf(plateId);
  return (number >= 0 ? findCrust(mesh, today, 0, present, number) : null) ?? findCrust(mesh, today, 0, present);
}

// crust: what findCrust returned, for today or for any age. The trail holds the pin's position
// for every whole million years from today back to the age its crust reaches.
export function makePin(motion, crust, { name, subject, personal = false } = {}) {
  const present = crust.present;
  const [lon, lat] = vecToLonLat(present);
  const plateId = motion.ids[crust.plate];
  const until = Math.min(crust.until, SPAN);
  const trail = [];
  for (let age = 0; age <= Math.floor(until); age += 1) {
    const q = plateRotation(motion, plateId, age);
    if (!q) break;
    trail.push(rotate(q, present));
  }
  return { name, subject, lon, lat, present, plateId, until, since: crust.since, trail, personal };
}

// Where the pin is at an age, as a unit vector, or null before its ground existed.
export function pinPosition(motion, pin, age) {
  if (age > pin.until + 1e-6) return null;
  const q = plateRotation(motion, pin.plateId, age);
  return q ? rotate(q, pin.present) : null;
}
