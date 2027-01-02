// Why cards: short cards that open from the thing they explain. Each says what the thing is, why it
// happens and how we know, in a few sentences, and a boundary's card carries a drawing of what goes on
// at it. A drawing shows a kind of boundary, not data: it is not to scale, and it is the same for every
// ridge on the globe.
//
// A card:
//   key      what opens it: the `data-why` of a link on the page
//   title    the thing's name, as the page already calls it, and `many`, the word for more than one
//   sign     for a boundary, the line the globe draws it with, as the key shows it: it leads the card's name
//   drawing  the drawing, as SVG, with the same in words inside it for a reader who cannot see it
//   note     what the drawing is a view of, under it
//   answers  three, in this order: what is this, why does it happen, how do we know. `a` is an array of
//            sentences, so that each can be checked against its source. `from` lists who says so, and where
//   see      on the last answer, evidence the globe itself can show: { label, layer } or { label, story }
//   also     the cards it leads on to
//
// Cards are data: a new one is a new entry here. Not yet read by a geoscientist.

import { FLOOR_AGE_STOPS } from './globe/tints.js';

const USGS_BOUNDARIES = ['U.S. Geological Survey', 'https://pubs.usgs.gov/gip/dynamic/understanding.html'];
const USGS_SEA_FLOOR = ['U.S. Geological Survey', 'https://pubs.usgs.gov/gip/dynamic/developing.html'];
const USGS_SUBDUCTION = ['U.S. Geological Survey', 'https://www.usgs.gov/media/images/subduction-zone-3'];
const USGS_HIMALAYA = ['U.S. Geological Survey', 'https://pubs.usgs.gov/gip/dynamic/himalaya.html'];
const NOAA_RIDGES = ['NOAA', 'https://pmel.noaa.gov/eoi/nemo/explorer/concepts/mor.html'];
const NOAA_BOUNDARIES = ['NOAA', 'https://oceanexplorer.noaa.gov/facts/plate-boundaries.html'];
const WHOI_RIDGES = ['Woods Hole Oceanographic Institution', 'https://www.whoi.edu/ocean-learning-hub/ocean-topics/how-the-ocean-works/seafloor-below/mid-ocean-ridges/'];
// deep seismic profiles across the join between India and Tibet: how far India's crust goes under, and how thick the crust is there
const GUO_2017 = ['Guo and others, 2017', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5624955/'];
// the height Nepal and China announced together in December 2020, 8,848.86 m, as reported that day
const EVEREST_HEIGHT = ['Al Jazeera, on the 2020 survey', 'https://www.aljazeera.com/news/2020/12/8/mt-everest-nepal-china-announce-revised-height-at-8848-metres'];
const USGS_HOTSPOTS = ['U.S. Geological Survey', 'https://pubs.usgs.gov/gip/dynamic/hotspots.html'];
const USGS_ICELAND = ['U.S. Geological Survey', 'https://www.usgs.gov/observatories/hvo/news/volcano-watch-europeans-wanted-cash-not-ash-iceland'];
const NPS_MOUNTAINS = ['National Park Service', 'https://www.nps.gov/subjects/geology/plate-tectonics-collisional-mountain-ranges.htm'];
const NPS_PANGEA = ['National Park Service', 'https://www.nps.gov/subjects/fossils/supercontinent-pangea.htm'];
const NPS_SEAWAY = ['National Park Service', 'https://www.nps.gov/subjects/fossils/dinosaur-freeway.htm'];
// the same page the story of a sea across Texas rests on for the limestone under San Antonio (stories.js)
const EDWARDS = ['Edwards Aquifer Authority', 'https://edwardsaquifer.org/education/learn-about-the-aquifer/'];
const IUGS_EVEREST = ['International Union of Geological Sciences', 'https://iugs-geoheritage.org/geoheritage_sites/the-ordovician-rocks-of-the-mount-everest/'];

// Sea floor in a drawing takes the colors the globe gives the sea floor by its age (tints.js), so a card and
// the globe say the same thing with the same color. ageStops(from, to): the colors for a run of floor whose
// age goes from one to the other.
export const ageStops = (from, to) => {
  const [low, high] = [Math.min(from, to), Math.max(from, to)];
  const color = (age) => {
    const i = Math.max(1, FLOOR_AGE_STOPS.findIndex(([a]) => a >= age));
    const [[a0, c0], [a1, c1]] = [FLOOR_AGE_STOPS[i - 1], FLOOR_AGE_STOPS[i]];
    const t = Math.min(1, Math.max(0, (age - a0) / (a1 - a0)));
    const mix = (k) => Math.round(parseInt(c0.slice(k, k + 2), 16) * (1 - t) + parseInt(c1.slice(k, k + 2), 16) * t).toString(16).padStart(2, '0');
    return `#${mix(1)}${mix(3)}${mix(5)}`.toUpperCase();
  };
  const ages = [low, ...FLOOR_AGE_STOPS.map(([a]) => a).filter((a) => a > low && a < high), high];
  return ages.map((age) => [(age - from) / (to - from), color(age)]).sort((a, b) => a[0] - b[0])
    .map(([at, c]) => `<stop offset="${(at * 100).toFixed(1)}%" stop-color="${c}"/>`).join('');
};
// Palest at x, and older to both sides of it, a unit of the drawing for every `my` million years.
const bothSides = (id, x, my, oldest) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x - oldest / my}" x2="${x}" spreadMethod="reflect">${ageStops(oldest, 0)}</linearGradient>`;

