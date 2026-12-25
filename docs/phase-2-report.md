# Phase 2 report

Status on 24 December 2026: the seam gate is recorded as met, with one miss listed. Five parts are built: a pin's history of land, sea and ice; the same history drawn on the globe; today's coastlines and borders over it; the plates view; and a sea floor whose shapes show through the water. That is everything the spec places in Phase 2. The seam test meets its rule at 108 of the 109 map ages and misses by one point at the other. Chris has watched the globe play on a phone and on a computer and found it good on both, which is the part of the gate a headless browser could not judge. Chris has looked at the plates view in the preview and found it good. The repainted sea floor has not been looked at on a real device.

Phase 2 began while Phase 1's gate was still open. That gate needs a newcomer on a real phone and the no-logo test, and it stays open.

## Part 1: a pin's history of land, sea and ice

### What was built

| Piece | What it does |
| --- | --- |
| Sea strip | With a pin placed, a band under the timeline shows that place as land, near the shoreline, shallow sea, deep ocean or ice sheet, from 540 million years ago to today. Stretches with no record are hatched |
| Readout | The sentence under the globe says what the place was at the time shown: "It lay under a shallow sea." |
| Summary | At today the card gives one line on the whole record: how long under the sea, how long near the shoreline, and when it was last under water |
| Timeline tag | The tag that names the period under a pointer or finger also says what the pinned place was then |
| Key | A row under the strip names the tints, and lists only what this place has been. On a very short phone it is dropped, and the sentence and tag carry the meaning |
| Sources | The Sources sheet gains a "Sea history" entry and two notes on what the history cannot say |

### How it is made

`pipeline/sea.py` takes a half-degree grid of present-day places, 259,200 of them. It moves each one back with the PALEOMAP plate model, the model the PaleoDEMs were drawn with, and reads each of the 109 maps at that spot. The rules are the ones Phase 0 settled:

- Land is above sea level. Shallow sea reaches down to 1,000 m. Deep ocean is below that.
- "Near the shoreline" means the 1° box around the spot holds both land and sea.
- "No record" means the PALEOMAP model has no outline or no rotation for that place at that age.

The site looks up the grid cell a pin sits in today. Because the answer is stored against today's position, it does not depend on the model that moves the globe.

### What was measured

| Measure | Result |
| --- | --- |
| Time to build | 65 seconds, with the ice reading |
| File size | 889 KB as sent, 28 MB unpacked. The pipeline packs it and the site unpacks it, so the size on the wire does not depend on the host |
| When it loads | With the first pin, not with the first view. The first view stays at 1.75 MB of its 2.5 MB budget |
| Grid cell against exact spot, 400 cities | 96.3% of 38,566 readings the same. Land and sea swapped in 0.02%. The rest differ by one step, to or from "near the shoreline" |
| Against Phase 0's 20 cities | 95.4% of 2,123 readings the same, for the same reason. Another 57 now read as ice, which Phase 0 could not see, and are left out |
| San Antonio | Under the sea for about 200 of the last 540 million years, near the shoreline for about 120 more, last under the sea about 80 million years ago. Phase 0 read 36% under the sea, which is 194 million years |
| Known events | San Antonio under a shallow sea from 85 to 100 million years ago, Denver at 80, Lhasa at 100. All three are tests |
| Places with a record at each age | 99.7% today, about 40% from 100 million years ago back. Most of today's sea floor has no older record |

`npm test` now runs 39 tests. Two of the new ones read the data bundle, so they are skipped on GitHub, like the two that compare against pyGPlates.

### What it cannot say

- **A town near an old shoreline.** The maps hold about 100 km of detail, so the answer is sound for a region.
- **Short floodings.** The maps are 5 million years apart.
- **Before 540 million years ago.** There are no maps.
- **Mountain glaciers and small ice caps.** The ice reading is for ice sheets only. See the next section.
- **Exactly the globe's picture.** The strip is read at the pin's own spot on the 6 arc-minute maps. The globe's picture (Part 2) is coarser, so right at an old shoreline the two can differ.

