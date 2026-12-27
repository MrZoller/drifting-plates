import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';

const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const attr = (tag, name) => new RegExp(`${name}="([^"]*)"`).exec(tag)?.[1];
const metas = [...page.matchAll(/<meta\b[^>]*>/g)].map((m) => m[0]);
const meta = (key) => attr(metas.find((t) => attr(t, 'name') === key || attr(t, 'property') === key) ?? '', 'content');

test('the line under the name says the same thing wherever the site introduces itself', () => {
  const line = /<p class="tagline">([^<]+)<\/p>/.exec(page)?.[1];
  assert.ok(line, 'the header carries the line');
  assert.ok(line.length <= 60 && line.endsWith('.'), 'one short sentence');
  assert.match(line, /\bmay\b/, 'the future is told as what may happen, never what will');
  assert.equal(meta('og:description'), line, 'a shared link shows the same line');
  const title = /<title>([^<]+)<\/title>/.exec(page)[1];
  assert.equal(title, `Drifting Plates: ${line[0].toLowerCase()}${line.slice(1, -1)}`, 'the tab title carries it too');
  assert.match(meta('description'), /four published scenarios/, 'the longer description names the future as scenarios');
});

test('every icon the page names is shipped with the site', () => {
  const links = [...page.matchAll(/<link\b[^>]*>/g)].map((m) => m[0]).filter((t) => /icon/.test(attr(t, 'rel') ?? ''));
  assert.deepEqual(links.map((t) => attr(t, 'href')), ['/favicon-32.png', '/icon.svg', '/apple-touch-icon.png']);
  for (const t of links) assert.ok(existsSync(new URL(`../public${attr(t, 'href')}`, import.meta.url)), attr(t, 'href'));
});

test('the tab icon keeps to the 16-pixel grid, so it stays sharp at its smallest', () => {
  const icon = readFileSync(new URL('../public/icon.svg', import.meta.url), 'utf8');
  assert.match(icon, /viewBox="0 0 64 64"/);
  const paths = [...icon.matchAll(/<path d="([^"]+)" transform="translate\((-?\d+) 0\)"/g)];
  assert.equal(paths.length, 2, 'two halves, each pulled sideways');
  for (const [, d, pull] of paths) {
    // the ridge's straight edges: every V and H but the two that end on the globe's round edge
    const steps = [...d.matchAll(/([VH])(-?[\d.]+)/g)].filter(([, , n]) => /^-?\d+$/.test(n));
    assert.ok(steps.length >= 4, 'the ridge is stepped');
    for (const [, axis, n] of steps) {
      const at = Number(n) + (axis === 'H' ? Number(pull) : 0);
      assert.equal(at % 4, 0, `${axis}${n}, pulled ${pull}, lands on a whole pixel at 16 px`);
    }
  }
});

test('a pin is dropped and removed in the same words', () => {
  assert.match(page, /<button type="submit" class="primary">Drop a pin<\/button>/, 'the form drops a pin');
  assert.match(page, /<button type="button" class="link" id="remove-pin">Remove pin<\/button>/, 'the pinned card removes it');
  assert.ok(!/Change place/.test(page), 'no label says a place can only be swapped for another');
});


// ---- the reading pages: About and Methods

const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8');
const about = read('../about.html');
const methods = read('../methods.html');
const config = read('../vite.config.js');
const REPO = 'https://github.com/MrZoller/drifting-plates';
const words = (markup) => markup.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('the site is three documents, and the build knows all three', () => {
  for (const name of ['index.html', 'about.html', 'methods.html']) assert.ok(config.includes(`'${name}'`), name);
  assert.match(about, /<title>About \| Drifting Plates<\/title>/);
  assert.match(methods, /<title>Methods \| Drifting Plates<\/title>/);
  for (const doc of [about, methods]) {
    assert.match(doc, /<html lang="en">/);
    assert.match(doc, /<a class="wordmark" href="\.\/">Drifting Plates<\/a>/, 'the name leads back to the globe');
    assert.equal((doc.match(/<h1[\s>]/g) || []).length, 1, 'one main heading');
    assert.equal((doc.match(/aria-current="page"/g) || []).length, 1, 'the page marks itself in its own links');
  }
});

test('every page says whose project this is, and the line leads to the About page', () => {
  for (const [name, doc] of [['index', page], ['about', about], ['methods', methods]]) {
    assert.match(doc, /<a href="about\.html">A project by Chris Zoller<\/a>/i, name);
    assert.match(doc, /<a href="methods\.html">/, `${name} links to the methods page`);
  }
});

