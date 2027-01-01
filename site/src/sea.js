// A place's history of land and sea, 540 million years ago to today.
//
// The pipeline read the PaleoDEMs (Scotese & Wright 2018) for a half-degree grid of present-day
// places: one reading per place for each of the 109 maps, about 5 million years apart. A pin's
// history is the history of the grid cell the pin sits in today. The answer is sound for a
// region and uncertain for one town near an old shoreline, which is what "near the shoreline"
// is for. Ice sheets are not in those maps: the pipeline reads them off the painted atlas maps
// of the same reconstructions, and a place under one reads as ice whatever lies beneath.

import { unpack } from './unpack.js';

import { ageWords } from './time.js';

export const NONE = 0;
export const LAND = 1;
export const SHORE = 2;
export const SHALLOW = 3;
export const DEEP = 4;
export const ICE = 5;
export const SEA_WORDS = ['no record', 'dry land', 'near the shoreline', 'shallow sea', 'deep ocean', 'under an ice sheet'];

const wet = (code) => code === SHALLOW || code === DEEP;

export { unpack };

export class Sea {
  constructor(base) {
    this.base = base;
    this.meta = null;       // { ages, cols, rows, cell_deg, ... }
    this.bytes = null;      // one byte per cell per map; whole maps in turn, youngest first
    this.loading = null;
  }

  get ready() {
    return this.bytes !== null;
  }

  // Fetches the grid once. A failed download can be tried again by calling load again.
  load() {
    if (this.ready) return Promise.resolve(this);
    if (!this.loading) {
      const get = (name, kind) => fetch(this.base + name).then((r) => {
        if (!r.ok) throw new Error(`${name}: ${r.status}`);
        return r[kind]();
      });
      this.loading = Promise.all([get('sea.json', 'json'), get('sea.bin', 'arrayBuffer').then(unpack)])
        .then(([meta, bytes]) => this.use(meta, bytes))
        .catch((e) => {
          this.loading = null;
          throw e;
        });
    }
    return this.loading;
  }

  use(meta, bytes) {
    if (bytes.length !== meta.ages.length * meta.rows * meta.cols) throw new Error('sea.bin is not the size sea.json describes');
    this.meta = meta;
    this.bytes = bytes;
    return this;
  }

  // Every reading for the place that is at (lat, lon) today, youngest first.
  history(lat, lon) {
    const { ages, rows, cols, cell_deg: cell } = this.meta;
    const row = Math.max(0, Math.min(rows - 1, Math.floor((90 - lat) / cell)));
    const col = ((Math.floor((lon + 180) / cell) % cols) + cols) % cols;
    const out = new Uint8Array(ages.length);
    for (let a = 0; a < ages.length; a += 1) out[a] = this.bytes[a * rows * cols + row * cols + col];
    return out;
  }
}

// The reading from the map nearest an age, or null where there is no map: before the oldest one.
export function readingAt(reads, ages, age) {
  const step = ages[1] - ages[0];
  if (age > ages[ages.length - 1] + step / 2) return null;
  const i = Math.max(0, Math.min(ages.length - 1, Math.round((age - ages[0]) / step)));
  return reads[i];
}

// The history as stretches of one reading: [{ code, from, to }] with ages in millions of years,
// from the younger edge to the older. Each map stands for half a step either side of its age.
export function spans(reads, ages) {
  const step = ages[1] - ages[0];
  const oldest = ages[ages.length - 1];
  const out = [];
  for (let i = 0; i < reads.length; i += 1) {
    const from = Math.max(ages[0], ages[i] - step / 2);
    const to = Math.min(oldest, ages[i] + step / 2);
    const last = out[out.length - 1];
    if (last && last.code === reads[i]) last.to = to;
    else out.push({ code: reads[i], from, to });
  }
  return out;
}

// The strip under the timeline: a place's history for as long as the place has been there. Before its
// ground formed there was no such place on this globe, so the strip starts where the ground begins, or
// at the oldest map if the ground is older than the maps. until: the age at which the place's ground
// formed. Returns { oldest, spans }: where the strip starts, and the stretches of one reading from
// today back to there. Ground that formed today has no strip at all.
export function stripOf(reads, ages, until) {
  const oldest = Math.min(ages[ages.length - 1], until);
  const kept = spans(reads, ages).filter((p) => p.from < oldest).map((p) => ({ ...p, to: Math.min(p.to, oldest) }));
  return { oldest, spans: kept };
}

// "It lay under a shallow sea." The sentence that follows where a place sat at some age.
export function seaThen(code) {
  if (code === LAND) return 'It was dry land.';
  if (code === SHORE) return 'It was near the shoreline.';
  if (code === SHALLOW) return 'It lay under a shallow sea.';
  if (code === DEEP) return 'It lay under deep ocean.';
  if (code === ICE) return 'It lay under an ice sheet.';
  return '';
}

const nearest5 = (years) => Math.round(years / 5) * 5;

// A line or two on the whole record: how long under the sea and when last, and how long under
// ice. Empty when the maps hold nothing older than today for this place, as for most of the
// present-day sea floor.
//
// With it, the moments the line names, so that the card can make their words a way to go there:
// jumps: [{ kind: 'sea' | 'ice', age, words }]. `words` are the words of the line that name the
// moment, exactly as they stand in it. `age` is the map that last shows the place so, which is a
// time the card can then say it of: "It lay under a shallow sea."
export function seaStory(reads, ages) {
  const jumps = [];
  const half = (ages[1] - ages[0]) / 2;
  const parts = spans(reads, ages);
  const years = (test) => parts.filter((p) => test(p.code)).reduce((sum, p) => sum + (p.to - p.from), 0);
  const onRecord = nearest5(years((c) => c !== NONE));
  if (onRecord < 10) return { line: '', jumps };
  const whole = onRecord >= ages[ages.length - 1];
  const under = nearest5(years(wet));
  const shore = nearest5(years((c) => c === SHORE));
  const ice = nearest5(years((c) => c === ICE));
  const record = whole ? `the last ${onRecord} million years` : `the ${onRecord} million years on record`;
  let line;
  if (under === 0) {
    if (shore > 0) line = `Never clearly under the sea in ${record}, though near the shoreline for about ${shore} million of them.`;
    else line = ice > 0 ? `Never under the sea in ${record}.` : `Dry land for all of ${record}.`;
  } else {
    line = `Under the sea for about ${under} million of ${record}`;
    if (shore > 0) line += `, and near the shoreline for about ${shore} million more`;
    line += '.';
    const youngestWet = parts.find((p) => wet(p.code));
    if (youngestWet.from <= ages[0]) line += ' It is under water today.';
    else {
      // the map that last shows it under the sea, not the edge of the stretch that map stands for
      const lastMap = youngestWet.from + half;
      const when = `about ${ageWords(lastMap)}`;
      line += ` It was last under the sea ${when}.`;
      jumps.push({ kind: 'sea', age: lastMap, words: when });
    }
  }
  if (reads[0] === ICE) line += ' It lies under an ice sheet today.';
  else if (ice > 0) {
    const covered = 'An ice sheet covered it';
    line += ` ${covered} for about ${ice} million of those years.`;
    jumps.push({ kind: 'ice', age: parts.find((p) => p.code === ICE).from + half, words: covered });
  }
  return { line, jumps };
}

export const seaSummary = (reads, ages) => seaStory(reads, ages).line;
