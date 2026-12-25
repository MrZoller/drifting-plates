"""What lies between the plates, and the seam test.

The globe draws every surviving piece of crust on its plate (paleo.py). The plate outlines are
today's shapes, and crust has been squeezed and stretched since, so moved back they do not fit
edge to edge: dark slivers of bare globe show through continents. They are filled here.

Each bare spot near crust borrows that crust's frame: it is treated as if it rode on the same
plate. If the crust has a reading, the spot is moved to where the PALEOMAP model puts that plate
and the old map is read there, so next to a plate the fill continues what the map shows beyond
the plate's edge. If it has none, the spot takes what the plate's own picture holds there. The
fill holds for the first 100 km from crust and has given way to the plain deep sea by 300 km. Far
from any plate a borrowed frame means nothing: the two models put the same plate hundreds of
kilometers apart, and open ocean could be read off a continent. So the vanished ocean floor stays
one plain tone, as it was.

The fill is one small picture per map age in the globe's own frame (where things were then, not
where they are today), so unlike the plates it does not ride anything: the site fades from one
age's picture to the next.

The same pass measures the seams, age by age (pipeline/results/seams.json), on a half-degree grid
of the globe. It measures what ships: the plates' pictures are read back from the packed sheets
paleo.py wrote, and the fill is packed, saved, read back and only then measured, so the loss from
packing and from the fill's small size is inside the test.
  - how much of the globe the plates cover, and how much is covered twice;
  - land area and coastline length of what the site draws, against the source map's own;
  - how much of the drawn coastline runs exactly where two plates meet, land on one and sea on
    the other. A real shore has no reason to follow that line, so this share is the seam test.
    Today's value, when nothing has moved, is the floor;
  - how much coastline the plates alone would show where the fill says land goes on: the cracks.

Writes paleo-base.webp and paleo-base-ice.webp and adds them to paleo.json. Run after paleo.py.
Usage: python3 pipeline/base.py
"""
import json
import sys

import cv2
import numpy as np
import pygplates
from PIL import Image
from scipy.spatial import cKDTree

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from ice import atlas_maps, ice_mask, nearest_map, on_nodes  # noqa: E402
from lib import EARTH_RADIUS_KM, MODEL, OUT, RESULTS, SPAN_MA, WORK, keyframe_table, load_model, write_json  # noqa: E402
from paleo import BLUR_PIXELS, PLAIN_M, QUALITY, WIDTH, decode, encode, level_poles, read_at, sheet, smooth  # noqa: E402
from sea import DEEP_M, assign_plates, dem_files, read_dem, rotation_matrix, unit  # noqa: E402

SOURCE_DEG = 0.25             # spacing of the present-day spots that stand for the crust
WORLD = (720, 360)            # the grid the globe is checked on, in its own frame: half a degree
BASE = (256, 128)             # the size of the fill picture that ships
COVER_DEG = 0.22              # a spot of the globe is covered if crust lies this near
FILL_KM, FADE_KM = 100, 300   # the fill holds within the first, and has given way to plain deep sea by the second
BASE_COLS = 8


