import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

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

