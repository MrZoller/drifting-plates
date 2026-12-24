// Geologic time as the site shows it: the periods, the timeline's scale, and time in plain words.
//
// Period boundaries and colors follow the International Chronostratigraphic Chart, version 2024/12
// (International Commission on Stratigraphy; colors by the Commission for the Geological Map of
// the World). Ages are in millions of years before today.

export const SPAN = 1000;

// name, base age, color, share of the timeline's width
export const PERIODS = [
  ['Tonian', 1000, '#FEBF4E', 34],
  ['Cryogenian', 720, '#FECC5C', 16],
  ['Ediacaran', 635, '#FED96A', 22],
  ['Cambrian', 538.8, '#7FA056', 16],
  ['Ordovician', 486.85, '#009270', 16],
  ['Silurian', 443.1, '#B3E1B6', 14],
  ['Devonian', 419.62, '#CB8C37', 16],
  ['Carboniferous', 358.86, '#67A599', 16],
  ['Permian', 298.9, '#F04028', 16],
  ['Triassic', 251.902, '#812B92', 16],
  ['Jurassic', 201.4, '#34B2C9', 18],
  ['Cretaceous', 143.1, '#7FC64E', 22],
  ['Paleogene', 66, '#FD9A52', 18],
  ['Neogene', 23.04, '#FFE619', 12],
  ['Quaternary', 2.58, '#F9F97F', 6],
].map(([name, base, color, weight], i, all) => ({ name, base, top: i + 1 < all.length ? all[i + 1][1] : 0, color, weight }));

const TOTAL = PERIODS.reduce((s, p) => s + p.weight, 0);
let run = 0;
for (const p of PERIODS) {
  p.x0 = run / TOTAL;
  run += p.weight;
  p.x1 = run / TOTAL;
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
  const p = PERIODS.find((q) => u <= q.x1) ?? PERIODS[PERIODS.length - 1];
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

// "250 million years ago". Time is always given in words, never as "250 Ma".
export function ageWords(age) {
  if (age < 0.0005) return 'Today';
  if (age < 0.9995) return `${group(Math.round(age * 1000) * 1000)} years ago`;
  if (age >= 999.5) return '1 billion years ago';
  if (age < 9.95) {
    const v = Math.round(age * 10) / 10;
    return `${Number.isInteger(v) ? v : v.toFixed(1)} million years ago`;
  }
  return `${Math.round(age)} million years ago`;
}

// The age a control should land on: finer steps near today, whole millions of years beyond.
export function snapAge(age) {
  const a = Math.max(0, Math.min(SPAN, age));
  if (a < 0.05) return 0;
  return a < 10 ? Math.round(a * 10) / 10 : Math.round(a);
}
