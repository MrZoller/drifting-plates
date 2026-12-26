"""Plates, their boundaries and how they move, for the plates view.

The model describes each plate at each moment as a closed loop of boundary lines: ridges, trenches,
faults. pyGPlates works out, for a given age, which lines close which plate and where neighboring
lines cut each other off. This step asks it at every whole million years and stores the answer in
a form the site can move smoothly in between:

  - every boundary line is stored once, as it sits on the body that carries it. A trench or a
    fault rides on a plate. A ridge rides on neither of its plates: the model keeps it halfway
    between them, so each ridge gets a rotation history of its own, fitted here;
  - a stretch of a line that is a boundary is stored once too, with the ages it lasts for, the
    two plates it parts, and where along the line it starts and ends as that changes;
  - rotations for every body the site does not already have: ridges, and plates whose crust has
    since sunk into the mantle.

The model changes its lines at whole ages and means the list at age A to hold back to just after
A - 1. So between two whole ages the site uses the older one's list, moves each line with its own
body, and slides the ends of each stretch toward where the younger list has them. A plate's
outline is not stored: the site chains the stretches that name the plate, end to end.

Writes plates.bin and plates.json to the bundle, results/plates.json, and a fixture for the
site's tests. Usage: python3 pipeline/plates.py
"""
import collections
import sys

import numpy as np
import pygplates
from scipy.spatial import cKDTree

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from lib import BUILD, EARTH_RADIUS_KM, FIXTURES, MODEL, OUT, RESULTS, SPAN_MA, keyframe_table, model_files, write_json, write_packed  # noqa: E402

FINE = 0.5            # how finely a body's rotations are sampled before thinning
TOL_KM = 1.0          # thinning keeps a blend between stored rotations within this
SAME_KM = 2.0         # a line seen again within this of its stored shape is the same line
SLIDE_KM = 2.0        # thinning a stretch's ends keeps them within this
LINK_DEG = 6.0        # stretches whose ends are farther apart than this are not chained into one outline
STREAK_MYR = 10.0     # a streak shows this long a path, so a plate's rotations are kept this much further back
COLORS = 7            # tints to share out among plates, so that neighbors differ
KINDS = ['ridge', 'trench, overriding plate on the left', 'trench, overriding plate on the right', 'trench', 'fault', 'other']
KIND_OF = {'MidOceanRidge': 0, 'ContinentalRift': 0, 'SubductionZone': 3, 'Transform': 4, 'Fault': 4, 'FractureZone': 4}
CHECK_AGES = [2.5, 12.5, 37.5, 62.5, 87.5, 112.5, 147.5, 182.5, 222.5, 262.5, 312.5, 367.5, 422.5, 487.5, 552.5, 642.5, 737.5, 842.5, 947.5, 997.5]
NEAR_KM = 25.0


def quat(rotation):
    if rotation.represents_identity_rotation():
        return np.array([0.0, 0.0, 0.0, 1.0])
    pole, angle = rotation.get_euler_pole_and_angle()
    return np.append(np.array(pole.to_xyz()) * np.sin(angle / 2), np.cos(angle / 2))


def turn(q, v):
    """Rotate points v (n by 3) by quaternion q, the way the site does."""
    u, w = q[:3], q[3]
    return v + 2 * w * np.cross(u, v) + 2 * np.cross(u, np.cross(u, v))


def back(q, v):
    return turn(np.append(-q[:3], q[3]), v)


