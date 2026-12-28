// The turn from the site's reference frame to the mantle frame.
//
// The globe places ground by its latitude under the Earth's spin axis, which is what "where was this
// place" asks. How fast a place moved, and how far, is asked of a different yardstick: the deep mantle
// the plates slide over. The two frames differ by one rotation at each moment, the same for every
// plate, and the bundle carries that rotation for each million years (pipeline/frame.py, which proves
// it is the same for every plate before writing it).

import { rotate, slerp } from './rotate.js';

export function loadFrame(json) {
  return { turns: json.turns, step: json.step_ma, reach: (json.turns.length - 1) * json.step_ma };
}

// The turn at an age in millions of years: blended between the two whole ages either side. The same
// at any age past the table's end as at its end, which no caller should lean on: see `reach`.
export function frameTurn(frame, age) {
  const at = Math.max(0, Math.min(frame.reach, age)) / frame.step;
  const i = Math.min(frame.turns.length - 2, Math.floor(at));
  return slerp(frame.turns[i], frame.turns[i + 1], at - i);
}

// Where a point the globe draws at `v`, `age` million years ago, sits against the mantle.
export const overMantle = (frame, age, v) => rotate(frameTurn(frame, age), v);
