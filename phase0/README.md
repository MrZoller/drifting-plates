# Phase 0: the data spike

Scripts that answer the spec's Phase 0 questions. The findings are in
[`docs/phase-0-report.md`](../docs/phase-0-report.md). Result files are in `results/`.

Nothing here is the site. `site/rotate.mjs` is the one file meant to carry forward: it is the
plate-motion maths the site will run in the browser.

## Run it

Needs Python 3 with `pygplates`, `numpy`, `netCDF4` and `Pillow`, and Node 20 or later.

```
python3 fetch.py                 # download datasets, verify checksums, unpack (about 300 MB)
python3 export_rotations.py      # one rotation per plate per Myr, plus pyGPlates answers for 500 places
python3 blend_error.py           # scan every plate every 0.25 Myr (about 8 minutes)
python3 keyframes.py             # keep only the rotations each plate needs
node point_test.mjs              # the gate: site maths against pyGPlates
python3 compare_models.py        # spine comparison, known events, web service cross-check
python3 sea_history.py           # sea history from the PaleoDEMs, and the figure in docs/img
python3 seafloor_age.py          # how old is the oldest surviving sea floor
python3 measure_sizes.py         # rough download sizes
python3 scenarios.py             # the four future scenarios (needs the hand-downloaded files)
```

Datasets go to `./data`, which git ignores. Set `DRIFTING_PLATES_DATA` to put them elsewhere.
`sources.json` lists each dataset with its record, licence and checksum.

Two datasets are fetched by hand:

- The future scenarios (Davies, Green & Duarte 2018). The download sits behind a browser check.
  Unpack the dataset to `data/work/davies2018/`.
- The sea floor age grid (Seton et al. 2020), `age.2020.1.GTS2012.6m.nc`, from
  https://earthbyte.org/webdav/ftp/earthbyte/agegrid/2020/Grids/ into `data/raw/agegrid/`.
