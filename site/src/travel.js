// How far a pinned place has traveled, and how fast it was moving.
//
// Both are measured against the deep mantle (geo/frame.js), not along the trail the globe draws.
// The trail shows where the place sat under the Earth's spin axis; in that frame the whole Earth
// turns as one piece now and then, and that turn would be counted as every place's speed.
//
// Numbers are given only for the last 180 million years, where the sea floor itself records how the
// plates moved. Before that, how far east or west a place moved is inferred, and the site prints no
// number that leans on it. Nothing is given ahead of today either: the scenarios are sketches.

import { kmBetween } from './geo/rotate.js';
import { overMantle } from './geo/frame.js';
import { pinPosition } from './pin.js';
import { CERTAINTY } from './time.js';

export const MEASURED = CERTAINTY[0].to;        // 180: as far back as the timeline's line is solid
const STEP = 0.5;                               // million years between the points a path is measured through
const WINDOW = 5;                               // a speed is the average over this many million years
// cm a year. A guard: above it the card gives no speed, since it would be a lurch in a model and not a plate's pace.
// Nothing in this model reaches it: the fastest place on a 5-degree grid is 17.6, on the Indian plate 67 million years ago.
export const TOO_FAST = 20;

// A pin's path against the mantle, measured once: how far it had come by each half million years.
// null where there is nothing to measure: ground less than a million years old.
export function travelOf(motion, frame, pin) {
  const reach = Math.min(pin.until, frame.reach);
  if (!(reach >= 1)) return null;
  const km = [0];
  let before = overMantle(frame, 0, pinPosition(motion, pin, 0));
  for (let n = 1; n * STEP <= reach + 1e-9; n += 1) {
    const here = pinPosition(motion, pin, n * STEP);
    if (!here) break;
    const now = overMantle(frame, n * STEP, here);
    km.push(km[n - 1] + kmBetween(before, now));
    before = now;
  }
  return { km, reach: (km.length - 1) * STEP };
}

// Kilometers traveled between `age` million years ago and today.
export function kmSince(travel, age) {
  const at = Math.max(0, Math.min(travel.reach, age)) / STEP;
  const i = Math.min(travel.km.length - 2, Math.floor(at));
  return travel.km[i] + (travel.km[i + 1] - travel.km[i]) * (at - i);
}

// Centimeters a year at `age`: the average over the WINDOW around it, or as much of it as there is.
export function cmAYear(travel, age) {
  const from = Math.max(0, age - WINDOW / 2);
  const to = Math.min(travel.reach, age + WINDOW / 2);
  if (!(to - from >= 1)) return null;
  return (kmSince(travel, to) - kmSince(travel, from)) / (to - from) / 10;       // 1 km in a million years is a tenth of a centimeter a year
}

// What the card says for a pin at an age: { km, over, cm } or null where the site gives no number.
// km: traveled since `age`, or at today over the whole measured span; over: that span in millions of
// years, when it is not "since then"; cm: the speed at that age, or null if the model has the plate
// lurch there.
export function travelAt(travel, pin, age) {
  if (!travel || age < 0 || age > MEASURED + 1e-9 || age > pin.until + 1e-6) return null;
  const span = Math.min(MEASURED, travel.reach);
  const today = age < 0.0005;
  const speed = cmAYear(travel, age);
  return { km: kmSince(travel, today ? span : age), over: today ? span : null, whole: today && pin.until > MEASURED,
    cm: speed !== null && speed <= TOO_FAST ? speed : null };
}
