"""Today's coastlines and country borders, as a picture the globe can carry on its plates.

Once the globe shows ancient shores it is hard to tell where anything is. A faint outline of
today's coasts and borders, riding on the plates, answers that. It is drawn by the same shader
that draws the land, looked up from where each piece of crust sits today, so the lines need no
geometry of their own, exist exactly where and when their crust does, and never cross a plate edge.

The picture holds distances, not lines. For every pixel of a present-day picture it stores how far
the nearest line is, in kilometers, with a sign for which side the pixel is on. The shader draws a
line where that distance is under a pixel's width on the screen, so the line stays thin and sharp
at any zoom. The sign matters: a distance without one cannot be smoothed between pixels across a
line, and the line breaks into beads.

  - coast: negative on today's land, positive at sea.
  - borders: a line between countries has no sides of its own, so each piece of land is given one
    of four colors such that no two neighbors share one. The two bits of the color are two fields;
    every border is the edge of at least one of them. At sea a pixel takes the color of the nearest
    land, so a coast is never an edge of these fields; the shader draws borders on land only.

Source: Natural Earth 4.1.0, 1:50 million, countries, as packed in the world-atlas package
(version 2.0.2). Borders are as Natural Earth draws them. They are here to help find places and
are not a statement about any disputed line.

Writes outlines.webp and outlines.json to the bundle. Usage: python3 pipeline/outlines.py
"""
import json
import subprocess
import sys
import tarfile

import cv2
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from lib import EARTH_RADIUS_KM, OUT, RESULTS, WORK, write_json  # noqa: E402
from sea import unit  # noqa: E402

PACKAGE, VERSION = 'world-atlas', '2.0.2'
WIDTH, HEIGHT = 2048, 1024        # the picture that ships: 0.18 degrees a pixel, as fine as the relief
FINE = 4                          # the outlines are first drawn this many times finer each way
MAX_KM = 64.0                     # distances beyond this are stored as this
QUALITY = 92
# Places to check the picture by: (name, lat, lon, on today's land?, a border within 40 km?)
CHECKS = [
    ('Wichita, Kansas', 37.69, -97.34, True, False),
    ('mid Pacific', 0.0, -140.0, False, False),
    ('49th parallel, Manitoba', 49.0, -100.0, True, True),
    ('Alice Springs', -23.7, 133.88, True, False),
    ('Geneva', 46.2, 6.14, True, True),
    ('El Paso', 31.76, -106.49, True, True),
    ('South Pole', -89.5, 0.0, True, False),
    ('North Pole', 89.5, 0.0, False, False),
]


def atlas():
    folder = WORK / 'naturalearth'
    path = folder / 'package' / 'countries-50m.json'
    if not path.exists():
        folder.mkdir(parents=True, exist_ok=True)
        subprocess.run(['npm', 'pack', f'{PACKAGE}@{VERSION}'], check=True, cwd=folder, capture_output=True)
        with tarfile.open(folder / f'{PACKAGE}-{VERSION}.tgz') as tar:
            tar.extractall(folder, filter='data')
    return json.loads(path.read_text())


def lands(topology):
    """Every separate piece of land: (country name, rings as lon/lat arrays, the arcs round its edge)."""
    scale, translate = topology['transform']['scale'], topology['transform']['translate']
    arcs = [np.cumsum(np.array(a, np.float64), axis=0) * scale + translate for a in topology['arcs']]
    ring = lambda ids: np.concatenate([arcs[i] if i >= 0 else arcs[~i][::-1] for i in ids])
    out = []
    for g in topology['objects']['countries']['geometries']:
        polygons = [g['arcs']] if g['type'] == 'Polygon' else g['arcs']
        for polygon in polygons:
            out.append((g['properties']['name'], [ring(r) for r in polygon], {i if i >= 0 else ~i for r in polygon for i in r}))
    return out


