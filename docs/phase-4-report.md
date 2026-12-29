# Phase 4 report: the launch

Phase 4 began on 25 December 2026. Its gate is that every accuracy and performance check passes. It also carries the Must features no earlier phase built, and the launch itself. This report is written part by part, as each is built.

| Part | What | State |
| --- | --- | --- |
| 1 | A Share control, the globe's facing in the link, and named moments to jump to | Built |
| 2 | Two guided stories: "Pangaea breaks apart" and "How we know" | Built |
| 2b | Two more stories before launch: "Four futures" and "A sea across Texas" | Built |
| 3 | The methods page, the About page, the footer credit and the licenses line | Built |
| 4a | The accuracy checks, run on the final data with the site's own code and wired into the build | Built |
| 4b | The speed, device, browser and access passes | Built |
| 5 | Hosting: the site on Cloudflare, built from this repository with the data in it, first at a private address | Built, and live at a private address |
| 6 | Going public: the repo, the contact address, the domain, a trademark search | Live at driftingplates.com since 26 December 2026, and the repository opened the same day |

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

The spec asks for two stories at launch, for a visitor who would sooner be shown than explore. The first, "Pangaea breaks apart", was built end to end so that how a story feels could be judged on a phone before the second was written. It was tried on a phone and a computer on 25 December 2026, and "How we know" followed; its section is further down.

### What was built

| Piece | What it does |
| --- | --- |
| A story is a list of steps | Each step is an age, a place to face and a sentence or two with the page its facts come from. Stories are data in `site/src/stories.js`: a second story is a second entry and needs no new code. The step text is also the script for narration, when that comes |
| The card's third face | While a story runs, the card that holds the place form or the pinned place shows the step instead: the story's name and "Step 4 of 8", the step's words at the size of the place's sentence, its source as a link, and Back and Next. Next is the one orange button and does not move between steps |
| A step | The words change at once, to be read while time runs to the step's age and the globe turns to its place. The run takes four seconds however far it is and does not rest at today, the fork or Pangaea. With reduced motion both cut |
| Two ways in | "Show me a story" beside the heading "Pick a place", and a row for each story at the top of "Jump to a moment". With two stories, "Show me a story" opens a short sheet, "Pick a story", that lists them alone |
| The way out | "Leave story", at the top right of the card at every step. Time and the globe's facing stay exactly as they are, and the card goes back to the place form or the pinned place |
| The last step | In place of Next it offers "See what may come next", which leaves the story and goes to the fork |
| Moving off a step | The timeline, the play buttons and the moments all still work during a story. If time is taken off the step's age, the card says "You have moved away from step 4" and offers "Return to step 4", so that its words never describe a globe that is no longer showing them |
| Pins | A tap on the globe during a story still drops a pin, and its trail shows through the steps. The globe does not swing to the pin: the story turns the globe |

![On a phone: the way in beside "Pick a place", and two steps of the story](img/story.webp)

The link at the top right of the card now always changes what the card is for: "Show me a story", "Change place" (since renamed "Remove pin", see the end of this report) or "Leave story".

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

## Part 2, continued: "How we know"

The second story is about evidence, not events. It walks the line under the timeline, which is solid where positions are known, dashed where they are approximate and dotted where they are inferred, and says at each stretch what the knowledge rests on. It starts and ends at today.

### What the player gained

| Piece | What it does |
| --- | --- |
| A step can show the plates view | A step marked `plates` turns the view on. The next step that does not ask for it puts the view back as the visitor had it, and so does leaving. A press on the Plates view button during a story is the visitor's own choice and outlasts the story |
| A step can face an ocean | A step gives either a place to follow back in time, as before, or a way to face on the globe as it stands at that age. Sea floor near a ridge did not exist yet at the ages these steps show, so it cannot be followed back |
| A list of stories | With two stories, "Show me a story" opens the moments sheet as "Pick a story", holding the two stories and no moments |

