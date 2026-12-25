# Phase 3 report: the futures

Status on 25 December 2026: four parts built, which is everything the spec places in Phase 3. The four scenarios' motion is read from the published files, stored for the site and checked. The future shows on the site: the timeline forks, the globe draws a scenario as a sketch, and a pin follows its block. Each scenario has a card, and the plates view draws the scenarios' sketched ridges and trenches. The phase's gate, test readers describing the future as scenarios and not a forecast, is still open.

Phase 3 began while the Phase 1 gate was still open; that gate needs a newcomer on a real phone.

## Part 1: the scenarios as data

### What was built

| Piece | What it does |
| --- | --- |
| `pipeline/future.py` | Reads the four scenarios' rotation files and stores, for each of ten blocks, where it is 25 and 50 million years ahead and then every 50. Also stores which block each spot of today's globe rides |
| `site/src/geo/future.js` | The site's reader: where a scenario puts a place, any number of million years ahead |
| A drawing test | The four scenarios on one sheet, in the kind of sketch the future view could use. `phase3/sheet.py` |

The data is Davies, Green & Duarte (2018), [Mendeley Data 342zcbtvw9](https://data.mendeley.com/datasets/342zcbtvw9/1), CC BY-NC 3.0. The bundle's `future.json` is 53 KB and carries that credit inside it. The site does not load it yet.

### A correction to Phase 0

Phase 0 reported that the scenarios agree to 25 million years ahead except for Australia and East Africa, by up to 1,070 km. That came from 20 test places, and none of them was in Antarctica. Measured block by block:

| Block | Novopangaea, from the other three, at +25 Myr | The other three, from each other |
| --- | --- | --- |
| North America, South America, Greenland, Western Eurasia, Eastern Eurasia, Africa | 0 km | 0 km |
| Somalia and Madagascar | 29 to 34 km | 0 km |
| Australia | 1,082 km | 0 km |
| East Antarctica | 1,573 km | 0 km |
| West Antarctica | 1,581 km | 12 km |

So three scenarios share one path to the fork, and Novopangaea alone has already left it, for Australia and Antarctica. At +10 Myr the same three blocks are 431, 629 and 633 km off.

### The decision

Decided on 25 December 2026: **each scenario is drawn as published.** The shared track is what three scenarios share, and Novopangaea, when chosen, moves Australia and Antarctica its own way from today. The other choice was to hold all four together to the fork and ease Novopangaea onto its published path over the next 25 million years. That would have put three continents where no published scenario has them.

### What was measured

| Measure | Result |
| --- | --- |
| The bundle, read as the site reads it, against the files read by pyGPlates | Within 0.008 km, for 25 places at 10 times ahead in each scenario |
| Where the scenarios end | Novopangaea and Amasia at +200 Myr; Pangaea Ultima and Aurica at +250 Myr |
| Stored positions | +25, +50, then every 50. Pangaea Ultima has two more, at +75 and +85 |
| Miami to Dakar, 6,600 km today | Novopangaea: 11,626 km from +100 on. Pangaea Ultima: closest at +150, 3,866 km. Amasia: 6,102 km at +200. Aurica: 870 km at +250 |
| San Antonio's latitude, 29° north today | Novopangaea 14° at +200. Amasia 48° at +200. Aurica 13° at +250. Pangaea Ultima 3° at +250 |

Florida meets West Africa only in Aurica, and only after +200 Myr. That agrees with Phase 0.

A first run of the check reported 6.5 km, not 0.008. The difference was in the measuring: an arc cosine turns a rounding error of one part in a million into several kilometers when two points nearly coincide. Distances are now measured by the cross product as well, in the pipeline and in the site's own `kmBetween`.

`npm test` runs 60 tests. Six are new: one for measuring a hair's distance, one that holds the pipeline's results, and four that read the bundle and are skipped on GitHub.

### Which places ride a block

The scenarios move ten outlines of continental crust. A place rides a block if it lies inside one or within 300 km of one, because the outlines are coarse and a coastal city can fall just outside.

- Riding a block: Tokyo, Manila, Jakarta and Colombo with Eastern Eurasia; Havana with North America; London with Western Eurasia; Port Moresby with Australia.
- Riding nothing: Honolulu, Reykjavik, Auckland, Suva. The scenarios do not say where these go, and the site will say so when such a place is pinned.

### The drawing test

![The four scenarios at four moments each, drawn as flat paper land with pencil hatching on a plain sea](img/four-futures-test.webp)

Each globe faces the land. The dots are Miami and Dakar. Three things it showed:

- **The sketch can be drawn pixel by pixel.** Each pixel is turned back to today once per block and asked which block that spot rides. No new mesh is needed, and the site's shader can work the same way.
- **The blocks overlap.** They are rigid, and where the scenarios bring them together they run into each other. The test crosses the hatching there. The future view needs a rule for it.
- **A fixed view misses the story.** With the globe held on the Atlantic, Novopangaea and Aurica gather on the far side and the picture is an empty sea. The future view should help the visitor face the land.

### What it cannot show

- **Anything between the blocks.** No sea floor, no boundaries that move, no shorelines. The files hold schematic ridges and trenches for each time slice; those are for a later part.
- **Deformation.** A continent keeps today's shape for 250 million years.
- **Motion finer than the stored positions.** Between two of them a block turns steadily.

### Not done in this part

- The timeline's future and its fork, the scenario picker and the future view on the globe. Built in Part 2.
- Scenario cards.
- Pins that follow a place into the future, and the link that restores a scenario. Built in Part 2.

## Part 2: the future on the site

![Three phone views of the future: the fork with no scenario picked, Miami in Aurica 250 million years ahead, and San Antonio in Amasia 200 million years ahead](img/future-view.webp)

The fork before a pick; Miami beside West Africa in Aurica, 250 million years ahead; San Antonio in Amasia, 200 million years ahead. From a headless browser at phone size.

### What was built

- **The timeline runs on past today.** The past keeps about four fifths of the bar. The rest is the future: one line from today to the fork, 25 million years ahead, then a branch for each scenario, each as long as its scenario runs (two end 200 million years ahead, two 250). The picked branch is drawn in ink and the handle rides it.
- **The visitor picks, at the fork, every time.** A run from today stops at the fork, where four buttons under the timeline name the scenarios. A tap on one sets time running along that branch. On a later run the fork stops time again, with the last pick marked: a tap on it, or the play button, goes on with it, and a tap on another changes the pick. The site has no default scenario: a default would be a ranking.
- **The step to the fork is slowed.** At the normal pace 25 million years would pass in under a second, and the change from model to sketch with it. A run from today to the fork takes two and a half seconds at the least.
- **Before a pick, the shared path.** To the fork the globe moves the blocks the way three scenarios do. The site uses Pangaea Ultima's numbers for it; Aurica's and Amasia's put no ground more than 12.5 km from there, and a test holds that.
- **The globe becomes a sketch.** Just past today the relief model gives way, over three million years, to a pencil drawing on paper: today's land carried on the ten blocks, a pencil coast, light hatching, today's borders, a plain sea and a pencil ring round the ball.
- **A pin follows its block.** Its path through the scenario is a thin dashed pencil line, and the readout says where the place would sit: "250 million years ahead, in the Aurica scenario, Miami would sit about 8° north of the equator, in the tropics." A place no block carries says so.
- **A tap ahead of today** finds the block under the finger, turns it back to today and pins that place.
- **The link** keeps the time and the scenario: `#t=-150&s=aurica`.
- **Next steps on the card:** "Into the future" at today, "Go further ahead" and "Back to today" ahead of it.
- **Sources.** The scenarios have their entry on the Sources sheet and six notes under "What to keep in mind". Ahead of today the credit line under the page names the scenarios' authors.

### How the sketch is drawn

As the drawing test proposed, with no new mesh. For every pixel of the globe the shader asks each of the ten blocks "is your ground here?": it turns the pixel back by that block's rotation and looks up a small picture of the block (720 by 360, one per block, built on the device from the bundle's grid). Where the answer is yes it reads today's coast and borders at that spot from the same picture of distances the past uses for its outlines.