test('the About page says who, why, on what terms, and how to get in touch', () => {
  const text = words(about);
  assert.match(text, /Chris Zoller/);
  assert.match(text, /personal project, built and run on his own time/);
  assert.match(text, /independent of those researchers/);
  assert.match(text, /no ads and nothing for sale/);
  assert.match(text, /non-commercial/);
  assert.match(about, /href="mailto:contact@driftingplates\.com"/);
  assert.ok(about.includes(`href="${REPO}"`), 'links to the code');
  assert.ok(about.includes(`href="${REPO}/blob/main/NOTICE.md"`), 'links to the notice of licenses');
  assert.ok(existsSync(new URL('../../NOTICE.md', import.meta.url)), 'and that notice exists');
});

test('the methods page has both halves, the limits, the versions, a change log and a way to report an error', () => {
  for (const [id, heading] of [['know', 'How scientists know'], ['made', 'How this site was made'], ['limits-head', 'What to keep in mind'],
    ['versions-head', 'Versions'], ['changes', 'Changes'], ['report', 'Report an error']]) {
    assert.ok(methods.includes(`<h2 id="${id}">${heading}</h2>`), heading);
    assert.ok(methods.includes(`<a href="#${id}">`), `${heading} can be jumped to`);
  }
  // the generated parts have somewhere to land
  for (const id of ['limits', 'layers', 'versions', 'bundle']) assert.ok(methods.includes(`id="${id}"`), id);
  assert.match(methods, /href="mailto:contact@driftingplates\.com"/);
  assert.ok(methods.includes(`href="${REPO}/issues/new"`));
  assert.match(words(methods), /Not yet reviewed by a geoscientist/);
});

test('the methods page states the relief stretch the pipeline uses', () => {
  const relief = read('../../pipeline/relief.py');
  const value = (name) => Number(relief.match(new RegExp(`^${name} = ([\\d.]+)`, 'm'))[1]);
  const [land, sea, floor] = ['LAND_EXAGGERATION', 'SEA_EXAGGERATION', 'FLOOR_EXAGGERATION'].map(value);
  assert.ok(words(methods).includes(`${land} times taller than it does, and the sea floor between ${Math.min(sea, floor)} and ${Math.max(sea, floor)} times`));
});

test('the methods page points only at pages the site already cites, its own code, or the software it names', async () => {
  const { STORIES } = await import('../src/stories.js');
  const known = new Set(STORIES.flatMap((s) => s.steps.map((step) => step.from[1])));
  for (const [, href] of methods.matchAll(/href="(https?:[^"]+)"/g)) {
    if (href === 'https://driftingplates.com/methods.html') continue;       // the page's own official address, in its head
    // the last two were read when speed and distance were added: the paper behind the mantle frame, and a measured speed to hold it to
    const named = ['https://www.gplates.org/', 'https://gws.gplates.org/', 'https://zenodo.org/records/5460860',
      'https://doi.org/10.5194/se-13-1127-2022', 'https://www.ga.gov.au/news/news-archive/australia-officially-moves-1.8-metres-northeast'];
    assert.ok(known.has(href) || href.startsWith(REPO) || named.includes(href), href);
  }
});

test('the Sources sheet ends with the site\'s own terms', () => {
  const sheet = page.slice(page.indexOf('<dialog id="sources"'), page.indexOf('<dialog id="moments"'));
  const terms = sheet.slice(sheet.indexOf('id="limits"'));
  assert.match(words(terms), /open source under the MIT license/);
  assert.match(words(terms), /CC BY 4\.0/);
  assert.match(words(terms), /Each dataset keeps its own license/);
  assert.ok(terms.includes(`href="${REPO}"`));
  assert.ok(terms.includes(`href="${REPO}/blob/main/NOTICE.md"`));
  assert.ok(terms.includes('href="about.html"') && terms.includes('href="methods.html#report"'));
  assert.match(words(terms), /personal project by Chris Zoller ?, with no ads and nothing for sale/);
});

test('the Sources sheet opens with the way to both pages, for phones too short to show the foot of the page', () => {
  const sheet = page.slice(page.indexOf('<dialog id="sources"'), page.indexOf('id="source-list"'));
  assert.ok(sheet.includes('<a href="methods.html">') && sheet.includes('<a href="about.html">'));
});

