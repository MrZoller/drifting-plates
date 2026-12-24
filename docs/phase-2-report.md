# Phase 2 report

Status on 24 December 2026: in progress. Part 1, a pin's history of land and sea, is built. Part 2, the same history drawn on the globe, is not started, and it holds the phase's gate: coastlines and motion that show no seams.

Phase 2 began while Phase 1's gate was still open. That gate needs a newcomer on a real phone and the no-logo test, and it stays open.

## Part 1: a pin's history of land and sea

### What was built

| Piece | What it does |
| --- | --- |
| Sea strip | With a pin placed, a band under the timeline shows that place as land, near the shoreline, shallow sea or deep ocean, from 540 million years ago to today. Stretches with no record are hatched |
| Readout | The sentence under the globe says what the place was at the time shown: "It lay under a shallow sea." |
| Summary | At today the card gives one line on the whole record: how long under the sea, how long near the shoreline, and when it was last under water |
| Timeline tag | The tag that names the period under a pointer or finger also says what the pinned place was then |
| Key | A row under the strip names the four tints. On a very short phone it is dropped, and the sentence and tag carry the meaning |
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
| Time to build | 37 seconds |
| File size | 899 KB as sent, 28 MB unpacked. The pipeline packs it and the site unpacks it, so the size on the wire does not depend on the host |
| When it loads | With the first pin, not with the first view. The first view stays at 1.75 MB of its 2.5 MB budget |
| Grid cell against exact spot, 400 cities | 96.3% of 38,566 readings the same. Land and sea swapped in 0.01%. The rest differ by one step, to or from "near the shoreline" |
| Against Phase 0's 20 cities | 95.4% of 2,180 readings the same, for the same reason |
| San Antonio | Under the sea for about 200 of the last 540 million years, near the shoreline for about 120 more, last under the sea about 80 million years ago. Phase 0 read 36% under the sea, which is 194 million years |
| Known events | San Antonio under a shallow sea from 85 to 100 million years ago, Denver at 80, Lhasa at 100. All three are tests |
| Places with a record at each age | 99.7% today, about 40% from 100 million years ago back. Most of today's sea floor has no older record |

`npm test` now runs 37 tests. One of the new ones reads the data bundle and checks all 400 cities, so it is skipped on GitHub, like the two that compare against pyGPlates.

### What it cannot say

- **A town near an old shoreline.** The maps hold about 100 km of detail, so the answer is sound for a region.
- **Short floodings.** The maps are 5 million years apart.
- **Before 540 million years ago.** There are no maps.
- **Ice.** The spec's readout lists "ice" as a state. The PaleoDEMs hold height and depth only, so there is no ice reading. It needs its own dataset or it comes out of the spec.
- **The same picture as the globe.** Until Part 2, the globe still draws today's land and sea. A pin can sit on what looks like land while its history says it was under a sea then.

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
