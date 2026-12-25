// A card for each future scenario: what it assumes, what would have to happen, where it ends and
// who proposed it. Shown on the "Four futures" sheet.
//
// The cards restate what the scenarios' own authors wrote, in plain words: the paper that rebuilt
// the four side by side (Davies, Green and Duarte, 2018, Global and Planetary Change 169, 133-144)
// and the same authors' summary for general readers. Every date on a card, such as "about 150
// million years ahead", is the paper's. Who first proposed each scenario is as the paper cites it.
// None of this has been reviewed by a geoscientist yet.
//
// Keep the conditional. A scenario says what would happen if its assumption held; a card never says
// "will". A test holds that, and that every scenario the site names has a card.

export const PAPER = ['Davies, Green and Duarte, 2018: the paper that rebuilt the four scenarios', 'https://doi.org/10.1016/j.gloplacha.2018.07.015'];
export const SUMMARY = ['The same authors on the four scenarios, for general readers',
  'https://www.weforum.org/stories/2018/12/what-planet-earth-might-look-like-when-the-next-supercontinent-forms-four-scenarios/'];

export const FOUR_FUTURES = {
  intro: [
    'The continents have gathered into one landmass before, and are expected to again. How depends on which ocean closes, and nobody knows that.',
    'In 2018 Hannah Davies, Mattias Green and João Duarte took the four main proposals and rebuilt each the same way, from the same start, so that they can be compared. This globe draws those four. It ranks none of them.',
  ],
  // how the four were made, and what that means for reading them
  made: [
    'They were made by hand, in software that moves plates over a globe. They show motion; they do not work out the forces behind it.',
    'The paper says the continents keep the drift they have today for the first 25 million years, and are then moved to match the proposal being rebuilt. In the published files Novopangaea already differs by then, for Australia and Antarctica.',
    'The continents are rigid. Nothing crumples, wears away or grows, and where two meet they can overlap.',
    'The authors moved the continents more slowly than continents have moved in the past, so each date may be later than it would really be.',
  ],
};

export const SCENARIO_CARDS = {
  novopangaea: {
    closes: 'The Pacific closes',
    assumes: 'Today’s pattern holds: the Atlantic keeps widening and the Pacific keeps closing.',
    steps: [
      'The Pacific would be nearly closed about 150 million years ahead.',
      'The Americas would run into Antarctica, itself drifting north, and then into Africa and Eurasia, by then already joined.',
      'East Africa would split. Somalia and Madagascar would cross the northern Indian Ocean and close it, and a new ocean would open behind them.',
    ],
    ends: 'About 200 million years ahead, with the land gathered on the far side of the globe from where Pangaea was.',
    proposed: ['The paper takes it from Nield’s 2007 book, Supercontinent.'],
    view: 'The paper’s three authors think this the most likely of the four, because it only carries today’s motion forward. Each of the other three needs something more to happen.',
  },
  'pangaea-ultima': {
    closes: 'The Atlantic closes',
    assumes: 'The Atlantic stops widening and starts to close.',
    steps: [
      'The Atlantic has two small arcs today where sea floor sinks, the Lesser Antilles and the Scotia arc. They would spread along the east coasts of the Americas.',
      'The ridge down the middle of the Atlantic would itself sink about 100 million years ahead.',
      'The Americas would come back to Europe and Africa, and Australia would meet Southeast Asia.',
    ],
    ends: 'About 250 million years ahead: one landmass much like Pangaea, with one great ocean round it.',
    proposed: ['The paper takes it from Scotese’s Paleomap Project, 2003.'],
  },
  aurica: {
    closes: 'Both close',
    assumes: 'The Atlantic and the Pacific both close, so a new ocean has to open somewhere else.',
    steps: [
      'Sea floor would start to sink along the edges of the Atlantic, and the ridges down its middle would be gone about 100 million years ahead.',
      'Asia would split along a rift from the border of India and Pakistan, through the Himalaya and the Baikal rift, to Kamchatka. A new ocean would open in it and grow to be the largest.',
      'East Asia and the Americas would close the Pacific from both sides, with Australia between them. Europe and Africa would rejoin the Americas as the Atlantic closes.',
    ],
    ends: 'About 250 million years ahead: one landmass, with Australia near its middle.',
    proposed: ['Proposed by Duarte, Schellart and Rosas in Geological Magazine, 2018.', 'https://doi.org/10.1017/S0016756816000716'],
  },
  amasia: {
    closes: 'Neither closes',
    assumes: 'The continents keep drifting north. The proposal puts that drift down to a pattern Pangaea left deep inside the Earth.',
    steps: [
      'Africa, Australia and others would go on north, and the Mediterranean and the Arctic Ocean would close as continents meet.',
      'Australia would meet Asia about 150 million years ahead.',
      'South America would turn clockwise and meet North America about 200 million years ahead.',
    ],
    ends: 'About 200 million years ahead, round the North Pole. The Atlantic, the Pacific and the Indian Ocean would all stay open, and Antarctica would stay where it is, so the paper does not count Amasia as a complete supercontinent.',
    proposed: ['The paper takes it from Mitchell, Kilian and Evans in Nature, 2012.', 'https://www.nature.com/articles/nature10800'],
  },
};