### Ice sheets

The PaleoDEMs hold height and depth and nothing about ice. Three sources were looked at on 24 December 2026:

| Source | Verdict |
| --- | --- |
| The PALEOMAP PaleoAtlas maps, in the same Zenodo record as the PaleoDEMs, CC BY 4.0 | Used. Same author, plate model, ages and license as the elevation maps. Valdes, Scotese and Lunt (2021) say these reconstructions carry an estimate of land ice area, and the painted maps are where it shows |
| Cao and others (2017), ice polygons from Golonka's maps | Not used. 24 maps from 402 to 2 million years ago, so no Late Ordovician ice and none today. Its ice spans (380–285, 81–58 and 37–2 million years ago) disagree with Scotese's, and its supplement states no data license |
| Valdes, Scotese and Lunt (2021), climate-model inputs | Not used. The same Scotese estimate on a grid of about 300 km, with no terms of use on the download page |

The atlas maps are pictures, so `pipeline/ice.py` reads the ice off them by color. White on those maps is not only ice: the atlas's guide says the highest peaks are white, and the youngest maps paint Arctic sea ice. A spot counts as ice only if it is:

1. white or shaded gray on the map;
2. not over deep ocean in the PaleoDEM of the same age. The bed may be down to 1,000 m below sea level, because half of Antarctica's is;
3. part of a white area that reaches within 15° of a pole;
4. part of a white area that covers at least 0.2% of the globe and is white nearly throughout.

In the north over the last 15 million years, where sea ice is painted, the ground must also be above sea level and wider than 3°.

The depth test is made on the PaleoDEM's own grid points, so no ice is ever read over deep ocean; the pipeline stops if that fails.

Every age with ice was checked by eye against the map it was read from. Three false readings turned up and each set a rule:

- **Half of Antarctica was missing.** The first rule asked for land above sea level, and the PaleoDEM gives Antarctica's bed, not its ice surface. That set rule 2.
- **North-east Siberia read as ice today.** The present-day map washes white over the Arctic coasts. That set the stricter northern rule.
- **A mountain range read as ice at 300 and 290 million years ago.** Its white crest reaches 71° north. That set the 15° in rule 3.

What the reading gives:

| Span | Ice |
| --- | --- |
| 465 million years ago | A polar cap with a tongue up a mountain range, 1.4% of the globe. The atlas paints it on its 461 map and not on its 460 map, so the reading at 460 is no ice |
| 455 to 440 million years ago | Up to 10% of the globe at 450, over what is now North and West Africa and South America |
| 365 to 350 million years ago | A small polar cap, up to 1.4% |
| 335 to 290 million years ago | Up to 11% at 295, over southern Africa, India, Australia, South America and Antarctica |
| 45 million years ago to today | Antarctica, growing from 0.7% to 3.1%, and Greenland in the last 5 million years |

29 of the 109 ages have ice. 27 ages have no atlas map and borrow the nearest; of the icy ones that is 5, 325, 335, 355, 365, 455 and 465.

Known places are tests: the South Pole, Vostok and Greenland's summit read as ice today; Cape Town, Johannesburg, Adelaide, Nagpur and São Paulo at 300 million years ago; Tamanrasset, Niamey and Lagos at 445. Lhasa, Tiksi, Murmansk, Reykjavik, Chicago and San Antonio never do.

What it cannot say:

- **It is one author's estimate,** read from a painting. It is not a measured ice margin.
- **Mountain glaciers and small ice caps are left out** by rules 3 and 4.
- **Floating sea ice is not counted.** The atlas paints Arctic sea ice on its youngest maps and the rules drop it, so the North Pole today reads as deep ocean. The Sources sheet says so.
- **Short ice ages can be missed or stretched.** The peak of the Late Ordovician ice age is usually put at a million years or two, and here it fills four ages, 455 to 440. A reading holds for the whole gap between maps.
- **The ice ages of the last 2.6 million years are too short for the maps.** The atlas has a map of the Last Glacial Maximum, and it is left out, because it shows one moment and not a stage.

