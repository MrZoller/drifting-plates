# Drifting Plates

How the continents moved, and where they may go next.

Drifting Plates is a 3D globe at [driftingplates.com](https://driftingplates.com). Pick a place and watch where it has been over the last billion years, when the sea covered it, and where it may go in four possible futures. Every layer names the published science behind it.

## Status

The site went live at [driftingplates.com](https://driftingplates.com) on 26 December 2026. Since then, nine more things: Share opens a sheet with the link to the view and a postcard of it to save or send, a link copied from Share shows a preview of its own place and time where it is pasted, a pinned place's card says how fast it was moving and how far it has traveled, measured against the deep mantle, where a device asks websites for less motion a control by the globe turns motion on for the visit, "Pick one for me" pins a place for a visitor who has none in mind, the moments a pinned place's card names, such as the last time it was under the sea, are links that go there, a pinned place has a guided story of its own, written from its data, there are three more written stories, "India's run into Asia", "Ice at the poles" and "Before Pangaea", and the plates view can color the sea floor by its age ([after launch](docs/after-launch.md)). Phase 4, the launch, is done. Its first part: a Share control, a link that also keeps which way the globe is turned, and a sheet of ten named moments to jump to, from Rodinia to the fork in the future. So is its second: two guided stories, "Pangaea breaks apart" and "How we know", each in eight steps. Two more stories planned before launch are built as well: "Four futures" and "A sea across Texas". Its third part is built too: a methods page, "How we know, and how this was made", an About page, and a footer line that says whose project this is. So is its fourth. The accuracy checks now run as the last step of the data build, with the site's own code, and fail it on any miss: on the final data the site is within 3.8 km of pyGPlates at 500 places and 60 ages. Four passes, for speed, screen sizes, accessibility and other browser engines, found and fixed what they could without real devices: a first visit now downloads 2.2 MB by itself, every view fits its screen on 33 screens, and the globe can be turned from the keyboard. Its fifth part is built too: the site is hosted on Cloudflare, which builds it from this repository with the data bundle now committed here, and it is live at a private address. A host pass asks that address whether it serves the site as the repository says, and it does. The [hosting guide](docs/hosting.md) has the setup. Its sixth part, going public, is done: the site has a privacy note, a picture for shared links and what search engines expect; the domain, the contact address and a page counter are on; and the host pass passes against the domain, where it reads what the counter is told. This repository was opened the same day. See the [Phase 4 report](docs/phase-4-report.md).

Phase 2 is built. With a pin placed, the site shows when that place was land, shallow sea, deep ocean or under an ice sheet over the last 540 million years. The globe draws the land, sea and ice of each age on its moving plates, with today's coastlines and borders over them to find places by. The seam test that gates the phase meets its rule at 108 of 109 map ages and misses by a point at one, and the globe has been watched on a phone and a computer. A plates view fades the terrain and shows each plate, its boundaries by kind and streaks of its motion; it is checked against pyGPlates. The sea floor's ridges, seamount chains and trenches show through the water, today and, on floor that still exists, back in time. See the [Phase 2 report](docs/phase-2-report.md).

Phase 3, the futures, is under way. The timeline runs on past today and forks 25 million years ahead into four published scenarios; the visitor picks one. The globe draws the future as a pencil sketch, today's land carried on the ten blocks the scenarios move, and a pin follows its block. The scenarios are read from the published files and checked against pyGPlates. Each scenario has a card that says what it assumes, what would have to happen and where it comes from, and the plates view draws the ridges and trenches the scenarios' authors sketched. That is everything the spec places in Phase 3; its gate, a reader describing the future as scenarios and not a forecast, is still open. See the [Phase 3 report](docs/phase-3-report.md).

Phase 1, the core globe, is built and waiting at its gate. The globe moves every plate through the last billion years, a pin follows any place, and the layout is phone-first. The automated checks pass. The gate itself needs people: a newcomer trying it on a phone, and the no-logo test of the look. See the [Phase 1 report](docs/phase-1-report.md).

Phase 0, the data spike, is done and its gate passed. See the [Phase 0 report](docs/phase-0-report.md).

## Run it

The data bundle the site loads is committed, in `site/public/data/v1`, so the site runs from a fresh clone:

```
cd site
npm install
npm run dev                      # the site, at the address Vite prints
npm test                         # the site's own checks, including against pyGPlates' answers
npm run build                    # the static site, in site/dist
npm run host                     # the built site, served as Cloudflare will serve it
```

Rebuilding the bundle needs the published datasets:

```
python3 phase0/fetch.py          # download the datasets (about 300 MB, 3 GB unpacked) into phase0/data
(cd site && npm install)         # the site's packages; the build's last step uses them
python3 pipeline/build.py        # build the bundle into site/public/data/v1, then run the accuracy checks on it
```

A rebuilt bundle is committed whole. The built site serves it from a folder named after its contents, so nothing else has to change.

The pipeline needs Python with pygplates, numpy, shapely, mapbox_earcut, opencv, netCDF4 and Pillow, and Node for its last step. To keep the datasets somewhere else, set `DRIFTING_PLATES_DATA`.

The build ends with the accuracy checks (`pipeline/check.py`), run with the site's own code on the bundle just built, and fails on any miss: the point test against pyGPlates, twelve known events, the travel test of a pin's speed and distance against pyGPlates, a comparison with the GPlates Web Service, and a picture test at 12 key ages. The picture test needs Playwright (`pip install playwright`, then `playwright install chromium`); without it, or without a network for the web service, that one check is recorded as not run. What the last build found is kept in `pipeline/results/accuracy.json`. When a picture is meant to change, look at the new ones and run `python3 pipeline/check.py --accept-pictures`.

Eight passes stand in for people with real devices: `python3 passes/run.py --stories` opens the built site in headless browsers and checks its speed, its fit on 38 screens, its accessibility, two more browser engines, what a tap does while the place list is still on its way, the postcard, what happens where a device asks for less motion, and what "Pick one for me" draws. They need Playwright (`playwright install chromium firefox webkit`). Each keeps a record in `passes/results/`, and each says in its own header what it cannot see. One more, `python3 passes/host.py <address>`, is pointed at a deployed copy of the site and asks the host itself whether it serves the site as `site/public/_headers` and the rest say it should.

Every pull request, and every push to `main`, runs all of the site's tests and its build on GitHub (`.github/workflows/ci.yml`), then serves the build with Cloudflare's local server and runs the host pass against it, without its browser check. Cloudflare builds and deploys `main` itself; the [hosting guide](docs/hosting.md) has the setup.

## Read first

- [Product spec](docs/spec.md): what the site is, why it can beat the existing options, the v1 features, data sources, phases and open decisions.
- [After launch](docs/after-launch.md): what has been built since the site went live: the postcard a visitor can save from the Share control, a preview for each link copied from it, a pin's speed and distance, and a way to turn motion on where a device asks for less.
- [Phase 4 report](docs/phase-4-report.md): the launch phase, part by part: sharing, the named moments, four guided stories, the methods and About pages, the accuracy checks, and the speed, device, access and browser passes.
- [Phase 3 report](docs/phase-3-report.md): the four future scenarios as data, a correction to Phase 0, and the future on the site: the forked timeline, the sketch on the globe, and pins that follow their block.
- [Phase 2 report](docs/phase-2-report.md): the sea history and the globe's picture of the past, how they are made, the seam test, and what they cannot say.
- [Phase 1 report](docs/phase-1-report.md): what was built, what was measured, and what the gate still needs.
- [Hosting guide](docs/hosting.md): how the site is hosted on Cloudflare, what the host is told, the one-time steps in the account, and how to check a deployed address.
- [Design system](docs/design-system.md): the look and the voice, written down so new screens match.
- [Phase 0 report](docs/phase-0-report.md): what the real data showed, the gate result, and the changes it led to.
- [Survey of existing sites](docs/research/existing-sites.md): what was tested on 21 December 2026, what each site does well, and what to learn from it.

## The idea in six points

1. **Any place, followed through all of time.** Drop a pin anywhere and get its trail, plain readouts, and a strip showing when that spot was under the sea.
2. **A future that is published science.** Four named scenarios on a timeline that forks, not one extrapolation.
3. **Evidence inside the experience.** A confidence band, evidence layers you can switch on, and linked sources at every moment.
4. **One consistent picture.** Coastlines and motion share one reference frame.
5. **Calm, fast, phone-first design with a character of its own.** One planet, one timeline, one prompt, in a look and voice no other site shares.
6. **The why, not only the what.** Short cards say what a feature is, why it happens and how we know.

![Timeline concept: one past with a confidence band, the pin's sea history, and a fork into four futures](docs/img/timeline-concept.svg)

## Phases

![Roadmap: five phases, each closed by a gate](docs/img/roadmap.svg)

The spec gives each gate in full.

## Data

The site replays reconstructions published by geoscientists. It does not run its own simulation. The spec's "Data and science" section lists each dataset with its license and a link to the source. No dataset is committed to this repo; `phase0/fetch.py` downloads them.

## Layout

```
README.md
.github/workflows/ci.yml     the tests, the build and the host check that run on every pull request
docs/
  spec.md                    product spec, exported from the working doc
  design-system.md           color, type, line language, motion and voice
  hosting.md                 how the site is hosted, and the steps in the Cloudflare account
  phase-0-report.md          findings of the data spike
  phase-1-report.md          the core globe: what was built and measured
  phase-2-report.md          the past on the globe: sea and ice history, outlines, the plates view, the sea floor
  phase-3-report.md          the futures: four parts built
  img/                       diagrams used by the spec and this README
  research/
    existing-sites.md        survey notes
phase0/                      the data spike: dataset fetch, rotation sampling, keyframes, the gate test
phase3/                      a drawing test for the future view
pipeline/                    builds the data bundle the site loads
  build.py                   runs every step and writes the manifest
  mesh.py                    plate polygons to one triangle mesh
  motion.py                  keyframes, and the plate speed check
  frame.py                   the turn from the globe's frame to the mantle's, which a pin's speed and distance are measured against
  relief.py                  the present-day relief picture
  places.py                  the bundled place list, which of its places may be drawn, and a pyGPlates test fixture
  sea.py                     every place's history of land, sea and ice, 540 Ma to today
  ice.py                     ice sheets, read off the painted PaleoAtlas maps
  paleo.py                   every old map brought back to today's coordinates, for the globe to carry
  base.py                    the fill between plates, and the seam test
  outlines.py                today's coastlines and borders, as a picture of distances the globe draws lines from
  plates.py                  plates, their boundaries by kind and how each moves, for the plates view
  floor_age.py               the sea floor's age today, as a picture the plates carry back, for the plates view
  future.py                  the four future scenarios: where each puts each continent, and which continent a place rides
  check.py                   the accuracy checks, the build's last step: the point test, known events, the travel test, the web service, the pictures
  pictures.py                the picture test: the globe at 12 key ages against the pictures kept from the build before
  service.py                 how the comparison with the web service is judged, and test_service.py, its tests
  sources.json               what each layer is made from
  results/                   numbers from the last build, the record of its accuracy checks, and the kept pictures
passes/                      the speed, device, access, browser, tap, postcard, motion and draw passes, run in real browser engines
  run.py                     runs all eight
  speed.py                   what a first visit downloads, and how long before the globe can be used
  sizes.py                   every view on every screen: the page is one screen, never taller or wider
  access.py                  an audit of every view, a walk with the keyboard alone, color blindness and contrast
  browsers.py                the same short visit in Firefox and in WebKit
  taps.py                    a tap on the globe while the place list is slow: only the pin's name may wait
  postcard.py                the Share sheet and the picture it saves: drawn, saved as shown, and the page left as it was
  motion.py                  a device that asks for less motion: cuts, the control that turns motion on, and runs again
  draw.py                    "Pick one for me": what a press pins, where the next comes from, and the room the link takes
  host.py                    a deployed address: files, what may be kept, what is missing, headers, search engines,
                             and on the site's own domain what the page counter is told; test_host.py, its tests
  counter.py                 a rehearsal of the page counter with Cloudflare's own script, its reports caught and read
  results/                   the record of the last run of each
site/                        the site: plain JavaScript modules, Three.js, built with Vite
  src/geo/                   plate-motion math and the crust lookup
  src/globe/                 renderer, controls, the pin and trail overlay
  src/                       time, readout sentences, place search, a place drawn for the visitor (draw-place.js),
                             sea history, a pin's speed and distance (travel.js),
                             the written stories and a pinned place's own story (stories.js, place-story.js),
                             what the device asks about motion and what the visitor chose (motion.js),
                             the postcard, the page itself,
                             the one thing the site asks of the page counter (counter.js), and the first thing a
                             page opened by a link from Share does (arrive.js)
  checks/                    the accuracy checks' side that runs the site's own code, and the list of known events
  public/data/v1/            the data bundle, built by the pipeline and committed
  public/previews/           the pictures that links from Share show, made by mark/previews.py and committed
  public/_headers            what the host tells browsers: what to keep, the security headers (and _redirects, 404.html, robots.txt)
  host/worker.js             the script that runs on the host, for addresses with no file: a link from Share, or nothing
  host/preview.js            what a link from Share says of itself where it is pasted: its words, and which picture
  host/previews.js           the table that says which side of the globe each part of the Earth was on (made, not written)
  host/missing.js            the answer for an address with no page
  wrangler.jsonc             what Cloudflare deploys
  tests/                     run with npm test
  mark/make.py               draws the mark and the tab and home-screen icons made from it
  mark/share.py              draws the picture a shared link shows, from the built site's own globe
  mark/previews.py           draws that picture for each era and side, 348 times, for links from Share
  mark/sides.mjs             works out which side each part of the Earth was on at each of those times
```

## Licenses

- **Code and pipeline:** [MIT](LICENSE).
- **Writing:** the documents here and the site's own words are under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- **Data:** each dataset keeps its own license. Most ask only for credit. The future scenarios are CC BY-NC 3.0, so anything built from them stays non-commercial whatever the code's license allows.
- **Name:** "Drifting Plates" is not licensed by any of these.

[NOTICE.md](NOTICE.md) lists every dataset, its license and the files here that are derived from it.
