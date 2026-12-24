"""Export what the site will ship for plate motion, plus the reference answers for the point test.

For one plate model this writes, under $DRIFTING_PLATES_DATA/build/<model>/:

  rotations.bin    float32 quaternions (x, y, z, w), one per plate per whole million years
  rotations.json   plate ids, time range and layout of rotations.bin
  cases.json       500 places x ages, each with the answer pyGPlates gives

The site never calls pyGPlates. It blends the stored quaternions. point_test.mjs
checks that blending against the answers written here.

Usage: python3 export_rotations.py [model] [max_age]
"""
import gzip
import json
import math
import random
import sys

import numpy as np
import pygplates

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from common import BUILD, PLACES, load_model, write_json  # noqa: E402

MODEL = sys.argv[1] if len(sys.argv) > 1 else 'cao2024'
MAX_AGE = int(sys.argv[2]) if len(sys.argv) > 2 else 1000
SEED = 20261222
WHOLE_AGES = [1, 5, 10, 20, 35, 50, 66, 100, 150, 200, 250, 300, 400, 500, 540, 600, 700, 800, 900, 1000]
HALF_AGES = [a - 0.5 for a in WHOLE_AGES]
# Ages just off the moments where the rotation file changes a plate's course. Blending is weakest here.
ODD_AGES = [10.83, 20.17, 26.67, 30.03, 33.17, 40.17, 47.83, 53.37, 55.83, 67.63,
            79.17, 83.4, 100.3, 120.67, 126.6, 147.3, 154.2, 180.1, 201.7, 250.6]


def quaternion(rot):
    """pyGPlates finite rotation -> (x, y, z, w)."""
    if rot.represents_identity_rotation():
        return (0.0, 0.0, 0.0, 1.0)
    pole, angle = rot.get_euler_pole_and_angle()
    x, y, z = pole.to_xyz()
    s = math.sin(angle / 2)
    return (x * s, y * s, z * s, math.cos(angle / 2))


def main():
    rm, files = load_model(MODEL)
    polys = pygplates.FeatureCollection(str(files['static_polygons']))

    # Every plate id that owns a piece of the surface, with the oldest age any of its pieces reaches.
    appears = {}
    for f in polys:
        pid = f.get_reconstruction_plate_id()
        begin, _ = f.get_valid_time()
        begin = MAX_AGE + 1 if begin == float('inf') else begin
        appears[pid] = max(appears.get(pid, 0.0), begin)
    plate_ids = sorted(appears)

    # 1. Quaternions for every plate at every whole million years.
    n_t = MAX_AGE + 1
    q = np.zeros((len(plate_ids), n_t, 4), dtype=np.float64)
    for i, pid in enumerate(plate_ids):
        prev = None
        for t in range(n_t):
            cur = np.array(quaternion(rm.get_rotation(float(t), pid)))
            if prev is not None and float(np.dot(prev, cur)) < 0:
                cur = -cur          # keep neighbours on the same side, so blending takes the short way
            q[i, t] = cur
            prev = cur
    out = BUILD / MODEL
    out.mkdir(parents=True, exist_ok=True)
    raw = q.astype('<f4').tobytes()
    (out / 'rotations.bin').write_bytes(raw)
    write_json(out / 'rotations.json', {
        'model': MODEL, 'plate_ids': plate_ids, 'first_age': 0, 'last_age': MAX_AGE, 'step_myr': 1,
        'layout': 'float32 little-endian, [plate][age][x, y, z, w]', 'anchor_plate_id': 0,
        'bytes': len(raw), 'bytes_gzip': len(gzip.compress(raw, 9)),
    })

    # 2. 500 places: 20 named cities, 380 on old crust, 100 on young crust (mostly sea floor).
    part = pygplates.PlatePartitioner(polys, rm)
    rng = random.Random(SEED)

    def locate(lon, lat):
        hit = part.partition_point(pygplates.PointOnSphere(lat, lon))
        if hit is None:
            return None
        f = hit.get_feature()
        begin, _ = f.get_valid_time()
        return f.get_reconstruction_plate_id(), (MAX_AGE + 1 if begin == float('inf') else begin)

    places = []
    for name, lon, lat in PLACES:
        loc = locate(lon, lat)
        places.append({'name': name, 'lon': lon, 'lat': lat, 'plate': loc[0], 'appears': loc[1]})
    want = {'old': 380, 'young': 100}
    while want['old'] or want['young']:
        z = rng.uniform(-1, 1)
        lon, lat = rng.uniform(-180, 180), math.degrees(math.asin(z))
        loc = locate(lon, lat)
        if loc is None or loc[0] == 0:
            continue
        kind = 'old' if loc[1] >= 400 else 'young'
        if want[kind]:
            want[kind] -= 1
            places.append({'name': f'{kind} {len(places)}', 'lon': round(lon, 4), 'lat': round(lat, 4),
                           'plate': loc[0], 'appears': loc[1]})

    # 3. pyGPlates answers. A place is skipped at ages before its crust exists.
    cases = []
    for p in places:
        pt = pygplates.PointOnSphere(p['lat'], p['lon'])
        for age in WHOLE_AGES + HALF_AGES + ODD_AGES:
            if age > min(p['appears'], MAX_AGE):
                continue
            rot = rm.get_rotation(float(age), p['plate'], use_identity_for_missing_plate_ids=False)
            if rot is None:         # the model has no rotation for this plate this far back
                continue
            lat, lon = (rot * pt).to_lat_lon()
            cases.append([places.index(p), age, round(lon, 7), round(lat, 7)])
    write_json(out / 'cases.json', {'model': MODEL, 'whole_ages': WHOLE_AGES, 'half_ages': HALF_AGES, 'odd_ages': ODD_AGES,
                                    'places': places, 'cases': cases})
    print(f'{MODEL}: {len(plate_ids)} plates x {n_t} ages, {len(raw)/1e6:.2f} MB '
          f'({len(gzip.compress(raw, 9))/1e6:.2f} MB gzip); {len(places)} places, {len(cases)} cases')


if __name__ == '__main__':
    main()