def fit(ref, now):
    """The rotation that carries the points ref onto the points now (both n by 3, same order)."""
    u, _, vt = np.linalg.svd(ref.T @ now)
    d = np.sign(np.linalg.det(vt.T @ u.T))
    m = vt.T @ np.diag([1.0, 1.0, d]) @ u.T
    w = np.sqrt(max(0.0, 1 + m[0, 0] + m[1, 1] + m[2, 2])) / 2
    if w > 1e-6:
        return np.array([(m[2, 1] - m[1, 2]) / (4 * w), (m[0, 2] - m[2, 0]) / (4 * w), (m[1, 0] - m[0, 1]) / (4 * w), w])
    i = int(np.argmax([m[0, 0], m[1, 1], m[2, 2]]))        # a half turn: take the axis from the diagonal
    j, k = (i + 1) % 3, (i + 2) % 3
    s = np.sqrt(max(0.0, 1 + m[i, i] - m[j, j] - m[k, k])) * 2
    q = np.zeros(4)
    q[i], q[j], q[k], q[3] = s / 4, (m[j, i] + m[i, j]) / s, (m[k, i] + m[i, k]) / s, (m[k, j] - m[j, k]) / s
    return q


def slerp(a, b, t):
    dot = float(a @ b)
    if dot < 0:
        b, dot = -b, -dot
    if dot > 0.9999999:
        q = (1 - t)[:, None] * a + t[:, None] * b
    else:
        theta = np.arccos(dot)
        q = (np.sin((1 - t) * theta)[:, None] * a + np.sin(t * theta)[:, None] * b) / np.sin(theta)
    return q / np.linalg.norm(q, axis=1, keepdims=True)


def km_between(q1, q2):
    return EARTH_RADIUS_KM * 2 * np.arccos(np.clip(np.abs(np.sum(q1 * q2, axis=-1)), 0, 1))


def thin(q):
    """Indices of the sampled rotations to keep, so that blending between them stays within TOL_KM."""
    keep, i, last = [0], 0, len(q) - 1
    while i < last:
        best, j = i + 1, i + 2
        while j <= min(last, i + 200):
            inner = np.arange(i + 1, j)
            if float(km_between(q[inner], slerp(q[i], q[j], (inner - i) / (j - i))).max()) > TOL_KM:
                break
            best, j = j, j + 1
        keep.append(best)
        i = best
    return keep


def sample(rows, age):
    """A stored body's rotation at an age, as the site reads it: held at the ends, blended between rows."""
    ages = rows[:, 0]
    i = int(np.searchsorted(ages, age, side='right')) - 1
    if i < 0:
        return rows[0, 1:].astype(float)
    if i >= len(rows) - 1:
        return rows[-1, 1:].astype(float)
    return slerp(rows[i, 1:].astype(float), rows[i + 1, 1:].astype(float), np.array([(age - ages[i]) / (ages[i + 1] - ages[i])]))[0]


def xyz_of(geometry):
    return np.array([p.to_xyz() for p in geometry.get_points()])


def lonlat(v):
    return np.degrees(np.arctan2(v[:, 1], v[:, 0])), np.degrees(np.arcsin(np.clip(v[:, 2], -1, 1)))


def from_lonlat(lon, lat):
    lo, la = np.radians(lon), np.radians(lat)
    return np.stack([np.cos(la) * np.cos(lo), np.cos(la) * np.sin(lo), np.sin(la)], axis=1)


def along(line, p):
    """Where the point p sits along a line of n points, from 0 to n - 1."""
    a, b = line[:-1], line[1:]
    n = np.cross(a, b)
    length = np.linalg.norm(n, axis=1)
    flat = length < 1e-12
    n = n / np.where(flat, 1, length)[:, None]
    q = p - (n @ p)[:, None] * n
    q = q / np.maximum(np.linalg.norm(q, axis=1), 1e-12)[:, None]
    span = np.arctan2(length, np.sum(a * b, axis=1))
    at = np.arctan2(np.sum(np.cross(a, q) * n, axis=1), np.sum(a * q, axis=1))
    f = np.where(flat, 0.0, np.clip(at / np.maximum(span, 1e-12), 0, 1))
    w = np.sin((1 - f) * span)[:, None] * a + np.sin(f * span)[:, None] * b
    w = np.where(flat[:, None], a, w / np.maximum(np.linalg.norm(w, axis=1), 1e-12)[:, None])
    i = int(np.argmin(np.linalg.norm(w - p, axis=1)))
    return i + float(f[i])