### Choices made while building

1. **The sea state goes in the main sentence, as its own short sentence.** It is the answer to the question that started the project, so it sits in the larger type.
2. **The summary shows at today.** It does not change with time, and at today the card had only a prompt to move the timeline.
3. **A grid for the whole globe, not a file per place.** Part 2 needs the same grid to draw shorelines, so one file serves both.
4. **Half a degree.** Finer cells would not add detail the maps do not have.
5. **The site holds the grid unpacked, 28 MB.** That is acceptable on current phones. Part 2 adds 25 MB of pictures; see there.
6. **Phone layout.** The strip and its key cost height on a phone, so the two keys were tightened, the playback speed moved onto the certainty key's row, and the credit line was shortened. On phones under 780 px tall the credit line is dropped; the Sources sheet still holds it.

## Part 2: the globe drawn as it was

### What was built

| Piece | What it does |
| --- | --- |
| Old shores on the globe | Back to 540 million years ago the globe draws land, shallow sea, deep ocean and ice sheets as the maps of each age have them. San Antonio sits in the seaway that split North America at 95 million years ago; Cape Town sits under the Gondwana ice sheet at 300 |
| Shores that move | For a moment between two maps the heights of both are blended and the shore is drawn where the blend crosses sea level, so a shoreline slides instead of fading from one map to the next |
| Shores that ride | The picture is carried on the globe's own plates, so a pin stays on its own ground and the strip, the sentence and the globe agree |
| No cracks | Bare slivers between plates are filled from the same maps |
| Arrival | The pictures load after the first view, the sheet for the age on screen first, and fade in over half a second. Until then the globe shows what it showed in Phase 1 |

### How it is made

1. **Each map is brought back to today** (`pipeline/paleo.py`). The maps were drawn with the PALEOMAP plate model, not the Cao model that moves the globe, and Phase 0 found the two put the same spot hundreds of kilometers apart before 100 million years ago. So every pixel of a present-day picture, 512 by 256, is moved back with the PALEOMAP model and the map's height is read there. The result is one picture per map age that says how high or deep each piece of today's ground was then.
2. **The globe carries that picture on its plates.** It is looked up from where each piece of crust sits today, exactly as the present-day relief is, so shores cannot drift off the plates that carry them.
3. **Readings are continued across the edge of a continent.** The two models end a continent in different places: Cao's crust runs to the foot of the continental slope, PALEOMAP stops nearer the shore. Left alone, that strip showed today's sea along every old suture, a blue line through the middle of Pangaea. A spot with no reading takes the nearest reading within 400 km, measured on the sphere.
4. **Where the maps say nothing, today's surface stays.** A second, half-size picture per age marks where the maps are used and where ice lay. Elsewhere, such as the old Pacific floor, the globe keeps the present-day relief carried back.
5. **Cracks are filled** (`pipeline/base.py`). Each bare spot within 300 km of crust borrows that crust's frame and reads the old map as if it rode on the same plate. The fill holds for 100 km and gives way to the plain deep sea by 300 km. It is one small picture per age, 256 by 128, in the globe's own frame.
6. **The site tints and shades in the graphics chip.** Heights are stored in one byte, fine near sea level and coarse far from it. The shader reads the two ages either side of the moment on screen, blends them, tints by height with the same colors as the painted relief, and shades the slopes. Today itself is still the painted relief, which is sharper; the old heights take over within the first 3 million years.

### The seam test

The gate reads "coastlines and motion show no seams". `pipeline/base.py` measures it at every map age on a half-degree grid of the globe. It measures what ships: the plates' pictures are read back from the packed sheets, and the fill is packed, saved and read back before it is measured. Results are in `pipeline/results/seams.json`.

