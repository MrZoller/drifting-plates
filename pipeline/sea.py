"""Sea history for every place: land, shoreline, shallow sea, deep ocean or ice, 540 Ma to today.

The PaleoDEMs (Scotese & Wright 2018) are maps of land height and sea depth, one about every
5 million years, drawn in the PALEOMAP plate model. To read a place's history we move the place
back with that same model and read the map at that spot. Phase 0 did this for 20 cities; this
step does it for a grid of present-day places covering the globe, so the site can answer for any
pin by looking up the grid cell the pin sits in today.

Because the answer is stored against where a place is today, it does not depend on the model
the site uses to move the globe.

The PaleoDEMs hold no ice. Ice sheets are read off the painted PaleoAtlas maps of the same
reconstructions by ice.py, and a place under one reads "ice sheet" whatever lies beneath.

Writes:
  site/public/data/v1/sea.bin    one byte per cell per map, a run of whole maps, oldest last, packed with gzip
  site/public/data/v1/sea.json   the grid, the ages and what the byte values mean
  site/tests/fixtures/sea_cities.json   readings at 400 cities, for the site's own test
  pipeline/results/sea.json      coverage, sizes and the comparison with Phase 0

Usage: python3 pipeline/sea.py
"""
import glob
import gzip
import json
import re
import sys

import cv2
import netCDF4
import numpy as np
import pygplates

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from lib import FIXTURES, OUT, REPO, RESULTS, WORK, load_model, write_json  # noqa: E402
from ice import atlas_maps, ice_mask, nearest_map, on_nodes, share_of_globe  # noqa: E402

CELL_DEG = 0.5            # the grid of present-day places; the maps themselves hold about 1 degree of detail
DEEP_M = -1000            # below this the sea counts as deep ocean (Phase 0, section 5)
BOX_NODES = 5             # half-width, in 6 arc-minute nodes, of the box that decides "near the shoreline"
CLASSES = ['no record', 'land', 'near the shoreline', 'shallow sea', 'deep ocean', 'ice sheet']
NONE, LAND, SHORE, SHALLOW, DEEP, ICE = range(6)


def dem_files():
    out = []
    for f in glob.glob(str(WORK / 'paleodem_6min' / '*' / '*.nc')):
        out.append((float(re.search(r'_([0-9.]+)Ma\.nc$', f).group(1)), f))
    return sorted(out)


def read_dem(path):
    """Heights in meters on 6 arc-minute nodes, south to north, longitude from -180, without the repeated last column."""
    ds = netCDF4.Dataset(path)
    z = np.asarray(ds.variables['z'][:], dtype=np.float32)
    if float(ds.variables['latitude'][0]) > 0:            # these grids run north to south
        z = z[::-1]
    assert abs(float(ds.variables['longitude'][0]) + 180) < 1e-6 and z.shape == (1801, 3601)
    return np.ascontiguousarray(z[:, :3600])


def box_extremes(z):
    """Lowest and highest value in the box around each node. Longitude wraps; latitude stops at the poles."""
    pad = np.concatenate([z[:, -BOX_NODES:], z, z[:, :BOX_NODES]], axis=1)
    kernel = np.ones((2 * BOX_NODES + 1, 2 * BOX_NODES + 1), np.uint8)
    lo = cv2.erode(pad, kernel, borderType=cv2.BORDER_REPLICATE)[:, BOX_NODES:-BOX_NODES]
    hi = cv2.dilate(pad, kernel, borderType=cv2.BORDER_REPLICATE)[:, BOX_NODES:-BOX_NODES]
    return lo, hi


def classify(z, lo, hi, ice=None):
    out = np.where(z > 0, LAND, np.where(z > DEEP_M, SHALLOW, DEEP)).astype(np.uint8)
    out[(lo <= 0) & (hi > 0)] = SHORE
    if ice is not None:
        # the ice mask is on the atlas map's pixels, north first; the heights are on nodes, south first.
        # The depth test is repeated on the node itself, so ice is never read over deep ocean.
        out[on_nodes(ice) & (z > DEEP_M)] = ICE
    return out


def rotation_matrix(rot):
    if rot.represents_identity_rotation():
        return np.eye(3)
    lat, lon, angle = rot.get_lat_lon_euler_pole_and_angle_degrees()
    la, lo, a = np.radians([lat, lon, angle])
    k = np.array([np.cos(la) * np.cos(lo), np.cos(la) * np.sin(lo), np.sin(la)])
    K = np.array([[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]])
    return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * (K @ K)


