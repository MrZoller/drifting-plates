// The postcard: what it says for a place and a time, and how its words are set.
//
// The picture itself is drawn in a browser and tried there (passes/postcard.py). Here: the words.
// They must be the site's own sentences, and keep the site's own rules about how sure it is.

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { POSTCARD, postcardWords, wrap } from '../src/postcard.js';
import { PERIODS, ageToX, ageWords } from '../src/time.js';
import { PERIOD_NOTES } from '../src/period-notes.js';
import { NEAR_FUTURE, NOT_A_FORECAST, SCENARIOS } from '../src/scenarios.js';
import { howSure, postcardLine, postcardLineAhead, readout, readoutAhead } from '../src/readout.js';
import { DEEP, ICE, LAND, NONE, SHALLOW, SHORE } from '../src/sea.js';

const pin = { name: 'San Antonio', context: 'Texas, United States', lat: 29.42, until: 1000 };
// a sea history on eleven maps, 0 to 50 million years ago: land, then shore, then sea, with ice at the end
const ages = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50];
const reads = [LAND, LAND, SHORE, SHALLOW, SHALLOW, DEEP, DEEP, SHALLOW, LAND, ICE, ICE];
const aurica = SCENARIOS.find((s) => s.key === 'aurica');

test('a pinned place in the past: its name, the time, where it sat, and its own record of land and sea', () => {
  const said = postcardWords({ age: 20, pin, latThen: 31.2, sea: { then: SHALLOW, summary: '' }, reads, ages });
  assert.equal(said.title, 'San Antonio');
  assert.equal(said.context, 'Texas, United States');
  assert.equal(said.when, '20 million years ago');
  assert.equal(said.sentence, 'About 31° north of the equator. It lay under a shallow sea.');
  assert.equal(said.caveat, '', 'the last 180 million years need no caveat');
  assert.equal(said.strip.kind, 'sea');
  assert.equal(said.strip.key, 'Teal is when it was under the sea. White is ice.');
  assert.ok(said.strip.mark > 0 && said.strip.mark < 1, 'this moment is marked inside the strip');
  // the strip runs from the oldest map at its left to today at its right, with no gap and no overlap
  const parts = said.strip.parts;
  assert.ok(Math.abs(parts[0].x1 - 1) < 1e-9 && Math.abs(parts[parts.length - 1].x0) < 1e-9);
  for (let i = 1; i < parts.length; i += 1) assert.ok(Math.abs(parts[i].x1 - parts[i - 1].x0) < 1e-9);
  assert.deepEqual(parts.map((p) => p.code), [LAND, SHORE, SHALLOW, DEEP, SHALLOW, LAND, ICE]);
});

test('the sentence is the card\'s own, without the name and time the postcard already carries', () => {
  const sea = { then: LAND, summary: '' };
  const card = readout(pin, 250, 4.2, sea).main;
  const line = postcardLine(pin, 250, 4.2, sea);
  assert.equal(card, '250 million years ago, San Antonio sat about 4° north of the equator, in the tropics. It was dry land.');
  assert.equal(line.text, 'About 4° north of the equator, in the tropics. It was dry land.');
  assert.equal(line.sure, howSure(250));
  assert.ok(readout(pin, 250, 4.2, sea).note.endsWith(howSure(250)), 'the same sentence the card ends its note with');
});

test('how sure a position is goes on the postcard too', () => {
  assert.equal(postcardWords({ age: 100, pin, latThen: 30 }).caveat, '');
  assert.match(postcardWords({ age: 250, pin, latThen: 4 }).caveat, /latitude is known from rock magnetism/);
  assert.equal(postcardWords({ age: 700, pin, latThen: -20 }).caveat, 'Positions this old are inferred from sparse evidence.');
  assert.equal(postcardWords({ age: 700 }).caveat, 'Positions this old are inferred from sparse evidence.', 'with no pin as well');
  assert.equal(postcardWords({ age: 250 }).caveat, '', 'the sentence about one place\'s latitude is not said of the whole globe');
});

test('today: where the place is, and the line on its whole record', () => {
  const summary = 'Under the sea for about 200 million of the last 540 million years.';
  const said = postcardWords({ age: 0, pin, latThen: 29.42, sea: { then: LAND, summary }, reads, ages });
  assert.equal(said.when, 'Today');
  assert.equal(said.sentence, `About 29° north of the equator. ${summary}`);
  assert.equal(said.strip.kind, 'sea');
  assert.equal(said.strip.mark, 1, 'today is the strip\'s right edge');
});

