// The sea floor colored by its age, within the plates view: its colors and key, its picture of ages,
// its two switches, when it is fetched, and what the site says of where the ages come from.

import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { FLOOR_AGE_KEY_MY, FLOOR_AGE_STOPS, rampGlsl } from '../src/globe/tints.js';
import { LIMITS } from '../src/limits.js';
import { ageOf, agesReader, floorAgeLine, pixelOf } from '../src/floor-age.js';
import { readout } from '../src/readout.js';
import { DEEP, LAND } from '../src/sea.js';
import { STORIES } from '../src/stories.js';

const read = (name) => fs.readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
const bytes = (name) => fs.readFileSync(new URL(`../${name}`, import.meta.url));
const json = (name) => JSON.parse(read(name));
const DATA = 'public/data/v1/';

// How light a color is, as the eye weighs red, green and blue (WCAG's relative luminance).
function lightness(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// ---- the colors and their key

test('the colors of the sea floor run from pale to dark, so the order reads without telling the hues apart', () => {
  const ages = FLOOR_AGE_STOPS.map(([age]) => age);
  assert.equal(ages[0], 0, 'the first color is new floor');
  assert.deepEqual(ages, [...ages].sort((a, b) => a - b));
  assert.equal(new Set(ages).size, ages.length);
  const light = FLOOR_AGE_STOPS.map(([, hex]) => lightness(hex));
  light.slice(1).forEach((l, i) => assert.ok(l < light[i] * 0.86, `the stop at ${ages[i + 1]} is plainly darker than the one before`));
  assert.ok(light[0] / light.at(-1) > 12, 'new floor and the oldest are far apart');
  // the ramp holds its last color past its last stop: older floor is not drawn as anything else
  const glsl = rampGlsl('floorTint', FLOOR_AGE_STOPS);
  assert.equal((glsl.match(/clamp\(/g) ?? []).length, FLOOR_AGE_STOPS.length - 1);
  assert.match(glsl, /clamp\(\(v - 140\.0\) \/ 40\.0, 0\.0, 1\.0\)\);\n {4}return c;/);
});

test('the key on the page is those colors, and ends where they end', () => {
  assert.equal(FLOOR_AGE_KEY_MY, 180);
  assert.equal(FLOOR_AGE_STOPS.at(-1)[0], FLOOR_AGE_KEY_MY);
  const css = read('src/styles.css');
  const percent = (age) => `${Number((age / FLOOR_AGE_KEY_MY * 100).toFixed(2))}%`;
  const gradient = `linear-gradient(to right, ${FLOOR_AGE_STOPS.map(([age, hex]) => `${hex} ${percent(age)}`).join(', ')})`;
  assert.ok(css.includes(`.age-bar { display: inline-block; width: 80px; height: 10px; border: 1px solid var(--ink); background: ${gradient}; }`), 'the bar is drawn from the same stops');
  const html = read('index.html');
  assert.match(html, /<span class="age-key" id="floor-key" hidden><span>Sea floor: new<\/span><i class="age-bar" aria-hidden="true"><\/i><span>180 million years or more<\/span><\/span>/);
  // the narrowest phones get a shorter bar, and that rule comes after the one it changes
  assert.ok(css.indexOf('@media (max-width: 379px) { .age-bar { width: 60px; } }') > css.indexOf('.age-bar { display: inline-block;'));
});

test('the key takes the place of the key to the paths wherever it would cost the globe a row', () => {
  const html = read('index.html');
  const legend = html.slice(html.indexOf('id="plates-legend"'), html.indexOf('id="sketch-legend"'));
  assert.ok(legend.indexOf('id="floor-key"') < legend.indexOf('Ridge'), 'it comes first in the plates view\'s key');
  assert.match(legend, /<span class="path-key"><svg[^]*?Path over 10 million years/);
  const css = read('src/styles.css');
  // only from 1,404 px wide is there room for both keys on the row the keys already take
  assert.match(css, /@media \(max-width: 1403px\), \(max-height: 519px\) \{\n {2}\.plates-legend:has\(#floor-key:not\(\[hidden\]\)\) \.path-key \{ display: none; \}\n\}/);
  assert.match(css, /\.age-key\[hidden\] \{ display: none; \}/);
});

// ---- the picture of ages

test('the picture of ages is the lossless picture its notes describe', () => {
  const meta = json(`${DATA}floor-age.json`);
  assert.equal(meta.file, 'floor-age.webp');
  assert.deepEqual(meta.size, [2048, 1024]);
  assert.equal(meta.age_step, 1.4);
  assert.ok(255 * meta.age_step > json('../pipeline/results/floor_age.json').oldest_my, 'one byte reaches past the oldest floor');
  const picture = bytes(`${DATA}floor-age.webp`);
  assert.equal(picture.toString('latin1', 0, 4), 'RIFF');
  assert.equal(picture.toString('latin1', 8, 16), 'WEBPVP8L', 'stored without loss: a lossy picture would move the ages');
  const bits = picture.readUInt32LE(21);
  assert.deepEqual([(bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1], meta.size);
  // the same size and layout as the relief picture, so the plates carry both the same way
  assert.match(meta.layout, /rows north to south, columns from 180 west/);
  const manifest = json(`${DATA}manifest.json`);
  assert.equal(manifest.files['floor-age.webp'].sha256, crypto.createHash('sha256').update(picture).digest('hex'));
  assert.ok(manifest.files['floor-age.webp'].bytes < 300_000);
});

test('the build recorded how well the picture keeps the grid, and how far the plate model differs from it', () => {
  const r = json('../pipeline/results/floor_age.json');
  assert.equal(r.source, 'age.2020.1.GTS2012.6m.nc');
  assert.match(r.sha256, /^[0-9a-f]{64}$/);
  assert.match(read('../pipeline/floor_age.py'), new RegExp(`SHA256 = '${r.sha256}'`), 'the step refuses any other file');
  assert.ok(r.share_of_globe_with_an_age > 0.5 && r.share_of_globe_with_an_age < 0.65);
  assert.ok(r.picture_against_grid_my.median < 0.5 && r.picture_against_grid_my.within_3_my > 0.99);
  const model = r.the_model_against_the_grid_my;
  assert.ok(model.spots > 400_000 && model.within_10_my > 0.7);
  // what the page says of these numbers
  const [colors, gaps] = LIMITS.filter((l) => /Sea-floor age|no age in that grid/.test(l));
  assert.match(colors, /The colors stop at 180 million years\. Less than a hundredth of today's floor is older/);
  assert.ok(r.share_of_the_floor_older_than_180_my < 0.01);
  assert.match(gaps, /typically by about 5 million years, and for a tenth of the floor by 14 or more\./);
  assert.equal(Math.round(Math.abs(model.median)), 5);
  assert.equal(Math.round(Math.abs(model.a_tenth_below)), 14);
  assert.ok(model.model_younger > 0.8, 'and mostly one way: the model has a spot form later, so a strip leaves before its color is palest');
  assert.match(gaps, /a strip can leave the globe before its color has reached the palest, and leave a plain gap between the colored floor and the ridge it came from\./);
  assert.match(gaps, /Ahead of today there are no ages\./);
});

// ---- the two switches

test('the switch is a button above "Plates view" on a large stage, and a link at the end of the plates view\'s key elsewhere', () => {
  const html = read('index.html');
  assert.match(html, /<div class="stage-switches">\s+<button type="button" class="quiet stage-switch" id="plates" aria-pressed="false">Plates view<\/button>\s+<button type="button" class="quiet stage-switch" id="floor-age" aria-pressed="false" hidden>Sea-floor age<\/button>\s+<\/div>/);
  const key = html.slice(html.indexOf('id="plates-legend"'), html.indexOf('id="sketch-legend"'));
  assert.match(key, /Path over 10 million years<\/span>\s+<button type="button" class="link" id="floor-age-small" aria-pressed="false" hidden>Sea-floor age: off<\/button>\s+<\/div>/, 'the link is the last thing in the plates view\'s key');
  const css = read('src/styles.css');
  // It must not make its row of the key taller, or the plates view would cost a phone's globe some height. So it is as
  // tall as the row's words, and the 24 px a finger needs reach up over the row above, which holds nothing to press.
  assert.match(css, /#floor-age-small \{ min-height: 0; min-width: 0; padding: 8px 2px 0; margin-top: -8px; line-height: 16px; text-align: left; \}/);
  // one of the two, never both: the wide stage's button only in the wide layout, the link everywhere else
  assert.match(css, /#floor-age, #floor-age-small\[hidden\] \{ display: none; \}/);
  const within = (media) => {
    const from = css.slice(css.indexOf(`@media ${media} {`));
    return from.slice(0, from.indexOf('\n}\n'));
  };
  const large = within('(min-width: 1000px) and (min-height: 560px)');
  assert.match(large, /#floor-age \{ display: inline-block; \}/);
  assert.match(large, /#floor-age\[hidden\], #floor-age-small \{ display: none; \}/);
  assert.equal((css.match(/#floor-age \{[^}]*display: (?!none)/g) ?? []).length, 1, 'and nowhere else');
  // a notice stands above both buttons there
  assert.match(large, /\.stage:has\(#floor-age:not\(\[hidden\]\)\) \.toast, \.stage:has\(#floor-age:not\(\[hidden\]\)\) \.toast\.standing \{ bottom: 76px; \}/);
  // the two stand from the foot of the stage up, so the second comes in above the first and nothing else moves
  const wide = within('(min-width: 860px) and (min-height: 520px)');
  assert.match(wide, /\.stage-switches \{ top: auto; bottom: 3px; flex-direction: column-reverse; align-items: flex-start; \}/);
  assert.doesNotMatch(css, /:has\(#floor-age[^)]*\)[^{]*\.stage-controls/, 'the links beside "Plates view" stay where they are');
});

test('it belongs to the plates view and to the past: both switches and the key follow one rule', () => {
  const main = read('src/main.js');
  assert.match(main, /const floorCan = state\.plates && !ahead\(\) && !state\.story && !NO_KEYS\.matches;/);
  // a story is drawn as its steps were written: the visitor's ages stand down when one begins and come back when it is left
  assert.match(main, /const wasInStory = app\.classList\.contains\('in-story'\);\s+app\.classList\.toggle\('in-story', inStory\);\s+if \(wasInStory !== inStory && state\.plates\) showPlatesView\(\);/);
  // a phone on its side has no keys under the timeline, so no switch and no colors: the page asks the same question the styles do
  const side = '(min-width: 540px) and (max-height: 519px)';
  assert.ok(main.includes(`const NO_KEYS = window.matchMedia('${side}');\nNO_KEYS.addEventListener('change', () => globe && showPlatesView());`));
  const css = read('src/styles.css');
  const sideways = css.slice(css.indexOf(`@media ${side} {`));
  assert.match(sideways.slice(0, sideways.indexOf('\n}\n')), /\.lede, \.foot, \.legend \{ display: none; \}/);
  assert.match(main, /for \(const control of \[el\.floorAge, el\.floorAgeSmall\]\) \{[^}]*control\.hidden = !floorCan;\s+control\.setAttribute\('aria-pressed', String\(state\.floorAge\)\);/);
  assert.match(main, /el\.floorAgeSmall\.textContent = `Sea-floor age: \$\{state\.floorAge \? 'on' : 'off'\}`;/);
  // in a story the ages show at a step written to be told with them, under the same three conditions, and the switch plays no part
  assert.match(main, /const told = Boolean\(state\.story\?\.story\.steps\[state\.story\.index\]\?\.floor\) && state\.plates && !ahead\(\) && !NO_KEYS\.matches;/);
  assert.match(main, /const floorShown = \(state\.story \? told : floorCan && state\.floorAge\) && floor\.ready;\s+floor\.shown = floorShown;\s+el\.floorKey\.hidden = !floorShown;\s+app\.classList\.toggle\('floor-by-age', floorShown\);[^\n]*\s+globe\.setFloor\(floorShown\);/);
  assert.match(main, /floorAge: false,/, 'off until asked for');
  // both controls do the one thing
  assert.match(main, /for \(const control of \[el\.floorAge, el\.floorAgeSmall\]\) \{\s+control\.addEventListener\('click', \(\) => \{\s+state\.floorAge = !state\.floorAge;\s+showFloorAge\(\);/);
});

test('the ages are fetched when first switched on, never on a first visit, and a failure says so', () => {
  const main = read('src/main.js');
  assert.equal(main.split('floor-age.json').length - 1, 2, 'named once to fetch it and once to say it failed');
  const load = main.slice(main.indexOf('function loadFloorAge()'), main.indexOf('async function showFloorAge()'));
  assert.match(load, /fetch\(`\$\{DATA\}floor-age\.json`\)/);
  assert.match(load, /globe\.loadFloorAge\(DATA \+ meta\.file, meta\.age_step\)/);
  assert.equal(main.split('loadFloorAge()').length - 1, 3, 'defined, and called from two places: a press on a switch, and a story with a step told with the ages');
  const show = main.slice(main.indexOf('async function showFloorAge()'));
  assert.match(show.slice(0, show.indexOf('\n}\n')), /await loadFloorAge\(\);[^]*state\.floorAge = false;\s+toast\('The sea-floor ages did not load\. Check the connection and try again\.'\);/);
  assert.equal(main.split('showFloorAge()').length - 1, 3, 'defined, and called only when a visitor asks: by a switch, or by a why card’s link to see the ages');
  // nothing about it is kept: not in the browser, and not in the address
  for (const file of ['src/link.js', 'src/share.js']) assert.doesNotMatch(read(file), /floor/i, `${file} carries nothing of it`);
});

// ---- what the globe draws

test('a strip of floor is colored by its age at the moment shown, and only where the picture has an age', () => {
  const renderer = read('src/globe/renderer.js');
  assert.match(renderer, /float then = max\(floorAge\.r \* 255\.0 \* uFloorStep - max\(uAge, 0\.0\), 0\.0\);/);
  assert.match(renderer, /float isFloor = smoothstep\(0\.35, 0\.65, floorAge\.g\);/);
  assert.match(renderer, /isFloor \* uFloor \* uPlates\)/, 'and only within the plates view');
  assert.match(renderer, /\$\{rampGlsl\('floorTint', FLOOR_AGE_STOPS\)\}/);
  // while it shows, the plates' own tints give way to two plain tones, so no tint can be read as an age
  assert.match(renderer, /mix\(textureLod\(uPlateMap, uv, 0\.0\)\.rgb, mix\(NO_AGE_LAND, NO_AGE_SEA, sea\), uFloor\)/);
  // the bytes are ages, not colors, and row 0 is the north pole
  const load = renderer.slice(renderer.indexOf('async loadFloorAge(url, step)'));
  assert.match(load.slice(0, load.indexOf('\n  }\n')), /t\.flipY = false;[^]*t\.colorSpace = NoColorSpace;[^]*this\.uniforms\.uFloorStep\.value = step;/);
  assert.match(renderer, /setFloor\(on\) \{\s+this\.floorWanted = on && this\.uniforms\.uFloorAge\.value \? 1 : 0;/, 'nothing is asked of a picture that is not here');
});

// ---- where the ages come from

test('the ages\' source is credited wherever the site credits a layer', () => {
  const manifest = json(`${DATA}manifest.json`);
  const layer = manifest.sources.find((s) => s.key === 'floor-age');
  assert.equal(layer.short, 'Seton and others, 2020');
  assert.equal(layer.doi, '10.1029/2020GC009214');
  assert.match(layer.record, /^https:\/\/earthbyte\.org\//);
  assert.equal(layer.license, 'CC BY 4.0');
  assert.match(layer.processing, /It is a map of today\./);
  const mine = json('../pipeline/sources.json').datasets.find((d) => d.key === 'seton2020');
  // the license is the one in the dataset's own license file, one folder above the grids
  assert.match(mine.license_read_from, /^LICENSE\.txt at the top of the dataset's 2020 folder, https:\/\/earthbyte\.org\/webdav\/ftp\/earthbyte\/agegrid\/2020\/LICENSE\.txt, one folder above the grids\./);
  assert.ok(read('../pipeline/floor_age.py').includes("URL = f'https://earthbyte.org/webdav/ftp/earthbyte/agegrid/2020/Grids/{NAME}'"), 'and the grid is fetched from that folder');
  const notice = read('../NOTICE.md');
  assert.match(notice, /\| `floor-age\.webp`, `floor-age\.json` \| Seton and others, 2020 \| CC BY 4\.0 \|/);
  assert.match(notice, /\| CC BY 4\.0, by the \[LICENSE\.txt\]\(https:\/\/earthbyte\.org\/webdav\/ftp\/earthbyte\/agegrid\/2020\/LICENSE\.txt\) at the top of the dataset's folder \|/);
  assert.match(notice, /\[Seton and others, 2020\]\(https:\/\/earthbyte\.org\/[^)]+\)[^|]*\| The sea floor colored by its age, in the plates view \|/);
  assert.match(read('../pipeline/build.py'), /'plates\.py', 'floor_age\.py', 'future\.py'/, 'and the build makes it with the other layers');
});

test('while the ages show, the credit under the globe names them', () => {
  const main = read('src/main.js');
  assert.match(main, /ages\.append\('Sea-floor ages from ', link\(byKey\('floor-age'\)\), also\);/);
  assert.match(main, /also\.append\('\. Land, sea and ice from ', link\(byKey\('relief'\)\)\);/);
  const css = read('src/styles.css');
  assert.match(css, /\.credit-floor, \.floor-by-age \.credit-relief \{ display: none; \}\n\.floor-by-age \.credit-floor \{ display: inline; \}/);
});

test('the methods page says what the colors show, beside how the sea floor is dated', () => {
  const methods = read('methods.html');
  const part = methods.slice(methods.indexOf('<h3>The sea floor</h3>'), methods.indexOf('<h3>The continents</h3>'));
  assert.match(part, /On this globe, “Sea-floor age” in the plates view colors the floor by that record: palest at the ridges, where it is new, and darkest where it is oldest\./);
  assert.equal(LIMITS.filter((l) => /Sea-floor age/.test(l)).length, 1);
});

// ---- the records the passes keep

test('the device pass keeps the record of the switch on phones, small windows and large stages', () => {
  const record = json('../passes/results/sizes.json').sea_floor_age;
  assert.ok(record.screens.length >= 10 && record.screens.every((r) => r.passed));
  assert.deepEqual([...new Set(record.screens.map((r) => r.where))].sort(), ['floor-age', 'floor-age-small'], 'the button and the link are both covered');
  for (const r of record.screens) {
    assert.deepEqual([r['out of the plates view'], r['in the plates view'], r['ahead of today']], [0, 1, 0], `${r.screen}: one switch, and only where it can do something`);
    assert.ok(r.tall >= 24 && r.overlaps === null, `${r.screen}: large enough to press, and under no other control`);
    assert.deepEqual(r['fetched before it was pressed'], { 'floor-age.json': 0, 'floor-age.webp': 0 });
    assert.deepEqual(r['fetched in all'], { 'floor-age.json': 1, 'floor-age.webp': 1 }, 'fetched once, however often it is switched');
    if (r.where === 'floor-age') {
      assert.ok(r['clear of the globe by'] >= 0, `${r.screen}: the button stands clear of the globe`);
    }
    assert.ok(Math.abs(r['globe with them'] - r['globe without the ages']) < 1, `${r.screen}: pressing it leaves the globe its size`);
    assert.ok(r['page taller by'] <= (r.screen === '320x568' ? 26 : 0), `${r.screen}: and the page its length, but on the one phone too small for one screen, where the key gains a row and the gap that keeps its rows apart`);
  }
  assert.ok(record['a phone turned on its side'].passed, 'put away with the keys, and back when the phone is upright again');
  // a story is drawn as it was written: the ages at the steps written to be told with them and at no other,
  // whatever the visitor's own switch says, and never a switch
  const told = STORIES.find((story) => story.key === 'how-we-know').steps.flatMap((step, i) => (step.floor ? [i + 1] : []));
  assert.ok(record['in a story'].passed);
  for (const run of ['with the visitor’s own ages on', 'with them off, and the plates view off'].map((name) => record['in a story'][name])) {
    assert.ok(run.passed);
    assert.deepEqual(run['steps with the key and the colors'], told);
    assert.deepEqual(run['steps with either'], told);
    assert.deepEqual(run['steps that credit the ages’ source'], told, 'the credit names the ages’ source while they show');
    assert.equal(run['steps with a switch'], 0);
    assert.deepEqual(run.after, run.before, 'the view is the visitor’s own again when the story is left');
  }
});

test('the device pass read the colors the globe draws, at spots of known age', () => {
  const colors = json('../passes/results/sizes.json').sea_floor_age.colors;
  assert.ok(colors.passed);
  assert.equal(colors.spots.length, 3);
  for (const s of colors.spots) assert.ok(Math.abs(s['reads as'].age - s['age today']) <= 10, `${s.spot}: drawn in the color of ${s['reads as'].age} million years`);
  assert.ok(colors.spots[0]['reads as'].age < 10 && colors.spots[2]['reads as'].age > 150, 'from new floor to old');
  // the old spot has no sea floor at the same longitude south of the equator: a picture read upside down would not pass
  const then = colors['an earlier time'];
  assert.equal(then['age then'], then['age today'] - 50);
  assert.ok(then.passed && Math.abs(then['reads as'].age - then['age then']) <= 10, 'the same floor, 50 million years back, in the color of the age it had then');
  assert.ok(colors['no age'].length === 2 && colors['no age'].every((s) => s.passed), 'land and a shelf sea take no color');
});

// ---- the age under a pin

test('a point of the globe is read from the pixel that holds it: rows north to south, columns from 180 west', () => {
  const meta = json(`${DATA}floor-age.json`);
  assert.match(meta.layout, /rows north to south, columns from 180 west\. red: age in steps of age_step million years.* green: the share of the pixel that is sea floor with an age, out of 255\./);
  const [w, h] = meta.size;
  assert.deepEqual(pixelOf(-180, 90, w, h), [0, 0]);
  assert.deepEqual(pixelOf(0, 0, w, h), [w / 2, h / 2]);
  assert.deepEqual(pixelOf(179.999, -89.999, w, h), [w - 1, h - 1]);
  assert.deepEqual(pixelOf(180, -90, w, h), [0, h - 1], 'the far edge of the map is its near edge again, and the south pole is the last row');
  assert.deepEqual(pixelOf(-540, 95, w, h), [0, 0], 'a longitude a turn away is the same place');
  // the spots the device pass pins, as its own reading of the picture finds them
  assert.deepEqual(pixelOf(-22.88, -12.38, w, h), [893, 582]);
  assert.deepEqual(pixelOf(155, 20, w, h), [1905, 398]);
});

test('a pixel stands for an age only where at least half of it is floor with one, as the colors do', () => {
  assert.equal(ageOf(34, 255, 1.4), 34 * 1.4);
  assert.equal(ageOf(34, 128, 1.4), 34 * 1.4);
  assert.equal(ageOf(34, 127, 1.4), null, 'the red byte there only repeats the nearest floor’s');
  assert.equal(ageOf(112, 0, 1.4), null);
  assert.equal(ageOf(0, 255, 1.4), 0);
  // the globe mixes the color in across the same middle: half a pixel of floor is half way
  assert.match(read('src/globe/renderer.js'), /float isFloor = smoothstep\(0\.35, 0\.65, floorAge\.g\);/);
});

test('the card says the age in whole million years, and gives the youngest floor no number it does not have', () => {
  assert.equal(floorAgeLine(47.6), 'The sea floor under it is about 48 million years old.');
  assert.equal(floorAgeLine(165.2), 'The sea floor under it is about 165 million years old.');
  assert.equal(floorAgeLine(2.8), 'The sea floor under it is about 3 million years old.');
  assert.equal(floorAgeLine(1.4), 'The sea floor under it is less than 2 million years old.', 'the picture keeps ages in steps of 1.4 million years');
  assert.equal(floorAgeLine(0), 'The sea floor under it is less than 2 million years old.');
  assert.equal(floorAgeLine(null), '');
  assert.equal(floorAgeLine(undefined), '');
  // crust made at a ridge that stands above the sea today, as Iceland does: not called sea floor
  assert.equal(floorAgeLine(1.4, true), 'The crust under it is less than 2 million years old.');
  assert.equal(floorAgeLine(89.6, true), 'The crust under it is about 90 million years old.');
});

test('it is said at today, first in the note, and never in the past or ahead of it', () => {
  const pin = { name: 'A spot', lat: -12.38, lon: -22.88, until: 47.9 };
  const hint = 'Move the timeline to see where it has been.';
  assert.equal(readout(pin, 0, pin.lat).note, hint);
  assert.equal(readout(pin, 0, pin.lat, null, 47.6).note, 'The sea floor under it is about 48 million years old.', 'in place of the hint');
  assert.equal(readout(pin, 0, pin.lat, { then: DEEP, summary: '' }, 47.6).note, 'The sea floor under it is about 48 million years old.');
  assert.equal(readout(pin, 0, pin.lat, { then: DEEP, summary: '' }, null).note, hint, 'no age, no line');
  // where the place has a line on its own record, that follows; and land today is not called sea floor
  const record = 'Never clearly under the sea in the 20 million years on record, though near the shoreline for about 20 million of them.';
  assert.equal(readout(pin, 0, pin.lat, { then: LAND, summary: record }, 1.4).note, `The crust under it is less than 2 million years old. ${record}`);
  assert.equal(readout(pin, 0, pin.lat, { then: DEEP, summary: record }, null).note, record);
  // in the past the card is the model's own account, which dates the same floor a little otherwise
  for (const age of [10, 47]) assert.doesNotMatch(JSON.stringify(readout(pin, age, -14, { then: DEEP, summary: '' }, 47.6)), /million years old/);
  const main = read('src/main.js');
  assert.match(main, /readout\(state\.pin, shown, lat, seaFor\(state\.pin, shown\), shown === 0 \? floorUnder\(state\.pin\) : null\);/);
  // only while the ages are on the globe: the number is the one the color under the pin stands for, read once for each pin
  assert.match(main, /function floorUnder\(pin\) \{\s+if \(!floor\.shown \|\| !floor\.read\) return null;\s+if \(pin\.floorMy === undefined\) pin\.floorMy = floor\.read\(pin\.lon, pin\.lat\);\s+return pin\.floorMy;/);
  assert.match(main, /globe\.loadFloorAge\(DATA \+ meta\.file, meta\.age_step\)\.then\(\(image\) => \{\s+floor\.read = agesReader\(image, meta\.age_step\);/);
  assert.match(read('src/globe/renderer.js'), /this\.uniforms\.uFloorStep\.value = step;\s+return t\.image;/, 'the same picture the colors come from');
});

test('the reader reads one pixel, and reads nothing where the browser does not hand back what was painted', () => {
  // a stand-in for a canvas: `kept` is what a read gives back, `blur` what a wary browser does to it
  const fake = (blur = (px) => px) => {
    let kept = [0, 0, 0, 0];
    const drawn = [];
    const ctx = {
      set fillStyle(v) { this.fill = v.match(/\d+/g).map(Number); },
      fillRect() { kept = [...this.fill, 255]; },
      clearRect() { kept = [0, 0, 0, 0]; },
      drawImage(image, sx, sy, sw, sh) { drawn.push([sx, sy, sw, sh]); kept = [...image.at(sx, sy), 255]; },
      getImageData() { return { data: blur(kept) }; },
    };
    return { doc: { createElement: () => ({ getContext: () => ctx }) }, drawn };
  };
  const image = { naturalWidth: 2048, naturalHeight: 1024, at: (x, y) => (x === 893 && y === 582 ? [34, 255, 0] : [112, 0, 0]) };
  const honest = fake();
  const read = agesReader(image, 1.4, honest.doc);
  assert.equal(read(-22.88, -12.38), 34 * 1.4);
  assert.deepEqual(honest.drawn, [[893, 582, 1, 1]], 'one pixel, the one that holds the place');
  assert.equal(read(-98.49, 29.42), null, 'a continent has no age');
  // a browser that blanks or blurs what a page reads back: the test color comes back changed, and nothing is read
  for (const blur of [() => [255, 255, 255, 255], (px) => [px[0] ^ 1, px[1], px[2], px[3]]]) {
    const wary = fake(blur);
    const none = agesReader(image, 1.4, wary.doc);
    assert.equal(none(-22.88, -12.38), null);
    assert.deepEqual(wary.drawn, [], 'not even tried');
  }
  // no canvas at all, or one that throws
  assert.equal(agesReader(image, 1.4, { createElement: () => ({ getContext: () => null }) })(-22.88, -12.38), null);
  const throws = fake();
  throws.doc.createElement().getContext().getImageData = () => { throw new Error('refused'); };
  assert.equal(agesReader(image, 1.4, throws.doc)(-22.88, -12.38), null);
  // and it keeps nothing: the site's promise not to store anything in the browser is untouched
  assert.doesNotMatch(fs.readFileSync(new URL('../src/floor-age.js', import.meta.url), 'utf8'), /toDataURL|toBlob|localStorage|sessionStorage|indexedDB|fetch\(/);
});

test('the device pass read the age off the card at places of known age, on a phone and a computer', () => {
  const rows = json('../passes/results/sizes.json').sea_floor_age['under a pin'];
  assert.deepEqual(rows.map((r) => r.screen), ['390x844', '1280x720']);
  for (const row of rows) {
    assert.ok(row.passed, row.screen);
    const said = Object.fromEntries(row.places.map((p) => [p.place, p['the card should say']]));
    assert.equal(said['sea floor in the south Atlantic'], 'The sea floor under it is about 48 million years old.');
    assert.equal(said['old floor in the west Pacific'], 'The sea floor under it is about 165 million years old.');
    assert.equal(said['the Red Sea’s young floor'], 'The sea floor under it is less than 2 million years old.');
    assert.equal(said['Reykjavik, on a ridge above the sea'], 'The crust under it is less than 2 million years old.');
    assert.equal(said['San Antonio, on a continent'], null);
    assert.equal(said['the Black Sea, with no measured age'], null);
    for (const place of row.places) assert.ok(Object.values(place.checks).every(Boolean), `${row.screen}, ${place.place}: ${JSON.stringify(place.checks)}`);
  }
});

// ---- in a story

test('a story step can be told with the ages: only in the plates view, in the past or at today, and in words that do not lean on the colors', () => {
  const flagged = STORIES.flatMap((story) => story.steps.filter((step) => step.floor).map((step) => ({ story: story.key, ...step })));
  assert.deepEqual(flagged.map((step) => [step.story, step.age]), [['how-we-know', 0], ['how-we-know', 90]], 'the ridge step and the step that dates the strips');
  for (const step of flagged) {
    assert.equal(step.plates, true, 'the ages belong to the plates view');
    assert.ok(step.age >= 0, 'no floor ahead of today has an age');
    // a phone on its side is shown no colors, and the picture may not arrive: the words have to stand without them
    assert.doesNotMatch(step.text, /colou?r|pale|dark|yellow|purple|shade/i);
  }
  const main = read('src/main.js');
  // the picture is asked for when such a story starts, and a failure costs the step nothing but the colors
  assert.match(main, /if \(story\.steps\.some\(\(step\) => step\.floor\)\) wantFloorAges\(\);/);
  assert.match(main, /function wantFloorAges\(\) \{\s+if \(floor\.ready\) return;\s+loadFloorAge\(\)\.then\(\(\) => \{\s+if \(state\.story\) showPlatesView\(\);\s+\}\)\.catch\(\(error\) => console\.warn\('The sea-floor ages did not load\.', error\)\);/);
  // each step brings the globe in line, also where the plates view stays on from the step before
  assert.match(main, /const inPlates = state\.plates;\s+setPlatesView\(Boolean\(step\.plates\) \|\| s\.platesWas\);[^]*?if \(step\.floor\) wantFloorAges\(\);\s+if \(state\.plates && inPlates\) showPlatesView\(\);/);
});

test('the other passes cover it: never in a first visit, audited for access, and drawn by other engines', () => {
  assert.match(read('../passes/speed.py'), /HEAVY = re\.compile\(r'[^']*\|floor-age'\)/);
  assert.deepEqual(json('../passes/results/speed.json').first_visit.heavy_files_fetched_unasked, []);
  assert.match(read('../passes/access.py'), /\('the sea floor by its age', '#t=90', ages\),/);
  const browsers = json('../passes/results/browsers.json');
  for (const engine of browsers.engines.filter((e) => e.state === 'ready')) {
    assert.deepEqual(engine.sea_floor_age, { key: true, colored: 1, picture: [2048, 1024], step: 1.4 }, `${engine.engine} takes the picture of ages as it is stored`);
    assert.equal(engine.age_under_a_pin, 'The sea floor under it is about 48 million years old.', `${engine.engine} reads one pixel of it back as stored`);
  }
});
