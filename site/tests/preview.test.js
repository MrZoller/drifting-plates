// What a link copied from Share says of itself where it is pasted: the words, the picture picked for
// it, the page's lines rewritten, and the host's answer. All of it runs here as it runs on the host.

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import worker from '../host/worker.js';
import PICTURES from '../host/previews.js';
import { LINES, PATH, cleanName, pictureFor, pictureTime, previewOf, sideOfPlace, sideOfView, withPreview } from '../host/preview.js';
import { arrivedAt } from '../src/arrive.js';
import { decodeLink, encodeLink, shareAddress } from '../src/link.js';
import { NEAR_FUTURE, NOT_A_FORECAST, SCENARIOS, SHARED } from '../src/scenarios.js';
import { loadMesh } from '../src/geo/mesh.js';
import { loadMotion, lonLatToVec, vecToLonLat } from '../src/geo/rotate.js';
import { loadFuture, placeAhead, scenarioOf } from '../src/geo/future.js';
import { crustToday, pinPosition } from '../src/pin.js';
import { unpacked } from '../src/unpack.js';

const HOME = 'https://driftingplates.com';
const TAGLINE = 'How the continents moved, and where they may go next.';
const read = (name) => fs.readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
const SAN_ANTONIO = 'p=29.424,-98.494&c=101&n=San%20Antonio';

// ---- the link itself

test('the link Share hands over carries the view before the # sign, and says the same view as the page\'s own address', () => {
  assert.equal(shareAddress(`${HOME}/#t=40`, `#t=90&${SAN_ANTONIO}`), `${HOME}/at?t=90&${SAN_ANTONIO}`);
  assert.equal(shareAddress('https://a-branch.example.workers.dev/#x', '#t=-150&s=aurica'), 'https://a-branch.example.workers.dev/at?t=-150&s=aurica');
  assert.equal(shareAddress(`${HOME}/at?t=5`, ''), `${HOME}/`, 'a view that says nothing is the site\'s plain address');
  const pins = [
    { lat: 29.424, lon: -98.494, plateId: 101, name: 'San Antonio' },
    { lat: -33.9, lon: 151.2, plateId: 801, name: 'Saint-Pierre & Miquelon #1 + "x" \'y\' é ü 東京' },
    { lat: 12.1, lon: -58.5, plateId: 201, name: '12.1° N, 58.5° W', subject: 'this spot' },
  ];
  for (const pin of pins) {
    for (const [age, scenario] of [[90, null], [0, null], [-150, 'aurica'], [0.5, null]]) {
      const hash = encodeLink({ age, pin, scenario, view: { lon: -60, lat: 28, zoom: 1.5 }, home: { lon: -95, lat: 22, zoom: 1 } });
      const shared = new URL(shareAddress(`${HOME}/`, hash));
      assert.equal(shared.pathname, PATH);
      assert.equal(shared.hash, '');
      assert.deepEqual(decodeLink(shared.search.slice(1)), decodeLink(hash), `${pin.name} at ${age}`);
      // and the page that opens from it reads the same view once it has moved it behind the # sign
      assert.deepEqual(decodeLink(new URL(arrivedAt(shared.pathname, shared.search), HOME).hash), decodeLink(hash));
    }
  }
});

