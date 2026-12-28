// "Pick one for me": which places can be drawn, how the draw spreads them over the world, and how the
// page asks for one.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BOX, CAPITAL_AS, boxOf, boxes, drawPlace, drawable, placeId, weightOf } from '../src/draw-place.js';
import { Places } from '../src/places.js';
import { loadBundle, pinAt } from '../checks/accuracy.mjs';

const read = (name) => fs.readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
const data = (name) => JSON.parse(read(`public/data/v1/${name}`));

// The list as the page holds it once both files are in.
function bundled() {
  const places = new Places('');
  const first = data('places-1.json');
  places.countries = first.countries;
  places.regions = first.regions;
  places.add(first.rows, true);
  places.add(data('places-2.json').rows);
  return places;
}

// Dice that give the same run every time: a small generator with a fixed start.
function dice(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const places = bundled();
const pool = places.rows.filter(drawable);
const named = (name, country) => places.rows.filter((r) => r.name === name && (!country || r.country === country));

test('the places that can be drawn are capitals, seats of a state or province, and a few great cities', () => {
  const record = JSON.parse(read('../pipeline/results/places.json')).drawable;
  assert.equal(pool.length, record.places, 'as many as the pipeline marked');
  assert.equal(record.places, record.capitals + record.seats + record.largest_of_their_region.length);
  assert.ok(pool.length > 700 && pool.length < 1000);
  // every one is in the first file: the draw does not wait for the smaller towns, or change when they come
  const large = new Places('');
  const first = data('places-1.json');
  large.countries = first.countries;
  large.regions = first.regions;
  large.add(first.rows, true);
  assert.equal(large.rows.filter(drawable).length, pool.length);
  assert.ok(pool.every((r) => r.thousands >= 100));
  // a capital of 100,000 or more can be drawn; a smaller one, which is in the second file, cannot
  assert.ok(large.rows.filter((r) => r.capital).every(drawable));
  assert.ok(places.rows.some((r) => r.capital && !drawable(r)));
  // a seat of a state or province can be drawn from 300,000 up
  assert.ok(pool.filter((r) => !r.capital).every((r) => r.thousands >= 300));
  for (const [name, country] of [['Mexico City', 'Mexico'], ['London', 'United Kingdom'], ['Reykjavík', 'Iceland'], ['Sydney', 'Australia'], ['Honolulu', 'United States'], ['Istanbul', 'Turkey'], ['São Paulo', 'Brazil'], ['La Paz', 'Bolivia']]) {
    assert.ok(named(name, country).some(drawable), `${name} can be drawn`);
  }
  // the largest place of its state or province, of two million or more: the great cities that are no one's capital
  for (const name of record.largest_of_their_region) assert.ok(named(name).some((r) => drawable(r) && r.thousands >= 2000), name);
  for (const name of ['New York City', 'Lagos', 'Ho Chi Minh City', 'Los Angeles', 'Chicago']) assert.ok(record.largest_of_their_region.includes(name), name);
});

test('a neighborhood, or a settlement the list gives a city’s population, cannot be drawn', () => {
  // each is in the list with 300,000 people or more to its name, and is not a place a visitor would know as a city
  for (const name of ['Brooklyn', 'New South Memphis', 'Port-Vladimir', 'New Territories', 'Rasapūdipalem', 'Hanjishart', 'Alimosho', 'Bahçelievler', 'Sadr City', 'Al Mawşil al Jadīdah']) {
    const rows = named(name);
    assert.ok(rows.length && rows.some((r) => r.thousands >= 300), `${name} is in the list`);
    assert.ok(!rows.some(drawable), `${name} cannot be drawn`);
  }
});

test('every place that can be drawn has ground to pin', () => {
  const bundle = loadBundle(new URL('../public/data/v1', import.meta.url).pathname);
  const without = pool.filter((r) => !pinAt(bundle, r.lon, r.lat)).map((r) => r.name);
  assert.deepEqual(without, []);
});

test('a part of the world is a box 30 degrees on a side', () => {
  assert.equal(BOX, 30);
  assert.equal(boxOf({ lat: 51.5, lon: -0.1 }), '4,5');
  assert.equal(boxOf({ lat: 48.9, lon: 2.3 }), '4,6', 'Paris is across the line from London');
  assert.equal(boxOf({ lat: -33.9, lon: 151.2 }), '1,11');
  assert.equal(boxOf({ lat: 0, lon: 180 }), boxOf({ lat: 0, lon: -180 }), 'the two names of one meridian');
  const all = boxes(places.rows);
  assert.equal([...all.values()].reduce((n, list) => n + list.length, 0), pool.length);
  assert.ok(all.size >= 30 && all.size <= 45);
});

test('a capital is drawn as often as a city of two million', () => {
  assert.equal(CAPITAL_AS, 2000);
  assert.equal(weightOf({ thousands: 119, capital: true }), 2000);
  assert.equal(weightOf({ thousands: 9000, capital: true }), 9000);
  assert.equal(weightOf({ thousands: 350, capital: false }), 350);
});

// The chance of each place in one draw with nothing drawn before, worked out and not sampled.
function chances() {
  const all = boxes(places.rows);
  let total = 0;
  for (const list of all.values()) total += Math.sqrt(list.length);
  const out = [];
  for (const list of all.values()) {
    const sum = list.reduce((a, r) => a + weightOf(r), 0);
    for (const r of list) out.push({ row: r, p: (Math.sqrt(list.length) / total) * (weightOf(r) / sum) });
  }
  return out;
}

test('the draw is spread over the world, and the places most people know come up most', () => {
  const each = chances();
  assert.ok(Math.abs(each.reduce((a, c) => a + c.p, 0) - 1) < 1e-9);
  const by = new Map();
  for (const c of each) by.set(c.row.country, (by.get(c.row.country) ?? 0) + c.p);
  // a plain draw from the cities of 300,000 or more would land in China or India more than one time in four
  const large = places.rows.filter((r) => r.thousands >= 300);
  assert.ok(large.filter((r) => r.country === 'China' || r.country === 'India').length / large.length > 0.25);
  assert.ok(by.get('China') + by.get('India') < 0.15);
  assert.ok(Math.max(...by.values()) < 0.1, 'no country takes one draw in ten');
  assert.ok(by.size >= 160, 'and nearly every country can come up');
  const south = each.filter((c) => c.row.lat < 0).reduce((a, c) => a + c.p, 0);
  assert.ok(south > 0.2 && south < 0.35, 'the southern half of the world has its share');
  const americas = each.filter((c) => c.row.lon < -30).reduce((a, c) => a + c.p, 0);
  assert.ok(americas > 0.18 && americas < 0.32);
  // no one place dominates, and the twenty likeliest are all names a visitor has heard
  each.sort((a, b) => b.p - a.p);
  assert.ok(each[0].p < 0.02);
  const top = each.slice(0, 12).map((c) => c.row.name);
  for (const name of ['Mexico City', 'Lagos', 'Shanghai', 'New York City', 'London', 'São Paulo']) assert.ok(top.includes(name), `${name} is among the likeliest`);
});

test('drawn with dice, the places come out as often as worked out', () => {
  const random = dice(20261228);
  const seen = new Map();
  const N = 40000;
  for (let i = 0; i < N; i += 1) {
    const { row } = drawPlace(places.rows, { random });
    seen.set(row.country, (seen.get(row.country) ?? 0) + 1);
  }
  const by = new Map();
  for (const c of chances()) by.set(c.row.country, (by.get(c.row.country) ?? 0) + c.p);
  for (const country of ['China', 'United States', 'Brazil', 'Australia', 'Nigeria', 'India']) {
    assert.ok(Math.abs(seen.get(country) / N - by.get(country)) < 0.006, `${country}: ${seen.get(country) / N} against ${by.get(country)}`);
  }
});

test('the next place is from another part of the world, on another plate, and never one drawn before', () => {
  const bundle = loadBundle(new URL('../public/data/v1', import.meta.url).pathname);
  const plates = new Map();
  const plateOf = (r) => {
    if (!plates.has(r)) plates.set(r, pinAt(bundle, r.lon, r.lat)?.plateId ?? null);
    return plates.get(r);
  };
  const random = dice(7);
  const drawn = new Set();
  let last = { box: null, plate: null };
  let sameBox = 0;
  let samePlate = 0;
  const first = 600;          // well short of the whole list, so every wish can still be met
  for (let i = 0; i < pool.length; i += 1) {
    const pick = drawPlace(places.rows, { random, drawn, lastBox: last.box, lastPlate: last.plate, plateOf });
    assert.ok(pick && drawable(pick.row));
    assert.ok(!drawn.has(placeId(pick.row)), `${pick.row.name} was not drawn before`);
    assert.equal(pick.box, boxOf(pick.row));
    assert.equal(pick.plate, plateOf(pick.row));
    if (i < first) {
      if (pick.box === last.box) sameBox += 1;
      if (pick.plate === last.plate) samePlate += 1;
    }
    drawn.add(placeId(pick.row));
    last = pick;
  }
  assert.equal(sameBox, 0);
  assert.equal(samePlate, 0);
  assert.equal(drawn.size, pool.length, 'a visitor who keeps pressing sees every place once');
  // with every place drawn, the next press still gives one
  const again = drawPlace(places.rows, { random, drawn, lastBox: last.box, lastPlate: last.plate, plateOf });
  assert.ok(again && drawn.has(placeId(again.row)));
});

test('a short list still gives a place, and an empty one gives none', () => {
  const row = (name, lat, lon, more = {}) => ({ name, lat, lon, thousands: 500, capital: false, draw: true, ...more });
  assert.equal(drawPlace([]), null);
  assert.equal(drawPlace([row('Hamlet', 10, 10, { draw: false })]), null, 'nothing in it can be drawn');
  const one = [row('Only', 10, 10)];
  // the one place there is comes up even from the box and the plate of the draw before, and after it has been drawn
  const pick = drawPlace(one, { lastBox: boxOf(one[0]), lastPlate: 101, plateOf: () => 101, drawn: new Set([placeId(one[0])]) });
  assert.equal(pick.row, one[0]);
  // a place with no ground under it is never given
  assert.equal(drawPlace(one, { plateOf: () => null }), null);
  const two = [row('Afloat', 10, 10), row('Aground', 12, 12)];
  for (let i = 0; i < 20; i += 1) assert.equal(drawPlace(two, { random: dice(i), plateOf: (r) => (r.name === 'Afloat' ? null : 7) }).row.name, 'Aground');
  // A wish that can be met is met, however long it takes to find the place: thirteen places on the plate of
  // the draw before and one on another, with dice that always land on the first of what is left.
  const crowd = Array.from({ length: 13 }, (_, i) => row(`Same ${i}`, 10 + i * 0.1, 10)).concat([row('Other', 11.9, 12)]);
  const lone = drawPlace(crowd, { random: () => 0, lastPlate: 5, plateOf: (r) => (r.name === 'Other' ? 6 : 5) });
  assert.equal(lone.row.name, 'Other');
  assert.equal(lone.plate, 6);
  // and so is the wish for another part of the world, when the only other plate is in the last one's box
  const far = [row('Near, same plate', 10, 10), row('Near, other plate', 12, 12), ...Array.from({ length: 20 }, (_, i) => row(`Far ${i}`, 50, 100 + i * 0.5))];
  const kept = drawPlace(far, { random: () => 0, lastBox: boxOf(far[0]), lastPlate: 5, plateOf: (r) => (r.name === 'Near, other plate' ? 6 : 5) });
  assert.equal(kept.row.name, 'Near, other plate', 'the plate is kept to before the part of the world');
  // without a way to tell plates apart, plates are not looked at
  assert.equal(drawPlace(one, { lastPlate: 101 }).plate, null);
  // the ends of the dice: 0, and as near 1 as a number gets
  for (const roll of [0, 1 - Number.EPSILON]) assert.ok(drawable(drawPlace(places.rows, { random: () => roll }).row));
});

test('the card offers the draw beside the other ways to pick, and the page pins what is drawn', () => {
  const html = read('index.html');
  // on the label's own row, across from what to type, and before the box in reading order
  const row = /<div class="label-row">(.*?)<\/div>/s.exec(html)[1];
  assert.match(row, /<label for="place">City, town or country<\/label>\s*<button type="button" class="link" id="pick-one">Pick one for me<\/button>/);
  assert.ok(html.indexOf('id="pick-one"') < html.indexOf('id="place"') && html.indexOf('id="pick-one"') > html.indexOf('id="place-form"'));
  // the row is no taller than the label alone was: the link is 24 px in it, 4 px over each edge, and the
  // link above it in the heading is 40 px in a row still 44, so the two meet and do not overlap
  const css = read('src/styles.css');
  assert.match(css, /\.label-row \{ display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 4px; \}/);
  assert.match(css, /\.label-row \.link \{ font-size: 12\.5px; min-height: 24px; margin: -4px 0; white-space: nowrap; \}/);
  assert.match(css, /\.pick-head \{[^}]*margin: -8px 0; min-height: 44px; \}/);
  assert.match(css, /\.pick-head \.link \{[^}]*min-height: 40px; \}/);
  const main = read('src/main.js');
  const press = /\$\('pick-one'\)\.addEventListener\('click', async \(\) => \{(.*?)\n  \}\);/s.exec(main)[1];
  assert.match(press, /await places\.load\(\)/);
  assert.match(press, /drawPlace\(places\.rows, \{ drawn, lastBox: lastDraw\.box, lastPlate: lastDraw\.plate, plateOf \}\)/);
  // pinned as a place found by name is, with its state or country, and with no run set off
  assert.match(press, /pinToday\(row\.lon, row\.lat, row\.name, \{ run: false, context: where \}\)/);
  // a screen reader hears the whole name, and focus goes to the card, since the button has gone
  assert.match(press, /el\.status\.textContent = `Picked for you: \$\{row\.name\}, \$\{where\}\. \$\{el\.status\.textContent\}`/);
  assert.match(press, /el\.card\.focus\(\{ preventScroll: true \}\)/);
  // what has been drawn lives in the page's memory and nowhere else
  assert.match(main, /const drawn = new Set\(\);/);
  assert.doesNotMatch(read('src/draw-place.js'), /localStorage|sessionStorage|document\.cookie|indexedDB|fetch\(/);
});

