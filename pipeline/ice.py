"""Ice sheets, read off the PALEOMAP PaleoAtlas maps.

The PaleoDEMs hold land height and sea depth and nothing about ice. The PaleoAtlas that comes in
the same Zenodo record is a set of painted maps of the same reconstructions, one per geological
stage, and on those the author's estimate of land ice is painted white. Nothing else in the
record carries it, so this step reads the ice off the pictures by color.

White on these maps is not only ice. The atlas's guide says the highest mountain peaks are
shaded white, and on the youngest maps the Arctic Ocean is painted white as sea ice, a little
way over its coasts and islands. So a spot counts as ice only if it is

  1. white or shaded gray on the atlas map;
  2. not over deep ocean in the PaleoDEM of the same age. The bed may lie down to 1,000 m below
     sea level, because ice sheets sit on such ground: half of Antarctica's does today;
  3. part of a white area that reaches within 15 degrees of a pole. Every ice sheet in the
     atlas does. This drops high plateaus such as Tibet, and a white-crested mountain range
     that the 300 and 290 Ma maps show as far north as 71 degrees;
  4. part of a white area that covers at least 0.2% of the globe, about a million square
     kilometers, and is white nearly throughout, which drops scattered peaks near a pole.

In the Northern Hemisphere over the last 15 million years, where the sea ice is painted, rule 2
is stricter: the ground must be above sea level, and strips narrower than 3 degrees are dropped.
That leaves Greenland and drops the white washed over the Arctic coasts and islands.

The rules also drop mountain glaciers and small ice caps. That is intended: this is about ice
sheets. The smallest ice sheet alive today, Greenland's, is about 0.34% of the globe.

Not every PaleoDEM age has an atlas map. Those ages borrow the nearest map in time, and the
borrowed ice is still held to the land of their own PaleoDEM.

Used by sea.py. Run directly to write a sheet of pictures for checking every icy map by eye:
  python3 pipeline/ice.py /tmp/ice-check
"""
import glob
import re
import sys

import cv2
import numpy as np

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from lib import WORK  # noqa: E402

RASTERS = WORK / 'paleoatlas' / 'Scotese PaleoAtlas_v3' / 'PALEOMAP PaleoAtlas Rasters v3'
POLAR_DEG = 75            # an ice sheet must reach this latitude, north or south
MIN_SHARE = 0.002         # and cover this share of the globe
MIN_WHITE = 0.75          # and be white over this much of its area, once small gaps are filled
DEEP_M = -1000            # ice is not read over a bed deeper than this
SEA_ICE_PAINTED_MA = 15   # the atlas paints Arctic sea ice on maps this young
MAX_SATURATION = 50       # of 255: white and gray, not the greens, tans and blues of the map
MIN_VALUE = 110           # of 255: ice is drawn with relief shading, so its shadows are mid-gray
LAST_GLACIAL_MAXIMUM = 1  # the atlas files this map under 1 Ma; it shows one moment 20,000 years ago, not a stage


def atlas_maps():
    """{age in Ma: path} for the stage maps, without the Last Glacial Maximum."""
    out = {}
    for f in glob.glob(str(RASTERS / '*.jpg')):
        age = int(re.search(r'_(\d+)\.jpg$', f).group(1))
        if age != LAST_GLACIAL_MAXIMUM:
            out[age] = f
    return out


def nearest_map(age, maps):
    """The atlas map closest in time to a PaleoDEM age, and how far away it is."""
    best = min(maps, key=lambda a: (abs(a - age), a))
    return best, abs(best - age)


def white_areas(path):
    """Where the map is painted white: a 1800 x 3600 mask, north first, from 180 W."""
    im = cv2.imread(path)
    assert im is not None and im.shape[:2] == (1800, 3600), path
    hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
    white = ((hsv[..., 1] < MAX_SATURATION) & (hsv[..., 2] > MIN_VALUE)).astype(np.uint8)
    # modern coastlines and borders are drawn over the map in thin black strokes; bridge them
    return cv2.morphologyEx(white, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))