test('ahead of today a postcard is one scenario, in the conditional, and says it is not a forecast', () => {
  const said = postcardWords({ age: -150, pin, latThen: 12.3, scenario: aurica });
  assert.equal(said.when, '150 million years ahead');
  assert.equal(said.sentence, 'In the Aurica scenario, it would sit about 12° north of the equator, in the tropics.');
  assert.equal(said.more, aurica.note);
  assert.equal(said.caveat, NOT_A_FORECAST);
  assert.equal(said.strip, null, 'the record of land and sea is of the past');
  assert.ok(readoutAhead(pin, 150, 12.3, 'Aurica').main.includes('would sit about 12° north of the equator, in the tropics'), 'the card\'s own words');
  // before the scenarios part
  const near = postcardWords({ age: -20, pin, latThen: 30 });
  assert.equal(near.sentence, 'On the path three of the four scenarios share, it would sit about 30° north of the equator.');
  assert.equal(near.more, NEAR_FUTURE.note);
  assert.equal(near.caveat, NOT_A_FORECAST);
  // with no pin
  const globe = postcardWords({ age: -150, scenario: aurica });
  assert.deepEqual([globe.title, globe.when, globe.sentence, globe.caveat], ['150 million years ahead', 'Aurica', aurica.note, NOT_A_FORECAST]);
  assert.deepEqual([postcardWords({ age: -20 }).when, postcardWords({ age: -20 }).sentence], [NEAR_FUTURE.name, NEAR_FUTURE.note]);
  for (const age of [-1, -20, -25, -26, -150, -250]) {
    for (const p of [null, pin]) assert.equal(postcardWords({ age, pin: p, latThen: 10, scenario: age < -25 ? aurica : null }).caveat, NOT_A_FORECAST, `${age}`);
  }
});

test('a place the scenarios do not carry, and ground that did not exist yet, say so', () => {
  const adrift = postcardWords({ age: -150, pin: { ...pin, name: 'Honolulu' }, latThen: null, scenario: aurica });
  assert.match(adrift.sentence, /^The scenarios do not say where Honolulu goes\./);
  assert.equal(adrift.more, '', 'no account of the scenario follows a place it does not move');
  assert.equal(postcardLineAhead(pin, 150, null, 'Aurica').missing, true);
  const young = { name: 'Honolulu', context: 'Hawaii, United States', lat: 21.3, until: 83 };
  const before = postcardWords({ age: 250, pin: young, latThen: null, sea: { then: null, summary: '' }, reads: [LAND, NONE, NONE, NONE, NONE, NONE, NONE, NONE, NONE, NONE, NONE], ages });
  assert.equal(before.sentence, 'This ground did not exist yet. The crust under Honolulu formed 83 million years ago, as far as the model follows it.');
  assert.equal(before.caveat, '');
  assert.equal(before.strip.kind, 'periods', 'its own record does not reach this moment, so the strip is the timeline');
  assert.equal(before.strip.mark, ageToX(250));
});

test('the strip is the place\'s own record only where that record reaches the moment', () => {
  const sea = { then: null, summary: '' };
  assert.equal(postcardWords({ age: 20, pin, latThen: 30, sea, reads, ages }).strip.kind, 'sea');
  assert.equal(postcardWords({ age: 50, pin, latThen: 30, sea, reads, ages }).strip.kind, 'sea', 'at the oldest map');
  assert.equal(postcardWords({ age: 700, pin, latThen: 30, sea, reads, ages }).strip.kind, 'periods', 'before the oldest map');
  assert.equal(postcardWords({ age: 20, pin, latThen: 30 }).strip.kind, 'periods', 'before the sea history has loaded');
  const blank = [LAND, NONE, NONE, NONE, NONE, NONE, NONE, NONE, NONE, NONE, NONE];
  assert.equal(postcardWords({ age: 20, pin, latThen: 30, sea, reads: blank, ages }).strip.kind, 'periods', 'where the maps have no reading for it');
  const today = postcardWords({ age: 0, pin, latThen: 30, sea, reads: blank, ages }).strip;
  assert.equal(today.key, 'Sand is when it was dry land. Hatching is no record.');
});

test('with no pin the postcard is of the time: its period, and that period\'s note', () => {
  const said = postcardWords({ age: 250 });
  assert.deepEqual([said.title, said.context, said.when, said.chip], ['250 million years ago', '', 'Triassic', '#812B92']);
  assert.equal(said.sentence, PERIOD_NOTES.Triassic.note);
  assert.equal(said.strip.kind, 'periods');
  assert.equal(said.strip.parts.length, PERIODS.length);
  assert.equal(said.strip.mark, ageToX(250));
  assert.equal(postcardWords({ age: 0 }).title, 'Today');
  for (const p of PERIODS) {
    const mid = (p.base + p.top) / 2;
    const words = postcardWords({ age: mid });
    assert.equal(words.when, p.name);
    assert.ok(words.sentence.length > 40, `${p.name} has its note`);
  }
});