const RIDGE = `<svg class="section" viewBox="0 0 280 176" role="img" aria-labelledby="why-ridge-shows">
  <desc id="why-ridge-shows">A slice through a ridge under the sea. Two plates move apart. Between them hot mantle rises and partly melts, and the melt comes up to the crest, where it hardens into new sea floor. The floor is older the farther it is from the crest, on both sides.</desc>
  <defs>${bothSides('why-ridge-age', 140, 100 / 140, 100)}</defs>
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

// A plate of old sea floor bends down at a trench and sinks under a continent. The floor darkens toward the
// trench: it is old floor that goes down.
const TRENCH = `<svg class="section" viewBox="0 0 280 176" role="img" aria-labelledby="why-trench-shows">
  <desc id="why-trench-shows">A slice through a trench at the edge of a continent. A plate of old sea floor bends down at the trench and sinks under the continent into the mantle. Water given off by the sinking plate rises, the mantle above it melts, and the melt comes up to a volcano on the continent.</desc>
  <defs><linearGradient id="why-trench-age" gradientUnits="userSpaceOnUse" x1="0" x2="140">${ageStops(50, 180)}</linearGradient></defs>
  <path class="water" d="M0 34H156L130 92Q110 72 82 70H0Z"/>
  <path class="mantle" d="M0 108H66Q90 110 104 126L147 170H0ZM165.1 128H280V170H206Z"/>
  <path class="melting" d="M196 128L210 163L182 146Z"/>
  <path class="plate" d="M0 80H78Q104 82 122 100L190.3 170H147L104 126Q90 110 66 108H0Z"/>
  <path class="plate" d="M133.9 96H280V128H165.1Z"/>
  <path fill="url(#why-trench-age)" d="M0 70H82Q110 72 130 92L206 170H190.3L122 100Q104 82 78 80H0Z"/>
  <path class="land" d="M119.5 83L148 40L156 34L186 30L196 15L206 30L280 30V96H133.9L130 92Z"/>
  <path class="melt" d="M194.9 134L195.5 19h1l0.6 115Z"/>
  <ellipse class="melt" cx="196" cy="136" rx="8" ry="4.5"/>
  <path class="line" d="M0 70H82Q110 72 130 92L206 170"/>
  <path class="line thin" d="M0 80H78Q104 82 122 100L190.3 170M0 108H66Q90 110 104 126L147 170M133.9 96H280M165.1 128H280"/>
  <path class="line" d="M119.5 83L148 40L156 34L186 30L196 15L206 30L280 30"/>
  <path class="surface" d="M0 34H156"/>
  <path class="line" d="M0.75 70V170M279.25 30V170"/>
  <path class="base" d="M0 170H280"/>
  <path class="wet" d="M190 152L191.4 145"/>
  <path class="wet-head" d="M192.4 139.6l-3.6 5 5.6 1.2Z"/>
  <path class="line" d="M38 94H66M120 113L151 145M119.5 28V72"/>
  <path class="head" d="M72 94l-8-4v8ZM155.2 149.3l-2.7-8.5-5.7 5.6ZM119.5 77l-3.4-6.5h6.8Z"/>
  <text x="119.5" y="23" text-anchor="middle">Trench</text>
  <text x="196" y="11" text-anchor="middle">Volcano</text>
  <text x="8" y="50">Sea</text>
  <text x="8" y="64">Old floor</text>
  <text x="8" y="98">Plate</text>
  <text x="8" y="150">The plate sinks</text>
  <text x="274" y="58" text-anchor="end">Continent</text>
  <text x="276" y="148" text-anchor="end">Water rises,</text>
  <text x="276" y="162" text-anchor="end">mantle melts</text>
