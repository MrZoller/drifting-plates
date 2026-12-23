"""Compare the candidate spine models, test a list of textbook facts, and cross-check one model
against the GPlates Web Service.

Writes results/paths.json, results/spine_compare.json, results/known_events.json and
results/gws_check.json.

Usage: python3 compare_models.py
"""
import itertools
import json
import statistics
import sys
import urllib.request

import pygplates

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from common import PLACES, RESULTS, haversine_km, load_model, write_json  # noqa: E402

MODELS = ['cao2024', 'muller2022_mantle', 'muller2022_pmag']
AGES = list(range(0, 1001, 10))
EXTRA = [
    ('Oates Coast, Antarctica', 160.0, -70.0),
    ('McMurdo, Antarctica', 166.67, -77.85),
    ('Dronning Maud Land, Antarctica', 0.0, -72.0),
    ('Scoresbysund, Greenland', -22.0, 70.5),
    ('Trondheim', 10.40, 63.43),
    ('Antananarivo', 47.52, -18.88),
    ('Reykjavik', -21.90, 64.13),
    ('Honolulu', -157.86, 21.31),
]
ALL_PLACES = PLACES + EXTRA


def build_paths(key):
    rm, files = load_model(key)
    part = pygplates.PlatePartitioner(pygplates.FeatureCollection(str(files['static_polygons'])), rm)
    paths = {}
    for name, lon, lat in ALL_PLACES:
        pt = pygplates.PointOnSphere(lat, lon)
        hit = part.partition_point(pt)
        if hit is None:
            continue
        f = hit.get_feature()
        pid = f.get_reconstruction_plate_id()
        begin, _ = f.get_valid_time()
        track = []
        for age in AGES:
            # None means the rotation file has no rotation for this plate at this age. Without this
            # check pyGPlates would hand back "no movement" and the place would sit at today's spot.
            rot = rm.get_rotation(float(age), pid, use_identity_for_missing_plate_ids=False)
            if rot is None:
                track.append([age, None, None])
                continue
            la, lo = (rot * pt).to_lat_lon()
            track.append([age, round(lo, 3), round(la, 3)])
        paths[name] = {'plate': pid, 'crust_appears_ma': None if begin == float('inf') else begin, 'track': track}
    return paths


def at(paths, name, age):
    _, lon, lat = paths[name]['track'][AGES.index(age)]
    return lon, lat


def known(paths, name, age):
    return at(paths, name, age)[0] is not None


def dist(paths, a, b, age):
    return haversine_km(*at(paths, a, age), *at(paths, b, age))


def spine_compare(paths):
    names = [n for n, _, _ in PLACES if all(n in paths[m] for m in MODELS)]
    out = {'places': names, 'pairs': {}}
    for other in MODELS[1:]:
        rows = []
        for age in AGES:
            ok = [n for n in names if known(paths['cao2024'], n, age) and known(paths[other], n, age)]
            d_pos = [haversine_km(*at(paths['cao2024'], n, age), *at(paths[other], n, age)) for n in ok]
            d_lat = [abs(at(paths['cao2024'], n, age)[1] - at(paths[other], n, age)[1]) for n in ok]
            # Frame-independent: do the two models agree on how far apart places are?
            d_rel = [abs(dist(paths['cao2024'], a, b, age) - dist(paths[other], a, b, age))
                     for a, b in itertools.combinations(ok, 2)]
            rows.append({'age': age, 'places_compared': len(ok),
                         'median_position_km': round(statistics.median(d_pos)),
                         'median_latitude_deg': round(statistics.median(d_lat), 1),
                         'max_latitude_deg': round(max(d_lat), 1),
                         'median_spacing_km': round(statistics.median(d_rel))})
        bands = {}
        for lo, hi in ((0, 100), (110, 250), (260, 540), (550, 1000)):
            sel = [r for r in rows if lo <= r['age'] <= hi]
            bands[f'{lo}-{hi} Ma'] = {k: round(statistics.median(r[k] for r in sel), 1)
                                      for k in ('median_position_km', 'median_latitude_deg', 'median_spacing_km')}
            bands[f'{lo}-{hi} Ma']['max_latitude_deg'] = max(r['max_latitude_deg'] for r in sel)
            bands[f'{lo}-{hi} Ma']['fewest_places_compared'] = min(r['places_compared'] for r in sel)
        out['pairs'][f'cao2024 vs {other}'] = {'by_band': bands, 'by_age': rows}
    return out


