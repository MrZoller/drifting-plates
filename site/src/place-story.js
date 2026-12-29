// A place's own story: a guided story for whatever place is pinned, written from that place's data.
//
// Nothing here is written by hand for any one place, and nothing is made up. Each step is a fixed
// sentence with the place's own numbers in it, and each names the dataset those numbers were read from:
//
//   where it sat          the plate model the globe is drawn from (latitude only: see readout.js)
//   land, sea and ice     the maps the strip under the timeline is read from (sea.js)
//   how fast, how far     its path against the deep mantle, for the last 180 million years (travel.js)
//
// A step is offered only when the data makes it worth saying: the farthest south a place has been is
// a step if that is somewhere else than where it is today, and the last sea to cover it is a step if
// there was one. So a place gets the steps its own record gives it, between three and seven of them,
// in the order they happened, ending at today. A place with fewer than three has no story: young sea
// floor and new islands, mostly, whose whole past is short.
//
// The story is played by the same player as the written ones (stories.js), which is why a step here
// has the shape a step has there. The differences: `from` can name two sources, since one sentence
// can rest on two datasets, and the place is the visitor's own pin, which the story neither drops
// nor takes away.

import { ageWords, SPAN } from './time.js';
import { ICE, SHALLOW, DEEP, spans } from './sea.js';
import { where } from './readout.js';
import { MOMENTS } from './moments.js';
import { MEASURED } from './travel.js';

export const MODEL = ['Cao and others, 2024', 'https://doi.org/10.1016/j.gsf.2024.101922'];
export const MAPS = ['Scotese and Wright, 2018', 'https://doi.org/10.5281/zenodo.5460860'];
export const MANTLE = ['Müller and others, 2022', 'https://doi.org/10.5194/se-13-1127-2022'];

export const FEWEST = 3;         // steps: with fewer there is no story to tell
export const MOST = 7;
// Characters: what a step's words can run to and still fit the card on the smallest phone that shows the page
// in one screen (360 by 640). There the card holds five lines of a step's words over one line of sources, or
// four over two. Every step this file can write for every listed place was laid out at that width: none of 140
// characters took more than five lines, and none under 131 that names two sources took more than four.
export const ROOM = 140;
export const ROOM_TWO = 124;     // for a step that names two sources, whose line of sources wraps on a phone
const APART = 5;                 // million years: two steps closer than this would show the same globe twice
export const SPARSE = 540;              // before this, positions are inferred from sparse evidence, and a step says so
export const ELSEWHERE = 10;            // degrees: a latitude this far from today's is somewhere else
const NEAR_START = 30;           // million years, and
const LONG_ENOUGH = 50;          // million years of measured speeds: fewer, and "its fastest" says little
const NEAR_LAT = 5;              // degrees: an end this close to where the story starts, in time and in latitude, is the start again
const PANGAEA = MOMENTS.find((m) => m.key === 'pangaea');
const IMPACT = MOMENTS.find((m) => m.key === 'impact');

const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const wet = (code) => code === SHALLOW || code === DEEP;

// "inside today's Antarctic Circle": the circles are where they are because of how the Earth is tilted
// now, which is all the word "today's" claims.
function zone(lat, latNow) {
  const a = Math.abs(lat);
  if (Math.round(a) >= 88) return '';
  if (a >= 66.5) return `, inside today’s ${lat > 0 ? 'Arctic' : 'Antarctic'} Circle`;
  if (a <= 23.5 && Math.round(a) !== 0 && Math.abs(latNow) > 23.5) return ', in the tropics';
  return '';
}

const distance = (km) => (km < 10 ? 'less than 10 km' : `about ${(km < 995 ? Math.round(km / 10) * 10 : Math.round(km / 100) * 100).toLocaleString('en-US')} km`);

