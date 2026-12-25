# Phase 4 report: the launch

Phase 4 began on 25 December 2026. Its gate is that every accuracy and performance check passes. It also carries the Must features no earlier phase built, and the launch itself. This report is written part by part, as each is built.

| Part | What | State |
| --- | --- | --- |
| 1 | A Share control, the globe's facing in the link, and named moments to jump to | Built |
| 2 | Two guided stories: "Pangaea breaks apart" and "How we know" | The first is built, to be tried before the second is written |
| 3 | The methods page, the About page, the footer credit and the licenses line | Not started |
| 4 | The accuracy checks run on the final data and wired into the build; the speed, device, browser and access passes | Not started |
| 5 | Hosting: the site on Cloudflare, the data in R2 under a version number, first at a private address | Not started |
| 6 | Going public: the repo, the contact address, the domain, a trademark search | Not started |

Two gates from earlier phases are still open and need people: a newcomer on a real phone (Phase 1) and an outside reader of the future view (Phase 3). So does the expert read.

## Part 1: sharing, and named moments

### What was built

| Piece | What it does |
| --- | --- |
| The link keeps the globe's facing | The page address already kept the time, the scenario and the pin. It now also keeps which way the globe is turned and how far it is zoomed, as `v=longitude,latitude` in whole degrees, with the zoom added when it is not 1. A link opens facing the way it was shared, and does not swing round to its pin. Links from before still open as they did |
| Share | A link in the header. On a phone or tablet it opens the device's share sheet with the link and one sentence about the view. Elsewhere it copies the link and says "Link copied." If the browser refuses both, it says to copy the address, which keeps the view anyway |
| The words that go with a link | With a pin, the card's own sentence. With none, "The continents 250 million years ago." At today, the line under the site's name. Ahead of today every version ends "One of four published scenarios, not a forecast." |
| The time is a button | The time in words opens a sheet, "Jump to a moment". A small round mark beside its last word says it can be pressed |
| Ten named moments | Listed from just ahead of today back into the past: the fork, today, and eight moments from 34 to 900 million years ago. Each row is a name and one sentence that begins with its time |
| A jump | Time runs to the moment in 2.5 seconds, without resting at today, the fork or Pangaea on the way. With no pin the globe turns to where the moment happened. With a pin it keeps to the pin. On arriving, the moment's sentence shows for 8 seconds. At the fork the usual notice asks for a scenario instead |

![On a phone: the sheet of named moments, and the globe after a jump to the sea across North America](img/moments.webp)

### The moments, and what each rests on

Each sentence was checked two ways: its date against a page, and what it says against what this globe draws at that age.

