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

test('a place is found by its own letters and by plain ones', () => {
  const p = new Places('');
  p.countries = ['Poland', 'Turkey'];
  p.regions = [];
  p.add([['Łódź', 'Lodz', -1, 0, 51.75, 19.47, 768], ['İzmir', 'Izmir', -1, 1, 38.41, 27.14, 2500], ['Nowy Sącz', 'Nowy Sacz', -1, 0, 49.62, 20.7, 84]]);
  assert.equal(p.search('Łódź')[0].name, 'Łódź');
  assert.equal(p.search('łód')[0].name, 'Łódź');
  assert.equal(p.search('lodz')[0].name, 'Łódź');
  assert.equal(p.search('izmir')[0].name, 'İzmir');
  assert.equal(p.search('sącz')[0].name, 'Nowy Sącz', 'a later word of the name');
  assert.equal(p.search('sacz')[0].name, 'Nowy Sącz');
  assert.equal(p.search('odz').length, 0, 'the middle of a word does not match');
});

test('words after a comma narrow by region or country', () => {
  const p = sample();
  assert.equal(p.search('san antonio, chile')[0].country, 'Chile');
  assert.equal(p.search('San Antonio, Texas').length, 2);
  assert.equal(placeLabel(p.search('santa ana')[0]), 'United States');
  assert.equal(placeLabel(p.search('san antonio')[0]), 'Texas, United States');
  // a region named as its place, or as its country, is not said twice
  assert.equal(placeLabel({ name: 'Saint-Denis', region: 'Reunion', country: 'Reunion' }), 'Reunion');
  assert.equal(placeLabel({ name: 'Singapore', region: 'Singapore', country: 'Singapore' }), 'Singapore');
});

test('nearest names a tapped spot by a listed place close by', () => {
  const p = sample();
  assert.equal(p.nearest(29.6, -98.4).place.region, 'Texas');
  assert.equal(p.nearest(0, 0), null);
});

test('nearest can be asked for one place by name, so a pin never borrows a neighbor\'s state', () => {
  const p = sample();
  // a spot beside West San Antonio Heights that is named after San Antonio
  const byName = p.nearest(29.5, -98.61, 80, (r) => r.name === 'San Antonio');
  assert.equal(byName.place.thousands, 1434);
  assert.equal(p.nearest(29.5, -98.61).place.name, 'West San Antonio Heights');
  assert.equal(p.nearest(29.5, -98.61, 80, (r) => r.name === 'Santa Ana'), null, 'no place of that name is near');
});

test('search covers the smaller places once they arrive, and says when they have', async () => {
  let release;
  const second = new Promise((resolve) => { release = resolve; });
  const first = { countries: ['United States'], regions: ['Texas'], rows: [['San Antonio', 0, 0, 0, 29.424, -98.494, 1434]] };
  const more = { rows: [['Helotes', 0, 0, 0, 29.578, -98.69, 9]] };
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url) => ({ ok: true, json: async () => (String(url).endsWith('places-1.json') ? first : (await second, more)) });
  try {
    const p = new Places('data/');
    let told = 0;
    p.onMore = () => { told += 1; };
    await p.load();
    assert.equal(p.complete, false);
    assert.equal(p.search('helotes').length, 0, 'the small town is not in yet');
    assert.equal(p.search('san antonio').length, 1);
    const waiting = p.whenComplete();
    release();
    await waiting;
    assert.equal(p.complete, true);
    assert.equal(told, 1);
    assert.equal(p.search('helotes')[0].name, 'Helotes');
  } finally {
    globalThis.fetch = realFetch;
  }
});

test('a place list that fails to load can be tried again', async () => {
  const realFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => { calls += 1; return { ok: false, status: 503, json: async () => ({}) }; };
  try {
    const p = new Places('data/');
    await assert.rejects(p.load());
    await p.whenComplete();
    assert.equal(p.complete, false);
    await assert.rejects(p.load());
    assert.equal(calls, 3);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test('smaller places that fail to arrive are fetched again on a later search, without doubling the rest', async () => {
  const first = { countries: ['United States'], regions: ['Texas'], rows: [['San Antonio', 0, 0, 0, 29.424, -98.494, 1434]] };
  const more = { rows: [['Seguin', 0, 0, 0, 29.569, -97.965, 28]] };
  const realFetch = globalThis.fetch;
  let secondCalls = 0;
  globalThis.fetch = async (url) => {
    if (String(url).endsWith('places-1.json')) return { ok: true, json: async () => first };
    secondCalls += 1;
    return secondCalls === 1 ? { ok: false, status: 503, json: async () => ({}) } : { ok: true, json: async () => more };
  };
  try {
    const p = new Places('data/');
    await p.whenComplete();
    assert.equal(p.complete, false, 'the first try for the smaller places failed');
    assert.equal(p.search('seguin').length, 0);
    await p.whenComplete();
    assert.equal(p.complete, true);
    assert.equal(secondCalls, 2);
    assert.equal(p.search('seguin')[0].name, 'Seguin');
    assert.equal(p.rows.length, 2, 'the larger places were not added twice');
    await p.load();
    assert.equal(secondCalls, 2, 'nothing more is fetched once everything is in');
  } finally {
    globalThis.fetch = realFetch;
  }
});

test('a country or a region can be searched for, and offers a place that stands for it', () => {
  const p = new Places('');
  p.countries = ['Georgia', 'Kenya', 'United States'];
  p.regions = ['Georgia', 'Nairobi Area', 'Texas'];
  p.add([
    ['Nairobi', 0, 1, 1, -1.283, 36.817, 2750, 1],
    ['Mombasa', 0, -1, 1, -4.054, 39.663, 799],
    ['Tbilisi', 0, -1, 0, 41.694, 44.834, 1049, 1],
    ['Atlanta', 0, 0, 2, 33.749, -84.388, 499],
    ['Houston', 0, 2, 2, 29.763, -95.363, 2304],
    ['San Antonio', 0, 2, 2, 29.424, -98.494, 1434],
    ['Kenyatta', 0, -1, 1, -1.1, 37.0, 30],
  ]);
  const kenya = p.search('Kenya');
  assert.equal(kenya[0].name, 'Nairobi');
  assert.equal(kenya[0].via, 'Capital of Kenya');
  assert.equal(kenya[1].name, 'Kenyatta', 'places whose own names match still follow');
  const texas = p.search('texas');
  assert.equal(texas[0].name, 'Houston');
  assert.equal(texas[0].via, 'Largest city in Texas, United States');
  const georgia = p.search('georgia').map((r) => r.via);
  assert.deepEqual(georgia, ['Capital of Georgia', 'Largest city in Georgia, United States']);
  assert.equal(p.search('united st')[0].via, 'Largest city in United States', 'with no capital in the list, the largest place stands in');
  assert.equal(p.search('ke').some((r) => r.via), false, 'two letters are too few to guess a country from');
  assert.equal(p.search('nairobi')[0].via, undefined, 'a place found by its own name is listed as itself');
});