</svg>`;

// Seen from above: a ridge opens in two pieces that are offset, and the fault joins them. Between the pieces
// the floor on the two sides moves opposite ways; beyond them it moves the same way. The colors are the
// floor's age, and they do not line up across the fault.
const FAULT = `<svg class="section" viewBox="0 0 280 176" role="img" aria-labelledby="why-fault-shows">
  <desc id="why-fault-shows">Sea floor seen from above. A ridge runs in two pieces that do not line up, and a fault joins the end of one piece to the end of the other. New floor moves away from each piece of ridge. Between the two pieces the floor on one side of the fault moves one way and the floor on the other side moves the other way, so the two plates slide past each other. The bands of age in the floor are offset across the fault.</desc>
  <defs>${bothSides('why-fault-north', 96, 0.75, 180)}${bothSides('why-fault-south', 184, 0.75, 180)}</defs>
  <path fill="url(#why-fault-north)" d="M0 18H280V88H0Z"/>
  <path fill="url(#why-fault-south)" d="M0 88H280V158H0Z"/>
  <path class="line" d="M94.4 18V88M97.6 18V88M182.4 88V158M185.6 88V158"/>
  <path class="line" d="M96 88H184"/>
  <path class="line thin dashed" d="M0 88H94M186 88H280"/>
  <path class="line" d="M0.75 18V158M279.25 18V158M0 18H280"/>
  <path class="base" d="M0 158H280"/>
  <path class="line" d="M122 66H154M158 110H126M66 44H36M220 44H250M66 132H36M220 132H250"/>
  <path class="head" d="M160 66l-8-4v8ZM120 110l8-4v8ZM30 44l8-4v8ZM256 44l-8-4v8ZM30 132l8-4v8ZM256 132l-8-4v8Z"/>
  <text x="96" y="12" text-anchor="middle">Ridge</text>
  <text x="184" y="172" text-anchor="middle">Ridge</text>
  <text x="140" y="82" text-anchor="middle">Fault</text>
</svg>`;

// Two continents pressed together. The crust between them buckles and thickens, and the edge of one slides a
// little way under the other: the arrow along the join shows which way.
const COLLISION = `<svg class="section" viewBox="0 0 280 176" role="img" aria-labelledby="why-collision-shows">
  <desc id="why-collision-shows">A slice through two continents that have met. The plates carrying them push together. The crust between them buckles and thickens into a belt of mountains with a high plateau behind it, and is thickest under the mountains. The edge of one continent slides a little way under the other.</desc>
  <path class="mantle" d="M0 120Q90 120 150 150Q220 136 280 126V170H0Z"/>
  <path class="plate" d="M0 84Q80 86 128 108Q156 122 186 116Q240 100 280 90V126Q220 136 150 150Q90 120 0 120Z"/>
  <path class="land" d="M0 56H84L100 48L110 38L116 42L124 24L131 34L138 18L146 31L152 28L160 34H226L246 44L280 50V90Q240 100 186 116Q156 122 128 108Q80 86 0 84Z"/>
  <path class="line thin" d="M0 84Q80 86 128 108Q156 122 186 116Q240 100 280 90M0 120Q90 120 150 150Q220 136 280 126"/>
  <path class="line thin" d="M120 33Q140 64 196 112"/>
  <path class="line" d="M104 44Q128 76 172 118"/>
  <path class="line" d="M0 56H84L100 48L110 38L116 42L124 24L131 34L138 18L146 31L152 28L160 34H226L246 44L280 50"/>
  <path class="line" d="M0.75 56V170M279.25 50V170"/>
  <path class="base" d="M0 170H280"/>
  <path class="line" d="M24 102H64M256 108H216M98 66L124 94"/>
  <path class="head" d="M70 102l-8-4v8ZM210 108l8-4v8ZM129.4 99.9L121 97.2L127 91.6Z"/>
  <text x="128" y="12" text-anchor="middle">Mountains</text>
  <text x="198" y="28" text-anchor="middle">High plateau</text>
  <text x="8" y="74">Continent</text>
  <text x="272" y="70" text-anchor="end">Continent</text>
  <text x="140" y="164" text-anchor="middle">The crust buckles and thickens</text>
</svg>`;

// A plate of sea floor rides over a hot region. Each volcano is carried off it in turn, so the chain is oldest,
// most worn and lowest at its far end. The floor under the chain is all of one age, and one color.
const HOTSPOT = `<svg class="section" viewBox="0 0 280 176" role="img" aria-labelledby="why-hotspot-shows">
  <desc id="why-hotspot-shows">A slice through a chain of volcanoes on the sea floor. A hot region lies under the plate. Above it stands the newest volcano, an island with melt rising into it. The plate moves to the left and has carried the older volcanoes away: each is older, more worn and lower than the one before, and the oldest are under water.</desc>
  <defs><linearGradient id="why-hotspot-age" gradientUnits="userSpaceOnUse" x1="0" x2="280">${ageStops(100, 80)}</linearGradient></defs>
  <path class="water" d="M0 40H280V92H0Z"/>
  <path class="mantle" d="M0 128H280V170H0Z"/>
  <path class="melting" d="M194 170L205 128H215L226 170Z"/>
  <path class="plate" d="M0 102H280V128H0Z"/>
  <path fill="url(#why-hotspot-age)" d="M0 92H280V102H0Z"/>
  <path class="land" d="M30 92L42 62H50L62 92ZM78 92L92 50H104L118 92ZM126 92L146 40L150 36L154 40L174 92ZM180 92L206 28L210 24L214 28L240 92Z"/>
  <path class="melt" d="M208.9 128L209.5 30h1L211.1 128Z"/>
  <path class="line" d="M0 92H30L42 62H50L62 92H78L92 50H104L118 92H126L146 40L150 36L154 40L174 92H180L206 28L210 24L214 28L240 92H280"/>
  <path class="line thin" d="M0 102H280M0 128H280"/>
  <path class="surface" d="M0 40H145.5M154.5 40H201M219 40H280"/>
  <path class="line" d="M0.75 92V170M279.25 92V170"/>
  <path class="base" d="M0 170H280"/>
  <path class="line" d="M142 115H110"/>
  <path class="head" d="M104 115l8-4v8Z"/>
  <text x="210" y="14" text-anchor="middle">Newest</text>
  <text x="150" y="28" text-anchor="middle">Older</text>
  <text x="8" y="32">Oldest, under water</text>
  <text x="8" y="119">The plate moves</text>
  <text x="188" y="152" text-anchor="end">Hot region</text>
