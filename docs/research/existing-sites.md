# Existing deep-time globes: survey notes

Tested on 21 December 2026. These notes back the comparison table in the [spec](../spec.md).

## How the sites were tested

- Each site was loaded in headless Chrome with software-rendered WebGL at 1280×800, and Pangea Earth also at 390×844.
- Judgements about looks come from still screenshots. Smoothness, frame rate and touch behaviour were not judged.
- Page text and credits were read from each site. World Evolution's page code was also searched for future views and place search.
- The GitHub pages for these projects could not be read that day, so nothing here comes from their READMEs unless marked "from a search listing".

## Summary

| Site | Motion | Places | Ancient coastlines | Future | Span |
| --- | --- | --- | --- | --- | --- |
| [Ancient Earth](https://dinosaurpictures.org/ancient-earth) | Fixed snapshots | City search | Yes | None | 1,000 Ma |
| [Pangea Earth](https://turtlebotdev.github.io/pangea-earth/) | Smooth | 7 continent labels | Snapshot view only | One extrapolation to +100 Myr | 300 Ma |
| [World Evolution](https://danieltedwards.github.io/world-evolution/) | Smooth | Preset cities and landmarks | Yes, blended | None | 4,500 Ma |
| [Chrono·Earth](https://hoai2k.github.io/earth/) | Not seen | Not seen | Not seen | Not seen | 4,500 Ma |

World Evolution is the benchmark on substance. Ancient Earth has the best-looking globe and the strongest hook. Pangea Earth is the only one with a future.

## Pangea Earth

- **Span:** 300 Ma to +100 Myr on one slider.
- **Views:** "Ancient geography" snapshots, "Satellite today", continuous "Continental motion" playback, and "Explore the future".
- **Controls:** play, direction, speed (0.5×, 1×, 2×), jump buttons at 300, 260, 240, 200 and 160 Ma, Today, +25, +50 and +100 Myr.
- **Places:** a "Find a continent" list with 7 entries. No place search and no pins.
- **Engine:** Cesium.
- **Data credited:** Scotese & Wright 2018 PaleoDEMs for ancient geography, Müller et al. 2022 for the motion, NASA Blue Marble for the satellite view.
- **Limits it states itself:** the snapshot and motion views use different reference frames, so positions shift between them. Motion is rigid, simplified pieces sampled every 5 Myr. The future is recent motion continued at constant rates with no collisions, labelled "an illustration, not a prediction".
- **Looks:** clean, calm interface. The globe is small in the frame, with a soft texture and flat lighting.

Worth copying: the plain statement of limits, and past and future on one slider.

## Ancient Earth

- **Span:** 1,000 Ma to today, as snapshots. Steps are 50 Myr in the early part and 5 Myr in the recent part.
- **Controls:** a timeline bar coloured by geologic period, arrow keys, and a "Jump to…" list of events.
- **Places:** a city search that marks the city on the current snapshot.
- **Options:** rotation, clouds, equator, country borders, country names, lighting.
- **Engine:** three.js.
- **Data credited:** Scotese's PALEOMAP elevation models for 0 to 540 Ma, coastlines from Kocsis & Scotese 2021, and Merdith et al. 2021 for 560 to 1,000 Ma, where land and sea are estimated.
- **Limits it states itself:** locations are accurate to about 100 km. Clouds and stars are decoration.
- **Looks:** the best globe of the group: shaded relief, pale shelf seas, clouds. The surrounding interface is older.

Worth copying: the hometown hook, the relief shading, and the period-coloured timeline.

Gaps: no continuous motion, no trail, no future.

## World Evolution

- **Status:** calls itself Phase 1.
- **Span:** a zoomable timeline from today to 4.5 Ga. The plate model reaches 1.8 Ga. Older crust is parked in place and marked as hypothesis.
- **Motion:** rotations sampled every 1 Myr and interpolated on the GPU (from a search listing). Engine is three.js.
- **Ancient terrain:** PaleoDEMs for 0 to 540 Ma, 109 snapshots blended while scrubbing. Its notes say the PaleoDEMs come from a slightly different plate model, so edges can disagree.
- **Stylised parts it declares:** land colour follows paleolatitude. Ice follows the LR04 record for the last 5.3 Myr and approximate dates before that.
- **Places:** preset cities and landmarks carried on their plates. No free place search was found in the page code.
- **Other layers:** fossils by group with counts, today's coastlines, a latitude and longitude grid.
- **Timeline:** geologic time scale bands, key events, "Pause at events", and presets such as "Pangaea → today" and "Ice ages".
- **Sharing:** the view is stored in the URL hash.
- **Future:** none.
- **Looks:** capable and dense. At 1280×800 the panels cover much of the globe.

Worth copying: 1 Myr sampling with GPU interpolation, the "What's real and what's stylised" notes, and the zoomable timeline.

Gaps: no future, no free choice of place, no trail, dashboard feel.

## Others

- **Chrono·Earth:** a 4.5 Gyr slider, a period menu and a period information panel. Only the present-day view loaded during testing, so its reconstructions were not seen.
- **[Earth Biography](https://baditaflorin.github.io/plate-tectonics-deep-time-visualizer/):** 600 Myr of approximate plate motion with narrated events (from a search listing). The globe did not render properly under software rendering, so it was not judged.
- **[GPlates Portal](https://portal.gplates.org/):** research datasets on Cesium globes. Not tested hands-on.

## GPlates Web Service

The public service at [gws.gplates.org](https://gws.gplates.org/) was tested directly.

- `reconstruct/reconstruct_points` returned coordinates for two test points at 240 Ma with the `MULLER2022` model.
- `model/list` returned 15 models: alfonso2024, cao2024, muller2022, zahirovic2022, merdith2021, clennett2020, muller2019, torsvikcocks2017, matthews2016_mantle_ref, matthews2016_pmag_ref, muller2016, seton2012, golonka, paleomap, rodinia.

The spec uses it as an independent check, not as a runtime dependency.

## What nobody does yet

- Follow a freely chosen place with continuous motion and a trail.
- Answer "when was this place under the sea?" without scrubbing by eye.
- Show a future built from published scenarios.
- Keep coastlines and motion in one reference frame.
- Put confidence and sources in the main view.
