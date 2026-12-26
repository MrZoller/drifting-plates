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

test('the host config: static files, one script for what is missing, pages under their own names', () => {
  const config = JSON.parse(read('wrangler.jsonc').replace(/^\s*\/\/.*$/gm, ''));
  assert.equal(config.name, 'drifting-plates', 'the name of the Worker in the Cloudflare account: its builds fail if the two differ');
  assert.match(config.compatibility_date, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(fs.existsSync(path.join(site, config.main)));
  assert.deepEqual(config.assets, { directory: './dist', binding: 'ASSETS', not_found_handling: 'none', html_handling: 'none' });
  assert.deepEqual(config.previews, {}, 'a preview of a branch is the same site: Cloudflare\'s preview command refuses a config without this block');
  assert.deepEqual(Object.keys(config).sort(), ['assets', 'compatibility_date', 'main', 'name', 'previews'], 'nothing else: no routes, no stores, no secrets');
});

test('files named after their contents may be kept for a year; nothing else is told to be kept', () => {
  const rules = headerRules(read('public', '_headers'));
  const kept = rules.filter((r) => r.headers['cache-control']);
  assert.deepEqual(kept.map((r) => r.match).sort(), ['/assets/*', '/data/*']);
  for (const r of kept) assert.equal(r.headers['cache-control'], `public, max-age=${YEAR}, immutable`);
  // and both really are named after their contents: Vite's built files by default, the bundle by vite.config.js
  assert.ok(!/assetFileNames|entryFileNames|chunkFileNames/.test(read('vite.config.js')), 'Vite keeps its own naming, which carries a hash of each file');
  assert.ok(rules.length <= 100 && read('public', '_headers').split('\n').every((line) => line.length <= 2000), 'within the host\'s limits for this file');
});

test('every answer carries the security headers, and scripts may come only from the site and the page counter', () => {
  const all = headerRules(read('public', '_headers')).find((r) => r.match === '/*').headers;
  assert.equal(all['x-content-type-options'], 'nosniff');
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
    assert.ok(![...html.matchAll(/<(?:script|link|img|source|iframe)\b[^>]*\s(?:src|href)="(https?:)?\/\//g)].length, `${page} loads nothing from another host`);
  }
});

test('only a workers.dev address is kept out of search engines', () => {
  const rules = headerRules(read('public', '_headers')).filter((r) => r.headers['x-robots-tag']);
  assert.deepEqual(rules.map((r) => [r.match, r.headers['x-robots-tag']]), [['https://:worker.:account.workers.dev/*', 'noindex']]);
  // a crawler has to be let in to read that header, so robots.txt shuts nothing
  const robots = read('public', 'robots.txt').split('\n').filter((l) => l.trim() && !l.startsWith('#'));
  assert.deepEqual(robots, ['User-agent: *', 'Allow: /']);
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
  assert.equal(c['search engines']['this address should be'], record.asked === 'driftingplates.com' ? 'findable' : record.asked === 'a workers.dev address' ? 'kept out of search engines' : c['search engines']['this address should be']);
  if (c['the first visit'].ran) assert.ok(c['the first visit']['on the wire, MB'] <= c['the first visit']['budget, MB']);
  if (c['in a browser'].ran) {
    assert.deepEqual(c['in a browser']['refused by the content policy'], []);
    assert.deepEqual(c['in a browser']['requests to other hosts'], [], 'the site asks nothing of any other host');
  }
});