def known_events(paths):
    def check(model):
        p = paths[model]
        today = lambda a, b: dist(p, a, b, 0)
        for name, age in (('Natal', 150), ('Douala', 150), ('Miami', 250), ('Dakar', 250), ('Halifax', 200),
                          ('Casablanca', 200), ('Mumbai', 100), ('Lhasa', 60), ('Hobart', 100), ('London', 400),
                          ('San Antonio', 250), ('Antananarivo', 200), ('Cape Town', 200), ('New York', 500)):
            assert known(p, name, age), f'{model} has no rotation for {name} at {age} Ma'
        facts = [
            ('South America and Africa fit together at 150 Ma',
             'Natal to Douala', dist(p, 'Natal', 'Douala', 150), 'km', lambda v: v < 0.25 * today('Natal', 'Douala')),
            ('Florida lay against West Africa inside Pangaea at 250 Ma',
             'Miami to Dakar', dist(p, 'Miami', 'Dakar', 250), 'km', lambda v: v < 0.25 * today('Miami', 'Dakar')),
            ('Nova Scotia and Morocco were joined at 200 Ma',
             'Halifax to Casablanca', dist(p, 'Halifax', 'Casablanca', 200), 'km',
             lambda v: v < 0.25 * today('Halifax', 'Casablanca')),
            ('India was deep in the southern hemisphere at 100 Ma',
             'Mumbai latitude', at(p, 'Mumbai', 100)[1], 'deg', lambda v: v < -20),
            ('India was still south of Asia at 60 Ma: Mumbai to Lhasa was far wider than today',
             'Mumbai to Lhasa', dist(p, 'Mumbai', 'Lhasa', 60), 'km', lambda v: v > 2 * today('Mumbai', 'Lhasa')),
            ('Australia was joined to Antarctica at 100 Ma',
             'Hobart to Oates Coast', dist(p, 'Hobart', 'Oates Coast, Antarctica', 100), 'km',
             lambda v: v < 0.25 * today('Hobart', 'Oates Coast, Antarctica')),
            ('Greenland and Norway were joined at 60 Ma',
             'Scoresbysund to Trondheim', dist(p, 'Scoresbysund, Greenland', 'Trondheim', 60), 'km',
             lambda v: v < 0.6 * today('Scoresbysund, Greenland', 'Trondheim')),
            ('Britain was south of the equator at 400 Ma',
             'London latitude', at(p, 'London', 400)[1], 'deg', lambda v: v < 0),
            ('Texas was near the equator at 250 Ma',
             'San Antonio latitude', at(p, 'San Antonio', 250)[1], 'deg', lambda v: abs(v) < 12),
            ('Madagascar was joined to Africa at 200 Ma',
             'Antananarivo to Nairobi', dist(p, 'Antananarivo', 'Nairobi', 200), 'km',
             lambda v: v < 0.6 * today('Antananarivo', 'Nairobi')),
            ('Africa and Antarctica were joined at 200 Ma',
             'Cape Town to Dronning Maud Land', dist(p, 'Cape Town', 'Dronning Maud Land, Antarctica', 200), 'km',
             lambda v: v < 0.5 * today('Cape Town', 'Dronning Maud Land, Antarctica')),
            ('North America straddled the equator at 500 Ma',
             'New York latitude', at(p, 'New York', 500)[1], 'deg', lambda v: abs(v) < 30),
        ]
        return [{'fact': f, 'measure': m, 'value': round(v, 1), 'unit': u, 'holds': bool(ok(v))}
                for f, m, v, u, ok in facts]
    return {m: check(m) for m in MODELS}


def gws_check(paths):
    names = [n for n, _, _ in PLACES]
    lons = ','.join(str(lo) for _, lo, _ in PLACES)
    lats = ','.join(str(la) for _, _, la in PLACES)
    rows, worst = [], 0.0
    for age in (50, 100, 250, 400, 540):
        url = (f'https://gws.gplates.org/reconstruct/reconstruct_points/?lons={lons}&lats={lats}'
               f'&time={age}&model=CAO2024')
        with urllib.request.urlopen(url, timeout=60) as r:
            coords = json.load(r)['coordinates']
        for name, c in zip(names, coords):
            if c is None or name not in paths['cao2024'] or c[0] is None:
                continue
            lon, lat = at(paths['cao2024'], name, age)
            if lon is None:
                rows.append({'place': name, 'age': age, 'local': 'no rotation in the model'})
                continue
            if abs(c[0]) > 360 or abs(c[1]) > 90:      # the service marks "did not exist yet" this way
                rows.append({'place': name, 'age': age, 'service': 'not reconstructed'})
                continue
            d = haversine_km(lon, lat, c[0], c[1])
            worst = max(worst, d)
            rows.append({'place': name, 'age': age, 'km_apart': round(d, 2)})
    return {'model': 'cao2024', 'max_km_apart': round(worst, 2), 'rows': rows}


def main():
    paths = {m: build_paths(m) for m in MODELS}
    write_json(RESULTS / 'paths.json', {'ages': AGES, 'models': paths})
    sc = spine_compare(paths)
    write_json(RESULTS / 'spine_compare.json', sc)
    ke = known_events(paths)
    write_json(RESULTS / 'known_events.json', ke)
    for pair, v in sc['pairs'].items():
        print(pair)
        for band, row in v['by_band'].items():
            print('  ', band, row)
    for m in MODELS:
        print(m, sum(r['holds'] for r in ke[m]), 'of', len(ke[m]), 'facts hold')
        for r in ke[m]:
            print('   ', 'ok ' if r['holds'] else 'NO ', r['measure'], r['value'], r['unit'], '|', r['fact'])
    try:
        g = gws_check(paths)
        write_json(RESULTS / 'gws_check.json', g)
        print('GWS check: max', g['max_km_apart'], 'km over', len(g['rows']), 'points;',
              sum(1 for r in g['rows'] if 'service' in r), 'not reconstructed by the service')
    except Exception as e:  # the service is outside our control
        print('GWS check skipped:', e)


if __name__ == '__main__':
    main()
