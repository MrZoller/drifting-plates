# Licenses

Drifting Plates is made of four kinds of thing, and each has its own terms. This file says which is which.

This is a plain account, not legal advice. Where it and a dataset's own record disagree, the record governs.

## The code: MIT

The site's code, its tests and the data pipeline are under the [MIT License](LICENSE): everything in `site/`, `pipeline/`, `phase0/` and `phase3/` that is code or configuration.

## The writing: CC BY 4.0

The documents in `docs/`, this file, the README, and the site's own words (the period notes, the scenario notes and cards, the Sources sheet and the page's other text) are under [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/). Reuse them with credit to Drifting Plates and a link to driftingplates.com.

## The data: each dataset's own license

The MIT License does not cover data. No dataset is committed to this repository as published; the pipeline downloads each from its source. What is committed is derived from them: the site's data bundle in `site/public/data/`, which the host builds the site from, the numbers in `pipeline/results/`, the fixtures in `site/tests/fixtures/` and some pictures in `docs/img/`. Each derived file carries its dataset's license.

| Dataset | Used for | License | Derived files in this repository |
| --- | --- | --- | --- |
| [Cao and others, 2024](https://zenodo.org/records/13628813), version 2.4 | Plate motion, plate shapes, plate boundaries | CC BY 4.0 | `results/mesh.json`, `motion.json`, `plates.json`; fixtures `cities_pygplates.json`, `plates.json` |
| [Scotese and Wright, 2018](https://zenodo.org/records/5460860), PaleoDEMs and the PaleoAtlas in the same record | Today's relief, ancient land, sea and ice, a place's sea history | CC BY 4.0 | `results/relief.json`, `paleo.json`, `sea.json`, `seams.json`; fixture `sea_cities.json`; `docs/img/phase0-sea-history.svg` |
| [Natural Earth](https://www.naturalearthdata.com/downloads/50m-cultural-vectors/), version 4.1.0 | Today's coasts and borders | Public domain | `results/outlines.json` |
| [GeoNames](https://download.geonames.org/export/dump/), cities15000 | Place names | CC BY 4.0 | `results/places.json` |
| [Davies, Green and Duarte, 2018](https://data.mendeley.com/datasets/342zcbtvw9/1) | The four future scenarios and their sketched ridges and trenches | **CC BY-NC 3.0** | `results/future.json`, `future-lines.json`; fixture `future.json`; `docs/img/four-futures-test.webp`, `future-view.webp`, `plates-view-ahead.webp` |
| [Müller and others, 2022](https://zenodo.org/records/13636799), version 1.2.4 | The yardstick for a place's speed and distance: the turn between this model's mantle frame and the frame the globe is drawn in. Also a comparison in Phase 0 | CC BY 4.0 | `results/frame.json` |
| [Seton and others, 2020](https://earthbyte.org/a-global-dataset-of-present-day-oceanic-crustal-age-and-seafloor-spreading-parameters/), the present-day age grid at 6 arc-minutes | The sea floor colored by its age, in the plates view | CC BY 4.0, by the [LICENSE.txt](https://earthbyte.org/webdav/ftp/earthbyte/agegrid/2020/LICENSE.txt) at the top of the dataset's folder | `results/floor_age.json`; `docs/img/sea-floor-age.webp` |

### In the data bundle

| Files in `site/public/data/v1/` | Made from | License |
| --- | --- | --- |
| `mesh.bin`, `mesh.json`, `motion.bin`, `motion.json`, `plates.bin`, `plates.json` | Cao and others, 2024 | CC BY 4.0 |
| `frame.json` | Müller and others, 2022, and Cao and others, 2024 | CC BY 4.0 |
| `relief.webp`, `water.webp`, `paleo.json`, `paleo-base.webp`, `paleo-base-ice.webp`, `paleo-known.webp`, `paleo-0.webp` to `paleo-3.webp`, `sea.bin`, `sea.json` | Scotese and Wright, 2018 | CC BY 4.0 |
| `outlines.webp`, `outlines.json` | Natural Earth | Public domain |
| `places-1.json`, `places-2.json` | GeoNames | CC BY 4.0 |
| `floor-age.webp`, `floor-age.json` | Seton and others, 2020 | CC BY 4.0 |
| `future.json`, `future-lines.json` | Davies, Green and Duarte, 2018 | **CC BY-NC 3.0** |
| `manifest.json` | Written by the pipeline: the list of the files above, and the credit for each layer | CC BY 4.0, as the site's own words |

### The future scenarios are non-commercial

The scenario data is licensed for non-commercial use. Anything built from it, in this repository or in the site's bundle (`future.json` and `future-lines.json` there), may not be used commercially without its authors' permission, whatever the code's license allows. A copy of this site that wants to be commercial must leave the future out or ask them.

### Other sources

- The geologic periods' names, ages and colors follow the International Chronostratigraphic Chart, version 2024/12, by the International Commission on Stratigraphy, with colors by the Commission for the Geological Map of the World. They are used as reference facts, with credit.
- The site's Sources sheet, and `manifest.json` in the data bundle, name the dataset behind every layer.

## Fonts and libraries

- Bricolage Grotesque and Instrument Sans, through Fontsource: SIL Open Font License 1.1.
- three.js and Vite: MIT.
- axe-core, used by the access pass and not shipped with the site: Mozilla Public License 2.0.
- Wrangler, Cloudflare's tool that deploys the site and serves it locally as the host would, not shipped with the site: MIT or Apache 2.0.

## The name

The name "Drifting Plates" and its wordmark are not licensed by any of the above. A copy of the site should take another name.