| Measure | Result |
| --- | --- |
| Shore that runs exactly where two plates meet, land on one and sea on the other, as a share of all drawn shore | Today 10.3%, which is the floor: some straits and island arcs do sit on plate boundaries. Across the past: median 10.1%, worst 16.3% at 250 million years ago |
| Land drawn against land in the source map | Median 99%. Never under 93% or over 106% |
| Shore the plates alone would show at cracks and cut edges, before the fill | Median 29% of their shore, worst 49%. The fill closes it |
| Coastline length drawn against the map's | Today 0.85, because the site's picture is smoother than the map. Across the past: median 1.06, worst 1.50 at 340 million years ago |
| Drawn shore that lies off the plates, in the fill | Median 28% |

**The rule,** set before the shipped pictures were measured: at every age, no more than 5 points above today's share of shore on plate boundaries, and land within 10% of the map's.

**The result:** 108 of 109 ages meet it. 250 million years ago is 6.0 points above today, one point past the rule. The land rule holds at every age. The rule has not been loosened to fit. Leaving out the rows within 5° of the poles, where a half-degree cell is a few kilometers wide, brings 250 million years ago to 4.9 points, which is too close to call a pass.

**What is at 250 million years ago.** Pangaea is breaking at its eastern edge into small blocks, each a plate of its own with narrow seas between, so more real shore sits on plate edges than at any other age. One stretch is a true disagreement: a seaway whose shore follows a plate boundary for about 8°, where one plate has a reading of shallow sea and its neighbor a continued reading of land. On the globe it reads as a coastline.

**By eye:** 19 globes at 15 ages from 2 to 545 million years ago, three of them at moments between maps. No crack or cut shore was seen, at 250 million years ago included. Before the fill and the continuation, the same views showed dark lines through Pangaea and through both ice sheets.

**What the numbers also say.** About 28% of the drawn shoreline lies off the plates, drawn by the fill. Where the Cao model leaves a gap wider than the fill between two blocks that the old map draws as one land, the globe shows a strait that is not in the map. That is the two models disagreeing, shown plainly, not a seam; but it is a difference from the source and the Sources sheet says so.

### What it cannot show

- **Fine detail.** The maps hold about 100 km of detail and the picture is 0.7° a pixel, so the past is softer than today's relief.
- **What happened between two maps.** The blend is smooth by construction. Real shorelines moved in fits.
- **Vanished ocean floor.** The spec called for an estimate from the old maps, drawn smoother. That was tried and dropped: far from any plate a borrowed frame is meaningless, and open ocean was being read off continents. The vanished floor stays one plain tone, as in Phase 1. The spec is changed to match.
- **Crust the maps say nothing about.** It keeps today's surface, in today's sharper style. At 300 million years ago the tip of South America is drawn that way beside the ice sheet.
- **Wide gaps.** See the last paragraph of the seam test.
- **Overlaps.** Where two plates overlap, the one drawn last shows. The grid cannot measure overlap finer than the reach it uses to decide cover, so no figure is given.
- **Before 540 million years ago.** There are no maps. The globe still turns to flat tones, with today's outlines on the blocks.
- **Ice between maps.** An ice sheet fades in or out whole across the 5 million years between two maps.

### Choices made while building

1. **Heights, not colors.** A stack of colored pictures would have cross-faded. Heights let the shoreline move, cost one byte a pixel instead of three, and reuse the relief's tints.
2. **Packing.** Lossy WebP at quality 90, four sheets. Near sea level the typical error is 15 m, and 0.16% of pixels land on the wrong side of it. Lossless came to about 2.7 times the size.
3. **The fill carries no relief shading.** It is in the globe's frame and rides nothing. A shaded ridge that stood still while plates moved past would look like a fault.
4. **Shading near the poles of the picture.** A pixel there covers a sliver of ground, and the shading picked out ripples. The pipeline smooths those rows east to west and the shader widens its step to span the same ground at any latitude.
5. **Overlapping plates in the test.** The test first took the nearest crust as the plate on top and reported seams that were its own hatching. It now takes the plate the site draws last.
6. **Blending in meters.** Heights are stored on a square-root scale. The shader turns each age's byte into meters and blends the meters, so a shore crosses a spot when the blended height does. A first version blended the stored bytes. For a spot going from +105 m to −900 m, that put the shore's crossing a quarter of the way from one map to the next, where the meters put it a tenth of the way.
7. **An age with no reading does not pull the blend.** Where the maps have a reading at one age and none at the next, the picture stores a placeholder depth for the second. Blending toward it drew a sea that was never mapped. The height now comes from the age that has a reading, and the old-map picture fades toward today's surface across the gap.
8. **The test measures what ships.** A first version measured the pictures before packing and the fill before shrinking. Measured as shipped, the worst age went from 14.2% to 16.3%, which is how the miss at 250 million years ago came to light.

