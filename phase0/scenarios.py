"""Inspect the four future scenarios of Davies, Green & Duarte (2018).

The dataset is downloaded by hand (see README). In its GPlates files "300" is the present day and
time counts down, so a file age of 250 is 50 million years from now.

Writes results/scenarios.json.

Usage: python3 scenarios.py
"""
import hashlib
import itertools
import json
import sys

import pygplates

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from common import PLACES, RESULTS, SOURCES, WORK, haversine_km, write_json  # noqa: E402

PRESENT = 300.0
FUTURE = [10, 25, 50, 100, 150, 200, 250]
NAMES = {'1_Pangea_Ultima': 'Pangaea Ultima', '2_Novopangea': 'Novopangaea', '3_Aurica': 'Aurica', '4_Amasia': 'Amasia'}


def folder():
    return next(p for p in (WORK / 'davies2018').iterdir() if p.is_dir())


def features_summary(path):
    fc = pygplates.FeatureCollection(str(path))
    windows, kinds, verts = {}, {}, 0
    for f in fc:
        begin, end = f.get_valid_time()
        key = (None if begin == float('inf') else PRESENT - begin, None if end == float('-inf') else PRESENT - end)
        windows[key] = windows.get(key, 0) + 1
        kinds[f.get_feature_type().get_name()] = kinds.get(f.get_feature_type().get_name(), 0) + 1
        for g in f.get_geometries():
            verts += len(g.to_lat_lon_list())
    shown = sorted(windows.items(), key=lambda kv: (kv[0][0] is None, kv[0][0] or 0))
    return {'features': len(fc), 'types': kinds, 'vertices': verts,
            'shown_from_to_myr_ahead': [{'from': a, 'to': b, 'features': n} for (a, b), n in shown]}


def verify(d):
    """The files are downloaded by hand, so check them against the checksums in the dataset's record."""
    want = next(ds for ds in SOURCES['datasets'] if ds['key'] == 'davies2018')['files_sha256']
    bad = [name for name, sha in want.items()
           if not (d / name).exists() or hashlib.sha256((d / name).read_bytes()).hexdigest() != sha]
    if bad:
        sys.exit(f'These files are missing or do not match the record: {bad}')
    return len(want)