def ice_sheets(white, filled):
    """Keeps the connected areas of `filled` that reach the polar latitude, are large enough,
    and were white over most of their area before gaps were filled. Longitude wraps."""
    rows, cols = filled.shape
    polar = int(round((90 - POLAR_DEG) / 180 * rows))
    lat = 90 - (np.arange(rows) + 0.5) * 180 / rows
    weight = np.cos(np.radians(lat))
    weight = np.repeat(weight / (weight.sum() * cols), cols)       # each pixel's share of the globe

    def keep(f, w):
        count, labels = cv2.connectedComponents(f, connectivity=8)
        flat = labels.ravel()
        share = np.bincount(flat, weights=weight, minlength=count)
        white_share = np.bincount(flat, weights=weight * w.ravel(), minlength=count)
        ok = np.union1d(np.unique(labels[:polar]), np.unique(labels[rows - polar:]))
        ok = ok[ok != 0]
        ok = ok[(share[ok] >= MIN_SHARE) & (white_share[ok] >= MIN_WHITE * share[ok])]
        return np.isin(labels, ok)

    # an area cut in two by the map's edge is whole when the map is turned half way round
    half = cols // 2
    turned = keep(np.roll(filled, half, axis=1), np.roll(white, half, axis=1))
    return keep(filled, white) | np.roll(turned, -half, axis=1)


def ice_mask(path, z, age):
    """Ice sheets on an atlas map, checked against a PaleoDEM. North first, 1800 x 3600."""
    bed = z[::-1][:1800]                      # PaleoDEM heights, north first: pixel k against node k (see on_nodes)
    north = np.zeros(bed.shape, bool)
    north[:900] = True
    sea_ice_painted = north & (age <= SEA_ICE_PAINTED_MA)
    ground = np.where(sea_ice_painted, bed > 0, bed > DEEP_M)
    white = (white_areas(path).astype(bool) & ground).astype(np.uint8)
    # drop slivers narrower than about a degree, and 3 degrees where sea ice is painted over the coasts
    thin = cv2.morphologyEx(white, cv2.MORPH_OPEN, np.ones((11, 11), np.uint8))
    wide = cv2.morphologyEx(white, cv2.MORPH_OPEN, np.ones((31, 31), np.uint8))
    white = np.where(sea_ice_painted, wide, thin).astype(np.uint8)
    # the shading leaves dark specks inside an ice sheet, and Greenland's bed dips below sea level
    # in its middle: fill gaps up to about 2.5 degrees across, but never over deep ocean
    filled = cv2.morphologyEx(white, cv2.MORPH_CLOSE, np.ones((25, 25), np.uint8)) & (bed > DEEP_M).astype(np.uint8)
    return ice_sheets(white, filled)


def on_nodes(mask):
    """The mask on the PaleoDEM's 1801 rows of nodes, south first.

    ice_mask checks map pixel k, counted from the north, against the node k rows from the North
    Pole. Each node gets the pixel that was checked against it, so ice is never put on a node
    whose own height was not looked at. The South Pole node has no pixel and takes its neighbor's.
    """
    n = mask.shape[0]
    return mask[np.clip(n - np.arange(n + 1), 0, n - 1)]


def share_of_globe(mask):
    lat = 90 - (np.arange(mask.shape[0]) + 0.5) * 180 / mask.shape[0]
    w = np.cos(np.radians(lat))
    return float((mask.mean(axis=1) * w).sum() / w.sum())


def main(out_dir):
    """Writes one picture per icy age: the atlas map with the ice this step found outlined in red."""
    import pathlib
    from sea import dem_files, read_dem
    out = pathlib.Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    maps = atlas_maps()
    for age, dem in dem_files():
        src, gap = nearest_map(age, maps)
        ice = ice_mask(maps[src], read_dem(dem), age)
        share = share_of_globe(ice)
        if share < 0.0005:
            continue
        im = cv2.imread(maps[src])
        edges = cv2.morphologyEx(ice.astype(np.uint8), cv2.MORPH_GRADIENT, np.ones((7, 7), np.uint8)).astype(bool)
        im[edges] = (0, 0, 255)
        small = cv2.resize(im, (1200, 600), interpolation=cv2.INTER_AREA)
        cv2.putText(small, f'{int(age)} Ma  map {src}  ice {share:.1%}', (12, 28), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (255, 255, 255), 2)
        cv2.imwrite(str(out / f'ice_{int(age):03d}.jpg'), small)
        print(f'{int(age):4d} Ma  from the {src} Ma map{"" if gap == 0 else f" ({gap} Myr away)"}  ice on {share:.2%} of the globe')


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else '/tmp/ice-check')
