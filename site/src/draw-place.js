// "Pick one for me": a place drawn for a visitor who has none in mind.
//
// The draw is made on this device, with the browser's own dice. No server is asked, and nothing is kept
// after the visit: the page remembers what it has drawn only so as not to draw it again.
//
// Two things keep a draw from being random in the dull sense.
//
// Which places. Ones whose name means something to most people, and the list's own figures cannot say
// which those are: it gives some neighborhoods the population of the city beside them. So the pipeline
// marks the places by their standing (pipeline/places.py): a country's capital of 100,000 people or
// more, the seat of a state or province of 300,000 or more, and the largest place of a state or province
// of two million or more, which lets in New York, Lagos and Ho Chi Minh City. About 840 places, all in
// the first of the two place files, so the draw is the same whether or not the smaller towns have arrived.
//
// Where. Cities crowd into a few parts of the world. So the draw is of a part of the world first, and
// then of a city in it. A part is a box 30 degrees on a
// side. A box with more cities is drawn more often, but by the square root of how many: a box with a
// hundred is drawn ten times as often as a box with one, not a hundred times. Inside a box a city is
// drawn in proportion to its people, and a capital as if it had two million, so the places most people
// know come up most.
//
// The next draw is never from the box the last one came from, and never on the same plate, so the globe
// has somewhere new to turn to.

export const CAPITAL_AS = 2000;     // thousands of people: a capital is drawn as often as a city this size
export const BOX = 30;              // degrees

export const drawable = (row) => Boolean(row.draw);
export const boxOf = (row) => `${Math.floor((row.lat + 90) / BOX)},${Math.floor((((row.lon + 180) % 360) + 360) % 360 / BOX)}`;
export const weightOf = (row) => Math.max(row.thousands, row.capital ? CAPITAL_AS : 0);
export const placeId = (row) => `${row.name}|${row.lat}|${row.lon}`;

// One of `items`, each as likely as its weight. `roll` is a number from 0 up to, and not including, 1.
function weighted(items, weight, roll) {
  let total = 0;
  for (const item of items) total += weight(item);
  let left = roll * total;
  for (const item of items) {
    left -= weight(item);
    if (left < 0) return item;
  }
  return items[items.length - 1];          // rounding can leave the last sliver unclaimed
}

// The boxes of the world that hold a place that can be drawn: box -> its places.
export function boxes(rows) {
  const found = new Map();
  for (const row of rows) {
    if (!drawable(row)) continue;
    const box = boxOf(row);
    if (!found.has(box)) found.set(box, []);
    found.get(box).push(row);
  }
  return found;
}

// A place for the visitor, or null if the list holds none that can be drawn.
//   drawn: ids of places already drawn this visit. They are passed over until every place has been drawn.
//   lastBox, lastPlate: where the draw before this one landed.
//   plateOf: the plate a place sits on, or null if it has no crust to pin. Left out, plates are not looked at.
//   random: a number from 0 up to 1 each time it is called.
export function drawPlace(rows, { random = Math.random, drawn = null, lastBox = null, lastPlate = null, plateOf = null } = {}) {
  const all = boxes(rows);
  if (!all.size) return null;
  const fresh = (row) => !drawn || !drawn.has(placeId(row));
  const afloat = new Set();          // places found to have no ground to pin: never given, whatever is wished
  // Each round gives up one wish, so that a short list still gives a place: first a new box and a new
  // plate, then any box, then any plate, and last a place drawn before. A round ends only when every
  // place it allows has been tried, so a wish that can be met always is.
  for (const wish of [{ box: true, plate: true, fresh: true }, { box: false, plate: true, fresh: true }, { box: false, plate: false, fresh: true }, { box: false, plate: false, fresh: false }]) {
    const passed = new Set();          // places this round has tried and put back
    for (;;) {
      const open = [];
      for (const [box, list] of all) {
        if (wish.box && box === lastBox) continue;
        const left = list.filter((row) => !afloat.has(row) && !passed.has(row) && (!wish.fresh || fresh(row)));
        if (left.length) open.push({ box, list, left });
      }
      if (!open.length) break;
      // a box counts for the square root of all it holds, drawn before or not, so its turn comes as often all visit
      const from = weighted(open, (o) => Math.sqrt(o.list.length), random());
      const row = weighted(from.left, weightOf, random());
      const plate = plateOf ? plateOf(row) : undefined;
      if (plate === null) {
        afloat.add(row);
        continue;
      }
      if (wish.plate && plateOf && lastPlate !== null && plate === lastPlate) {
        passed.add(row);
        continue;
      }
      return { row, box: from.box, plate: plate ?? null };
    }
  }
  return null;
}
