// The sentences under the globe. Every one is a fixed template filled from data: the pin's
// present-day position, its plate's rotation, and the ages at which its crust exists.
// Only latitude is given as a number. In this reference frame east-west position before the
// oldest surviving sea floor is inferred, so the site does not print a longitude for the past.

import { SPAN, ageWords, oldestRest } from './time.js';
import { ICE, LAND, SHORE, seaThen } from './sea.js';
import { floorAgeLine } from './floor-age.js';

const round = (lat) => Math.round(Math.abs(lat));

// "about 31° south of the equator". The place's own story says where a place is with the same words (place-story.js).
export function where(lat) {
  const n = round(lat);
  if (n === 0) return 'on the equator';
  const side = lat > 0 ? 'north' : 'south';
  if (n >= 88) return `at the ${lat > 0 ? 'North' : 'South'} Pole`;
  return `about ${n}° ${side} of the equator`;
}

function zone(lat) {
  const a = Math.abs(lat);
  if (a >= 66.5) return `, inside the ${lat > 0 ? 'Arctic' : 'Antarctic'} Circle as it lies today`;
  if (a <= 23.5 && round(lat) !== 0) return ', in the tropics';
  return '';
}

function moved(latThen, latNow) {
  const d = Math.round(latNow) - Math.round(latThen);
  if (d === 0) return 'Its latitude is the same today.';
  return `It has since moved ${Math.abs(d)}° ${d > 0 ? 'north' : 'south'}.`;
}

const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// pin: { name, subject?, lat (today), until, since }; latThen: its latitude at this age, or null
// when its plate has no rotation that far back. `subject` is how a sentence refers to a pin whose
// name is not a place name, such as "this spot near Lima".
// sea: what the sea history says, when it is loaded: { then, summary }, where `then` is the
// reading at this age (or null where there is no map) and `summary` is the line on the whole record.
// floorMy: while the sea floor is colored by its age, the measured age of the floor under the pin, or
// null where it has none. It is said at today only: the measurement is of the floor as it is now, and
// in the past the card speaks of this globe's own model, which dates the same floor a little otherwise.
export function readout(pin, age, latThen, sea = null, floorMy = null) {
  const name = pin.subject ?? pin.name;
  if (age < 0.0005) {
    const dry = sea ? [LAND, SHORE, ICE].includes(sea.then) : false;
    const note = [floorAgeLine(floorMy, dry), sea?.summary].filter(Boolean).join(' ');
    return { main: `${capital(name)} today, ${where(pin.lat)}.`, note: note || 'Move the timeline to see where it has been.' };
  }
  if (age > pin.until + 1e-6 || latThen === null) {
    const born = pin.until < 1 ? 'less than a million years ago' : ageWords(pin.until);
    return { main: 'This ground did not exist yet.', note: `The crust under ${name} formed ${born}, as far as the model follows it.`, missing: true };
  }
  const wet = sea ? seaThen(sea.then) : '';
  const main = `${ageWords(age)}, ${name} sat ${where(latThen)}${zone(latThen)}.${wet ? ` ${wet}` : ''}`;
  let note = moved(latThen, pin.lat);
  const sure = howSure(age);
  if (sure) note += ` ${sure}`;
  // At the oldest moment the ground has, say so. A run back through time stops here, and without this
  // nothing on the page says why: the card reads like any other moment.
  if (pin.until < SPAN && age >= oldestRest(pin.until)) note += ` ${BEGINS}`;
  return { main, note };
}

// Said of a place at the oldest moment its ground has. "On this globe": the plate model decides when a
// piece of crust begins, and other sources can date it otherwise.
export const BEGINS = 'On this globe its crust had just formed: this is as far back as it goes.';

// How fast the place was moving and how far it has traveled, or null where the site gives no number.
// said: what travel.js worked out for this pin at this age. Both are measured against the mantle, and
// the first sentence says so: the trail on the globe is drawn against the spin axis, and is not the
// path being measured. Returns { first, more }: the speed, and then the distance. A short screen
// shows only the first, so the first always carries the yardstick; where the model has the plate
// lurch and no speed is given, the distance is the first.
const distance = (km) => {
  if (km < 10) return 'less than 10 km';
  return `about ${(km < 995 ? Math.round(km / 10) * 10 : Math.round(km / 100) * 100).toLocaleString('en-US')} km`;
};
const pace = (cm) => (cm < 0.5 ? 'less than 1 cm a year' : `about ${Math.round(cm)} cm a year`);