def unit(lon, lat):
    lo, la = np.radians(lon), np.radians(lat)
    return np.stack([np.cos(la) * np.cos(lo), np.cos(la) * np.sin(lo), np.sin(la)], axis=-1)


def assign_plates(part, lon, lat):
    """The PALEOMAP plate each present-day spot belongs to, and how far back that plate's outline goes."""
    plate = np.zeros(len(lon), np.int32)
    appears = np.zeros(len(lon), np.float32)
    for i, (lo, la) in enumerate(zip(lon, lat)):
        hit = part.partition_point(pygplates.PointOnSphere(float(la), float(lo)))
        if hit is None:
            plate[i] = -1
            continue
        f = hit.get_feature()
        plate[i] = f.get_reconstruction_plate_id()
        appears[i] = min(f.get_valid_time()[0], 1e9)
    return plate, appears


class Reader:
    """Reads the class at present-day spots for one age after another."""

    def __init__(self, rm, lon, lat, plate, appears):
        self.rm, self.plate, self.appears = rm, plate, appears
        self.vec = unit(lon, lat)
        self.groups = {int(p): np.nonzero(plate == p)[0] for p in np.unique(plate) if p >= 0}

    def at(self, age, classes):
        out = np.zeros(len(self.plate), np.uint8)
        for pid, idx in self.groups.items():
            rot = self.rm.get_rotation(age, pid, use_identity_for_missing_plate_ids=False)
            if rot is None:
                continue
            idx = idx[self.appears[idx] >= age]
            if not len(idx):
                continue
            v = self.vec[idx] @ rotation_matrix(rot).T
            la = np.degrees(np.arcsin(np.clip(v[:, 2], -1, 1)))
            lo = np.degrees(np.arctan2(v[:, 1], v[:, 0]))
            i = np.rint((la + 90) / 0.1).astype(int)
            j = np.rint((lo + 180) / 0.1).astype(int) % 3600
            out[idx] = classes[i, j]
        return out