</svg>`;

// The same belt twice: newly raised, and long after, worn low.
const MOUNTAINS = `<svg class="section" viewBox="0 0 280 176" role="img" aria-labelledby="why-mountains-shows">
  <desc id="why-mountains-shows">Two slices through a mountain belt. On the left the belt is new: the crust is crumpled and thick, with high peaks above and a deep root below. On the right is the same belt hundreds of millions of years later: the peaks are worn down to low hills, and the crust under them is thinner.</desc>
  <path class="mantle" d="M0 128Q66 168 132 130V170H0ZM148 130Q214 140 280 130V170H148Z"/>
  <path class="plate" d="M0 100Q66 150 132 102V130Q66 168 0 128ZM148 104Q214 118 280 104V130Q214 140 148 130Z"/>
  <path class="land" d="M0 70H30L46 52L56 60L68 30L78 46L88 26L98 44L108 40L120 64L132 66V102Q66 150 0 100ZM148 84Q180 84 196 78Q206 74 214 78Q222 82 232 78Q240 75 250 80L280 84V104Q214 118 148 104Z"/>
  <path class="line thin" d="M0 100Q66 150 132 102M0 128Q66 168 132 130M148 104Q214 118 280 104M148 130Q214 140 280 130"/>
  <path class="line" d="M0 70H30L46 52L56 60L68 30L78 46L88 26L98 44L108 40L120 64L132 66M148 84Q180 84 196 78Q206 74 214 78Q222 82 232 78Q240 75 250 80L280 84"/>
  <path class="line" d="M0.75 70V170M131.25 66V170M148.75 84V170M279.25 84V170"/>
  <path class="base" d="M0 170H132M148 170H280"/>
  <text x="66" y="14" text-anchor="middle">New</text>
  <text x="214" y="14" text-anchor="middle">Long after</text>
  <text x="66" y="92" text-anchor="middle">Thick crust</text>
  <text x="214" y="98" text-anchor="middle">Worn down</text>
</svg>`;

// A continent pulled apart: the crust stretches, thins and drops along faults, and the mantle rises under it.
const RIFT = `<svg class="section" viewBox="0 0 280 176" role="img" aria-labelledby="why-rift-shows">
  <desc id="why-rift-shows">A slice through a rift valley. A continent is being pulled apart to the left and to the right. In the middle its crust has stretched and thinned, and a block has dropped between two faults to make a valley with a volcano in it. Under the valley the mantle rises and part of it melts.</desc>
  <path class="mantle" d="M0 132H60Q140 84 220 132H280V170H0Z"/>
  <path class="melting" d="M140 110L162 152H118Z"/>
  <path class="plate" d="M0 106H70Q140 70 210 106H280V132H220Q140 84 60 132H0Z"/>
  <path class="land" d="M0 56H92L104 50L112 74H132L140 58L148 74H168L176 50L188 56H280V106H210Q140 70 70 106H0Z"/>
  <path class="melt" d="M138.9 110L139.5 62h1L141.1 110Z"/>
  <path class="line thin" d="M0 106H70Q140 70 210 106H280M0 132H60Q140 84 220 132H280M104 50L116 84M176 50L164 84"/>
  <path class="line" d="M0 56H92L104 50L112 74H132L140 58L148 74H168L176 50L188 56H280"/>
  <path class="line" d="M0.75 56V170M279.25 56V170"/>
  <path class="base" d="M0 170H280"/>
  <path class="line" d="M66 94H38M214 94H242"/>
  <path class="head" d="M32 94l8-4v8ZM248 94l-8-4v8Z"/>
  <text x="140" y="40" text-anchor="middle">Rift valley</text>
  <text x="8" y="76">Continent</text>
  <text x="272" y="76" text-anchor="end">Continent</text>
  <text x="140" y="166" text-anchor="middle">The crust stretches and thins</text>