test('the limits are one list, shared by the app and the methods page', async () => {
  const { LIMITS } = await import('../src/limits.js');
  assert.ok(LIMITS.length >= 20);
  for (const text of LIMITS) assert.ok(text.length > 40 && /[.”"]$/.test(text), text.slice(0, 50));
  assert.ok(page.includes('<ul class="limits" id="limits"></ul>'), 'the app holds no copy of its own');
  for (const file of ['main.js', 'page.js']) assert.match(read(`../src/${file}`), /fillLimits\(/, file);
});

test('a dataset is credited in one line, and each dataset appears once in the versions', async () => {
  const { creditLine, datasetsOf, longDate } = await import('../src/manifest.js');
  assert.equal(creditLine({ authors: 'Cao, X., Müller, R. D.', version: '2.4', license: 'CC BY 4.0' }), 'Cao, X., Müller, R. D. Version 2.4. License: CC BY 4.0.');
  assert.equal(creditLine({ authors: 'Natural Earth', version: '', license: 'Public domain' }), 'Natural Earth. License: Public domain.');
  assert.equal(longDate('2026-12-02'), '2 December 2026');
  const once = datasetsOf([{ record: 'a', title: 'A' }, { record: 'b', title: 'B' }, { record: 'a', title: 'A' }]);
  assert.deepEqual(once.map((d) => d.title), ['A', 'B']);
});

test('the methods page gives the accuracy checks the figures the build recorded', () => {
  const record = JSON.parse(read('../../pipeline/results/accuracy.json'));
  const text = words(methods);
  const p = record.point_test;
  const said = /the worst of ([\d,]+) pairs was ([\d.]+) km/.exec(text);
  assert.ok(said, 'the point test gives its worst case');
  assert.equal(Number(said[1].replace(/,/g, '')), p.pairs);
  assert.equal(Number(said[2]), Math.round(p.worst_km * 10) / 10);
  assert.ok(text.includes(`pins ${p.places} places`) && text.includes(`as many as ${p.ages} ages`) && text.includes(`The ${p.sets.hardest_plate_moments.pairs} hardest plate-moments`));
  assert.ok(text.includes(`more than ${p.limit_km} km apart`));
  const numbers = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
  assert.ok(text.includes(`${numbers[p.places_on_a_neighboring_plate.length]} of the ${p.places} places lie within 3 km of a plate’s edge`));
  assert.ok(p.places_on_a_neighboring_plate.every((place) => place.km_from_the_edge_of_its_plate <= 3));
  assert.ok(text.includes(`${['', '', '', '', '', '', '', '', '', '', '', '', 'Twelve'][record.known_events.events.length]} textbook facts`) && record.known_events.passed);
  // the two checks that need other tools may not have run on the machine that built last; the page then keeps the figures of the run before
  const service = record.independent_check;
  const outside = /The worst of (\d+) was ([\d.]+) km/.exec(text);
  assert.ok(outside, 'the independent check gives its worst case');
  if (service.ran) {
    assert.equal(Number(outside[1]), service.compared);
    assert.equal(Number(outside[2]), Math.round(service.worst_km * 10) / 10);
  }
  if (record.picture_test.ran) assert.ok(text.includes(`at ${record.picture_test.views} key ages`));
  // the travel test: a pin's speed and distance, against pyGPlates measuring in the mantle-frame model itself
  const t = record.travel_test;
  const count = (n) => n.toLocaleString('en-US');
  assert.ok(text.includes('Five checks run whenever the data is built'));
  assert.ok(text.includes(`${count(t.places)} places, ${count(t.distances)} distances and ${count(t.speeds)} speeds`), 'the travel test gives what it compared');
  assert.ok(text.includes(`may differ by ${t.limit.km} km or by half a percent`) && t.limit.or_share_of_the_distance === 0.005 && t.limit.cm_a_year === 0.1);
  assert.ok(text.includes(`The worst distance was ${Math.round(t.worst_distance.km * 10) / 10} km out and the worst speed ${Math.round(t.worst_speed.cm * 100) / 100} cm a year`), 'and its worst cases');
  const [y, m, d] = record.checked.split('-').map(Number);
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  assert.ok(text.includes(`On ${d} ${months[m - 1]} ${y} the worst of`), 'and the day they were measured');
});

test('nothing the repository publishes links to a page only its author can open', () => {
  // The working doc and the mock-ups are private pages. A link to one turns every other reader away.
  const root = new URL('../../', import.meta.url);
  const files = ['README.md', 'NOTICE.md',
    ...readdirSync(new URL('docs/', root)).filter((f) => f.endsWith('.md')).map((f) => `docs/${f}`),
    ...readdirSync(new URL('docs/research/', root)).filter((f) => f.endsWith('.md')).map((f) => `docs/research/${f}`),
    ...readdirSync(new URL('site/', root)).filter((f) => f.endsWith('.html')).map((f) => `site/${f}`)];
  assert.ok(files.length >= 12, `${files.length} documents read`);
  for (const file of files) {
    assert.doesNotMatch(readFileSync(new URL(file, root), 'utf8'), /claude\.ai\/(artifact|chat|code)\//, file);
  }
});
