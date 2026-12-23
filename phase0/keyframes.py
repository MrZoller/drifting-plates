"""Choose, for each plate, the fewest stored rotations that keep blending within a tolerance.

The spec planned one stored rotation per plate per million years. blend_error.py shows that this
strays from pyGPlates where a plate changes course between two whole ages, and that the model
itself makes some plates jump. This script keeps a rotation only where it is needed:

  - it walks each plate's exact rotations (every 0.25 Myr, from blend_error.py's cache);
  - it stretches each blend as far as it can while every sample in between stays within
    TOL_KM of the exact answer;
  - where the model moves a plate very fast for a moment, it keeps enough rotations to follow it.

Writes build/<model>/keyframes.bin and keyframes.json, results/keyframes_<model>.json, and
build/<model>/cases_hard.json (the worst plate-moments found by the scan, for point_test.mjs).

Usage: python3 keyframes.py [model]     (run blend_error.py first)
"""
import gzip
import json
import sys

import numpy as np
import pygplates

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from common import BUILD, EARTH_RADIUS_KM, RESULTS, load_model, write_json  # noqa: E402

MODEL = sys.argv[1] if len(sys.argv) > 1 else 'cao2024'
TOL_KM = 1.0
JUMP_KM = 100.0        # more than this between samples 0.25 Myr apart (400 km per Myr) is flagged
MAX_SPAN = 400         # longest blend, in samples (100 Myr)


def slerp(a, b, t):
    dot = float(np.dot(a, b))
    if dot < 0:
        b, dot = -b, -dot
    dot = min(1.0, dot)
    theta = np.arccos(dot)
    if theta < 1e-9:
        q = (1 - t)[:, None] * a + t[:, None] * b
    else:
        s = np.sin(theta)
        q = (np.sin((1 - t) * theta) / s)[:, None] * a + (np.sin(t * theta) / s)[:, None] * b
    return q / np.linalg.norm(q, axis=1, keepdims=True)


def km_between(q1, q2):
    dot = np.clip(np.abs(np.sum(q1 * q2, axis=-1)), 0, 1)
    return EARTH_RADIUS_KM * 2 * np.arccos(dot)


def pick(q, last):
    """Indices of the samples to keep for one plate, from 0 to last."""
    keep = [0]
    i = 0
    while i < last:
        j = i + 1
        hi = min(last, i + MAX_SPAN)
        # grow the span while every sample inside it stays within tolerance
        step = 1
        best = j
        while j <= hi:
            inner = np.arange(i + 1, j)
            ok = True
            if inner.size:
                t = (inner - i) / (j - i)
                ok = float(km_between(q[inner], slerp(q[i], q[j], t)).max()) <= TOL_KM
            if ok:
                best = j
                step = min(step * 2, 64)
                j += step
            else:
                if step == 1:
                    break
                j = best + 1          # fall back to single steps from the last good end
                step = 1
                if j > hi:
                    break
                inner = np.arange(i + 1, j)
                t = (inner - i) / (j - i)
                if inner.size and float(km_between(q[inner], slerp(q[i], q[j], t)).max()) > TOL_KM:
                    break
                best = j
                j += 1
        keep.append(best)
        i = best
    return keep


