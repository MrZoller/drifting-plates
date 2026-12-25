"""The four future scenarios: how each moves the continents, and which continent each place rides.

Source: Davies, Green & Duarte 2018, "Back to the future: testing different scenarios for the next
supercontinent gathering" (Mendeley Data 342zcbtvw9, CC BY-NC 3.0). Each scenario moves ten rigid
blocks, whole continents, and stores where each block is 25 and 50 million years ahead and then
every 50. In between, a block turns steadily from one stored position to the next.

The files count time backward from 300: file age 300 is today, 275 is 25 million years ahead. They
also place today's continents up to 58 km from where they are; that offset is taken out, so every
place starts where it is.

Each scenario is stored as published, by the decision of 25 December 2026. Three of the four are
the same to 25 million years ahead. Novopangaea already moves Australia and Antarctica its own way.

Writes future.json to the bundle, results/future.json, and a fixture for the site's tests.
Usage: python3 pipeline/future.py
"""
import collections
import itertools
import sys

import numpy as np
import pygplates
from scipy.spatial import cKDTree

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from lib import EARTH_RADIUS_KM, FIXTURES, OUT, RESULTS, WORK, write_json  # noqa: E402

PRESENT = 300.0                    # the files' age for today
NEAR_KM = 300.0                    # a place this close to a block's outline rides with it; the outlines are coarse
GRID = (720, 360)                  # half-degree cells: which block each spot of today's globe rides
SCENARIOS = [('novopangaea', 'Novopangaea', '2_Novopangea'), ('pangaea-ultima', 'Pangaea Ultima', '1_Pangea_Ultima'),
             ('aurica', 'Aurica', '3_Aurica'), ('amasia', 'Amasia', '4_Amasia')]
BLOCK_NAMES = {101: 'North America', 102: 'Greenland', 201: 'South America', 301: 'Western Eurasia', 302: 'Eastern Eurasia',
               701: 'Africa', 702: 'Somalia and Madagascar', 801: 'Australia', 802: 'East Antarctica', 803: 'West Antarctica'}
PLACES = [('San Antonio', -98.49, 29.42), ('Miami', -80.19, 25.76), ('Dakar', -17.47, 14.72), ('New York', -74.01, 40.71),
          ('Halifax', -63.57, 44.65), ('Casablanca', -7.59, 33.57), ('London', -0.13, 51.51), ('Moscow', 37.62, 55.75),
          ('Mumbai', 72.88, 19.08), ('Lhasa', 91.10, 29.65), ('Beijing', 116.40, 39.90), ('Tokyo', 139.69, 35.69),
          ('Sydney', 151.21, -33.87), ('Hobart', 147.33, -42.88), ('Cape Town', 18.42, -33.92), ('Nairobi', 36.82, -1.29),
          ('Douala', 9.70, 4.05), ('Natal', -35.21, -5.79), ('Lima', -77.04, -12.05), ('Anchorage', -149.90, 61.22),
          ('McMurdo Station', 166.67, -77.85), ('Vostok Station', 106.84, -78.46), ('Palmer Station', -64.05, -64.77),
          ('Antananarivo', 47.52, -18.88), ('Nuuk', -51.74, 64.18)]
OFF_THE_BLOCKS = [('Honolulu', -157.86, 21.31), ('Reykjavik', -21.94, 64.15), ('Auckland', 174.76, -36.85), ('Tokyo', 139.69, 35.69),
                  ('Manila', 120.98, 14.60), ('Jakarta', 106.85, -6.21), ('Havana', -82.37, 23.11), ('Colombo', 79.86, 6.93),
                  ('London', -0.13, 51.51), ('Suva', 178.44, -18.14), ('Port Moresby', 147.18, -9.44), ('Tehran', 51.39, 35.69)]
CHECK_AHEAD = [10.0, 25.0, 37.5, 50.0, 80.0, 125.0, 175.0, 200.0, 225.0, 250.0]


def quat(rotation):
    if rotation.represents_identity_rotation():
        return np.array([0.0, 0.0, 0.0, 1.0])
    pole, angle = rotation.get_euler_pole_and_angle()
    return np.append(np.array(pole.to_xyz()) * np.sin(angle / 2), np.cos(angle / 2))


def turn(q, v):
    u, w = q[:3], q[3]
    return v + 2 * w * np.cross(u, v) + 2 * np.cross(u, np.cross(u, v))


def slerp(a, b, t):
    dot = float(a @ b)
    if dot < 0:
        b, dot = -b, -dot
    if dot > 0.9999999:
        q = (1 - t) * a + t * b
    else:
        theta = np.arccos(dot)
        q = (np.sin((1 - t) * theta) * a + np.sin(t * theta) * b) / np.sin(theta)
    return q / np.linalg.norm(q)


def vec(lon, lat):
    lo, la = np.radians(lon), np.radians(lat)
    return np.array([np.cos(la) * np.cos(lo), np.cos(la) * np.sin(lo), np.sin(la)])