### What was measured

| Measure | Result |
| --- | --- |
| First view | 1.75 MB of a 2.5 MB budget, unchanged but for 4 KB of code |
| Loaded after the first view | 1.86 MB in 8 files: heights 1.30 MB, fill 0.45 MB, fill ice 53 KB, known-and-ice 49 KB |
| Held in memory | 25 MB of pictures, and the same again on the graphics chip |
| Time to build | Pictures about 1.5 minutes, fill and seam test about 3 minutes, after a first run that places a million spots on both models' plates (about 8 minutes, kept between runs) |

With Part 2, `npm test` ran 44 tests; Part 3 brings it to 47. One new test holds the seam measurements from the committed results, the single miss included, so it runs on GitHub and fails if a second age slips or any age gets worse. One reads the bundle and is skipped there.

### Checked by a person

On 24 December 2026 Chris looked at the merged globe on his phone and on his computer and reported that it "looks really good both on my phone and computer". That stands in for the two checks a headless browser could not make, motion by eye and running on a real phone. It was one person on two devices; no frame rates were measured, and the browsers were not named.

## Part 3: today's coastlines and borders

### What was built

| Piece | What it does |
| --- | --- |
| Outlines | A thin line along today's coasts and country borders, carried on the plates, so a visitor can find Texas or Africa on a globe that shows ancient shores |
| When they show | Borders at every age. Today's coast only once the old shores take over from it, in the first 3 million years, because today its own shore is plain to see |
| Tone | Ink on light ground, paper on dark, at about half strength for coasts and less for borders |
| Turning them off | "Outlines: on" at the corner of the globe |

### How it is made

`pipeline/outlines.py` turns Natural Earth's 1:50 million countries into one picture, 2048 by 1024, that holds distances and no lines: for every spot of a present-day map, how far the nearest coast or border is, in kilometers, with a sign for which side the spot is on. The globe's shader draws a line where that distance is under about a pixel's width on the screen. So the outlines need no geometry of their own. They ride on the plates with the land, exist only where and when their crust does, and stay thin at any zoom.

The sign is what keeps a line whole. A distance without one cannot be smoothed between pixels across a line, and the line breaks into beads. A coast has two sides, land and sea. A border has none of its own, so each of the 1,616 pieces of land gets one of four colors, no two neighbors alike, and the two bits of the color become two fields; each of the 354 borders is the edge of at least one.

### What was measured

| Measure | Result |
| --- | --- |
| File | 162 KB, loaded after the first view |
| Held in memory | 8 MB |
| Packing error within 20 km of a line | At worst 5.5 km |
| Known places | Eight, in `pipeline/results/outlines.json` and held by `npm test`: Wichita, Alice Springs and the South Pole on land and far from a border; Geneva, El Paso and the 49th parallel on land and within 5 km of one; the mid Pacific and the North Pole at sea |

### What they cannot show

- **Fine coast.** Detail under about 20 km is smoothed away, so small islands and narrow straits are missing or rounded.
- **What was there.** The outlines show where today's ground is. A border across Pangaea is 250 million years early, and the Sources sheet says so.
- **Disputed lines.** Borders are as Natural Earth draws them.
- **Antarctica's ice shelves.** Natural Earth's land stops where the ice goes afloat, so the outline cuts in at the Ross and Ronne shelves.

### Choices made while building