export function travelLine(age, said) {
  if (!said) return null;
  // In the past: the speed at that time, and "then" says so, since the sentence before it is about all the
  // time since. No distance here: it would sit beside a change in latitude that is measured another way
  // (travelAt in travel.js).
  if (age >= 0.0005) return said.cm === null ? null : { first: `It was then moving ${pace(said.cm)} over the mantle.`, more: '' };
  // At today: the speed now, and the whole distance. The second sentence is kept short, because on a phone
  // each line it takes is a line the globe gives up.
  const far = distance(said.km);
  const span = said.whole ? `in ${said.over} million years` : `since its ground formed, ${ageWords(said.over)}`;
  if (said.cm === null) return { first: `It has traveled ${far} over the mantle ${span}.`, more: '' };
  return { first: `It is moving ${pace(said.cm)} over the mantle.`, more: `It has traveled ${far} ${span}.` };
}

// How far a position this old can be trusted, in a sentence. Empty for the last 180 million years,
// where the sea floor itself records where the plates were.
export function howSure(age) {
  if (age > 540) return 'Positions this old are inferred from sparse evidence.';
  if (age > 180) return 'Its latitude is known from rock magnetism; how far east or west it sat is inferred.';
  return '';
}

// The same facts for a postcard. A postcard carries the place as its title and the time beneath it,
// so its sentence starts at where the place sat. The templates and the data are the card's own.
// Returns { text, sure }: `sure` is the howSure sentence, kept apart so that it can be set smaller.
export function postcardLine(pin, age, latThen, sea = null) {
  if (age < 0.0005) return { text: `${capital(where(pin.lat))}${zone(pin.lat)}.${sea?.summary ? ` ${sea.summary}` : ''}`, sure: '' };
  const said = readout(pin, age, latThen, sea);
  if (said.missing) return { text: `${said.main} ${said.note}`, sure: '', missing: true };
  const wet = sea ? seaThen(sea.then) : '';
  return { text: `${capital(where(latThen))}${zone(latThen)}.${wet ? ` ${wet}` : ''}`, sure: howSure(age) };
}

// And for a time ahead of today, in the conditional the card uses there.
export function postcardLineAhead(pin, ahead, latThen, scenario) {
  const said = readoutAhead(pin, ahead, latThen, scenario);
  if (said.missing) return { text: `${said.main} ${said.note}`, missing: true };
  const path = scenario ? `In the ${scenario} scenario` : 'On the path three of the four scenarios share';
  return { text: `${path}, it would sit ${where(latThen)}${zone(latThen)}.` };
}

// The same for a time ahead of today. latThen: the pin's latitude then, or null if no block of the
// scenarios carries it. scenario: the chosen scenario's name, or null on the path three of them share.
// The wording is conditional throughout: a scenario says where a place would be, not where it will be.
export function readoutAhead(pin, ahead, latThen, scenario) {
  const name = pin.subject ?? pin.name;
  if (latThen === null) {
    return { main: `The scenarios do not say where ${name} goes.`, note: 'They move ten blocks of continent. Open ocean and islands far from a continent ride none of them.', missing: true };
  }
  const path = scenario ? `in the ${scenario} scenario` : 'on the path three of the four scenarios share';
  const d = Math.round(latThen) - Math.round(pin.lat);
  const shift = d === 0 ? 'The same latitude as today.' : `That is ${Math.abs(d)}° ${d > 0 ? 'north' : 'south'} of where it is today.`;
  return { main: `${ageWords(-ahead)}, ${path}, ${name} would sit ${where(latThen)}${zone(latThen)}.`, note: `${shift} A published scenario, not a forecast.` };
}

// A name for a pin dropped by a tap: the nearest listed place if one is close, else coordinates.
export function coordinateName(lat, lon) {
  const f = (v, pos, neg) => `${Math.abs(v).toFixed(1)}° ${v >= 0 ? pos : neg}`;
  return `${f(lat, 'N', 'S')}, ${f(lon, 'E', 'W')}`;
}
