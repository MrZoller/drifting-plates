// The sea floor colored by its age, within the plates view: its colors and key, its picture of ages,
// its two switches, when it is fetched, and what the site says of where the ages come from.

import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { FLOOR_AGE_KEY_MY, FLOOR_AGE_STOPS, rampGlsl } from '../src/globe/tints.js';
import { LIMITS } from '../src/limits.js';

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
  // a story is drawn as its steps were written: the ages stand down when one begins and come back when it is left
  assert.match(main, /const wasInStory = app\.classList\.contains\('in-story'\);\s+app\.classList\.toggle\('in-story', inStory\);\s+if \(wasInStory !== inStory && state\.plates\) showPlatesView\(\);/);
  // a phone on its side has no keys under the timeline, so no switch and no colors: the page asks the same question the styles do
  const side = '(min-width: 540px) and (max-height: 519px)';
  assert.ok(main.includes(`const NO_KEYS = window.matchMedia('${side}');\nNO_KEYS.addEventListener('change', () => globe && showPlatesView());`));
  const css = read('src/styles.css');
  const sideways = css.slice(css.indexOf(`@media ${side} {`));
  assert.match(sideways.slice(0, sideways.indexOf('\n}\n')), /\.lede, \.foot, \.legend \{ display: none; \}/);
  assert.match(main, /for \(const control of \[el\.floorAge, el\.floorAgeSmall\]\) \{[^}]*control\.hidden = !floorCan;\s+control\.setAttribute\('aria-pressed', String\(state\.floorAge\)\);/);
  assert.match(main, /el\.floorAgeSmall\.textContent = `Sea-floor age: \$\{state\.floorAge \? 'on' : 'off'\}`;/);
  assert.match(main, /const floorShown = floorCan && state\.floorAge && floor\.ready;\s+el\.floorKey\.hidden = !floorShown;\s+app\.classList\.toggle\('floor-by-age', floorShown\);[^\n]*\s+globe\.setFloor\(floorShown\);/);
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
  assert.equal(main.split('loadFloorAge()').length - 1, 2, 'defined, and called from one place');
  const show = main.slice(main.indexOf('async function showFloorAge()'));
  assert.match(show.slice(0, show.indexOf('\n}\n')), /await loadFloorAge\(\);[^]*state\.floorAge = false;\s+toast\('The sea-floor ages did not load\. Check the connection and try again\.'\);/);
  assert.equal(main.split('showFloorAge()').length - 1, 2, 'defined, and called only when a visitor presses a switch');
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
    assert.ok(r['page taller by'] <= (r.screen === '320x568' ? 18 : 0), `${r.screen}: and the page its length, but on the one phone too small for one screen`);
  }
  assert.ok(record['a phone turned on its side'].passed, 'put away with the keys, and back when the phone is upright again');
  assert.ok(record['in a story'].passed);
  assert.equal(record['in a story']['steps with a switch, a key or the colors'], 0, 'a story is drawn as it was written');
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

test('the other passes cover it: never in a first visit, audited for access, and drawn by other engines', () => {
  assert.match(read('../passes/speed.py'), /HEAVY = re\.compile\(r'[^']*\|floor-age'\)/);
  assert.deepEqual(json('../passes/results/speed.json').first_visit.heavy_files_fetched_unasked, []);
  assert.match(read('../passes/access.py'), /\('the sea floor by its age', '#t=90', ages\),/);
  const browsers = json('../passes/results/browsers.json');
  for (const engine of browsers.engines.filter((e) => e.state === 'ready')) {
    assert.deepEqual(engine.sea_floor_age, { key: true, colored: 1, picture: [2048, 1024], step: 1.4 }, `${engine.engine} takes the picture of ages as it is stored`);
  }
});
