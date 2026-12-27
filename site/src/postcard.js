// The postcard: one picture of a place and a time, to keep or to send.
//
// It is drawn on the visitor's own device, from what the page already shows: a still of the globe,
// the place's name, the time, and the sentence the card says about them. Nothing is fetched to make
// it and nothing is sent anywhere. It goes where the visitor sends it.
//
// Two halves. postcardWords works out what the postcard says, and can be tested without a browser.
// drawPostcard lays those words out on a canvas beside the still.
//
// What a postcard may say is what the site says elsewhere, under the same rules: a time ahead of
// today is one published scenario and says so, and a position older than the sea floor says how it
// is known.

import { FORK, PERIODS, ageToX, ageWords, periodAt } from './time.js';
import { PERIOD_NOTES } from './period-notes.js';
import { NEAR_FUTURE, NOT_A_FORECAST } from './scenarios.js';
import { howSure, postcardLine, postcardLineAhead } from './readout.js';
import { DEEP, ICE, LAND, NONE, SHALLOW, SHORE, readingAt, spans } from './sea.js';

export const POSTCARD = { width: 1200, height: 630 };      // the shape link previews use, so one picture serves both
export const SITE = 'driftingplates.com';

const slug = (text) => text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

// The strip along the foot of the card: positions run 0 at its left edge to 1 at today.
function seaStrip(reads, ages, age) {
  const oldest = ages[ages.length - 1];
  const left = ageToX(oldest);
  const within = (a) => (ageToX(a) - left) / (1 - left);
  const parts = spans(reads, ages).map((s) => ({ code: s.code, x0: within(s.to), x1: within(s.from) }));
  const has = (code) => reads.includes(code);
  let key = has(SHALLOW) || has(DEEP) ? 'Teal is when it was under the sea.' : 'Sand is when it was dry land.';
  if (has(ICE)) key += ' White is ice.';
  // a place whose ground is younger than the maps has a stretch with no reading at all
  if (parts.filter((s) => s.code === NONE).reduce((sum, s) => sum + s.x1 - s.x0, 0) > 0.1) key += ' Hatching is no record.';
  return { kind: 'sea', parts, mark: within(age), key };
}

function periodStrip(age) {
  return {
    kind: 'periods', parts: PERIODS.map((p) => ({ color: p.color, x0: p.x0, x1: p.x1 })),
    mark: ageToX(age), key: 'The last billion years.',
  };
}

// age: million years before today, negative ahead, already snapped to what the page shows.
// pin: null, or the page's pin: { name, context?, subject?, lat, until }. latThen: its latitude at this
// age, or null where the model or the scenarios do not carry it.
// sea: null, or { then, summary } as the card has it. reads, ages: the pin's sea history and the ages
// of its maps, for the strip.
// scenario: null, or the picked scenario: { name, note }.
export function postcardWords({ age, pin = null, latThen = null, sea = null, reads = null, ages = null, scenario = null }) {
  const ahead = age < 0;
  const when = ageWords(age);
  // ahead of today: what the picked scenario does, or until the fork what three of the four share
  const told = ahead ? scenario ?? (-age <= FORK ? NEAR_FUTURE : null) : null;
  let out;
  if (pin) {
    const line = ahead ? postcardLineAhead(pin, -age, latThen, scenario?.name ?? null) : postcardLine(pin, age, latThen, sea);
    // The strip is the place's own record of land and sea when that record reaches this moment.
    // Before its oldest map, or before its ground existed, it is the timeline itself.
    const read = !ahead && reads && ages ? readingAt(reads, ages, age) : null;
    out = {
      title: pin.name, context: pin.context ?? '', when, chip: null,
      sentence: line.text, more: ahead && !line.missing ? told?.note ?? '' : '', caveat: ahead ? NOT_A_FORECAST : line.sure,
      strip: ahead ? null : (read !== null && read !== NONE ? seaStrip(reads, ages, age) : periodStrip(age)),
    };
  } else if (ahead) {
    out = {
      title: when, context: '', when: told?.name ?? 'Ahead of today', chip: null,
      sentence: told?.note ?? '', more: '', caveat: NOT_A_FORECAST, strip: null,
    };
  } else {
    const period = periodAt(age);
    out = {
      title: when, context: '', when: period.name, chip: period.color,
      sentence: PERIOD_NOTES[period.name]?.note ?? '', more: '', caveat: age > 540 ? howSure(age) : '',
      strip: periodStrip(age),
    };
  }
  const place = [out.title, out.context].filter(Boolean).join(', ');
  out.alt = ['Postcard', `${place}. ${out.when}.`, out.sentence, out.more, out.caveat].filter(Boolean).join(' ').replace('Postcard ', 'Postcard: ');
  out.file = `drifting-plates-${slug(pin ? `${pin.name} ${when}` : `${when} ${out.when === when ? '' : out.when}`).slice(0, 80).replace(/-+$/, '')}.jpg`;
  return out;
}

