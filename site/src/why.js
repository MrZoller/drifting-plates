// Why cards: short cards that open from the thing they explain. Each says what the thing is, why it
// happens and how we know, in a few sentences, and a boundary's card carries a cross-section of what
// lies under it. A cross-section is a labeled drawing of a kind of boundary, not data: it is not to
// scale, and it is the same for every ridge on the globe.
//
// A card:
//   key      what opens it: the `data-why` of a link on the page
//   title    the thing's name, as the page already calls it
//   sign     for a boundary, the line the globe draws it with, as the key shows it: it leads the card's name
//   drawing  the cross-section, as SVG, and `shows`, the same in words for a reader who cannot see it
//   answers  three, in this order: what is this, why does it happen, how do we know. `a` is an array of
//            sentences, so that each can be checked against its source. `from` lists who says so, and where
//   see      on the last answer, the evidence layer the globe itself can show: { label, layer }
//
// Cards are data: a new one is a new entry here. Not yet read by a geoscientist.

import { FLOOR_AGE_STOPS } from './globe/tints.js';

const USGS_BOUNDARIES = ['U.S. Geological Survey', 'https://pubs.usgs.gov/gip/dynamic/understanding.html'];
const USGS_SEA_FLOOR = ['U.S. Geological Survey', 'https://pubs.usgs.gov/gip/dynamic/developing.html'];
const NOAA_RIDGES = ['NOAA', 'https://pmel.noaa.gov/eoi/nemo/explorer/concepts/mor.html'];
const WHOI_RIDGES = ['Woods Hole Oceanographic Institution', 'https://www.whoi.edu/ocean-learning-hub/ocean-topics/how-the-ocean-works/seafloor-below/mid-ocean-ridges/'];

// The crust in a ridge's cross-section takes the colors the globe gives the sea floor by its age: palest
// at the crest, and darker away from it on both sides. The drawing stops at the color for 100 million years.
const crustColors = () => {
  const stops = FLOOR_AGE_STOPS.filter(([age]) => age <= 100);
  const oldest = stops[stops.length - 1][0];
  const half = stops.map(([age, color]) => [age / oldest / 2, color]);
  return [...half.map(([at, color]) => [0.5 - at, color]).reverse(), ...half.slice(1).map(([at, color]) => [0.5 + at, color])]
    .map(([at, color]) => `<stop offset="${(at * 100).toFixed(1)}%" stop-color="${color}"/>`).join('');
};

const RIDGE = `<svg class="section" viewBox="0 0 280 176" role="img" aria-labelledby="why-ridge-shows">
  <desc id="why-ridge-shows">A slice through a ridge under the sea. Two plates move apart. Between them hot mantle rises and partly melts, and the melt comes up to the crest, where it hardens into new sea floor. The floor is older the farther it is from the crest, on both sides.</desc>
  <defs><linearGradient id="why-ridge-age" gradientUnits="userSpaceOnUse" x1="0" x2="280">${crustColors()}</linearGradient></defs>
  <path class="water" d="M0 20H280V72Q210 70 156 51L147 46L140 52L133 46L124 51Q70 70 0 72Z"/>
  <path class="mantle" d="M0 84Q70 82 124 63L133 59L140 62L147 59L156 63Q210 82 280 84V170H0Z"/>
  <path class="melting" d="M140 66L163 130H117Z"/>
  <path class="plate" d="M0 84Q70 82 124 63L133 59L140 62Q90 116 0 124Z"/>
  <path class="plate" d="M280 84Q210 82 156 63L147 59L140 62Q190 116 280 124Z"/>
  <path fill="url(#why-ridge-age)" d="M0 72Q70 70 124 51L133 46L140 52L147 46L156 51Q210 70 280 72V84Q210 82 156 63L147 59L140 62L133 59L124 63Q70 82 0 84Z"/>
  <path class="melt" d="M138.2 66L139 53h2l0.8 13Z"/>
  <ellipse class="melt" cx="140" cy="67" rx="7" ry="3.4"/>
  <path class="line" d="M0 72Q70 70 124 51L133 46L140 52L147 46L156 51Q210 70 280 72"/>
  <path class="line thin" d="M0 84Q70 82 124 63L133 59L140 62L147 59L156 63Q210 82 280 84"/>
  <path class="line thin" d="M0 124Q90 116 140 62Q190 116 280 124"/>
  <path class="surface" d="M0 20H280"/>
  <path class="line" d="M0.75 72V170M279.25 72V170"/>
  <path class="base" d="M0 170H280"/>
  <path class="line" d="M86 98H44M194 98H236M140 160V136M140 17V42"/>
  <path class="head" d="M38 98l8-4v8ZM242 98l-8-4v8ZM140 130l-4 8h8ZM140 46l-3.4-6.5h6.8Z"/>
  <text x="140" y="12" text-anchor="middle">New floor</text>
  <text x="8" y="36">Sea</text>
  <text x="8" y="58">Older floor</text>
  <text x="272" y="58" text-anchor="end">Older floor</text>
  <text x="8" y="102">Plate</text>
  <text x="272" y="102" text-anchor="end">Plate</text>
  <text x="131" y="154" text-anchor="end">Hot mantle rises</text>
  <text x="149" y="154">and part of it melts</text>
</svg>`;

