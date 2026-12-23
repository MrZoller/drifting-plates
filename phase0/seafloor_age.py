"""How old is the oldest sea floor that still exists?

The spec draws its "known" confidence level back to about 180 Ma, the rough age of the oldest
surviving ocean floor. This reads the present-day sea floor age grid of Seton et al. (2020) and
reports how much sea floor is older than a set of ages.

Usage: python3 seafloor_age.py
"""
import sys

import netCDF4
import numpy as np

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from common import RAW, RESULTS, write_json  # noqa: E402


def main():
    ds = netCDF4.Dataset(RAW / 'agegrid' / 'age.2020.1.GTS2012.6m.nc')
    names = list(ds.variables)
    lat = np.asarray(ds.variables['lat'][:] if 'lat' in names else ds.variables['y'][:])
    z = np.ma.masked_invalid(ds.variables['z'][:])
    w = np.cos(np.radians(lat))[:, None] * np.ones(z.shape)
    ocean = ~np.ma.getmaskarray(z)
    total = float(w[ocean].sum())
    age = np.asarray(z.filled(0.0))
    out = {'source': 'Seton et al. 2020 present-day sea floor age grid, 6 arc-minute, GTS2012 timescale',
           'share_of_globe_with_an_age': round(total / float(w.sum()), 3),
           'oldest_ma': round(float(age[ocean].max()), 1), 'share_older_than': {}}
    for a in (100, 150, 170, 180, 190, 200, 250):
        out['share_older_than'][f'{a} Ma'] = round(float(w[ocean & (age > a)].sum()) / total, 4)
    order = np.argsort(age[ocean])
    cum = np.cumsum(w[ocean][order]) / total
    for q in (0.5, 0.9, 0.99, 0.999):
        out[f'age_below_which_{q}_of_sea_floor_lies_ma'] = round(float(age[ocean][order][np.searchsorted(cum, q)]), 1)
    write_json(RESULTS / 'seafloor_age.json', out)
    print(out)


if __name__ == '__main__':
    main()