</svg>`;

// A trench between two plates of sea floor: the volcanoes above the sinking plate grow from the sea floor into islands.
const ARC = `<svg class="section" viewBox="0 0 280 176" role="img" aria-labelledby="why-arc-shows">
  <desc id="why-arc-shows">A slice through an island arc. A plate of old sea floor bends down at a trench and sinks under another plate of sea floor. Water given off by the sinking plate rises, the mantle above it melts, and the melt comes up to a volcano that has grown from the sea floor until its top stands above the sea as an island.</desc>
  <defs><linearGradient id="why-arc-old" gradientUnits="userSpaceOnUse" x1="0" x2="140">${ageStops(50, 180)}</linearGradient><linearGradient id="why-arc-young" gradientUnits="userSpaceOnUse" x1="140" x2="280">${ageStops(45, 25)}</linearGradient></defs>
  <path class="water" d="M0 34H280V66H150L119.5 83Q110 72 82 70H0Z"/>
  <path class="mantle" d="M0 108H66Q90 110 104 126L147 170H0ZM149.5 112H280V170H206Z"/>
  <path class="melting" d="M196 114L210 163L182 146Z"/>
  <path class="plate" d="M0 80H78Q104 82 122 100L190.3 170H147L104 126Q90 110 66 108H0ZM140 78H280V112H149.5L130 92Z"/>
  <path fill="url(#why-arc-old)" d="M0 70H82Q110 72 130 92L206 170H190.3L122 100Q104 82 78 80H0Z"/>
  <path fill="url(#why-arc-young)" d="M119.5 83L150 66H280V78H140L130 92Z"/>
  <path class="land" d="M172 66L190 40L196 26L202 40L220 66Z"/>
  <path class="melt" d="M194.9 120L195.5 32h1L197.1 120Z"/>
  <ellipse class="melt" cx="196" cy="122" rx="8" ry="4.5"/>
  <path class="line" d="M0 70H82Q110 72 130 92L206 170"/>
  <path class="line thin" d="M0 80H78Q104 82 122 100L190.3 170M0 108H66Q90 110 104 126L147 170M140 78H280M149.5 112H280"/>
  <path class="line" d="M119.5 83L150 66H172L190 40L196 26L202 40L220 66H280"/>
  <path class="surface" d="M0 34H193M199 34H280"/>
  <path class="line" d="M0.75 70V170M279.25 66V170"/>
  <path class="base" d="M0 170H280"/>
  <path class="wet" d="M190 152L191.4 145"/>
  <path class="wet-head" d="M192.4 139.6l-3.6 5 5.6 1.2Z"/>
  <path class="line" d="M38 94H66M120 113L151 145M119.5 28V72"/>
  <path class="head" d="M72 94l-8-4v8ZM155.2 149.3l-2.7-8.5-5.7 5.6ZM119.5 77l-3.4-6.5h6.8Z"/>
  <text x="119.5" y="23" text-anchor="middle">Trench</text>
  <text x="200" y="16" text-anchor="middle">Island</text>
  <text x="8" y="50">Sea</text>
  <text x="8" y="64">Old floor</text>
  <text x="8" y="98">Plate</text>
  <text x="8" y="150">The plate sinks</text>
  <text x="276" y="148" text-anchor="end">Water rises,</text>
  <text x="276" y="162" text-anchor="end">mantle melts</text>
</svg>`;

// The edge and the low middle of a continent with the sea standing high: deep water over ocean floor, and
// a thin sheet of the same sea over the continent's own ground.
const SHALLOW_SEA = `<svg class="section" viewBox="0 0 280 176" role="img" aria-labelledby="why-shallow-sea-shows">
  <desc id="why-shallow-sea-shows">A slice through the edge of a continent and its interior. On the left is deep ocean over ocean floor. The continent rises from it to a coast. Behind the coast the continent's ground dips below the level of the sea, and a thin sheet of sea lies over it: a shallow sea, on the continent itself. Higher ground stands beyond it.</desc>
  <defs><linearGradient id="why-shallow-sea-age" gradientUnits="userSpaceOnUse" x1="0" x2="60">${ageStops(150, 130)}</linearGradient></defs>
  <path class="water" d="M0 46H102.8L92 52L60 96H0ZM142.5 46H250.2L232 60H164L150 52Z"/>
  <path class="mantle" d="M0 142H280V170H0Z"/>
  <path class="plate" d="M0 106H60V120H280V142H0Z"/>
  <path fill="url(#why-shallow-sea-age)" d="M0 96H60V106H0Z"/>
  <path class="land" d="M60 96L92 52L110 42L130 36L150 52L164 60H232L258 40L280 34V120H60Z"/>
  <path class="line thin" d="M0 106H60V120H280M0 142H280"/>
  <path class="line" d="M0 96H60L92 52L110 42L130 36L150 52L164 60H232L258 40L280 34"/>
  <path class="surface" d="M0 46H102.8M142.5 46H250.2"/>
  <path class="line" d="M0.75 96V170M279.25 34V170"/>
  <path class="base" d="M0 170H280"/>
  <text x="8" y="72">Deep ocean</text>
  <text x="196" y="36" text-anchor="middle">Shallow sea</text>
  <text x="170" y="92" text-anchor="middle">Continent</text>
  <text x="140" y="161" text-anchor="middle">A high sea spills onto low ground</text>
