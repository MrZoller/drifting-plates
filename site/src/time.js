// Geologic time as the site shows it: the periods, the timeline's scale, and time in plain words.
//
// Period boundaries and colors follow the International Chronostratigraphic Chart, version 2024/12
// (International Commission on Stratigraphy; colors by the Commission for the Geological Map of
// the World). Ages are in millions of years before today.

export const SPAN = 1000;

// The future, in million years from today. A time ahead is a negative age wherever an age is passed
// around. The published scenarios share a path to the fork; the longest of them ends at FUTURE.
export const FORK = 25;
export const FUTURE = 250;

// name, base age, color, share of the timeline's width. The shares give recent periods more room
// than their length in years would, and each period but the Quaternary enough for its own name
// once the timeline is about 860 pixels wide.
export const PERIODS = [
  ['Tonian', 1000, '#FEBF4E', 23],
  ['Cryogenian', 720, '#FECC5C', 19],
  ['Ediacaran', 635, '#FED96A', 20],
  ['Cambrian', 538.8, '#7FA056', 17],
  ['Ordovician', 486.85, '#009270', 18],
  ['Silurian', 443.1, '#B3E1B6', 14],
  ['Devonian', 419.62, '#CB8C37', 16],
  ['Carboniferous', 358.86, '#67A599', 23],
  ['Permian', 298.9, '#F04028', 16],
  ['Triassic', 251.902, '#812B92', 16],
  ['Jurassic', 201.4, '#34B2C9', 18],
  ['Cretaceous', 143.1, '#7FC64E', 22],
  ['Paleogene', 66, '#FD9A52', 18],
  ['Neogene', 23.04, '#FFE619', 16],
  ['Quaternary', 2.58, '#F9F97F', 6],
].map(([name, base, color, weight], i, all) => ({ name, base, top: i + 1 < all.length ? all[i + 1][1] : 0, color, weight }));

const TOTAL = PERIODS.reduce((s, p) => s + p.weight, 0);
let run = 0;
for (const p of PERIODS) {
  p.x0 = run / TOTAL;
  run += p.weight;
  p.x1 = run / TOTAL;
}

// The period under a position on the timeline, 0 at the oldest age and 1 at today.
export function periodAtX(x) {
  const u = Math.max(0, Math.min(1, x));
  return PERIODS.find((q) => u <= q.x1) ?? PERIODS[PERIODS.length - 1];
}

const roundAge = (a) => (a >= 9.95 ? String(Math.round(a)) : String(Math.round(a * 10) / 10));

// "201 to 143 million years ago": when a period ran, in words.
export function periodSpan(p) {
  const from = p.base >= 999.5 ? '1 billion' : roundAge(p.base);
  if (p.top === 0) return `${from} million years ago to today`;
  return `${from} to ${roundAge(p.top)} million years ago`;
}

// Lettering that can be read on a color: the site's ink or paper where either gives the contrast
// small type needs (4.5 to 1), and black on the two mid-tone periods where neither quite does.
const INK = '#1b1d1e';
const PAPER = '#fbfaf7';
const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
export function letteringOn(color) {
  if (contrast(color, INK) >= 4.5) return INK;
  if (contrast(color, PAPER) >= 4.5) return PAPER;
  return '#000000';
}

export function periodAt(age) {
  for (const p of PERIODS) if (age <= p.base && age >= p.top) return p;
  return age > SPAN ? PERIODS[0] : PERIODS[PERIODS.length - 1];
}

// The timeline gives recent periods more room than their length in years would. Position runs
// from 0 at the oldest age (left) to 1 at today (right).
export function ageToX(age) {
  const a = Math.max(0, Math.min(SPAN, age));
  const p = periodAt(a);
  return p.x0 + ((p.base - a) / (p.base - p.top)) * (p.x1 - p.x0);
}

export function xToAge(x) {
  const u = Math.max(0, Math.min(1, x));
  const p = periodAtX(u);
  return p.base - ((u - p.x0) / (p.x1 - p.x0)) * (p.base - p.top);
}

// How sure the picture is, in the map-maker's line language: solid where known, dashed where
// approximate, dotted where inferred. 180 million years is about the age of the oldest sea floor
// that still exists; 540 is where the record of ancient shorelines begins.
export const CERTAINTY = [
  { from: 0, to: 180, line: 'solid', word: 'known' },
  { from: 180, to: 540, line: 'dashed', word: 'approximate' },
  { from: 540, to: SPAN, line: 'dotted', word: 'inferred' },
];

export function certaintyAt(age) {
  return CERTAINTY.find((c) => age <= c.to) ?? CERTAINTY[CERTAINTY.length - 1];
}

const group = (n) => n.toLocaleString('en-US');

// "250 million years ago", or "150 million years ahead". Time is always given in
// words, never as "250 Ma".
export function ageWords(age) {
  const a = Math.abs(age);
  const say = (span) => `${span} ${age < 0 ? 'ahead' : 'ago'}`;
  if (a < 0.0005) return 'Today';
  if (a < 0.9995) return say(`${group(Math.round(a * 1000) * 1000)} years`);
  if (age >= 999.5) return '1 billion years ago';
  if (a < 9.95) {
    const v = Math.round(a * 10) / 10;
    return say(`${Number.isInteger(v) ? v : v.toFixed(1)} million years`);
  }
  return say(`${Math.round(a)} million years`);
}

// The age a control should land on: finer steps near today, whole millions of years beyond.
export function snapAge(age) {
  const a = Math.max(-FUTURE, Math.min(SPAN, age));
  if (Math.abs(a) < 0.05) return 0;
  return Math.abs(a) < 10 ? Math.round(a * 10) / 10 : Math.round(a);
}

// The oldest age at which time can rest while ground that formed at `until` exists. Time rests on whole
// millions of years, and on tenths under ten (snapAge), so this is the ground's own age rounded down to
// one of those. A run back through time for a pinned place stops here, the card's button to go further
// goes away here, and the card says here that this is where the ground begins: three things that have to
// agree, which is why they share this.
export function oldestRest(until) {
  const a = Math.min(until, SPAN);
  return a < 10 ? Math.floor(a * 10 + 1e-6) / 10 : Math.floor(a + 1e-6);
}

// The whole timeline, past and future. The past keeps `past` of the width, 0 to 1, laid out by
// ageToX; the future has the rest, at an even scale from today to the end of the longest scenario.
export function ageToTrack(age, past) {
  if (age >= 0) return ageToX(age) * past;
  return past + (Math.min(FUTURE, -age) / FUTURE) * (1 - past);
}

export function trackToAge(x, past) {
  const u = Math.max(0, Math.min(1, x));
  if (u <= past) return xToAge(u / past);
  return -((u - past) / (1 - past)) * FUTURE;
}