// ---------- drawing ----------

const INK = '#1b1d1e';
const INK_SOFT = '#2e3437';
const PAPER = '#fbfaf7';
const TABLE = '#dde2e3';
const TABLE_FRONT = '#cad0d1';
const ACCENT = '#b93a1a';
const SEA = { [NONE]: null, [LAND]: '#e9dfbd', [SHORE]: 'shore', [SHALLOW]: '#9fd6ca', [DEEP]: '#1a6074', [ICE]: '#ffffff' };
const DISPLAY = "'Bricolage Grotesque Variable', 'Bricolage Grotesque', 'Arial Narrow', system-ui, sans-serif";
const TEXT = "'Instrument Sans Variable', 'Instrument Sans', system-ui, -apple-system, 'Segoe UI', sans-serif";

// The faces a postcard is set in, as the page's own stylesheet names them: asked for before drawing,
// since a canvas draws with whatever is loaded at that moment and says nothing if a face is missing.
export const FACES = [`800 70px ${DISPLAY}`, `500 21px ${TEXT}`, `600 21px ${TEXT}`, `700 16px ${TEXT}`];

// The card, in the postcard's own units. It sits on the table at a slight tilt, like the page's paper tags.
const CARD = { x: 636, y: 52, width: 508, height: 520, tilt: -1.5, pad: [30, 34, 26, 34] };
const STILL = { x: 36, y: 30, side: 548 };
export const STILL_SIDE = STILL.side;

// Sizes to try, largest first. The title is set as large as its own words allow, with the time under it
// in step. Then the sentences are set as large as the room left allows.
const TITLES = [[70, 31], [62, 29], [54, 27], [46, 25], [40, 23], [34, 21], [30, 19]];
const BODIES = [[21, 16], [20, 16], [19, 15], [18, 15], [17, 14], [16, 14], [15, 13]];

function spaced(c, px) {
  if ('letterSpacing' in c) c.letterSpacing = `${px}px`;      // where a browser has no letter spacing for canvas, the type is set a little wider
}

// Breaks text into lines no wider than `width`: at spaces, and after a hyphen inside a long name.
// A piece wider than the line stays whole.
export function wrap(measure, text, width) {
  const lines = [];
  let line = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const pieces = word.match(/[^-]+-?|-/g);
    pieces.forEach((piece, i) => {
      const tried = line ? `${line}${i ? '' : ' '}${piece}` : piece;
      if (line && measure(tried) > width) {
        lines.push(line);
        line = piece;
      } else line = tried;
    });
  }
  if (line) lines.push(line);
  return lines;
}

// Sets every block of the card at the sizes given, and says how tall the result is.
function setCard(c, words, [title, when], [body, small], width) {
  const measure = (font, spacing) => (text) => {
    c.font = font;
    spaced(c, spacing);
    return c.measureText(text).width;
  };
  const blocks = [];
  const titleFont = `800 ${title}px ${DISPLAY}`;
  const titleLines = wrap(measure(titleFont, -title / 35), words.title, width);
  blocks.push({ lines: titleLines, font: titleFont, spacing: -title / 35, leading: title * 0.96, color: INK, gap: 0 });
  if (words.context) {
    const font = `600 ${body}px ${TEXT}`;
    blocks.push({ lines: wrap(measure(font, 0), words.context, width), font, spacing: 0, leading: body * 1.3, color: INK_SOFT, gap: body * 0.35 });
  }
  const whenFont = `800 ${when}px ${DISPLAY}`;
  const chip = words.chip ? when * 0.62 : 0;
  blocks.push({ lines: wrap(measure(whenFont, -when / 52), words.when, width - (chip ? chip + 10 : 0)), font: whenFont, spacing: -when / 52, leading: when * 1.05, color: words.chip ? INK : ACCENT, gap: body * 0.62, chip: words.chip, chipSide: chip });
  for (const [text, color] of [[words.sentence, INK], [words.more, INK_SOFT]]) {
    if (!text) continue;
    const font = `500 ${body}px ${TEXT}`;
    blocks.push({ lines: wrap(measure(font, 0), text, width), font, spacing: 0, leading: body * 1.36, color, gap: body * 0.6 });
  }
  if (words.caveat) {
    const font = `500 ${small}px ${TEXT}`;
    blocks.push({ lines: wrap(measure(font, 0), words.caveat, width), font, spacing: 0, leading: small * 1.36, color: INK_SOFT, gap: small * 0.55 });
  }
  const height = blocks.reduce((sum, b) => sum + b.gap + b.lines.length * b.leading, 0);
  const widths = titleLines.map(measure(titleFont, -title / 35));
  return { blocks, height, titleLines: titleLines.length, widest: Math.max(...widths), lastLine: widths[widths.length - 1] };
}

