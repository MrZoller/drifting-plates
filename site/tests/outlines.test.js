import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { outlineStrength } from '../src/globe/outlines.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const bundle = path.join(here, '../public/data/v1');
const skip = fs.existsSync(path.join(bundle, 'outlines.json')) ? false : 'the data bundle is not built here';

test("borders are drawn at any age; today's coast comes in only as the old shores take over", () => {
  assert.deepEqual(outlineStrength(0, true), { coast: 0, borders: 1 });
  assert.deepEqual(outlineStrength(3, true), { coast: 1, borders: 1 });
  assert.deepEqual(outlineStrength(250, true), { coast: 1, borders: 1 });
  const part = outlineStrength(1.5, true).coast;
  assert.ok(part > 0.4 && part < 0.6);
  assert.deepEqual(outlineStrength(250, false), { coast: 0, borders: 0 }, 'turned off, nothing is drawn');
  assert.deepEqual(outlineStrength(-50, true), { coast: 0, borders: 1 }, 'the future starts from today');
});

test('the outline picture puts known places on the right side of the coast and near or far from a border', () => {
  const r = JSON.parse(fs.readFileSync(path.join(here, '../../pipeline/results/outlines.json'), 'utf8'));
  assert.ok(r.checks.length >= 8);
  for (const c of r.checks) {
    assert.equal(c.coast_km < 0, c.on_land, `${c.place}: ${c.coast_km} km from the coast`);
    if (c.on_land) assert.equal(c.border_km < 40, c.border_within_40_km, `${c.place}: nearest border ${c.border_km} km`);
  }
  assert.ok(r.land_share_of_pixels > 0.3 && r.land_share_of_pixels < 0.45, "land's share of a whole-globe picture's pixels");
  assert.ok(r.worst_packing_error_within_20_km_of_a_line_km < 10);
});

test('the bundle holds the outline picture', { skip }, () => {
  const meta = JSON.parse(fs.readFileSync(path.join(bundle, 'outlines.json'), 'utf8'));
  assert.deepEqual(meta.size, [2048, 1024]);
  assert.equal(meta.max_km, 64);
  assert.ok(fs.statSync(path.join(bundle, meta.file)).size > 50000);
});