- **Most blocks are dropped early.** Each block has a circle that holds all its ground. A pixel outside it costs one multiplication, no lookup. A circle covers 12% of the globe on average, so a pixel is looked up in 1.2 of the ten blocks on average.
- **Strokes belong to the block.** Each block's hatching is fixed to it and turns with it, so a continent that has swung round shows it. The strokes keep about the same spacing on the screen at any zoom: a finer set comes in between them as the globe is enlarged.
- **Overlaps are drawn, not hidden.** Where two blocks answer yes the paper is a shade darker, both sets of strokes show, crossed, and both coasts are drawn. Miami, 250 million years ahead in Aurica, is drawn inside West Africa: that is what the published blocks do.
- **A lighter line marks a cut.** Where a block ends on land, such as between the two halves of Eurasia, it was cut from its neighbor.

A first version gave the strokes a waver by formula. It read as wood grain, not as a hand, and was taken out.

### Three things the drawing test asked for

| Finding in Part 1 | What Part 2 does |
| --- | --- |
| The blocks overlap | Crossed strokes, darker paper and both coasts, and a note on the Sources sheet |
| A fixed view misses the story | With a pin, the globe follows the pin. With none, a run ahead of today comes round, slowly, to where it will see the most land when the run ends, once the land has drifted out of sight. A "Face the land" control does the same at any time, and turns ink while the land is out of sight |
| Some places ride no block | The sketch leaves them out. A pin there reads "The scenarios do not say where Honolulu goes." |

