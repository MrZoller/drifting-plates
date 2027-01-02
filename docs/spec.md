# Drifting Plates: product spec

1 January 2027 · Chris Zoller

> Exported on 1 January 2027 from the working doc, which is kept privately. Re-export this file when the doc changes.

## Summary

Drifting Plates is a 3D globe that lets anyone follow any place on Earth from a billion years ago, through today, into four possible futures, and shows how sure science is at every step.

- **Promise to the visitor:** pick a place, watch where it has been and where it may go, and see how we know.
- **Audience:** curious people, teachers and students. Free and non-commercial, no account, built for a phone first.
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
| Plates and their boundaries | Not shown | Not shown | Not shown | A plates view with boundaries and motion |
| Future | None | One extrapolation to +100 Myr | None | Four published scenarios, to +200 or +250 Myr |
| Sourcing and confidence | Credits panel | Notes page that states its limits | “What’s real and what’s stylised” notes | In the timeline and on every layer, with links to the data |
| Time span | 1,000 Ma | 300 Ma | 4,500 Ma (plate model to 1,800 Ma) | 1,000 Ma |
| Overall feel | Best-looking globe, older interface | Clean interface, soft globe | Most complete, dense like a dashboard | Calm, one action at a time, phone-first |

Tested on 21 December 2026. The “feel” row is a judgment from screenshots, not from long use.

World Evolution is the benchmark on substance. It already has smooth motion, ancient terrain and honest notes, and it calls itself Phase 1. Drifting Plates cannot win on a feature list alone.

### Six things done together

1. **Any place, followed through all of time.** A pin anywhere, a trail, plain readouts, and a strip showing when that spot was under the sea. No site does this for a free choice of place with continuous motion.
2. **A future that is published science.** Four named scenarios on a timeline that forks. Only Pangea Earth shows a future, and its own notes call it an illustration.
3. **Evidence inside the experience.** A confidence band, evidence you can switch on, and linked sources at every moment.
4. **One consistent picture.** Coastlines and motion share one reference frame. Pangea Earth and World Evolution both note mismatches between theirs.
5. **Calm, fast, phone-first design with a character of its own.** One planet, one timeline, one prompt, in a look and voice no other site shares.
6. **The why, not only the what.** Short cards say what a feature is, why it happens and how we know, opened from the thing itself.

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

Seven rules settle most design arguments before they start.

1. **Place before theory.** The first thing a visitor does is choose a place. Explanation follows curiosity.
2. **One planet, one timeline, one obvious next step.** Few controls. Extra layers stay out of sight until asked for.
3. **Never look more certain than the science.** Drawing style gets plainer as confidence drops, in the deep past and in the future.
4. **Every layer names its source.** If something is on screen, one tap shows who published it, and a link leads to the data.
5. **Replay, do not invent.** Nothing is drawn without a published dataset behind it. Anything stylized or extrapolated is labeled as such.
6. **Fast on a phone.** A visitor on a mid-range phone and mobile data gets the full experience.
7. **Unmistakably itself.** The site has its own look, its own voice and a few small surprises. A screen that could belong to any other site is not finished.

## The experience

The first 30 seconds deliver the whole idea: a place, its journey, and a way to ask how we know.

1. A lit, slowly turning globe at the present day appears within 3 seconds, with one prompt: “Pick a place.”
2. The visitor types a city or allows the device location. A tap on the globe drops a pin too, but time waits: a tap is often a way of looking for a place, so its card offers “Into the past” and the run starts when asked.
3. A pin drops. Time runs back to 250 million years ago in about 8 seconds while the camera follows the pin and a trail draws behind it.
4. Playback rests at Pangaea with a one-line readout, as every later run back from today does. Sample wording, not real data: “250 million years ago this spot was near 30° south, on dry land, deep inside Pangaea.”
5. Three next steps are offered: go further back, go into the future, or open “How do we know?”

A sea history strip for the pin is now on screen, showing at a glance when that spot was under water. After that the visitor is in the core loop: move through time, watch the pin, tap anything to see its evidence. Guided stories are there for people who prefer to be shown.

### The timeline

The timeline is the main control and the signature of the product. It carries three things at once: the geologic periods, a confidence band, and a future that forks. Once a pin is placed it gains a fourth: that place’s sea history.