test('a page that arrives by such a link moves the view behind the # sign before anything else runs', () => {
  assert.equal(arrivedAt('/at', `?t=90&${SAN_ANTONIO}`), `/#t=90&${SAN_ANTONIO}`);
  assert.equal(arrivedAt('/at/', '?t=90'), '/#t=90');
  assert.equal(arrivedAt('/at', ''), '/');
  for (const elsewhere of ['/', '/index.html', '/about.html', '/attic', '/at/all', '/data/at']) assert.equal(arrivedAt(elsewhere, '?t=90'), null, elsewhere);
  const main = read('src/main.js');
  const imports = [...main.matchAll(/^import [^\n]*'(\.[^']+\.js)';$/gm)].map((m) => m[1]);
  assert.equal(imports[0], './arrive.js', 'the first of the page\'s own scripts to run');
  assert.ok(imports.indexOf('./arrive.js') < imports.indexOf('./counter.js'), 'before the page counter is told anything');
  // nothing in it but the address: it reads no storage, sends nothing, and keeps the history entry it arrived with
  const arrive = read('src/arrive.js');
  assert.match(arrive, /history\.replaceState\(history\.state, '', to\)/);
  assert.doesNotMatch(arrive, /fetch\(|sendBeacon|localStorage|document\.cookie|pushState/);
});

// ---- the words

test('a preview names the place and the time, in the site\'s own words', () => {
  const at = (search) => previewOf(search, HOME);
  assert.equal(at(`?t=90&${SAN_ANTONIO}`).title, 'San Antonio, 90 million years ago');
  assert.equal(at(`?t=90&${SAN_ANTONIO}`).description, TAGLINE);
  assert.equal(at(`?${SAN_ANTONIO}`).title, 'San Antonio, today');
  assert.equal(at('?t=250&v=20,8').title, 'The Earth 250 million years ago');
  assert.equal(at('?t=0.5&p=51.5,-0.1&n=London').title, 'London, 500,000 years ago');
  assert.equal(at('?t=1000').title, 'The Earth 1 billion years ago');
  // a pin known only by where it is
  assert.equal(at('?t=90&p=12.162,-58.514&c=201').title, '12.2° N, 58.5° W, 90 million years ago');
  // the address a preview gives for itself is the link's own, with nothing in it the page would not write
  assert.equal(at(`?t=90&${SAN_ANTONIO}&utm_source=x&fbclid=y`).url, `${HOME}/at?t=90&${SAN_ANTONIO}`);
  assert.equal(at(`?v=10,5&${SAN_ANTONIO}&t=90`).url, `${HOME}/at?t=90&${SAN_ANTONIO}&v=10,5`, 'in the order the page writes them');
});

test('a time ahead of today says it is a scenario and not a forecast, and a time before 540 million years says how it is known', () => {
  const at = (search) => previewOf(search, HOME);
  for (const s of SCENARIOS) {
    const p = at(`?t=-150&s=${s.key}&p=19.076,72.878&n=Mumbai`);
    assert.equal(p.title, 'Mumbai, 150 million years ahead');
    assert.equal(p.description, `${NOT_A_FORECAST} ${s.name}: ${s.note}`);
    assert.match(p.alt, new RegExp(`^A sketched globe of the Earth about 150 million years ahead in the ${s.name} scenario, `));
  }
  const near = at('?t=-20&v=0,0');
  assert.equal(near.title, 'The Earth 20 million years ahead');
  assert.equal(near.description, `${NOT_A_FORECAST} ${NEAR_FUTURE.note}`);
  // every preview of a time ahead leads with it, so that a preview cut short still says so
  assert.ok(at('?t=-1&p=1,1').description.startsWith(NOT_A_FORECAST));
  assert.equal(at('?t=700&p=51.5,-0.1&n=London').description, `${TAGLINE} Positions this old are inferred from sparse evidence.`);
  assert.equal(at('?t=540&p=51.5,-0.1&n=London').description, TAGLINE);
});

test('a link that says nothing keeps the page\'s own lines, and what is malformed is dropped', () => {
  for (const nothing of ['', '?', '?t=0', '?x=1', '?t=abc', '?p=999,999', '?n=Nowhere', '?s=aurica']) assert.equal(previewOf(nothing, HOME), null, nothing);
  assert.equal(previewOf('?t=90&p=north', HOME).title, 'The Earth 90 million years ago');
  assert.equal(previewOf('?t=5000', HOME).title, 'The Earth 1 billion years ago', 'no further back than the site goes');
  assert.equal(previewOf('?t=-9000&s=amasia', HOME).title, 'The Earth 200 million years ahead', 'no further ahead than the scenario runs');
  assert.equal(previewOf('?t=-9000', HOME).title, 'The Earth 25 million years ahead', 'and without a scenario, no further than the fork');
});

test('a name is whatever the link says, so it is kept short, on one line, and dropped if it reads as an address', () => {
  assert.equal(cleanName('  San   Antonio \n'), 'San Antonio');
  assert.equal(cleanName('São Tomé'), 'São Tomé');
  assert.equal(cleanName('St. John\'s'), 'St. John\'s');
  assert.equal(cleanName('29.4° N, 98.5° W'), '29.4° N, 98.5° W');
  assert.equal(cleanName('x'.repeat(300)).length, 60);
  assert.equal(cleanName('a\u0000b\u2028c\u0007'), 'a b c');
  for (const address of ['evil.example', 'visit evil.example now', 'https://x', '//x', 'me@x', 'WWW.EXAMPLE.COM']) assert.equal(cleanName(address), '', address);
  // a dropped name leaves the place known by where it is, and nothing of the name in the preview
  const p = previewOf('?t=90&p=29.424,-98.494&n=free-prizes.example', HOME);
  assert.equal(p.title, '29.4° N, 98.5° W, 90 million years ago');
  // what is said goes into the page as text, never as markup
  const sharp = previewOf(`?t=90&p=1,1&n=${encodeURIComponent('"><script>alert(1)</script>')}`, HOME);
  const { page } = withPreview(read('index.html'), sharp);
  assert.ok(!page.includes('<script>alert'));
  assert.ok(page.includes('<meta property="og:title" content="&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;, 90 million years ago">'));
});

// ---- the picture

test('the picture is of the time nearest the link\'s, in its scenario if it is ahead of today', () => {
  const t = (age, scenario = null) => pictureTime(age, scenario);
  assert.deepEqual(t(0), { ahead: false, key: null, at: 0 });
  assert.deepEqual(t(90), { ahead: false, key: null, at: 80 });         // halfway: the nearer to today
  assert.deepEqual(t(91), { ahead: false, key: null, at: 100 });
  assert.deepEqual(t(250), { ahead: false, key: null, at: 240 });
  assert.deepEqual(t(1000), { ahead: false, key: null, at: 1000 });
  assert.deepEqual(t(-150, 'aurica'), { ahead: true, key: 'aurica', at: 150 });
  assert.deepEqual(t(-199, 'amasia'), { ahead: true, key: 'amasia', at: 200 });
  assert.deepEqual(t(-20), { ahead: true, key: SHARED, at: 25 }, 'before the fork, the path three of the four share');
  assert.deepEqual(t(-13, 'novopangaea'), { ahead: true, key: 'novopangaea', at: 25 });
  assert.deepEqual(t(-12, 'novopangaea'), { ahead: false, key: null, at: 0 }, 'nearer today than the first picture ahead: today\'s globe is the closer likeness');
  // every time the site can show has a picture no more than half a step away
  for (let age = 0; age <= 1000; age += 1) assert.ok(Math.abs(t(age).at - age) <= 10, `${age}`);
  for (const s of SCENARIOS) for (let ahead = 13; ahead <= s.ends; ahead += 1) assert.ok(Math.abs(t(-ahead, s.key).at - ahead) <= 12.5, `${s.key} ${ahead}`);
});

test('the side is the place\'s; failing that the side the link\'s view faces; failing that where most of the ground was', () => {
  assert.deepEqual(PICTURES.facings, [-160, -70, 20, 110]);
  assert.equal(sideOfView(-95), 1);
  assert.equal(sideOfView(20), 2);
  assert.equal(sideOfView(64), 2);
  assert.equal(sideOfView(66), 3);
  assert.equal(sideOfView(170), 0, 'across the date line');
  assert.equal(sideOfView(-180), 0);
  const tiny = { grid: 90, facings: [-160, -70, 20, 110], dir: 'previews/x/',
    past: { steps: [0, 20], sides: '01230123' + '-1--2---', homes: '13' },
    ahead: { aurica: { steps: [25], sides: '3-------', homes: '2' } } };
  const then = { ahead: false, key: null, at: 20 };
  assert.equal(sideOfPlace(then, 45, -45, tiny), 1);
  assert.equal(sideOfPlace(then, 45, -170, tiny), null, 'ground that did not exist yet has no side');
  assert.equal(sideOfPlace(then, -45, -170, tiny), 2);
  assert.equal(sideOfPlace({ ahead: true, key: 'aurica', at: 25 }, 89, -179, tiny), 3);
  assert.equal(sideOfPlace({ ahead: false, key: null, at: 0 }, -90, 179.9, tiny), 3, 'the corners are cells too');
  assert.equal(sideOfPlace({ ahead: false, key: null, at: 0 }, 90, -180, tiny), 0);
  const pic = (state) => pictureFor(state, tiny).path;
  assert.equal(pic({ age: 20, scenario: null, pin: { lat: 45, lon: -45 }, view: { lon: 110 } }), 'previews/x/past-20-1.jpg', 'the place\'s side, whichever way the link faces');
  assert.equal(pic({ age: 20, scenario: null, pin: { lat: 45, lon: -170 }, view: { lon: 110 } }), 'previews/x/past-20-3.jpg', 'no ground then: the side the link faces');
  assert.equal(pic({ age: 20, scenario: null, pin: { lat: 45, lon: -170 }, view: null }), 'previews/x/past-20-3.jpg', 'neither: where most of the ground was');
  assert.equal(pic({ age: 20, scenario: null, pin: null, view: { lon: 15 } }), 'previews/x/past-20-2.jpg');
  assert.equal(pic({ age: 3, scenario: null, pin: null, view: null }), 'previews/x/past-0-1.jpg');
  assert.equal(pic({ age: -30, scenario: 'aurica', pin: { lat: 80, lon: -170 }, view: null }), 'previews/x/aurica-25-3.jpg');
});

test('the table of sides covers every picture\'s time and every cell of today\'s globe', () => {
  const cells = (180 / PICTURES.grid) * (360 / PICTURES.grid);
  assert.equal(PICTURES.grid, 5);
  assert.deepEqual(PICTURES.past.steps, Array.from({ length: 51 }, (_, i) => i * 20));
  for (const s of SCENARIOS) {
    assert.deepEqual(PICTURES.ahead[s.key].steps, Array.from({ length: s.ends / 25 }, (_, i) => (i + 1) * 25), s.key);
  }
  assert.deepEqual(Object.keys(PICTURES.ahead).sort(), SCENARIOS.map((s) => s.key).sort());
  for (const part of [PICTURES.past, ...Object.values(PICTURES.ahead)]) {
    assert.equal(part.sides.length, part.steps.length * cells);
    assert.match(part.sides, /^[0-3-]+$/);
    assert.match(part.homes, /^[0-3]+$/);
    assert.equal(part.homes.length, part.steps.length);
  }
  // today every cell is somewhere, and the side shown when nothing is said is the one the site opens on
  assert.ok(!PICTURES.past.sides.slice(0, cells).includes('-'));
  assert.equal(PICTURES.facings[Number(PICTURES.past.homes[0])], -70);
});

test('the table says what the site\'s own model says, for places followed with the site\'s own code', async () => {
  const data = new URL('../public/data/v1/', import.meta.url);
  const json = (name) => JSON.parse(fs.readFileSync(new URL(name, data), 'utf8'));
  const bytes = async (name) => { const b = fs.readFileSync(new URL(name, data)); return unpacked(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
  const mesh = loadMesh(json('mesh.json'), await bytes('mesh.bin'));
  const motion = loadMotion(json('motion.json'), await bytes('motion.bin'));
  const future = loadFuture(json('future.json'));
  // the middles of cells well inside a continent, so that the cell and the place ride the same plate
  const places = [['Texas', 32.5, -97.5], ['central India', 22.5, 77.5], ['Germany', 52.5, 12.5], ['Western Australia', -27.5, 122.5], ['Brazil', -12.5, -52.5], ['Congo', -2.5, 22.5], ['Siberia', 62.5, 102.5]];
  let checked = 0;
  for (const [name, lat, lon] of places) {
    const crust = crustToday(mesh, motion, lonLatToVec(lon, lat));
    const pin = { present: crust.present, plateId: motion.ids[crust.plate], until: crust.until };
    for (const age of [0, 100, 240, 400]) {
      const where = pinPosition(motion, pin, age);
      const side = sideOfPlace({ ahead: false, key: null, at: age }, lat, lon);
      if (!where) { assert.equal(side, null, `${name} at ${age}`); continue; }
      assert.equal(side, sideOfView(vecToLonLat(where)[0]), `${name} at ${age} million years ago`);
      checked += 1;
    }
    for (const s of SCENARIOS) {
      const where = placeAhead(future, scenarioOf(future, s.key), lon, lat, s.ends);
      const side = sideOfPlace({ ahead: true, key: s.key, at: s.ends }, lat, lon);
      assert.equal(side, where ? sideOfView(vecToLonLat(where)[0]) : null, `${name} at the end of ${s.name}`);
      checked += where ? 1 : 0;
    }
  }
  assert.ok(checked >= 40, `${checked} places and times had a side to compare`);
});

test('every picture the table can ask for is there: 348 of them, each 1200 by 630', () => {
  const folder = new URL(`../public/${PICTURES.dir}`, import.meta.url);
  assert.match(PICTURES.dir, /^previews\/[0-9a-f]{12}\/$/, 'the folder is named after the pictures themselves');
  const names = [];
  for (const at of PICTURES.past.steps) for (let side = 0; side < 4; side += 1) names.push(`past-${at}-${side}.jpg`);
  for (const [key, part] of Object.entries(PICTURES.ahead)) for (const at of part.steps) for (let side = 0; side < 4; side += 1) names.push(`${key}-${at}-${side}.jpg`);
  assert.equal(names.length, 348);
  assert.deepEqual(fs.readdirSync(folder).sort(), [...names].sort(), 'those and no others');
  assert.deepEqual(fs.readdirSync(new URL('../public/previews/', import.meta.url)), [PICTURES.dir.split('/')[1]], 'one set of pictures, not an old one beside it');
  let total = 0;
  for (const name of names) {
    const jpeg = fs.readFileSync(new URL(name, folder));
    total += jpeg.length;
    assert.ok(jpeg[0] === 0xff && jpeg[1] === 0xd8, name);
    let i = 2;        // to the frame header, which holds the size
    while (i < jpeg.length && !(jpeg[i] === 0xff && [0xc0, 0xc1, 0xc2].includes(jpeg[i + 1]))) i += 2 + jpeg.readUInt16BE(i + 2);
    assert.deepEqual([jpeg.readUInt16BE(i + 7), jpeg.readUInt16BE(i + 5)], [1200, 630], name);
    assert.ok(jpeg.length < 160_000, `${name} is ${jpeg.length} bytes`);
  }
  assert.ok(total < 26_000_000, `the pictures are ${(total / 1e6).toFixed(1)} MB together`);
  // and whatever a link says, the picture picked for it is one of them
  for (const search of ['?t=90&p=29.424,-98.494', '?t=999&p=-89,179', '?t=-250&s=aurica&p=0,0', '?t=-25&p=60,-150', '?v=170,-80', '?t=433&v=-1,1', '?t=-200&s=amasia']) {
    const { image } = previewOf(search, HOME);
    assert.ok(names.includes(image.split('/').pop()), `${search}: ${image}`);
    assert.ok(image.startsWith(`${HOME}/${PICTURES.dir}`));
  }
});

// ---- the page's lines, and the host's answer

test('a preview is written into the page\'s own lines, each found once, and nothing else on the page is touched', () => {
  const html = read('index.html');
  const preview = previewOf(`?t=90&${SAN_ANTONIO}`, HOME);
  const { page, missing } = withPreview(html, preview);
  assert.deepEqual(missing, []);
  const line = (name) => page.match(new RegExp(`<meta property="${name}" content="([^"]*)">`))[1];
  assert.equal(line('og:title'), 'San Antonio, 90 million years ago');
  assert.equal(line('og:description'), TAGLINE);
  assert.equal(line('og:url'), `${HOME}/at?t=90&amp;${SAN_ANTONIO.replace(/&/g, '&amp;')}`);
  assert.equal(line('og:image'), preview.image);
  assert.equal(line('og:image:alt'), preview.alt);
  assert.deepEqual(LINES.map(([name]) => name), ['og:title', 'og:description', 'og:url', 'og:image', 'og:image:alt']);
  // the rest is the page as it was: the same size of picture, the same kind of card, and the page's one address for search engines
  const others = (text) => text.split('\n').filter((l) => !LINES.some(([name]) => l.includes(`property="${name}"`)));
  assert.deepEqual(others(page), others(html));
  for (const kept of ['<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">', '<meta name="twitter:card" content="summary_large_image">', `<link rel="canonical" href="${HOME}/">`]) assert.ok(page.includes(kept), kept);
  // a page that has lost a line is said to have, and the others are still written
  const lost = withPreview(html.replace(/<meta property="og:url"[^>]*>\n/, ''), preview);
  assert.deepEqual(lost.missing, ['og:url']);
  assert.ok(lost.page.includes('content="San Antonio, 90 million years ago"'));
});

const hostWith = (files) => {
  const asked = [];
  const env = { ASSETS: { fetch: async (url) => {
    const { pathname } = new URL(url);
    asked.push(pathname);
    const file = files[pathname];
    if (!file) return new Response('nothing', { status: 404 });
    return new Response(file.body, { status: 200, headers: { 'Content-Type': file.type, ETag: '"abc"', 'Content-Length': String(file.body.length),
      'Content-Security-Policy': "default-src 'self'", 'Strict-Transport-Security': 'max-age=31536000' } });
  } } };
  return { env, asked };
};
const FILES = () => ({
  '/index.html': { body: read('index.html'), type: 'text/html; charset=utf-8' },
  '/404.html': { body: '<h1>No page at this address</h1>', type: 'text/html; charset=utf-8' },
  '/share.jpg': { body: 'the one picture', type: 'image/jpeg' },
});

test('the host answers a link copied from Share with the page, its lines rewritten, and keeps no copy', async () => {
  const { env, asked } = hostWith(FILES());
  const reply = await worker.fetch(new Request(`${HOME}/at?t=90&${SAN_ANTONIO}`), env);
  assert.equal(reply.status, 200);
  assert.equal(reply.headers.get('cache-control'), 'no-store', 'the address holds a place and a time');
  assert.equal(reply.headers.get('etag'), null);
  assert.equal(reply.headers.get('content-length'), null, 'the page is a different length now');
  assert.equal(reply.headers.get('content-type'), 'text/html; charset=utf-8');
  assert.equal(reply.headers.get('content-security-policy'), "default-src 'self'", 'the page\'s own security headers come along');
  assert.equal(reply.headers.get('strict-transport-security'), 'max-age=31536000');
  assert.deepEqual(asked, ['/index.html']);
  const page = await reply.text();
  assert.ok(page.includes('<meta property="og:title" content="San Antonio, 90 million years ago">'));
  assert.ok(page.includes(`<meta property="og:image" content="${HOME}/${PICTURES.dir}past-80-1.jpg">`), 'the Americas\' side of the globe of 80 million years ago');
  assert.equal(page.length > 5000 && page.includes('<div id="app"'), true, 'it is the site\'s page, not a page of its own');
  // a preview of a branch points at its own pictures
  const branch = await (await worker.fetch(new Request(`https://a-branch.example.workers.dev/at?t=90&${SAN_ANTONIO}`), env)).text();
  assert.ok(branch.includes(`content="https://a-branch.example.workers.dev/${PICTURES.dir}past-80-1.jpg"`));
  // a link that says nothing is the page as it is
  assert.equal(await (await worker.fetch(new Request(`${HOME}/at`), env)).text(), read('index.html'));
  // asked only for its headers
  const head = await worker.fetch(new Request(`${HOME}/at?t=90`, { method: 'HEAD' }), env);
  assert.equal(head.status, 200);
  assert.equal(await head.text(), '');
  // one address for a link, so the page's files are found beside it
  const slash = await worker.fetch(new Request(`${HOME}/at/?t=90&${SAN_ANTONIO}`), env);
  assert.equal(slash.status, 308);
  assert.equal(slash.headers.get('location'), `${HOME}/at?t=90&${SAN_ANTONIO}`);
  // nothing can be sent to it
  const post = await worker.fetch(new Request(`${HOME}/at?t=90`, { method: 'POST', body: 'x' }), env);
  assert.equal(post.status, 405);
  assert.equal(post.headers.get('allow'), 'GET, HEAD');
});

test('the host writes nothing down and asks nothing of anyone but its own files', () => {
  for (const name of ['host/worker.js', 'host/preview.js', 'host/missing.js']) {
    const code = read(name).replace(/^\s*\/\/.*$/gm, '');
    assert.doesNotMatch(code, /console\.|\bfetch\((?!request|new URL\('\/)|caches\.|\.put\(|waitUntil|KV|R2|D1\b/, name);
  }
  assert.deepEqual([...read('host/worker.js').matchAll(/env\.(\w+)/g)].map((m) => m[1]).filter((v, i, a) => a.indexOf(v) === i), ['ASSETS'], 'the site\'s own files are all it is given');
  assert.deepEqual([...read('host/worker.js').matchAll(/ASSETS\.fetch\(new URL\('([^']+)'/g)].map((m) => m[1]).sort(), ['/index.html', '/share.jpg']);
});

test('a picture that is no longer there gets the site\'s one picture, and anything else is still not found', async () => {
  const { env, asked } = hostWith(FILES());
  const old = await worker.fetch(new Request(`${HOME}/previews/0123456789ab/past-80-1.jpg`), env);
  assert.equal(old.status, 200);
  assert.equal(old.headers.get('content-type'), 'image/jpeg');
  assert.equal(old.headers.get('cache-control'), 'public, max-age=3600', 'not for good: it stands in for another picture');
  assert.equal(await old.text(), 'the one picture');
  for (const nowhere of ['/previews/0123456789ab/past-80-1.png', '/previews/past-80-1.jpg', '/previews/a/b/c.jpg', '/attic', '/at/all', '/assets/main-NEWER.js']) {
    const reply = await worker.fetch(new Request(`${HOME}${nowhere}`), env);
    assert.equal(reply.status, 404, nowhere);
    assert.equal(reply.headers.get('cache-control'), 'no-store', nowhere);
    assert.equal(await reply.text(), '<h1>No page at this address</h1>');
  }
  assert.ok(asked.includes('/404.html') && asked.includes('/share.jpg'));
});