def stretch(line, start, end, step_deg=0.5):
    """The points of a line between two positions along it, with long arcs filled in."""
    lo, hi = min(start, end), max(start, end)

    def at(s):
        i = min(int(np.floor(s)), len(line) - 2)
        f = s - i
        angle = np.arccos(np.clip(line[i] @ line[i + 1], -1, 1))
        if angle < 1e-9:
            return line[i]
        p = np.sin((1 - f) * angle) * line[i] + np.sin(f * angle) * line[i + 1]
        return p / np.linalg.norm(p)
    marks = [lo] + [float(i) for i in range(int(np.floor(lo)) + 1, int(np.ceil(hi)))] + [hi]
    pts = [at(s) for s in marks]
    out = [pts[0]]
    for a, b in zip(pts[:-1], pts[1:]):
        angle = np.degrees(np.arccos(np.clip(a @ b, -1, 1)))
        for k in range(1, max(1, int(np.ceil(angle / step_deg))) + 1):
            p = a + (b - a) * k / max(1, int(np.ceil(angle / step_deg)))
            out.append(p / np.linalg.norm(p))
    out = np.array(out)
    return out if start <= end else out[::-1]


def resolve(features, rotations, age):
    resolved, shared = [], []
    pygplates.resolve_topologies(features, rotations, resolved, age, shared)
    return [r for r in resolved if isinstance(r, pygplates.ResolvedTopologicalBoundary)], shared


def whole(section):
    """The whole line a boundary stretch is cut from, as it lies at this age, or None if it is not a line."""
    if isinstance(section, pygplates.ResolvedTopologicalLine):
        g = section.get_resolved_line()
    else:
        g = section.get_reconstructed_geometry()
    return xyz_of(g) if isinstance(g, pygplates.PolylineOnSphere) and len(g) >= 2 else None


def chain(pieces):
    """Join stretches end to end into closed outlines. Each piece is an n by 3 run of points."""
    left, rings = list(pieces), []
    while left:
        ring = [left.pop(0)]
        while left:
            end, start = ring[-1][-1], ring[0][0]
            gaps = [(min(np.linalg.norm(p[0] - end), np.linalg.norm(p[-1] - end)), j) for j, p in enumerate(left)]
            gap, j = min(gaps)
            if gap > np.linalg.norm(start - end) or gap > 2 * np.sin(np.radians(LINK_DEG) / 2):
                break
            p = left.pop(j)
            ring.append(p if np.linalg.norm(p[0] - end) <= np.linalg.norm(p[-1] - end) else p[::-1])
        pts = np.concatenate(ring)
        if len(pts) >= 3:
            rings.append(pts)
    return rings


