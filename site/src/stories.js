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
//   text   what there is to see. It has to fit the card on a small phone beside the globe, so it is
//          short. Every sentence that states a fact rests on the page in `from`, and was checked
//          against what this globe draws at that age (tests/stories.test.js)
//   from   [who says so, where]
//
// Stories are data: a new one is a new entry here and needs no new code. Not yet read by a geoscientist.
// Narration, when it comes, reads these same words: the step text is the script.

const NPS_PANGEA = ['National Park Service', 'https://www.nps.gov/subjects/fossils/supercontinent-pangea.htm'];
const USGS_SEA_FLOOR = ['U.S. Geological Survey', 'https://pubs.usgs.gov/gip/dynamic/developing.html'];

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
        age: 200, at: [-7.6, 33.6],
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
        text: 'Far to the east, India has crossed the Tethys Sea and run into Asia. The Himalaya rise where the two meet.',
        from: ['U.S. Geological Survey', 'https://pubs.usgs.gov/gip/dynamic/himalaya.html'],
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
        age: 0, look: [-28, 5], plates: true,
        text: 'The proof lay under the sea. New floor forms at the ridges, drawn here as double lines, and moves away to both sides.',
        from: USGS_SEA_FLOOR,
      },
      {
        age: 90, look: [-18, 5], plates: true,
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
];

export const storyNamed = (key) => STORIES.find((s) => s.key === key) ?? null;

// How long the globe takes to run from one step's time to the next: long enough to watch the
// continents move, and no longer for a long stretch than for a short one.
export const STEP_SECONDS = 4;