</svg>`;

const sign = (paths) => `<svg class="sign" viewBox="0 0 26 10" aria-hidden="true">${paths}</svg>`;

export const WHY = [
  {
    key: 'ridge',
    title: 'Ridge',
    many: 'ridges',
    sign: sign('<path d="M1 3.4h24M1 6.6h24"/>'),
    drawing: RIDGE,
    note: 'A slice through a ridge. A drawing of the idea, not to scale.',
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
    also: ['fault', 'rift', 'trench'],
  },
  {
    key: 'trench',
    title: 'Trench',
    many: 'trenches',
    sign: sign('<path d="M1 7.5h24"/><path class="solid" d="M3 7.5l3.4-5.2 3.4 5.2zM14 7.5l3.4-5.2 3.4 5.2z"/>'),
    drawing: TRENCH,
    note: 'A slice through a trench. A drawing of the idea, not to scale.',
    answers: [
      {
        q: 'What is this?',
        a: ['A trench is where one plate bends down and sinks under another, back into the mantle.',
          'On this globe it is the line with teeth, and the teeth point at the plate that rides over.',
          'Trenches are long, narrow troughs 8 to 10 km deep, and the Mariana Trench goes down nearly 11,000 m.'],
        from: [USGS_BOUNDARIES],
      },
      {
        q: 'Why does it happen?',
        a: ['Where two plates meet, the denser one goes under, and that is usually one made of sea floor.',
          'As it sinks it gives off water, which helps the mantle above it melt, and the melt rises to feed a line of volcanoes.',
          'The plate on top is lifted: the Andes stand beside the Peru-Chile Trench.',
          'The two plates lock together and then slip, which sets off strong earthquakes.'],
        from: [USGS_SUBDUCTION, USGS_BOUNDARIES],
      },
      {
        q: 'How do we know?',
        a: ['Earthquakes trace the sinking plate: they lie in a band that slopes down from each trench, several hundred kilometers into the Earth.'],
        from: [USGS_SEA_FLOOR],
      },
    ],
    also: ['arc', 'collision', 'ridge'],
  },
  {
    key: 'fault',
    title: 'Fault',
    many: 'faults',
    sign: sign('<path d="M1 5h24"/>'),
    drawing: FAULT,
    note: 'Sea floor seen from above, colored by its age. A drawing of the idea, not to scale.',
    answers: [
      {
        q: 'What is this?',
        a: ['The faults on this globe are boundaries where two plates slide sideways past each other.',
          'Each is drawn as a single line.',
          'Most lie on the sea floor, where they join the offset pieces of a ridge and give it its zig-zag.',
          'A few cross land: the San Andreas Fault runs about 1,300 km through California.'],
        from: [USGS_BOUNDARIES],
      },
      {
        q: 'Why does it happen?',
        a: ['A ridge opens in pieces that do not line up, and a fault joins the end of one piece to the end of the next.',
          'Between the two pieces, the floor on each side is moving away from a different piece of ridge, so the two sides pass each other.',
          'Nothing is made and nothing is lost there: the crust is cracked and broken.',
          'Along the San Andreas the Pacific side has slid north-west past the rest of North America for about 10 million years, at about 5 cm a year.'],
        from: [USGS_BOUNDARIES, NOAA_BOUNDARIES],
      },
      {
        q: 'How do we know?',
        a: ['Earthquakes along these faults are shallow, and the magnetic bands in the sea floor are offset across them.'],
        from: [USGS_BOUNDARIES],
      },
    ],
    also: ['ridge'],
  },
  {
    key: 'collision',
    title: 'Collision',
    many: 'collisions',
    drawing: COLLISION,
    note: 'A slice through two continents that have met. A drawing of the idea, not to scale.',
    answers: [
      {
        q: 'What is this?',
        a: ['A collision is where two plates that both carry continents meet.',
          'The Himalayas mark the clearest one: they run 2,900 km along the line where India met Asia.'],
        from: [USGS_BOUNDARIES, USGS_HIMALAYA],
      },
      {
        q: 'Why does it happen?',
        a: ['Continental rock is light, and it resists sinking into the mantle.',
          'So when two continents meet, the crust between them buckles and thickens, and is pushed up or sideways.',
          'In the Himalayas, part of India’s crust also slides a little way under southern Tibet, where the crust is about twice as thick as the world’s average.',
          'India met Asia about 50 million years ago. Everest now stands 8,849 m high, and the Tibetan Plateau behind it at about 4,600 m.'],
        from: [USGS_BOUNDARIES, GUO_2017, EVEREST_HEIGHT],
      },
      {
        q: 'How do we know?',
        a: ['The limestone at the top of Everest holds fossils of sea animals: it formed in a shallow sea, and the collision lifted it there.'],
        from: [IUGS_EVEREST],
        see: { label: 'Follow India’s run into Asia', story: 'india' },
      },
    ],
    also: ['mountains', 'trench'],
  },
  {
    key: 'hotspot',
    title: 'Hotspot chain',
    many: 'hotspot chains',
    drawing: HOTSPOT,
    note: 'A slice through a chain of volcanoes. A drawing of the idea, not to scale.',
    answers: [
      {
        q: 'What is this?',
        a: ['A hotspot chain is a line of volcanoes built one after another as a plate moves over a long-lasting source of heat.',
          'The Hawaiian islands are one, in the middle of the Pacific plate.',
          'Other hotspots lie on or near a boundary: Iceland stands where one lies under a ridge.'],
        from: [USGS_HOTSPOTS, USGS_ICELAND],
      },
      {
        q: 'Why does it happen?',
        a: ['A hotspot is a small, long-lasting and very hot region under a plate.',
          'Its heat melts rock, and the melt rises and builds a volcano on the sea floor, which can grow into an island.',
          'The plate keeps moving and carries the volcano away, its eruptions stop, and a new volcano grows over the hotspot.',
          'How deep hotspots begin, and whether they stay in one place, is still argued over.'],
        from: [USGS_HOTSPOTS],
      },
      {
        q: 'How do we know?',
        a: ['The Hawaiian islands are older and more worn toward the north-west: the oldest rocks seen on Kauai are about 5.5 million years old, and on the island of Hawaii less than 0.7 million.'],
        from: [USGS_HOTSPOTS],
      },
    ],
    also: ['arc', 'ridge'],
  },
  {
    key: 'mountains',
    title: 'Mountain belt',
    many: 'mountain belts',
    drawing: MOUNTAINS,
    note: 'Two slices through one belt, new and long after. A drawing of the idea, not to scale.',
    answers: [
      {
        q: 'What is this?',
        a: ['A mountain belt is a long band of mountains raised where two plates push together.',
          'Some stand beside a trench, as the Andes do, and some where two continents have met, as the Himalayas do.'],
        from: [USGS_BOUNDARIES],
      },
      {
        q: 'Why does it happen?',
        a: ['Where an ocean closes and two continents meet, the crust between them is squeezed, crumpled and thickened, and thick crust stands high.',
          'Over time the mountains are worn down.',
          'The Appalachians rose in a collision that ended about 300 million years ago, probably as high as the mountains from the Himalayas to the Alps today.',
          'As much as 25 km of rock has been worn off them since.'],
        from: [NPS_MOUNTAINS],
      },
      {
        q: 'How do we know?',
        a: ['The belt the Appalachians belong to now lies in pieces on both sides of the Atlantic: the Atlas in Africa, and the Caledonides in Greenland, the British Isles and Scandinavia.'],
        from: [NPS_PANGEA],
        see: { label: 'See the Appalachians rise', story: 'before-pangaea' },
      },
    ],
    also: ['collision', 'trench'],
  },
  {
    key: 'rift',
    title: 'Rift valley',
    many: 'rift valleys',
    drawing: RIFT,
    note: 'A slice through a rift valley. A drawing of the idea, not to scale.',
    answers: [
      {
        q: 'What is this?',
        a: ['A rift valley is a long trough where a continent is being pulled apart.',
          'The East African Rift is one today.',
          'On this globe a rift is drawn as a ridge is, with a double line.'],
        from: [USGS_BOUNDARIES],
      },
      {
        q: 'Why does it happen?',
        a: ['As a continent’s crust is stretched it cracks, and magma rises through the cracks, sometimes to erupt as volcanoes.',
          'If the stretching goes on, the continent splits, the sea floods in, and the rift becomes a ridge on the floor of a new ocean.',
          'The Red Sea opened this way when Arabia split from Africa, and the Atlantic may have begun the same way about 200 million years ago.'],
        from: [USGS_BOUNDARIES],
      },
      {
        q: 'How do we know?',
        a: ['Each stage can be seen somewhere today: a rift in East Africa, a narrow young sea in the Red Sea, and a wide ocean in the Atlantic.'],
        from: [USGS_BOUNDARIES],
        see: { label: 'See Pangaea break apart', story: 'pangaea' },
      },
    ],
    also: ['ridge'],
  },
  {
    key: 'arc',
    title: 'Island arc',
    many: 'island arcs',
    drawing: ARC,
    note: 'A slice through an island arc. A drawing of the idea, not to scale.',
    answers: [
      {
        q: 'What is this?',
        a: ['An island arc is a curved chain of volcanic islands that runs beside a trench.',
          'The Marianas and the Aleutians are island arcs.'],
        from: [USGS_BOUNDARIES],
      },
      {
        q: 'Why does it happen?',
        a: ['Where one plate of sea floor sinks under another, it gives off water, which helps the mantle above it melt.',
          'The melt rises and erupts on the sea floor of the plate on top.',
          'Lava and debris pile up there over millions of years, until the volcanoes break the surface as islands.'],
        from: [USGS_SUBDUCTION, USGS_BOUNDARIES],
      },
      {
        q: 'How do we know?',
        a: ['Island arcs lie beside trenches and run parallel to them, and earthquakes are frequent under them, set off by the sinking plate.'],
        from: [USGS_BOUNDARIES],
      },
    ],
    also: ['hotspot', 'trench'],
  },
  {
    key: 'shallow-sea',
    title: 'Shallow sea',
    many: 'shallow seas',
    drawing: SHALLOW_SEA,
    note: 'A slice through the edge of a continent and its interior. A drawing of the idea, not to scale.',
    answers: [
      {
        q: 'What is this?',
        a: ['A shallow sea on a continent is the ocean spilled over the continent’s own low ground.',
          'About 100 million years ago one ran through the middle of North America, from the Arctic to the Gulf of Mexico.'],
        from: [NPS_SEAWAY],
      },
      {
        q: 'Why does it happen?',
        a: ['It takes low ground and a high sea.',
          'The middle of North America lay close to sea level then, because the Rocky Mountains had not yet risen.',
          'There were no large ice caps holding water on land, so the sea stood higher.',
          'And the ocean basins were shallower: young sea floor is warm and stands high, and a great deal of it was being made as Pangaea broke apart.'],
        from: [NPS_SEAWAY],
      },
      {
        q: 'How do we know?',
        a: ['Such a sea leaves its floor behind: the Edwards limestone of south-central Texas began as the corals and shells of a shallow sea, about 105 million years ago.'],
        from: [EDWARDS],
        see: { label: 'Follow a sea across Texas', story: 'texas-sea' },
      },
    ],
  },
];

export const whyNamed = (key) => WHY.find((card) => card.key === key) ?? null;

// Fills a card's sheet. see(what): shows the evidence a card's last answer points at, or null where the page
// cannot show it now, in which case the card goes without that link. open(key): opens another card.
export function buildWhy(body, card, { see = null, open = null } = {}) {
  const el = (tag, props = {}, ...children) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  };
  const link = (text, press, cls = '') => {
    const b = el('button', { type: 'button', className: `link ${cls}`.trim(), textContent: text });
    b.addEventListener('click', press);
    return b;
  };
  const drawing = el('div', { className: 'why-drawing' });
  drawing.innerHTML = card.drawing;          // the card's own drawing, written in this file
  const figure = el('div', { className: 'why-figure' }, drawing, el('p', { className: 'why-scale', textContent: card.note }));
  const parts = [];
  const sources = new Map();          // who -> the pages of theirs the card rests on
  for (const answer of card.answers) {
    const says = el('p', {}, answer.a.join(' '));
    if (answer.see && see?.(answer.see, true)) says.append(' ', link(answer.see.label, () => see(answer.see), 'why-see'));
    parts.push(el('section', { className: 'why-answer' }, el('h3', { textContent: answer.q }), says));
    for (const [who, where] of answer.from) sources.set(who, new Set([...(sources.get(who) ?? []), where]));
  }
  const others = (card.also ?? []).map(whyNamed).filter(Boolean);
  if (others.length && open) {
    const also = el('p', { className: 'why-also' }, 'See also: ');
    others.forEach((other, i) => also.append(link(other.title, () => open(other.key), 'why-see'), i < others.length - 1 ? ', ' : '.'));
    parts.push(also);
  }
  // one name for each source; where the card rests on two of its pages, the name and then the pages by number
  const from = el('p', { className: 'why-from' }, 'Sources: ');
  [...sources].forEach(([who, pages], i, all) => {
    const links = [...pages].map((where, n) => el('a', { href: where, target: '_blank', rel: 'noopener', textContent: pages.size > 1 ? String(n + 1) : who, ariaLabel: pages.size > 1 ? `${who}, page ${n + 1}` : null }));
    if (pages.size > 1) from.append(`${who} (`, ...links.flatMap((a, n) => (n ? [', ', a] : [a])), ')');
    else from.append(links[0]);
    from.append(i < all.length - 1 ? ', ' : '.');
  });
  parts.push(from);
  body.replaceChildren(figure, el('div', { className: 'why-words' }, ...parts));
}
