"""How far can blending between stored steps stray from pyGPlates, for every plate at every age?

The point test samples 500 places. This scans all plates. For each plate it takes the exact
rotation every 0.25 Myr, then asks: if the site stored only every 1 Myr (or every 0.5 Myr) and
blended in between, what is the largest distance any point on that plate could be misplaced?

Usage: python3 blend_error.py [model] [max_age]
"""
import math
import sys

import numpy as np
import pygplates

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from common import BUILD, EARTH_RADIUS_KM, RESULTS, load_model, write_json  # noqa: E402

MODEL = sys.argv[1] if len(sys.argv) > 1 else 'cao2024'
MAX_AGE = int(sys.argv[2]) if len(sys.argv) > 2 else 1000
FINE = 0.25


def quaternion(rot):
    if rot.represents_identity_rotation():
        return (0.0, 0.0, 0.0, 1.0)
    pole, angle = rot.get_euler_pole_and_angle()
    x, y, z = pole.to_xyz()
    s = math.sin(angle / 2)
    return (x * s, y * s, z * s, math.cos(angle / 2))


def slerp(a, b, t):
    dot = np.sum(a * b, axis=-1, keepdims=True)
    b = np.where(dot < 0, -b, b)
    dot = np.clip(np.abs(dot), 0, 1)
    theta = np.arccos(dot)
    s = np.sin(theta)
    safe = s > 1e-9
    ka = np.where(safe, np.sin((1 - t) * theta) / np.where(safe, s, 1), 1 - t)
    kb = np.where(safe, np.sin(t * theta) / np.where(safe, s, 1), t)
    q = ka * a + kb * b
    return q / np.linalg.norm(q, axis=-1, keepdims=True)


def worst_km(exact, approx):
    """Largest displacement on the sphere between two rotations: R x the angle of their difference."""
    dot = np.clip(np.abs(np.sum(exact * approx, axis=-1)), 0, 1)
    return EARTH_RADIUS_KM * 2 * np.arccos(dot)


def main():
    rm, files = load_model(MODEL)
    appears = {}
    for f in pygplates.FeatureCollection(str(files['static_polygons'])):
        begin, _ = f.get_valid_time()
        pid = f.get_reconstruction_plate_id()
        appears[pid] = max(appears.get(pid, 0.0), MAX_AGE if begin == float('inf') else min(begin, MAX_AGE))
    plate_ids = sorted(appears)
    n = int(MAX_AGE / FINE) + 1
    ages = np.arange(n) * FINE
    cache = BUILD / MODEL / 'fine_samples.npz'
    z = np.load(cache) if cache.exists() else None
    if z is not None and z['ages'].shape == ages.shape and np.allclose(z['ages'], ages) \
            and list(z['plate_ids']) == plate_ids:
        q, defined = z['q'], z['defined']
    else:               # no cache, or one made for another age range or plate list
        q = np.zeros((len(plate_ids), n, 4))
        defined = np.zeros((len(plate_ids), n), dtype=bool)
        for i, pid in enumerate(plate_ids):
            for k in range(n):
                # None means the rotation file has no path from this plate to the anchor at this age.
                rot = rm.get_rotation(float(ages[k]), pid, use_identity_for_missing_plate_ids=False)
                defined[i, k] = rot is not None
                q[i, k] = quaternion(rot) if rot is not None else (0.0, 0.0, 0.0, 1.0)
        cache.parent.mkdir(parents=True, exist_ok=True)
        np.savez_compressed(cache, q=q, defined=defined, ages=ages, plate_ids=np.array(plate_ids))
    exists = (ages[None, :] <= np.array([appears[p] for p in plate_ids])[:, None]) & defined

    out = {'model': MODEL, 'max_age': MAX_AGE, 'plates': len(plate_ids), 'fine_step_myr': FINE, 'schemes': {}}
    per = int(1 / FINE)
    for name, stride in (('every 1 Myr', per), ('every 0.5 Myr', per // 2)):
        err = np.zeros((len(plate_ids), n))
        for off in range(1, stride):
            idx = np.arange(off, n, stride)
            lo = idx - off
            hi = np.minimum(lo + stride, n - 1)
            approx = slerp(q[:, lo], q[:, hi], off / stride)
            err[:, idx] = worst_km(q[:, idx], approx)
        err = np.where(exists, err, 0.0)
        flat = err[err > 0]
        order = np.dstack(np.unravel_index(np.argsort(-err, axis=None)[:12], err.shape))[0]
        out['schemes'][name] = {
            'max_km': float(err.max()),
            'p999_km': float(np.quantile(flat, 0.999)) if flat.size else 0.0,
            'median_km': float(np.median(flat)) if flat.size else 0.0,
            'samples_over_10km': int((err > 10).sum()),
            'samples_over_5km': int((err > 5).sum()),
            'samples_over_1km': int((err > 1).sum()),
            'samples_checked': int(exists.sum()),
            'plates_ever_over_10km': sorted(int(plate_ids[i]) for i in set(np.where(err > 10)[0])),
            'oldest_age_over_5km': float(ages[np.where(err > 5)[1]].max()) if (err > 5).any() else None,
            'worst': [{'plate': int(plate_ids[i]), 'age': float(ages[k]), 'km': round(float(err[i, k]), 2)} for i, k in order],
        }
    # A mixed scheme: finer steps only where plates are fast and tie points fall between whole ages.
    for split in (150, 200, 250):
        if split >= MAX_AGE:
            continue  # nothing older than the split to store more coarsely
        err = np.zeros((len(plate_ids), n))
        for stride, lo_age, hi_age in ((per // 2, 0, split), (per, split, MAX_AGE)):
            for off in range(1, stride):
                idx = np.arange(int(lo_age / FINE) + off, int(hi_age / FINE), stride)
                lo = idx - off
                approx = slerp(q[:, lo], q[:, lo + stride], off / stride)
                err[:, idx] = worst_km(q[:, idx], approx)
        err = np.where(exists, err, 0.0)
        out['schemes'][f'0.5 Myr to {split} Ma, then 1 Myr'] = {
            'max_km': float(err.max()), 'samples_over_10km': int((err > 10).sum()),
            'samples_over_5km': int((err > 5).sum()), 'steps': split * 2 + (MAX_AGE - split) + 1,
        }
    write_json(RESULTS / f'blend_error_{MODEL}.json', out)
    for k, v in out['schemes'].items():
        print(k, {a: (round(b, 3) if isinstance(b, float) else b) for a, b in v.items() if a != 'worst'})
    print('worst at 1 Myr:', out['schemes']['every 1 Myr']['worst'][:6])


if __name__ == '__main__':
    main()