![On a phone: the list of stories, a step in the plates view, and the step where the sea floor's record ends](img/story-how-we-know.webp)

### The eight steps, and what each rests on

| Step | Age | View | Says | From | What this globe draws there |
| --- | --- | --- | --- | --- | --- |
| 1 | Today | Globe | South America fits Africa, with the same fossils on both; Wegener said so in 1912 | [U.S. Geological Survey](https://pubs.usgs.gov/gip/dynamic/historical.html) | Wound back to 150 Ma, Natal is 209 km from Douala |
| 2 | Today | Plates | New floor forms at the ridges, the double lines, and moves away to both sides | [U.S. Geological Survey](https://pubs.usgs.gov/gip/dynamic/developing.html) | A ridge 336 km from the middle of the view |
| 3 | 90 Ma | Plates | Each strip recorded the magnetic field as it cooled, so it can be dated; take away the young strips and the ocean narrows | [U.S. Geological Survey](https://pubs.usgs.gov/gip/dynamic/understanding.html) | Halifax to Casablanca 2,801 km, against 4,884 km today, with the ridge 70 km from the middle of the view |
| 4 | 150 Ma | Plates | Old floor sinks back into the mantle at the trenches, the toothed lines | [U.S. Geological Survey](https://pubs.usgs.gov/gip/dynamic/developing.html) | A trench 490 km from the middle of the view, down the west side of the Americas |
| 5 | 180 Ma | Plates | Almost no sea floor is older than about 180 million years; the line turns dashed here | [Physical Geology, by Steven Earle](https://opentextbc.ca/geology/chapter/18-2-the-geology-of-the-oceanic-crust/): the oldest floor of the open ocean is about 180 million years old | The step stands exactly where the timeline's line changes. Phase 0 measured 0.6% of today's sea floor as older than that |
| 6 | 300 Ma | Globe | Magnetism frozen in rocks records latitude, but not how far east or west | [Torsvik and others, 2012](https://gfzpublic.gfz-potsdam.de/pubman/item/item_245469_1/component/file_245468/18925.pdf): latitudes and rotations, but not longitudes | The dashed stretch. The step faces Britain, 7° north of the equator |
| 7 | 750 Ma | Globe | The globe is least sure and its line is dotted; the model it follows is, in its authors' words, a working hypothesis | [Cao and others, 2024](https://doi.org/10.1016/j.gsf.2024.101922) | The dotted stretch. Land is drawn flat and plain here, since the maps of relief begin at 540 Ma |
| 8 | Today | Globe | The motion is now measured by satellite positioning, and the rates agree with the sea-floor record | [U.S. Geological Survey](https://pubs.usgs.gov/gip/dynamic/understanding.html) | Nothing to check: no measured motion is drawn |

Three choices in the wording:

- **The steps name the marks.** "Drawn here as double lines" and "the toothed lines" say how a ridge and a trench look, because on a short phone the key under the timeline is hidden while a story runs. A test refuses a step that names those marks without showing the plates view.
- **The last step does not point at the streaks.** The plates view's streaks show motion against the Earth's spin axis, which is not what satellite positioning measures, so the step about measurement is shown on the plain globe.
- **Step 5 says "almost none".** A patch of floor under the eastern Mediterranean is older, as the textbook cited says, and Phase 0 found the same in the age grid.

### Checked

- 85 tests pass with the data bundle, two of them new. One holds the story to the timeline: the step that says the line turns dashed stands where it does, the step about latitude is in the dashed stretch and the step about the dotted line is in the dotted one. One reads the bundle: a ridge and a trench are drawn where the plates-view steps face, the Atlantic at step 3 is narrower than today's, and Britain at step 6 is near the equator. Twenty-two tests now read the bundle.
- In a headless browser at 390×664, 360×740, 390×844 and 1280×800: all eight steps, with the page never taller than the screen. The plates view comes on at step 2 and goes off at step 6. Back from step 2 turns it off again. Leaving puts it back as it was. A visitor who had it on before the story keeps it on throughout, and one who turns it off mid-story finds it off on leaving. The list of stories opens from "Show me a story", closes with Escape, and works by keyboard. With reduced motion.
- The first story's checks, and the device-location checks, were run again against this build and came out as before.

### Fixed on the way

- Back, pressed by keyboard on step 2, greyed out under the focus on step 1 and dropped it. Next now takes the focus first.
- A story picked from the moments sheet while another was showing a plates-view step took the view, which that step had turned on, for the visitor's own choice, and left it on afterwards. The new story now takes over the old one's record of how the visitor had it. The review of the pull request found this.

### Found on the way, not fixed here

At 390×664, outside a story, three views are a little taller than the screen, so the page scrolls: the arrival card at any time but today (5 points over), the plates view with its key (26 over), and the fork with its row of scenarios (45 over). None is new, and no phase before this one was checked at that height. It belongs with the device pass in part 4.

### Not checked

- A real phone, a screen reader, and a geoscientist's reading of the eight steps.

## Part 2b: more stories

Both launch stories were tried on a phone on 25 December 2026, and the decision that followed is in the spec: stories are what set the site apart, so there will be more than two. Two come before launch, because the first two leave the future and the sea history untold. The rest follow after launch, one at a time: a story for any pinned place, India's run into Asia, ice at the poles, and before Pangaea.

### "Four futures"

Seven steps. It opens at today by saying what the four are and that none is a forecast, stops at the fork, shows each scenario where it ends, and comes back to today.

| Step | Time | Scenario | Says | From | In the scenario data |
| --- | --- | --- | --- | --- | --- |
| 1 | Today | | Four published scenarios, each built on an assumption; none is a forecast | [Green, Davies and Duarte, 2018](https://www.weforum.org/stories/2018/12/what-planet-earth-might-look-like-when-the-next-supercontinent-forms-four-scenarios/) | |
| 2 | 25 Myr ahead | The shared path | For 25 million years three of the four agree, then they part over which ocean closes | [Davies, Green and Duarte, 2018](https://doi.org/10.1016/j.gloplacha.2018.07.015) | Pangaea Ultima, Aurica and Amasia put six test places in the same spot. Novopangaea has Sydney 1,070 km away |
| 3 | 200 Myr ahead | Novopangaea | The Atlantic would keep widening and the Pacific would close | The authors' summary | New York to Casablanca 8,346 km, from 5,801 km today. Los Angeles to Tokyo 1,563 km, from 8,821 km |
| 4 | 250 Myr ahead | Pangaea Ultima | The Atlantic would close; the Americas would rejoin Africa and Europe | The authors' summary | New York 674 km from Luanda. Los Angeles to Tokyo 17,293 km |
| 5 | 250 Myr ahead | Aurica | Both oceans would close, a new one would open through Asia, and Australia would end up in the middle | The authors' summary | New York to Casablanca 925 km. Los Angeles to Shanghai 2,767 km. Moscow to Shanghai 9,862 km, from 6,823 km. Sydney 3° north of the equator |
| 6 | 200 Myr ahead | Amasia | Both oceans would stay open; the continents would gather around the North Pole, all but Antarctica | The authors' summary | The Atlantic and the Pacific pairs both over 4,000 km. Sydney at 41° north, Lima at 52° north. Vostok still at 77° south |
| 7 | Today | | Nobody knows which; the authors think Novopangaea the most likely | The authors' summary | |

The words keep the scenario cards' rule: what would happen, never what will. A test holds every step ahead of today to that, and to opening with its scenario's name. The one judgment in the story is the authors' own and is said to be theirs. The site still ranks none of the four.

### What the player gained

| Piece | What it does |
| --- | --- |
| A step ahead of today | A step may have a time ahead of today and, past the fork, the scenario it shows. It needs no place: the globe turns to wherever that scenario has gathered the most land |
| By way of the fork | From one scenario to another, time first runs back to the fork, in a little over a second, and then down the other branch at the usual four seconds. The scenarios part at the fork, so that is how the story gets from one to the next. It does not slide the continents straight from one ending to another |
| No scenario is picked for the visitor | The story picks a scenario for each step. When it comes back to today, or is left there, it hands back whatever the visitor had picked before, or nothing. Left while ahead of today, the scenario on show stays, with the time and the view. A press on a scenario button during the story is the visitor's own pick and is kept |
| Quiet at the fork | A story's own run does not raise the notice that asks for a scenario there, since the card is doing the telling. The last step's button, "Pick one yourself", leaves the story and goes to the fork, where the notice does ask |
| Off a step | A step ahead of today also counts as left when another scenario is picked by hand, so its words never describe a different future from the one drawn. A pick made while the step's run is still under way takes that run over: it carries on down the branch picked, the card changes at once, and nothing the story had queued follows. The review of the pull request found that this last part was missing |
| The scenarios load first | A story with a step ahead of today fetches the scenario data before its first step, and says so if that fails. If the visitor picks another story, leaves one or picks a place while the data is on its way, that choice stands and the waiting story does not start over it. The review of the pull request found that this was missing too |

![On a phone: the list of three stories, Novopangaea where it ends, and Aurica where it ends](img/story-four-futures.webp)

On a short phone the row of scenario buttons joins the keys in stepping aside during a story. The label beside the time and the timeline's fork still show which scenario is on.

### Checked

- 87 tests pass with the data bundle, two of them new. One holds the story to the site's own list of scenarios: all four, in the site's order, each shown where it ends, with the fork step at the fork. One reads the scenario data and checks every claim in the table above. Twenty-three tests now read the bundle.
- In a headless browser at 390×664, 360×740, 390×844 and 1280×800: all seven steps with the page never taller than the screen. Back from Pangaea Ultima to Novopangaea goes by way of the fork. A scenario picked by hand turns the card to "You have moved away", and Return puts the step's scenario back. Left in the middle of a run ahead of today, the scenario on show stays. With a scenario picked before the story, that pick is back at step 7 and after leaving. With a pin placed. By keyboard. With reduced motion, where each step is a cut.
- The checks for the first two stories, the moments, sharing and device location were run again against this build and came out as before.

### Not checked

- A real phone, a screen reader, and a geoscientist's reading of the seven steps.
- Whether the quick run back to the fork reads as "another road from the same start" or just as a flicker. That is for a person to say.

## A change after trying the stories: "Remove pin"

On 25 December 2026 the question came up whether a place, once picked, can be cleared so that nothing is selected. It could: "Change place" removed the pin and its trail and brought back the form. Two things hid that.

- **The label** said a place can only be swapped for another. It is now "Remove pin", the pair of the form's "Drop a pin". To change place, tap the globe, or remove the pin and type a new one.
- **On a phone the link put the cursor in the text box**, so the keyboard came up as if a place had to be typed. On a touch screen the card now takes the focus and the keyboard stays down. With a mouse and keyboard the cursor still lands in the box.

A screen reader is told "Pin removed." A pin dropped with no run to follow it, as by a tap, is now announced with its place at that time, so that line does not linger.

Checked in a headless browser as a phone and as a computer: after "Remove pin" there is no pin, no trail and no place in the link; the phone's focus is on the card and the computer's is in the box. One new test holds the two labels together.

## Part 2b, continued: "A sea across Texas"

The question the project started from: when was south Texas under the sea? The story answers it for one place, San Antonio, from the sea history the site already holds for every place, and it is the first story to show the strip under the timeline.

It runs backward from today, as the question does, and comes back to today at the end.

| Step | Age | Says | From | This site's reading for San Antonio |
| --- | --- | --- | --- | --- |
| 1 | Today | Dry land; the strip under the timeline is this spot's past | [Scotese and Wright, 2018](https://doi.org/10.5281/zenodo.5460860), the maps the strip is read from | Dry land |
| 2 | 50 Ma | The Gulf shore is close by; rivers have since built the coastal plain seaward | [Texas Almanac](https://www.texasalmanac.com/articles/geology-of-texas), from the Bureau of Economic Geology | Near the shoreline, 47 to 57 Ma |
| 3 | 90 Ma | Under the sea; the Austin Chalk settles, which runs through the city today | Texas Almanac | Shallow sea, 77 to 107 Ma |
| 4 | 105 Ma | Under the sea here too; shells and coral become the limestone of the Edwards Aquifer | [Edwards Aquifer Authority](https://edwardsaquifer.org/education/learn-about-the-aquifer/): a shallow sea 105 million years ago | Shallow sea, the same stretch |
| 5 | 160 Ma | The Gulf of Mexico is new, opened as Pangaea came apart; San Antonio is near its first shore | [University of Texas at Austin](https://www.jsg.utexas.edu/npl/links/texas-geologic-history/) | Near the shoreline, 152 to 177 Ma |
| 6 | 250 Ma | No Gulf; inside Pangaea, and dry land for about 125 million years | Texas Almanac: by the late Permian the seas had withdrawn | Dry land from 312 to 187 Ma, which is 125 million years. Houston and Corpus Christi have no record that far back: their ground was not there |
| 7 | 450 Ma | Under the sea from about 500 to 340 million years ago, as much of Texas is, time after time | Texas Almanac: shallow seas over much of Texas again and again in the early Paleozoic | Sea from 497 to 342 Ma. Dallas, El Paso and Midland are under it at 450 Ma too |
| 8 | Today | The shore reached today's line only about 3,000 years ago; whether the sea returns, no scenario on this globe can say | Texas Almanac | The strip stops at today: the scenarios move the continents and map no shores |

### What the player gained

| Piece | What it does |
| --- | --- |
| A story can pin its place | A story about one place carries that place. It is pinned while the story runs, so the strip under the timeline is the place's own history and its trail shows on the globe, and each step faces it |
| The visitor's pin comes back | A pin the visitor had before the story is put back when the story is left, or when another story replaces it. With none before, none is left behind. Since 29 December 2026 the story's last button is the exception: it goes on to the fork with the story's place still pinned ([after launch](after-launch.md)) |
| A pin of their own | A tap on the globe during such a story drops the visitor's own pin. The card then says "You have moved away", since the strip is no longer San Antonio's. Return pins San Antonio again, and the tapped pin is the one that comes back on leaving |
| A located pin stays private | A pin placed by device location is held back the same way. The globe faces Texas when the story is left, which gives nothing away, and the facing goes private again as soon as the globe turns back to that pin |

![On a phone: the list of four stories, San Antonio under the sea 90 million years ago, and inside Pangaea](img/story-texas-sea.webp)

The first step says what the strip's colors mean, so on a phone under 780 points tall the strip's key steps aside during a story, as the other keys already did on shorter ones. On the smallest phones, under 660 points tall, the globe may give up as much as 18 points of height during a story so that the timeline stays on the screen. At 360×640 it gives up 12.

### Left out

- The reef and the sea of the Permian Basin in west Texas. San Antonio was dry land then, and a step about another part of the state under a strip that says "land" would confuse more than it told. It could be a step of a later story, or a named moment.
- The seaway's reach to the Arctic. It is a named moment already, and the globe shows it behind steps 3 and 4.

### Checked

- 89 tests pass with the data bundle, one of them new: it holds each of the eight steps to the sea history for San Antonio, including the "about 125 million years" and the "about 500 to 340 million years ago". Twenty-four tests now read the bundle.
- In a headless browser, all four stories at 360×640, 375×667, 390×664, 360×740, 390×760, 412×780 and 390×844, with the page never taller than the screen.
- The pin: with Paris pinned before, San Antonio is pinned during the story and Paris is back afterwards. A tap during the story, Return, and leaving. No pin before and none after. Switching to another story. A device-location pin held back and returned, with the facing private again once the globe goes back to it. Keyboard and reduced motion.
- The checks for the first three stories were run again against this build.

### Not checked

- A real phone, a screen reader, and a geoscientist's reading of the eight steps. A Texas geologist would be the right reader for this one.

## Part 3: the methods page, the About page, and whose site this is

The spec asks for one plain page with two halves, "How scientists know" and "How this site was made", and for a footer line that leads to a short About page. Both are built, as real pages of their own, so each has an address that can be linked to and read without the globe.

![On a phone: the About page, the top of the methods page, and its list of versions](img/pages.webp)

### What was built

| Piece | What it does |
| --- | --- |
| `about.html` | Who makes the site and why, that it is a personal project on his own time, that it is independent of the researchers whose data it shows, that it has no ads and nothing for sale, how to get in touch, and where the code and the notice of licenses are. Written in the third person, like the About page of SA Zips |
| `methods.html` | "How we know, and how this was made". The two halves the spec names, then what to keep in mind, the versions, a change log and how to report an error. A short list at the top jumps to each |
| How scientists know | Five rows, one for each stretch of time, each led by the line the timeline draws under that stretch: solid, dashed, dotted, and the fork. Then the evidence in the order it was found: the shapes and the fossils, the sea floor, magnetism in continental rocks, deep time, the maps of land and sea, and the future. Each part names the page it rests on, and every one of those pages is already cited by a story |
| How this site was made | The plate model run ahead of time with pyGPlates; what was checked and how; what each layer is made from; how much the relief is stretched; how the words were written; and what the site does with a visitor's location |
| Generated, not typed | Three parts of the methods page are filled in when it loads, so they cannot drift from the app or the data. The layers and the versions come from the data bundle's manifest, the file the Sources sheet is built from. The limits are the Sources sheet's own list, which now lives in `site/src/limits.js` and is read by both |
| Versions | Each dataset once, with its version, DOI, the date it was fetched and its license. The fetch dates are new in `phase0/sources.json`, and so are two version numbers the records give: 2 for the PALEOMAP maps and 1 for the scenario files |
| The foot of the page | "A project by Chris Zoller", which leads to the About page, and "How we know, and how this was made". On the globe's page it is a second line under the credits. On the two reading pages it is followed by the terms |
| The Sources sheet | It now opens with a line that leads to both pages, and ends with a new part, "Whose this is, and on what terms": a personal project with no ads and nothing for sale, code under MIT, writing under CC BY 4.0, each dataset under its own license, with links to the code and the notice of licenses, and the way to report an error |

The reading pages are a sheet of paper on the same table: the card's paper, ink border, 3 px corners and hard shadow, the same two faces, and the site's name at the top left as the way back to the globe. They carry none of the globe's code. The longer of the two is about 15 kB compressed with its script and styles, plus the two font files.

### Choices made on the way

- **Pages, not sheets.** The Sources sheet is already long. A methods page needs an address of its own, so that an error report, a teacher or a search engine can point at it.
- **A phone has no room for a footer.** On a phone under 830 points tall the line that says whose project this is leaves the foot of the globe's page, and on one under 780 the credits already did. So the Sources sheet opens with the way to both pages, and that is the route on most phones.
- **The accuracy figure is dated.** "On 25 December 2026 the worst of 1,994 comparisons was 0.9 km" stays true whatever the data does later. The rule beside it, that a test fails past 10 km, is the one that holds from now on. A new test ties the page's relief figures, 34 and 22 to 36, to the pipeline's own constants.
- **The page says how its words were written.** The site was built with an AI assistant working to its maker's direction, and the methods page says so under "How the words were written", beside what was checked. This line is the maker's to keep, reword or drop.
- **A dataset's credit reads as a sentence.** The Sources sheet printed "Müller, R. D, version 2.4". It and the methods page now share one writer, and both print "Müller, R. D. Version 2.4. License: CC BY 4.0."

### What is not live yet

- `contact@driftingplates.com` is printed on both pages and does not exist yet. It is set up in part 6, with the domain.
- The links to the code, the notice of licenses and "open an issue" lead to a private repository until part 6.
- The change log says nothing has been corrected, which is true. It has no machinery: a correction is a line added to the page.

### Found on the way

- The spec's fourth honesty rule says explainers are checked against their references by a person. So far every sentence was checked against its page by the assistant that wrote it, and read by the site's maker on the preview. A person's check of each step against its source is still to do, and belongs with the expert read.
- In a story on a phone between 780 and 830 points tall, the page ran up to 38 points past the screen at 360 points wide. The foot of the page now steps aside during a story below 830 points, which also gives the globe more room there.

### Checked

- 99 tests pass with the data bundle, ten of them new: the three pages and the build's list of them; the footer line on all three; what the About page must say; the methods page's six parts and the places its generated parts land; the relief figures against the pipeline; that every outside link on the methods page is one a story already cites, the site's own code, or the software it names; the Sources sheet's opening and closing lines; the shared limits; and the credit line.
- Read again for this page: the U.S. Geological Survey on Wegener and on satellite measurement, the summary by Green, Davies and Duarte on which scenario they think most likely, and the Zenodo record for the PALEOMAP maps' version.
- In a headless browser, both pages from 320 to 1,920 points wide with nothing running off the side, and no line of text much past 80 characters. A link into the methods page lands on its section after the generated parts have loaded. With the manifest missing, the page says so and still reads.
- The globe's page with its new line at fifteen sizes from 360×780 to 1920×1080, in four to six states each, and all four stories at six phone sizes: never taller than the screen.
- Keyboard: the name, the three page links and the jump list take focus in order, each with a visible ring.

### Not checked

- A real phone, a screen reader, and Safari. The mail link on a device with no mail app.
- Whether the About page says what its subject wants said. It carries his name, so the wording is his to change.
- The pages on the real host. On Cloudflare the addresses may lose their `.html`; the links between pages are relative and should follow, but that is for part 5.

## Part 4a: the accuracy checks, wired into the build

Phase 4's gate is that every accuracy and performance check passes. The spec lists five accuracy checks. Four of them now run as the last step of the data build, on the bundle just built, and the build fails on any miss. The fifth, a geoscientist's read, needs a person.

Phase 0 ran the point test once, with a small copy of the math written for the purpose. What runs now is the site's own code: a place is put on its crust and moved through time by the functions the page calls for a visitor's pin (`crustToday`, `makePin` and `pinPosition` in `site/src/pin.js`), reading the bundle the site ships.

### What runs

| Check | What it does | Fails the build when |
| --- | --- | --- |
| Point test | The site pins 500 places and moves each to as many as 60 ages: 20 whole ages, 20 half-way between, 20 just beside moments where a plate changes course. The 300 hardest plate-moments found by scanning every plate are added. pyGPlates works out the same answers afresh from the model's files | Any pair is more than 10 km apart; the site has no answer where pyGPlates has one; fewer than 98% of places land on the plate pyGPlates gives; or a place on a neighboring plate lies more than 5 km from its plate's edge |
| Known events | Twelve textbook facts, in `site/checks/known-events.json`, each measured on the globe as a pin would be | Any fact does not hold, or the globe has no ground for a place at that age |
| Independent check | The site's answers for 20 cities at five ages, against the GPlates Web Service, which shares no code or files with this build | Any pair is more than 10 km apart, or the service places a city the site has no ground for. If the service cannot be reached the check is recorded as not run |
| Picture test | The site is built and opened in headless Chromium with software drawing. The globe is drawn at 12 key ages and each picture is compared with the one kept from the build before, in `pipeline/results/pictures/` | More than 0.2% of a picture's pixels moved by more than 24 levels of 255, or its average moved by more than 1. Without Playwright the check is recorded as not run |

`python3 pipeline/build.py` now ends with `pipeline/check.py`. The record of the last run is `pipeline/results/accuracy.json`.

### What it found on the final data

| Ages | Pairs | Worst | 99 in 100 within |
| --- | --- | --- | --- |
| Whole ages | 7,287 | 0.992 km | 0.931 km |
| Half-way ages | 7,287 | 0.971 km | 0.92 km |
| Ages beside a change of course | 8,631 | 3.817 km | 1.609 km |
| The 300 hardest plate-moments | 300 | 0.283 km | 0.128 km |

- **Point test: passes.** The worst of 23,505 pairs is 3.817 km, against a limit of 10. These are Phase 0's figures to within a rounding, which is what should happen: the site ships Phase 0's keyframes unchanged, and the page's code is the same arithmetic.
- **496 of the 500 places land on the plate pyGPlates gives.** The other 4 lie between 1.68 and 2.42 km from the edge of their plate. The site's outlines are simplified by up to 2 km and grown by 3 km so that no gaps open, so a point that close to an edge can fall on either side. They are counted and held to the 5 km rule, not compared.
- **Known events: all twelve hold**, after one change, below.
- **Independent check: passes.** The service placed 85 of the 100 city-ages; the rest it does not place that far back, and the site has no ground for any of those 15 either. The worst difference from the site's answer is 0.87 km. Phase 0 measured 0.07 km between the service and pyGPlates; the rest is the keyframes' own 1 km allowance.
- **Picture test: twelve pictures kept.** A second run found all twelve identical to the first, to the pixel.

![The twelve views of the picture test](img/picture-test.webp)

The twelve views use every way the globe draws: today's relief, the maps of each age, the ground before the maps begin, the plates view, the fork and a future sketch. Tried against small changes, the test caught each: the same view one million years off (4.7% of pixels), half a million years off (1.4%), turned one degree (9.8%), and the whole globe 2% brighter (an average shift of 2.2 levels).

### A known event that the globe could not show

Run with the site's own code, one of the twelve failed at first: "Florida lay against West Africa inside Pangaea at 250 Ma", measured from Miami to Dakar. Phase 0 measured it by turning each city with its plate, and got 872 km. But the model's ground under Dakar is only 154 million years old, a young basin at the continent's edge, and the globe draws no ground there before that. A visitor who pins Dakar is told the same.

The fact is now measured from Miami to Bissau, about 380 km down the same coast, on ground the model carries back 600 million years: 768 km apart at 250 Ma, against 6,908 km today. The rule is unchanged: under a quarter of today's distance. A fact the globe cannot show counts as a miss, not a pass, and a test holds it to that.

### What runs where

- **On the machine that builds the data:** all four checks, and the site's tests, 27 of which read the bundle when this part was written. Three are new tests of the checks themselves: that the known events hold, that the point test fails a pair too far apart, a plate it cannot answer and a place on the wrong plate, and that the record is of the bundle on that machine.
- **On GitHub:** pyGPlates and the datasets are not there, so the checks themselves do not run. A test of the record does: a pull request whose `accuracy.json` shows a miss, or fewer than 500 places, 60 ages or 300 hard cases, fails. Another holds the figures on the methods page to that record. How the independent check is judged needs neither, so it is in a module of its own (`pipeline/service.py`) with seven tests that do run there. A review of the pull request found that a city the site had lost was only left out of the comparison; it is now a miss.

### The methods page

"What was checked" now gives the four checks and the figures above, dated. A test reads them back from the record.

### Not checked

- A geoscientist's read of the twelve facts and their thresholds, which the spec asks for.
- The picture test on another machine. Software drawing should give the same pixels anywhere, but that is untried. If it does not, the pictures are accepted once on the new machine.
- The picture test covers the globe, not the page around it.

## Part 4b: the speed, device, browser and access passes

Five passes stand in for people with real devices. Each opens the built site in a real browser engine, measures, and keeps a record in `passes/results/`. `python3 passes/run.py --stories` runs all five. Four found something, and each thing found is fixed here. The fifth was written after a review of the pull request found three faults in how a tap behaves while the place list is loading, to hold what unit tests cannot reach.

| Pass | What it does | Result |
| --- | --- | --- |
| Speed, `passes/speed.py` | Counts everything a first visit downloads by itself, at its size on the wire, and times the first interactive view on a throttled connection | 2.17 MB by itself, against a budget of 2.5 MB. Usable in 2.29 seconds on a good mobile connection, against a target of 3 |
| Device, `passes/sizes.py` | Opens 13 views on 33 screens, and every step of every story on the phones: 489 measurements. The page must never be taller or wider than the screen, and the globe never under 170 points | All fit |
| Access, `passes/access.py` | Runs the axe-core audit on 29 views against WCAG 2.2 A and AA, walks the page with the keyboard alone, and works out contrast and color-blind separation | No violations. Lowest contrast 4.71 to 1 |
| Browser, `passes/browsers.py` | The same short visit in Firefox and in WebKit, the engine under Safari | Both passed. WebKit drew the globe; Firefox has no WebGL 2 on this machine and showed the still picture |
| Tap, `passes/taps.py` | Holds the place list back by 0, 0.7 and 3 seconds and taps the globe: with time running, twice in a row, and ahead of today | The pin lands on the ground that was tapped, 0.0 degrees from the same tap with time standing still. The later of two taps is the pin. A late name changes only the name |

### Speed

**The binary files were going out uncompressed.** The first-view budget assumed a host would compress the plate mesh and the motion table on the way out. Hosts compress text. Cloudflare's [list of types it compresses](https://developers.cloudflare.com/speed/optimization/content/compression/) does not include plain bytes, so on the planned host the first view would have been 3.69 MB, not under 2.5. The pipeline now packs `mesh.bin`, `motion.bin` and `plates.bin` with gzip itself, as it already did the sea history, and the page unpacks them. The first view is 1.95 MB whatever serves it.

| File | Before | Packed |
| --- | --- | --- |
| `mesh.bin` | 2.05 MB | 0.79 MB |
| `motion.bin` | 0.89 MB | 0.40 MB |
| `plates.bin` | 0.91 MB | 0.66 MB |

**"Deep-time data loaded on demand" was not true.** The spec asks for it. The page fetched everything in the background as soon as it was idle: 4.63 MB for a visitor who only looked. Now:

- By the first view: 1.95 MB in 14 files.
- Then, by itself: today's outlines, the scenarios' few kilobytes and the small mask that says where ice lay. 2.17 MB in all.
- At the first sign of use, a touch, a key or a turn of the wheel: the place list and the maps of each age, 2.46 MB more. They are usually in before they are needed.
- A browser set to save data waits for the need itself: the list when the place box is used, the maps when time first moves.

Two things had leaned on the old eager loading, and both are handled:

- **Today's ice.** Greenland's ice sheet is drawn from the maps. Held back, it left Greenland bare on the first view. The picture test caught this the first time it ran against a change: 11 of 12 pictures unchanged, "today" changed. The ice needs only the 49 kB mask, not the heights, so the mask now comes with the first view. And while an age's heights are still on their way, the globe draws that age's ice over today's surface carried back, then brings the heights in over half a second.
- **The first tap's name.** A tap on the globe names its pin after the nearest town, which needs the place list. The first tap now waits up to 0.9 seconds for the list. If the list is slower than that, the pin is named by its coordinates and renamed when the list arrives.
- **A tap while the list is on its way.** A review of the pull request found three faults in the first version of that wait, and all three are fixed. The ground under the finger was looked up after the wait, and with time running 37 to 44 million years went by in it; it is now settled first, at the age on screen, and only the name waits. Of two taps made during the wait the earlier one won; a tap is now the choice of place from the moment it is made. And a pin named late was dropped a second time, which stopped the globe following it if time had been set running in between; it is now renamed where it stands. `passes/taps.py` holds all three, in the past and ahead of today.

**Time to use.** From the start of loading to the first interactive view, in headless Chromium at a phone's size:

| Connection | Seconds |
| --- | --- |
| Good mobile: 9 Mbit/s down, 165 ms delay | 2.29 (three runs: 2.29, 2.28, 2.29) |
| The same, processor slowed four times | 2.48 |
| Poor mobile: 1.6 Mbit/s down, 560 ms delay | 11.58 |

The spec's target is 3 seconds "on a mid-range phone on mobile data". It is met on the good connection and missed on the poor one, where 1.95 MB cannot arrive in 3 seconds at any speed of code. Getting there would mean a smaller first view, which is a design change, not a fix.

**Frames a second: not measured.** This machine has no graphics chip. The page already lowers its drawing detail once when frames run slow. Whether that holds 30 frames a second on an older phone needs the phone.

### Device

The first run measured the layout as it was: 75 of 364 views ran past the screen, on seven of 28 screens. All were phones 740 points tall or less, plus the smallest phone on its side. Three of these were known from Part 2. The rest were not, and one of the screens was 393 by 659, which is a current iPhone in Safari with its toolbars showing.

![Five views on a 393 by 659 screen, each fitting it](img/short-phone.webp)

What changed:

- **One screen is now a rule the layout keeps.** On an upright phone at least 600 points tall the page is exactly one screen high. A view too tall for it is fitted in two steps. First each part gives a little: under 740 points the gaps and the card's margins close up, the globe's floor drops to 170 points, the line under the name goes once a place is pinned, the card's opening line goes once time has moved, and ahead of today the strip of a place's past goes. Under 700 points the time in words is set at 30 px. If that is not enough the card gives the rest, by scrolling inside itself, so the timeline never leaves the screen.
- **Laptops.** A wide window under 800 points tall had the docked card scrolling in most views: by up to 104 points at 1280 by 720, and 52 at 1366 by 768. The time in words is now set a size down there and the line under the name steps aside once time moves. No laptop-sized window measured scrolls the card now. The period's note sits under its name from 800 points up, not 760.
- **A narrow phone** keeps the key under the timeline to one row.
- **The smallest phone on its side**, 568 by 320, gets the side-by-side layout the larger ones had.

Where the card still scrolls inside itself:

| Screen | Views | By at most |
| --- | --- | --- |
| 360x640, phone | 4 of 17 | 40 points |
| 375x667, phone | 1 of 17 | 13 points |
| 360x740, phone | 2 of 17 | 2 points |
| 568x320, phone on its side | 10 of 13 | 125 points |
| 667x375, phone on its side | 6 of 13 | 70 points |
| 740x360, phone on its side | 8 of 13 | 85 points |
| 844x390, phone on its side | 4 of 13 | 55 points |
| 932x430, phone on its side | 2 of 13 | 15 points |

A dozen points is the card's own margin, so on the upright phones only 360 by 640 loses anything to see: part of a button, ahead of today with a place pinned. On their sides, phones scroll the card as they were designed to. A phone under 360 by 600 is too small for one screen. There the page scrolls down, by up to 198 points at 320 by 568, and never sideways.

**No blank screens.** With WebGL switched off, the page shows the still picture and says why. That view is in the audit, and it is what Firefox showed here.

**Not built:** the spec's larger-type setting for a projector. The browser's own zoom does the job: at 150% a 1080p projector gets the 1280 by 720 layout, which fits.

### Access

**The audit** found one violation, on 12 of the 29 views: ink on the main button had a contrast of 4.41 to 1, and the rule is 4.5. The button is now the pin's color a shade lighter, `#e55a32`, at 4.71. The audit cannot always tell what is behind a word, because the table is a gradient and a sheet lies over the page, so the pass also works out every color words are set in against every ground. That found one more: the example in the place box was 3.45 to 1, and is now 5.07.

**The keyboard.**

- Tab reaches all 20 controls on the arrival view, and each shows a focus ring.
- The arrow keys move time. Home and End go to the oldest age and to today. Space plays and stops.
- **The globe could not be turned without a pointer.** With the globe in focus the arrow keys now turn it, by less the nearer it is, plus and minus zoom it, and Enter drops a pin at its middle. Its role tells a screen reader to hand it the keys, and its label names them.
- **Enter straight after an arrow key pinned the wrong spot.** The camera moves when a frame is drawn, so Enter read the middle of the frame before the turn. The pass's record gave it away: the same keys named a different pin from one run to the next. Enter now reads the view as the keys left it, and the pass sends the keys with no frame in between to check that the pin lands on the middle.
- A sheet opens with the focus inside it, closes on Escape, and gives the focus back to what opened it.
- A step in time, a pin and a removed pin are each put into words for a screen reader.

**Colors.** Under each of the three common kinds of color blindness, simulated, the sea strip's four tints stay at least 14.3 apart in CIE L\*a\*b\*, where 12 reads at a glance. The pin stays at least 47 from land and sea. Nothing else relies on color alone: "near the shoreline" is hatched, the certainty of an age is a line style, the plates view's tints mean nothing, and each period is named wherever its color shows.

### Browsers

| Engine | What happened |
| --- | --- |
| WebKit 26.6 | The globe drew. A place was found by typing, the maps of a past age arrived on demand, the sea history unpacked, a story took two steps, the Sources sheet listed its nine layers, and both reading pages filled in. No errors |
| Firefox 155 | No WebGL 2 on this machine, so the page showed the still picture and the reason, as designed. Both reading pages filled in and a link into the methods page landed on its section. No errors |
| Chromium | Every other pass |

These are Playwright's builds, not the browsers people install. Edge shares Chromium.

### On GitHub

The passes need real browser engines and the data bundle, so they do not run there. Tests of their records do: a pull request whose record shows a first visit over 2.5 MB, a view that does not fit, an audit violation or a failed keyboard check fails. Fourteen tests are new, among them the globe's keys, the unpacking, the order a tap does its work in, and the contrast of every text color, worked out from the stylesheet. 120 tests pass with the bundle, 28 of which read it.

### Also changed

- `pipeline/measure.py`, which estimated the first download from file sizes, is gone. `passes/speed.py` counts what the page really fetches.
- `axe-core` is a development dependency of the site. It is not shipped.

### Not checked

All of it by a person. In particular:

- **A real phone:** the 3-second target and the frame rate on a mid-range Android and an older iPhone, which the spec names as test devices.
- **Safari on an iPhone, Firefox with WebGL, Edge**, and the previous major version of each.
- **A screen reader**: VoiceOver, TalkBack or NVDA. The pass checks that names, roles and announcements exist, not how they sound in use.
- **The packed files on the real host.** If a host compresses them a second time nothing breaks, but that is for Part 5.

## Part 5: hosting

The site is hosted on Cloudflare, and a pass checks a deployed address. The repository was connected in the Cloudflare account on 26 December 2026, and the site has been live since at a private address, linked from nowhere. [The hosting guide](hosting.md) has the whole setup. This part records what was decided and what was found, first on Cloudflare's local server and then on the real host.

### Three decisions

| Question | Decided | Why |
| --- | --- | --- |
| Where the data lives | In the repository, deployed with the site | The spec put it in a separate store, R2. The bundle is 7 MB in 25 files. In the repository, Cloudflare can build the site from GitHub with no key stored anywhere, GitHub runs every test, and code and data cannot fall out of step. The cost is about 7 MB of history for each rebuilt bundle |
| Which Cloudflare product | Workers, serving static files | Cloudflare [recommends it over Pages for new projects](https://developers.cloudflare.com/workers/best-practices/workers-best-practices/). The link-preview function the spec plans has a place to go |
| How private the first address is | Unlisted | The `workers.dev` address is linked from nowhere and tells search engines to stay away. Anyone with the address can open it, which also lets the host pass be run from anywhere |

### What was built

- **The bundle is committed**, in `site/public/data/v1`, and marked as generated so that pull requests do not try to show it.
- **The built site serves it from a folder named after its contents**: `data/a003e8894d94b9d1/` for the bundle of 25 December. The name is the first 16 hex digits of the SHA-256 of the manifest, which lists the SHA-256 of every other file. So a browser can be told to keep every data file for a year, a rebuilt bundle gets a new address by itself, and a deploy that changes only code leaves every data address alone.
- **What the host is told** is in four small files, described in the guide: what may be kept, the security headers, the second addresses `/`, `/about` and `/methods`, and "noindex" on any `workers.dev` address.
- **A content policy.** Scripts may come only from the site and from Cloudflare's cookieless page counter. No inline script and no `eval`. The site's pages already held to that.
- **A not-found page**, in the look of the reading pages.
- **One script on the host**, nine lines of code, for addresses with no file. The next section says why.
- **A host pass**, `passes/host.py`, that asks a deployed address eight questions and records the answers.
- **GitHub now runs every test**, 133 of them, and then serves the build with Cloudflare's own local server and runs the host pass against it without its browser check.

### What trying it on Cloudflare's local server found

Cloudflare's tool can serve the built site on this machine with the same code its network runs. The rules were tried there before anything was deployed, and four things came out of it.

- **"Keep for a year" also marked the "not found" answer.** A missing file under `/assets/` or `/data/` came back 404 with `Cache-Control: public, max-age=31536000, immutable`. That matters because a deploy takes [up to a few seconds to reach every Cloudflare location](https://developers.cloudflare.com/workers/versions-and-deployments/version-skew/): a browser can get the new page from one location and ask another, still on the old site, for the new page's files. That visitor would have kept "not found" for a year in place of the site's main script. Every address with no file now goes to a script that answers 404 with `no-store`. Cloudflare serves real files without calling it.
- **Serving pages under their own names left the root empty.** With pages served only as `about.html`, so that addresses match every other server and no link costs a redirect, `/` answered 404. Three lines in `_redirects` serve the front page at `/` and the reading pages at `/about` and `/methods` without sending the browser anywhere.
- **The content policy stopped the test tool, not the site.** The browser check's usual way of waiting evaluates a string inside the page, which the policy refuses, as it should. The pass now asks from outside. The site itself ran clean: nothing refused, and no request to any other host.
- **The packed files arrive as packed.** `mesh.bin`, `motion.bin`, `plates.bin` and `sea.bin` came back byte for byte, with nothing wrapped around them, and the JSON files came compressed. This is the question Part 4b left for here, answered so far only on the local server.

### What was checked

- `passes/host.py` against Cloudflare's local server: all eight checks pass. 24 data files, each the file its manifest describes. 18 requests for missing addresses, all 404 and `no-store`. A first visit fetches 2.23 MB by itself from that server, inside the 2.5 MB budget.
- 133 tests pass, 13 of them new. They hold the bundle to its manifest, the folder name to the bundle, the host's rules to what this report says they are, the pages to the content policy, and the host script to its one job.
- The speed, tap, access and browser passes and the accuracy checks were run again on the new build. All passed. On a good mobile connection the site can be used in 2.33 seconds.
- A dry run of the deploy reads the config and bundles the script.

### On the real host

The repository was connected and Cloudflare built and deployed `main`. The host pass was then run against the `workers.dev` address, and its record is the one in `passes/results/host.json`. All eight checks pass, and the real host behaves as the local server did.

- **The files.** All 24 data files are there and are the files the manifest describes. The four packed files arrive as packed. The ten JSON files arrive compressed: the place list of 1.24 MB crosses as 0.51 MB.
- **A first visit fetches 2.18 MB by itself**, against 2.17 MB in the speed pass and a budget of 2.5. Cloudflare compresses text with Zstandard for a browser that takes it, which here comes out a little larger than gzip: the main script crosses as 181 kB, against 173 kB as gzip. That is not worth chasing.
- **What may be kept, and what is missing.** Built files and data carry the year; pages do not. All 18 requests for a missing address answer 404 and `no-store`.
- **Search engines.** Every answer carries "noindex", the not-found one included.
- **In a browser.** The globe draws, a tap drops a pin, time runs into the past with its maps, the plates view opens, and both reading pages open and fill in from the data. Nothing is refused by the content policy, and no request goes to any other host.

One thing failed on the real host that could not have failed here. Cloudflare builds every branch that is not `main` as a preview, with a different command from the one that deploys `main`, and that command [requires a `previews` block in the config](https://developers.cloudflare.com/workers/previews/configuration/), which may be empty. The config had none, so the first pull request after the connection got a failed build where `main` had passed. With the block added, the branch built and was served at an address of its own, and the host pass passes there as well.

Two things Cloudflare does by itself are worth knowing, and are for part 6 to settle with the domain:

- It adds two headers, `report-to` and `nel`, that ask a browser to tell Cloudflare when a connection to the site fails. Nothing is sent when things work.
- It sends no `Strict-Transport-Security` header at a `workers.dev` address. The site's own domain should have one.

### What this could not check

- **Real phones.** The site can now be opened on one, and on 26 December Chris opened it in Safari on an iPhone: it looks right. That is a look, not a measurement. The 3-second target and the frame rate are still to be measured on real devices.
- **A deploy in progress.** The few seconds in which locations disagree cannot be staged. The script is there for it, and its answer was tested.
- **Old tabs across a data rebuild.** A tab opened before a deploy that changes the bundle will find its data folder gone. It gets a clean "not found" and works again when reloaded. Keeping the old folder for a while would avoid that; it is not built.

### Left for part 6

The domain, the page counter, and opening the repository. The site's links to its code and licenses lead to a private repository until then.

## Part 6: going public

The site went live at [driftingplates.com](https://driftingplates.com) on 26 December 2026. Going public was mostly a matter of a few steps in accounts: the domain, the page counter, the contact address, and the switch that opens the repository. [The hosting guide](hosting.md) lists them in order. This part records what was made ready first, two pieces of homework, a sweep of the repository and a first search for the name as a trademark, and then what the live site was found to do.

### What was made ready

- **A note on privacy**, on the About page, under "What it knows about you". No accounts and no cookies; nothing stored in the browser; the place and time kept in the page's address after the `#` sign, which a browser does not send to a server; the device's location used on the device only; hosted by Cloudflare; visits counted without cookies. A test holds each claim to the code: the site's scripts use no browser storage and make no request to a fixed outside address.
- **A picture for shared links.** Every link to the site now shows the site's name and line beside its own globe of Pangaea. The spec plans a picture made for each link, a postcard from that place and time, as a Should. That needs a function on the host and is left for later; this one picture is what a link falls back to in any case.
- **One official address for each page**, a site map, and the picture's address written out whole, since a link preview is fetched by someone else's server.
- **A home-screen icon for Android**, drawn from the same mark as the others.
- **HTTPS for a year.** A browser that has been to the site once is told not to use plain HTTP for it again.
- **The host pass knows the domain.** On `driftingplates.com` it expects no "noindex", allows Cloudflare's page counter and nothing else from outside, and reads what the counter reports. If it can read no report there, it fails.

### What the page counter is told

The About page says the counter records which page was opened, and is not told the place or the time a visitor is looking at. To check that before the domain is live, the counter was rehearsed: Cloudflare's own script, fetched from Cloudflare, running on the built site on this machine, with every report caught before it left and read (`passes/counter.py`).

The first rehearsal found something the About page did not say. The script drops what follows the `?` and the `#` of every address it reports, so the place and the time never left. But it [also reports each time a page's address changes](https://developers.cloudflare.com/web-analytics/get-started/web-analytics-spa/), and here the address changes whenever the place, the time or the view does. A short visit sent 17 reports where 6 pages were opened. Cloudflare would not have learned where a visitor went. It would have learned each time they moved.

The site now asks the script to report a page once, when it is opened (`site/src/counter.js`). With that in place, on 26 December 2026 and script version 2026.10.1:

| | |
|---|---|
| Pages opened | 6 |
| Reports sent | 7: one for each page, and one as a page was left |
| Reports read | 7 |
| Times the address changed with a page open | 3 |
| Reports sent while it did | 0 |
| A page opened from a link with a place and a time | Reported as the front page |
| Reports read as a page was left, with a place and a time in its address | 1 |
| Addresses in any report with a `?` or a `#` | None |
| Pieces of a place or a time anywhere in a report | None |

With the switch taken out, the same rehearsal fails, so it can tell the difference.

Two limits. Cloudflare documents this switch for a tag a site writes itself, and the site uses it for a tag the host adds, through the object the script takes its options from. And the rehearsal puts the tag where the host is expected to put it, last in the page. The host pass asks the same questions of the real reports on the domain, and it fails if any report cannot be read or there is none. [The hosting guide](hosting.md) has the fallback if that check ever fails.

### A sweep of the repository, before it opens

Everything in the repository becomes public when it opens: every file, every earlier version of every file, and every pull request with its description and reviews.

- **No keys, tokens or passwords**, in the files or in any earlier version of them.
- **One email address**, `contact@driftingplates.com`. The commits carry a GitHub no-reply address and, for 42 of 93, the name Claude. The methods page already says the site was built with an AI assistant.
- **Nothing private**: no employer, no home address, no paths from the machines it was built on.
- **The pull requests read as a work log**, which is what they are.
- **Cloudflare's comment on a pull request** links to the Cloudflare dashboard, and names the preview's `workers.dev` address. The links carry the account's ID. It is not a secret and opens nothing without signing in to the account, but it is there to be seen, on pull request 31 and each one after.
- **The survey of other sites** (`docs/research/existing-sites.md`) names each site and says what it lacks. The tone is measured. It is worth a read by its owner before strangers read it.
- **The spec describes plans that are not built**, such as narration.
- **Three links led to private pages**: the spec's working doc, and the mock-ups of the three visual directions, linked from the spec and from the design system. Those pages stay private, so the links were taken out on 26 December 2026, and a test keeps them out. Earlier versions of the files still hold the addresses. They open for their owner only.
- **Each pull request's description ends with a line that links to the private chat it was written in.** That link opens for its owner only, too.
- **The repository has no description and no website set.** Both are worth setting when it opens.

### The name, as a trademark

A first search, on 26 December 2026. It reports what is registered. It is not legal advice.

- **The United States register.** The Patent and Trademark Office's search finds no filing, live or dead, whose mark holds the phrase "drifting plates", and none that holds a word beginning "drift" together with a word beginning "plate". The plain search for the two words lists 492 filings, 160 of them live. Each holds the word DRIFTING, and none is this name.
- **The web.** No product, company or site by the name was found. The nearest name found is DrivingPlates.com, a different word.
- **Not searched:** the registers of the states and of other countries, and names in use without being registered.

### What was checked

- 139 tests pass, six of them new: the tags on each page, the picture's size, the home-screen manifest and its icons, the privacy note against the code, the counter's switch, and the rehearsal's record.
- Thirteen new tests try the host pass's judgment of the counter on made-up reports. Each of these is a miss: a place in a report, in an address or in any other field; a report sent while only the address changed; one report that cannot be read; no counter at all.
- The host pass, now ten checks, passes against this branch's preview address. Its tenth, the page counter, is recorded there as not run, since the counter belongs on the domain.
- The counter rehearsal passes, and fails with the switch taken out.
- The picture was looked at, and the new section of the About page at a phone's size and a computer's.

### Live

On 26 December 2026 Chris did the steps in the accounts, and the site answered at `driftingplates.com`.

| Step | What was found |
|---|---|
| The contact address | Mail to `contact@driftingplates.com` arrives, and a reply can be sent from it. Tried by Chris |
| The domain | The site answers at the bare name, with its certificate |
| The page counter | On, and running on the domain only |
| Failure reports | Off: no `report-to` or `nel` header is sent |
| HTTPS only | Not on at first: plain HTTP showed the site. Switched on the same hour, and plain HTTP now answers with a move to HTTPS |
| The repository | Public, with the site's line as its description and the site as its website. Every link from the site to it opens without signing in |

Then the host pass was run against the domain. All eleven checks pass. Two of them could not be asked before today.

**Search engines.** No answer says "noindex", `robots.txt` lets crawlers in and names the site map, and the three pages of the site map answer.

**The page counter, read for real.** These are the reports of Cloudflare's script as Cloudflare's host adds it:

| | |
|---|---|
| Script version | 2026.10.1 |
| Pages opened | 6 |
| Reports sent | 7: one for each page, and one as a page was left |
| Reports read | 7 |
| Times the address changed with a page open | 4 |
| Reports sent while it did | 0 |
| A page opened from a link with a place and a time | Reported as the front page |
| Reports read as a page was left, with a place and a time in its address | 1 |
| Addresses in any report with a `?` or a `#` | None |
| Pieces of a place or a time anywhere in a report | None |
| Requests to any other host | None but Cloudflare's script |

So the About page's claim holds on the real site: the counter is told which page was opened, and nothing about the place, the time or the moves.

Three things were learned from the real host and fed back:

- **The host's tag asks for the opposite of the site's switch.** It carries `"spa": 2`, which tells the script to follow address changes. The site's setting wins, because the script reads the page's own options last. The rehearsal now uses the host's tag exactly as written, with only the token changed, and still passes with the switch and fails without it.
- **The host puts its tag where the rehearsal guessed**: last in the page, after the site's own script. That limit of the rehearsal is settled.
- **A report sent as a page is left could not be read off the wire.** The pass failed on it, as its rule says: an unread report is an unchecked one. Both the pass and the rehearsal now stop each report at the browser's door, where it can always be read. That also keeps the pass's own visits out of the visitor count.

The pass gained one check from the day: plain HTTP. On the site's own domain it must send the browser to HTTPS, and the pass failed on it until the switch was on.

### Decided on the way

- **Public before the expert read.** No geoscientist is on hand, so that review comes after launch. The methods page says under its title that it has not been reviewed by one.
- **The Shoulds wait.** Every Must is built. The Shoulds not yet built come after launch: speed and distance for a pin, the sea floor by age, cross-section cards, why cards, more pins, narration, a postcard for each link, and the two evidence layers.

### Still to do

- **A picture for replies.** A reply from the contact address shows the picture of the Google account behind it, which belongs to another site. To settle before the first reply.
- **Outside readers**, now after launch: a newcomer on a phone, a reader of the future view, and an expert.
- **Real devices.** The 3-second target and the frame rate are still to be measured on real phones.
