"""Make the picture of how old the sea floor is, which the globe wraps around its plates.

Source: the present-day sea floor age grid of Seton and others (2020), on a 6 arc-minute grid, with
ages on the GTS2012 timescale. It is a map of today: every spot of surviving ocean floor with the
age of its crust, worked out from the magnetic stripes ships have measured and the plate model that
ties them together.

The site carries this picture back on the plates, as it carries the relief picture. So at an earlier
time a strip of floor is colored by its age then: its age today less the time gone back. Floor that
has since sunk into the mantle is in no map of today, and has no age here.

The picture has the size and layout of the relief picture: 2048 by 1024, north at the top, longitude
-180 at the left edge. Two channels:
  red    the age, in steps of AGE_STEP million years. Where there is no sea floor the nearest floor's
         age is repeated, so that a blend with the next pixel never mixes an age with "no age".
  green  how much of the pixel is sea floor that has an age: 0 none, 255 all.
It is stored without loss: a lossy picture would move the ages.

The plate model was made apart from this grid, and it moves the floor in whole strips, each from the
moment the model says the strip was there. The two can disagree about when a spot of floor formed, and
this step records by how much (results/floor_age.json, "the_model_against_the_grid_my"), since on the
globe that is the color a strip still has at the moment it leaves, going back in time.

Writes floor-age.webp and floor-age.json to the bundle. Usage: python3 pipeline/floor_age.py
"""
import hashlib
import sys
import urllib.request

import cv2
import netCDF4
import numpy as np
from PIL import Image

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from lib import OUT, RAW, RESULTS, write_json  # noqa: E402

NAME = 'age.2020.1.GTS2012.6m.nc'
URL = f'https://www.earthbyte.org/webdav/ftp/earthbyte/agegrid/2020/Grids/{NAME}'
SHA256 = '3abeed4f6e9bfe9332ac6b5dff4c4f19c8a6374528a185f87e677db8152ba39e'
WIDTH, HEIGHT = 2048, 1024
AGE_STEP = 1.4                 # million years to one step of the red channel: 255 steps reach 357, past the oldest floor


def source():
    """The grid, fetched once and checked against the copy this picture was first made from."""
    path = RAW / 'agegrid' / NAME
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        print(f'[fetch] {NAME}')
        urllib.request.urlretrieve(URL, path)
    got = hashlib.sha256(path.read_bytes()).hexdigest()
    if got != SHA256:
        sys.exit(f'{NAME} is not the file this step was written for: {got}')
    return path


def read(path):
    """Ages in million years, rows north to south, columns from -180 east. NaN where there is no sea floor with an age."""
    with netCDF4.Dataset(path) as ds:
        lat = np.asarray(ds.variables['lat'][:], dtype=np.float64)
        lon = np.asarray(ds.variables['lon'][:], dtype=np.float64)
        age = np.ma.filled(ds.variables['z'][:].astype(np.float32), np.nan)
    assert abs(lon[0] + 180) < 1e-6 and abs(lon[-1] - 180) < 1e-6 and abs(abs(lat[0]) - 90) < 1e-6, 'the grid is not the whole globe'
    if lat[0] < lat[-1]:
        age = age[::-1]
    return np.ascontiguousarray(age)          # 1801 x 3601: a value on every line of the grid, the poles and both 180s included


def cells(age):
    """From values on the grid's lines to the mean over each cell between them: 1800 x 3600, and how much of each cell has an age."""
    has = np.isfinite(age).astype(np.float32)
    v = np.nan_to_num(age) * has
    corners = lambda a: a[:-1, :-1] + a[1:, :-1] + a[:-1, 1:] + a[1:, 1:]
    weight = corners(has)
    mean = np.divide(corners(v), weight, out=np.zeros_like(weight), where=weight > 0)
    return mean, weight / 4