export const WHY = [
  {
    key: 'ridge',
    title: 'Ridge',
    sign: '<svg class="sign" viewBox="0 0 26 10" aria-hidden="true"><path d="M1 3.4h24M1 6.6h24"/></svg>',
    drawing: RIDGE,
    answers: [
      {
        q: 'What is this?',
        a: ['A ridge is a boundary where two plates move apart and new sea floor forms between them.',
          'On this globe it is drawn as a double line.',
          'The ridges join into one chain of undersea mountains more than 50,000 km long.'],
        from: [USGS_BOUNDARIES, USGS_SEA_FLOOR],
      },
      {
        q: 'Why does it happen?',
        a: ['As the plates part, the mantle under them rises to fill the space.',
          'Rising takes pressure off it, and part of it melts.',
          'The melt comes up between the plates, cools and hardens into new floor, and the plates carry that floor away on both sides.',
          'The Mid-Atlantic Ridge opens by about 2.5 cm a year: 25 km in a million years.'],
        from: [NOAA_RIDGES, WHOI_RIDGES, USGS_BOUNDARIES],
      },
      {
        q: 'How do we know?',
        a: ['The floor is youngest at a ridge’s crest and older away from it, and the bands of magnetism recorded in it match on the two sides.'],
        from: [USGS_SEA_FLOOR],
        see: { label: 'See the sea floor by its age', layer: 'floor-age' },
      },
    ],
  },
];

export const whyNamed = (key) => WHY.find((card) => card.key === key) ?? null;

// Fills a card's sheet. see(layer): shows an evidence layer on the globe, or null where the page cannot
// show it now, in which case the card goes without that link.
export function buildWhy(body, card, { see = null } = {}) {
  const el = (tag, props = {}, ...children) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  };
  const drawing = el('div', { className: 'why-drawing' });
  drawing.innerHTML = card.drawing;          // the card's own drawing, written in this file
  const figure = el('div', { className: 'why-figure' }, drawing, el('p', { className: 'why-scale', textContent: 'A drawing of the idea, not to scale.' }));
  const parts = [];
  const sources = new Map();          // who -> the pages of theirs the card rests on
  for (const answer of card.answers) {
    const says = el('p', {}, answer.a.join(' '));
    if (answer.see && see) {
      const link = el('button', { type: 'button', className: 'link why-see', textContent: answer.see.label });
      link.addEventListener('click', () => see(answer.see.layer));
      says.append(' ', link);
    }
    parts.push(el('section', { className: 'why-answer' }, el('h3', { textContent: answer.q }), says));
    for (const [who, where] of answer.from) sources.set(who, new Set([...(sources.get(who) ?? []), where]));
  }
  // one name for each source; where the card rests on two of its pages, the name and then the pages by number
  const from = el('p', { className: 'why-from' }, 'Sources: ');
  [...sources].forEach(([who, pages], i, all) => {
    const links = [...pages].map((where, n) => el('a', { href: where, target: '_blank', rel: 'noopener', textContent: pages.size > 1 ? String(n + 1) : who, ariaLabel: pages.size > 1 ? `${who}, page ${n + 1}` : null }));
    if (pages.size > 1) from.append(`${who} (`, ...links.flatMap((link, n) => (n ? [', ', link] : [link])), ')');
    else from.append(links[0]);
    from.append(i < all.length - 1 ? ', ' : '.');
  });
  parts.push(from);
  body.replaceChildren(figure, el('div', { className: 'why-words' }, ...parts));
}