test('a country’s capital is still what a search for the country offers', () => {
  // the mark that lets a place be drawn shares its slot in a row with the mark for a capital
  const kenya = places.search('kenya')[0];
  assert.equal(kenya.name, 'Nairobi');
  assert.equal(kenya.via, 'Capital of Kenya');
  const p = new Places('');
  p.countries = ['Somewhere'];
  p.regions = ['North'];
  p.add([['Big Seat', 0, 0, 0, 10, 10, 900, 2], ['Capital', 0, -1, 0, 11, 11, 400, 1]], true);
  assert.equal(p.search('somewhere')[0].name, 'Capital', 'a 2 does not make a capital');
  assert.deepEqual(p.rows.map((r) => [r.capital, r.draw]), [[false, true], [true, true]]);
  const small = new Places('');
  small.countries = ['Somewhere'];
  small.regions = [];
  small.add([['Tiny Capital', 0, -1, 0, 11, 11, 40, 1]]);
  assert.deepEqual([small.rows[0].capital, small.rows[0].draw], [true, false]);
});

test('the methods page and the Sources sheet say how a place is drawn, with the number the build recorded', () => {
  const record = JSON.parse(read('../pipeline/results/places.json')).drawable;
  const about = `about ${Math.round(record.places / 10) * 10}`;
  const methods = read('methods.html');
  const said = /<h3 id="draw">How a place is picked for you<\/h3>\s*<p>(.*?)<\/p>/s.exec(methods)[1];
  assert.ok(said.includes(`It draws from ${about} places in the GeoNames list`), about);
  assert.ok(said.includes('draws a place on your device') && said.includes('forgotten when you leave'));
  assert.ok(said.includes('300,000 people or more') && said.includes('another part of the world, on another plate'));
  const layer = JSON.parse(read('../pipeline/sources.json')).layers.find((l) => l.key === 'places');
  assert.ok(layer.processing.includes(`draws from ${about} of them`));
  // and the bundle the site shows carries those words
  assert.ok(read('public/data/v1/manifest.json').includes(`draws from ${about} of them`));
});