def main():
    files = model_files(MODEL)
    rotations = pygplates.RotationModel([str(p) for p in files['rotations']])
    features = [f for p in files['topologies'] for f in pygplates.FeatureCollection(str(p))]
    by_id = {f.get_feature_id().get_string(): f for f in features}
    ages = [float(a) for a in range(int(SPAN_MA) + 1)]

    # 1. Ask pyGPlates at every whole age.
    shots, skipped = [], 0
    for age in ages:
        plates, shared = resolve(features, rotations, age)
        drawn, pairs = [], set()
        for s in shared:
            f = s.get_topological_section_feature()
            line = whole(s.get_topological_section())
            if line is None:
                skipped += 1
                continue
            loose = isinstance(s.get_topological_section(), pygplates.ResolvedTopologicalLine)
            for sub in s.get_shared_sub_segments():
                ends = xyz_of(sub.get_resolved_geometry())
                owners = sorted({t.get_feature().get_reconstruction_plate_id() for t in sub.get_sharing_resolved_topologies()})[:2]
                pairs.update((a, b) for a in owners for b in owners if a < b)
                lo, hi = sorted((along(line, ends[0]), along(line, ends[-1])))
                drawn.append((f.get_feature_id().get_string(), line, loose, lo, hi, tuple(owners)))
        shots.append({'age': age, 'drawn': drawn, 'pairs': pairs, 'plates': len(plates)})
    print('whole ages', len(shots), '| sections that are not lines, left out:', skipped)

    # 2. Which body carries each line, and over which ages it is needed.
    def carrier(key, loose, owners):
        if loose:                                  # a line the model itself bends: carried by a plate it bounds
            return ('plate', owners[0] if owners else 0)
        f = by_id[key]
        method = str(f.get_enumeration(pygplates.PropertyName.gpml_reconstruction_method, None))
        return ('ridge', key) if method.startswith('HalfStage') else ('plate', f.get_reconstruction_plate_id())

    need = {}                                      # body -> [youngest age, oldest age] at which it is needed

    def want(body, age):
        lo, hi = need.get(body, (age, age))
        need[body] = (min(lo, max(age - 1, 0.0)), max(hi, age))
    for shot in shots:
        shot['carrier'] = {}
        for key, _, loose, _, _, owners in shot['drawn']:
            body = shot['carrier'].setdefault(key, carrier(key, loose, owners))
            want(body, shot['age'])
            for pid in owners:
                want(('plate', pid), shot['age'])

    # 3. Rotations. Plates the site already has are read from there; the rest get rows here.
    _, have, _ = keyframe_table()
    main_rows = np.frombuffer((BUILD / MODEL / 'keyframes.bin').read_bytes(), '<f4').reshape(-1, 5)
    exact, own = {}, {}                            # exact[body](age) -> quaternion, straight from the model

    def steady(q):
        for i in range(1, len(q)):
            if q[i] @ q[i - 1] < 0:
                q[i] = -q[i]
        return q

    ridge_keys = [b[1] for b in need if b[0] == 'ridge']
    clones, clone_of = [], {}
    for key in ridge_keys:
        c = by_id[key].clone()
        c.set_valid_time(pygplates.GeoTimeInstant.create_distant_past(), pygplates.GeoTimeInstant.create_distant_future())
        clones.append((c, key))
        clone_of[c.get_feature_id().get_string()] = key
    ridge_shape = {key: {} for key in ridge_keys}
    for t in np.arange(0.0, SPAN_MA + FINE / 2, FINE):
        active = [c for c, key in clones if need[('ridge', key)][0] <= t <= need[('ridge', key)][1]]
        if not active:
            continue
        out = []
        pygplates.reconstruct(active, rotations, out, float(t))
        for r in out:
            key = clone_of[r.get_feature().get_feature_id().get_string()]
            g = r.get_reconstructed_geometry()
            if isinstance(g, pygplates.PolylineOnSphere):
                ridge_shape[key].setdefault(float(t), xyz_of(g))
    worst_fit = 0.0
    for key in ridge_keys:
        times = sorted(ridge_shape[key])
        ref = ridge_shape[key][times[0]]
        q = steady(np.array([fit(ref, ridge_shape[key][t]) for t in times]))
        worst_fit = max(worst_fit, max(float(np.linalg.norm(turn(q[i], ref) - ridge_shape[key][t], axis=1).max()) for i, t in enumerate(times)) * EARTH_RADIUS_KM)
        table = np.column_stack([times, q])
        exact[('ridge', key)] = (lambda age, table=table: sample(table, age))
        own[('ridge', key)] = table
    for body, (lo, hi) in need.items():
        if body[0] != 'plate':
            continue
        pid = body[1]
        exact[body] = (lambda age, pid=pid: quat(rotations.get_rotation(float(age), pid)))
        if pid in have and have[pid]['reaches_ma'] >= hi + STREAK_MYR:
            continue
        # Further back than the plate is needed, keep its rotations only while the model still defines them:
        # past that pyGPlates would answer "no rotation", which a streak would draw as a leap.
        times = [t for t in np.arange(lo, hi + STREAK_MYR + FINE / 2, FINE)
                 if t <= hi or rotations.get_rotation(float(t), pid, use_identity_for_missing_plate_ids=False) is not None]
        times = np.array(times[:next((i for i in range(1, len(times)) if times[i] - times[i - 1] > FINE * 1.5), len(times))])
        own[body] = np.column_stack([times, steady(np.array([exact[body](t) for t in times]))])

    order = sorted(need, key=lambda b: (b[0], str(b[1])))
    index = {b: i for i, b in enumerate(order)}
    bodies, row_chunks, offset = [], [], 0
    for body in order:
        entry = {'plate': body[1] if body[0] == 'plate' else -1, 'offset': 0, 'count': 0, 'reaches': 0.0}
        if body in own:
            table = own[body]
            rows = table[thin(table[:, 1:]) if len(table) > 1 else [0]].astype('<f4')
            entry.update(offset=offset, count=len(rows), reaches=float(rows[-1, 0]))
            own[body] = rows
            row_chunks.append(rows)
            offset += len(rows)
        bodies.append(entry)
    rows_all = np.concatenate(row_chunks) if row_chunks else np.zeros((0, 5), '<f4')

    def stored(body):
        """The rows the site will read for a body: its own, or the plate's from the main motion file."""
        if body in own:
            return own[body]
        r = have[body[1]]
        return main_rows[r['offset']:r['offset'] + r['count']]

    # 4. Lines, stored once each on their body; and stretches, each with the ages it lasts for.
    lines, line_of = [], collections.defaultdict(list)

    def line_index(key, body, shape, age):
        ref = back(exact[body](age), shape)
        for i in line_of[(key, body)]:
            if lines[i]['points'].shape == ref.shape and float(np.linalg.norm(lines[i]['points'] - ref, axis=1).max()) * EARTH_RADIUS_KM < SAME_KM:
                return i
        f = by_id[key]
        kind = KIND_OF.get(f.get_feature_type().get_name(), 5)
        if kind == 3:
            kind = {'Left': 1, 'Right': 2}.get(str(f.get_enumeration(pygplates.PropertyName.gpml_subduction_polarity, None)), 3)
        km = float(np.arccos(np.clip(np.sum(ref[:-1] * ref[1:], axis=1), -1, 1)).sum()) * EARTH_RADIUS_KM
        lines.append({'points': ref, 'body': index[body], 'kind': kind, 'km': km})
        line_of[(key, body)].append(len(lines) - 1)
        return len(lines) - 1

    def packed(position, n):
        return int(round(min(max(position / (n - 1), 0.0), 1.0) * 65535))

    tracks, running = [], {}                       # running[line] = the tracks now open on that line, in order along it
    for shot in shots:
        on_line = collections.defaultdict(list)
        for key, shape, _, lo, hi, owners in shot['drawn']:
            i = line_index(key, shot['carrier'][key], shape, shot['age'])
            a, b = packed(lo, len(shape)), packed(hi, len(shape))
            if b > a:
                on_line[i].append((a, b, tuple(index[('plate', pid)] for pid in owners)))
        for i, found in on_line.items():
            found.sort()
            open_now = running.get(i)
            if not open_now or len(open_now) != len(found) or any(t['owners'] != f[2] for t, f in zip(open_now, found)):
                open_now = [{'line': i, 'owners': f[2], 'ages': [], 'lo': [], 'hi': []} for f in found]
                tracks.extend(open_now)
                running[i] = open_now
            for t, (a, b, _) in zip(open_now, found):
                t['ages'].append(shot['age']); t['lo'].append(a); t['hi'].append(b)
        for i in [i for i in running if i not in on_line]:
            del running[i]

    keys, key_start = [], []
    for t in tracks:
        tol = max(1.0, SLIDE_KM / max(lines[t['line']]['km'], 1.0) * 65535)
        a, lo, hi = np.array(t['ages']), np.array(t['lo'], float), np.array(t['hi'], float)
        keep, i = [0], 0
        while i < len(a) - 1:
            best, j = i + 1, i + 2
            while j < len(a):
                f = (a[i + 1:j] - a[i]) / (a[j] - a[i])
                if max(np.abs(lo[i] + (lo[j] - lo[i]) * f - lo[i + 1:j]).max(), np.abs(hi[i] + (hi[j] - hi[i]) * f - hi[i + 1:j]).max()) > tol:
                    break
                best, j = j, j + 1
            keep.append(best)
            i = best
        key_start.append(len(keys))
        keys.extend((int(a[k]), int(lo[k]), int(hi[k])) for k in keep)
    key_start.append(len(keys))

    # 5. A tint for each plate. Over a billion years most plates touch more neighbors than there are
    # tints, so what is kept small is the time two touching plates spend in the same tint.
    together = collections.Counter()               # (a, b) -> whole ages at which the two touch
    for shot in shots:
        together.update(shot['pairs'])
    touching = collections.defaultdict(dict)
    for (a, b), n in together.items():
        touching[a][b] = n
        touching[b][a] = n
    tint = {}

    def cost(pid, color):
        return sum(n for other, n in touching[pid].items() if tint.get(other) == color)
    for pid in sorted(touching, key=lambda p: -sum(touching[p].values())):
        tint[pid] = min(range(COLORS), key=lambda c: (cost(pid, c), c))
    for _ in range(20):                            # let each plate change its mind while that still helps
        changed = False
        for pid in touching:
            best = min(range(COLORS), key=lambda c: (cost(pid, c), c != tint[pid]))
            if cost(pid, best) < cost(pid, tint[pid]):
                tint[pid], changed = best, True
        if not changed:
            break
    clash_ages = sum(n for (a, b), n in together.items() if tint[a] == tint[b])
    clashes = sum(1 for (a, b) in together if tint[a] == tint[b])
    for entry in bodies:
        entry['tint'] = tint.get(entry['plate'], 0) if entry['plate'] >= 0 else 0

    # 6. Write the bundle.
    lon, lat = lonlat(np.concatenate([l['points'] for l in lines]))
    points = np.stack([np.round(lon * 100), np.round(lat * 100)], axis=1).astype('<i2')
    counts = np.array([len(l['points']) for l in lines])
    none = 65535
    arrays = {
        'rows': rows_all.astype('<f4'),
        'points': points,
        'line_start': np.concatenate([[0], np.cumsum(counts)[:-1]]).astype('<u4'),
        'line_count': counts.astype('<u2'),
        'line_body': np.array([l['body'] for l in lines], '<u2'),
        'line_kind': np.array([l['kind'] for l in lines], 'u1'),
        'stretch_line': np.array([t['line'] for t in tracks], '<u2'),
        'stretch_plates': np.array([(list(t['owners']) + [none, none])[:2] for t in tracks], '<u2'),
        'stretch_ages': np.array([(t['ages'][0], t['ages'][-1]) for t in tracks], '<u2'),
        'stretch_key': np.array(key_start, '<u4'),
        'keys': np.array(keys, '<u2'),
    }
    blob, directory = b'', {}
    for name, a in arrays.items():
        blob += b'\0' * (-len(blob) % 4)
        directory[name] = [a.dtype.str.lstrip('<|'), len(blob), int(a.size)]
        blob += a.tobytes()
    OUT.mkdir(parents=True, exist_ok=True)
    packed_bytes = write_packed(OUT / 'plates.bin', blob)
    write_json(OUT / 'plates.json', {
        'model': MODEL, 'packed': 'gzip', 'unpacked_bytes': len(blob), 'kinds': KINDS, 'tints': COLORS, 'link_deg': LINK_DEG, 'streak_myr': STREAK_MYR, 'arrays': directory,
        'layout': 'rows: [age_ma, x, y, z, w]. points: [lon, lat] in hundredths of a degree. stretch_plates: the two bodies a stretch '
                  'parts, 65535 for none. stretch_ages: the youngest and oldest whole age it is listed at; it is drawn from just after '
                  'the youngest minus one. keys: [age_ma, from, to], positions along the line as a share of its length out of 65535, '
                  'blended between rows and held before the first.',
        'bodies': {k: [b[k] for b in bodies] for k in ('plate', 'offset', 'count', 'reaches', 'tint')},
    })

    # 7. Check against pyGPlates, reading the bundle the way the site does.
    line_xyz = [from_lonlat(points[s:s + c, 0] / 100, points[s:s + c, 1] / 100) for s, c in zip(arrays['line_start'], counts)]
    key_rows = np.array(keys, float)
    born = np.array([t['ages'][0] for t in tracks])
    until = np.array([t['ages'][-1] for t in tracks])

    def drawn_at(age):
        """Every stretch in force at an age: (track, kind, points where it lies)."""
        out = []
        for j in np.where((until >= age) & ((born - 1 < age) | (born == 0)))[0]:
            k = key_rows[key_start[j]:key_start[j + 1]]
            lo, hi = np.interp(age, k[:, 0], k[:, 1]), np.interp(age, k[:, 0], k[:, 2])
            i = tracks[j]['line']
            n = len(line_xyz[i]) - 1
            pts = stretch(line_xyz[i], lo / 65535 * n, hi / 65535 * n)
            out.append((int(j), turn(sample(stored(order[lines[i]['body']]), age), pts)))
        return out

    def outlines_at(age):
        mine = collections.defaultdict(list)
        for j, pts in drawn_at(age):
            for body in tracks[j]['owners']:
                mine[body].append(pts)
        return {body: chain(pieces) for body, pieces in mine.items()}

    def filled(v, step_deg=0.5):
        out = [v[:1]]
        for a, b in zip(v[:-1], v[1:]):
            n = max(1, int(np.ceil(np.degrees(np.arccos(np.clip(a @ b, -1, 1))) / step_deg)))
            q = a + (b - a) * (np.arange(1, n + 1) / n)[:, None]
            out.append(q / np.linalg.norm(q, axis=1, keepdims=True))
        return np.concatenate(out)

    def boundary(age):
        _, shared = resolve(features, rotations, age)
        return np.concatenate([filled(xyz_of(sub.get_resolved_geometry())) for s in shared if whole(s.get_topological_section()) is not None
                               for sub in s.get_shared_sub_segments()])

    rng = np.random.default_rng(7)
    probes = rng.normal(size=(1500, 3))
    probes /= np.linalg.norm(probes, axis=1, keepdims=True)
    probe_points = [pygplates.PointOnSphere(*p) for p in probes]

    def plate_under(polygons):
        """For each probe, the first plate whose outline holds it, or -1. polygons: (plate id, PolygonOnSphere)."""
        found = np.full(len(probes), -1)
        for pid, poly in polygons:
            for n, pt in enumerate(probe_points):
                if found[n] < 0 and poly.is_point_in_polygon(pt):
                    found[n] = pid
        return found

    checks, cases = [], []
    for age in CHECK_AGES + [0.0, 100.0, 250.0, 500.0, 1000.0]:
        truth = boundary(age)
        d = drawn_at(age)
        ours = np.concatenate([p for _, p in d])
        missed = cKDTree(ours).query(truth)[0] * EARTH_RADIUS_KM
        extra = cKDTree(truth).query(ours)[0] * EARTH_RADIUS_KM
        row = {'age_ma': age, 'model_boundary_within_25_km_of_ours': round(float((missed < NEAR_KM).mean()), 4),
               'ours_within_25_km_of_model_boundary': round(float((extra < NEAR_KM).mean()), 4),
               'median_km': round(float(np.median(missed)), 2), 'p99_km': round(float(np.percentile(missed, 99)), 1)}
        if age in (2.5, 62.5, 182.5, 422.5, 737.5, 0.0, 250.0):
            plates, _ = resolve(features, rotations, age)
            model = plate_under([(p.get_feature().get_reconstruction_plate_id(), p.get_resolved_boundary()) for p in plates])
            mine = []
            for body, rings in outlines_at(age).items():
                for ring in rings:
                    ring = ring / np.linalg.norm(ring, axis=1, keepdims=True)
                    try:
                        mine.append((order[body][1], pygplates.PolygonOnSphere([tuple(v) for v in ring])))
                    except Exception:          # too few distinct points to be an outline
                        pass
            got = plate_under(mine)
            row['probes_on_the_same_plate'] = round(float((got == model).mean()), 4)
            agree = np.where(got == model)[0]
            if age in (0.0, 62.5, 250.0):
                lo, la = lonlat(probes[agree[:8]])
                cases += [{'age': age, 'lon': round(float(x), 3), 'lat': round(float(y), 3), 'plate': int(g)} for x, y, g in zip(lo, la, got[agree[:8]])]
        checks.append(row)

    kinds_km = collections.Counter()
    for j, t in enumerate(tracks):
        k = keys[key_start[j]]
        kinds_km[KINDS[lines[t['line']]['kind']].split(',')[0]] += (k[2] - k[1]) / 65535 * lines[t['line']]['km'] * len(t['ages'])
    total_km = sum(kinds_km.values())
    summary = {
        'whole_ages': len(shots),
        'plates_at_an_age': {'fewest': min(s['plates'] for s in shots), 'most': max(s['plates'] for s in shots)},
        'bodies': {'all': len(bodies), 'ridges_with_their_own_rotations': len(ridge_keys),
                   'plates_read_from_the_main_motion_file': sum(1 for b in order if b not in own),
                   'plates_with_rows_here': sum(1 for b in own if b[0] == 'plate')},
        'worst_ridge_fit_km': round(worst_fit, 3),
        'lines': len(lines), 'points': int(len(points)), 'stretches': len(tracks), 'stretch_rows': len(keys), 'rotation_rows': int(len(rows_all)),
        'share_of_boundary_length_over_all_ages': {k: round(v / total_km, 3) for k, v in kinds_km.most_common()},
        'tints': COLORS, 'pairs_of_plates_that_touch': len(together), 'pairs_that_touch_in_the_same_tint': int(clashes),
        'share_of_touching_time_in_the_same_tint': round(clash_ages / max(1, sum(together.values())), 4),
        'bytes': {'plates.bin': packed_bytes, 'unpacked': len(blob), 'by_part': {name: int(a.nbytes) for name, a in arrays.items()}},
        'against_pygplates': checks,
    }
    write_json(RESULTS / 'plates.json', summary)

    # 8. A fixture: where a few stretches lie, and which plate a few spots are on, for the site's own reader to match.
    fixture = {'note': 'From pipeline/plates.py, read the way the site reads the bundle. lonlat: the two ends and the middle of a stretch.',
               'stretches': [], 'spots': cases}
    for age in (0.0, 62.5, 250.0, 603.25):
        d = drawn_at(age)
        for n in range(0, len(d), max(1, len(d) // 6)):
            j, pts = d[n]
            lo, la = lonlat(pts[[0, len(pts) // 2, -1]])
            fixture['stretches'].append({'age': age, 'stretch': j, 'in_force': len(d), 'kind': int(lines[tracks[j]['line']]['kind']),
                                         'lonlat': [[round(float(x), 4), round(float(y), 4)] for x, y in zip(lo, la)]})
    write_json(FIXTURES / 'plates.json', fixture)

    print({k: summary[k] for k in ('bodies', 'worst_ridge_fit_km', 'lines', 'points', 'stretches', 'stretch_rows', 'rotation_rows', 'pairs_of_plates_that_touch', 'pairs_that_touch_in_the_same_tint', 'share_of_touching_time_in_the_same_tint')})
    print('bytes', len(blob), summary['bytes']['by_part'])
    for c in checks:
        print(c)


if __name__ == '__main__':
    main()
