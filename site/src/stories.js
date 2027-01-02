// Guided stories: for a visitor who would sooner be shown than explore.
//
// A story is a short run of steps. Each step sets the time, turns the globe and says one thing, in a
// sentence or two. The visitor moves on when they have read it, can go back, and can leave at any
// step and carry on from the view they are in.
//
// A step:
//   age    million years before today
//   at     a place as it is today, [longitude, latitude]: the globe turns to wherever that ground
//          was at the step's age. Or
//   look   where to face on the globe as it is at that age, [longitude, latitude]: for a step about
//          an ocean, whose floor near the ridge did not exist yet and so cannot be followed back
//   plates true to show the step in the plates view: ridges, trenches and how each plate is moving.
//          The view goes back to how the visitor had it at the next step that does not ask for it
//   why    the key of a why card (why.js) the step leads on to: a link after its source, "More on collisions"
//   floor  true to color the sea floor by its age at a plates-view step, with the key that says what the
//          colors mean. The step's words must not lean on the colors: a phone on its side has no room
//          for the key and is shown none, and the picture of ages may not have arrived
//
// A story about one place carries a `pin`: its name, the state or country, and where it is today.
// The story drops that pin while it runs, so the strip under the timeline shows the place's own sea
// history, and its steps face the place unless they say otherwise. The visitor's own pin, or none, is
// put back when the story is left. Its last button is the exception: where that goes on to another
// moment, the story's place stays pinned, so that what comes next is still about it (main.js).
//
// A step ahead of today has a negative age and, past the fork, names the scenario it shows. It needs
// no place: the globe turns to wherever that scenario has gathered the most land. Its words keep the
// conditional, as the scenario cards do: a scenario says what would happen if its assumption held.
//   text   what there is to see. It has to fit the card on a small phone beside the globe, so it is
//          short. Every sentence that states a fact rests on the page in `from`, and was checked
//          against what this globe draws at that age (tests/stories.test.js)
//   from   [who says so, where]
//
// Stories are data: a new one is a new entry here and needs no new code. Not yet read by a geoscientist.
// Narration, when it comes, reads these same words: the step text is the script.

const NPS_PANGEA = ['National Park Service', 'https://www.nps.gov/subjects/fossils/supercontinent-pangea.htm'];
const USGS_SEA_FLOOR = ['U.S. Geological Survey', 'https://pubs.usgs.gov/gip/dynamic/developing.html'];
// the scenarios' own authors, for general readers, and their paper: the two sources the scenario cards rest on
const FUTURES_SUMMARY = ['Green, Davies and Duarte, 2018', 'https://www.weforum.org/stories/2018/12/what-planet-earth-might-look-like-when-the-next-supercontinent-forms-four-scenarios/'];
const FUTURES_PAPER = ['Davies, Green and Duarte, 2018', 'https://doi.org/10.1016/j.gloplacha.2018.07.015'];
// written from the Bureau of Economic Geology's account of the state's rocks
const TEXAS_ALMANAC = ['Texas Almanac', 'https://www.texasalmanac.com/articles/geology-of-texas'];
// India's run north, for general readers: when it left Gondwana, how fast it went and when it met Asia
const MIT_INDIA = ['MIT News', 'https://news.mit.edu/2015/india-drift-eurasia-0504'];
// the collision at about 50 million years ago, the slowing after it, and the part of India lost under Asia since
const MENG_2012 = ['Meng and others, 2012', 'https://doi.org/10.1038/srep00925'];
// the same page the named moment "India runs into Asia" rests on (moments.js)
const GEOLSOC_HIMALAYA = ['The Geological Society', 'https://geolsoc.org.uk/Plate-Tectonics/Chap3-Plate-Margins/Convergent/Continental-Collision'];
// Rodinia: gathered around the core of North America, whole for about 150 million years, and breaking first along that core's western side
const LI_2008 = ['Li and others, 2008', 'https://doi.org/10.1016/j.precamres.2007.04.021'];
// the same page the named moment "Gondwana" rests on (moments.js): its share of the world's land, and how many supercontinents there have been
const CONNECTSCI_GONDWANA = ['ConnectSci', 'https://connectsci.au/news/news-parent/10084/Gondwana-was-a-supercontinent-after-all'];