def four_colors(pieces):
    """A color 0 to 3 for each piece of land, so that pieces sharing an edge never share a color."""
    owners = {}
    for n, (_, _, edge) in enumerate(pieces):
        for arc in edge:
            owners.setdefault(arc, []).append(n)
    near = [set() for _ in pieces]
    for both in owners.values():
        for a in both:
            near[a].update(b for b in both if b != a and pieces[b][0] != pieces[a][0])
    color = [-1] * len(pieces)
    order = sorted(range(len(pieces)), key=lambda n: -len(near[n]))

    def place(k):
        if k == len(order):
            return True
        n = order[k]
        taken = {color[m] for m in near[n]}
        for c in range(4):
            if c not in taken:
                color[n] = c
                if place(k + 1):
                    return True
        color[n] = -1
        return False

    sys.setrecursionlimit(10000)
    assert place(0), 'no four-coloring found'
    return np.array(color), sum(len(s) for s in near) // 2


def flat(ring):
    """A ring as it must be drawn on a flat map: longitudes made continuous, and closed through the pole if it circles one.

    The outlines are drawn on the sphere. A ring that crosses the date line would otherwise be
    joined straight across the whole map, and Antarctica's, which circles the South Pole, has no
    edge at the pole at all.
    """
    step = (np.diff(ring[:, 0]) + 180) % 360 - 180
    lon = ring[0, 0] + np.concatenate([[0], np.cumsum(step)])
    out = np.stack([lon, ring[:, 1]], axis=1)
    if abs(lon[-1] - lon[0]) > 180:                               # once round the globe: it holds a pole
        pole = 90.0 if ring[:, 1].mean() > 0 else -90.0
        out = np.concatenate([out, [[lon[-1], pole], [lon[0], pole]]])
    return out


def draw(pieces, colors):
    """Fine pictures, north first from 180 W: which pixels are land, and each pixel's color (nearest land's, at sea)."""
    w, h = WIDTH * FINE, HEIGHT * FINE
    piece = np.zeros((h, w), np.int32)
    for n, (_, rings, _) in enumerate(pieces):
        rings = [flat(r) for r in rings]
        for turn in (-360, 0, 360):                               # a ring drawn past the map's edge comes back in on the other side
            if all(r[:, 0].max() + turn < -180 or r[:, 0].min() + turn > 180 for r in rings):
                continue
            pts = [np.rint(np.stack([(r[:, 0] + turn + 180) / 360 * w, (90 - r[:, 1]) / 180 * h], axis=1)).astype(np.int32) for r in rings]
            cv2.fillPoly(piece, pts, n + 1)
    land = piece > 0
    _, labels = cv2.distanceTransformWithLabels((~land).astype(np.uint8), cv2.DIST_L2, 3, labelType=cv2.DIST_LABEL_PIXEL)
    owner = np.zeros(labels.max() + 1, np.int32)
    owner[labels[land]] = piece[land]
    color = colors[owner[labels] - 1]
    return land, color