"Out of sight" is measured roughly, from ten points: each block counts by its area and by how squarely its middle faces the viewer. From over the Americas, where the site opens, the measure is 0.19 today and 0.07 at the end of Novopangaea; the globe comes round below 0.12.

### A change of scenario

Picking another scenario at the same moment does not jump. Each block glides, over 0.45 seconds, from where one scenario has it to where the other does, so the eye can follow which continent went where. With reduced motion set it is a cut. If the new scenario ends sooner than the time shown, time comes back to its end.

### A change after the first look

At first the fork stopped time only until a scenario had been picked. After that a run from today went straight past it, and the four buttons, which show only ahead of today, could be reached only while time was already moving. Chris found picking a second scenario awkward on his phone for that reason. Now every run from today stops at the fork. Checked in a headless browser at phone size: a run with nothing picked, with a pick kept by a tap or by the play button, with the pick changed at the fork, and with a pick made on the way to the fork, which does not stop there to ask again.

### Words

- Time ahead reads "150 million years ahead", beside "150 million years ago". "In 150 million years" and "from now" were tried first; both took a third line on a phone.
- Every sentence about a place ahead of today says "would sit", names the scenario, and ends "A published scenario, not a forecast."
- Beside the time, where the past names the geologic period, the future names the scenario, and its note restates the authors' own summary in two sentences with a link to it. Before a pick it reads "Before the fork".

### What was checked

| Check | Result |
| --- | --- |
| The page's scenario names and lengths against the bundle's | the same |
| The shared path: Pangaea Ultima against Aurica and Amasia, all ground, every 5 million years to the fork | within 12.5 km |
| A spot of the future globe, turned back, is its own place today | within 1 km (Miami and Dakar in Aurica, 250 million years ahead) |
| Each block's picture against the grid | at least 99.97% of a block's cells full, and at most 0.13% as many beyond it; the difference is the softened edge |
| Each block's circle | holds every cell of the block |
| The best view of the land at each scenario's end | measures 0.44 to 0.62, and no other view tried measures more |
| Links | a time ahead keeps its scenario; without one it stops at the fork; past a scenario's end it stops at the end |
| `npm test` | 69 tests, 18 of which read the bundle |

Looked at in a headless browser at phone and desktop sizes: the fork with no pick, each scenario at its end, a pin placed by link and by tap, the first three million years, a change of scenario, the zoomed-in sketch, and today and the past unchanged.

### Sizes

Nothing new in the first view's data: `future.json`, 53 KB, is fetched once the first picture is up, or first if the link is to a time ahead. The site's script grew from 161.6 to 167.6 KB compressed. The ten block pictures are built on the device, 2.6 MB of graphics memory.

### Not checked

- **Speed on a real phone.** The sketch asks ten blocks about every pixel. The early drop keeps the lookups to about one a pixel, but it has only run in a headless browser here. If frames run slow the site already halves its resolution.
- **Safari.**
- **The gate.** Nobody outside the project has yet said in their own words what the future view shows.

### Known limits

