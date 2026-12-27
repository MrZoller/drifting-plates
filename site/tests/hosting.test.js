// How the site is hosted: the data bundle the host builds from, the folder it is served under, the
// rules the host is given, and the one script that runs there. docs/hosting.md describes the setup;
// passes/host.py asks a deployed address the same questions these tests ask the files.
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import missing from '../host/missing.js';
import { DATA_DIR } from '../src/data-dir.js';
import { bundleName } from '../vite.config.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const site = path.join(here, '..');
const read = (...parts) => fs.readFileSync(path.join(site, ...parts), 'utf8');
const bundle = path.join(site, 'public', 'data', 'v1');
const sha = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const YEAR = 31536000;

// A _headers file as the host reads it: a line that starts a rule, then indented "Name: value" lines.
function headerRules(text) {
  const rules = [];
  for (const line of text.split('\n')) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    if (!/^\s/.test(line)) rules.push({ match: line.trim(), headers: {} });
    else {
      const at = line.indexOf(':');
      rules.at(-1).headers[line.slice(0, at).trim().toLowerCase()] = line.slice(at + 1).trim();
    }
  }
  return rules;
}

// ---- the data bundle: in the repository, whole, and as its manifest describes

test('the data bundle is in the repository', () => {
  // The host builds the site from the repository alone, and so does GitHub when it runs these tests.
  // Every other test of the bundle skips itself when the bundle is missing; this one does not.
  assert.ok(fs.existsSync(path.join(bundle, 'manifest.json')), 'site/public/data/v1 is missing: python3 pipeline/build.py makes it, and it is committed');
});

test('every file of the bundle is the file its manifest describes, and nothing else is there', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(bundle, 'manifest.json'), 'utf8'));
  const there = fs.readdirSync(bundle).filter((f) => f !== 'manifest.json').sort();
  assert.deepEqual(there, Object.keys(manifest.files).sort(), 'the folder and the manifest list the same files');
  for (const [name, want] of Object.entries(manifest.files)) {
    const file = path.join(bundle, name);
    assert.equal(fs.statSync(file).size, want.bytes, `${name} is the size the manifest gives`);
    assert.equal(sha(file), want.sha256, `${name} is the file the manifest describes: a bundle is committed whole, not in part`);
  }
});

test('nothing in the bundle is near the limits of the host', () => {
  // Cloudflare takes files of up to 25 MiB and 20,000 of them on the free plan. The bundle is far
  // below both; this is here for the day narration audio or finer maps are added.
  const sizes = fs.readdirSync(bundle).map((f) => fs.statSync(path.join(bundle, f)).size);
  assert.ok(Math.max(...sizes) < 5 * 1024 * 1024, 'no file over 5 MiB');
  assert.ok(sizes.length < 200 && sizes.reduce((a, b) => a + b, 0) < 25 * 1024 * 1024, 'the whole bundle under 25 MiB');
});

// ---- the folder the built site serves the bundle from

test('the built site serves the bundle from a folder named after its contents', () => {
  const name = bundleName();
  assert.match(name, /^[0-9a-f]{16}$/);
  assert.equal(name, sha(path.join(bundle, 'manifest.json')).slice(0, 16), 'the first 16 hex digits of the SHA-256 of the manifest, which lists the SHA-256 of every other file');
  // a different bundle gets a different folder, so a browser told to keep data files for good never mixes two bundles
  const other = fs.mkdtempSync(path.join(os.tmpdir(), 'bundle-'));
  fs.writeFileSync(path.join(other, 'manifest.json'), fs.readFileSync(path.join(bundle, 'manifest.json'), 'utf8').replace('"built"', '"built" '));
  assert.notEqual(bundleName(other), name);
  assert.equal(bundleName(path.join(other, 'not-there')), null, 'and no bundle gives no name: the build then serves nothing under data/');
  fs.rmSync(other, { recursive: true });
});

test('unbuilt, the site reads the folder the data build writes, and no file names the folder itself', () => {
  assert.equal(DATA_DIR, 'data/v1/');
  const config = read('vite.config.js');
  assert.match(config, /__DATA_DIR__: JSON\.stringify\(name \? `data\/\$\{name\}\/` : `\$\{SOURCE\}\/`\)/);
  for (const file of ['src/main.js', 'src/page.js', 'src/places.js', 'src/sea.js', 'src/globe/paleo.js', 'src/globe/outlines.js', 'index.html', 'about.html', 'methods.html']) {
    assert.ok(!read(file).includes('data/v1'), `${file} takes the folder from src/data-dir.js`);
  }
});

