"""The ridges and trenches the future scenarios' authors sketched, for the plates view ahead of today.

Source: the same files as future.py (Davies, Green & Duarte 2018, Mendeley Data 342zcbtvw9, CC BY-NC
3.0). Beside each scenario's rotations are two files of lines, mid-ocean ridges and subduction zones.
Each line is given a stretch of time it stands for, 25 or 50 million years long, and a plate number
the rotation file does not hold, so it does not move: it is a sketch for that stretch, drawn where
the authors judged the boundary to be, and the next stretch has its own. The paper says the same:
the ridges and subduction zones are schematic and are not animated.

The files do not say which side of a subduction zone sinks, so a trench is stored without one.

A line valid from file age 250 to 201 stands for 50 to 100 million years ahead: the files count
back from 300, and name whole ages, so its end is taken as the start of the next stretch.

Lines are thinned to within 15 km of their published course and stored to a tenth of a degree.
Writes future-lines.json to the bundle and results/future-lines.json.
Usage: python3 pipeline/future_lines.py
"""
import sys

import numpy as np
import pygplates

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from future import PRESENT, SCENARIOS  # noqa: E402
from lib import EARTH_RADIUS_KM, OUT, RESULTS, WORK, write_json  # noqa: E402

KEEP_KM = 15.0                     # a thinned line stays this close to the published one
UNIT = 0.1                         # degrees
RIDGE, TRENCH = 0, 1
FILES = {'novopangaea': ('2_Novopangea_Ridges.gpml', '2_Novopangea_Subduction_zones.gpml'),
         'pangaea-ultima': ('1_Pangea_Ultima_Ridges.gpml', '1._Pangea Ultima Subduction zones.gpml'),
         'aurica': ('3_Aurica_Ridges.gpml', '3_Aurica_Subduction_zones.gpml'),
         'amasia': ('4_Amasia_Ridges.gpml', '4_Amasia_Subduction_zones.gpml')}
ENDS = {'novopangaea': 200, 'pangaea-ultima': 250, 'aurica': 250, 'amasia': 200}


def vec(lonlat):
    lon, lat = np.radians(lonlat[..., 0]), np.radians(lonlat[..., 1])
    return np.stack([np.cos(lat) * np.cos(lon), np.cos(lat) * np.sin(lon), np.sin(lat)], axis=-1)


def off_km(p, a, b):
    """How far point p lies from the great-circle arc a-b, in kilometers."""
    n = np.cross(a, b)
    length = np.linalg.norm(n)
    if length < 1e-12:
        return float(np.arccos(np.clip(p @ a, -1, 1)) * EARTH_RADIUS_KM)
    n = n / length
    foot = p - (p @ n) * n
    foot = foot / np.linalg.norm(foot)
    # between a and b the nearest point is the foot of the perpendicular; beyond them, the nearer end
    if np.cross(a, foot) @ n >= 0 and np.cross(foot, b) @ n >= 0:
        return float(abs(np.arcsin(np.clip(p @ n, -1, 1))) * EARTH_RADIUS_KM)
    return float(min(np.arccos(np.clip(p @ a, -1, 1)), np.arccos(np.clip(p @ b, -1, 1))) * EARTH_RADIUS_KM)


def thin(points):
    """Douglas-Peucker on the sphere: the fewest of the points that keep the line within KEEP_KM."""
    v = vec(points)
    keep = np.zeros(len(points), bool)
    keep[[0, -1]] = True
    stack = [(0, len(points) - 1)]
    while stack:
        i, j = stack.pop()
        if j - i < 2:
            continue
        far = [off_km(v[k], v[i], v[j]) for k in range(i + 1, j)]
        k = int(np.argmax(far))
        if far[k] > KEEP_KM:
            keep[i + 1 + k] = True
            stack += [(i, i + 1 + k), (i + 1 + k, j)]
    return points[keep]


def packed(points):
    """Tenths of a degree: the first point whole, then steps, longitude stepping the short way round."""
    q = np.round(points / UNIT).astype(int)
    out = [int(q[0, 0]), int(q[0, 1])]
    for a, b in zip(q[:-1], q[1:]):
        out += [int((b[0] - a[0] + 1800) % 3600 - 1800), int(b[1] - a[1])]
    return out


def unpacked(numbers):
    lon, lat = numbers[0], numbers[1]
    out = [(lon * UNIT, lat * UNIT)]
    for i in range(2, len(numbers), 2):
        lon = (lon + numbers[i] + 1800) % 3600 - 1800
        lat += numbers[i + 1]
        out.append((lon * UNIT, lat * UNIT))
    return np.array(out)


def main():
    folder = next(p for p in (WORK / 'davies2018').iterdir() if p.is_dir())
    scenarios, results = {}, {}
    for key, _, _ in SCENARIOS:
        lines, worst, before, after = [], 0.0, 0, 0
        for kind, name in zip((RIDGE, TRENCH), FILES[key]):
            for feature in pygplates.FeatureCollection(str(folder / name)):
                begin, end = feature.get_valid_time()
                since = max(0.0, PRESENT - min(begin, PRESENT))
                until = min(float(ENDS[key]), PRESENT - max(end, 0.0) + 1.0)
                if until <= since:
                    continue                                  # a line for a time after the scenario ends
                for geometry in feature.get_geometries():
                    points = np.array([(p.to_lat_lon()[1], p.to_lat_lon()[0]) for p in geometry.get_points()])
                    if len(points) < 2:
                        continue
                    kept = thin(points)
                    stored = packed(kept)
                    # the stored line against the published one: every published point's distance from it
                    back = vec(unpacked(stored))
                    full = vec(points)
                    for p in full:
                        worst = max(worst, min(off_km(p, back[i], back[i + 1]) for i in range(len(back) - 1)))
                    before += len(points)
                    after += len(kept)
                    lines.append([kind, round(since, 1), round(until, 1), stored])
        lines.sort(key=lambda l: (l[1], l[0]))
        scenarios[key] = lines
        # how many lines stand at each moment, to hold the site's reading to
        at = {}
        for ahead in range(0, ENDS[key] + 1, 5):
            t = min(ahead + 0.001, ENDS[key] - 0.001)
            standing = [l for l in lines if l[1] <= t < l[2]]
            at[str(ahead)] = [sum(1 for l in standing if l[0] == RIDGE), sum(1 for l in standing if l[0] == TRENCH)]
        results[key] = {'lines': len(lines), 'points_published': before, 'points_stored': after,
                        'worst_km_from_published': round(worst, 2), 'ridges_and_trenches_standing': at}
        print(f'{key}: {len(lines)} lines, {before} points thinned to {after}, at most {worst:.1f} km from the published line')
    write_json(OUT / 'future-lines.json', {
        'source': 'Davies, Green & Duarte 2018, Mendeley Data 342zcbtvw9 v1, CC BY-NC 3.0',
        'unit_degrees': UNIT, 'kinds': ['ridge', 'trench'],
        'layout': 'per scenario, lines as [kind, million years ahead it stands from, and until, points]; points are tenths of a degree: '
                  'longitude and latitude of the first, then the step to each next point, longitude the short way round',
        'scenarios': scenarios})
    write_json(RESULTS / 'future-lines.json', {'keep_km': KEEP_KM, 'scenarios': results})


if __name__ == '__main__':
    main()