- Hawaii, Iceland, New Zealand and other land more than 300 km from a continent's edge is not drawn ahead of today, because no block carries it.
- The plates view is switched off ahead of today: the scenarios have no moving boundaries. Their schematic ridges and trenches are for Part 3.
- A place's history of land and sea stops at today, as the spec decided: the scenarios hold no shorelines.
- A cut line shows between two blocks even while they are still together, so Eurasia has a pencil line through it from the first million years.

### Still to build in Phase 3

- Scenario cards: the assumption, the reference, and what would have to happen. Built in Part 3.
- The scenarios' schematic ridges and trenches, drawn as sketches that change by time slice.

## Part 3: the scenario cards

### What was built

A sheet called "Four futures", like the Sources sheet: one page to scroll, with a card for each scenario.

- **At the top**, why there are four and who rebuilt them, in two short paragraphs, then the four at a glance by the one thing that tells them apart: the Pacific closes, the Atlantic closes, both close, neither closes. Each line goes to its card.
- **Each card** says what the scenario assumes, what would have to happen, in three steps with the paper's dates, where it ends, and where it comes from. A button puts that scenario on the globe.
- **At the foot**, how the four were made and what that means for reading them, and two links: the paper and its authors' summary.

It opens from "More", beside the scenario's name, at that scenario's card, and from "About the scenarios", beside the playback speed, at the top. Both show only ahead of today.

Reading about a scenario is not picking it. Opening or scrolling the sheet changes nothing on the globe; only a card's button does. From short of the fork that button runs time to the scenario's end without a stop at the fork, since the pick has just been made by name. Past the fork it changes the scenario where time stands.

### Where the words come from