def lonlat(v):
    return float(np.degrees(np.arctan2(v[1], v[0]))), float(np.degrees(np.arcsin(np.clip(v[2], -1, 1))))


def km(a, b):
    # by the cross product as well as the dot: an arc cosine alone turns a rounding error of one part
    # in a million into several kilometers when two points nearly coincide
    return float(np.arctan2(np.linalg.norm(np.cross(a, b)), a @ b)) * EARTH_RADIUS_KM


def stored(scenario, block, ahead):
    """A block's rotation at a time ahead, the way the site reads the bundle: blended between stored positions."""
    times, rows = scenario['ahead'], scenario['rotations'][block]
    i = int(np.searchsorted(times, ahead, side='right')) - 1
    if i >= len(times) - 1:
        last = np.array(rows[-1])
        return last / np.linalg.norm(last)       # stored to six places, so not quite of length one
    return slerp(np.array(rows[i]), np.array(rows[i + 1]), (ahead - times[i]) / (times[i + 1] - times[i]))


def main():
    folder = next(WORK.rglob('Matthews_Cont_Lith_extents.gpml')).parent
    extents = list(pygplates.FeatureCollection(str(folder / 'Matthews_Cont_Lith_extents.gpml')))
    ids = sorted({f.get_reconstruction_plate_id() for f in extents})
    assert ids == sorted(BLOCK_NAMES), ids
    index = {pid: i for i, pid in enumerate(ids)}
    models = {key: pygplates.RotationModel(str(folder / f'{stem}.rot')) for key, _, stem in SCENARIOS}

    def model_turn(key, pid, ahead):
        """Straight from the files: the rotation that takes today's ground to where it is `ahead` million years on."""
        return models[key].get_rotation(PRESENT - ahead, pid, PRESENT)

    # 1. Stored positions, as the files have them.
    scenarios = []
    for key, name, stem in SCENARIOS:
        ties = set()
        for f in pygplates.FeatureCollection(str(folder / f'{stem}.rot')):
            for s in f.get_total_reconstruction_pole()[2].get_enabled_time_samples():
                ties.add(s.get_time())
        ahead = sorted(PRESENT - t for t in ties if 0 < t <= PRESENT)       # the files' entry at age 0 is a placeholder
        rows = []
        for pid in ids:
            q = [quat(model_turn(key, pid, a)) for a in ahead]
            for i in range(1, len(q)):
                if q[i] @ q[i - 1] < 0:
                    q[i] = -q[i]
            rows.append([[round(float(c), 6) for c in x] for x in q])
        scenarios.append({'key': key, 'name': name, 'ends': ahead[-1], 'ahead': ahead, 'rotations': rows})

    # 2. Which block each spot of today's globe rides: inside an outline, or within NEAR_KM of one.
    width, height = GRID
    lon = (np.arange(width) + 0.5) / width * 360 - 180
    lat = 90 - (np.arange(height) + 0.5) / height * 180
    lo, la = np.meshgrid(np.radians(lon), np.radians(lat))
    cells = np.stack([np.cos(la) * np.cos(lo), np.cos(la) * np.sin(lo), np.sin(la)], axis=-1).reshape(-1, 3)
    grid = np.zeros(len(cells), np.uint8)
    edge_points, edge_block = [], []
    for f in extents:
        block = index[f.get_reconstruction_plate_id()] + 1
        for g in f.get_geometries():
            dense = g.to_tessellated(np.radians(0.25))
            pts = np.array([p.to_xyz() for p in dense.get_points()])
            edge_points.append(pts)
            edge_block.append(np.full(len(pts), block))
            reach = float(np.arccos(np.clip(pts @ pts.mean(axis=0) / np.linalg.norm(pts.mean(axis=0)), -1, 1)).max())
            middle = pts.mean(axis=0) / np.linalg.norm(pts.mean(axis=0))
            for n in np.where((cells @ middle >= np.cos(min(reach + 0.02, np.pi))) & (grid == 0))[0]:
                if g.is_point_in_polygon(pygplates.PointOnSphere(*cells[n])):
                    grid[n] = block
    inside = int((grid > 0).sum())
    edge_points, edge_block = np.concatenate(edge_points), np.concatenate(edge_block)
    tree = cKDTree(edge_points)
    out = np.where(grid == 0)[0]
    d, nearest = tree.query(cells[out])
    close = 2 * np.arcsin(np.clip(d / 2, 0, 1)) * EARTH_RADIUS_KM <= NEAR_KM
    grid[out[close]] = edge_block[nearest[close]]
    grid = grid.reshape(height, width)
    runs = []
    for value, group in itertools.groupby(grid.reshape(-1).tolist()):
        runs += [value, sum(1 for _ in group)]

    def block_at(lon_, lat_):
        x = min(width - 1, int((lon_ + 180) / 360 * width))
        y = min(height - 1, int((90 - lat_) / 180 * height))
        return int(grid[y, x]) - 1

    OUT.mkdir(parents=True, exist_ok=True)
    bundle = {
        'source': 'Davies, Green & Duarte 2018, Mendeley Data 342zcbtvw9 v1, CC BY-NC 3.0',
        'blocks': [{'id': pid, 'name': BLOCK_NAMES[pid]} for pid in ids],
        'scenarios': scenarios,
        'near_km': NEAR_KM,
        'grid': {'width': width, 'height': height, 'runs': runs,
                 'layout': 'rows from the north pole, columns from 180 west; runs are [value, count, ...]; value is a block plus one, 0 for no block'},
    }
    write_json(OUT / 'future.json', bundle)

    # 3. Check the bundle, read the way the site reads it, against the files read by pyGPlates.
    worst, cases = 0.0, []
    for s in scenarios:
        for name, lo_, la_ in PLACES:
            block = block_at(lo_, la_)
            assert block >= 0, name
            for ahead in CHECK_AHEAD:
                if ahead > s['ends']:
                    continue
                ours = turn(stored(s, block, ahead), vec(lo_, la_))
                theirs = np.array((model_turn(s['key'], ids[block], ahead) * pygplates.PointOnSphere(la_, lo_)).to_xyz())
                worst = max(worst, km(ours, theirs))
                if name in ('San Antonio', 'Miami', 'Dakar', 'Sydney', 'Vostok Station') and ahead in (25.0, 37.5, 125.0, s['ends']):
                    cases.append({'scenario': s['key'], 'place': name, 'lon': lo_, 'lat': la_, 'block': ids[block], 'ahead': ahead,
                                  'lonlat': [round(x, 4) for x in lonlat(theirs)]})

    def place(s, name, ahead):
        lo_, la_ = next((x, y) for n, x, y in PLACES if n == name)
        return turn(stored(s, block_at(lo_, la_), ahead), vec(lo_, la_))

    today_km = km(vec(-80.19, 25.76), vec(-17.47, 14.72))
    florida = {s['name']: {str(int(a)): round(km(place(s, 'Miami', a), place(s, 'Dakar', a))) for a in s['ahead'] if a > 0} for s in scenarios}
    san_antonio = {s['name']: {str(int(a)): round(lonlat(place(s, 'San Antonio', a))[1], 1) for a in (100.0, s['ends'])} for s in scenarios}

    # how far apart the scenarios put each block's middle, 10 and 25 million years ahead
    apart = {}
    for f in extents:
        pid = f.get_reconstruction_plate_id()
        g = next(iter(f.get_geometries()))
        la_, lo_ = g.get_boundary_centroid().to_lat_lon()
        label = f.get_name() if f.get_name() in ('Madagascar',) else BLOCK_NAMES[pid]
        row = {}
        for ahead in (10.0, 25.0):
            pos = [turn(stored(s, index[pid], ahead), vec(lo_, la_)) for s in scenarios]
            others = [p for s, p in zip(scenarios, pos) if s['key'] != 'novopangaea']
            row[f'+{int(ahead)}'] = {'novopangaea_from_the_other_three_km': round(max(km(pos[0], p) for p in others)),
                                     'the_other_three_from_each_other_km': round(max(km(a, b) for a, b in itertools.combinations(others, 2)))}
        apart[label] = row

    land_cells = (grid > 0).mean()
    summary = {
        'source': bundle['source'],
        'blocks': [b['name'] for b in bundle['blocks']],
        'scenarios': {s['name']: {'stored_at_myr_ahead': s['ahead'], 'ends_myr_ahead': s['ends']} for s in scenarios},
        'worst_difference_from_pygplates_km': round(worst, 4),
        'checked': {'places': len(PLACES), 'times_ahead': CHECK_AHEAD},
        'apart_before_the_fork': apart,
        'miami_to_dakar_km': {'today': round(today_km), 'ahead': florida},
        'san_antonio_latitude': san_antonio,
        'grid': {'cells': [width, height], 'inside_an_outline': round(inside / grid.size, 4), 'riding_a_block': round(float(land_cells), 4), 'numbers_stored': len(runs)},
        'places_that_ride_no_block': {name: (BLOCK_NAMES[ids[block_at(lo_, la_)]] if block_at(lo_, la_) >= 0 else None) for name, lo_, la_ in OFF_THE_BLOCKS},
        'bytes': (OUT / 'future.json').stat().st_size,
    }
    write_json(RESULTS / 'future.json', summary)
    write_json(FIXTURES / 'future.json', {
        'note': 'From pipeline/future.py: where pyGPlates puts each place under each scenario, read straight from the published files.',
        'cases': cases,
        'no_block': [[name, lo_, la_] for name, lo_, la_ in OFF_THE_BLOCKS if block_at(lo_, la_) < 0],
        'miami_to_dakar_km': florida,
    })
    print('worst difference from pyGPlates: %.4f km over %d places' % (worst, len(PLACES)), '| bytes', summary['bytes'], '| grid', summary['grid'])
    for k, v in apart.items():
        print(f'  {k:24s}', v)
    print('Miami to Dakar', florida)
    print('San Antonio latitude', san_antonio)
    print('ride no block:', summary['places_that_ride_no_block'])


if __name__ == '__main__':
    main()