def main():
    rm, files = load_model('paleomap')
    part = pygplates.PlatePartitioner(pygplates.FeatureCollection(str(files['static_polygons'])), rm)
    cols, rows = int(360 / CELL_DEG), int(180 / CELL_DEG)
    lon = -180 + CELL_DEG * (np.arange(cols) + 0.5)
    lat = 90 - CELL_DEG * (np.arange(rows) + 0.5)               # north first, like the relief picture
    glon, glat = np.meshgrid(lon, lat)
    print(f'placing {cols * rows:,} present-day spots on the PALEOMAP plates')
    plate, appears = assign_plates(part, glon.ravel(), glat.ravel())
    grid = Reader(rm, glon.ravel(), glat.ravel(), plate, appears)

    cities = json.loads((FIXTURES / 'cities_pygplates.json').read_text())['cases']
    clon = np.array([c['lon'] for c in cities])
    clat = np.array([c['lat'] for c in cities])
    cplate, cappears = assign_plates(part, clon, clat)
    exact = Reader(rm, clon, clat, cplate, cappears)

    dems = dem_files()
    ages = [a for a, _ in dems]
    maps = atlas_maps()
    ice_rows = []
    stack = np.zeros((len(ages), rows, cols), np.uint8)
    direct = np.zeros((len(ages), len(cities)), np.uint8)
    for n, (age, path) in enumerate(dems):
        z = read_dem(path)
        painted, gap = nearest_map(age, maps)
        ice = ice_mask(maps[painted], z, age)
        if ice.any():
            ice_rows.append({'age_ma': age, 'atlas_map_ma': painted, 'share_of_globe': round(share_of_globe(ice), 4)})
        classes = classify(z, *box_extremes(z), ice)
        assert not ((classes == ICE) & (z <= DEEP_M)).any(), f'ice over deep ocean at {age} Ma'
        stack[n] = grid.at(age, classes).reshape(rows, cols)
        direct[n] = exact.at(age, classes)
        if n % 20 == 0:
            print(f'  {age:5.0f} Ma  land {np.mean(stack[n] == LAND):.1%}  ice {np.mean(stack[n] == ICE):.1%}  no record {np.mean(stack[n] == NONE):.1%}')

    # Unpacked the file is 28 MB of mostly repeated bytes, and packed it is under 1 MB. It is packed
    # here, and unpacked by the site, so its size on the wire does not depend on how a host serves it.
    OUT.mkdir(parents=True, exist_ok=True)
    raw = stack.tobytes()
    (OUT / 'sea.bin').write_bytes(gzip.compress(raw, 9, mtime=0))
    write_json(OUT / 'sea.json', {
        'ages': ages, 'cols': cols, 'rows': rows, 'cell_deg': CELL_DEG, 'north_first': True, 'classes': CLASSES,
        'deep_below_m': DEEP_M, 'shore_box_deg': 2 * BOX_NODES * 0.1, 'packed': 'gzip', 'unpacked_bytes': len(raw),
        'layout': 'one byte per cell; a whole map for each age in turn, youngest first; rows north to south, columns from 180 W'})

    # What the grid costs: the same cities read at their exact spots against the cell they fall in.
    ci = np.clip(((90 - clat) / CELL_DEG).astype(int), 0, rows - 1)
    cj = np.clip(((clon + 180) / CELL_DEG).astype(int), 0, cols - 1)
    looked_up = stack[:, ci, cj]
    both = (direct != NONE) & (looked_up != NONE)
    same = (direct == looked_up) & both
    wet = lambda a: (a == SHALLOW) | (a == DEEP)                 # noqa: E731
    dry = lambda a: (a == LAND) | (a == ICE)                      # noqa: E731
    flipped = both & ((wet(direct) & dry(looked_up)) | (dry(direct) & wet(looked_up)))
    write_json(FIXTURES / 'sea_cities.json', {
        'note': 'The class each of 400 cities reads from sea.bin at every age, written by pipeline/sea.py. '
                'The site test reads the same cells and must get the same answers.',
        'ages': ages, 'classes': CLASSES,
        'cities': [{'name': c['name'], 'lon': c['lon'], 'lat': c['lat'], 'reads': ''.join(map(str, looked_up[:, k]))}
                   for k, c in enumerate(cities)]})

    # Against Phase 0, which read 20 cities one at a time.
    phase0 = json.loads((REPO / 'phase0' / 'results' / 'sea_history.json').read_text())
    names = {'land': LAND, 'near shore': SHORE, 'shallow sea': SHALLOW, 'deep ocean': DEEP, 'not yet formed': NONE}
    checked = agree = iced = 0
    for place in phase0['places'].values():
        # the cell is found from today's position, which is the first row's
        lon0, lat0 = place['rows'][0][1], place['rows'][0][2]
        i = min(rows - 1, int((90 - lat0) / CELL_DEG))
        j = min(cols - 1, int((lon0 + 180) / CELL_DEG))
        for age, _, _, _, label in place['rows']:
            now = stack[ages.index(age), i, j]
            if now == ICE:                       # Phase 0 had no ice reading to compare with
                iced += 1
                continue
            checked += 1
            agree += int(now == names[label])

    by_cell = np.ascontiguousarray(stack.transpose(1, 2, 0)).tobytes()       # each cell's whole history together
    write_json(RESULTS / 'sea.json', {
        'grid': {'cell_deg': CELL_DEG, 'cols': cols, 'rows': rows, 'ages': len(ages), 'oldest_ma': ages[-1]},
        'spots_on_no_plate': int(np.sum(plate < 0)),
        'share_by_class_today': {CLASSES[c]: round(float(np.mean(stack[0] == c)), 4) for c in range(6)},
        'share_by_class_all_ages': {CLASSES[c]: round(float(np.mean(stack == c)), 4) for c in range(6)},
        'ice': {'note': 'Ages at which ice.py finds an ice sheet, the atlas map each was read from, and its share of the globe.',
                'ages_with_ice': len(ice_rows), 'atlas_maps': len(maps), 'rows': ice_rows},
        'bytes': {'raw': len(raw), 'gzip_maps_in_turn': len(gzip.compress(raw, 9)),
                  'gzip_cell_histories_together': len(gzip.compress(by_cell, 9))},
        'cities_exact_spot_against_grid_cell': {
            'cities': len(cities), 'readings_compared': int(both.sum()),
            'same': round(float(same.sum() / both.sum()), 4),
            'land_and_sea_swapped': round(float(flipped.sum() / both.sum()), 4),
            'note': 'A reading differs when the city and the center of its cell fall on different sides of an old shoreline.'},
        'phase0_cities': {'readings': checked, 'same': round(agree / checked, 4), 'now_read_as_ice': iced}})
    print(json.dumps(json.loads((RESULTS / 'sea.json').read_text()), indent=1))


if __name__ == '__main__':
    main()
