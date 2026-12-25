# Phase 2 report

Status on 24 December 2026: in progress. Part 1, a pin's history of land, sea and ice, is built. Part 2, the same history drawn on the globe, is not started, and it holds the phase's gate: coastlines and motion that show no seams.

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
- **The same picture as the globe.** Until Part 2, the globe still draws today's land and sea. A pin can sit on what looks like land while its history says it was under a sea then.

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
5. **The site holds the grid unpacked, 28 MB.** That is acceptable on current phones and worth revisiting if Part 2 adds more.
6. **Phone layout.** The strip and its key cost height on a phone, so the two keys were tightened, the playback speed moved onto the certainty key's row, and the credit line was shortened. On phones under 780 px tall the credit line is dropped; the Sources sheet still holds it.

## Not done

- **Part 2:** land, shallow sea and deep ocean drawn on the moving globe, and the seam test that is the gate.
- **The plates view,** the see-through sea floor of the past, and modern coastlines and borders, which the spec also places in Phase 2.
- **A real phone.** Everything here was checked in a headless browser.