// ---- what the host is told

test('the host config: static files, one script for addresses that have no file, pages under their own names', () => {
  const config = JSON.parse(read('wrangler.jsonc').replace(/^\s*\/\/.*$/gm, ''));
  assert.equal(config.name, 'drifting-plates', 'the name of the Worker in the Cloudflare account: its builds fail if the two differ');
  assert.match(config.compatibility_date, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(config.main, 'host/worker.js');
  assert.ok(fs.existsSync(path.join(site, config.main)));
  assert.deepEqual(config.assets, { directory: './dist', binding: 'ASSETS', not_found_handling: 'none', html_handling: 'none' });
  assert.deepEqual(config.previews, {}, 'a preview of a branch is the same site: Cloudflare\'s preview command refuses a config without this block');
  assert.deepEqual(Object.keys(config).sort(), ['assets', 'compatibility_date', 'main', 'name', 'previews'], 'nothing else: no routes, no stores, no secrets');
});

test('files named after their contents may be kept for a year; nothing else is told to be kept', () => {
  const rules = headerRules(read('public', '_headers'));
  const kept = rules.filter((r) => r.headers['cache-control']);
  assert.deepEqual(kept.map((r) => r.match).sort(), ['/assets/*', '/data/*', '/previews/*']);
  for (const r of kept) assert.equal(r.headers['cache-control'], `public, max-age=${YEAR}, immutable`);
  // and all three really are named after their contents: Vite's built files by default, the bundle by vite.config.js,
  // and the preview pictures' folder by the tool that makes them (tests/preview.test.js checks the folder that is there)
  assert.match(read('mark', 'previews.py'), /folder = mark\.hexdigest\(\)\[:12\]/);
  assert.ok(!/assetFileNames|entryFileNames|chunkFileNames/.test(read('vite.config.js')), 'Vite keeps its own naming, which carries a hash of each file');
  assert.ok(rules.length <= 100 && read('public', '_headers').split('\n').every((line) => line.length <= 2000), 'within the host\'s limits for this file');
});

test('every answer carries the security headers, and scripts may come only from the site and the page counter', () => {
  const all = headerRules(read('public', '_headers')).find((r) => r.match === '/*').headers;
  assert.equal(all['x-content-type-options'], 'nosniff');
  assert.equal(all['strict-transport-security'], 'max-age=31536000', 'HTTPS for a year, on this host only: no other name under the domain is promised');
  assert.equal(all['referrer-policy'], 'strict-origin-when-cross-origin');
  assert.match(all['permissions-policy'], /geolocation=\(self\)/, 'the device\'s location may be asked for by the site itself and by nothing framed in it');
  const policy = Object.fromEntries(all['content-security-policy'].split(';').map((part) => part.trim().split(/\s+/)).map(([name, ...from]) => [name, from]));
  assert.deepEqual(policy['default-src'], ["'self'"]);
  assert.deepEqual(policy['script-src'], ["'self'", 'https://static.cloudflareinsights.com'], 'no inline script, no eval, one outside host');
  assert.deepEqual(policy['connect-src'], ["'self'", 'https://cloudflareinsights.com']);
  assert.deepEqual(policy['object-src'], ["'none'"]);
  assert.deepEqual(policy['frame-ancestors'], ["'none'"]);
  assert.deepEqual(policy['base-uri'], ["'self'"]);
  // the pages hold to it: every script is a file of the site, and nothing is wired up in the markup
  for (const page of ['index.html', 'about.html', 'methods.html']) {
    const html = read(page);
    assert.deepEqual([...html.matchAll(/<script\b([^>]*)>/g)].map((m) => /\ssrc="\/src\/[a-z]+\.js"/.test(m[1])), [true], `${page} has one script, from a file`);
    assert.ok(!/\son[a-z]+="/.test(html), `${page} wires nothing up in its markup`);
    const loads = [...html.matchAll(/<(?:script|link|img|source|iframe)\b[^>]*\s(?:src|href)="(?:https?:)?\/\/[^"]*"[^>]*>/g)].map((m) => m[0]);
    assert.deepEqual(loads.filter((tag) => !tag.startsWith('<link rel="canonical" href="https://driftingplates.com/')), [], `${page} loads nothing from another host: its official address is named, not fetched`);
  }
});

test('only a workers.dev address is kept out of search engines', () => {
  const rules = headerRules(read('public', '_headers')).filter((r) => r.headers['x-robots-tag']);
  assert.deepEqual(rules.map((r) => [r.match, r.headers['x-robots-tag']]), [['https://:worker.:account.workers.dev/*', 'noindex']]);
  // a crawler has to be let in to read that header, so robots.txt shuts nothing
  const robots = read('public', 'robots.txt').split('\n').filter((l) => l.trim() && !l.startsWith('#'));
  assert.deepEqual(robots, ['User-agent: *', 'Allow: /', 'Sitemap: https://driftingplates.com/sitemap.xml']);
});

test('second addresses serve a page that exists, and send the browser nowhere', () => {
  const lines = read('public', '_redirects').split('\n').filter((l) => l.trim() && !l.startsWith('#')).map((l) => l.trim().split(/\s+/));
  assert.deepEqual(lines, [['/', '/index.html', '200'], ['/about', '/about.html', '200'], ['/methods', '/methods.html', '200']]);
  const pages = read('vite.config.js').match(/input: \{([^}]*)\}/)[1];
  for (const [, to] of lines) assert.ok(pages.includes(`'${to.slice(1)}'`), `${to} is a page the build makes`);
});

test('the not-found page stands by itself, wherever it is shown', () => {
  // The host serves it for any address, in any folder, so nothing in it may be relative to its own.
  const html = read('public', '404.html');
  assert.match(html, /<h1>No page at this address<\/h1>/);
  const links = [...html.matchAll(/\s(?:href|src)="([^"]*)"/g)].map((m) => m[1]);
  assert.ok(links.length >= 5 && links.every((to) => to.startsWith('/') && !to.startsWith('//')), 'every address starts at the site\'s root');
  for (const to of links) assert.ok(to === '/' || fs.existsSync(path.join(site, 'public', to)) || fs.existsSync(path.join(site, to)), `${to} exists`);
  assert.ok(!/<script/.test(html), 'no script');
  // its colors are the site's own
  const tokens = read('src', 'tokens.css');
  for (const color of ['#dde2e3', '#fbfaf7', '#1b1d1e', '#14586b']) assert.ok(tokens.includes(color) && html.includes(color), color);
});

// ---- found and shared: what a search engine and a link preview are told

const HOME = 'https://driftingplates.com/';
const PAGES = { 'index.html': '', 'about.html': 'about.html', 'methods.html': 'methods.html' };

test('each page names its one official address, and the picture a shared link shows', () => {
  for (const [file, address] of Object.entries(PAGES)) {
    const html = read(file);
    const tag = (pattern) => html.match(pattern)?.[1];
    assert.equal(tag(/<link rel="canonical" href="([^"]*)"/), HOME + address, `${file}: one address, whatever address it was reached by`);
    assert.equal(tag(/<meta property="og:url" content="([^"]*)"/), HOME + address);
    // a link preview is fetched by another site's server, so the picture's address has to be whole
    assert.equal(tag(/<meta property="og:image" content="([^"]*)"/), `${HOME}share.jpg`);
    assert.equal(tag(/<meta name="twitter:card" content="([^"]*)"/), 'summary_large_image');
    assert.ok(tag(/<meta property="og:image:alt" content="([^"]*)"/).length > 40, 'and says in words what the picture shows');
    assert.equal(tag(/<link rel="manifest" href="([^"]*)"/), '/site.webmanifest');
  }
  const locs = [...read('public', 'sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).sort();
  assert.deepEqual(locs, Object.values(PAGES).map((address) => HOME + address).sort(), 'the site map lists the same three addresses');
});

test('the picture for shared links is the size previews ask for', () => {
  const jpeg = fs.readFileSync(path.join(site, 'public', 'share.jpg'));
  assert.ok(jpeg[0] === 0xff && jpeg[1] === 0xd8, 'a JPEG, which every preview reads');
  let at = 2;
  while (at < jpeg.length && !(jpeg[at] === 0xff && [0xc0, 0xc1, 0xc2].includes(jpeg[at + 1]))) at += 2 + jpeg.readUInt16BE(at + 2);
  assert.deepEqual([jpeg.readUInt16BE(at + 7), jpeg.readUInt16BE(at + 5)], [1200, 630]);
  assert.ok(jpeg.length < 300 * 1024, 'and light enough to be fetched');
});

test('the home-screen manifest names icons that are there, at the sizes it gives', () => {
  const manifest = JSON.parse(read('public', 'site.webmanifest'));
  assert.equal(manifest.name, 'Drifting Plates');
  assert.equal(manifest.start_url, '/');
  assert.equal(manifest.display, 'browser', 'a shortcut to the site in the browser, not an app of its own');
  assert.ok(manifest.icons.some((i) => i.purpose === 'maskable'));
  for (const icon of manifest.icons) {
    const png = fs.readFileSync(path.join(site, 'public', icon.src));
    assert.equal(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, icon.sizes, icon.src);
  }
});

test('what the About page says the site knows about a visitor is true of the code', () => {
  const about = read('about.html');
  const note = about.slice(about.indexOf('<h2 id="privacy">'), about.indexOf('<h2 id="contact">'));
  assert.match(note, /no accounts and no cookies, and the site stores nothing in your browser/);
  assert.match(note, /after the # sign/);
  assert.match(note, /It is sent nowhere, and it is left out of links/);
  // the one way a place and time reach the host: the link Share hands over. Every part of the sentence is held by a test of
  // its own in tests/preview.test.js: the link's form, the host writing nothing down, and the page moving them back.
  assert.match(note, /A link you copy from Share is the one exception\. It carries the place and time before the # sign, so that an app you paste it into can show a preview of that time\. Opening it sends them to the host as part of the address\. The site’s code there uses them to choose the preview and writes nothing down, and the page moves them back behind the # sign as it opens\./);
  // nowhere else does the page put its view before the # sign: its own address is only ever written after it
  const main = read('src', 'main.js');
  assert.equal((main.match(/shareAddress\(/g) ?? []).length, 1, 'the link from Share, and nothing else');
  assert.match(main, /history\.replaceState\(null, '', hash \|\| location\.pathname \+ location\.search\)/);
  assert.equal((main.match(/replaceState|pushState/g) ?? []).length, 1);
  assert.match(note, /A postcard you save is drawn on your device, from what the page already shows\. It goes only where you send it\./);
  assert.match(note, /Cloudflare Web Analytics, which uses no cookies/);
  // nothing kept in the browser, and nothing sent anywhere by the site's own code
  const source = fs.readdirSync(path.join(site, 'src'), { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => read('src', f)).join('\n');
  for (const never of ['localStorage', 'sessionStorage', 'document.cookie', 'indexedDB', 'sendBeacon', 'XMLHttpRequest', 'WebSocket']) {
    assert.ok(!source.includes(never), `the site's code does not use ${never}`);
  }
  // the control the note names is on the page under that name, and a place found that way stays out of links
  assert.match(note, /“Use where I am now”/);
  assert.match(read('index.html'), /<button type="button" class="link" id="locate">Use where I am now<\/button>/);
  assert.match(read('src', 'link.js'), /if \(pin && !pin\.personal\)/);
  // every request the site makes is for one of its own files: an address built from the page's own, never a fixed outside one
  assert.ok(!/fetch\(\s*['"`]https?:/.test(source), 'no request to a fixed outside address');
});

// ---- the one script that runs on the host

test('an address with no file is answered 404 with the not-found page, and the answer is never kept', async () => {
  const asked = [];
  const env = { ASSETS: { fetch: async (url) => {
    asked.push(String(url));
    return new Response('<h1>No page at this address</h1>', { status: 200, headers: {
      'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': `public, max-age=${YEAR}, immutable`, ETag: '"abc"',
      'Content-Security-Policy': "default-src 'self'", 'X-Robots-Tag': 'noindex' } });
  } } };
  // the case it is there for: a built file's address, asked of a location still serving the build before
  const reply = await missing.fetch(new Request('https://driftingplates.com/assets/main-NEWER.js'), env);
  assert.equal(reply.status, 404);
  assert.equal(reply.headers.get('cache-control'), 'no-store', 'not the year the address would have had as a file');
  assert.equal(reply.headers.get('etag'), null);
  assert.deepEqual(asked, ['https://driftingplates.com/404.html'], 'the page comes from the site\'s own files, at the root whatever folder was asked for');
  assert.equal(await reply.text(), '<h1>No page at this address</h1>');
  // the page's other headers come along: the security ones, and "noindex" where the host adds it
  assert.equal(reply.headers.get('content-type'), 'text/html; charset=utf-8');
  assert.equal(reply.headers.get('content-security-policy'), "default-src 'self'");
  assert.equal(reply.headers.get('x-robots-tag'), 'noindex');
  const head = await missing.fetch(new Request('https://driftingplates.com/deep/er/nope', { method: 'HEAD' }), env);
  assert.equal(head.status, 404);
  assert.equal(await head.text(), '');
});

// ---- the record of the host pass

test('the host pass found the site served as these files say', () => {
  const record = JSON.parse(fs.readFileSync(path.join(site, '..', 'passes', 'results', 'host.json'), 'utf8'));
  assert.equal(record.passed, true);
  assert.deepEqual(record.missed, []);
  assert.ok(['this machine', 'a workers.dev address', 'driftingplates.com'].includes(record.asked), 'the record says what kind of address was asked, never the address');
  const c = record.checks;
  assert.equal(c['the files']['data files'], fs.readdirSync(bundle).length - 1);
  assert.equal(c['the files']['data folder'], `data/${bundleName()}/`, 'the record is of a site built from this bundle: python3 passes/host.py <address>');
  assert.deepEqual(c['the files']['not as the manifest describes'], []);
  assert.ok(c['the files']['packed files sent as they are'] && c['the files']['text files compressed on the way']);
  assert.ok(c['what is missing'].rows.length >= 12 && c['what is missing'].rows.every((r) => r.status === 404 && r.kept === 'no-store'));
  assert.ok(c['what a browser may keep'].passed && c['second addresses'].passed && c['security headers'].passed && c['search engines'].passed);
  if (record.asked === 'driftingplates.com') {
    assert.equal(c['plain http'].passed, true, 'on its own domain, plain HTTP sends the browser to HTTPS');
    assert.deepEqual(record.not_run, [], 'and every check was run there');
  } else {
    assert.equal(c['plain http'].passed, null, 'away from the site\'s own domain, what plain HTTP answers is only recorded');
  }
  assert.ok(c['found and shared'].passed, 'each page names its official address and the picture for shared links, and both are there');
  // links copied from Share, asked of the host the way an app that shows previews asks
  const shared = c['links from Share'];
  assert.equal(shared.passed, true);
  assert.deepEqual(shared.links.map((l) => l['og:title']), ['San Antonio, 90 million years ago', 'The Earth 250 million years ago', 'Mumbai, 150 million years ahead', 'London, 700 million years ago']);
  assert.ok(shared.links.every((l) => l.right && l.kept === 'no-store' && l['security headers']), 'each answered with the page, its security headers, and never kept');
  assert.ok(Object.values(shared.pictures).length >= 4 && Object.values(shared.pictures).every((p) => p.right), 'and each picture was there');
  assert.equal(c['search engines']['this address should be'], record.asked === 'driftingplates.com' ? 'findable' : record.asked === 'a workers.dev address' ? 'kept out of search engines' : c['search engines']['this address should be']);
  if (c['the first visit'].ran) assert.ok(c['the first visit']['on the wire, MB'] <= c['the first visit']['budget, MB']);
  if (c['in a browser'].ran) {
    assert.deepEqual(c['in a browser']['refused by the content policy'], []);
    assert.deepEqual(c['in a browser']['requests to other hosts'], [], 'the site asks nothing of any other host but, on its own domain, the page counter');
    const counter = c['the page counter'];
    if (record.asked === 'driftingplates.com') {
      assert.equal(counter.passed, true, 'on its own domain the counter ran, its reports were read, and they are as the About page says');
      assert.ok(counter['reports read'] >= 1 && counter['reports read'] === counter.reports, 'every report was read');
      assert.ok(counter['the address changed with the page still open'] >= 2);
      assert.equal(counter['reports sent while only the address changed'], 0);
      assert.ok(counter['reports read as the page was left, with a place and time in its address'] >= 1);
      assert.deepEqual(counter['pieces of a place or time anywhere in a report'], []);
      // a page opened by a link from Share, on the site's own domain, with the host's own way of adding the counter
      assert.deepEqual(counter['a page opened by a link from Share was reported as'], ['https://driftingplates.com/'], 'it is reported as the front page');
      assert.ok(counter['reports from a page opened by a link from Share'] >= 2, 'as it opened, and as it was left');
      assert.equal(counter['reports from that page that hold the path the link arrived at'], 0);
    } else {
      assert.equal(counter.ran, false, 'the page counter runs only on the site\'s own domain');
      assert.deepEqual(record.not_run, ['plain http', 'the page counter'], 'and away from it, that check is recorded as not run, not as passed');
    }
    assert.deepEqual(counter['addresses with a place or time in them'], [], 'and is never told the place or the time');
    assert.equal(c['in a browser'].steps['a link from Share opens its view, and the address keeps it only after the # sign'], true);
  }
});

// ---- the page counter

test('the site asks the page counter to report a page once, not each time its address changes', () => {
  const src = fs.readFileSync(path.join(site, 'src', 'counter.js'), 'utf8');
  assert.match(src, /window\.__cfBeacon = \{ \.\.\.window\.__cfBeacon, spa: false \}/);
  for (const entry of ['main.js', 'page.js']) {
    assert.match(fs.readFileSync(path.join(site, 'src', entry), 'utf8'), /^import '\.\/counter\.js';$/m, `${entry} is on every page it serves, and brings the switch with it`);
  }
});

test('a rehearsal with Cloudflare\'s own script found the counter told only which page was opened', () => {
  const record = JSON.parse(fs.readFileSync(path.join(site, '..', 'passes', 'results', 'counter.json'), 'utf8'));
  const counter = record['the page counter'];
  assert.equal(record.passed, true, 'python3 passes/counter.py http://127.0.0.1:8787');
  assert.ok(counter['script version'].length === 1 && counter['script version'][0] !== 'None', 'the record names the version of the script it ran');
  assert.ok(counter['reports read'] >= 4 && counter['reports read'] === counter.reports, 'every report was read');
  assert.ok(counter['the address changed with the page still open'] >= 2, 'the place and the time changed during the visit');
  assert.equal(counter['reports sent while only the address changed'], 0, 'and nothing was reported while they did');
  const asLink = counter['a page opened at a place and time was reported as'].map((a) => new URL(a));
  assert.ok(asLink.length === 1 && asLink[0].pathname === '/' && !asLink[0].hash && !asLink[0].search, 'a shared link is reported as the front page, without its place and time');
  assert.ok(counter['reports read as the page was left, with a place and time in its address'] >= 1, 'the report a counter sends as a page is left was read too');
  assert.deepEqual(counter['addresses with a place or time in them'], []);
  assert.deepEqual(counter['pieces of a place or time anywhere in a report'], [], 'no piece of the place or the time is anywhere in any report');
  assert.deepEqual(record['in a browser']['refused by the content policy'], [], 'the content policy lets the counter run');
  // a page opened by a link copied from Share, which carries the place and time before the # sign until the page moves them
  const asShared = counter['a page opened by a link from Share was reported as'].map((a) => new URL(a));
  assert.ok(asShared.length === 1 && asShared[0].pathname === '/' && !asShared[0].hash && !asShared[0].search, 'it is reported as the front page too');
  assert.ok(counter['reports from a page opened by a link from Share'] >= 2, 'as it opened, and as it was left');
  assert.equal(counter['reports from that page that hold the path the link arrived at'], 0);
  assert.equal(record['in a browser'].steps['a link from Share opens its view, and the address keeps it only after the # sign'], true);
});

test('on Cloudflare\'s local server the host answered links from Share with a preview of their own, and kept nothing', () => {
  const record = JSON.parse(fs.readFileSync(path.join(site, '..', 'passes', 'results', 'counter.json'), 'utf8'));
  const shared = record['links from Share'];
  assert.equal(shared.passed, true);
  assert.deepEqual(shared.links.map((l) => l['og:title']), ['San Antonio, 90 million years ago', 'The Earth 250 million years ago', 'Mumbai, 150 million years ahead', 'London, 700 million years ago']);
  for (const link of shared.links) {
    assert.ok(link.right && link.status === 200 && link.kept === 'no-store' && link['security headers'] && link['the site\'s page'], link.link);
    assert.ok(link['og:url'].endsWith(`/${link.link}`), 'the address a preview gives for itself is the link\'s own');
    assert.match(link['og:image'], /\/previews\/[0-9a-f]{12}\/[a-z-]+-\d+-[0-3]\.jpg$/);
  }
  assert.match(shared.links[2]['og:description'], /^One of four published scenarios, not a forecast\. Aurica: /, 'a time ahead says it is a scenario before anything else');
  assert.match(shared.links[3]['og:description'], /Positions this old are inferred from sparse evidence\.$/);
  const pictures = Object.values(shared.pictures);
  assert.ok(pictures.length >= 4 && pictures.every((p) => p.right && p.type === 'image/jpeg' && p['kept for'].seconds === YEAR && p['kept for'].immutable), 'each picture was there, and may be kept for good');
  assert.equal(shared['a link that says nothing']['og:title'], 'Drifting Plates');
  assert.equal(shared['with a slash after it'].status, 308);
  assert.equal(shared['sent to, not asked'].status, 405);
  assert.ok(shared['a picture from an older set']['the one picture'] && shared['a picture from an older set']['kept for'].seconds === 3600);
});