// The largest setting of the card that fits `room`: first a title its own words allow, two lines at
// the large sizes and three below, then sentences to fit. A title steps down again only if nothing fits.
function fitCard(c, words, width, room) {
  let set = null;
  for (const title of TITLES) {
    const tried = setCard(c, words, title, BODIES[BODIES.length - 1], width);
    if (tried.titleLines > (title[0] >= 54 ? 2 : 3) || tried.widest > width) continue;
    // a last line of one short word, as "W" under a pair of coordinates: a size down usually takes it up
    if (tried.titleLines > 1 && tried.lastLine < width * 0.28 && title !== TITLES[TITLES.length - 1]) continue;
    for (const body of BODIES) {
      set = setCard(c, words, title, body, width);
      if (set.height <= room) return { ...set, fits: true };
    }
  }
  return { ...(set ?? setCard(c, words, TITLES[TITLES.length - 1], BODIES[BODIES.length - 1], width)), fits: false };
}

function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

// The site's mark, as public/icon.svg draws it: a globe parting along a stepped ridge.
function mark(c, x, y, side) {
  c.save();
  c.translate(x, y);
  c.scale(side / 64, side / 64);
  c.fillStyle = '#e2522c';
  c.beginPath();
  c.arc(32, 32, 25.5, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#1a6074';
  c.translate(-4, 0);
  c.fill(new Path2D('M36 5.30V24H28V40H32V59.00A27 27 0 1 1 36 5.30Z'));
  c.translate(8, 0);
  c.fill(new Path2D('M36 5.30A27 27 0 0 1 32 59.00V40H28V24H36Z'));
  c.restore();
}

function strip(c, s, x, y, width, height) {
  c.save();
  roundRect(c, x, y, width, height, 3);
  c.clip();
  c.fillStyle = PAPER;
  c.fillRect(x, y, width, height);
  for (const part of s.parts) {
    const x0 = x + part.x0 * width;
    const w = Math.max(0.5, (part.x1 - part.x0) * width);
    const fill = s.kind === 'sea' ? SEA[part.code] : part.color;
    if (fill === null) {
      // no map for this stretch: left as paper, hatched
      c.strokeStyle = 'rgba(27, 29, 30, 0.2)';
      c.lineWidth = 1;
      for (let d = -height; d < w + height; d += 5) {
        c.beginPath();
        c.moveTo(x0 + d, y + height);
        c.lineTo(x0 + d + height, y);
        c.stroke();
      }
    } else if (fill === 'shore') {
      c.fillStyle = SEA[LAND];
      c.fillRect(x0, y, w, height);
      c.save();
      c.beginPath();
      c.rect(x0, y, w, height);
      c.clip();
      c.strokeStyle = SEA[SHALLOW];
      c.lineWidth = 3;
      for (let d = -height; d < w + height; d += 8.5) {
        c.beginPath();
        c.moveTo(x0 + d, y + height);
        c.lineTo(x0 + d + height, y);
        c.stroke();
      }
      c.restore();
    } else {
      c.fillStyle = fill;
      c.fillRect(x0, y, w + 0.5, height);
    }
  }
  c.restore();
  c.strokeStyle = INK;
  c.lineWidth = 1;
  roundRect(c, x + 0.5, y + 0.5, width - 1, height - 1, 3);
  c.stroke();
  if (s.mark !== null) {
    // this moment: a tick through the strip, with a head above it
    const at = Math.max(x + 2, Math.min(x + width - 2, x + s.mark * width));
    c.fillStyle = INK;
    c.fillRect(at - 1.25, y - 5, 2.5, height + 9);
    c.beginPath();
    c.moveTo(at - 6, y - 11);
    c.lineTo(at + 6, y - 11);
    c.lineTo(at, y - 3);
    c.closePath();
    c.fill();
  }
}

// canvas: where to draw. words: from postcardWords. still: a square picture of the globe, or null if
// one could not be made. scale: device pixels to one of the postcard's units.
export function drawPostcard(canvas, words, still, scale = 2) {
  canvas.width = POSTCARD.width * scale;
  canvas.height = POSTCARD.height * scale;
  const c = canvas.getContext('2d');
  c.setTransform(scale, 0, 0, scale, 0, 0);
  c.textBaseline = 'alphabetic';

  // the table, with its far edge behind the globe
  c.fillStyle = TABLE;
  c.fillRect(0, 0, POSTCARD.width, POSTCARD.height);
  c.fillStyle = TABLE_FRONT;
  c.fillRect(0, POSTCARD.height * 0.66, POSTCARD.width, POSTCARD.height * 0.34);

  if (still) {
    // the globe's shadow on the table, then the globe
    c.save();
    c.translate(STILL.x + STILL.side / 2, STILL.y + STILL.side - 14);
    c.scale(1, 0.14);
    const shade = c.createRadialGradient(0, 0, 0, 0, 0, 200);
    shade.addColorStop(0, 'rgba(20, 30, 34, 0.36)');
    shade.addColorStop(0.68, 'rgba(20, 30, 34, 0)');
    c.fillStyle = shade;
    c.fillRect(-200, -200, 400, 400);
    c.restore();
    c.imageSmoothingQuality = 'high';
    c.drawImage(still, STILL.x, STILL.y, STILL.side, STILL.side);
  }

  // the card
  const [top, right, bottom, left] = CARD.pad;
  const inner = CARD.width - left - right;
  c.save();
  c.translate(CARD.x + CARD.width / 2, CARD.y + CARD.height / 2);
  c.rotate((CARD.tilt * Math.PI) / 180);
  c.translate(-CARD.width / 2, -CARD.height / 2);
  c.fillStyle = INK;
  roundRect(c, 0, 6, CARD.width, CARD.height, 5);
  c.fill();
  c.fillStyle = PAPER;
  roundRect(c, 0, 0, CARD.width, CARD.height, 5);
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 1.5;
  c.stroke();

  // its head: whose card this is
  c.fillStyle = INK;
  c.font = `800 21px ${DISPLAY}`;
  spaced(c, -0.3);
  c.fillText('Drifting Plates', left, top + 17);
  mark(c, CARD.width - right - 28, top - 5, 28);

  // its foot: the strip and its key, and where the card came from
  let foot = CARD.height - bottom;
  c.font = `700 16px ${TEXT}`;
  spaced(c, 0);
  c.textAlign = 'right';
  c.fillText(SITE, CARD.width - right, foot);
  c.textAlign = 'left';
  if (words.strip) {
    c.font = `500 15px ${TEXT}`;
    c.fillStyle = INK_SOFT;
    const room = inner - c.measureText(SITE).width - 26;
    const key = wrap((text) => c.measureText(text).width, words.strip.key, room);
    key.forEach((line, i) => c.fillText(line, left, foot - (key.length - 1 - i) * 19));
    foot -= key.length * 19 + 9;
    strip(c, words.strip, left, foot - 20, inner, 20);
    foot -= 20 + 13;       // and room for the head of the mark
  } else foot -= 22;

  // what it says, at the largest size that fits between the head and the foot
  const first = top + 22 + 20;
  const room = foot - 12 - first;
  const set = fitCard(c, words, inner, room);
  let y = first;
  for (const block of set.blocks) {
    y += block.gap;
    c.font = block.font;
    spaced(c, block.spacing);
    for (const line of block.lines) {
      y += block.leading;
      let x = left;
      if (block.chip) {
        const side = block.chipSide;
        c.fillStyle = block.chip;
        c.fillRect(x, y - side * 1.02, side, side);
        c.strokeStyle = INK;
        c.lineWidth = 1.25;
        c.strokeRect(x + 0.6, y - side * 1.02 + 0.6, side - 1.2, side - 1.2);
        x += side + 10;
      }
      c.fillStyle = block.color;
      c.fillText(line, x, y - block.leading * 0.2);
    }
  }
  spaced(c, 0);
  c.restore();
  return { fits: set.fits, title: set.blocks[0].font, sentences: set.blocks[set.blocks.length - 1].font };
}
