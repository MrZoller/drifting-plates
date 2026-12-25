# Phase 0 report: the data spike

22 December 2026, updated 23 December 2026

The gate passes, with one change to the plan. The site's own math matches pyGPlates to within 4 km at 500 places and 60 ages, against a limit of 10 km. It does so only if each plate stores the rotations it needs, not one rotation per million years as the spec planned.

The four future scenarios were read on 23 December from a copy downloaded by hand (section 8). They are the same up to 25 million years ahead, so that is where the fork belongs.

Every number below comes from a script in [`phase0/`](../phase0/) and a result file in [`phase0/results/`](../phase0/results/).

## What Phase 0 settled

| Question from the spec | Answer |
| --- | --- |
| Does the site's math match pyGPlates? | Yes, with stored keyframes: worst case 3.8 km. One rotation per million years fails: worst case 20 km at the test places, 66 km at the hardest plate-moments |
| Which spine model? | Cao et al. 2024, in its paleomagnetic frame. From today to 540 Ma it places all 20 test cities exactly where the Müller et al. 2022 paleomagnetic rotations do. The Müller mantle frame puts Britain at 15° north at 400 Ma, where the rock record puts it south of the equator |
| Is 180 Ma the right edge for "known"? | Yes. 99% of surviving sea floor is younger than 172 Ma, and 0.6% is older than 180 Ma |
| Can the data say when a place was under the sea? | Yes. San Antonio reads as shallow sea from about 105 to 80 Ma and from about 505 to 345 Ma, and as land since about 75 Ma |
| What are the future scenarios' time steps? | Stored positions at +25 and +50 Myr, then every 50 Myr, for ten rigid blocks. Two scenarios end at +200 Myr and two at +250 Myr |
| Where should the fork begin? | At +25 Myr. To that point the four scenarios are identical for 17 of 20 test places |
| Do the future scenarios include plate boundaries? | Only as schematic lines drawn for each time slice. They do not move with the plates |
| Do the future scenarios include shorelines? | No. There are continent outlines but no elevation, so the sea history stops at today, as the spec assumed |
| Does the data fit the hosting limits? | Yes, by a wide margin (section 7) |

## 1. Datasets

Licenses and checksums were read from each record on 22 December 2026. Checksums are verified by `fetch.py`.

