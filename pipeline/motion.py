"""Pack each plate's keyframes for the site, and measure how fast the plates really move.

The keyframes come from phase0/keyframes.py: for every plate, the fewest stored rotations that
keep a blend within 1 km of the model. They are copied as they are. Nothing is eased.

The speed check answers a Phase 0 question. Phase 0 counted 61 plates that "lurch", using the
size of each rotation step, which is how far the fastest point anywhere on the globe would move.
A small plate turning about a nearby axis scores high on that measure while its own ground
hardly moves. Here the speed is measured on each plate's own outline, while that crust exists.

Writes motion.bin and motion.json to the bundle and results/motion.json.
Usage: python3 pipeline/motion.py
"""
import collections
import sys

import numpy as np
import pygplates

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from lib import BUILD, EARTH_RADIUS_KM, MODEL, OUT, RESULTS, keyframe_table, model_files, write_json, write_packed  # noqa: E402

FINE = 0.25


def rotate(q, p):
    """Rotate points p (m,3) by quaternions q (n,4 as x,y,z,w). Returns (n,m,3)."""
    v, w, pp = q[:, None, :3], q[:, None, 3:4], p[None]
    t = 2 * np.cross(v, pp)
    return pp + w * t + np.cross(v, t)


def speeds(plates, rows):
    z = np.load(BUILD / MODEL / 'fine_samples.npz')
    q, ages, ids = z['q'], z['ages'], [int(p) for p in z['plate_ids']]
    outline, area, names = collections.defaultdict(list), collections.Counter(), {}
    for f in pygplates.FeatureCollection(str(model_files(MODEL)['static_polygons'])):
        pid = f.get_reconstruction_plate_id()
        begin, _ = f.get_valid_time()
        names.setdefault(pid, f.get_name())
        for g in f.get_geometries():
            ring = np.array([p.to_xyz() for p in g.get_exterior_ring_points()])
            outline[pid].append((begin, ring[np.linspace(0, len(ring) - 1, min(len(ring), 12)).astype(int)]))
            area[pid] += g.get_area()
    ground, turn = {}, {}
    for i, pid in enumerate(ids):
        if pid not in rows:
            continue
        last = int(round(rows[pid]['reaches_ma'] / FINE))
        if last < 1:
            continue
        s = np.zeros(last)
        for begin, pts in outline[pid]:
            n = min(last, int(min(begin, 1e9) / FINE))        # this crust exists up to its begin age
            if n < 1:
                continue
            r = rotate(q[i, :n + 1], pts)
            step = np.arccos(np.clip((r[1:] * r[:-1]).sum(-1), -1, 1)).max(axis=1) * EARTH_RADIUS_KM
            s[:n] = np.maximum(s[:n], step)
        ground[pid] = s / FINE
        turn[pid] = np.degrees(2 * np.arccos(np.clip(np.abs((q[i, :last] * q[i, 1:last + 1]).sum(-1)), 0, 1))) / FINE
    every = np.concatenate(list(ground.values()))
    sphere = 4 * np.pi

    def over(limit):
        hit = [p for p, s in ground.items() if (s > limit).any()]
        return {'quarter_myr_steps': int(sum(int((s > limit).sum()) for s in ground.values())), 'plates': len(hit),
                'share_of_surface_pct': round(100 * sum(area[p] for p in hit) / sphere, 2)}

    fastest = sorted(((float(s.max()), p, float(ages[int(s.argmax())])) for p, s in ground.items()), reverse=True)[:8]
    spins = sorted(((float(t.max()), p, float(ages[int(t.argmax())])) for p, t in turn.items()), reverse=True)[:8]
    spinners = [p for p, t in turn.items() if (t > 5).any()]
    return {
        'measured_on': "each plate's own outline, every 0.25 Myr, while that crust exists",
        'ground_speed_km_per_myr': {'median': round(float(np.median(every))), 'p99': round(float(np.percentile(every, 99))),
                                    'p99_9': round(float(np.percentile(every, 99.9))), 'max': round(float(every.max()))},
        'faster_than_400': over(400), 'faster_than_300': over(300), 'faster_than_250': over(250),
        'fastest_ground': [{'km_per_myr': round(v), 'plate': p, 'name': names[p], 'at_ma': a} for v, p, a in fastest],
        'turning_faster_than_5_deg_per_myr': {'plates': len(spinners),
                                              'share_of_surface_pct': round(100 * sum(area[p] for p in spinners) / sphere, 2)},
        'fastest_turns': [{'deg_per_myr': round(v, 1), 'plate': p, 'name': names[p], 'at_ma': a} for v, p, a in spins],
    }


def main():
    plates, rows, table = keyframe_table()
    OUT.mkdir(parents=True, exist_ok=True)
    raw = (BUILD / MODEL / 'keyframes.bin').read_bytes()
    packed_bytes = write_packed(OUT / 'motion.bin', raw)
    write_json(OUT / 'motion.json', {
        'model': MODEL, 'layout': table['layout'], 'tolerance_km': table['tolerance_km'], 'packed': 'gzip', 'unpacked_bytes': len(raw),
        'ids': plates, 'offset': [rows[p]['offset'] for p in plates], 'count': [rows[p]['count'] for p in plates],
        'reaches': [rows[p]['reaches_ma'] for p in plates],
    })
    summary = {'plates': len(plates), 'keyframes': int(sum(rows[p]['count'] for p in plates)),
               'bytes': packed_bytes, 'unpacked_bytes': len(raw), 'speeds': speeds(plates, rows)}
    write_json(RESULTS / 'motion.json', summary)
    print({k: v for k, v in summary.items() if k != 'speeds'})
    print('ground speed', summary['speeds']['ground_speed_km_per_myr'], '| faster than 400:', summary['speeds']['faster_than_400'])


if __name__ == '__main__':
    main()