| Moment | Age | Date from | What this globe draws there |
| --- | --- | --- | --- |
| Rodinia | 900 Ma | [Carnegie Science](https://carnegiescience.edu/news/one-supercontinents-different-others-its-rodinia): assembled 1.3 to 0.9 billion years ago, broken up about 0.75 | The cores of North America, northern Europe, the Amazon and Australia lie within 4,150 km of each other. India and the Congo stand apart, as the model has them |
| Gondwana | 500 Ma | [ConnectSci](https://connectsci.au/news/news-parent/10084/Gondwana-was-a-supercontinent-after-all): came together between 750 and 550 million years ago | Southern Africa, the Amazon, India, Australia and East Antarctica within 6,400 km of each other. West Africa at 70° south |
| Pangaea | 250 Ma | [National Park Service](https://www.nps.gov/subjects/fossils/supercontinent-pangea.htm): formed before the Triassic began, about 252 million years ago | Halifax 708 km from Casablanca. Today they are 4,884 km apart |
| The Atlantic opens | 170 Ma | [U.S. Geological Survey](https://pubs.usgs.gov/publication/70247426): spreading and opening of the Atlantic 195 to 170 million years ago | Halifax to Casablanca 914 km, up from 642 km at 200 Ma, with a strip of sea between North America and Africa |
| A sea across North America | 90 Ma | [National Park Service](https://www.nps.gov/subjects/fossils/cretaceous-dinosaurs.htm): a sea from the Gulf Coast to the Canadian Arctic between about 100 and 70 million years ago | San Antonio and Winnipeg both read as shallow sea |
| The dinosaurs' last day | 66 Ma | [Morgan and others, 2022](https://doi.org/10.1038/s43017-022-00283-y): the impact at Chicxulub, and the loss of three-quarters of all species | Nothing of the impact is drawn. The globe turns to where Yucatán was |
| India runs into Asia | 45 Ma | [U.S. Geological Survey](https://pubs.usgs.gov/gip/dynamic/himalaya.html): India and Eurasia collided 40 to 50 million years ago | Northern India 2,236 km from Lhasa, down from 4,538 km at 66 Ma. The maps join the two at 45 Ma; at 50 Ma a sea still lies between |
| Australia leaves Antarctica | 34 Ma | [University of Leicester](https://le.ac.uk/news/2021/november/antarctica-tectonics): the last land bridges broke about 34 million years ago, when the ice sheets formed | Hobart 963 km from the Antarctic coast, up from 453 km at 66 Ma. East Antarctica reads as ice |

The moment for India is set at 45 million years ago, not the 50 often quoted, because that is where this globe shows the two joined. The crust at India's northern edge has since been crushed into the Himalaya, so a globe that carries today's crust back shows India arriving a little late. The sentence about Antarctica says ice is spreading and makes no claim about why: whether the opening seaway or falling carbon dioxide did more is still argued.

### Device location stays out of links

A pin placed by "Use where I am now" was never written to the address. The globe's facing could have given it away instead: the globe turns to a pin, and a facing together with a time can be worked back to a place. So once the globe has turned to such a pin, its facing is left out of links, and it stays out after the pin is cleared or the globe is dragged. It returns only once the globe has come to rest somewhere else that was asked for by name: on a pin picked by name, or facing a named moment. A move that is taken hold of on the way does not count, so a half-finished turn cannot let it back in. The words that go with a shared link leave the pin's sentence out as well, and the notice says "Link copied. Your location is not in it."

### Checked

- 80 tests pass with the data bundle, five of them new. Four cover the moments list, the facing in links, and the words that go with a link. One reads the bundle and checks each moment's sentence against the plate model and the sea history, so a change of model or maps that made a sentence untrue of this globe would fail it. Twenty tests now read the bundle.
- In a headless browser at 390×844, 360×740 and 1280×800: a jump from today to each end of the list; from 900 million years ago through today to the fork; from 63 million years ahead in a scenario back to 66 million years ago; with a pin, to Pangaea and on past it to Gondwana; by keyboard; with reduced motion. Links with a facing open on it, with and without a pin. A link from before this change opens as before.
- With device location granted: after the first run the address was `#t=250`, with no pin and no facing. It stayed so after the pin was cleared and after a drag. Share copied the same address and said the location was not in it.
- A first view downloads 1,943,055 bytes of its 2,500,000.

### A change after a look at the preview

On a computer the moment's line lay across the two links at the foot of the globe. A notice now never covers those controls. With room to spare, every notice stands above them. On a small screen a passing notice lies low and the two links step aside until it has gone or is tapped away, which costs the globe less than raising the notice would. The globe itself does not move to make room: it would shift each time a notice came and went.

### Not checked

- A real phone's share sheet. Headless Chromium has none, so only the copy path ran.
- Safari, and the preview copy, where the page sits inside another and sharing may be refused.
- A geoscientist's reading of the eight sentences. The Sources sheet says so.
- Whether a visitor finds the mark beside the time without being told. That belongs with the newcomer test.

## Part 2: guided stories

The spec asks for two stories at launch, for a visitor who would sooner be shown than explore. The first, "Pangaea breaks apart", is built end to end so that how a story feels can be judged on a phone before the second is written.

### What was built

| Piece | What it does |
| --- | --- |
| A story is a list of steps | Each step is an age, a place to face and a sentence or two with the page its facts come from. Stories are data in `site/src/stories.js`: a second story is a second entry and needs no new code. The step text is also the script for narration, when that comes |
| The card's third face | While a story runs, the card that holds the place form or the pinned place shows the step instead: the story's name and "Step 4 of 8", the step's words at the size of the place's sentence, its source as a link, and Back and Next. Next is the one orange button and does not move between steps |
| A step | The words change at once, to be read while time runs to the step's age and the globe turns to its place. The run takes four seconds however far it is and does not rest at today, the fork or Pangaea. With reduced motion both cut |
| Two ways in | "Show me a story" beside the heading "Pick a place", and a row at the top of "Jump to a moment". With a second story the first link will open that list |
| The way out | "Leave story", at the top right of the card at every step. Time and the globe's facing stay exactly as they are, and the card goes back to the place form or the pinned place |
| The last step | In place of Next it offers "See what may come next", which leaves the story and goes to the fork |
| Moving off a step | The timeline, the play buttons and the moments all still work during a story. If time is taken off the step's age, the card says "You have moved away from step 4" and offers "Return to step 4", so that its words never describe a globe that is no longer showing them |
| Pins | A tap on the globe during a story still drops a pin, and its trail shows through the steps. The globe does not swing to the pin: the story turns the globe |

![On a phone: the way in beside "Pick a place", and two steps of the story](img/story.webp)

The link at the top right of the card now always changes what the card is for: "Show me a story", "Change place" or "Leave story".

### The eight steps, and what each rests on

Each step was checked as the moments were: its facts against a page, and what it says against what this globe draws at that age.

| Step | Age | Says | From | What this globe draws there |
| --- | --- | --- | --- | --- |
| 1 | 250 Ma | Nearly all land is one continent; North America lies against northwest Africa | [National Park Service](https://www.nps.gov/subjects/fossils/supercontinent-pangea.htm) | Halifax 708 km from Casablanca |
| 2 | 200 Ma | The break begins between North America and Africa; rift valleys; lava about 201 million years ago | [National Park Service](https://www.nps.gov/subjects/fossils/supercontinent-pangea.htm) | Still joined: 642 km |
| 3 | 170 Ma | A narrow sea, the young Atlantic, with new sea floor forming | [U.S. Geological Survey](https://pubs.usgs.gov/publication/70247426): sea-floor spreading began between 195 and 170 million years ago | 914 km, and a strip of sea between the two |
| 4 | 120 Ma | South America and Africa part from the south, like a zipper | [Royal Holloway](https://royalholloway.ac.uk/research-and-teaching/departments-and-schools/earth-sciences/news/ocean-discoveries-that-changed-the-world): the split began between the tip of Argentina and South Africa and worked north | Cape Town to Mar del Plata 996 km, up from 625 km at 150 Ma. Natal still 281 km from Douala |
| 5 | 100 Ma | The last join, near the equator, gives way | [Granot and Dyment, 2015](https://hal-insu.archives-ouvertes.fr/insu-03580013): the final break-up, in the Equatorial Atlantic, about 100 million years ago | Natal to Douala 1,021 km |
| 6 | 45 Ma | India has crossed the Tethys Sea and run into Asia | [U.S. Geological Survey](https://pubs.usgs.gov/gip/dynamic/himalaya.html): the collision 40 to 50 million years ago | Northern India 2,236 km from Lhasa, down from 6,868 km at 100 Ma |
| 7 | 34 Ma | Australia has broken its last link with Antarctica, where ice is beginning to build | [University of Leicester](https://le.ac.uk/news/2021/november/antarctica-tectonics): the last land bridges broke about 34 million years ago, as the ice sheets began to build | Hobart 963 km from the Antarctic coast, up from 453 km at 66 Ma. East Antarctica reads as ice |
| 8 | Today | The Atlantic still widens by about an inch a year; new sea floor forms at its ridge | [U.S. Geological Survey](https://pubs.usgs.gov/gip/dynamic/understanding.html): about 2.5 centimeters a year | Halifax to Casablanca 4,884 km |

A first draft had seven steps, with India and Australia in one. On a phone that step needed three sentences and three sources, and its card pushed the timeline off the screen. One thing a step is easier to read and to check, so it became two.

### Fitting a small phone

A phone's browser leaves the page about 664 points of height once its own bars are drawn. At that height the story has to share the screen with the globe it is about.

- No step is longer than 140 characters, which is four lines on a small phone. A test holds new steps to that.
- The way in costs the arrival card no height: it sits beside the heading. A line of its own under the form made the card 26 points taller and pushed the foot of the page off a 664-point screen.
- On a short phone the key under the timeline gives up its room while a story runs. The story sets its own pace, so the speed control is not missed there. The globe is then a little larger during a story than on arrival: 208 points against 196.

### Checked

- 83 tests pass with the data bundle, three of them new. Two hold a story to its rules: short steps in plain words, a page behind each, in time order. One reads the bundle and checks all eight steps against the plate model and the sea history. Twenty-one tests now read the bundle.
- In a headless browser at 390×664, 390×844, 360×740 and 1280×800: every step, with the page never taller than the screen. Next and Back. Time moved by the timeline's keys, then "Return". A tap on the globe during a story. Leaving in the middle of a run: time stops where it is. Starting from the sheet with a pin placed, and from a link opened 150 million years ahead. The last step's offer, which arrives at the fork with its notice. By keyboard alone, where the focus stays on Next from step to step and moves to "Return" when the card changes. With reduced motion.

### Not checked

- A real phone. How long four seconds feels, and whether eight steps is too many, are for a person to say.
- A screen reader. The step's words are in a live region and the time is announced when a run ends; neither was listened to.
- A geoscientist's reading of the eight steps. The Sources sheet says so.

### Left for later

- A link that opens a story at a step. A link shared from a story now opens the same time and facing, without the story.
- An offer of the story where a first run rests at Pangaea, which the spec's first-visit journey suggests.
- Narration.