| Dataset | Version | License | Size | What is in it |
| --- | --- | --- | --- | --- |
| [Cao et al. 2024](https://zenodo.org/records/13628813) | 2.4 | CC BY 4.0 | 20.7 MB | Rotations for 0 to 1,000 Ma and 1,000 to 1,800 Ma, plate polygons under 497 plate ids, coastlines, continents, plate boundaries |
| [Müller et al. 2022](https://zenodo.org/records/13636799) | 1.2.4 | CC BY 4.0 | 11.6 MB | The same kind of model for 0 to 1,000 Ma, with both a mantle-frame and a paleomagnetic-frame rotation file |
| [Scotese & Wright 2018 PaleoDEMs](https://zenodo.org/records/5460860) | 2018 | CC BY 4.0 | 9.3 MB and 207 MB | 109 maps of land height and sea depth from 0 to 540 Ma, about every 5 Myr, on 1° and 6 arc-minute grids, in 40 m steps |
| PALEOMAP PaleoAtlas v3 (same record) | 3 | CC BY 4.0 | 58 MB | The plate model the PaleoDEMs were drawn with: 471 plate polygons, rotations to 1,100 Ma |
| [Davies, Green & Duarte 2018](https://data.mendeley.com/datasets/342zcbtvw9/1) | 1 | CC BY-NC 3.0 | 7.5 MB | Four future scenarios: per scenario a rotation file, ridges, subduction zones and a movie; plus continent outlines and a ReadMe. Downloaded by hand; all 19 files match the record's checksums |
| [Seton et al. 2020 sea floor age grid](https://earthbyte.org/webdav/ftp/earthbyte/agegrid/2020/Grids/) | 2020 | To confirm | 8 MB | Present-day age of the sea floor on a 6 arc-minute grid. Used here only to check the 180 Ma edge |

Two things to know when using them:

- The 6 arc-minute PaleoDEM grids run north to south. The 1° grids run south to north. The first sea history run read the wrong hemisphere until this was fixed.
- Some plates have polygons that claim to exist at ages where the rotation file has no rotation for them. The export now stops each plate where its rotations stop.

## 2. The gate: site math against pyGPlates

The spec's point test: 500 places at 20 ages, by the site's code and by pyGPlates, failing on any pair more than 10 km apart. `site/rotate.mjs` is the site's code: plain JavaScript, no pyGPlates, no network. The 500 places are 20 named cities, 380 random points on old crust and 100 on young crust. A place is not tested at ages before its crust exists.

Three sets of 20 ages were used: whole millions of years, half-way between them, and "awkward" ages just beside the moments where the rotation file changes a plate's course. A fourth set holds the 300 worst plate-moments found by scanning every plate.

| Ages | Pairs | One rotation per Myr (spec plan) | Keyframes (new plan) |
| --- | --- | --- | --- |
| Whole ages | 7,349 | worst 13 m | worst 0.99 km |
| Half-way and awkward ages | 16,060 | worst 20.3 km, **fails** | worst 3.8 km |
| 300 hardest plate-moments | 300 | worst 66.5 km, **fails** | worst 0.28 km |

In 32-bit arithmetic, as a graphics chip would compute it, the worst case at whole ages is 49 m.

**Why one per million years fails.** The rotation file changes a plate's course at 5,942 tie points, and 814 of them fall between whole ages. Blending straight across such a moment cuts the corner. India at 49.5 Ma is 13 km off. Scanning all 497 plates every quarter of a million years finds 1,064 plate-moments more than 10 km off, on 204 plates, all younger than 165 Ma. The largest possible error is 408 km. Storing every half million years still leaves 167.

**The new plan: keyframes.** `keyframes.py` keeps, for each plate, only the rotations needed so that blending stays within 1 km of pyGPlates at every quarter-million-year sample. The result:

- 44,268 stored rotations across 497 plates, a median of 93 per plate.
- 0.89 MB, or 0.40 MB compressed. One per million years would be 3.5 MB.
- The site blends each plate's rotation on the processor every frame (about 500 small sums) and hands the graphics chip one rotation per plate.

**A finding for the expert read.** On 61 plates the model moves a plate faster than 400 km per million years for a moment. Real plates top out near 200. These are most likely joins where the model hands a plate from one chain of rotations to another. The site follows them faithfully, so a pin on one of those plates would lurch. Most are small ocean plates. Their ids are in `results/keyframes_cao2024.json`.

> **Correction, 24 December 2026.** This count measured the size of each rotation step, which is how far the fastest point anywhere on the globe would move. Measured on each plate's own ground, one step on one small plate is faster than 400 km per million years. Most of the 61 are small plates turning in place, so a pin on them does not lurch. See [the Phase 1 report](phase-1-report.md#the-plates-do-not-lurch).

### Independent check

`compare_models.py` sent the 20 cities at five ages to the GPlates Web Service. The service reconstructed 85 of the 100; the rest it does not place at that age. The largest difference from the local pyGPlates answer is 0.07 km.

## 3. Spine model

Positions of the 20 test cities, every 10 Myr, Cao 2024 against Müller 2022.

| Age band | Against Müller paleomagnetic frame | Against Müller mantle frame |
| --- | --- | --- |
| 0 to 100 Ma | identical | median 4° of latitude, up to 9° |
| 110 to 250 Ma | identical | median 7°, up to 18° |
| 260 to 540 Ma | identical | median 33°, up to 86° |
| 550 to 1,000 Ma | median 0°, up to 24° | median 53°, up to 108° |

- From today to 540 Ma, Cao 2024 and the Müller paleomagnetic rotations are the same model for these places. Before 540 Ma they still agree for most of them.
- The two models agree on how far apart places are at every age, in either frame. The mantle frame turns the whole globe, which changes every latitude.
- Before 540 Ma some plates have no rotation in the files. A place is compared only at ages where both models have one, which leaves 14 to 20 of the cities in the oldest band. An earlier run counted the missing ones as "has not moved", which the review of this pull request caught.
- A site about where a place was needs latitudes that match the rock record. That is the paleomagnetic frame.

**Recommendation: Cao et al. 2024, as the spec proposed.** It also reaches 1,800 Ma if the time span is ever extended.

## 4. Known events

Twelve textbook facts, proposed as the standing list for the build. Cao 2024 holds all twelve. The Müller mantle frame fails the two latitude facts.

| Fact | Measure in Cao 2024 |
| --- | --- |
| South America and Africa fit together at 150 Ma | Natal to Douala: 209 km |
| Florida lay against West Africa inside Pangaea at 250 Ma | Miami to Dakar: 872 km |
| Nova Scotia and Morocco were joined at 200 Ma | Halifax to Casablanca: 642 km |
| India was deep in the southern hemisphere at 100 Ma | Mumbai: 34° south |
| India was still far south of Asia at 60 Ma | Mumbai to Lhasa: 4,518 km |
| Australia was joined to Antarctica at 100 Ma | Hobart to Oates Coast: 582 km |
| Greenland and Norway were joined at 60 Ma | Scoresbysund to Trondheim: 515 km |
| Britain was south of the equator at 400 Ma | London: 28° south |
| Texas was near the equator at 250 Ma | San Antonio: 4° north |
| Madagascar was joined to Africa at 200 Ma | Antananarivo to Nairobi: 937 km |
| Africa and Antarctica were joined at 200 Ma | Cape Town to Dronning Maud Land: 1,958 km |
| North America straddled the equator at 500 Ma | New York: 17° south |

One fact was changed after its first run. "New York to Casablanca at 200 Ma" failed because the two cities are not opposite each other across the old join. Halifax and Casablanca are, so the pair was replaced. The thresholds are in `compare_models.py`. A geoscientist should confirm the list.

## 5. Sea history

`sea_history.py` moves each place back with the PALEOMAP plate model, the one the PaleoDEMs were drawn with, and reads the map at that spot.

![When each place was under the sea, 540 million years ago to today](img/phase0-sea-history.svg)

San Antonio, from the data:

| Years ago | Reading |
| --- | --- |
| Today to 75 Ma | Land |
| 80 to 105 Ma | Shallow sea, 40 to 360 m deep |
| 110 to 130 Ma | Near the shoreline |
| 135 to 305 Ma | Land, with two brief shoreline readings |
| 310 to 340 Ma | Near the shoreline |
| 345 to 505 Ma | Shallow sea, with one deep reading at 405 to 410 Ma |
| 510 to 540 Ma | Land and shoreline |

Over the 540 million years on record that is 45% land, 19% near the shoreline, 34% shallow sea and 2% deep ocean.

Rules used, and why:

- **Deep ocean starts at 1,000 m.** The maps hold few depths between 1,000 and 2,000 m. Flooded continents sit above that gap and ocean basins below it. A first run at 200 m wrongly called the Cretaceous seaway over Texas "deep ocean".
- **Near the shoreline** means the 1° box around the spot holds both land and sea. The maps are too coarse to decide.
- **Not yet formed** is used before a place's crust exists. Tokyo's record, for example, reaches back only 245 Ma.

The catch is the reference frame. PALEOMAP and Cao 2024 do not put places in the same spots:

| Age band | Median latitude gap | Typical mismatch in spacing between places | Worst tenth |
| --- | --- | --- | --- |
| 10 to 100 Ma | 4° | 73 km | over 400 km |
| 110 to 250 Ma | 5° | 371 km | over 1,860 km |
| 260 to 400 Ma | 4° | 380 km | over 1,960 km |
| 410 to 540 Ma | 11° | 539 km | over 2,090 km |

So the spec's risk is real: redrawing PALEOMAP's maps on Cao's plates will leave gaps and overlaps of hundreds of kilometers between plates before 100 Ma.

**Recommendation.** Read each pin's sea history in PALEOMAP's own frame, as done here. That answer is exact for the data and needs no redrawing. Treat the picture on the globe as a separate Phase 2 problem with its own seam test.

## 6. The 180 Ma edge

From the present-day sea floor age grid: half of all surviving sea floor is younger than 55 Ma, 90% is younger than 133 Ma and 99% is younger than 172 Ma. Only 0.6% is older than 180 Ma. The single oldest patch is 339 Ma. The spec's 180 Ma edge for the "known" level stands.

## 7. Sizes

| Data | Measured or estimated | Size |
| --- | --- | --- |
| Plate rotations, 0 to 1,000 Ma, as keyframes | measured | 0.9 MB, 0.4 MB compressed |
| Plate boundary lines | estimated from 11 sampled ages | 3.3 MB if stored every 1 Myr, 0.7 MB every 5 Myr |
| Land and sea-depth pictures, 109 maps | estimated from 5 sampled maps | 42 MB at 1,801 by 901 pixels, 141 MB at full size; 0.2 to 0.9 MB per map at the smaller size |

The spec's limits are 25 MiB per file on Pages and 10 GB free on R2. Everything fits. The data for a first view (rotations, today's boundaries and one picture) is about 1.3 MB, inside the spec's 2.5 MB budget for the whole first download.

## 8. Future scenarios

Read on 23 December 2026 from a copy downloaded by hand, because the download links answer scripts with a "verify you are human" page. All 19 files match the checksums in the dataset's record. `scenarios.py` produces the numbers.

- **Coarse by design.** Each scenario moves ten rigid blocks, which are whole continents drawn as 11 outlines. There is no finer plate detail.
- **Time steps.** Each block has a stored position at +25 and +50 Myr, then every 50 Myr. Pangaea Ultima has two more, at +75 and +85 Myr. Motion in between is a straight blend.
- **Where they end.** Novopangaea and Amasia end at +200 Myr. Pangaea Ultima and Aurica end at +250 Myr.
- **Boundaries.** Ridges and subduction zones are included, but as schematic lines drawn for each time slice in the paper. They switch on and off by slice and do not move with the plates.
- **No shorelines.** There are outlines but no elevation, so the sea history stops at today.
- **Their "present" is slightly off.** The files place today's continents up to 58 km from where they are. The script removes that offset, so every place starts at its true position.

### Where the fork begins

> **Corrected on 25 December 2026.** The paragraph and table below name Australia and East Africa, and a largest gap of 1,070 km at +25 Myr. That came from 20 test places, none of them in Antarctica. Measured block by block, three scenarios are the same to +25 Myr, within 12 km, and Novopangaea alone differs: by 1,080 km for Australia, by 1,570 and 1,580 km for East and West Antarctica, and by 29 km for East Africa. See Part 1 of the [Phase 3 report](phase-3-report.md).

To +25 Myr the four scenarios are identical for 17 of the 20 test places. Only Australia and East Africa differ, by up to 1,070 km. By +50 Myr the scenarios are a median of 5,178 km apart. The fork belongs at +25 Myr.

| Myr ahead | Median gap between scenarios | Largest gap |
| --- | --- | --- |
| +10 | 0 km | 423 km |
| +25 | 0 km | 1,070 km |
| +50 | 5,178 km | 10,299 km |
| +100 | 8,074 km | 14,177 km |
| +200 | 11,206 km | 17,969 km |

### The two questions that started the project

| Scenario | Miami to Dakar, 6,600 km today | San Antonio's latitude at +200 Myr, 29° north today |
| --- | --- | --- |
| Pangaea Ultima | closest at +150 Myr: 3,866 km | 24° north |
| Novopangaea | widens to 11,626 km by +100 Myr | 14° north |
| Aurica | 871 km at +250 Myr | 13° north |
| Amasia | 6,102 km at +200 Myr | 48° north |

Florida and West Africa come together only in Aurica, and only near its end.

## 9. The four smaller datasets

| Need | Recommended | License as stated by the source | Note |
| --- | --- | --- | --- |
| City list for search | [GeoNames](https://www.geonames.org/export/) `cities15000`, about 25,000 places | Creative Commons Attribution; credit required | A smaller cut can ship first |
| Modern coastlines and borders | [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) | Public domain | 1:50m is enough for faint outlines |
| Present-day sea floor depth | [GEBCO grid](https://www.gebco.net/data-products/gridded-bathymetry/terms-of-use) | Public domain; the source must be acknowledged | 15 arc-second grid, far finer than needed |
| GPS station velocities | [Nevada Geodetic Laboratory MIDAS](https://geodesy.unr.edu/velocities/midas.readme.txt) | No license found in its readme, which asks users to cite Blewitt et al. | Ask the lab before shipping it |

None of these was downloaded. The license lines were read from search results of the sources' own pages on 22 December 2026 and should be re-read on the pages themselves before use.

## 10. Changes to the spec

These were approved and applied to the spec on 23 December 2026. Item 7 is recorded there as an open decision, with one more: how to draw Australia and East Africa before the fork.

1. **Store keyframes, not one rotation per million years.** Blend on the processor and send one rotation per plate to the graphics chip.
2. **Make the point test harder.** Add half-way ages, awkward ages and the hardest plate-moments, as in section 2.
3. **Confirm Cao et al. 2024 as the spine**, in its paleomagnetic frame.
4. **Read sea history in PALEOMAP's frame**, and split the globe picture into its own Phase 2 task with a seam test.
5. **Set "deep ocean" at 1,000 m.**
6. **Adopt the twelve known events**, subject to a geoscientist's check.
7. **Decide what to do with the 61 plates that lurch**: show them as the model has them, smooth them and say so, or hide them. Phase 1 found this count overstated: see the correction in section 2.
8. **Begin the fork at +25 Myr.** The scenarios can supply the single track up to that point, since they share it.
9. **End each scenario where its data ends**: +200 Myr for Novopangaea and Amasia, +250 Myr for Pangaea Ultima and Aurica.
10. **Draw future plate boundaries as sketches per time slice.** The data has no moving boundaries for the future, so the plates view cannot animate them.

## Not done

- The sea floor age grid's license, and the four smaller datasets' licenses on their own pages.
- Cutting the PaleoDEM pictures to plates. That is Phase 2.
- The Paleobiology Database and the two explainer pages the spec listed as "to open in Phase 0" were not opened.