![Timeline concept: one past with a confidence band, the pin's sea history, and a fork into four futures](img/timeline-concept.svg)

The past is one line with a confidence band beneath it. At today the line runs on briefly as a single track, then splits into the four published scenarios. The lowest strip belongs to the pin and shows when that place was land or sea; the pattern drawn is an example, not real data. It stops at today, because the scenarios describe where continents go, not where shorelines sit.

### Narrated stories

A guided story can be listened to as well as read. Narration is a Should for v1, and every story is complete without it.

- **Recorded ahead.** Each step’s audio is made once from the checked script, using a text-to-speech voice from ElevenLabs. Nothing is generated while a visitor is on the site.
- **Off until asked.** Sound never starts by itself. A Listen control turns it on, and the choice is kept on that device.
- **Same words on screen.** The step text is the script, so nothing is said that cannot also be read.
- **In step with the globe.** The audio sets the length of each step, and pausing it pauses the motion.
- **One narrator.** One voice reads every story, in the site’s plain-spoken tone.
- **Checked like any other text.** A person checks each script against its references before it is recorded. A changed script is recorded again.
- **Said plainly.** The methods page says the voice is synthetic.

Video versions are a possible later step: each narrated story recorded from the site as a short video. They would carry no ads, in line with the non-commercial decision.

## Features for v1

v1 is five groups of features. Must items define the launch, Should items follow if time allows, and Later items are parked.

| Area | Feature | Priority |
| --- | --- | --- |
| Globe and time | Smooth motion from 1,000 Ma to +200 or +250 Myr, depending on the scenario. Each plate’s rotations are stored as keyframes and blended between | Must |
| Globe and time | Land, shallow sea, deep ocean and ice that change with time, from 540 Ma to today | Must |
| Globe and time | See-through oceans: the sea floor is drawn in shaded relief under a thin water tint, so ridges and trenches show at a glance | Must |
| Globe and time | Surviving sea floor carried back: ocean floor that still exists keeps its measured shapes as it moves back in time, and floor since lost is one plain tone. Built before launch | Should |
| Globe and time | Plainer drawing before 540 Ma, where only continental blocks are known | Must |
| Globe and time | Play at three speeds, scrub and step controls, plus jump buttons for about 8 named moments | Must |
| Globe and time | The equator, latitude circles and both poles, each with a short axis pin, drawn to keep visitors oriented; the latitude lines can be turned off. Faint modern coastlines and borders, on by default | Must |
| Globe and time | Plates view: one toggle fades the terrain and shows each plate, its boundaries by type, and streaks for direction and speed. Outlines, pins, trails and labels stay | Must |
| Globe and time | Sea floor colored by age in the plates view: a second switch there colors the sea floor that survives today by its age at the moment shown, from a published grid of today’s ages, with a key. Built on 31 December 2026 | Should |
| Globe and time | Cross-section cards: a labeled drawing of what happens at each kind of boundary, on that boundary’s why card. Built on 1 January 2027 for ridge, trench, fault and collision. A card opens from the boundary’s word in the plates view’s key, not from a tap on its line, because a tap on the globe drops a pin | Should |
| Globe and time | Why cards: about 20 short cards, each opened from the thing it explains, saying what it is, why it happens and how we know. The four boundary cards and the five feature cards were built on 1 January 2027 | Should |
| Globe and time | Lens: a draggable circle that reveals the plates view inside it | Later |
| Follow a place | Add a pin by searching for a city, town or country, by tap or by device location. A country offers its capital. Search uses a bundled list, so nothing typed leaves the device | Must |
| Follow a place | Trail showing the pin’s whole path, colored by age | Must |
| Follow a place | Readout at any time: latitude, and whether the spot was land, shallow sea, deep ocean or ice | Must |
| Follow a place | Sea history strip: a band for the pin showing dry land, shallow sea or deep ocean from 540 Ma to today, with a “near the shoreline” state where the data cannot decide | Must |
| Follow a place | Sea summary: one line computed from the data, giving how long the spot spent under water and when it last surfaced | Must |
| Follow a place | “This ground did not exist yet” state for young crust, such as volcanic islands | Must |
| Follow a place | Speed and total distance traveled: how fast the place was moving and how far it has come, measured against the deep mantle and given for the last 180 million years. Built on 27 December 2026 | Should |
| Follow a place | Pick one for me: for a visitor with no place in mind, a link on the card pins a city and turns the globe to it. It is drawn on the device from about 840 places, capitals and the seats of states and provinces, spread over the world so that no country takes one draw in ten, and never from the same part of the world or the same plate twice in a row. No run sets off, time stays where it is, and nothing is kept. Not in the first spec: asked for and built on 28 December 2026 | Should |
| Follow a place | The moments a place’s card names: at today the card says when a pinned place was last under the sea and whether an ice sheet ever covered it, and the words that name those moments are links. Pressed, time runs there, and the card says of that time what the link said. The card is laid out exactly as before. A moment older than the ground the plate model follows stays plain words. Not in the first spec: asked for and built on 28 December 2026 | Should |
| Follow a place | Distance between two pins through time, past and future, such as Florida and West Africa | Should |
| Follow a place | Up to three pins at once, to compare places | Should |
| Follow a place | Place story: a history of the pin in three to seven steps, assembled from its data by fixed templates and played as a guided story, opened from the place’s name on its card. A place whose record gives fewer than three steps has none. Built on 28 December 2026 | Should |
| Follow a place | Model spread: ghost markers where other published models put the same spot | Later |
| Futures | One track to +25 Myr, the path three scenarios share. Novopangaea, when chosen, moves Australia and Antarctica its own way from today | Must |
| Futures | A fork at +25 Myr into four named scenarios. The visitor picks one. Two end at +200 Myr and two at +250 Myr | Must |
| Futures | Scenario cards: the assumption, the reference, and what would have to happen | Must |
| Futures | Sketch-style drawing for every future view | Must |
| Futures | Future plate boundaries drawn as sketches that change by time slice. The data has no moving boundaries for the future. Built before launch | Should |
| Stories | Two guided stories at launch: “Pangaea breaks apart” and “How we know” | Must |
| Stories | More stories. Before launch: “Four futures”, down each scenario from the fork, and “A sea across Texas”, on the sea history. After launch, one at a time: a story for whatever place is pinned, built from fixed templates filled with that place’s own data (built on 28 December 2026: the place story, under Follow a place); India’s run into Asia (built on 29 December 2026); ice at the poles (built on 29 December 2026); before Pangaea (built on 29 December 2026). The Atlantic’s opening and Australia’s parting from Antarctica are steps of “Pangaea breaks apart” and get no story of their own | Should |
| Stories | Narration for guided stories: recorded ahead from the checked script in one voice, off until the visitor turns it on, with the same words on screen | Should |
| Stories | Video versions of the narrated stories, recorded from the site | Later |
| Sharing | Every view has a link that restores time, camera, pins and scenario | Must |
| Sharing | A preview for each link copied from Share: its title names the place and time, and its picture is the globe of about that time, turned to the place’s side of the Earth. Built on 27 December 2026. The postcard itself as the picture is not built, because the host cannot draw the globe | Should |
| Sharing | Save the postcard as an image, from the same Share control that copies the link. Built on 27 December 2026 | Should |
| Sharing | Embed mode for classrooms and articles; clip export | Later |

## How we know

Sourcing and confidence live in four places inside the main view, so “how do we know?” is always one tap away.

### 1. A confidence band on the timeline

A strip under the timeline shows how well each period is known. Tapping it explains why in two sentences.

| Period | Main evidence | What it pins down | Shown as |
| --- | --- | --- | --- |
| Today | Satellite positioning (GPS) | Plate speeds and directions, [to a fraction of a millimeter per year](https://www.usgs.gov/faqs/how-fast-do-tectonic-plates-move) | Highest |
| Back to roughly 180 Ma | Magnetic stripes in the ocean floor that still exists | How plates moved relative to each other, east-west included | High |
| Roughly 180 to 540 Ma | Magnetism frozen in continental rocks; matching rocks and fossils | Latitude and orientation. East-west position is inferred | Medium |
| 540 to 1,000 Ma | Sparse rock magnetism; ages of old mountain belts | The broad arrangement. Published models differ | Low |
| Near future | The path three of the four published scenarios share, to +25 Myr | Likely positions, for a limited time | Medium |
| Far future | Assumptions about where new subduction zones start | A set of scenarios, not a forecast | Speculative |

The 180 Ma boundary is the approximate age of the oldest surviving ocean floor. Phase 0 confirms it against the seafloor age data.

### 2. Evidence you can switch on

Each evidence layer is real data tied to one claim, shown on the globe at the moment it matters.

| Layer | What the visitor sees | Claim it supports | Priority |
| --- | --- | --- | --- |
| Seafloor age | Ocean floor colored by age, youngest at the ridges. Built on 31 December 2026 as “Sea-floor age” in the plates view | Oceans grow outward from ridges, and the floor records it | Should |
| Matching fossils | Finds of a few land species that sit an ocean apart today and join up as time runs back | The continents were once joined | Should |
| Today’s motion | Arrows from GPS stations | Plates are moving now, about as fast as fingernails grow | Should |
| Hotspot trails | Island chains with their ages, such as Hawaii | Plates slide over long-lived sources of heat | Later |
| Rock magnetism sites | Places where ancient latitude has been measured | How positions older than the ocean floor are known | Later |

Fossil candidates are the classic set: Mesosaurus, Glossopteris, Lystrosaurus and Cynognathus, with finds taken from the Paleobiology Database.

### 3. A sources line and drawer

A one-line credit is always on screen and changes with the view. Example: “Plate motion: Cao et al. 2024 · Coastlines: Scotese & Wright 2018.”

Tapping it opens a drawer. For each dataset in view it lists the authors, year and license, what the site did to the data, and two links: the paper and the data download.

### 4. A methods page

One plain-language page has two halves: “How scientists know” and “How this site was made.” It also carries known limits, dataset versions, a change log and a way to report an error.

### 5. Who makes it, and on what terms

The site says plainly whose it is, in the way SA Zips does. A footer line reads “A project by Chris Zoller” and leads to a short About page. That page says who makes the site and why, that it is a personal project run on his own time, that it is independent of the researchers whose data it uses, that it has no ads and nothing for sale, and how to get in touch. It links to the code.

The Sources sheet ends with the site’s own terms: the code is open source under MIT and the writing is CC BY 4.0, with a link to the public repo and its notice of licenses. Each dataset’s license already shows beside its credit.

Both are Musts for launch. They are built in Phase 4, when the repo is made public. Added on 25 December 2026.

### How the futures are explained

To 25 million years ahead, three of the four published scenarios follow one shared path. Novopangaea already moves Australia and Antarctica its own way. Further out, the answer depends on where new subduction zones form, so the site shows four published scenarios instead of one forecast.

| Scenario | Core assumption | Outcome |
| --- | --- | --- |
| Novopangaea | The Atlantic keeps widening and the Pacific keeps closing | A supercontinent on the far side of the globe from Pangaea |
| Pangaea Ultima | The Atlantic stops widening and closes | The Americas rejoin Europe and Africa |
| Aurica | The Atlantic and the Pacific both close, and a new ocean opens through Asia | One landmass near the equator, about 250 Myr ahead |
| Amasia | The continents keep drifting north | All but Antarctica gather near the North Pole, about 200 Myr ahead |

Scenario outlines follow [the summary by Green, Davies and Duarte](https://www.weforum.org/stories/2018/12/what-planet-earth-might-look-like-when-the-next-supercontinent-forms-four-scenarios/); timings for Aurica and Amasia follow [NASA’s account of the climate study](https://www.nccs.nasa.gov/node/552).

Those authors consider Novopangaea the most likely, because it only extends present motion. The site reports that view on the scenario card and does not rank the scenarios itself.

### Why it happens

The four parts of this section cover the evidence. Why cards cover the cause, and they are a Should for v1. Each card opens from the thing it explains and gives three short answers. Each period also has a short note beside its name, saying what lived then and what the world was like, with a link to read more. The notes were added in Phase 1 and need the same expert read as the cards.

- **What is this?** One or two sentences.
- **Why does it happen?** Three or four sentences, with a small diagram where it helps.
- **How do we know?** One sentence, with a link to the evidence layer or the source.

The set is fixed before writing starts, at 20 to 30 cards. A starting list:

| Group | Cards |
| --- | --- |
| Boundaries | Ridge, trench, sliding fault, collision zone |
| Features | Hotspot chain, mountain belt, rift valley, island arc, shallow sea on a continent |
| Times | Why Pangaea formed, why it broke apart, why seas ran high in the Cretaceous, ice ages and sea level |
| The engine | What moves the plates, why plates move at different speeds, why sea floor is young and continents are old |

With the four scenario cards, that makes 20.

- **Attached, not separate.** A card opens from a boundary, a feature, a period on the timeline or a scenario. There is no separate learning section.
- **Periods and features, not places.** The data says when a pin was under water, not why. A pin’s readout links to the card for that period or feature. Built on 1 January 2027 for a shallow sea: where a pin’s sentence says the place lay under one, those words open the card.
- **Diagrams are shared.** A boundary’s card carries its cross-section diagram.
- **Unsettled science is labeled.** Where researchers still disagree, such as on how much each force contributes to moving the plates, the card says so.
- **Same checks as all explainer text.** Every factual sentence has a reference, and a person checks it.

### Rule for explainer text

Every factual sentence in an explainer, story or card carries a reference. Candidate plain-language references include the USGS book [This Dynamic Earth](https://pubs.usgs.gov/gip/dynamic/developing.html) and the papers behind each dataset.

## Data and science

v1 can be built from open, citable datasets. The future scenarios are licensed for non-commercial use, which matches the site, and three smaller datasets are still to choose.

| Layer | Dataset | Coverage | License | Get the data |
| --- | --- | --- | --- | --- |
| Plate motion and plate boundaries (the spine) | Cao et al. 2024, full-plate model | 1,800 Ma to today | CC BY 4.0 | [Zenodo](https://zenodo.org/records/13628813) |
| Cross-check model, and the mantle frame a pin’s speed and distance are measured against | Müller et al. 2022 | 1,000 Ma to today | CC BY 4.0, confirmed in Phase 0 | [Zenodo](https://zenodo.org/records/13636799) |
| Ancient land, sea and ocean depth | Scotese & Wright 2018, PaleoDEMs | 540 Ma to today, every 5 Myr, 1° grid | CC BY 4.0 | [Zenodo](https://zenodo.org/records/5460860), [EarthByte](https://www.earthbyte.org/paleodem-resource-scotese-and-wright-2018/) |
| Future scenarios | Davies, Green & Duarte 2018 | Four scenarios; time steps to inspect | CC BY-NC 3.0 | [Mendeley Data](https://data.mendeley.com/datasets/342zcbtvw9/1) |
| Seafloor age | Seton et al. 2020, the present-day age grid | Today’s sea floor, a value every 6 arc-minutes; the globe carries it back on the plates | CC BY 4.0, by the LICENSE.txt at the top of the dataset’s folder | [EarthByte](https://earthbyte.org/a-global-dataset-of-present-day-oceanic-crustal-age-and-seafloor-spreading-parameters/) |
| Fossil finds | Paleobiology Database | Global | CC BY 4.0 | [paleobiodb.org](https://paleobiodb.org) |

Licenses were read on 21 December 2026 from each dataset’s own record, except the Paleobiology Database’s, which comes from its GBIF listing, and the age grid’s, which was read on 31 December 2026 from the LICENSE.txt at the top of its download folder. The city list is GeoNames, places of 15,000 people or more, under CC BY 4.0; that license was read from the readme in its download folder on 24 December 2026. Phase 0 recommended sources for three more small datasets, which are still to confirm: a GPS station velocity set, modern coastlines and borders, and a present-day sea floor depth grid.

Reconstruction runs offline with the [GPlates](https://gplates.org/) tools. The public [GPlates Web Service](https://gws.gplates.org/) is an independent check: on 21 December 2026 it returned reconstructed points and listed 15 models, the Cao 2024 model among them.

### One model moves everything

Cao et al. 2024 is the recommended spine, the single model that moves every layer.

- It is the newest full-plate model, with plate boundaries as well as continents.
- Its license allows reuse with credit.
- It is given in a paleomagnetic reference frame, so positions are relative to Earth’s spin axis. That is what a latitude readout means.
- It reaches 1,800 Ma, so the time span can grow later without a change of model.

Müller et al. 2022 uses a mantle reference frame, built for studying the deep Earth. Phase 0 compared the two at 20 test cities and confirmed Cao et al. 2024. Its latitudes match the rock record, and the mantle frame’s do not: that frame puts Britain 15° north of the equator at 400 Ma. Its mantle frame is used for one thing, added on 27 December 2026: a pin’s speed and distance. Against the spin axis the whole Earth also turns as one piece, so a speed measured along the globe’s own trail is not the plate’s speed as it is usually given. Back to 200 Ma the two frames differ by one rotation at each moment, the same for every plate, and the site carries that rotation.

### One reference frame for coastlines and motion

The PaleoDEMs were made with Scotese’s own plate model. Drawn unchanged beside another model’s motion, coastlines and continents disagree, which is the mismatch Pangea Earth and World Evolution both note.

For the picture on the globe, the build step moves each PaleoDEM slice back to present-day coordinates using Scotese’s published rotations. The site then moves every layer with the spine model, so coastlines and motion cannot disagree. Phase 0 measured how far the two models differ: before 100 Ma they place the same spots hundreds of kilometers apart. This step is therefore its own Phase 2 task, with a seam test. A pin’s sea history does not wait on it, because it is read in the maps’ own frame.

- **Limit:** ocean floor that has since sunk into the mantle has no present-day position. Where it was, the globe shows one plain tone.
- **Fallback:** not needed. Phase 2 continues readings across the edge of a continent, where the two models disagree, and fills the cracks between plates from the same maps. The seam test meets its rule at 108 of the 109 map ages; the Phase 2 report covers the one that misses by a point.

### What the sea history can and cannot say

The strip is built by moving the pin back with Scotese’s plate model, the one the PaleoDEMs were drawn with, and sampling the PaleoDEM at that spot in every slice. The answer is exact for the data and needs no redrawing.

- **Reach.** It covers 540 Ma to today. Before that there is no coastline data and the strip is blank.
- **Precision.** Slices are 5 Myr apart on a grid of about 110 km. The answer is sound for a region and uncertain for one town near an old shoreline.
- **Near the shoreline.** Where neighboring grid cells disagree, the strip shows a third state instead of choosing land or sea.
- **Short floodings.** Sea-level swings shorter than the 5 Myr step are not recorded.
- **The future.** The scenarios describe where continents go, not where shorelines sit, so the strip ends at today. Phase 0 confirmed it: the scenario files hold outlines but no elevation.
- **Deep ocean.** Deep ocean starts at 1,000 m of water. In the maps, flooded continents and shelves are shallower than that.
- **Sea level and ice.** Flooding driven by melting ice is a separate question with separate data. It is out of scope for v1.

### What the plates view and the sea floor can and cannot show

- **Plates and boundaries come from the spine model.** Nothing in the plates view is drawn by hand. A streak shows motion as the spine model measures it, against the Earth’s spin axis; against the deep mantle or by GPS the same plates move differently, so a streak is not a textbook plate speed.
- **Older boundaries are inferred.** Ocean plates older than the surviving sea floor, roughly 180 Ma, are reconstructed from indirect evidence. They are drawn dashed, and dotted before 540 Ma, in the site’s line language.
- **The sea floor today is measured.** Ridges, trenches and seamount chains come from a present-day depth grid.
- **The sea floor of the past is partly real.** Floor that still exists is carried back on its plate with the shapes it has today, so a seamount chain that grew later rides back with it as if it had always been there. Floor that has since sunk into the mantle is one plain tone. An estimate from the PaleoDEMs was tried in Phase 2 and dropped: away from the plates, the maps’ plate model and the globe’s disagree too much to place it. Before roughly 180 Ma nearly all of the sea floor is that plain tone.
- **Relief is exaggerated.** At true scale even the deepest trench would be invisible on a globe, so heights are stretched and the methods page says by how much.
- **Cross-sections are diagrams.** A cross-section card is a labeled illustration of a boundary type, not data.
- **The interior is not shown.** Sinking slabs and mantle flow are observed only for today, so a cutaway of the past would be invention.
- **The future has sketches only.** The scenario files hold schematic ridges and subduction zones for each time slice. They do not move with the plates, so future boundaries are drawn as sketches that change from slice to slice.

### Honesty rules

1. **One sources manifest.** A single file lists each dataset’s citation, license, version, retrieval date and processing steps. The sources drawer and methods page are generated from it, so credits cannot drift from the data.
2. **Labeled invention.** Anything interpolated, extrapolated or stylized, such as land color or lighting, is labeled in the interface.
3. **Honest precision.** Latitude is shown to the nearest degree at most. No east-west number is shown where only latitude is constrained. Zoom stops where a 1° grid, about 110 km, stops holding up.
4. **No machine-written facts at run time.** Place stories are fixed templates filled from data. Explainers and narration scripts are checked by a person against their references.
5. **Corrections in public.** A change log and a “report an error” link are on the methods page.

## Design direction

The globe is the product and the interface recedes. The look is stylized and confident, not fake-photographic.

- **Stylized, not photographic.** The data is about 100 km coarse, so satellite-style detail would be invented. Relief shading, soft color and a thin atmosphere carry the look. Oceans are see-through: the sea floor is drawn in shaded relief under a thin water tint.
- **Style carries confidence.** Three drawing levels: full relief and color from 540 Ma to today, flat tones from 1,000 to 540 Ma, and a pencil-like sketch for the future.
- **A look of its own.** Pangea Earth, World Evolution and Chrono·Earth all use dark navy panels with teal or blue accents. A Drifting Plates screenshot should be recognizable without its logo.
- **Phone-first layout.** The globe fills the screen, the timeline sits within thumb reach, and one bottom sheet holds everything else.
- **Plain words.** “250 million years ago”, not “250 Ma”. Period names are secondary labels.
- **Gentle motion.** The camera follows the pin smoothly. A reduced-motion setting replaces camera flights with cuts.

### A character of its own

Drifting Plates should be recognizable from a cropped screenshot and from a single sentence of its text. Its character comes from the subject’s own materials, not from current web fashion.

**What it must not be**

- A dark “space dashboard”: navy panels, teal or blue accents, glass effects and a starfield. Pangea Earth, World Evolution and Chrono·Earth all sit here.
- A kit of identical rounded cards with soft shadows and gradient washes.
- Either of today’s stock looks: a cream page with a serif headline and a clay accent, or a near-black page with one acid accent.
- Template habits: small capital-letter labels over every heading, phrases joined by dots, arrows on buttons, emoji as icons.
- A landing page that stands between the visitor and the globe.
- Motion that performs: sections that fade and slide in, cards that lift on hover.

**Where the character comes from**

1. **One bold thing.** The globe is the only loud element. Everything around it stays quiet.
2. **Certainty has a drawn language.** Geologic maps already have one: a solid line where a boundary is known, dashed where approximate, dotted where hidden, a question mark where doubtful. The site uses it everywhere, so confidence is seen, not read.
3. **Color comes from the science.** Period colors follow the international geologic time scale, and land and sea take map tints. There is no brand gradient.
4. **Time is set in words.** “250 million years ago” is the largest type on screen.
5. **A plain-spoken guide’s voice.** Short sentences. It says “nobody knows” outright. Dry humor appears only where nothing is at stake.
6. **Motion has weight.** Nothing moves unless the visitor moves it. Time has inertia and nothing bounces.
7. **A few small rewards.** The loading mark is a tiny ridge laying down magnetic stripes. The plates lens is a geologist’s hand lens. A shared link arrives as a postcard from deep time.

| Moment | The site says |
| --- | --- |
| The data runs out | “The record ends here.” |
| Young crust | “This ground did not exist yet.” |
| An open question | “Nobody knows. Here is why.” |
| A missing page | “This page has been subducted.” |
| Never | Exclamation marks, “explore the wonders of”, emoji |

**Three directions to mock up**

| Direction | The idea | How it shows confidence | Main risk |
| --- | --- | --- | --- |
| Map sheet | A living geologic map: flat, strong map colors, black linework, a legend box for layers, sources in the margin | Solid, dashed, dotted and queried lines | Can feel technical without a warm voice |
| Relief model | A raised-relief globe on a table: matte surface, studio light, oceans like tinted resin, plates that lift out like puzzle pieces | Finished relief, then smooth clay, then a bare frame | Heavier to render, and toy-like if the lighting is wrong |
| Painted panorama | A hand-painted ocean-floor map in the mid-century tradition: brushwork, deep blues, warm land | Paint where known, pencil where inferred, blank paper beyond | Brushwork is hard to drive from data, and it must not imitate any one artist |

**How the choice is made**

- Each direction first gets a one-page plan: four to six named colors, the typefaces and their jobs, a layout sketch and its principles. A plan that matches the “must not be” list is revised before any mock-up.
- Each is then mocked up on the same four frames, at phone and desktop size: the first view, a pin with its readout and sea history strip, the plates view, and a postcard.
- Three tests decide. No-logo: is a cropped screenshot recognizable? Swap: could this interface wrap any other globe site unchanged? Read-aloud: does every sentence sound like one person talking?
- The chosen direction becomes a short design system file in the repo: color, type, line language, motion and voice, with example sentences.

**Chosen: Relief model.** Decided on 22 December 2026, after all three were mocked up on the same four screens. It suits the see-through oceans and the plates view best. One thing is taken from Map sheet: lines on the timeline, on plate boundaries and on trails are solid where known, dashed where approximate and dotted where inferred. The globe’s surface still steps from finished relief to smooth clay to a bare frame. The three tests are still to run on the built site.

## Technical approach

Drifting Plates is a static site. All science is computed offline, and the browser only rotates and draws.

### Build pipeline

1. Download pinned versions of each dataset and verify checksums.
2. With pyGPlates, sample every plate’s rotation every 0.25 Myr and keep the keyframes each plate needs, so that blending stays within 1 km. Export plate outlines and boundary lines.
3. Classify each PaleoDEM slice as land, shallow sea, deep ocean or ice, with deep ocean starting at 1,000 m. Pack two things: small maps in Scotese’s own frame, with his rotations, for pin sea histories; and textures moved to present-day coordinates for the globe.
4. Convert the four future scenarios the same way, each to where its data ends, with their schematic boundary lines for each time slice.
5. Write compact binary files and the sources manifest.
6. Run the accuracy checks and fail the build on any miss.
7. Commit the data bundle. Cloudflare builds the site from the repository and deploys it.

### In the browser

- **A custom Three.js globe.** Every point of the surface knows its plate. For each frame the site blends every plate’s keyframes to the chosen time, about 500 small sums, and hands the graphics chip one rotation per plate.
- **Pins share the math.** A pin uses the same rotations as its continent, so the two cannot drift apart.
- **No backend.** Nothing calls an outside science service while the site runs, and place search uses a bundled city list.
- **Why not Cesium.** Pangea Earth is built on it. A custom globe gives full control of the stylized shading and a smaller download.

### Hosting

The site is hosted on Cloudflare as static files, built from the repository, with the data bundle in the repository too. The hosting guide in the repository has the setup.

- **App.** HTML, code and styles deploy as a static site on Cloudflare Workers, which Cloudflare now recommends over Pages for new projects. Cloudflare builds it from the repository on every push to the main branch.
- **Data bundles.** The precomputed rotations and textures are committed to the repository and deploy with the app. The built site serves them from a folder named after their contents, so a browser can keep them for a year, a rebuilt bundle gets a new address by itself, and a deploy that changes only code leaves the data addresses alone. An earlier draft put them in R2. At 7 MB in 25 files that was not worth a second address and an upload key, and it was changed in Phase 4.
- **Raw datasets.** Pinned copies of the source downloads will be kept in R2, so builds are repeatable and do not depend on the source archives being reachable. This is not set up yet.
- **Fit.** A Pages site allows [25 MiB per file and 20,000 files on the free plan](https://developers.cloudflare.com/pages/platform/limits/). R2’s free tier covers [10 GB, with no charge for downloads](https://developers.cloudflare.com/r2/pricing/). Phase 0 measured the generated data at far below both: under 1 MB for plate motion and about 42 MB for all 109 land-and-sea pictures. As built, the whole bundle is 7 MB.
- **One exception to “no backend”.** A preview for each link copied from Share is made by a small script at the edge, built on 27 December 2026. Such a link carries its place and time before the # sign, where the host can read them. The script answers with the site’s page, the few lines an app reads for a preview rewritten, and those lines point at a picture made ahead of time. It works nothing out from the plate model and writes nothing down. A visitor who saves the postcard gets one in the same design, drawn in their own browser and sent nowhere: built on 27 December 2026. The same script answers for any address that has no file, so that a “not found” is never kept by a browser. Nothing else runs server-side.
- **Narration audio.** One compressed file per story step, stored in R2 and fetched only after a visitor turns sound on.

### Devices and browsers

Drifting Plates is one responsive web app for phones, tablets and computers. Phones set the design, and larger screens get more room, not different features.

| Screen | Layout | Input |
| --- | --- | --- |
| Phone, upright | Globe fills the screen, timeline at the bottom, one bottom sheet | Drag to turn, pinch to zoom, two fingers to tilt |
| Tablet, or phone on its side | The same, with the sheet docked at the side | The same touch gestures |
| Laptop or desktop | Globe centered, a side panel for readouts and sources, timeline across the bottom | Mouse drag and wheel. Arrow keys move through time and space plays or pauses |

- **Touch alone, or mouse and keyboard alone.** Every feature works either way, and nothing depends on hover.
- **Browsers.** The current and previous major versions of Safari, Chrome, Firefox and Edge.
- **No blank screens.** A device that cannot run the 3D globe gets a short explanation and a still image.
- **Detail adapts.** A low-detail mode keeps older phones above the 30 frames per second floor.
- **Classrooms.** A larger-type setting makes the desktop layout readable on a projector.
- **Test devices.** Phase 1 names them: an older iPhone, a mid-range Android phone and a school-grade laptop.

### Performance targets

- First interactive view within 3 seconds on a mid-range phone on mobile data.
- Initial download under 2.5 MB, with deep-time data loaded on demand.
- 60 frames per second as the target and 30 as the floor.

### Accuracy checks

- **Point test.** 500 places are reconstructed by the site’s code and by pyGPlates at 60 ages: 20 whole ages, 20 half-way between, and 20 just beside moments where a plate changes course. The 300 hardest plate-moments found by scanning every plate are added. The build fails if any pair differs by more than 10 km.
- **Independent check.** A sample of those points is compared with the GPlates Web Service.
- **Known events.** Twelve textbook facts must hold, for example that South America and Africa fit together at 150 Ma. The list began in the Phase 0 report, is kept in the repo beside the check that reads it, and awaits a geoscientist’s check. A fact the globe cannot show counts as a miss: West Africa is measured at Bissau, not Dakar, whose ground in the model is younger than Pangaea.
- **Picture test.** Screenshots at 12 key ages are compared with the previous build.
- **Expert read.** One working geoscientist reviews the methods page, scenario cards, why cards, period notes and stories. Decided on 26 December 2026: this review comes after launch, because no reviewer is on hand yet. Until one has read it, the methods page says under its title that it has not been reviewed by a geoscientist.

### Access and privacy

- Keyboard control, screen-reader text for readouts and stories, and color-blind-safe palettes.
- No accounts. Device location never leaves the device. Analytics run without cookies. The place and time on screen stay in the browser, with one exception: a link copied from Share carries them to the host, so that a preview can be shown where the link is pasted.

## Out of scope for v1

v1 does one thing: follow places through time with the evidence attached. These are left out on purpose.

- A physics simulation of the mantle or the plates.
- Research features: uploading data, editing models, exporting reconstructions.
- Life-history content beyond the evidence layers, such as dinosaur finds, climate or extinction events.
- Time before 1,000 Ma.
- Future shorelines, and sea-level change driven by ice.
- Accounts, comments, ads and any other source of income.
- Native apps.
- A chatbot, or narration written or generated while a visitor is on the site.
- Languages other than English.
- A cutaway of the Earth’s interior, such as sinking slabs or mantle flow.
- A general course in geology. Explanations stay attached to things on the globe.

## Phases, risks and open decisions

The work runs in five phases, and each ends at a gate that must pass before the next begins.

![Roadmap: five phases, each closed by a gate](img/roadmap.svg)

Gates in full: Phase 0 ends when the site’s own math matches pyGPlates. Phase 1 ends when a newcomer gets a personal answer within 10 seconds on a phone, and the chosen look passes the no-logo test. Phase 2 ends when coastlines and motion show no seams. Phase 3 ends when test readers describe the future as scenarios, not a forecast. Phase 4 ends when every accuracy and performance check passes. The plates view and the see-through oceans are built in Phase 2.

Phase 0 finished on 23 December 2026 and its gate passed. Its measurements, and the reasons for the changes it led to, are in the [Phase 0 report](phase-0-report.md).

Phase 1 was built on 24 December 2026 and waits at its gate, which needs a newcomer on a real phone and the no-logo test. What was built and measured is in the [Phase 1 report](phase-1-report.md).

Phase 2 began on 24 December 2026, while Phase 1’s gate was still open. Two parts are built. A pin has a history of land, sea and ice, shown as a strip under the timeline, in the readout and in a one-line summary. And the globe itself draws the land, sea and ice of each age on its moving plates, back to 540 million years ago. The seam test meets its rule at 108 of the 109 map ages and misses by one point at 250 million years ago; stills show no seam at any age looked at. It has since been watched on a phone and a computer, and the gate is recorded as met with that miss listed. Today’s coastlines and country borders are drawn over the globe, carried on the plates, and can be turned off. The plates view is built: one switch fades the terrain and shows each plate in a tint, its boundaries by kind and streaks of its motion, checked against pyGPlates at 25 ages. Chris has looked at it in the preview and found it good. The sea floor is repainted so that ridges, seamount chains and trenches show through the water, and floor that still exists keeps those shapes back in time. That is everything this spec places in Phase 2; the repainted sea floor has not yet been looked at on a real device. See the [Phase 2 report](phase-2-report.md).

Phase 3 began on 25 December 2026. Four parts are built. The four scenarios are read from the published files and checked against pyGPlates. And the future shows on the site. The timeline runs on past today as one line and forks 25 million years ahead; every run from today stops at the fork, where the visitor picks one of the four scenarios or changes an earlier pick, and the site picks none for them. The globe draws the future as a pencil sketch: today’s land carried on the ten blocks the scenarios move, with the pencil strokes crossed where blocks overlap. A pin follows its block, and the readout says where the place would sit and names the scenario. Time ahead reads “150 million years ahead”. With no pin, a run ahead of today turns the globe to keep land in view, and a control does the same at any time. Land that no block carries, Hawaii, Iceland and New Zealand among it, is left out of the sketch. Each scenario has a card, on a sheet called Four futures: what it assumes, what would have to happen, where it ends and where it comes from, restated from its authors’ paper and their summary of it, and not yet read by a geoscientist. Ahead of today the plates view draws the ridges and trenches the scenarios’ authors sketched, one sketch for each stretch of 25 or 50 million years. That is everything this spec places in Phase 3. Its gate is still open. See the [Phase 3 report](phase-3-report.md).

Phase 4 began on 25 December 2026. Besides its accuracy and performance checks it carries the Must features no earlier phase built, and the launch. It is built in six parts: sharing and named moments; the two guided stories; the methods page, the About page, the footer line and the licenses line; the checks, wired into the build; hosting, first at a private address; and going public, when the repo opens, the contact address is set up and the domain is pointed. The first part is built. A Share control hands over a link to the view, and the link now also keeps which way the globe is turned. The time in words opens a sheet of ten named moments to jump to, from the fork back to Rodinia, each checked against what the globe draws at that age. A place found by device location stays out of links, and so does the globe’s facing while it could give that place away. The second part is built too: both stories, each in eight steps. “Pangaea breaks apart” runs from 250 million years ago to today. “How we know” walks the line under the timeline, from the fit of the continents and the sea floor’s magnetic record, shown in the plates view, to the latitude kept in rocks and the stretch where the globe is least sure, and ends with today’s measured motion. The two further stories planned before launch are built as well. “Four futures” goes from the fork down each of the four scenarios in turn, by way of the fork each time, and picks no scenario for the visitor. “A sea across Texas” answers the question the project began with, for San Antonio: it pins the place, so the strip under the timeline is its own sea history, steps back through the Gulf shore, the Cretaceous seas, the young Gulf, Pangaea and the older seas before it, and puts the visitor’s own pin back afterwards. Each step sets the time, turns the globe and says one thing in a sentence or two, with the page its facts come from, and was checked against what the globe draws at that age. A story is data, and a step’s words are the script for narration later. Stories are offered beside “Pick a place” and at the top of the moments sheet, can be left at any step with time and view kept, and end by offering the future. The third part is built too. The methods page, “How we know, and how this was made”, has the two halves. Its list of what each layer is made from, its versions and its limits are read from the same files the globe uses, so they cannot drift, and it carries a change log and a way to report an error. The About page says who makes the site, why, and on what terms. A footer line, “A project by Chris Zoller”, leads to it, and the Sources sheet opens with the way to both pages and ends with the site’s terms and a link to the code. The fourth part is built as well. The accuracy checks run as the last step of the data build, with the site’s own code on the bundle just built, and the build fails on any miss: on the final data the worst of 23,505 pairs is 3.8 km from pyGPlates, all twelve known events hold, the site is within 0.9 km of the GPlates Web Service, and twelve pictures of the globe are kept to compare the next build with. Four passes then stand in for people with real devices. A first visit downloads 2.2 MB by itself and is usable in 2.3 seconds on a good mobile connection; the place list and the maps of each age now wait for the visitor’s first touch. Every view fits its screen on 33 screens, from a short phone to a large monitor. An audit of 29 views against WCAG 2.2 finds no violation, and the globe can be turned, zoomed and pinned from the keyboard. The same visit passes in WebKit. What these cannot see still needs people: frame rate and the 3-second target on real phones, Safari on an iPhone, and a screen reader. The fifth part is built too. The data bundle is committed, Cloudflare builds and deploys the site from the repository on every push to the main branch, and a host pass asks a deployed address whether it serves the site as the repository says: every data file as its manifest describes, built files and data kept for a year, a missing address answered 404 and never kept, the security headers, and a workers.dev address kept out of search engines. The repository was connected on 26 December 2026 and the site is live at a private address, linked from nowhere. Asked there, all of it holds: a first visit fetches 2.2 MB by itself, and in a browser nothing is refused by the content policy and no request goes to any other host. The sixth part, going public, is made ready. The About page says what the site knows about a visitor: no accounts, no cookies, nothing stored in the browser, and a page counter that is not told the place or time being looked at. Every shared link shows one picture, the site’s name beside its own globe of Pangaea; the postcard made for each link stays a Should for later. Each page names its one official address, and there is a site map and a home-screen icon. A sweep of the repository found no keys and nothing private, and a first search found no trademark filing in the United States for the name. The site went live at driftingplates.com on 26 December 2026, with its contact address and its page counter. The host pass passes against the domain: search engines are let in, plain HTTP is sent to HTTPS, and the counter’s real reports hold no place or time and are not sent when only the address changes. The repository was opened the same day, and with that the phase is done. Decided on 26 December 2026: the site goes public with every Must built and before the expert read, and the Shoulds not yet built wait until after launch. See the [Phase 4 report](phase-4-report.md).

After launch, the Shoulds are built one at a time. The first, on 27 December 2026, is the saved postcard. The Share control now opens a sheet with the link to the view and a postcard of it: the page’s own globe turned to face the pin, beside a card with the place, the time, the sentence the site says about them, and the place’s record of land and sea. It is drawn in the visitor’s browser and saved or sent from there. A time ahead of today says it is a scenario, and an old position says how it is known, as everywhere else on the site. The second, the same day, is a preview for each link copied from Share. An app that shows a preview never sees what follows a # sign, so such a link carries its place and time before it, and the host answers with a title that names them and a picture of the globe of about that time, turned to the place’s side of the Earth. Two things were given up to have it, and both were decided on 27 December 2026. The page’s own address still keeps the view after the # sign, where it is sent to no one, but a link from Share lets the host see it, and the About page says so. And the picture is not the postcard itself: the host’s browser service cannot draw the globe outside an experimental mode, so the pictures are made ahead of time, 348 of them, and the link’s own place and time are in its title. Two features have been built that this spec did not list, both on 28 December 2026: “Pick one for me”, which pins a place for a visitor who has none in mind, and links from a pinned place’s card to the moments it names, such as the last time it was under the sea. See the after-launch notes.

### Risks

| Risk | Effect | Response |
| --- | --- | --- |
| A later wish to earn money from the site | The future scenario data is licensed for non-commercial use only | Ask the authors for permission before any such change, or replace the scenario layer |
| The future scenarios are coarse: ten rigid blocks with a stored position every 50 Myr | Future motion looks stiff beside the past | Sketch style for every future view, and scenario cards that say how the scenarios were made |
| Moving PaleoDEMs into the spine model’s frame leaves seams | Gaps and overlaps between plates. Phase 0 measured mismatches of hundreds of kilometers before 100 Ma | Done in Phase 2: readings are continued across a continent’s edge and cracks are filled from the same maps. The seam test meets its rule at 108 of the 109 map ages. Pin sea histories do not depend on it |
| A future view is taken for a forecast | Lost trust and criticism from scientists | Sketch style, scenario names, scenario cards and the forked timeline |
| World Evolution adds pins or futures | The feature gap narrows | Compete on design, the place hook, sourcing and speed |
| Poor frame rates on phones | The main audience gets a weak experience | Targets enforced in the build, plus a low-detail mode |
| The name is hard to find by search | Results for “drifting” are mostly car games | Always pair the name with a descriptive title. Run a trademark search before launch |
| Narration sounds generic or machine-made | It weakens the site’s own character | One chosen voice and a listening test before launch. Ship the stories without sound if it falls short |
| The voice service’s terms do not cover public use | Recorded narration cannot be published | Check the ElevenLabs plan’s terms before recording anything |
| Explanations grow into a textbook | Writing and checking never finish, and the globe is buried in text | A fixed list of cards agreed before writing starts, each held to a few sentences |

### Decisions made

- **Non-commercial.** Decided on 21 December 2026. The site is free, with no ads, sponsors, paid tier or donation button. The future scenario data can therefore be used under its license, with credit.
- **Name.** Drifting Plates. A first trademark search on 26 December 2026 found no filing in the United States for the name. It is not legal advice, and state and foreign registers were not searched.
- **Tagline and mark.** Decided on 25 December 2026. Under the name, one line says what the site is: “How the continents moved, and where they may go next.” It always shows on a wide screen. On a small one it shows at today and steps aside once time moves. The name is the logo, and the header carries no other mark. A small mark, a globe parting along a stepped ridge, serves the browser tab and the phone home screen.
- **Stories.** Decided on 25 December 2026, after both launch stories were tried on a phone: stories are what set the site apart, so there will be more than two. “Four futures” and “A sea across Texas” come before launch, because the first two stories leave the future and the sea history untold. The rest follow after launch, one at a time: a story for any pinned place, India’s run into Asia, ice at the poles, and before Pangaea. Each new story adds sentences that no geoscientist has read, and says so until one has.
- **Visual direction.** Relief model, decided on 22 December 2026. Lines keep the map convention of solid, dashed and dotted.
- **Narration.** Decided on 22 December 2026. Guided stories get optional recorded narration as a Should. Video versions may follow later.
- **Spine model.** Cao et al. 2024, in its paleomagnetic frame. Confirmed by Phase 0 on 22 December 2026.
- **Fork.** The timeline forks 25 million years ahead. Decided on 23 December 2026, because the scenarios share one path to that point. A block-by-block check on 25 December 2026 found that three of the four do; Novopangaea already moves Australia and Antarctica differently: by +25 Myr it has Australia 1,080 km, and East and West Antarctica 1,570 and 1,580 km, from where the other three put them. Decided the same day: each scenario is drawn as published, so the shared track is what three scenarios share, and Novopangaea, when chosen, moves those blocks its own way from today. The other choice, holding all four together to the fork and easing Novopangaea onto its published path by +50 Myr, would have put three continents where no published scenario has them.
- **Phase 0.** Finished on 23 December 2026, and its gate passed. Plate motion is stored as keyframes, sea history is read in the maps’ own frame, and deep ocean starts at 1,000 m.
- **Time span.** v1 reaches back to 1,000 Ma. Decided on 24 December 2026.
- **Open source.** Decided on 24 December 2026. The code and the data pipeline will be published, which backs the sourcing promise. The future scenario files keep their non-commercial terms whatever license the code takes. The licenses were decided on 25 December 2026: MIT for the code and the pipeline, CC BY 4.0 for the site’s own writing and documents, each dataset under its own license, and no license on the name.
- **Languages.** English only at launch. Decided on 24 December 2026.
- **First run.** Decided on 24 December 2026: a new pin’s first trip back 250 million years keeps its 8 seconds. A visitor has an answer on screen in about 5 seconds and sees it come to rest at about 14.
- **Ice.** Decided on 24 December 2026: ice sheets are read by color from the PALEOMAP atlas maps, which share the elevation maps’ author, plate model and license. Mountain glaciers and small ice caps are left out. The two other sources looked at, Cao and others (2017) and the model inputs of Valdes and others (2021), are set out in the Phase 2 report.
- **Vanished sea floor.** Decided on 24 December 2026, while building: it stays one plain tone. The spec had called for an estimate from the old maps, drawn smoother. Away from the plates the two plate models put the same ground hundreds of kilometers apart, and open ocean was being read off continents.
- **Plates that lurch.** Decided on 24 December 2026: smooth and say so. Phase 1 then measured each plate by how far its own ground moves, and found one such step, on one small plate. The earlier count of 61 was mostly small plates turning in place. Nothing is eased yet. If playback shows a jump, the site eases it and the methods page says so. The accuracy checks still run on the model’s own motion.

### Open decisions

1. **Contact address.** Decided on 25 December 2026: contact@driftingplates.com, as SA Zips uses an address at its own domain. It is delivered to a mailbox that already exists, so it needs no new mail account. To set up before launch. Nothing else is open at present.

## Sources

Opened and read on 21 December 2026:

- Sites tested: [Pangea Earth](https://turtlebotdev.github.io/pangea-earth/), [Ancient Earth](https://dinosaurpictures.org/ancient-earth), [World Evolution](https://danieltedwards.github.io/world-evolution/), [Chrono·Earth](https://hoai2k.github.io/earth/) (present-day view only)
- Data records: [Cao et al. 2024](https://zenodo.org/records/13628813), [PaleoDEMs on Zenodo](https://zenodo.org/records/5460860), [PaleoDEMs on EarthByte](https://www.earthbyte.org/paleodem-resource-scotese-and-wright-2018/), [Davies, Green & Duarte 2018](https://data.mendeley.com/datasets/342zcbtvw9/1)
- Explainers: [four scenarios for the next supercontinent](https://www.weforum.org/stories/2018/12/what-planet-earth-might-look-like-when-the-next-supercontinent-forms-four-scenarios/), [USGS, This Dynamic Earth](https://pubs.usgs.gov/gip/dynamic/developing.html)

Seen in search results only, to open in Phase 0: [Müller et al. 2022 data](https://zenodo.org/records/13636799), [NASA on Aurica and Amasia](https://www.nccs.nasa.gov/node/552), [USGS on plate speeds](https://www.usgs.gov/faqs/how-fast-do-tectonic-plates-move), [Paleobiology Database on GBIF](https://demo.gbif.org/dataset/bb5b30b4-827e-4d5e-a86a-825d65cb6583/citations).