def main():
    z = np.load(BUILD / MODEL / 'fine_samples.npz')
    q, defined, ages, plate_ids = z['q'], z['defined'], z['ages'], [int(p) for p in z['plate_ids']]
    fine = float(ages[1] - ages[0])
    rm, files = load_model(MODEL)
    polys = list(pygplates.FeatureCollection(str(files['static_polygons'])))
    appears, biggest = {}, {}
    for f in polys:
        pid = f.get_reconstruction_plate_id()
        begin, _ = f.get_valid_time()
        begin = float(ages[-1]) if begin == float('inf') else min(begin, float(ages[-1]))
        appears[pid] = max(appears.get(pid, 0.0), begin)
        for g in f.get_geometries():
            if isinstance(g, pygplates.PolygonOnSphere) and g.get_area() > biggest.get(pid, (0, None, 0))[0]:
                biggest[pid] = (g.get_area(), g.get_interior_centroid(), begin)

    # make neighbours point the same way, so a blend never takes the long way round
    for i in range(len(plate_ids)):
        flip = np.sum(q[i, 1:] * q[i, :-1], axis=1) < 0
        sign = np.where(np.cumsum(flip) % 2 == 1, -1.0, 1.0)
        q[i, 1:] *= sign[:, None]

    table, total, jumps, undefined_plates = {}, 0, [], 0
    chunks = []
    for i, pid in enumerate(plate_ids):
        ok = defined[i] & (ages <= appears[pid])
        last = int(np.argmin(ok)) - 1 if not ok.all() else len(ages) - 1
        if not ok[0] or last < 0:
            undefined_plates += 1
            continue
        steps = km_between(q[i, :last], q[i, 1:last + 1]) if last > 0 else np.array([])
        for k in np.where(steps > JUMP_KM)[0]:
            jumps.append({'plate': pid, 'between_ma': [float(ages[k]), float(ages[k + 1])], 'km': round(float(steps[k]))})
        keep = pick(q[i], last) if last > 0 else [0]
        rows = np.concatenate([ages[keep][:, None], q[i, keep]], axis=1).astype('<f4')
        table[pid] = {'offset': total, 'count': len(keep), 'reaches_ma': float(ages[last])}
        total += len(keep)
        chunks.append(rows)
    raw = np.concatenate(chunks).tobytes()
    out = BUILD / MODEL
    (out / 'keyframes.bin').write_bytes(raw)
    write_json(out / 'keyframes.json', {'model': MODEL, 'layout': 'float32 little-endian rows of [age_ma, x, y, z, w]',
                                        'tolerance_km': TOL_KM, 'plates': table})

    # Check the stored float32 keyframes against every exact sample.
    stored = np.frombuffer(raw, dtype='<f4').reshape(-1, 5).astype(np.float64)
    worst = 0.0
    for i, pid in enumerate(plate_ids):
        if pid not in table:
            continue
        t = table[pid]
        rows = stored[t['offset']:t['offset'] + t['count']]
        last = int(round(t['reaches_ma'] / fine))
        for a, b in zip(rows[:-1], rows[1:]):
            lo, hi = int(round(a[0] / fine)), int(round(b[0] / fine))
            inner = np.arange(lo, hi + 1)
            frac = (inner - lo) / max(1, hi - lo)
            worst = max(worst, float(km_between(q[i, inner], slerp(a[1:], b[1:], frac)).max()))

    # Hard cases for the point test: the worst plate-moments under the one-per-Myr plan.
    scan = json.loads((RESULTS / f'blend_error_{MODEL}.json').read_text())
    per = int(round(1 / fine))
    hard = []
    for i, pid in enumerate(plate_ids):
        if pid not in table or pid not in biggest:
            continue
        last = int(round(table[pid]['reaches_ma'] / fine))
        idx = np.arange(0, last + 1)
        lo = (idx // per) * per
        hi = np.minimum(lo + per, last)
        frac = np.where(hi > lo, (idx - lo) / np.maximum(1, hi - lo), 0.0)
        err = np.array([float(km_between(q[i, k], slerp(q[i, lo[n]], q[i, hi[n]], np.array([frac[n]]))[0]))
                        for n, k in enumerate(idx) if frac[n] > 0] or [0.0])
        ks = [k for n, k in enumerate(idx) if frac[n] > 0]
        for n in np.argsort(-err)[:2]:
            if err[n] > 5:
                hard.append((float(err[n]), pid, float(ages[ks[n]])))
    hard.sort(reverse=True)
    cases = []
    for km, pid, age in hard[:300]:
        _, pt, _ = biggest[pid]
        lat, lon = pt.to_lat_lon()
        rlat, rlon = (rm.get_rotation(age, pid) * pt).to_lat_lon()
        cases.append({'plate': pid, 'age': age, 'lon': lon, 'lat': lat, 'pygplates': [rlon, rlat], 'uniform_bound_km': round(km, 1)})
    write_json(out / 'cases_hard.json', {'model': MODEL, 'cases': cases})

    summary = {'model': MODEL, 'tolerance_km': TOL_KM, 'plates_with_rotations': len(table),
               'plates_without_a_defined_rotation_today': undefined_plates,
               'keyframes': total, 'keyframes_per_plate_median': int(np.median([t['count'] for t in table.values()])),
               'bytes': len(raw), 'bytes_gzip': len(gzip.compress(raw, 9)),
               'worst_km_at_any_exact_sample': round(worst, 3),
               'one_per_myr_for_comparison': {'keyframes': int(sum(t['reaches_ma'] + 1 for t in table.values())),
                                               'bytes': int(sum(t['reaches_ma'] + 1 for t in table.values()) * 16)},
               'steps_faster_than_400_km_per_myr': {'quarter_myr_steps': len(jumps), 'plates': len({j['plate'] for j in jumps}),
                                      'plate_ids': sorted({j['plate'] for j in jumps}),
                                      'largest': sorted(jumps, key=lambda j: -j['km'])[:10]},
               'hard_cases_written': len(cases), 'old_scan_max_km': scan['schemes']['every 1 Myr']['max_km']}
    write_json(RESULTS / f'keyframes_{MODEL}.json', summary)
    fast = summary['steps_faster_than_400_km_per_myr']
    print({k: v for k, v in summary.items() if k != 'steps_faster_than_400_km_per_myr'})
    print('very fast steps:', fast['quarter_myr_steps'], 'on', fast['plates'], 'plates')


if __name__ == '__main__':
    main()
