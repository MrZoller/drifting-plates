// What a link copied from Share says of itself to an app it is pasted into.
//
// A chat or a feed that is given a link asks the host for the page and reads a few lines at its top:
// a title, a sentence, and the address of a picture. It never runs the page, and it never sees what
// follows a # sign, which is where the page keeps its place and time. So a link copied from Share
// carries them before the # sign, at /at?…, and the host answers with the page itself and with those
// lines rewritten for that place and time. The page then moves them behind the # sign (src/arrive.js).
//
// Nothing here is worked out from the plate model: the host has no model. It says the place's name and
// the time, both read from the link, and picks a picture made ahead of time (mark/previews.py):
// the site's own link picture with the globe of about that time, turned to the side of the Earth the
// place was on. Which side that was, for each part of today's globe at each of those times, is a table
// made with the pictures (host/previews.js).
//
// No function here touches the network or anything of the host's, so all of it is tested as it is
// (tests/preview.test.js).

import { decodeLink } from '../src/link.js';
import { ageWords } from '../src/time.js';
import { NEAR_FUTURE, NOT_A_FORECAST, SHARED, scenarioNamed } from '../src/scenarios.js';
import { coordinateName, howSure } from '../src/readout.js';
import PICTURES from './previews.js';

export const PATH = '/at';
const KEYS = ['t', 's', 'p', 'c', 'n', 'v'];         // what a link may say, in the order the page writes it
const TAGLINE = 'How the continents moved, and where they may go next.';

// A name is whatever the link says, and a link can be written by anyone. It is shown under this site's
// address, so it is kept short, kept on one line, and dropped if it reads as an address of its own.
export function cleanName(name) {
  const plain = String(name ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60).trim();
  return /\/\/|@|\p{L}\.\p{L}{2,}/u.test(plain) ? '' : plain;
}

const nearest = (list, value) => list.reduce((best, x) => (Math.abs(x - value) < Math.abs(best - value) ? x : best), list[0]);
const turned = (lon) => ((((lon + 180) % 360) + 360) % 360) - 180;

// The time a picture was made for that is nearest the link's. Returns { ahead, key, at }: at is in
// millions of years, counted back from today, or ahead of it in the scenario `key`.
export function pictureTime(age, scenario, pictures = PICTURES) {
  if (age < 0) {
    const key = scenarioNamed(scenario)?.key ?? SHARED;
    const steps = pictures.ahead[key].steps;
    // nearer today than the first picture ahead is to it: today's globe is the closer likeness
    if (-age >= steps[0] / 2) return { ahead: true, key, at: nearest(steps, -age) };
  }
  return { ahead: false, key: null, at: nearest(pictures.past.steps, Math.max(0, age)) };
}

// Which of the pictures' sides shows the part of today's globe at lat, lon, at that time. null where
// that ground did not exist yet.
export function sideOfPlace(time, lat, lon, pictures = PICTURES) {
  const { grid } = pictures;
  const rows = 180 / grid;
  const cols = 360 / grid;
  const row = Math.min(rows - 1, Math.max(0, Math.floor((90 - lat) / grid)));
  const col = Math.min(cols - 1, Math.max(0, Math.floor((turned(lon) + 180) / grid)));
  const part = time.ahead ? pictures.ahead[time.key] : pictures.past;
  const mark = part.sides[part.steps.indexOf(time.at) * rows * cols + row * cols + col];
  return mark >= '0' && mark <= '9' ? Number(mark) : null;
}

export function sideOfView(lon, pictures = PICTURES) {
  let best = 0;
  pictures.facings.forEach((facing, i) => {
    if (Math.abs(turned(lon - facing)) < Math.abs(turned(lon - pictures.facings[best]))) best = i;
  });
  return best;
}

// The picture for a view: its address under the site's root, and what it shows, in words.
export function pictureFor({ age, scenario, pin, view }, pictures = PICTURES) {
  const time = pictureTime(age ?? 0, scenario, pictures);
  // the place's side if it has one; failing that the side the link's own view faces; failing that the side most of the ground was on
  const part = time.ahead ? pictures.ahead[time.key] : pictures.past;
  const side = (pin ? sideOfPlace(time, pin.lat, pin.lon, pictures) : null) ?? (view ? sideOfView(view.lon, pictures) : Number(part.homes[part.steps.indexOf(time.at)]));
  const name = time.ahead ? `${time.key}-${time.at}-${side}` : `past-${time.at}-${side}`;
  const when = time.at === 0 ? 'today' : `about ${ageWords(time.ahead ? -time.at : time.at)}`;
  const what = time.ahead
    ? `A sketched globe of the Earth ${when} in the ${scenarioNamed(time.key).name} scenario`
    : `A relief globe of the Earth ${when}`;
  return { path: `${pictures.dir}${name}.jpg`, alt: `${what}, beside the words: Drifting Plates. ${TAGLINE}`, time, side };
}

// Everything the top of the page says for a link: { title, description, url, image, alt }, or null for
// a link that says nothing, which keeps the page's own lines. `origin` is the host being asked, so that
// a preview of a branch points at its own pictures.
export function previewOf(search, origin) {
  const given = new URLSearchParams(search);
  // Only what a link may say is read, and only that is said back: written as the page writes it, commas as commas.
  const kept = KEYS.filter((key) => given.has(key)).map((key) => `${key}=${encodeURIComponent(given.get(key).slice(0, 200)).replace(/%2C/g, ',')}`).join('&');
  const state = decodeLink(kept);
  const age = state.age ?? 0;
  if (age === 0 && !state.pin && !state.view) return null;
  const pin = state.pin && { ...state.pin, name: cleanName(state.pin.name) || coordinateName(state.pin.lat, state.pin.lon) };
  const when = ageWords(age);
  const picture = pictureFor({ ...state, pin, age });
  const scenario = scenarioNamed(state.scenario);
  let title = 'Drifting Plates';
  if (pin) title = `${pin.name}, ${age === 0 ? 'today' : when}`;
  else if (age !== 0) title = `The Earth ${when}`;
  let description = TAGLINE;
  // A time ahead of today is a scenario wherever it is shown, and a position this old says how it is known.
  if (age < 0) description = `${NOT_A_FORECAST} ${scenario ? `${scenario.name}: ${scenario.note}` : NEAR_FUTURE.note}`;
  else if (age > 540) description = `${TAGLINE} ${howSure(age)}`;
  return { title, description, url: `${origin}${PATH}?${kept}`, image: `${origin}/${picture.path}`, alt: picture.alt };
}

const escaped = (text) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// The lines at the top of the page that a preview is read from, and which part of a preview each takes.
export const LINES = [
  ['og:title', 'title'], ['og:description', 'description'], ['og:url', 'url'], ['og:image', 'image'], ['og:image:alt', 'alt'],
];

// The page with those lines saying `preview`. Each line is found by its exact name and must be there
// once; a page that has lost one is returned with the rest changed, and `missing` names it.
export function withPreview(html, preview) {
  const missing = [];
  let page = html;
  for (const [name, part] of LINES) {
    const line = new RegExp(`(<meta property="${name.replace(/[.:]/g, '\\$&')}" content=")[^"]*(")`, 'g');
    if ((page.match(line) ?? []).length !== 1) missing.push(name);
    else page = page.replace(line, (all, before, after) => `${before}${escaped(preview[part])}${after}`);
  }
  return { page, missing };
}
