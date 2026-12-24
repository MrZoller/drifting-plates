# Phase 1 report: the core globe

24 December 2026

Phase 1 is built and its automated checks pass. Its gate is not passed yet, because both halves of the gate need people: a newcomer getting a personal answer within 10 seconds on a phone, and the no-logo test of the look. This report says what was built, what was measured, and what the gate still needs.

## What was built

| Part | What it does |
| --- | --- |
| Globe | Every plate in the model moves through the last billion years, in the Relief model look. One draw call, with one rotation per plate handed to the graphics chip each frame |
| Time | A timeline with the geologic periods and the certainty line. Drag or tap to set the time, play in either direction at three speeds, arrow keys to step, space to play or pause. Period names are written in the bar on screens about 1,024 px wide or more, and a tag names the period under a pointer or finger on any screen |
| Pin | Pick a place by typing a city, town or country, by tapping the globe at any age, or by device location. A country offers its capital, and a state or region its largest city. The card shows the state or country beside the pin's name. The pin rides its plate |
| Orientation | The equator, latitude circles every 30° and both poles are always drawn |
| Period notes | Each period has a short note on what lived then and what the world was like, with a link to read more. On a wide, tall screen it sits under the period's name. Elsewhere the name opens it |
| Trail | The pin's whole path, drawn solid, dashed or dotted by how well that stretch is known, with a bead where each geologic period begins |
| Readout | Fixed sentences filled from the data: latitude then, and how far north or south the place has moved since. No east-west number is given for the past |
| First run | A new pin is carried back 250 million years in 8 seconds while the camera follows |
| Layout | One column on an upright phone. The card docks at the side on a phone turned sideways and on screens 860 px or wider |
| Sources | A credit line that is always on screen, and a sources sheet generated from the build's manifest |
| Link | The page address keeps the time, the pin and the plate the pin rides, so a copied link opens the same view. A pin placed by device location is left out of the address |
| Fallback | A device without WebGL 2 gets a still picture and a plain reason |
| Pipeline | `pipeline/build.py` turns the published datasets into the bundle the site loads, and writes a manifest with a checksum for every file |

The look and voice are written down in the [design system](design-system.md).

## What is not in Phase 1

- **Ancient shorelines.** The land and sea floor on the globe are today's, carried back on the plates. The credit line says so. The Phase 2 maps bring real shorelines from 540 million years ago.
- **Sea history for a pin.** It depends on the same Phase 2 maps.
- **The future.** Phase 3.
- **Step buttons on a touch screen.** Stepping is by arrow keys for now. Touch has drag, tap and the two play buttons.
- **Named moments, stories, the plates view, sharing as a postcard.** Later phases.

## Checks

### Accuracy

| Check | Result |
| --- | --- |
| Phase 0 gate, rerun on the module the site ships | Pass. Worst case 3.8 km against a 10 km limit |
| Cities placed on the same plate as pyGPlates | 396 of 400. The other 4 sit where two plates' outlines overlap, and the site takes the one drawn on top |
| Those cities moved to 20, 66, 150, 250, 400 and 600 million years ago, against pyGPlates | 1,994 city-ages, worst 2.2 km |
| A tap where a city sat 150 million years ago finds that city again | 340 of 366. The other 26 lay under a plate that overlaps theirs at that age, and the tap found the plate on top, as drawn |

The 26 overlaps are real features of the model: before an ocean opens, the present-day outlines of its two shores overlap, because the crust has since been stretched.

### Size

A first visit downloads 1.74 MB, against a budget of 2.5 MB.

| Part | Compressed size |
| --- | --- |
| Plate mesh: 2,422 pieces of crust, 84,465 triangles | 794 KB |
| Plate motion: 497 plates, 44,268 keyframes | 398 KB |
| Relief picture and water depth | 316 KB |
| Code, with Three.js | 145 KB |
| Two fonts | 71 KB |
| Page, styles, manifest and indexes | 14 KB |

The place list, 34,304 cities and towns, is fetched after the first picture is up: 135 KB for places of 100,000 people or more, then 516 KB for the rest.

### Speed of a first visit

Measured in a headless browser at phone size, with the site served from the same machine. This is a stand-in for the gate, not the gate.

| Moment | Seconds after the page starts loading |
| --- | --- |
| Globe on screen | 1.3 |
| City typed, at an unhurried pace | 4.6 |
| Pin dropped, first readout shown | 4.9 |
| Place moving back through time, readout updating | 5.5 |
| At rest 250 million years back | 13.6 |

So a visitor has a personal answer on screen about 5 seconds in and watches it change from about 6 seconds. The resting answer at 250 million years arrives at about 14 seconds, because the first run itself takes 8. If the gate is read as "at rest within 10 seconds", the run would have to be cut to about 4 seconds. That is a choice about feel. Decided on 24 December 2026: the run stays at 8 seconds.

