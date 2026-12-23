# Drifting Plates

Follow any place on Earth through deep time.

Drifting Plates is a planned 3D globe for driftingplates.com. Pick a place and watch where it has been over the last billion years, when the sea covered it, and where it may go in four possible futures. Every layer names the published science behind it.

## Status

Specification stage. This repo holds documents only: no code and no data yet.

Phase 0, the data spike, starts after the spec has been reviewed.

## Read first

- [Product spec](docs/spec.md): what the site is, why it can beat the existing options, the v1 features, data sources, phases and open decisions.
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

The site replays reconstructions published by geoscientists. It does not run its own simulation. The spec's "Data and science" section lists each dataset with its licence and a link to the source. Nothing has been downloaded into this repo.

## Layout

```
README.md
docs/
  spec.md                    product spec, exported from the working doc
  img/                       diagrams used by the spec and this README
  research/
    existing-sites.md        survey notes
```

## Licence

No licence has been chosen. Whether to open-source the code and data pipeline is open decision 3 in the spec.