def main():
    d = folder()
    checked = verify(d)
    extents = pygplates.FeatureCollection(str(d / 'Matthews_Cont_Lith_extents.gpml'))
    out = {'source': 'Davies, Green & Duarte 2018, Mendeley Data 342zcbtvw9 v1, CC BY-NC 3.0',
           'time_convention': 'file age 300 = present day; future years = 300 - file age',
           'files_matching_the_record': checked,
           'continental_extents': {'polygons': len(extents),
                                   'plate_ids': sorted({f.get_reconstruction_plate_id() for f in extents})},
           'scenarios': {}}
    tracks = {}
    for stem, name in NAMES.items():
        rot_path = d / f'{stem}.rot'
        rm = pygplates.RotationModel(str(rot_path))
        ties, moving = set(), set()
        for f in pygplates.FeatureCollection(str(rot_path)):
            _, mov, seq = f.get_total_reconstruction_pole()
            moving.add(mov)
            for s in seq.get_enabled_time_samples():
                ties.add(s.get_time())
        ahead = sorted(PRESENT - t for t in ties if t <= PRESENT)
        part = pygplates.PlatePartitioner(extents, rm)
        ridges = next(p for p in d.iterdir() if p.name.startswith(stem[0]) and 'Ridges' in p.name)
        subd = next(p for p in d.iterdir() if p.name.startswith(stem[0]) and 'ubduction' in p.name)
        end = max(a for a in ahead if a < PRESENT)      # the file's last entry, at age 0, is a placeholder
        places = {}
        offsets = []
        for pname, lon, lat in PLACES:
            pt = pygplates.PointOnSphere(lat, lon)
            hit = part.partition_point(pt)
            how = 'inside a continent outline'
            if hit is not None:
                pid = hit.get_feature().get_reconstruction_plate_id()
            else:
                # the outlines are coarse; a coastal city can fall just outside. Use the nearest outline.
                near = min(((pygplates.GeometryOnSphere.distance(pt, g), f.get_reconstruction_plate_id())
                            for f in extents for g in f.get_geometries()), key=lambda x: x[0])
                if near[0] * 6371.0 > 300:
                    continue
                pid, how = near[1], f'nearest outline, {round(near[0] * 6371.0)} km away'
            start = rm.get_rotation(PRESENT, pid)
            la0, lo0 = (start * pt).to_lat_lon()
            offsets.append(haversine_km(lon, lat, lo0, la0))
            row = {}
            for yr in FUTURE:
                if yr > end:
                    continue
                # undo the file's small offset at "present", so every place starts where it is today
                la, lo = (rm.get_rotation(PRESENT - yr, pid) * start.get_inverse() * pt).to_lat_lon()
                row[yr] = [round(lo, 2), round(la, 2)]
            places[pname] = {'plate': pid, 'placed_by': how, 'ahead': row}
        tracks[name] = places
        out['scenarios'][name] = {
            'rotation_file': rot_path.name, 'moving_plates': len(moving),
            'tie_points_myr_ahead': [a for a in ahead if 0 < a < PRESENT], 'ends_myr_ahead': end,
            'offset_at_present_km_max': round(max(offsets), 1),
            'ridges': features_summary(ridges), 'subduction_zones': features_summary(subd),
            'places': places,
        }

    # How long do the four scenarios agree? Largest gap between any two scenarios, per place.
    common = [n for n, _, _ in PLACES if all(n in tracks[s] for s in tracks)]
    spread = {}
    for yr in FUTURE:
        gaps = {}
        live = [s for s in tracks if yr in next(iter(tracks[s].values()))['ahead']]
        if len(live) < 2:
            continue
        for n in common:
            pos = [tracks[s][n]['ahead'][yr] for s in live]
            gaps[n] = max(haversine_km(*a, *b) for a, b in itertools.combinations(pos, 2))
        vals = sorted(gaps.values())
        spread[yr] = {'scenarios': len(live), 'median_km': round(vals[len(vals) // 2]), 'max_km': round(vals[-1]),
                      'places_that_differ': sorted(n for n, g in gaps.items() if g > 1),
                      'widest_place': max(gaps, key=gaps.get)}
    out['spread_between_scenarios'] = {'places': common, 'by_myr_ahead': spread}

    # Two questions from the brief: Florida and West Africa, and San Antonio's latitude.
    pair = {}
    for s in tracks:
        if 'Miami' in tracks[s] and 'Dakar' in tracks[s]:
            pair[s] = {yr: round(haversine_km(*tracks[s]['Miami']['ahead'][yr], *tracks[s]['Dakar']['ahead'][yr]))
                       for yr in FUTURE if yr in tracks[s]['Miami']['ahead']}
    out['miami_to_dakar_km'] = {'today': round(haversine_km(-80.19, 25.76, -17.47, 14.72)), 'ahead': pair}
    out['san_antonio_latitude'] = {s: {yr: v[1] for yr, v in tracks[s]['San Antonio']['ahead'].items()}
                                   for s in tracks if 'San Antonio' in tracks[s]}
    write_json(RESULTS / 'scenarios.json', out)

    print('extents:', out['continental_extents']['polygons'], 'polygons,', len(out['continental_extents']['plate_ids']), 'plate ids')
    for s, v in out['scenarios'].items():
        print(s, '| plates', v['moving_plates'], '| ties', v['tie_points_myr_ahead'], '| ridges', v['ridges']['features'], '| subduction', v['subduction_zones']['features'])
    print('spread', {y: (v['scenarios'], v['median_km'], v['max_km'], v['places_that_differ'][:6]) for y, v in spread.items()})
    print('Miami-Dakar', out['miami_to_dakar_km'])
    print('San Antonio lat', out['san_antonio_latitude'])
    one = next(iter(tracks.values()))
    print('placed', len(one), '| by nearest outline:', {n: v['placed_by'] for n, v in one.items() if v['placed_by'].startswith('nearest')},
          '| not placed:', [n for n, _, _ in PLACES if n not in one])
    print('ends', {s: v['ends_myr_ahead'] for s, v in out['scenarios'].items()})


if __name__ == '__main__':
    main()