def picture(age):
    mean, share = cells(age)
    small = lambda a: cv2.resize(a, (WIDTH, HEIGHT), interpolation=cv2.INTER_AREA)
    part = small(share)                                   # how much of each pixel is sea floor with an age
    value = np.divide(small(mean * share), part, out=np.zeros_like(part), where=part > 0)
    known = part > 0
    # Everywhere else, the age of the nearest pixel that has one. The picture wraps at 180 degrees, so the
    # search is made on three copies side by side.
    wide = np.concatenate([known, known, known], axis=1)
    _, labels = cv2.distanceTransformWithLabels((~wide).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    rows, cols = np.nonzero(wide)
    nearest = np.zeros(labels.max() + 1, np.int64)
    nearest[labels[rows, cols]] = rows * wide.shape[1] + cols
    filled = np.concatenate([value, value, value], axis=1).ravel()[nearest[labels]][:, WIDTH:2 * WIDTH]
    red = np.clip(np.round(filled / AGE_STEP), 0, 255).astype(np.uint8)
    green = np.clip(np.round(part * 255), 0, 255).astype(np.uint8)
    return np.dstack([red, green, np.zeros_like(red)]), value, part


def against_the_model(age):
    """The model's age for each present-day spot of floor (when its strip of plate begins), less the grid's age there."""
    from base import source_spots          # the same quarter-degree spots base.py places on the plates; cached after its first run
    lon, lat, plate, until, *_ = source_spots()
    i = np.clip(np.round((90 - lat) / 0.1).astype(int), 0, age.shape[0] - 1)
    j = np.clip(np.round((lon + 180) / 0.1).astype(int), 0, age.shape[1] - 1)
    measured = age[i, j]
    both = np.isfinite(measured) & (plate >= 0) & (until < 400)      # sea floor in both: continents begin far earlier in the model
    apart = (until - measured)[both]
    weight = np.cos(np.radians(lat))[both]
    order = np.argsort(apart)
    cum = np.cumsum(weight[order]) / weight.sum()
    at = lambda q: round(float(apart[order][np.searchsorted(cum, q)]), 1)
    share = lambda mask: round(float(weight[mask].sum() / weight.sum()), 3)
    return {'spots': int(both.sum()), 'a_tenth_below': at(0.1), 'median': at(0.5), 'a_tenth_above': at(0.9),
            'within_5_my': share(np.abs(apart) <= 5), 'within_10_my': share(np.abs(apart) <= 10),
            'model_younger': share(apart < 0),
            'note': 'the model less the grid, by area: below zero, the model has the spot form later than the grid dates it'}


def main():
    path = source()
    age = read(path)
    rgb, value, part = picture(age)
    OUT.mkdir(parents=True, exist_ok=True)
    Image.fromarray(rgb, 'RGB').save(OUT / 'floor-age.webp', lossless=True, method=6, exact=True)
    shipped = np.asarray(Image.open(OUT / 'floor-age.webp').convert('RGB'))
    assert np.array_equal(shipped, rgb), 'the stored picture is not the one that was made'

    # What the picture says against what the grid says, at the middle of every pixel that is all sea floor.
    lat = 90 - (np.arange(HEIGHT) + 0.5) * 180 / HEIGHT
    lon = -180 + (np.arange(WIDTH) + 0.5) * 360 / WIDTH
    i = np.clip(np.round((90 - lat) / 0.1).astype(int), 0, age.shape[0] - 1)[:, None]
    j = np.clip(np.round((lon + 180) / 0.1).astype(int), 0, age.shape[1] - 1)[None, :]
    at_grid = age[i, j]
    whole = (shipped[..., 1] == 255) & np.isfinite(at_grid)
    apart = np.abs(shipped[..., 0].astype(np.float32) * AGE_STEP - at_grid)[whole]
    area = np.cos(np.radians(lat))[:, None] * np.ones((1, WIDTH))
    floor = part * area
    order = np.argsort(value[part > 0])
    cum = np.cumsum(floor[part > 0][order]) / floor.sum()
    quantile = lambda q: round(float(value[part > 0][order][np.searchsorted(cum, q)]), 1)
    meta = {'file': 'floor-age.webp', 'size': [WIDTH, HEIGHT], 'age_step': AGE_STEP,
            'layout': 'rows north to south, columns from 180 west. red: age in steps of age_step million years, the nearest floor repeated where there is none. green: the share of the pixel that is sea floor with an age, out of 255.'}
    write_json(OUT / 'floor-age.json', meta)
    summary = {'source': NAME, 'sha256': SHA256, 'size': [WIDTH, HEIGHT], 'age_step_my': AGE_STEP,
               'bytes': (OUT / 'floor-age.webp').stat().st_size,
               'share_of_globe_with_an_age': round(float(floor.sum() / area.sum()), 4),
               'oldest_my': round(float(np.nanmax(age)), 1),
               'half_the_floor_is_younger_than_my': quantile(0.5),
               'nine_tenths_is_younger_than_my': quantile(0.9),
               'share_of_the_floor_older_than_180_my': round(float(floor[value > 180].sum() / floor.sum()), 4),
               'the_model_against_the_grid_my': against_the_model(age),
               'picture_against_grid_my': {'pixels': int(whole.sum()), 'median': round(float(np.median(apart)), 2),
                                           'within_1_my': round(float((apart <= 1).mean()), 4), 'within_3_my': round(float((apart <= 3).mean()), 4),
                                           'worst': round(float(apart.max()), 1)}}
    write_json(RESULTS / 'floor_age.json', summary)
    print(summary)


if __name__ == '__main__':
    main()
