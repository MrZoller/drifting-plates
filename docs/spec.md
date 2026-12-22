# Drifting Plates: product spec

21 December 2026 · Chris Zoller

> Exported on 21 December 2026 from the [working doc](https://claude.ai/artifact/RFPGhy4KrVAuWaSzKoCz1j). The doc is the working copy while the spec is under review. Re-export this file when the doc changes.

## Summary

Drifting Plates is a 3D globe that lets anyone follow any place on Earth from a billion years ago, through today, into four possible futures, and shows how sure science is at every step.

- **Promise to the visitor:** pick a place, watch where it has been and where it may go, and see how we know.
- **Audience:** curious people, teachers and students. Free, no account, built for a phone first.
- **What it is not:** a physics simulation. It replays reconstructions published by geoscientists and says which ones.
- **Name:** Drifting Plates, at driftingplates.com. The domain was registered on 21 December 2026. The project lives in a private GitHub repo named drifting-plates.

## Why it can be the first choice

No current site lets you follow a place of your choosing smoothly through time, into a science-backed future, with the evidence one tap away. Each strong site does part of this.

| Capability | [Ancient Earth](https://dinosaurpictures.org/ancient-earth) | [Pangea Earth](https://turtlebotdev.github.io/pangea-earth/) | [World Evolution](https://danieltedwards.github.io/world-evolution/) | Drifting Plates v1 |
| --- | --- | --- | --- | --- |
| Motion | Fixed snapshots, 5 to 50 Myr apart | Smooth | Smooth | Smooth |
| Follow a place | City search, one snapshot at a time | 7 continent labels | Preset cities and landmarks | Any point, with a trail and readouts |
| Ancient coastlines and seas | Yes | Yes, in snapshot view only | Yes, blended while moving | Yes, blended, in one reference frame |
| When a place was under the sea | By eye, one snapshot at a time | By eye, in snapshot view | By eye while scrubbing, for preset places | A sea history strip and a one-line summary for any pin |
| Future | None | One extrapolation to +100 Myr | None | Four published scenarios to about +250 Myr |
| Sourcing and confidence | Credits panel | Notes page that states its limits | “What’s real and what’s stylised” notes | In the timeline and on every layer, with links to the data |
| Time span | 1,000 Ma | 300 Ma | 4,500 Ma (plate model to 1,800 Ma) | 1,000 Ma |
| Overall feel | Best-looking globe, older interface | Clean interface, soft globe | Most complete, dense like a dashboard | Calm, one action at a time, phone-first |

Tested on 21 December 2026. The “feel” row is a judgement from screenshots, not from long use.

World Evolution is the benchmark on substance. It already has smooth motion, ancient terrain and honest notes, and it calls itself Phase 1. Drifting Plates cannot win on a feature list alone.

### Five things done together

1. **Any place, followed through all of time.** A pin anywhere, a trail, plain readouts, and a strip showing when that spot was under the sea. No site does this for a free choice of place with continuous motion.
2. **A future that is published science.** Four named scenarios on a timeline that forks. Only Pangea Earth shows a future, and its own notes call it an illustration.
3. **Evidence inside the experience.** A confidence band, evidence you can switch on, and linked sources at every moment.
4. **One consistent picture.** Coastlines and motion share one reference frame. Pangea Earth and World Evolution both note mismatches between theirs.
5. **Calm, fast, phone-first design.** One planet, one timeline, one prompt.

### Three tests for “first choice”

- A newcomer gets a personal answer within 10 seconds of the page loading.
- A teacher can project it and cite every layer.
- A shared link opens the exact view, and its preview image makes people tap.

## Audience

The design target is a curious adult on a phone with two minutes to spare. Everyone else is served by doing that well and adding sources.

| Visitor | Comes for | Needs from the site |
| --- | --- | --- |
| Curious adult | “Where was my town when the dinosaurs lived?” | A personal answer in seconds, plain words, something worth sharing |
| Teacher or student | Showing Pangaea break apart; evidence for plate tectonics | Works on a projector and a school laptop, citable sources, nothing to install |
| Writer or science communicator | A link or image that illustrates a story | Stable links to an exact view, clear credit and reuse terms |
| Geoscience-literate visitor | Checking which model is shown and how | Model names, references, links to the original data |

## Product principles

Six rules settle most design arguments before they start.

1. **Place before theory.** The first thing a visitor does is choose a place. Explanation follows curiosity.
2. **One planet, one timeline, one obvious next step.** Few controls. Extra layers stay out of sight until asked for.
3. **Never look more certain than the science.** Drawing style gets plainer as confidence drops, in the deep past and in the future.
4. **Every layer names its source.** If something is on screen, one tap shows who published it, and a link leads to the data.
5. **Replay, do not invent.** Nothing is drawn without a published dataset behind it. Anything stylised or extrapolated is labelled as such.
6. **Fast on a phone.** A visitor on a mid-range phone and mobile data gets the full experience.

## The experience

The first 30 seconds deliver the whole idea: a place, its journey, and a way to ask how we know.

1. A lit, slowly turning globe at the present day appears within 3 seconds, with one prompt: “Pick a place.”
2. The visitor types a city, taps the globe, or allows the device location.
3. A pin drops. Time runs back to 250 million years ago in about 8 seconds while the camera follows the pin and a trail draws behind it.
4. Playback rests at Pangaea with a one-line readout. Sample wording, not real data: “250 million years ago this spot was near 30° south, on dry land, deep inside Pangaea.”
5. Three next steps are offered: go further back, go into the future, or open “How do we know?”

A sea history strip for the pin is now on screen, showing at a glance when that spot was under water. After that the visitor is in the core loop: move through time, watch the pin, tap anything to see its evidence. Guided stories are there for people who prefer to be shown.

### The timeline

The timeline is the main control and the signature of the product. It carries three things at once: the geologic periods, a confidence band, and a future that forks. Once a pin is placed it gains a fourth: that place’s sea history.

![Timeline concept: one past with a confidence band, the pin's sea history, and a fork into four futures](img/timeline-concept.svg)

The past is one line with a confidence band beneath it. At today the line runs on briefly as a single track, then splits into the four published scenarios. The lowest strip belongs to the pin and shows when that place was land or sea; the pattern drawn is an example, not real data. It stops at today, because the scenarios describe where continents go, not where shorelines sit.

## Features for v1

v1 is five groups of features. Must items define the launch, Should items follow if time allows, and Later items are parked.

| Area | Feature | Priority |
| --- | --- | --- |
| Globe and time | Smooth motion from 1,000 Ma to about +250 Myr, with rotations stored every 1 Myr and interpolated between | Must |
| Globe and time | Land, shallow sea, deep ocean and ice that change with time, from 540 Ma to today | Must |
| Globe and time | Plainer drawing before 540 Ma, where only continental blocks are known | Must |
| Globe and time | Play, scrub and step controls, plus jump buttons for about 8 named moments | Must |
| Globe and time | Faint modern coastlines and borders, on by default, to keep visitors oriented | Must |
| Globe and time | Plate boundaries (ridges and trenches) and seafloor age as an optional layer | Should |
| Follow a place | Add a pin by city search, tap or device location. Search uses a bundled list, so nothing typed leaves the device | Must |
| Follow a place | Trail showing the pin’s whole path, coloured by age | Must |
| Follow a place | Readout at any time: latitude, and whether the spot was land, shallow sea, deep ocean or ice | Must |
| Follow a place | Sea history strip: a band for the pin showing dry land, shallow sea or deep ocean from 540 Ma to today, with a “near the shoreline” state where the data cannot decide | Must |
| Follow a place | Sea summary: one line computed from the data, giving how long the spot spent under water and when it last surfaced | Must |
| Follow a place | “This ground did not exist yet” state for young crust, such as volcanic islands | Must |
| Follow a place | Speed and total distance travelled | Should |
| Follow a place | Distance between two pins through time, past and future, such as Florida and West Africa | Should |
| Follow a place | Up to three pins at once, to compare places | Should |
| Follow a place | Place story: a 5 to 7 line history of the pin, assembled from the data by fixed templates | Should |
| Follow a place | Model spread: ghost markers where other published models put the same spot | Later |
| Futures | One track for the near future, carried forward from today’s measured motion | Must |
| Futures | A fork into four named scenarios beyond that. The visitor picks one | Must |
| Futures | Scenario cards: the assumption, the reference, and what would have to happen | Must |
| Futures | Sketch-style drawing for every future view | Must |
| Stories | Two guided stories at launch: “Pangaea breaks apart” and “How we know” | Must |
| Stories | Four more: the Atlantic opens, India’s run into Asia, Australia leaves Antarctica, four futures | Should |
| Sharing | Every view has a link that restores time, camera, pins and scenario | Must |
| Sharing | A preview image generated for each shared link | Should |
| Sharing | Embed mode for classrooms and articles; image and clip export | Later |

## How we know

Sourcing and confidence live in four places inside the main view, so “how do we know?” is always one tap away.

### 1. A confidence band on the timeline

A strip under the timeline shows how well each period is known. Tapping it explains why in two sentences.

| Period | Main evidence | What it pins down | Shown as |
| --- | --- | --- | --- |
| Today | Satellite positioning (GPS) | Plate speeds and directions, [to a fraction of a millimetre per year](https://www.usgs.gov/faqs/how-fast-do-tectonic-plates-move) | Highest |
| Back to roughly 180 Ma | Magnetic stripes in the ocean floor that still exists | How plates moved relative to each other, east-west included | High |
| Roughly 180 to 540 Ma | Magnetism frozen in continental rocks; matching rocks and fossils | Latitude and orientation. East-west position is inferred | Medium |
| 540 to 1,000 Ma | Sparse rock magnetism; ages of old mountain belts | The broad arrangement. Published models differ | Low |
| Near future | Today’s motion carried forward | Likely positions, for a limited time | Medium |
| Far future | Assumptions about where new subduction zones start | A set of scenarios, not a forecast | Speculative |

The 180 Ma boundary is the approximate age of the oldest surviving ocean floor. Phase 0 confirms it against the seafloor age data.

### 2. Evidence you can switch on

Each evidence layer is real data tied to one claim, shown on the globe at the moment it matters.

| Layer | What the visitor sees | Claim it supports | Priority |
| --- | --- | --- | --- |
| Seafloor age | Ocean floor coloured by age, youngest at the ridges | Oceans grow outward from ridges, and the floor records it | Should |
| Matching fossils | Finds of a few land species that sit an ocean apart today and join up as time runs back | The continents were once joined | Should |
| Today’s motion | Arrows from GPS stations | Plates are moving now, about as fast as fingernails grow | Should |
| Hotspot trails | Island chains with their ages, such as Hawaii | Plates slide over long-lived sources of heat | Later |
| Rock magnetism sites | Places where ancient latitude has been measured | How positions older than the ocean floor are known | Later |

Fossil candidates are the classic set: Mesosaurus, Glossopteris, Lystrosaurus and Cynognathus, with finds taken from the Paleobiology Database.

### 3. A sources line and drawer

A one-line credit is always on screen and changes with the view. Example: “Plate motion: Cao et al. 2024 · Coastlines: Scotese & Wright 2018.”

Tapping it opens a drawer. For each dataset in view it lists the authors, year and licence, what the site did to the data, and two links: the paper and the data download.

### 4. A methods page

One plain-language page has two halves: “How scientists know” and “How this site was made.” It also carries known limits, dataset versions, a change log and a way to report an error.

### How the futures are explained

The near future is today’s measured motion carried forward. Further out, the answer depends on where new subduction zones form, so the site shows four published scenarios instead of one forecast.

| Scenario | Core assumption | Outcome |
| --- | --- | --- |
| Novopangaea | The Atlantic keeps widening and the Pacific keeps closing | A supercontinent on the far side of the globe from Pangaea |
| Pangaea Ultima | The Atlantic stops widening and closes | The Americas rejoin Europe and Africa |
| Aurica | The Atlantic and the Pacific both close, and a new ocean opens through Asia | One landmass near the equator, about 250 Myr ahead |
| Amasia | The continents keep drifting north | All but Antarctica gather near the North Pole, about 200 Myr ahead |

Scenario outlines follow [the summary by Green, Davies and Duarte](https://www.weforum.org/stories/2018/12/what-planet-earth-might-look-like-when-the-next-supercontinent-forms-four-scenarios/); timings for Aurica and Amasia follow [NASA’s account of the climate study](https://www.nccs.nasa.gov/node/552).

Those authors consider Novopangaea the most likely, because it only extends present motion. The site reports that view on the scenario card and does not rank the scenarios itself.

### Rule for explainer text

Every factual sentence in an explainer, story or card carries a reference. Candidate plain-language references include the USGS book [This Dynamic Earth](https://pubs.usgs.gov/gip/dynamic/developing.html) and the papers behind each dataset.

## Data and science

v1 can be built from open, citable datasets. One licence limits commercial use of the future scenarios, and three smaller datasets are still to choose.

| Layer | Dataset | Coverage | Licence | Get the data |
| --- | --- | --- | --- | --- |
| Plate motion and plate boundaries (the spine) | Cao et al. 2024, full-plate model | 1,800 Ma to today | CC BY 4.0 | [Zenodo](https://zenodo.org/records/13628813) |
| Cross-check model | Müller et al. 2022 | 1,000 Ma to today | Paper is CC BY 4.0; data licence to confirm | [Zenodo](https://zenodo.org/records/13636799) |
| Ancient land, sea and ocean depth | Scotese & Wright 2018, PaleoDEMs | 540 Ma to today, every 5 Myr, 1° grid | CC BY 4.0 | [Zenodo](https://zenodo.org/records/5460860), [EarthByte](https://www.earthbyte.org/paleodem-resource-scotese-and-wright-2018/) |
| Future scenarios | Davies, Green & Duarte 2018 | Four scenarios; time steps to inspect | CC BY-NC 3.0 | [Mendeley Data](https://data.mendeley.com/datasets/342zcbtvw9/1) |
| Seafloor age through time | Age grids released with Müller et al. 2022 | To inspect | To confirm | [Zenodo](https://zenodo.org/records/13636799) |
| Fossil finds | Paleobiology Database | Global | CC BY 4.0 | [paleobiodb.org](https://paleobiodb.org) |

Licences were read on 21 December 2026 from each dataset’s own record, except the Paleobiology Database’s, which comes from its GBIF listing. Still to choose in Phase 0: a GPS station velocity set, a city gazetteer, and modern coastlines and borders.

Reconstruction runs offline with the [GPlates](https://gplates.org/) tools. The public [GPlates Web Service](https://gws.gplates.org/) is an independent check: on 21 December 2026 it returned reconstructed points and listed 15 models, the Cao 2024 model among them.

### One model moves everything

Cao et al. 2024 is the recommended spine, the single model that moves every layer.

- It is the newest full-plate model, with plate boundaries as well as continents.
- Its licence allows reuse with credit.
- It is given in a paleomagnetic reference frame, so positions are relative to Earth’s spin axis. That is what a latitude readout means.
- It reaches 1,800 Ma, so the time span can grow later without a change of model.

Müller et al. 2022 uses a mantle reference frame, built for studying the deep Earth. Phase 0 compares the two at test points before the choice is final.

### One reference frame for coastlines and motion

The PaleoDEMs were made with Scotese’s own plate model. Drawn unchanged beside another model’s motion, coastlines and continents disagree, which is the mismatch Pangea Earth and World Evolution both note.

The build step moves each PaleoDEM slice back to present-day coordinates using Scotese’s published rotations. The site then moves every layer with the spine model, so coastlines and motion cannot disagree.

- **Limit:** ocean floor that has since sunk into the mantle has no present-day position. Ancient deep oceans are drawn from the spine model’s own plates, in a plainer style.
- **Fallback:** if seams at plate edges look poor, v1 blends PaleoDEM snapshots as World Evolution does and says so.

### What the sea history can and cannot say

The strip is built by sampling the PaleoDEM at the pin’s position in every slice.

- **Reach.** It covers 540 Ma to today. Before that there is no coastline data and the strip is blank.
- **Precision.** Slices are 5 Myr apart on a grid of about 110 km. The answer is sound for a region and uncertain for one town near an old shoreline.
- **Near the shoreline.** Where neighbouring grid cells disagree, the strip shows a third state instead of choosing land or sea.
- **Short floodings.** Sea-level swings shorter than the 5 Myr step are not recorded.
- **The future.** The scenarios describe where continents go, not where shorelines sit, so the strip ends at today. Phase 0 confirms this when the scenario files are inspected.
- **Sea level and ice.** Flooding driven by melting ice is a separate question with separate data. It is out of scope for v1.

### Honesty rules

1. **One sources manifest.** A single file lists each dataset’s citation, licence, version, retrieval date and processing steps. The sources drawer and methods page are generated from it, so credits cannot drift from the data.
2. **Labelled invention.** Anything interpolated, extrapolated or stylised, such as land colour or lighting, is labelled in the interface.
3. **Honest precision.** Latitude is shown to the nearest degree at most. No east-west number is shown where only latitude is constrained. Zoom stops where a 1° grid, about 110 km, stops holding up.
4. **No machine-written facts at run time.** Place stories are fixed templates filled from data. Explainers are checked by a person against their references.
5. **Corrections in public.** A change log and a “report an error” link are on the methods page.

## Design direction

The globe is the product and the interface recedes. The look is stylised and confident, not fake-photographic.

- **Stylised, not photographic.** The data is about 100 km coarse, so satellite-style detail would be invented. Relief shading, soft colour and a thin atmosphere carry the look.
- **Style carries confidence.** Three drawing levels: full relief and colour from 540 Ma to today, flat tones from 1,000 to 540 Ma, and a pencil-like sketch for the future.
- **A look of its own.** Pangea Earth, World Evolution and Chrono·Earth all use dark navy panels with teal or blue accents. A Drifting Plates screenshot should be recognisable without its logo.
- **Phone-first layout.** The globe fills the screen, the timeline sits within thumb reach, and one bottom sheet holds everything else.
- **Plain words.** “250 million years ago”, not “250 Ma”. Period names are secondary labels.
- **Gentle motion.** The camera follows the pin smoothly. A reduced-motion setting replaces camera flights with cuts.

The visual direction is chosen from three mock-ups of one screen: globe, timeline and pin readout.

## Technical approach

Drifting Plates is a static site. All science is computed offline, and the browser only rotates and draws.

### Build pipeline

1. Download pinned versions of each dataset and verify checksums.
2. With pyGPlates, export every plate’s rotation at each 1 Myr step, plus plate outlines and boundary lines.
3. Move the PaleoDEM slices to present-day coordinates, classify land, shallow sea, deep ocean and ice, and pack them as textures.
4. Convert the four future scenarios the same way.
5. Write compact binary files and the sources manifest.
6. Run the accuracy checks and fail the build on any miss.
7. Publish the static files to a CDN.

### In the browser

- **A custom Three.js globe.** Every point of the surface knows its plate. The graphics chip rotates each plate to its place at the chosen time, blending between 1 Myr steps.
- **Pins share the maths.** A pin uses the same rotations as its continent, so the two cannot drift apart.
- **No backend.** Nothing calls an outside science service while the site runs, and place search uses a bundled city list.
- **Why not Cesium.** Pangea Earth is built on it. A custom globe gives full control of the stylised shading and a smaller download.

### Performance targets

- First interactive view within 3 seconds on a mid-range phone on mobile data.
- Initial download under 2.5 MB, with deep-time data loaded on demand.
- 60 frames per second as the target and 30 as the floor.

### Accuracy checks

- **Point test.** 500 places at 20 ages are reconstructed by the site’s code and by pyGPlates. The build fails if any pair differs by more than 10 km.
- **Independent check.** A sample of those points is compared with the GPlates Web Service.
- **Known events.** A short list of textbook facts must hold, for example that South America and Africa fit together at 150 Ma. The list is agreed in Phase 0.
- **Picture test.** Screenshots at 12 key ages are compared with the previous build.
- **Expert read.** One working geoscientist reviews the methods page, scenario cards and stories before launch.

### Access and privacy

- Keyboard control, screen-reader text for readouts and stories, and colour-blind-safe palettes.
- No accounts. Device location never leaves the device. Analytics run without cookies.

## Out of scope for v1

v1 does one thing: follow places through time with the evidence attached. These are left out on purpose.

- A physics simulation of the mantle or the plates.
- Research features: uploading data, editing models, exporting reconstructions.
- Life-history content beyond the evidence layers, such as dinosaur finds, climate or extinction events.
- Time before 1,000 Ma.
- Future shorelines, and sea-level change driven by ice.
- Accounts, comments and ads.
- Native apps.
- A chatbot or machine narration.
- Languages other than English.

## Phases, risks and open decisions

The work runs in five phases, and each ends at a gate that must pass before the next begins.

![Roadmap: five phases, each closed by a gate](img/roadmap.svg)

Gates in full: Phase 0 ends when the site’s own maths matches pyGPlates. Phase 1 ends when a newcomer gets a personal answer within 10 seconds on a phone. Phase 2 ends when coastlines and motion show no seams. Phase 3 ends when test readers describe the future as scenarios, not a forecast. Phase 4 ends when every accuracy and performance check passes.

### Risks

| Risk | Effect | Response |
| --- | --- | --- |
| The future scenario data is licensed for non-commercial use only | Ads, sponsorship or a paid tier could not sit beside it | Keep the site non-commercial, or ask the authors for permission before launch |
| The scenario files have not been inspected yet | They may be too coarse or need rework | Inspect in Phase 0. Fall back to the near-future track plus illustrated scenario cards |
| Moving PaleoDEMs into the spine model’s frame leaves seams | Visible gaps at plate edges | Fill and blend. Fall back to snapshot blending |
| A future view is taken for a forecast | Lost trust and criticism from scientists | Sketch style, scenario names, scenario cards and the forked timeline |
| World Evolution adds pins or futures | The feature gap narrows | Compete on design, the place hook, sourcing and speed |
| Poor frame rates on phones | The main audience gets a weak experience | Targets enforced in the build, plus a low-detail mode |
| The name is hard to find by search | Results for “drifting” are mostly car games | Always pair the name with a descriptive title. Run a trademark search before launch |

### Open decisions

1. **Commercial or not.** Any plan for ads, sponsors or a paid tier decides whether the future scenario data can be used as it is.
2. **Time span for v1.** Recommended: 1,000 Ma. Alternatives: 540 Ma, where every view has real coastlines, or 1,800 Ma.
3. **Where the fork begins.** Candidates are +10, +25 or +50 Myr. Phase 0 informs the choice.
4. **Open source.** Recommended: publish the code and the data pipeline, which backs the sourcing promise.
5. **Languages.** Recommended: English only at launch.
6. **Name.** Settled as Drifting Plates. A trademark search is still to do before launch.

## Sources

Opened and read on 21 December 2026:

- Sites tested: [Pangea Earth](https://turtlebotdev.github.io/pangea-earth/), [Ancient Earth](https://dinosaurpictures.org/ancient-earth), [World Evolution](https://danieltedwards.github.io/world-evolution/), [Chrono·Earth](https://hoai2k.github.io/earth/) (present-day view only)
- Data records: [Cao et al. 2024](https://zenodo.org/records/13628813), [PaleoDEMs on Zenodo](https://zenodo.org/records/5460860), [PaleoDEMs on EarthByte](https://www.earthbyte.org/paleodem-resource-scotese-and-wright-2018/), [Davies, Green & Duarte 2018](https://data.mendeley.com/datasets/342zcbtvw9/1)
- Explainers: [four scenarios for the next supercontinent](https://www.weforum.org/stories/2018/12/what-planet-earth-might-look-like-when-the-next-supercontinent-forms-four-scenarios/), [USGS, This Dynamic Earth](https://pubs.usgs.gov/gip/dynamic/developing.html)

Seen in search results only, to open in Phase 0: [Müller et al. 2022 data](https://zenodo.org/records/13636799), [NASA on Aurica and Amasia](https://www.nccs.nasa.gov/node/552), [USGS on plate speeds](https://www.usgs.gov/faqs/how-fast-do-tectonic-plates-move), [Paleobiology Database on GBIF](https://demo.gbif.org/dataset/bb5b30b4-827e-4d5e-a86a-825d65cb6583/citations).
