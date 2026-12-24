# Drifting Plates

Follow any place on Earth through deep time.

Drifting Plates is a planned 3D globe for driftingplates.com. Pick a place and watch where it has been over the last billion years, when the sea covered it, and where it may go in four possible futures. Every layer names the published science behind it.

## Status

Phase 0, the data spike, is done. Its gate passes with one change to the plan. See the [Phase 0 report](docs/phase-0-report.md), which ends with changes proposed to the spec.

This repo holds documents and the Phase 0 scripts. It holds no datasets and no site code yet.

## Read first

- [Product spec](docs/spec.md): what the site is, why it can beat the existing options, the v1 features, data sources, phases and open decisions.
- [Phase 0 report](docs/phase-0-report.md): what the real data showed, the gate result, and changes proposed to the spec.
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

The site replays reconstructions published by geoscientists. It does not run its own simulation. The spec's "Data and science" section lists each dataset with its licence and a link to the source. No dataset is committed to this repo; `phase0/fetch.py` downloads them.

## Layout

```
README.md
docs/
  spec.md                    product spec, exported from the working doc
  img/                       diagrams used by the spec and this README
  phase-0-report.md          findings of the data spike
  research/
    existing-sites.md        survey notes
phase0/                      scripts and results of the data spike
```

## Licence

The code and the data pipeline will be published under an open licence. Which licence is open decision 3 in the spec, to settle before this repo is made public. The datasets keep their own licences, which the spec lists.
