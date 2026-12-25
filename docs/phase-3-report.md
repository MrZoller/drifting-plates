# Phase 3 report: the futures

Status on 25 December 2026: begun. The four scenarios' motion is read from the published files, stored for the site and checked. Nothing of the future shows on the site yet.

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

- The timeline's future and its fork, the scenario picker and the future view on the globe.
- Scenario cards.
- Pins that follow a place into the future, and the link that restores a scenario.
