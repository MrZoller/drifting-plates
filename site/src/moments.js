// Named moments the timeline can jump to, in the order the sheet lists them: from just ahead of
// today back into the past, the way a visitor sets out.
//
// age: million years before today; negative is ahead of today.
// line: what there is to see on arriving, in the site's voice. Each was checked against what this
//   globe draws at that age, and its date against the page in `more`.
// at: a place as it is today, [longitude, latitude]. With no pin placed, the globe turns to wherever
//   that ground was at the moment, so the thing the line describes is in view.
// more: [who says so, where], for the Sources sheet.
//
// Not yet read by a geoscientist, like the period notes.

export const MOMENTS = [
  { key: 'fork', age: -25, name: 'The fork', line: 'Four published scenarios part here. Pick one to go on.', at: null, more: null },
  { key: 'today', age: 0, name: 'Today', line: 'The world as it is now.', at: null, more: null },
  {
    key: 'australia', age: 34, name: 'Australia leaves Antarctica',
    line: 'Australia has pulled clear of Antarctica, and an ice sheet is spreading across the southern continent.',
    at: [147.3, -42.9],
    more: ['University of Leicester', 'https://le.ac.uk/news/2021/november/antarctica-tectonics'],
  },
  {
    key: 'india', age: 45, name: 'India runs into Asia',
    // the globe shows open water between them here: the part of India that arrived first has not survived
    // to be drawn (stories.js, "India's run into Asia")
    line: 'India has crossed an ocean, and its leading edge has run into Asia. That edge is gone now, so a gap still shows here.',
    at: [80, 25],
    more: ['The Geological Society', 'https://geolsoc.org.uk/Plate-Tectonics/Chap3-Plate-Margins/Convergent/Continental-Collision'],
  },
  {
    key: 'impact', age: 66, name: 'The dinosaurs’ last day',
    line: 'An asteroid strikes the coast of what is now Yucatán, in Mexico. Three in four species die out, among them every dinosaur but the birds.',
    at: [-89.5, 21.3],
    more: ['Morgan and others, 2022', 'https://doi.org/10.1038/s43017-022-00283-y'],
  },
  {
    key: 'seaway', age: 90, name: 'A sea across North America',
    line: 'Seas stand high. A shallow sea runs through the middle of North America, from the Gulf of Mexico to the Arctic.',
    at: [-100, 39],
    more: ['National Park Service', 'https://www.nps.gov/subjects/fossils/cretaceous-dinosaurs.htm'],
  },
  {
    key: 'atlantic', age: 170, name: 'The Atlantic opens',
    line: 'North America has pulled away from Africa. The narrow sea between them is the young Atlantic.',
    at: [-7.6, 33.6],
    more: ['U.S. Geological Survey', 'https://pubs.usgs.gov/publication/70247426'],
  },
  {
    key: 'pangaea', age: 250, name: 'Pangaea',
    line: 'Most of the world’s land is one continent, Pangaea.',
    at: [-8, 28],
    more: ['National Park Service', 'https://www.nps.gov/subjects/fossils/supercontinent-pangea.htm'],
  },
  {
    key: 'gondwana', age: 500, name: 'Gondwana',
    line: 'Africa, South America, India, Australia and Antarctica are one southern continent, Gondwana. It reaches the South Pole.',
    at: [25, -28],
    more: ['ConnectSci', 'https://connectsci.au/news/news-parent/10084/Gondwana-was-a-supercontinent-after-all'],
  },
  {
    key: 'rodinia', age: 900, name: 'Rodinia',
    line: 'An earlier supercontinent, Rodinia. Only the old cores of the continents are known this far back, and published models differ.',
    at: [-90, 55],
    more: ['Carnegie Science', 'https://carnegiescience.edu/news/one-supercontinents-different-others-its-rodinia'],
  },
];

// The moment the timeline is resting on, if any: within half a million years of one.
export const momentAt = (age) => MOMENTS.find((m) => Math.abs(m.age - age) < 0.5) ?? null;