1. **A picture, not line geometry.** Lines as geometry would each need a plate, a span of ages and cutting at every plate edge. Looked up from the present-day map by the shader that already draws the land, they need none of that.
2. **The control sits at the corner of the globe,** as on a map. On the row under the timeline it pushed the speed control onto a line of its own on a phone.
3. **Antarctica's outline circles the pole** and has no edge there, and other outlines cross the date line. Both are handled when the outlines are drawn flat.

### Not checked

- **Outlines and axis pins on a real device.** Both were looked at in a headless browser only.
- **Safari.** The pictures are stacked textures, which need WebGL 2. The site already required it.

## Part 4: the plates view

### What was built

| Piece | What it does |
| --- | --- |
| The switch | "Plates view", a paper button in the corner of the globe's stage. It turns dark while the view is on. |
| The terrain steps back | Land, sea and ice fade to a pale cast of themselves over a third of a second. The shading of the relief stays, so continents still read. |
| Each plate takes a tint | Seven light tints, shared out so that plates that touch differ. Outlines, latitude lines, the pin, its trail and its tags stay as they were. |
| Boundaries by kind | A double line for a ridge or rift, a line with teeth for a trench, the teeth pointing at the plate that rides over, and a single line for a fault or any other boundary. These are the symbols geologic maps use. |
| How sure | Boundaries are solid back to 180 million years ago, dashed to 540 and dotted before that, like the trail and the timeline. |
| Streaks | Each is the path a spot took over the 10 million years before the moment shown, faint where it was and strong where it is, with a dot on the end it has reached. The spots ride on their plates. |
| A key | Under the timeline while the view is on: ridge, trench, fault, and what a streak is. |
| Sources sheet | Three more plain statements: what the symbols and tints mean, why old boundaries are dashed, and what yardstick the streaks are measured against. |

The data arrives the first time the view is opened, not before.

### How it is made

The model describes each plate, at each moment, as a closed loop of boundary lines. pyGPlates works out which lines close which plate and where neighboring lines cut each other off. `pipeline/plates.py` asks it at every whole million years, 1,001 times, and stores the answer in a form the site can move smoothly in between.

- **Each line is stored once, on the body that carries it.** A trench or a fault moves with a plate. A ridge moves with neither of its plates: the model keeps it halfway between them. That halfway motion is still one rigid turn of the whole ridge, so each ridge gets a rotation history of its own, fitted here. The fit is exact: the worst ridge is off by 0.000 km.
- **Each stretch of a line that is a boundary is stored once too**, with the ages it lasts for, the two plates it parts, and where along the line it starts and ends as that changes.
- **A plate's outline is not stored.** The site chains the stretches that name the plate, end to end.
- **Rotations are added for what the site did not have**: 1,164 ridges, and 222 plates. Most of those are ocean plates whose crust has since sunk into the mantle, so the plate mesh never needed them.

The model changes its lines at whole ages, and a line listed from age A is meant to hold back to just after A - 1. A first version stored a list every 5 million years and used the younger list in between. Checked against pyGPlates between the stored ages, up to 42% of the boundary length was more than 25 km from where the model has it. Storing every whole age, and using the older list in between, removed that.

For the tints, the site draws each plate's outline, filled, into a flat picture of the globe, 1,024 by 512, whenever the age changes, and the shader lays it over the faded terrain. Boundaries and streaks are drawn on the overlay with the pin and its trail.

### What was measured

| Measure | Result |
| --- | --- |
| Plates at one age | 9 to 46 |
| Lines stored | 3,741, with 41,239 points |
| Stretches stored | 12,101, with 38,809 rows for their ends |
| Rotation rows added | 15,698 |
| Boundary length by kind, over all ages | Ridge 42%, trench 37%, fault 20%, other 2% |
| Size | `plates.bin` 914,866 bytes, `plates.json` 9,473. Loaded when the view is first opened. The first view is unchanged at 1.76 MB of its 2.5 MB budget |

Against pyGPlates, reading the bundle the way the site does, at 25 ages: 20 of them halfway between whole ages, where the site has to move things itself.