def source_spots():
    """Present-day spots on a regular grid: where they are, and what each model says of their crust."""
    cache = WORK / f'base_source_{SOURCE_DEG}.npz'
    cols, rows = int(360 / SOURCE_DEG), int(180 / SOURCE_DEG)
    lon = -180 + SOURCE_DEG * (np.arange(cols) + 0.5)
    lat = 90 - SOURCE_DEG * (np.arange(rows) + 0.5)
    glon, glat = [a.ravel() for a in np.meshgrid(lon, lat)]
    if cache.exists():
        d = np.load(cache)
        return glon, glat, d['cao'], d['until'], d['since'], d['pm'], d['pm_appears']
    plates, table, _ = keyframe_table()
    rm, files = load_model(MODEL)
    part = pygplates.PlatePartitioner(pygplates.FeatureCollection(str(files['static_polygons'])), rm)
    cao = np.full(len(glon), -1, np.int32)
    until = np.zeros(len(glon), np.float32)
    since = np.zeros(len(glon), np.float32)
    print(f'placing {len(glon):,} present-day spots on the plates of both models')
    for i, (lo, la) in enumerate(zip(glon, glat)):
        hit = part.partition_point(pygplates.PointOnSphere(float(la), float(lo)))
        if hit is None:
            continue
        f = hit.get_feature()
        pid = f.get_reconstruction_plate_id()
        if pid not in table:
            continue
        begin, end = f.get_valid_time()
        cao[i] = pid
        until[i] = min(begin, table[pid]['reaches_ma'], SPAN_MA)       # as mesh.py has it
        since[i] = max(end, 0.0)
    rm2, files2 = load_model('paleomap')
    part2 = pygplates.PlatePartitioner(pygplates.FeatureCollection(str(files2['static_polygons'])), rm2)
    pm, pm_appears = assign_plates(part2, glon, glat)
    np.savez(cache, cao=cao, until=until, since=since, pm=pm, pm_appears=pm_appears)
    return glon, glat, cao, until, since, pm, pm_appears


def matrices(rm, pids, age):
    out = {}
    for pid in pids:
        rot = rm.get_rotation(age, int(pid), use_identity_for_missing_plate_ids=False)
        if rot is not None:
            out[int(pid)] = rotation_matrix(rot)
    return out


def coast_km(land):
    """Length of the line between land and not-land on a grid of whole-globe rows, north first."""
    rows, cols = land.shape
    dlat, dlon = np.pi / rows, 2 * np.pi / cols
    lat_edge = np.pi / 2 - dlat * np.arange(1, rows)                 # the parallels between rows
    east_west = (land != np.roll(land, -1, axis=1)).sum() * dlat     # each is a north-south step
    north_south = ((land[:-1] != land[1:]).sum(axis=1) * np.cos(lat_edge) * dlon).sum()
    return float((east_west + north_south) * EARTH_RADIUS_KM)


def coast_where_km(land, pick):
    """The length of that line over the pairs of neighboring cells that pick(a, b) chooses."""
    rows, cols = land.shape
    dlat, dlon = np.pi / rows, 2 * np.pi / cols
    lat_edge = np.pi / 2 - dlat * np.arange(1, rows)
    east = lambda a: np.roll(a, -1, axis=1)
    ew = ((land != east(land)) & pick(lambda a: a, east)).sum() * dlat
    ns = (((land[:-1] != land[1:]) & pick(lambda a: a[:-1], lambda a: a[1:])).sum(axis=1) * np.cos(lat_edge) * dlon).sum()
    return float((ew + ns) * EARTH_RADIUS_KM)


def seam_coast_km(land, owner):
    """Shore that runs exactly where two plates meet: land on one, sea on the other.

    A real shore has no reason to follow the line between two plates, so this is the measure of a
    seam. It is not zero even today, when nothing has moved, because some straits and island arcs
    do sit on plate boundaries; today's figure is the floor to compare against.
    """
    return coast_where_km(land, lambda a, b: (a(owner) >= 0) & (b(owner) >= 0) & (a(owner) != b(owner)))


def off_plate_coast_km(land, owner):
    """Shore with bare globe on at least one side: drawn by the fill, not by a plate."""
    return coast_where_km(land, lambda a, b: (a(owner) < 0) | (b(owner) < 0))


def crack_coast_km(land_plates, land_filled, owner):
    """Shore the plates alone would show where the fill says land goes on: a crack, or a continent cut at a plate's edge."""
    def pick(a, b):
        return ((a(owner) >= 0) & (b(owner) < 0) & b(land_filled)) | ((b(owner) >= 0) & (a(owner) < 0) & a(land_filled))
    return coast_where_km(land_plates, pick)


def share(mask, weight):
    return float((mask * weight).sum() / weight.sum())