test('the draw pass pressed the link on a running page and found it as these files say', () => {
  const record = JSON.parse(read('../passes/results/draw.json'));
  assert.equal(record.passed, true);
  assert.deepEqual(record.page_errors, []);
  assert.equal(record.places_fit_to_draw, pool.length, 'the record is of this list: python3 passes/draw.py');
  const c = record.checks;
  assert.deepEqual(Object.keys(c), ['a press', 'pressed again and again', 'at another time', 'where the device asks for less motion', 'by keyboard', 'with the list out of reach', 'the room the link takes']);
  for (const check of Object.values(c)) assert.equal(check.passed, true);
  for (const screen of ['phone', 'computer']) {
    const press = c['a press'][screen];
    assert.equal(press.fit_to_draw, true);
    assert.deepEqual(press.no_run, { ages: 1, ran: false }, 'no run set off');
    assert.equal(press.focus, 'card');
    assert.ok(press.off_facing.lon < 1 && press.off_facing.lat < 1, 'the globe came to face the place');
    assert.ok(press.status.startsWith(`Picked for you: ${press.place}. Today`));
    assert.equal(press.address_opens_on, press.place.split(', ')[0]);
  }
  const again = c['pressed again and again'];
  assert.ok(again.presses >= 12 && again.different_places === again.presses);
  assert.equal(again.same_part_of_the_world_in_a_row + again.same_plate_in_a_row, 0);
  assert.deepEqual(again.kept_in_the_browser, { local: 0, session: 0, cookies: '' });
  assert.deepEqual(Object.values(c['at another time']).filter((r) => typeof r === 'object').map((r) => [r.age_before, r.age_after]), [[300, 300], [-100, -100]]);
  assert.equal(c['with the list out of reach'].pinned, false);
  // nine screens, two of them phones on their side; on each the link is a line of 24 px, on no other control
  const screens = Object.entries(c['the room the link takes']).filter(([, row]) => typeof row === 'object');
  assert.equal(screens.length, 9);
  assert.ok(screens.some(([name]) => name === '320x568') && screens.some(([name]) => name === '844x390') && screens.some(([name]) => name === '1440x900'));
  for (const [, row] of screens) {
    for (const view of [row['on arrival'], row['in the past']]) {
      assert.ok(view.shown && view.tall >= 24 && view.in_the_card && view.from_the_label >= 12);
      assert.deepEqual(view.overlaps, []);
    }
  }
});