| Check | Result |
| --- | --- |
| Share of the model's boundary length within 25 km of where the site draws it | At least 97.3% at every age; 99.4% or more at 22 of the 25 |
| Share of what the site draws within 25 km of the model's boundary | At least 99.2% |
| Typical distance between the two | Under 1 km at every age |
| 1,500 spots on the globe, at 7 ages: on the same plate in both | At least 99.6% |

The lowest age is 2.5 million years ago, where the model swaps a few lines partway through a million years. The checks are in `pipeline/results/plates.json`, and a test holds them.

Tints: 1,204 pairs of plates touch at some age. With seven tints, 13 pairs share one, for 0.3% of the time plates spend touching.

`npm test` now runs 53 tests. Six are new: two for telling whether a spot lies inside an outline, one that holds the checks above, and three that read the bundle and are skipped on GitHub: stretches lie where the pipeline read them, spots land on the plates pyGPlates puts them on, and every plate has an outline and a streak of a believable length.

### What it cannot show

- **A streak is not a textbook plate speed.** The model measures motion against the Earth's spin axis, which is what magnetism in rocks records. Against the deep mantle, or by GPS today, the same plates move in other directions and at other speeds. In this model the Pacific plate has moved west over the last 10 million years; against the deep mantle it moves north-west. Africa, which the model ties to the magnetic record directly, turns 5.3° in the same 10 million years. The streaks agree with what the globe itself does when it plays, which is the one thing they can honestly claim. How plates move against each other does not depend on the yardstick.
- **A plate new to the model has a short streak.** Where a plate's rotations do not go back 10 million years, the streak stops where they stop.
- **Some plates stand still.** A few ocean plates of the oldest ages are fixed to the model's frame for part of their lives, and get no streak there.
- **Collision zones are not told apart.** The model's mountain belts, old terrane edges and unclassified lines are drawn as one kind, a single line. They are 2% of the boundary length.
- **Tints mean nothing.** They only tell neighbors apart.
- **Zoomed far in, a tint's edge is soft.** The picture of tints is 1,024 pixels round the globe, about 39 km a pixel. The boundary line over it is drawn sharp.
- **Nothing for the future.** The scenario files hold sketches, not moving boundaries; they are Phase 3.

### Choices made while building

1. **Lines move as the model moves them.** Storing pictures of the boundaries every few million years would have been simpler, and would have jumped: a fast plate moves 100 km or more in a million years. Each line riding its own body moves smoothly at any speed of play.
2. **Symbols by shape, not by color.** Geologic maps already have the symbols, they work without color, and color was needed for the plates themselves.
3. **Dashed and dotted, not fainter.** The spec said older boundaries would be drawn fainter. The site already has a line language for how sure a thing is, and using it here keeps one rule.
4. **Streaks ride on the plates.** Each plate carries its own spots, so a streak moves with its ground and vanishes at a trench.
5. **The streak's length is a time, not a scale.** "The last 10 million years" can be said in the key in five words, and a faster plate draws a longer streak by itself.
6. **The switch is a button, the other two are links.** The plates view changes the whole picture; outlines and latitude lines add a detail.

### Not checked

- A real phone or computer screen. All looks were in a headless browser at phone and desktop sizes, at today and at 95, 100, 300 and 700 million years ago.
- Speed on a phone. The work done each frame while time moves takes about 2 ms on the build machine, plus drawing the picture of tints, which was not timed.
- Safari.

### Not done

- The sea floor colored by age, and cards that open from a boundary. Both are Shoulds in the spec.
- Plate names.
- The view is not kept in the page address, so a shared link opens on the terrain.

## Part 5: the sea floor, seen through the water

### What was built

| Piece | What it does |
| --- | --- |
| Today's sea floor, repainted | Ridges, seamount chains, fracture zones and trenches now show at a glance. The sea keeps its colors and its overall tone |
| Surviving floor keeps its shapes | Back in time, sea floor that still exists carries today's measured shapes with it, laid over the depth the old maps give it |
| Lost floor stays plain | Floor that has since sunk into the mantle is one plain tone, as before. Where shapes end and the plain tone begins is where the surviving floor ends |
| Sources sheet | One more plain statement: the shapes are today's, later seamounts ride back with the floor, and the colors exaggerate |