| Source | Read | Used for |
| --- | --- | --- |
| Davies, Green and Duarte, 2018, *Global and Planetary Change* 169, 133-144, [doi:10.1016/j.gloplacha.2018.07.015](https://doi.org/10.1016/j.gloplacha.2018.07.015) | The accepted manuscript, from Bangor University's repository | Which oceans close, the dated steps, when each scenario ends, whom the paper credits for each, how the four were built, and their limits |
| The same authors' [summary for general readers](https://www.weforum.org/stories/2018/12/what-planet-earth-might-look-like-when-the-next-supercontinent-forms-four-scenarios/) | In full | Each assumption in plain words, the order of the collisions, and the authors' view that Novopangaea is the most likely |
| Mitchell, Kilian and Evans, 2012, *Nature* 482, 208-211; Duarte, Schellart and Rosas, 2018, *Geological Magazine* 155, 45-58 | Title, journal and DOI confirmed; the papers themselves were not read | The link on the Amasia and Aurica cards |

Every date on a card is the paper's. The paper spells two of the names Pangea Ultima and Novopangea; the site keeps the spelling it uses for Pangaea everywhere else.

### One place the paper and its files differ

The paper says all four scenarios keep today's drift for the first 25 million years. Part 1 found that in the published files Novopangaea already moves Australia and Antarctica its own way by then. The sheet says both: what the paper says, and what the files hold.

### What was checked

- A test holds the cards to their rules: one card per scenario the site names; each ends when its data does (200 or 250 million years ahead); no card says "will"; every step after the first says "would"; no abbreviated time; the line that tells the four apart differs for each; only Novopangaea carries its authors' view.
- In a headless browser, at phone and desktop sizes: the sheet opens at the top and at a card; a line at the top goes to its card; a card's button from the fork runs to the scenario's end, 250 million years ahead for Aurica, and past the fork changes the scenario where time stands; Escape and Close shut it.
- `npm test`: 70 tests.

### Not checked

- **A geoscientist's reading.** The cards restate the authors' own words as carefully as I could, but nobody qualified has read them. The spec asks for that before launch.
- **The two original papers.** The cards say only what the 2018 paper says about them.

## Changes to the place card and to runs, after a look at the preview

Four things Chris noticed on his phone. Three are about the past as much as the future. All went in with Part 3.

- **"Into the past" at today.** The card's button for going back read "Go further back" even at today, where nothing has been gone back to. It now reads "Into the past" at today and "Go further back" once time is in the past, as "Into the future" and "Go further ahead" do the other way.
- **Every run back from today rests at Pangaea.** A new pin's first run stopped 250 million years ago, but the play button, pressed later at today, ran straight to the oldest age. Now any run that comes to 250 million years ago from today's side stops there, from the play button or the card, and the next one goes on. It is the same rule the fork follows ahead of today. With no pin on the globe a notice says why time stopped: "Most of the world's land is one continent here: Pangaea. Play on to go further back."
- **A tap drops a pin and nothing more.** A tap on the globe used to set off the run back at once, as a place picked by name does. But a tap is often a way of looking for a place, or of finding a city one has heard of, and a run set off by every tap got in the way. Now a tap drops the pin, time stays where it is and the globe does not turn; the card offers "Into the past" and "Into the future". A place picked by name, or by the device's location, still gets the first run at once: that is a choice, not a search.

- **The notice at the fork stays.** It went after four seconds like any other notice, leaving nothing on the page to say why time had stopped. It now stays while time rests at the fork, a little higher so it does not cover the controls at the foot of the globe, and goes when a scenario is picked, time moves, or it is tapped. It was shortened to fit one line on a phone: "Four scenarios part here. Pick one to go on."

The spec's account of the first 30 seconds was changed to match the second and third.

Checked in a headless browser at phone size: the play button from today with and without a pin, from 100 and from 250 million years ago; the card's two buttons; two taps in a row at today and one in the past; and a place picked by name at today, which still runs.

## Part 4: the scenarios' sketched boundaries

![The plates view ahead of today on a phone: Novopangaea 200 million years ahead, facing the land and turned away from it](img/plates-view-ahead.webp)

Novopangaea, 200 million years ahead, with the plates view on: facing the land, and turned away from it, where "Face the land" stands out. From a headless browser at phone size.

### What the files hold

Beside each scenario's rotations are two files of lines: mid-ocean ridges and subduction zones. They are not moving boundaries.

- **Each line stands for a stretch of time**: 25 million years for most of Pangaea Ultima's lines, and 25 or 50 in the other three, starting with today's ridges and trenches for the first 25.
- **A line does not move.** Each carries a plate number the rotation file does not hold, so within its stretch it stays where it was drawn. pyGPlates moves the first point of none of the 462. The paper says the same: the ridges and subduction zones are schematic and are not animated.
- **No trench has a side.** None of the 296 subduction zones says which plate sinks.

### What was built

- **`pipeline/future_lines.py`** stores the lines: 462 in all, thinned from 15,274 points to 7,438 and kept to a tenth of a degree. No published point is more than 19 km from its stored line.
- **The plates view works ahead of today.** Its switch keeps its corner when time crosses today, and the view carries across. Ahead of today it draws the lines of the stretch the shown time falls in: a ridge as a double line, a trench as a single line with no teeth. One set gives way to the next over three million years, not in one frame.
- **The sketch steps back under them.** With the view on, the sketch's own coasts, borders and hatching are drawn at two fifths strength, so an ink boundary cannot be taken for a pencil coast. The past does the same with its terrain.
- **A key of its own:** Ridge, Trench, and "Sketched for each stretch of time".
- **"Face the land" moved** from the corner of the globe to the links under the timeline, beside "About the scenarios". Ahead of today every corner of the globe is now taken: the plates switch, the two poles and the two controls at its foot.

There are no plates to tint ahead of today and no streaks of motion: the files hold lines, not plates.

### What it looks like, and what that means

A line is right for the start of its stretch. The continents go on moving under it, so late in a stretch a trench can sit some way off the coast it belongs to, and then the next sketch puts it back. That is what the published files do, and the Sources sheet says so.

### What was checked

| Check | Result |
| --- | --- |
| Stored lines against the published ones, every published point | within 18.9 km |
| The lines the site shows at each moment, every 5 million years in each scenario, against the files' own stretches | the same count of ridges and trenches at every one |
| Every scenario has a sketch at every moment to its end | yes |
| A line read back across the date line | exact |
| `npm test` | 72 tests, 19 of which read the bundle |

Looked at in a headless browser at phone and desktop sizes: three scenarios with the view on, the view carried from the future back into the past, and the land control standing out when the globe is turned away.

### Sizes

`future-lines.json` is 160 KB, 22 KB compressed, and is fetched only when the plates view is first opened ahead of today. Nothing is added to the first view.

### Not checked

- A real phone, and Safari.
- Whether a reader takes the single line for a trench without the key. The past's trenches have teeth and these cannot.

### Not built

- Streaks of motion ahead of today. The ten blocks' paths could be drawn the way plates' paths are in the past; the spec does not ask for it.
