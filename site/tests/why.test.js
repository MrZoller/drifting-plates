// Why cards: what each holds, what its drawing is made of, what opens it, and what it can lead on to.

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { WHY, ageStops, whyNamed } from '../src/why.js';
import { FLOOR_AGE_STOPS } from '../src/globe/tints.js';
import { STORIES, storyNamed } from '../src/stories.js';

const read = (name) => fs.readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');

test('the first four cards are the four kinds of boundary and the next five are features, each named as the page names it', () => {
  assert.deepEqual(WHY.map((card) => card.key), ['ridge', 'trench', 'fault', 'collision', 'hotspot', 'mountains', 'rift', 'arc', 'shallow-sea']);
  assert.deepEqual(WHY.map((card) => card.title), ['Ridge', 'Trench', 'Fault', 'Collision', 'Hotspot chain', 'Mountain belt', 'Rift valley', 'Island arc', 'Shallow sea']);
  assert.equal(new Set(WHY.map((card) => card.key)).size, WHY.length);
  for (const card of WHY) {
    assert.equal(whyNamed(card.key), card);
    assert.match(card.many, /^[a-z]+( [a-z]+)?s$/, 'the word or two a link uses for more than one');
  }
  assert.equal(whyNamed('no-such-card'), null);
});

test('every card gives three short answers in one order, and every answer names who says so', () => {
  for (const card of WHY) {
    assert.deepEqual(card.answers.map((answer) => answer.q), ['What is this?', 'Why does it happen?', 'How do we know?'], card.key);
    const [what, why, how] = card.answers;
    assert.ok(what.a.length >= 2 && what.a.length <= 4, `${card.key}: what it is, in a few sentences`);
    assert.ok(why.a.length >= 3 && why.a.length <= 5, `${card.key}: why, in three or four sentences, or five short ones`);
    assert.equal(how.a.length, 1, `${card.key}: how we know, in one sentence`);
    for (const answer of card.answers) {
      for (const sentence of answer.a) {
        assert.match(sentence, /^[A-Z].*\.$/, `${card.key}: a whole sentence: ${sentence}`);
        assert.ok(sentence.length <= 190, `${card.key}: short enough to read on a phone: ${sentence}`);
        assert.doesNotMatch(sentence, /\b(colou?r|pale|dark|shade)/i, `${card.key}: the words do not lean on the drawing's colors`);
      }
      assert.ok(answer.from.length >= 1, `${card.key}, ${answer.q}: rests on a source`);
      for (const [who, where] of answer.from) {
        assert.ok(who.length > 3);
        assert.match(where, /^https:\/\/[a-z0-9.-]+\//);
      }
      assert.ok(answer.a.join(' ').length <= 480, `${card.key}, ${answer.q}: fits a phone without becoming an essay`);
    }
  }
});

test('a boundary the globe draws is led by the sign the key gives it, and is told which line it is', () => {
  const html = read('index.html');
  for (const key of ['ridge', 'trench', 'fault']) {
    const card = whyNamed(key);
    const inKey = html.match(new RegExp(`<button type="button" class="link key-why" data-why="${key}" aria-haspopup="dialog">(<svg class="sign"[^]*?</svg>)${card.title}</button>`));
    assert.ok(inKey, `the word "${card.title}" in the plates view's key opens its card`);
    assert.equal(card.sign.replace(/\s*\/>/g, '/>'), inKey[1].replace(/\s*\/>/g, '/>'), `${key}: the card's sign is the key's`);
  }
  assert.match(whyNamed('ridge').answers[0].a.join(' '), /drawn as a double line/);
  assert.match(whyNamed('trench').answers[0].a.join(' '), /the line with teeth, and the teeth point at the plate that rides over/);
  assert.match(whyNamed('fault').answers[0].a.join(' '), /drawn as a single line/);
  // the list of limits says the same of the teeth
  assert.match(read('src/limits.js'), /A line with teeth is a trench, where one plate sinks; the teeth point at the plate that rides o/);
  // a collision has no line of its own on the globe, so no sign, and another way in
  assert.equal(whyNamed('collision').sign, undefined);
  assert.doesNotMatch(html, /data-why="collision"/);
});

test('every card can be reached: from the key, from another card, or from a story', () => {
  const html = read('index.html');
  const main = read('src/main.js');
  const fromKey = new Set([...html.matchAll(/data-why="([a-z-]+)"/g)].map((m) => m[1]));
  const fromStories = new Set(STORIES.flatMap((story) => story.steps.map((step) => step.why).filter(Boolean)));
  // words in a place's own sentence that open a card
  const inSentence = [...main.match(/const IN_A_SENTENCE = \[([^\n]+)\];/)[1].matchAll(/\['([^']+)', '([a-z-]+)'\]/g)].map((m) => [m[1], m[2]]);
  const fromSentences = new Set(inSentence.map(([, key]) => key));
  for (const key of [...fromKey, ...fromStories, ...fromSentences]) assert.ok(whyNamed(key), `${key} is a card`);
  // a card has a way in if the page opens it, or a card that has a way in leads on to it
  const reached = new Set([...fromKey, ...fromStories, ...fromSentences]);
  for (let before = -1; before !== reached.size;) {
    before = reached.size;
    for (const card of WHY) if (reached.has(card.key)) for (const other of card.also ?? []) reached.add(other);
  }
  for (const card of WHY) {
    assert.ok(reached.has(card.key), `${card.key} has a way in`);
    for (const other of card.also ?? []) {
      assert.ok(whyNamed(other), `${card.key} leads on to a card that exists`);
      assert.notEqual(other, card.key);
    }
    // and a feature is one press from a boundary's card or from the page itself
    const near = fromStories.has(card.key) || fromSentences.has(card.key) || fromKey.has(card.key)
      || WHY.some((from) => (fromKey.has(from.key) || fromStories.has(from.key)) && (from.also ?? []).includes(card.key));
    assert.ok(near || card.key === 'hotspot', `${card.key} is near`);
  }
  // a hotspot chain is no boundary and no story tells of one: its way in is the other chain of volcanic islands
  assert.ok(whyNamed('arc').also.includes('hotspot') && whyNamed('hotspot').also.includes('arc'));
  // a story leads on to a card at the step that tells of the thing itself
  const leads = STORIES.flatMap((story) => story.steps.filter((step) => step.why).map((step) => [story.key, step.why, step.text]));
  assert.deepEqual(leads.map(([story, why]) => [story, why]), [['pangaea', 'rift'], ['texas-sea', 'shallow-sea'], ['india', 'collision'], ['before-pangaea', 'mountains']]);
  const told = Object.fromEntries(leads.map(([, why, text]) => [why, text]));
  assert.match(told.collision, /the crust caught between has piled up into the Himalaya/);
  assert.match(told.rift, /Rift valleys open/);
  assert.match(told['shallow-sea'], /the sea is here too, warm and shallow/);
  assert.match(told.mountains, /the Appalachians rise/);
  // a place that lay under a shallow sea says so in its own sentence, and those words open the card
  assert.deepEqual(inSentence, [['a shallow sea', 'shallow-sea']]);
  assert.match(read('src/sea.js'), /if \(code === SHALLOW\) return 'It lay under a shallow sea\.';/);
  assert.match(main, /const link = Object\.assign\(document\.createElement\('button'\), \{ type: 'button', className: 'link why-inline', textContent: words \}\);\s+link\.setAttribute\('aria-haspopup', 'dialog'\);\s+link\.addEventListener\('click', \(\) => openWhy\(key\)\);/);
  // the link is made once and stays in the page while the words around it change at every step of time,
  // so a press that began on it still lands on it, and the keyboard stays where it was
  assert.match(main, /if \(mainLink\?\.key !== key \|\| mainLink\.link\.parentNode !== el\.main\) \{[^}]+\}\);[^}]+\{ key, link, before: document\.createTextNode\(''\), after: document\.createTextNode\(''\) \};\s+el\.main\.replaceChildren\(mainLink\.before, link, mainLink\.after\);\s+\}\s+mainLink\.before\.data = text\.slice\(0, at\);\s+mainLink\.after\.data = text\.slice\(at \+ words\.length\);/);
  assert.match(main, /function showMain\(text\) \{\s+if \(el\.main\.textContent === text\) return;/);
  assert.match(main, /if \(!found\) \{\s+mainLink = null;\s+el\.main\.textContent = text;/);
  // set in the line: the sentence's type, and 26 px to press without making the line taller
  assert.match(read('src/styles.css'), /\.why-inline \{ display: inline; min-height: 0; padding: 2px 0; margin: -2px 0; font: inherit; \}/);
  assert.match(main, /const card = step\.why \? whyNamed\(step\.why\) : null;\s+if \(card\) \{\s+const more = Object\.assign\(document\.createElement\('button'\), \{ type: 'button', className: 'link story-why', textContent: `More on \$\{card\.many\}` \}\);\s+more\.addEventListener\('click', \(\) => openWhy\(card\.key\)\);/);
  assert.match(main, /for \(const link of document\.querySelectorAll\('\[data-why\]'\)\) link\.addEventListener\('click', \(\) => openWhy\(link\.dataset\.why\)\);/);
});

test('the hotspot card does not put every hotspot away from a boundary', () => {
  const card = whyNamed('hotspot');
  const [what, , how] = card.answers;
  const words = card.answers.flatMap((answer) => answer.a).join(' ');
  // a chain is named by how it is built, and not by where it lies: Hawaii is in the middle of a plate, Iceland is on a ridge
  assert.doesNotMatch(words, /away from its boundaries|away from plate boundaries/);
  assert.match(what.a[0], /^A hotspot chain is a line of volcanoes built one after another as a plate moves over a long-lasting source of heat\.$/);
  assert.match(what.a[1], /The Hawaiian islands are one, in the middle of the Pacific plate\./);
  assert.match(what.a[2], /Other hotspots lie on or near a boundary: Iceland stands where one lies under a ridge\./);
  // the page that sets the two side by side is among the card's sources, and the card leads on to the ridge it names
  assert.ok(what.from.some(([, where]) => where === 'https://www.usgs.gov/observatories/hvo/news/volcano-watch-europeans-wanted-cash-not-ash-iceland'));
  assert.deepEqual(card.also, ['arc', 'ridge']);
  // the ages are those of the oldest rocks seen on each island, as the Survey gives them
  assert.match(how.a[0], /older and more worn toward the north-west: the oldest rocks seen on Kauai are about 5\.5 million years old, and on the island of Hawaii less than 0\.7 million\./);
  // and what is unsettled is still said to be
  assert.match(words, /is still argued over/);
});

test('the collision card says what the newer measurements say', () => {
  const card = whyNamed('collision');
  const words = card.answers.flatMap((answer) => answer.a).join(' ');
  // Everest by the survey Nepal and China announced in 2020, 8,848.86 m, and not an older book's figure
  assert.match(words, /Everest now stands 8,849 m high/);
  assert.doesNotMatch(words, /8,854/);
  // continents do not simply stop at the join: part of India's crust goes under southern Tibet, a little way
  assert.match(words, /part of India’s crust also slides a little way under southern Tibet/);
  assert.doesNotMatch(words, /neither goes under|neither sinks/);
  assert.match(words, /buckles and thickens/);
  // and no rate of rise for the whole range: the evidence given is the sea fossils at the summit
  assert.doesNotMatch(words, /\bcm a year\b|still rising/);
  assert.match(card.answers[2].a[0], /limestone at the top of Everest holds fossils of sea animals: it formed in a shallow sea, and the collision lifted it there\./);
  const pages = card.answers.flatMap((answer) => answer.from.map(([, where]) => where));
  for (const page of ['https://pmc.ncbi.nlm.nih.gov/articles/PMC5624955/', 'https://www.aljazeera.com/news/2020/12/8/mt-everest-nepal-china-announce-revised-height-at-8848-metres', 'https://iugs-geoheritage.org/geoheritage_sites/the-ordovician-rocks-of-the-mount-everest/']) {
    assert.ok(pages.includes(page), page);
  }
  for (const page of pages) assert.doesNotMatch(page, /utm_|[?&]ref=/, 'a source is linked as itself, with nothing added to the address');
  // the drawing says the same: in its words, in its label, and with an arrow along the join
  assert.match(card.drawing, /The crust between them buckles and thickens into a belt of mountains[^<]*The edge of one continent slides a little way under the other\./);
  assert.match(card.drawing, />The crust buckles and thickens<\/text>/);
  assert.doesNotMatch(card.drawing, /Too light to sink|Neither continent/);
});

test('what a card offers to show is something the globe can show, and is not offered where it cannot', () => {
  const sees = WHY.flatMap((card) => card.answers.filter((answer) => answer.see).map((answer) => [card.key, answer.see]));
  assert.deepEqual(sees.map(([key, see]) => [key, see.layer ?? see.story]), [['ridge', 'floor-age'], ['collision', 'india'], ['mountains', 'before-pangaea'], ['rift', 'pangaea'], ['shallow-sea', 'texas-sea']]);
  for (const [key, see] of sees) {
    assert.ok(see.label.length > 8 && !/[.:]$/.test(see.label), `${key}: the link says what pressing it does`);
    if (see.story) assert.ok(storyNamed(see.story), `${key}: the story exists`);
    assert.equal(WHY.find((card) => card.key === key).answers.findIndex((answer) => answer.see), 2, `${key}: on the answer to how we know`);
  }
  const main = read('src/main.js');
  // never within a story, which is told as written; the ages only where their switch could stand, and not when they already show
  assert.match(main, /const canSee = \(what\) => \{\s+if \(state\.story\) return false;\s+if \(what\.story\) return Boolean\(storyNamed\(what\.story\)\);\s+return what\.layer === 'floor-age' && state\.age >= 0 && !NO_KEYS\.matches && !floor\.shown;\s+\};/);
  assert.match(main, /why\.close\(\);\s+if \(what\.story\) return startStory\(storyNamed\(what\.story\)\);\s+state\.floorAge = true;\s+if \(state\.plates\) return showFloorAge\(\);\s+state\.plates = true;\s+return showPlatesView\(\)\.then\(showFloorAge\);/);
  const why = read('src/why.js');
  assert.match(why, /if \(answer\.see && see\?\.\(answer\.see, true\)\) says\.append\(' ', link\(answer\.see\.label, \(\) => see\(answer\.see\), 'why-see'\)\);/);
});

test('a drawing says in words what it shows, says it is not to scale, and is made of the site\'s own colors', () => {
  const css = read('src/styles.css');
  for (const card of WHY) {
    const svg = card.drawing;
    assert.match(svg, new RegExp(`^<svg class="section" viewBox="0 0 280 176" role="img" aria-labelledby="why-${card.key}-shows">`), `${card.key}: one size, read as a picture`);
    const id = svg.match(/aria-labelledby="([a-z-]+)"/)[1];
    const desc = svg.match(new RegExp(`<desc id="${id}">([^<]+)</desc>`));
    assert.ok(desc && desc[1].length > 120, `${card.key}: the same in words, for a reader who cannot see it`);
    assert.match(card.note, /A drawing of the idea, not to scale\.$/, `${card.key}: a drawing, not data`);
    // nothing in it but shapes and words: no script, no link, nothing fetched
    assert.doesNotMatch(svg, /<script|<a\b|href|<image|<foreignObject|on[a-z]+=|style=/i, card.key);
    // its labels are words a reader can read: a handful, each short
    const labels = [...svg.matchAll(/<text[^>]*>([^<]+)<\/text>/g)].map((m) => m[1]);
    assert.ok(labels.length >= 3 && labels.length <= 9, `${card.key}: ${labels.length} labels`);
    for (const label of labels) assert.ok(label.length <= 38, `${card.key}: ${label}`);
    // every class it uses is styled, and colors are the page's tokens but for sea floor, which takes its colors from the globe's ages
    for (const cls of new Set([...svg.matchAll(/class="([^"]+)"/g)].flatMap((m) => m[1].split(' ')))) {
      if (cls !== 'section') assert.match(css, new RegExp(`\\.section \\.(line\\.)?${cls}\\b|\\.section \\.${cls} `), `${card.key}: .${cls} has a style`);
    }
    const colors = new Set([...svg.matchAll(/stop-color="(#[0-9A-F]{6})"/g)].map((m) => m[1]));
    assert.doesNotMatch(svg.replace(/stop-color="#[0-9A-F]{6}"/g, ''), /#[0-9a-fA-F]{3,6}\b/, `${card.key}: no color of its own outside the run of ages`);
    // sea floor takes the globe's colors for its age: a long run of them where the floor's age is the point, a short one where it is not
    const floor = { ridge: 4, trench: 4, fault: 4, arc: 4, hotspot: 2, 'shallow-sea': 2 }[card.key] ?? 0;
    if (floor) assert.ok(colors.size >= floor, `${card.key}: its sea floor is colored by age`);
    else assert.equal(colors.size, 0, `${card.key}: continents only, and no sea floor`);
    // an id in a drawing is the drawing's own, so two cards' colors cannot be mixed up
    for (const [, id2] of svg.matchAll(/ id="([^"]+)"/g)) assert.ok(id2.startsWith(`why-${card.key}-`), `${card.key}: ${id2}`);
  }
  assert.match(css, /\.section text \{ font-family: var\(--text\); font-size: 12px; font-weight: 500; fill: var\(--ink-soft\); \}/);
});

test('sea floor in a drawing takes the colors the globe gives the sea floor by its age', () => {
  const stopsOf = (s) => [...s.matchAll(/offset="([\d.]+)%" stop-color="(#[0-9A-F]{6})"/g)].map((m) => [Number(m[1]), m[2]]);
  // a run from old to new passes through every stop of the globe's own scale between the two, in order
  const run = stopsOf(ageStops(100, 0));
  const scale = FLOOR_AGE_STOPS.filter(([age]) => age <= 100);
  assert.deepEqual(run.map(([, color]) => color), scale.map(([, color]) => color.toUpperCase()).reverse());
  assert.deepEqual(run.map(([at]) => at), scale.map(([age]) => 100 - age).reverse());
  // a run that starts or ends between two stops gets the color between them
  const part = stopsOf(ageStops(50, 180));
  assert.equal(part[0][0], 0);
  assert.equal(part[part.length - 1][1], FLOOR_AGE_STOPS.find(([age]) => age === 180)[1].toUpperCase());
  assert.notEqual(part[0][1], FLOOR_AGE_STOPS.find(([age]) => age === 40)[1].toUpperCase(), '50 million years is neither the color for 40 nor the color for 65');
  // the ridge is palest at its crest and the same on both sides
  assert.match(whyNamed('ridge').drawing, /<linearGradient id="why-ridge-age" gradientUnits="userSpaceOnUse" x1="0" x2="140" spreadMethod="reflect">/);
  // at a trench the floor darkens toward the trench: it is old floor that goes down
  const trench = stopsOf(whyNamed('trench').drawing);
  assert.equal(trench[trench.length - 1][1], '#3A2F78');
  // seen from above, the two pieces of ridge are each palest along their own line, so the ages are offset across the fault
  const fault = whyNamed('fault').drawing;
  assert.match(fault, /id="why-fault-north" gradientUnits="userSpaceOnUse" x1="-144" x2="96" spreadMethod="reflect"/);
  assert.match(fault, /id="why-fault-south" gradientUnits="userSpaceOnUse" x1="-56" x2="184" spreadMethod="reflect"/);
});

test('the card is a sheet like the page\'s others, with the drawing beside the words where there is room', () => {
  const html = read('index.html');
  assert.match(html, /<dialog id="why" aria-labelledby="why-title">\s+<div class="sheet">\s+<div class="sheet-head">\s+<h2 id="why-title"><\/h2>\s+<button type="button" class="link" id="close-why">Close<\/button>/);
  const main = read('src/main.js');
  assert.match(main, /\$\('close-why'\)\.addEventListener\('click', \(\) => why\.close\(\)\);\s+why\.addEventListener\('click', \(e\) => \{ if \(e\.target === why\) why\.close\(\); \}\);/);
  // one card opened from another stays in the same sheet, back at its top, with the keyboard on Close
  assert.match(main, /if \(!why\.open\) why\.showModal\(\);\s+else \$\('close-why'\)\.focus\(\{ preventScroll: true \}\);[^\n]*\s+why\.scrollTop = 0;/);
  const css = read('src/styles.css');
  assert.match(css, /@media \(min-width: 800px\) \{\s+#why \{ width: min\(800px, calc\(100vw - 24px\)\); \}\s+\.why \{ flex-direction: row; align-items: flex-start; gap: 24px; \}\s+\.why-figure \{ flex: 0 0 340px; position: sticky; top: 0; \}/);
  // a key's word that opens a card is as tall as the key's other words, and still 24 px to press
  // and it stands in front of the timeline's foot, which its reach lies over and which takes presses of its own
  assert.match(css, /\.legend \.link\.key-why \{ position: relative; display: inline-flex; align-items: center; gap: 6px; min-height: 0; min-width: 0; padding: 8px 0 0; margin-top: -8px; line-height: 16px; font-weight: 500; \}/);
  // no rule for the keys' other links, on any screen, makes it wider than its word: each of those names fewer classes
  for (const rule of css.match(/\.legend \.link \{[^}]*\}/g)) assert.doesNotMatch(rule, /key-why/);
  // where the key wraps, the link under a word must not reach up over it: the rows stand apart by that reach
  assert.match(css, /\.legend\.plates-legend \{ row-gap: 8px; \}/);
  for (const rule of css.match(/\.legend \{[^}]*\}/g)) assert.doesNotMatch(rule, /plates-legend/, 'a rule for every key\'s gaps names fewer classes, so it cannot close the rows up again');
  assert.match(css, /#floor-age-small \{ min-height: 0; min-width: 0; padding: 8px 2px 0; margin-top: -8px;/);
  // it keeps nothing and fetches nothing
  assert.doesNotMatch(read('src/why.js'), /fetch\(|localStorage|sessionStorage|document\.cookie|indexedDB/);
});

test('the device pass opened every card on five screens, and the access pass audited two', () => {
  const rows = JSON.parse(read('../passes/results/sizes.json')).why_cards;
  assert.deepEqual(rows.map((row) => row.screen), ['390x844', '320x568', '844x390', '820x1180', '1280x720']);
  for (const row of rows) {
    assert.ok(row.passed, `${row.screen}: ${JSON.stringify(row.checks)}`);
    // every card on every screen. A phone on its side has no key: there the boundaries' cards are reached card to card, from a story's
    assert.deepEqual(Object.keys(row.cards).sort(), ['arc', 'collision', 'collision, from the story', 'fault', 'hotspot', 'mountains, from the story', 'ridge', 'rift, from the story', 'shallow-sea', 'shallow-sea, from the story', 'trench']);
    assert.equal(new Set(Object.values(row.cards).map((card) => card.title)).size, 9);
    assert.equal(row['in a place’s own sentence'].link, 'a shallow sea');
    for (const card of Object.values(row.cards)) assert.ok(card['label px'] >= 10, `${row.screen}: a label can be read`);
  }
  assert.match(read('../passes/access.py'), /\('a why card', '#t=90', why\),\s+\('a feature’s why card, from a place’s sentence', f'#t=90&\{PIN\}', feature\),/);
  // and the page on how the site was made says where a card's sentences come from
  assert.match(read('methods.html'), /names the page it rests on, and a why card lists the pages its sentences rest on\./);
});