No new data is downloaded. The present-day picture is repainted from the same grid, and the old sea borrows its shapes from that picture in the graphics chip.

### How it is made

**Today.** The picture was tinted by depth and shaded from a blurred copy of the grid. Depth alone hides the floor's shapes: a ridge 2 km high on a floor 5 km down is one dark blue beside another, and the blur, 18 km wide, wiped out fracture zones. `pipeline/relief.py` now does two things differently.

- It shades the floor from the grid nearly as it comes, smoothed by 0.7 of a cell instead of 1.6, and a little more strongly.
- It tints each spot as if it were shallower or deeper by 1.2 times how far it stands above or below the floor around it, where "around" is about 200 km and a rise or a deep counts for at most 1,500 m. Land counts as sea level, so a coast below mountains is not read as a deep.

**The past.** The old maps give the sea's depth at each age, at 0.7° a pixel, far too coarse for a seamount. Today's picture has the shapes. The shader divides today's picture by a broad blur of itself, which leaves the shapes and drops the colors, and lays the result over the old sea. It does so only well out from today's shores, where the blur is all water; nearer in, the old maps' own smooth sea stays.

### What was measured

| Measure | Before | Now |
| --- | --- | --- |
| How much the deep floor's shapes show: the typical difference between a pixel's brightness and the brightness around it, over water deeper than 2,000 m | 5.1% of the mean | 11.0% |
| Mean brightness of that water | 0.312 | 0.309 |
| `relief.webp` | 266,788 bytes | 436,994 bytes |
| A first view | 1.76 MB | 1.93 MB of the 2.5 MB budget |

`npm test` runs 54 tests. The new one holds the contrast at 9% or more and the picture under 480,000 bytes, from the committed results.

Three ways of painting were laid side by side on the North Atlantic and the western and central Pacific: sharper shading alone, sharper shading with the rise-and-deep tint, and a version that mixed a pale floor with water by depth. The second showed ridges best and kept the palette. The third turned the shelves gray. The rise-and-deep tint was then tried at three strengths; the gentlest that still showed the East Pacific Rise was kept.

### What it cannot show

- **Shapes that grew later.** The floor rides back with the shapes it has today. Most of the Hawaiian chain is younger than 47 million years, and at 60 million years ago the globe still shows it on the Pacific floor. Nothing in the data says when a seamount formed.
- **True depth, in the tint.** A rise is tinted shallower than it is and a trench deeper. The broad run from shelf to deep plain is unchanged, and the sea history of a pin does not use the picture.
- **Shapes near today's shores.** Within roughly 150 km of a present-day coast or shelf the old sea is the old maps' smooth one.
- **Lost floor.** One plain tone, by the decision of 24 December. Before about 180 million years ago that is nearly all of the sea.
- **Finer than 11 km.** The grid is 6 arc-minutes, and the picture is 2,048 pixels round the globe.

### Choices made while building

1. **Repaint, not a new layer.** A separate picture of sea floor shading was considered. The present-day picture already had to be right, and the shader could take the shapes from it, so nothing new is downloaded.
2. **The palette stays.** The sea still runs from `#A9DCD0` to `#124F62`. A spot's tint moves along that run; no new color appears.
3. **The picture grew by 170 KB.** Shapes cost bytes. The first view is now 77% of its budget, up from 70%.

### Not checked

- A real phone or computer screen. Looks were in a headless browser at phone and desktop sizes, at today and at 30, 45, 60 and 90 million years ago.

## Not done

- Two Shoulds of the plates view: the sea floor colored by age, and cards that open from a boundary.
- Plate names, and keeping the plates view in the page address.
- The Phase 1 gate, which needs a newcomer on a real phone and the no-logo test, is still open.