def signed_km(field):
    """For each pixel of the picture that ships: kilometers to the edge of `field`, negative inside it."""
    h, w = field.shape
    lon = -180 + 360 / w * (np.arange(w) + 0.5)
    lat = 90 - 180 / h * (np.arange(h) + 0.5)
    edge = np.zeros_like(field)
    for shifted in (np.roll(field, 1, axis=1), np.roll(field, -1, axis=1)):
        edge |= field != shifted
    edge[1:] |= field[1:] != field[:-1]
    edge[:-1] |= field[:-1] != field[1:]
    ys, xs = np.nonzero(edge)
    spots = unit(lon[xs], lat[ys])
    inside = field[ys, xs]
    out_lon = -180 + 360 / WIDTH * (np.arange(WIDTH) + 0.5)
    out_lat = 90 - 180 / HEIGHT * (np.arange(HEIGHT) + 0.5)
    glon, glat = np.meshgrid(out_lon, out_lat)
    cells = unit(glon.ravel(), glat.ravel())
    here = field[FINE // 2::FINE, FINE // 2::FINE].ravel()
    reach = 2 * np.sin(MAX_KM / EARTH_RADIUS_KM / 2)
    km = np.full(len(cells), MAX_KM)
    for side in (True, False):                     # a pixel inside looks for the nearest edge pixel outside, and the other way round
        ask = np.nonzero(here == side)[0]
        other = spots[inside != side]
        if not len(ask) or not len(other):
            continue
        d, _ = cKDTree(other).query(cells[ask], k=1, distance_upper_bound=reach, workers=-1)
        km[ask] = np.where(np.isfinite(d), 2 * np.arcsin(np.minimum(d, 2) / 2) * EARTH_RADIUS_KM, MAX_KM)
    return np.where(here, -km, km).reshape(HEIGHT, WIDTH)


def store(km):
    return np.clip(np.rint(128 + 127 * km / MAX_KM), 1, 255).astype(np.uint8)


def read(byte):
    return (byte.astype(np.float32) - 128) / 127 * MAX_KM


def main():
    topology = atlas()
    pieces = lands(topology)
    colors, borders = four_colors(pieces)
    land, color = draw(pieces, colors)
    fields = [signed_km(land), signed_km((color & 1).astype(bool)), signed_km((color & 2).astype(bool))]
    sheet = np.hstack([store(f) for f in fields])
    OUT.mkdir(parents=True, exist_ok=True)
    Image.fromarray(sheet, 'L').save(OUT / 'outlines.webp', quality=QUALITY, method=6)
    back = np.asarray(Image.open(OUT / 'outlines.webp').convert('L'))
    shipped = [read(back[:, n * WIDTH:(n + 1) * WIDTH]) for n in range(3)]
    worst = max(float(np.abs(a - read(store(b)))[np.abs(b) < 20].max()) for a, b in zip(shipped, fields))
    meta = {'file': 'outlines.webp', 'size': [WIDTH, HEIGHT], 'max_km': MAX_KM,
            'layout': 'three pictures side by side: coast, then the two border fields; each north to south from 180 W',
            'encoding': 'kilometers to the nearest line = (byte - 128) / 127 * max_km; negative on land (coast) or inside the field (borders)'}
    (OUT / 'outlines.json').write_text(json.dumps(meta, separators=(',', ':')))

    checks = []
    for name, lat, lon, on_land, near_border in CHECKS:
        x, y = int((lon + 180) / 360 * WIDTH) % WIDTH, min(HEIGHT - 1, int((90 - lat) / 180 * HEIGHT))
        coast, border = float(shipped[0][y, x]), float(min(abs(shipped[1][y, x]), abs(shipped[2][y, x])))
        checks.append({'place': name, 'coast_km': round(coast, 1), 'border_km': round(border, 1),
                       'on_land': on_land, 'border_within_40_km': near_border})
        assert (coast < 0) == on_land, f'{name}: {coast:.0f} km from the coast, expected land={on_land}'
        assert (border < 40) == near_border or not on_land, f'{name}: nearest border {border:.0f} km'
    write_json(RESULTS / 'outlines.json', {
        'source': f'Natural Earth 4.1.0, 1:50m countries, from {PACKAGE} {VERSION}',
        'pieces_of_land': len(pieces), 'borders_between_pieces': borders,
        'size': [WIDTH, HEIGHT], 'bytes': (OUT / 'outlines.webp').stat().st_size,
        'land_share_of_pixels': round(float((fields[0] < 0).mean()), 4),
        'worst_packing_error_within_20_km_of_a_line_km': round(worst, 2),
        'checks': checks,
    })
    print(f'{len(pieces)} pieces of land, {borders} borders, outlines.webp {(OUT / "outlines.webp").stat().st_size:,} bytes, worst packing error near a line {worst:.2f} km')
    for c in checks:
        print('  ', c)


if __name__ == '__main__':
    main()