test('the words read aloud say everything the picture says', () => {
  const said = postcardWords({ age: 250, pin, latThen: 4.2, sea: { then: LAND, summary: '' }, reads, ages });
  assert.equal(said.alt, `Postcard: San Antonio, Texas, United States. 250 million years ago. About 4° north of the equator, in the tropics. It was dry land. ${howSure(250)}`);
  const ahead = postcardWords({ age: -150, pin, latThen: 12, scenario: aurica });
  assert.ok(ahead.alt.includes(aurica.note) && ahead.alt.endsWith(NOT_A_FORECAST));
  assert.equal(postcardWords({ age: 250 }).alt, `Postcard: 250 million years ago. Triassic. ${PERIOD_NOTES.Triassic.note}`);
});

test('a postcard\'s file is named for its place and time, in letters any device will take', () => {
  const name = (o) => postcardWords(o).file;
  assert.equal(name({ age: 250, pin, latThen: 4 }), 'drifting-plates-san-antonio-250-million-years-ago.jpg');
  assert.equal(name({ age: 0, pin, latThen: 29 }), 'drifting-plates-san-antonio-today.jpg');
  assert.equal(name({ age: 250 }), 'drifting-plates-250-million-years-ago-triassic.jpg');
  assert.equal(name({ age: -150, scenario: aurica }), 'drifting-plates-150-million-years-ahead-aurica.jpg');
  assert.equal(name({ age: 90, pin: { ...pin, name: 'São Paulo' }, latThen: -30 }), 'drifting-plates-sao-paulo-90-million-years-ago.jpg');
  assert.equal(name({ age: 90, pin: { ...pin, name: '東京' }, latThen: 30 }), 'drifting-plates-90-million-years-ago.jpg', 'a name with no Latin letters leaves the time');
  assert.equal(name({ age: 66, pin: { ...pin, name: '20.5° N, 89.9° W' }, latThen: 24 }), 'drifting-plates-20-5-n-89-9-w-66-million-years-ago.jpg');
  const long = name({ age: 90, pin: { ...pin, name: 'Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch and the village next to it as well' }, latThen: 50 });
  assert.match(long, /^drifting-plates-[a-z0-9-]+\.jpg$/);
  assert.ok(long.length <= 100 && !long.includes('--') && !long.includes('-.jpg'), long);
});

test('a long name breaks at its spaces and after its hyphens, and nowhere else', () => {
  const letters = (text) => text.length;
  assert.deepEqual(wrap(letters, 'San Antonio', 20), ['San Antonio']);
  assert.deepEqual(wrap(letters, 'San Antonio', 8), ['San', 'Antonio']);
  assert.deepEqual(wrap(letters, 'Saint-Pierre-des-Corps-sur-Loire', 18), ['Saint-Pierre-des-', 'Corps-sur-Loire']);
  assert.deepEqual(wrap(letters, 'Stoke-on-Trent upon Sea', 12), ['Stoke-on-', 'Trent upon', 'Sea']);
  assert.deepEqual(wrap(letters, 'Thiruvananthapuram', 8), ['Thiruvananthapuram'], 'one word is never cut');
  assert.deepEqual(wrap(letters, '  two   spaces ', 20), ['two spaces']);
  assert.deepEqual(wrap(letters, '', 20), []);
});

test('the postcard is the shape link previews use, and is made without asking any server for anything', () => {
  assert.deepEqual(POSTCARD, { width: 1200, height: 630 });
  const source = fs.readFileSync(new URL('../src/postcard.js', import.meta.url), 'utf8');
  for (const never of ['fetch(', 'XMLHttpRequest', 'sendBeacon', 'new Image', 'import(']) assert.ok(!source.includes(never), `postcard.js does not use ${never}`);
  const main = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const making = main.slice(main.indexOf('function stillOfGlobe'), main.indexOf('// Hands the link to this view'));
  assert.ok(!making.includes('fetch(') && making.includes("canvas.toBlob(done, 'image/jpeg'"), 'the picture is made on the device');
  // a time ahead of today is worded by ageWords the same way everywhere
  assert.equal(postcardWords({ age: -150, scenario: aurica }).title, ageWords(-150));
});