def look_up(picture, v, nearest=False):
    """Read a whole-globe picture (north first, from 180 W, pixel centers) at unit vectors v."""
    h, w = picture.shape
    fy = (90 - np.degrees(np.arcsin(np.clip(v[:, 2], -1, 1)))) / 180 * h - 0.5
    fx = ((np.degrees(np.arctan2(v[:, 1], v[:, 0])) + 180) / 360 * w - 0.5) % w
    if nearest:
        return picture[np.clip(np.rint(fy).astype(int), 0, h - 1), np.rint(fx).astype(int) % w]
    y0 = np.clip(np.floor(fy).astype(int), 0, h - 2)
    x0 = np.floor(fx).astype(int) % w
    a, b = np.clip(fy - y0, 0, 1), fx - np.floor(fx)
    x1 = (x0 + 1) % w
    return (picture[y0, x0] * (1 - b) + picture[y0, x1] * b) * (1 - a) + (picture[y0 + 1, x0] * (1 - b) + picture[y0 + 1, x1] * b) * a


def tiles(name, size, cols, count):
    """The pictures packed in one of the bundle's sheets, as shipped."""
    w, h = size
    picture = np.asarray(Image.open(OUT / name).convert('L'))
    return [picture[(n // cols) * h:(n // cols + 1) * h, (n % cols) * w:(n % cols + 1) * w] for n in range(count)]


def shipped_pictures():
    """What paleo.py shipped for each age: the stored heights, and the "known and ice" picture."""
    meta = json.loads((OUT / 'paleo.json').read_text())
    heights = [t for f in meta['files'] for t in tiles(f['file'], meta['size'], f['cols'], f['count'])]
    known = tiles(meta['known']['file'], meta['known']['size'], meta['known']['cols'], len(meta['ages']))
    return meta, heights, known


def as_drawn(stored, v):
    """Height in meters where the site would draw it: the stored bytes smoothed between pixels, then turned into meters."""
    return decode(look_up(stored.astype(np.float32), v))


class Composer:
    """Works out, for one map age, what the site draws on every cell of the globe."""

    def __init__(self):
        self.glon, self.glat, self.cao, self.until, self.since, self.pm, self.pm_appears = source_spots()
        self.vec = unit(self.glon, self.glat)
        self.rm_cao, _ = load_model(MODEL)
        self.rm_pm, _ = load_model('paleomap')
        self.cao_ids = np.unique(self.cao[self.cao >= 0])
        self.pm_ids = np.unique(self.pm[self.pm >= 0])
        order = np.argsort(self.cao, kind='stable')
        ids, starts = np.unique(self.cao[order], return_index=True)
        self.by_plate = {int(pid): spots for pid, spots in zip(ids, np.split(order, starts[1:])) if pid >= 0}
        wc, wr = WORLD
        wlon = -180 + 360 / wc * (np.arange(wc) + 0.5)
        self.wlat = 90 - 180 / wr * (np.arange(wr) + 0.5)
        self.cells = unit(*[a.ravel() for a in np.meshgrid(wlon, self.wlat)])
        self.weight = np.repeat(np.cos(np.radians(self.wlat)), wc)
        self.maps = atlas_maps()
        self.today = None

    def at(self, age, path, stored, known_picture):
        """stored, known_picture: what paleo.py shipped for this age, in present-day coordinates."""
        cao, pm, cells = self.cao, self.pm, self.cells
        chord = lambda km: 2 * np.sin(km / EARTH_RADIUS_KM / 2)
        raw = read_dem(path)
        z = smooth(level_poles(raw), BLUR_PIXELS * (360 / WIDTH) / 0.1)      # smoothed as the site's pictures are
        if self.today is None:
            self.today = z
        ice_nodes = (on_nodes(ice_mask(self.maps[nearest_map(age, self.maps)[0]], raw, age)) & (raw > DEEP_M)).astype(np.float32)
        shown_picture = np.minimum(known_picture, 1).astype(np.float32)
        ice_picture = np.maximum(known_picture.astype(np.float32) - 1, 0) / 254
        rc = matrices(self.rm_cao, self.cao_ids, age)
        rp = matrices(self.rm_pm, self.pm_ids, age)
        exists = (cao >= 0) & np.isin(cao, list(rc)) & (self.until >= age) & (self.since <= age)
        known = exists & (pm >= 0) & np.isin(pm, list(rp)) & (self.pm_appears >= age)

        # where every surviving spot of crust was at this age, by the model that moves the globe
        where = np.zeros_like(self.vec)
        for pid, spots in self.by_plate.items():
            idx = spots[exists[spots]]
            if len(idx):
                where[idx] = self.vec[idx] @ rc[pid].T
        e_idx = np.nonzero(exists)[0]
        tree = cKDTree(where[e_idx])
        # The crust on each cell of the globe: the spots within reach, if any. Where plates overlap the
        # site draws them in the order of their numbers, so the highest number is the one that shows.
        d_near, n_near = tree.query(cells, k=4, distance_upper_bound=2 * np.sin(np.radians(COVER_DEG) / 2), workers=-1)
        within = np.isfinite(d_near)
        covered = within[:, 0]
        spots = e_idx[np.where(within, n_near, 0)]
        plate_there = np.where(within, cao[spots], -1)
        on_top = plate_there.argmax(axis=1)
        first = spots[np.arange(len(cells)), on_top]
        twice = covered & (np.where(within, plate_there, plate_there.max(axis=1, keepdims=True)) != plate_there.max(axis=1, keepdims=True)).any(axis=1)
        # a bare cell near crust borrows the frame of the nearest crust
        bare = np.nonzero(~covered)[0]
        d_far, n_far = tree.query(cells[bare], k=1, distance_upper_bound=chord(FADE_KM), workers=-1)
        reach = np.isfinite(d_far)
        anchor = first.copy()
        anchor[bare[reach]] = e_idx[n_far[reach]]
        filled = np.zeros(len(cells), bool)
        filled[bare[reach]] = True
        far_km = np.zeros(len(cells))
        far_km[bare[reach]] = 2 * np.arcsin(d_far[reach] / 2) * EARTH_RADIUS_KM

        height = np.full(len(cells), PLAIN_M, np.float32)
        frozen = np.zeros(len(cells), np.float32)
        # 1. cells on crust, and bare cells whose nearest crust has no reading: what the site's own pictures hold there
        use = np.nonzero(covered | (filled & ~known[anchor]))[0]
        order = np.argsort(cao[anchor[use]], kind='stable')
        pids, starts = np.unique(cao[anchor[use]][order], return_index=True)
        for pid, part in zip(pids, np.split(order, starts[1:])):
            idx = use[part]
            today_spot = cells[idx] @ rc[int(pid)]                      # back to where that crust is today
            shown = look_up(shown_picture, today_spot) >= 0.5
            height[idx] = np.where(shown, as_drawn(stored, today_spot), read_at(self.today, today_spot))
            frozen[idx] = np.where(shown, look_up(ice_picture, today_spot), 0)
        # 2. bare cells whose nearest crust has a reading: the old map itself, read in that crust's frame
        use = np.nonzero(filled & known[anchor])[0]
        key = cao[anchor[use]].astype(np.int64) * 100000 + pm[anchor[use]]
        order = np.argsort(key, kind='stable')
        keys, starts = np.unique(key[order], return_index=True)
        for k, part in zip(keys, np.split(order, starts[1:])):
            idx = use[part]
            then = (cells[idx] @ rc[int(k // 100000)]) @ rp[int(k % 100000)].T      # to today, then to where PALEOMAP has it
            height[idx] = read_at(z, then)
            frozen[idx] = read_at(ice_nodes, then)
        on_plates = np.where(covered, height, PLAIN_M).astype(np.float32)
        # the fill gives way to the plain deep sea with distance from the crust it borrows from
        hold = np.clip((FADE_KM - far_km) / (FADE_KM - FILL_KM), 0, 1)
        hold = np.where(covered, 1, np.where(filled, hold * hold * (3 - 2 * hold), 0)).astype(np.float32)
        return {'fill': PLAIN_M + (height - PLAIN_M) * hold, 'fill_ice': frozen * hold, 'on_plates': on_plates, 'covered': covered,
                'twice': twice, 'owner': np.where(covered, cao[first], -1).astype(np.int32), 'map_land': read_at(z, cells) > 0}


def main():
    c = Composer()
    wc, wr = WORLD
    weight = c.weight
    grid = lambda a: a.reshape(wr, wc)
    small = lambda a: cv2.resize(grid(a), BASE, interpolation=cv2.INTER_AREA)
    meta, stored, known = shipped_pictures()
    dems = dem_files()
    assert [a for a, _ in dems] == meta['ages'], 'run paleo.py first'

    # First pass: what the plates show on every cell, and the fill for the cells between them.
    kept, base_tiles, ice_tiles = [], [], []
    for n, (age, path) in enumerate(dems):
        d = c.at(age, path, stored[n], known[n])
        base_tiles.append(encode(small(d['fill'])))
        ice_tiles.append(np.clip(np.rint(small(d['fill_ice']) * 255), 0, 255).astype(np.uint8))
        kept.append({k: d[k] for k in ('on_plates', 'covered', 'twice', 'owner', 'map_land')})
        if n % 12 == 0:
            print(f'  {age:5.0f} Ma  filled', flush=True)
    picture, rows = sheet(base_tiles, BASE_COLS)
    Image.fromarray(picture, 'L').save(OUT / 'paleo-base.webp', quality=QUALITY, method=6)
    ice_picture, _ = sheet(ice_tiles, BASE_COLS)
    Image.fromarray(ice_picture, 'L').save(OUT / 'paleo-base-ice.webp', lossless=True, method=6)
    meta['base'] = {'file': 'paleo-base.webp', 'ice': 'paleo-base-ice.webp', 'size': list(BASE), 'cols': BASE_COLS, 'rows': rows,
                    'frame': 'where things were at that age, not where they are today',
                    'encoding': 'heights as in the main pictures; ice as byte / 255'}
    (OUT / 'paleo.json').write_text(json.dumps(meta, separators=(',', ':')))

    # Second pass: the seam test, on the fill as it shipped.
    shipped_fill = tiles('paleo-base.webp', BASE, BASE_COLS, len(dems))
    rows_out = []
    for (age, _), d, fill in zip(dems, kept, shipped_fill):
        covered = d['covered']
        drawn = np.where(covered, d['on_plates'], as_drawn(fill, c.cells))
        land, land_plates = drawn > 0, d['on_plates'] > 0
        row = {
            'age_ma': age,
            'covered': round(share(covered, weight), 4),
            'covered_twice': round(share(d['twice'], weight), 4),
            'land_in_map': round(share(d['map_land'], weight), 4),
            'land_drawn': round(share(land, weight), 4),
            'land_drawn_without_fill': round(share(land_plates, weight), 4),
            'land_that_is_fill': round(share(land & ~covered, weight) / max(share(land, weight), 1e-9), 4),
            'coast_km_in_map': round(coast_km(grid(d['map_land']))),
            'coast_km_drawn': round(coast_km(grid(land))),
            'coast_km_drawn_without_fill': round(coast_km(grid(land_plates))),
            'seam_coast_km': round(seam_coast_km(grid(land), grid(d['owner']))),
            'crack_coast_km_closed_by_fill': round(crack_coast_km(grid(land_plates), grid(land), grid(d['owner']))),
            'coast_km_off_the_plates': round(off_plate_coast_km(grid(land), grid(d['owner']))),
        }
        rows_out.append(row)
        if len(rows_out) % 12 == 1:
            print(f"  {age:5.0f} Ma  covered {row['covered']:.1%}  land {row['land_in_map']:.1%} in map, {row['land_drawn']:.1%} drawn  "
                  f"seam shore {row['seam_coast_km'] / row['coast_km_drawn']:.1%}  coast x{row['coast_km_drawn'] / row['coast_km_in_map']:.2f}", flush=True)

    past = [r for r in rows_out if r['age_ma'] > 0]
    ratio = lambda r, k: r[k] / r['coast_km_in_map']
    summary = {
        'ages': len(rows_out),
        'coastline_drawn_over_map': {'median': round(float(np.median([ratio(r, 'coast_km_drawn') for r in past])), 3),
                                     'worst': round(max(ratio(r, 'coast_km_drawn') for r in past), 3),
                                     'worst_at_ma': max(past, key=lambda r: ratio(r, 'coast_km_drawn'))['age_ma']},
        'coastline_drawn_over_map_without_fill': {'median': round(float(np.median([ratio(r, 'coast_km_drawn_without_fill') for r in past])), 3),
                                                  'worst': round(max(ratio(r, 'coast_km_drawn_without_fill') for r in past), 3)},
        'land_drawn_over_map': {'median': round(float(np.median([r['land_drawn'] / r['land_in_map'] for r in past])), 3),
                                'least': round(min(r['land_drawn'] / r['land_in_map'] for r in past), 3),
                                'most': round(max(r['land_drawn'] / r['land_in_map'] for r in past), 3)},
        'land_drawn_over_map_without_fill': {'median': round(float(np.median([r['land_drawn_without_fill'] / r['land_in_map'] for r in past])), 3)},
        'seam_coast_over_coast_drawn': {
            'today': round(rows_out[0]['seam_coast_km'] / rows_out[0]['coast_km_drawn'], 3),
            'median': round(float(np.median([r['seam_coast_km'] / r['coast_km_drawn'] for r in past])), 3),
            'worst': round(max(r['seam_coast_km'] / r['coast_km_drawn'] for r in past), 3),
            'worst_at_ma': max(past, key=lambda r: r['seam_coast_km'] / r['coast_km_drawn'])['age_ma']},
        'crack_coast_closed_by_fill_over_coast_without_fill': {
            'median': round(float(np.median([r['crack_coast_km_closed_by_fill'] / r['coast_km_drawn_without_fill'] for r in past])), 3),
            'worst': round(max(r['crack_coast_km_closed_by_fill'] / r['coast_km_drawn_without_fill'] for r in past), 3)},
        'coast_off_the_plates_over_coast_drawn': {
            'median': round(float(np.median([r['coast_km_off_the_plates'] / r['coast_km_drawn'] for r in past])), 3),
            'worst': round(max(r['coast_km_off_the_plates'] / r['coast_km_drawn'] for r in past), 3)},
        'covered_twice_worst': round(max(r['covered_twice'] for r in past), 4),
    }
    # The rule set for the Phase 2 gate before the shipped pictures were measured. A seam would put more
    # shore on the lines between plates than there is today, and lost or doubled crust would pull the
    # land area away from the map's. The rule is kept as set; ages that miss it are listed, not hidden.
    floor = summary['seam_coast_over_coast_drawn']['today']
    over = [r['age_ma'] for r in past if r['seam_coast_km'] / r['coast_km_drawn'] > floor + 0.05]
    off = [r['age_ma'] for r in rows_out if abs(r['land_drawn'] / r['land_in_map'] - 1) > 0.10]
    gate = {
        'seam_coast_no_more_than_today_plus': 0.05,
        'land_within_of_the_map': 0.10,
        'ages_with_more_seam_coast': over,
        'ages_with_land_off': off,
        'passed': not over and not off,
    }
    write_json(RESULTS / 'seams.json', {
        'note': 'Measured on a half-degree grid of the globe at each map age. "Drawn" is what the site shows: the plates over the fill.',
        'bytes': {'base': (OUT / 'paleo-base.webp').stat().st_size, 'base_ice': (OUT / 'paleo-base-ice.webp').stat().st_size},
        'gate': gate, 'summary': summary, 'by_age': rows_out})
    print(json.dumps(summary, indent=1))
    print('gate', gate)


if __name__ == '__main__':
    main()
