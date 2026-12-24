import test from 'node:test';
import assert from 'node:assert/strict';
import { Places, placeLabel } from '../src/places.js';

function sample() {
  const p = new Places('');
  p.countries = ['Chile', 'Germany', 'United States'];
  p.regions = ['Bavaria', 'Texas', 'Valparaiso'];
  p.add([
    ['San Antonio', 0, 1, 2, 29.424, -98.494, 1434],
    ['San Antonio', 0, 2, 0, -33.595, -71.607, 88],
    ['München', 'Munchen', 0, 1, 48.137, 11.575, 1260],
    ['Santa Ana', 0, -1, 2, 33.746, -117.868, 310],
    ['West San Antonio Heights', 0, 1, 2, 29.5, -98.6, 20],
  ]);
  return p;
}

test('search ranks exact names first, then larger places, and ignores accents and case', () => {
  const p = sample();
  assert.deepEqual(p.search('san antonio').map((r) => r.thousands), [1434, 88, 20]);
  assert.equal(p.search('SAN ANT')[0].region, 'Texas');
  assert.equal(p.search('munchen')[0].name, 'München');
  assert.equal(p.search('münch')[0].name, 'München');
  assert.equal(p.search('s').length, 0);
  assert.equal(p.search('nowhere').length, 0);
});

test('words after a comma narrow by region or country', () => {
  const p = sample();
  assert.equal(p.search('san antonio, chile')[0].country, 'Chile');
  assert.equal(p.search('San Antonio, Texas').length, 2);
  assert.equal(placeLabel(p.search('santa ana')[0]), 'United States');
  assert.equal(placeLabel(p.search('san antonio')[0]), 'Texas, United States');
});

test('nearest names a tapped spot by a listed place close by', () => {
  const p = sample();
  assert.equal(p.nearest(29.6, -98.4).place.region, 'Texas');
  assert.equal(p.nearest(0, 0), null);
});