export const STORIES = [
  {
    key: 'pangaea',
    title: 'Pangaea breaks apart',
    lead: 'From one continent to the Atlantic of today.',
    steps: [
      {
        age: 250, at: [-8, 28],
        text: 'Start 250 million years ago. Nearly all of the world’s land is one continent, Pangaea. North America lies against northwest Africa.',
        from: NPS_PANGEA,
      },
      {
        age: 200, at: [-7.6, 33.6], why: 'rift',
        text: 'The break begins here, between North America and Africa. Rift valleys open, and about 201 million years ago lava floods out along the join.',
        from: NPS_PANGEA,
      },
      {
        age: 170, at: [-7.6, 33.6],
        text: 'A narrow sea now runs between the two. It is the young Atlantic, and new sea floor is forming along its middle.',
        from: ['U.S. Geological Survey', 'https://pubs.usgs.gov/publication/70247426'],
      },
      {
        age: 120, at: [13, -12],
        text: 'Next, South America and Africa. They come apart like a zipper: the southern tips part first, and the gap works its way north.',
        from: ['Royal Holloway, University of London', 'https://royalholloway.ac.uk/research-and-teaching/departments-and-schools/earth-sciences/news/ocean-discoveries-that-changed-the-world'],
      },
      {
        age: 100, at: [-0.2, 5.6],
        text: 'About 100 million years ago the last join, near the equator, gives way. South America and Africa are two continents now.',
        from: ['Granot and Dyment, 2015', 'https://hal-insu.archives-ouvertes.fr/insu-03580013'],
      },
      {
        age: 45, at: [80, 25],
        text: 'Far to the east, India has crossed the Tethys Sea and its leading edge has hit Asia. That edge is gone now, so a gap still shows.',
        from: GEOLSOC_HIMALAYA,
      },
      {
        age: 34, at: [147.3, -42.9],
        text: 'Australia has just broken its last link with Antarctica, where an ice sheet is beginning to build.',
        from: ['University of Leicester', 'https://le.ac.uk/news/2021/november/antarctica-tectonics'],
      },
      {
        age: 0, at: [-35, 25],
        text: 'Today the Atlantic is still widening, by about an inch (2.5 centimeters) a year. New sea floor forms at the ridge down its middle.',
        from: ['U.S. Geological Survey', 'https://pubs.usgs.gov/gip/dynamic/understanding.html'],
      },
    ],
    // what the last step offers in place of Next: a named moment to go on to
    after: { label: 'See what may come next', moment: 'fork' },
  },
  {
    key: 'how-we-know',
    title: 'How we know',
    lead: 'The evidence behind the globe, and where it thins out.',
    steps: [
      {
        age: 0, look: [-15, -5],
        text: 'Start with the shapes. South America fits against Africa, and the same fossils lie on both. In 1912 Alfred Wegener said they were once one.',
        from: ['U.S. Geological Survey', 'https://pubs.usgs.gov/gip/dynamic/historical.html'],
      },
      {
        age: 0, look: [-28, 5], plates: true, floor: true,
        text: 'The proof lay under the sea. New floor forms at the ridges, drawn here as double lines, and moves away to both sides.',
        from: USGS_SEA_FLOOR,
      },
      {
        age: 90, look: [-18, 5], plates: true, floor: true,
        text: 'As each strip of floor cooled it recorded Earth’s magnetic field, so it can be dated. Take away the young strips and the ocean narrows.',
        from: ['U.S. Geological Survey', 'https://pubs.usgs.gov/gip/dynamic/understanding.html'],
      },
      {
        age: 150, look: [-50, 10], plates: true,
        text: 'Old floor does not last. At the trenches, the toothed lines, it sinks back into the mantle.',
        from: USGS_SEA_FLOOR,
      },
      {
        age: 180, look: [-70, 10], plates: true,
        text: 'So the sea floor’s record runs out. Almost none of it is older than about 180 million years. The line under the timeline turns dashed here.',
        from: ['Physical Geology, by Steven Earle', 'https://opentextbc.ca/geology/chapter/18-2-the-geology-of-the-oceanic-crust/'],
      },
      {
        age: 300, at: [-0.1, 51.5],
        text: 'Before that, the evidence is in the continents. Magnetism frozen in their rocks records latitude, but not how far east or west they sat.',
        from: ['Torsvik and others, 2012', 'https://gfzpublic.gfz-potsdam.de/pubman/item/item_245469_1/component/file_245468/18925.pdf'],
      },
      {
        age: 750, at: [-97.1, 49.9],
        text: 'Further back this globe is least sure, and its line is dotted. The model it follows is, in its authors’ words, a working hypothesis.',
        from: ['Cao and others, 2024', 'https://doi.org/10.1016/j.gsf.2024.101922'],
      },
      {
        age: 0, look: [-95, 22],
        text: 'Today the motion is measured. Satellite positioning tracks the ground moving year by year, and the rates agree with the sea-floor record.',
        from: ['U.S. Geological Survey', 'https://pubs.usgs.gov/gip/dynamic/understanding.html'],
      },
    ],
    after: { label: 'See what may come next', moment: 'fork' },
  },
  {
    key: 'four-futures',
    title: 'Four futures',
    lead: 'Four published scenarios for the next supercontinent.',
    steps: [
      {
        age: 0, look: [-40, 25],
        text: 'No record tells the future. These are four published scenarios for the next supercontinent, each built on an assumption. None is a forecast.',
        from: FUTURES_SUMMARY,
      },
      {
        age: -25, look: [-40, 25],
        text: 'For the first 25 million years three of the four agree: the continents keep today’s drift. Then the paths part, over which ocean closes.',
        from: FUTURES_PAPER,
      },
      {
        age: -200, scenario: 'novopangaea',
        text: 'Novopangaea: today’s pattern holds. The Atlantic would keep widening and the Pacific would close, with the land gathered on the far side.',
        from: FUTURES_SUMMARY,
      },
      {
        age: -250, scenario: 'pangaea-ultima',
        text: 'Pangaea Ultima: the Atlantic would stop widening and close again. The Americas would rejoin Africa and Europe in one landmass.',
        from: FUTURES_SUMMARY,
      },
      {
        age: -250, scenario: 'aurica',
        text: 'Aurica: the Atlantic and the Pacific would both close, and a new ocean would open through Asia. Australia would end up in the middle.',
        from: FUTURES_SUMMARY,
      },
      {
        age: -200, scenario: 'amasia',
        text: 'Amasia: the Atlantic and the Pacific would stay open. The continents would drift north and gather around the North Pole, all but Antarctica.',
        from: FUTURES_SUMMARY,
      },
      {
        age: 0, look: [-95, 22],
        text: 'Which one? Nobody knows. The authors think Novopangaea most likely, as it only carries today’s motion on. The others need something new.',
        from: FUTURES_SUMMARY,
      },
    ],
    after: { label: 'Pick one yourself', moment: 'fork' },
  },
  {
    key: 'texas-sea',
    title: 'A sea across Texas',
    lead: 'When San Antonio lay under the sea, and when it did not.',
    pin: { name: 'San Antonio', context: 'Texas, United States', at: [-98.494, 29.424] },
    steps: [
      {
        age: 0,
        text: 'Start in San Antonio, on dry land. The strip under the timeline is this spot’s past: teal where the sea covered it, tan where it was land.',
        from: ['Scotese and Wright, 2018', 'https://doi.org/10.5281/zenodo.5460860'],
      },
      {
        age: 50,
        text: '50 million years ago the Gulf shore is close by. Rivers have since built the coastal plain seaward, pushing the shore to where it is now.',
        from: TEXAS_ALMANAC,
      },
      {
        age: 90,
        text: '90 million years ago San Antonio is under the sea. Chalk settles on its floor: the Austin Chalk, which runs through the city today.',
        from: TEXAS_ALMANAC,
      },
      {
        age: 105, why: 'shallow-sea',
        text: '105 million years ago the sea is here too, warm and shallow. Its shells and coral become the limestone of the Edwards Aquifer.',
        from: ['Edwards Aquifer Authority', 'https://edwardsaquifer.org/education/learn-about-the-aquifer/'],
      },
      {
        age: 160,
        text: '160 million years ago the Gulf of Mexico is new. It opened as Pangaea came apart, and San Antonio is near its first shore.',
        from: ['University of Texas at Austin', 'https://www.jsg.utexas.edu/npl/links/texas-geologic-history/'],
      },
      {
        age: 250,
        text: '250 million years ago there is no Gulf. San Antonio lies deep inside Pangaea, and is dry land for about 125 million years.',
        from: TEXAS_ALMANAC,
      },
      {
        age: 450,
        text: 'Before that, sea again. From about 500 to 340 million years ago San Antonio is under the sea, as much of Texas is, time after time.',
        from: TEXAS_ALMANAC,
      },
      {
        age: 0,
        text: 'The shore still moves: it reached today’s line only about 3,000 years ago. Whether the sea returns, no scenario on this globe can say.',
        from: TEXAS_ALMANAC,
      },
    ],
    after: { label: 'See what may come next', moment: 'fork' },
  },
  {
    // India's leading edge met Asia about 50 million years ago, and this globe shows open water between
    // them then. Both are right. The globe can only draw ground that still exists, and the part of
    // India that arrived first does not: it has gone under Asia or been crumpled into the Himalaya.
    // The story says so at the step where it shows, and does not move the collision to suit the picture.
    key: 'india',
    title: 'India’s run into Asia',
    lead: 'A continent crosses an ocean and raises the Himalaya.',
    pin: { name: 'Nagpur', context: 'India', at: [79.09, 21.15] },
    steps: [
      {
        age: 140,
        text: 'Start 140 million years ago. India is far to the south, a piece of the great continent Gondwana. The pin is Nagpur, in the middle of India.',
        from: MIT_INDIA,
      },
      {
        age: 120,
        text: 'About 120 million years ago India breaks away from Antarctica and starts north. It is slow at first: about 5 centimeters a year.',
        from: MIT_INDIA,
      },
      {
        age: 85,
        text: 'About 88 million years ago India parts from Madagascar too. From here it travels alone, with an ocean between it and Asia.',
        from: ['Storey and others, 1995', 'https://eprints.soton.ac.uk/52426/'],
      },
      {
        age: 66,
        text: 'Then India speeds up, to about 15 centimeters a year: twice as fast as any plate moves today. Geologists have long asked why.',
        from: MIT_INDIA,
      },
      {
        age: 50, at: [85.32, 27.71],
        text: 'About 50 million years ago India’s leading edge reaches Asia, and India slows. That edge is gone now, which is why a gap still shows here.',
        from: MENG_2012,
      },
      {
        age: 30, at: [85.32, 27.71],
        text: 'By about 30 million years ago the lost edge has gone down under Asia, and the India we know today is pressed hard against it.',
        from: MENG_2012,
      },
      {
        age: 0, at: [85.32, 27.71], why: 'collision',
        text: 'India has not stopped. It still moves north about 5 centimeters a year, and the crust caught between has piled up into the Himalaya.',
        from: GEOLSOC_HIMALAYA,
      },
      {
        age: 0, at: [86.925, 27.988],
        text: 'The top of Everest is the proof: gray limestone with sea shells in it, laid down off India’s northern shore 470 million years ago.',
        from: ['Montana State University', 'https://montana.edu/everest/facts/summit-limestone.html'],
      },
    ],
    after: { label: 'See what may come next', moment: 'fork' },
  },
  {
    // Every step is at the age of one of the maps the globe draws ice from, so what it shows is that map's
    // ice and not a blend of two. Where a study and this globe put a place at different latitudes, the step
    // says only what is true of both: "inside the polar circle", not a distance from the pole.
    key: 'ice',
    title: 'Ice at the poles',
    lead: 'Two old ice ages, a long green gap, and the ice of today.',
    steps: [
      {
        age: 445, at: [10.07, 24.92],
        text: 'Start 445 million years ago. The South Pole is in North Africa, under an ice sheet. Its scratches still mark the rock of the Sahara.',
        from: ['IUGS Geoheritage', 'https://iugs-geoheritage.org/geoheritage_sites/the-ordovician-glacial-pavements-of-the-tassili-najjer/'],
      },
      {
        age: 300, at: [24.77, -28.74],
        text: '300 million years ago Gondwana, the joined southern lands, lies over the pole under ice: the longest ice age of the past 540 million years.',
        from: ['Montañez and Poulsen, 2013', 'https://doi.org/10.1146/annurev.earth.031208.100118'],
      },
      {
        age: 250, look: [14, -70],
        text: 'Then the ice goes. Land still lies at the South Pole, but from about 285 to 50 million years ago these maps show no ice sheet anywhere.',
        from: ['Scotese and Wright, 2018', 'https://doi.org/10.5281/zenodo.5460860'],
      },
      {
        age: 90, look: [-102, -70],
        text: '90 million years ago Antarctica is at the South Pole, and green. Rainforest grows on the coast of West Antarctica through months of night.',
        from: ['Imperial College London', 'https://www.imperial.ac.uk/news/196516/traces-ancient-rainforest-antarctica-point-warmer/'],
      },
      {
        age: 50, look: [-18, 70],
        text: 'The north is warm too. About 50 million years ago alligators and giant tortoises live on Ellesmere Island, inside the Arctic Circle.',
        from: ['University of Colorado Boulder', 'https://www.colorado.edu/today/2010/08/24/new-study-shows-how-tortoises-alligators-thrived-high-arctic-some-50-million-years-ago'],
      },
      {
        age: 30, look: [130, -70],
        text: 'Ice gathers on Antarctica, and about 34 million years ago, as carbon dioxide in the air falls, it spreads across the continent.',
        from: ['Yale University', 'https://news.yale.edu/2011/12/01/yale-led-team-finds-co2-levels-plunged-antarctica-froze'],
      },
      {
        age: 0, look: [-40, 62],
        text: 'The north freezes last. From about 2.7 million years ago ice sheets grow over North America and Scandinavia, and melt back, dozens of times.',
        from: ['University of Exeter', 'https://news-archive.exeter.ac.uk/2016/april/title_504264_en.html'],
      },
      {
        age: 0, look: [0, 70],
        text: 'The North Pole is sea: its ice floats, and is not drawn here. Times with ice sheets are rare, about a quarter of the last 540 million years.',
        from: ['Griffis and others, 2023', 'https://doi.org/10.1144/SP535-2022-256'],
      },
    ],
    // The other written stories end by going on to the fork. This one does not: the scenarios say where the land
    // may go and nothing about ice, and a button offering what comes next would seem to promise that.
    after: { label: 'Done', moment: 'today' },
  },
  {
    // The first four steps are older than any map the globe has, and it draws only the old cores of the
    // continents there, where one plate model puts them. Published models differ this far back, most of all
    // about which continent lay off North America's western side in Rodinia. So the story says "on this globe"
    // where it names one, and tells what the ice of Snowball Earth did without pretending the globe shows it.
    key: 'before-pangaea',
    title: 'Before Pangaea',
    lead: 'Rodinia, Gondwana, and how Pangaea was put together.',
    steps: [
      {
        age: 1000, at: [-95, 55],
        text: 'Start a billion years ago, as far back as this globe goes. No map is this old. It draws the continents’ old cores, as one model has them.',
        from: ['Cao and others, 2024', 'https://doi.org/10.1016/j.gsf.2024.101922'],
      },
      {
        age: 900, at: [-95, 55],
        text: 'By 900 million years ago many of them have gathered around the core of North America: a supercontinent, Rodinia. It lasts 150 million years.',
        from: LI_2008,
      },
      {
        age: 750, look: [100, 8],
        text: 'About 750 million years ago Rodinia starts to break up along North America’s western side. On this globe Australia and Antarctica pull away.',
        from: LI_2008,
      },
      {
        age: 700, at: [-95, 55],
        text: 'About 700 million years ago ice reaches the sea even at the equator: Snowball Earth. No map is this old, so the globe draws none of it.',
        from: ['Hoffman and others, 2017', 'https://doi.org/10.1126/sciadv.1600983'],
      },
      {
        age: 500, at: [25, -28],
        text: 'The maps begin 540 million years ago. By 500 the southern cores are one continent, Gondwana, which holds most of the world’s land.',
        from: CONNECTSCI_GONDWANA,
      },
      {
        age: 420, at: [-4.2, 57.5],
        text: 'An ocean closes. By 420 million years ago North America and northern Europe have met, raising mountains from Scandinavia through Scotland.',
        from: ['The Geological Society', 'https://www.geolsoc.org.uk/Plate-Tectonics/Chap4-Plate-Tectonics-of-the-UK/Caledonian-Orogeney'],
      },
      {
        age: 300, at: [-78, 38], why: 'mountains',
        text: 'Then Gondwana arrives. About 300 million years ago Africa meets North America, and the Appalachians rise, probably as high as today’s Alps.',
        from: ['National Park Service', 'https://www.nps.gov/subjects/geology/plate-tectonics-collisional-mountain-ranges.htm'],
      },
      {
        age: 250, at: [-8, 28],
        text: 'By 250 million years ago nearly all the land is one continent, Pangaea. It is at least the fourth supercontinent in 2 billion years.',
        from: CONNECTSCI_GONDWANA,
      },
    ],
    after: { label: 'See what may come next', moment: 'fork' },
  },
];

export const storyNamed = (key) => STORIES.find((s) => s.key === key) ?? null;

// How long the globe takes to run from one step's time to the next: long enough to watch the
// continents move, and no longer for a long stretch than for a short one.
export const STEP_SECONDS = 4;
// A step ahead of today in another scenario first goes back to the fork, quickly, and then runs
// down the new branch at the usual pace.
export const REWIND_SECONDS = 1.2;