Not measured: frame rate on real devices, and load time over a mobile connection. The headless browser draws in software, so its frame rate means nothing. The site does drop to a lower resolution by itself if frames run slow.

### Tests

`npm test` in `site/` runs 30 tests: the plate-motion math, the crust lookup against pyGPlates, pins, links, the timeline's scale, the readout sentences, place search, touch handling and the period notes. All pass.

## What the build found

### The plates do not lurch

Phase 0 reported 61 plates that move faster than 400 km per million years for a moment, and the decision on 24 December was to ease those jumps and say so. Building the globe showed that the count measured the wrong thing.

Phase 0 measured the size of each rotation step, which is how far the fastest point anywhere on the globe would move. A small plate turning about a nearby axis scores high on that measure while its own ground hardly moves. Measured on each plate's own outline, while that crust exists:

| Measure | Result |
| --- | --- |
| Typical ground speed | 42 km per million years |
| Fastest 1 in 1,000 steps | 233 km per million years |
| Steps faster than 400 km per million years | 1, on one small plate, 0.02% of the surface |
| Steps faster than 300 km per million years | 28, on 6 plates |
| Plates that turn faster than 5° per million years at some time | 38, covering 1.6% of the surface |

What Phase 0 saw was small plates turning quickly in place. The fastest are small blocks at plate boundaries, which the model names Jan Mayen, Grande Kabylie, Fiji and Rivera. Small blocks at plate boundaries do turn quickly in nature, but each one was not checked against the literature here. Nothing is eased in Phase 1, because there is no jump to ease. If playback shows a block that looks wrong, the decision stands and it will be eased and listed.

### Young crust needs its own sentence

London's readout at 700 million years ago is "This ground did not exist yet." The model follows the crust under London back 420 million years and no further. The readout says so, in those words.

### Lost sea floor is most of the old globe

Before about 180 million years ago almost no present-day sea floor exists, so the globe is continents on one plain tone. A tap on that tone explains itself: "That sea floor has since sunk into the mantle."

## Choices made while building, for review

1. **The timeline is not to scale.** Recent periods get more room than their length in years, as in the mock-ups. The Quaternary's 2.6 million years take 2% of the width.
2. **Playback runs at about 31 million years per second.** That is the pace of the first run. A billion years takes 32 seconds.
3. **An upright tablet keeps the card below the globe.** The spec docks the card at the side on tablets. At 834 px wide that halves the globe, so docking starts at 860 px and on any phone turned sideways.
4. **The place list is GeoNames, places of 15,000 people or more.** Its license, CC BY 4.0, was read from the readme in its download folder on 24 December 2026. Smaller towns are not in it; the page says to try a larger town nearby or tap the globe. GeoNames also publishes a list down to 5,000 people, at about twice the size.
5. **Period boundaries follow the 2024/12 chart** of the International Commission on Stratigraphy, which moved the start of the Cretaceous to 143.1 million years ago.
6. **The mesh is the model's present-day plate polygons, slightly simplified.** Outlines move by up to 2 km and are then grown by 3 km so that neighbors overlap by a hair. Without that, hairline gaps show between pieces of the same continent.

7. **Latitude lines are drawn and longitude lines are not.** Latitude is the one coordinate the model pins down through deep time. Before about 180 million years ago east-west position is inferred, and a full grid would suggest it is known.
8. **Three playback speeds:** 8, 31 and 125 million years per second. The first run keeps its own pace whatever the setting.

9. **Period notes are written for the site, not quoted.** Each of the 15 was checked against the page it links to: the National Park Service's page for that period from the Cambrian on, the UC Museum of Paleontology for the Tonian and Ediacaran, and Hoffman and others (2017) for the Cryogenian. What the continents were doing in each note comes from the plate model. No geoscientist has read them yet.
10. **A period's note steps back while time is moving.** At normal speed a period passes in a second or two, and text that changes that fast cannot be read. The note returns when time rests.

## What the gate needs

1. **A newcomer on a phone.** Someone who has not seen the site opens it on a real phone, on mobile data, and is timed to a personal answer.
2. **The no-logo test.** A cropped screenshot is shown to someone who knows the other globe sites. Can they tell it is not one of those?
3. **A look at real frame rates.** An older iPhone, a mid-range Android phone and a school-grade laptop, as the spec names them.

## Run it

```
python3 phase0/fetch.py
python3 pipeline/build.py
cd site && npm install && npm test && npm run build
python3 -m http.server 4173 --directory dist
python3 checks/first_visit.py          # in another shell
```