test('the Share control opens a sheet with the link and the postcard, and puts the stage back after its still', () => {
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /<button type="button" class="link" id="share" aria-haspopup="dialog">Share<\/button>/);
  const sheet = html.slice(html.indexOf('<dialog id="share-sheet"'), html.indexOf('</dialog>', html.indexOf('<dialog id="share-sheet"')));
  assert.match(sheet, /aria-labelledby="share-title"/);
  assert.match(sheet, /<button type="button" class="primary" id="share-link">Copy link<\/button>/);
  assert.match(sheet, /<button type="button" class="quiet" id="save-postcard" disabled>Save image<\/button>/, 'nothing to save until the postcard is drawn');
  assert.match(sheet, /id="share-note" role="status"/);
  const main = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const still = main.slice(main.indexOf('function stillOfGlobe'), main.indexOf('// What the postcard says'));
  assert.match(still, /finally \{\s*Object\.assign\(globe\.view, view\);[\s\S]*globe\.resize\(r\.width, r\.height, pixelRatio\);[\s\S]*overlay\.resize\(r\.width, r\.height, pixelRatio\);/, 'whatever happens, the globe is back at its size and facing');
  // a postcard is of one moment: opening the sheet stops time, and the picture waits for the frame to come to rest
  assert.match(main, /function openShare\(\) \{\s*if \(state\.playing\) stopPlaying\(\);/);
  assert.match(main, /const atRest = !moving && !state\.playing && state\.age === state\.target && sketch\.shown === wantSketch && \(Boolean\(state\.pin\) \|\| !viewMoving\);/);
  // a pin placed by location: the sheet says the link leaves it out and the picture does not
  assert.match(main, /Your location is not in it\. The picture does show your pin, and it goes only where you send it\./);
});

test('the keys that move time yield to every sheet, the Share sheet with them', () => {
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const main = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.ok((html.match(/<dialog /g) ?? []).length >= 4 && html.includes('<dialog id="share-sheet"'));
  const onKey = main.slice(main.indexOf('const onKey = (e) => {'), main.indexOf("window.addEventListener('keydown', onKey)"));
  // One test for any open sheet, so that a sheet added later cannot be left out of a list of names.
  assert.match(onKey, /document\.querySelector\('dialog\[open\]'\)\) return;/);
  assert.ok(onKey.indexOf("dialog[open]") < onKey.indexOf('stepTime('), 'the sheet is asked about before any key moves time');
  assert.equal((main.match(/showModal\(\)/g) ?? []).length >= 4, true, 'every sheet is opened as a modal dialog, which is what the test above looks for');
  assert.equal(/\.show\(\)/.test(main), false);
});

test('a postcard on show is made again whenever the page asks for a frame, and time does not start under the sheet', () => {
  const main = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const body = (name) => {
    const from = main.indexOf(`function ${name}(`);
    assert.ok(from >= 0, name);
    return main.slice(from, main.indexOf('\n}\n', from));
  };
  // One rule in one place: no arrival of late data has to remember the postcard.
  assert.match(body('requestFrame'), /card\.fresh = false;/);
  assert.ok(main.indexOf('const card = {') < main.indexOf('function requestFrame('), 'the card exists before anything can ask for a frame');
  assert.equal((main.match(/card\.fresh = false/g) ?? []).length, 3, 'the rule, a frame that is not at rest, and the sheet opening: nowhere else');
  // The loop's own next frame, asked for because something is still moving, is not a change to the picture.
  assert.doesNotMatch(body('nextFrame'), /card\./);
  assert.match(main, /if \(moving \|\| viewMoving\) nextFrame\(\);/);
  // The camera is told apart from the picture: a postcard of a pinned place faces the pin and does not wait for it.
  assert.match(main, /const atRest = !moving && [^;]*\(Boolean\(state\.pin\) \|\| !viewMoving\);/);
  for (const turn of ['controls.step(dt)', 'state.flight && stepFlight(dt)']) assert.ok(main.includes(`if (${turn}) viewMoving = true;`), turn);
  // One postcard is drawn at a time, and one overtaken while it was drawn is shown but not handed over.
  assert.match(main, /if \(atRest && !card\.fresh && !card\.busy\) \{/);
  const make = body('makePostcard');
  assert.ok(make.indexOf('if (!card.fresh) return;') > make.indexOf('el.postcard.src = card.url;') && make.indexOf('if (!card.fresh) return;') < make.indexOf('card.file = new File('));
  assert.match(make, /finally \{\s*card\.busy = false;\s*if \(card\.open && !card\.fresh\) nextFrame\(\);/);
  // A postcard that no longer matches the page cannot be saved while the next is drawn.
  assert.match(main, /if \(!card\.fresh && card\.file\) holdPostcard\(\);/);
  assert.match(body('holdPostcard'), /card\.file = null;[\s\S]*disabled = true;/);
  assert.match(body('savePostcard'), /if \(!file\) return;/);
  // Time: a run set up before the sheet opened is dropped, and the untouched globe's turn holds still.
  const play = body('play');
  assert.ok(play.indexOf('if (card.open) return;') >= 0 && play.indexOf('if (card.open) return;') < play.indexOf('touched()'), 'before play does anything else');
  assert.match(main, /if \(state\.idle && !reducedMotion\.matches && !card\.open\) \{/);
  // The region under a place's name arrives late without a frame of its own.
  assert.match(body('fillContext'), /if \(card\.open\) requestFrame\(\);/);
});