// place: what the story is told from.
//   name, subject   as on a pin: `subject` is how a sentence refers to a pin with no place name ("this spot")
//   lats            its latitude at every whole million years, from today back to as far as its ground is followed
//   sea, ages       its readings from the land-and-sea maps, youngest first, and the maps' ages; or null
//   speed(age)      centimeters a year over the mantle at an age, or null where there is no number
//   traveled        { km, over, whole } at today, as travel.js gives it, or null
// placeFacts returns every step the data can write for the place, each { kind, rank, age, text, from }: rank
// is how telling it is, the lowest the most. placeStory keeps the steps of the story from them.
export function placeFacts({ name, subject, lats, sea = null, ages = null, speed = null, traveled = null }) {
  const oldest = lats.length - 1;
  if (!(oldest >= 1)) return [];
  const latNow = lats[0];
  const who = subject ?? name;
  // Each step is written the fullest way that fits. `ways` are the same facts from most words to fewest;
  // each takes how the place is to be called, and a long name gives way to "this place" before a fact does.
  const short = subject ? 'this spot' : 'this place';
  const write = (ways, room) => {
    for (const way of ways) {
      for (const called of [who, short]) {
        const text = way(called);
        if (text.length <= room) return text;
      }
    }
    return null;
  };

  const found = [];
  const add = (kind, rank, age, from, ways) => {
    const text = write(ways, from.length > 1 ? ROOM_TWO : ROOM);
    if (text) found.push({ kind, rank, age, text, from });
  };

  // Where the story starts: as far back as the globe goes, or as far as the model follows this ground.
  const whole = oldest >= SPAN;
  const opening = whole ? `Start ${ageWords(SPAN)}, as far back as this globe goes.` : `Start ${ageWords(oldest)}, as far back as the model follows this ground.`;
  add('start', 0, oldest, [MODEL], [
    (n) => (oldest > SPARSE ? `${opening} Sparse evidence puts ${n} ${where(lats[oldest])}.` : `${opening} ${capital(n)} is ${where(lats[oldest])}.`),
  ]);

  // The farthest south and the farthest north it gets, where that is somewhere else than today, and somewhere
  // else than where the story starts. Looked for in the last 540 million years: before that a position is
  // inferred from sparse evidence, which is too little to hang "the farthest" on. Where the globe does put
  // the place farther that way before then, the step claims only the time since.
  const within = Math.min(oldest, SPARSE);
  const ends = [['south', -1], ['north', 1]].map(([side, sign]) => {
    let at = 0;
    for (let age = 1; age <= within; age += 1) if (sign * lats[age] > sign * lats[at]) at = age;
    let ever = true;
    for (let age = within + 1; age <= oldest; age += 1) if (Math.round(sign * lats[age]) > Math.round(sign * lats[at])) ever = false;
    return { side, at, ever, far: Math.abs(Math.round(lats[at]) - Math.round(latNow)), fromStart: Math.abs(Math.round(lats[at]) - Math.round(lats[oldest])) };
  }).filter((end) => end.at > 0 && end.far >= ELSEWHERE && (oldest - end.at >= NEAR_START || end.fromStart >= NEAR_LAT)).sort((a, b) => b.far - a.far);
  ends.forEach((end, i) => {
    const lat = lats[end.at];
    const pole = Math.round(Math.abs(lat)) >= 88;
    const never = pole ? '' : (end.ever ? ` On this globe it is never farther ${end.side}.` : ` It has not been farther ${end.side} since.`);
    add(end.side, i === 0 ? 1 : 7, end.at, [MODEL], [
      (n) => `${capital(ageWords(end.at))} ${n} is ${where(lat)}${zone(lat, latNow)}.${never}`,
      (n) => `${capital(ageWords(end.at))} ${n} is ${where(lat)}.${never}`,
    ]);
  });

  // The last sea to cover it and the last ice, from the maps: the age is the last map that shows it so.
  if (sea && ages) {
    const half = (ages[1] - ages[0]) / 2;
    const parts = spans(sea, ages);
    const last = (test) => {
      const part = parts.find((p) => test(p.code));
      return part && part.from > ages[0] ? part.from + half : null;      // not one that covers it today
    };
    const seaAt = wet(sea[0]) ? null : last(wet);
    if (seaAt !== null && seaAt <= oldest) {
      const deep = sea[ages.indexOf(seaAt)] === DEEP;
      add('sea', 2, seaAt, [MAPS], [(n) => `${capital(ageWords(seaAt))} ${n} lies under ${deep ? 'deep ocean' : 'a shallow sea'}. No later map shows the sea here.`]);
    }
    // The ice is given no latitude. The maps and the plate model are two reconstructions, and each puts a place
    // at its own latitude: the model's number beside the maps' ice can read as an ice sheet in the tropics.
    const iceAt = sea[0] === ICE ? null : last((code) => code === ICE);
    if (iceAt !== null && iceAt <= oldest) {
      add('ice', 3, iceAt, [MAPS], [(n) => `${capital(ageWords(iceAt))} an ice sheet covers ${n}. No later map shows ice here.`]);
    }
  }

  // Where it was at two times most people have heard of: when most of the land was one continent, and on the
  // dinosaurs' last day. What is said of the world is the named moment's own, with its source; the place's
  // latitude is the model's.
  if (oldest >= PANGAEA.age) {
    const world = `${capital(ageWords(PANGAEA.age))} ${PANGAEA.line.charAt(0).toLowerCase()}${PANGAEA.line.slice(1)}`;
    add('pangaea', 4, PANGAEA.age, [PANGAEA.more, MODEL], [(n) => `${world} ${capital(n)} is ${where(lats[PANGAEA.age])}.`]);
  }
  if (oldest >= IMPACT.age) {
    const day = `on ${IMPACT.name.charAt(0).toLowerCase()}${IMPACT.name.slice(1)}`;
    add('impact', 5, IMPACT.age, [IMPACT.more, MODEL], [(n) => `${capital(ageWords(IMPACT.age))}, ${day}, ${n} is ${where(lats[IMPACT.age])}.`]);
  }

  // The last time it crossed the equator, or the edge of the tropics: it has been on today's side of the line
  // ever since. Not said of a place that sits on the line today, nor of a crossing that only touched the other side.
  const crossing = (line) => {
    // which side of the line a latitude is on: for the equator north or south, for the tropics inside or outside
    const sideOf = line === 0 ? (lat) => Math.sign(lat) : (lat) => (Math.abs(lat) < line ? -1 : 1);
    const beyond = line === 0 ? (lat) => Math.abs(lat) : (lat) => Math.abs(Math.abs(lat) - line);
    const side = sideOf(latNow);
    if (side === 0 || beyond(latNow) < 2) return null;
    let at = 1;
    while (at <= oldest && sideOf(lats[at]) !== -side) at += 1;
    let reached = 0;
    for (let age = at; age <= oldest && sideOf(lats[age]) === -side; age += 1) reached = Math.max(reached, beyond(lats[age]));
    if (at > Math.min(oldest, SPARSE) || reached < 3) return null;
    return { at, heading: lats[at - 1] > lats[at] ? 'north' : 'south', side };
  };
  const equator = crossing(0);
  if (equator) add('equator', 6, equator.at, [MODEL], [(n) => `About ${ageWords(equator.at)} ${n} crosses the equator, heading ${equator.heading}. It has been ${equator.heading} of it ever since.`]);
  const tropics = crossing(23.5);
  if (tropics) {
    const out = tropics.side > 0;
    add('tropics', 8, tropics.at, [MODEL], [(n) => `About ${ageWords(tropics.at)} ${n} ${out ? 'leaves' : 'enters'} the tropics, heading ${tropics.heading}. It has been ${out ? 'outside' : 'in'} them ever since.`]);
  }

  // When it moved fastest, where that was a good deal faster than it moves now. Speeds are measured for the
  // last 180 million years, or for as long as the ground has existed if that is less.
  const measured = Math.min(MEASURED, oldest);
  if (speed && measured >= LONG_ENOUGH) {
    let fastest = null;
    for (let age = 1; age <= measured; age += 1) {
      const cm = speed(age);
      if (cm !== null && (fastest === null || cm > fastest.cm)) fastest = { age, cm };
    }
    const now = speed(0);
    if (fastest && Math.round(fastest.cm) >= 5 && (now === null || fastest.cm >= 2 * now)) {
      const span = oldest >= MEASURED ? `in the last ${MEASURED} million years` : 'since its ground formed';
      add('fastest', 9, fastest.age, [MANTLE], [(n) => `About ${ageWords(fastest.age)} ${n} is moving about ${Math.round(fastest.cm)} cm a year over the mantle, its fastest ${span}.`]);
    }
  }

  // Today: where it is, and how far it has come.
  const here = (n) => `Today ${n} is ${where(latNow)}.`;
  const span = traveled ? (traveled.whole ? `in ${traveled.over} million years` : 'since its ground formed') : '';
  add('today', 0, 0, traveled ? [MANTLE] : [MODEL], traveled ? [(n) => `${here(n)} It has traveled ${distance(traveled.km)} over the mantle ${span}.`, here] : [here]);

  return found;
}

// The story: the most telling steps first, none within a few million years of one already kept, and no
// more than a story can hold. Then in the order they happened. null where the data gives too few.
export function placeStory(place) {
  const kept = [];
  for (const step of placeFacts(place).sort((a, b) => a.rank - b.rank || b.age - a.age)) {
    if (kept.length >= MOST) break;
    if (kept.every((other) => Math.abs(other.age - step.age) >= APART)) kept.push(step);
  }
  if (kept.length < FEWEST) return null;
  kept.sort((a, b) => b.age - a.age);
  const short = place.subject ? 'this spot' : 'this place';
  const title = [`${capital(place.name)} through time`, capital(place.name), `${capital(short)} through time`].find((words) => words.length <= 24);
  return {
    key: 'place',
    own: true,
    title,
    lead: 'Where it has been, written from its own record.',
    steps: kept.map(({ kind, age, text, from }) => ({ kind, age, text, from })),
    after: { label: 'Done' },
  };
}
