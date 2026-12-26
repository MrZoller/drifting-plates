"""Turn the model's present-day plate polygons into one triangle mesh for the globe.

Every vertex carries its plate, the age up to which that piece of crust exists, and the age
since which it has existed (0 for crust that is here today). The site rotates each vertex by
its plate's rotation, so the mesh is stored once, in present-day positions.

How a polygon becomes triangles:
  - it is flattened with a gnomonic projection about its own center, where its great-circle
    edges are straight lines;
  - its outline is simplified by up to SIMPLIFY_DEG, then grown by GROW_DEG, so neighbors
    overlap by a hair and no gaps open between them (overlaps show the same picture twice);
  - it is cut on a grid of about CELL_DEG so that no triangle is large enough to dip visibly
    below the sphere, and each piece is triangulated by ear clipping.

Writes mesh.bin and mesh.json to the bundle. Usage: python3 pipeline/mesh.py
"""
import math
import sys

import mapbox_earcut as earcut
import numpy as np
import pygplates
import shapely
from shapely.geometry import Polygon, box

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from lib import MODEL, OUT, RESULTS, SPAN_MA, keyframe_table, model_files, write_json, write_packed  # noqa: E402

CELL_DEG = 4.0
SIMPLIFY_DEG = 0.02
GROW_DEG = 0.03
AGE_SCALE = 10            # ages are stored in tenths of a million years


def to_xyz(points):
    return np.array([p.to_xyz() for p in points], dtype=np.float64)


def tangent_basis(c):
    a = np.array([0.0, 0.0, 1.0]) if abs(c[2]) < 0.9 else np.array([1.0, 0.0, 0.0])
    e1 = np.cross(a, c)
    e1 /= np.linalg.norm(e1)
    return e1, np.cross(c, e1)


def polygons_of(g):
    if g.geom_type == 'Polygon':
        yield g
    elif hasattr(g, 'geoms'):
        for s in g.geoms:
            yield from polygons_of(s)


def mesh_polygon(ext, holes):
    """Triangles on the unit sphere for one polygon. Returns (vertices, triangles)."""
    c = ext.mean(axis=0)
    c /= np.linalg.norm(c)
    e1, e2 = tangent_basis(c)

    def project(v):
        d = v @ c
        if d.min() < 0.34:
            raise ValueError('polygon reaches more than 70 degrees from its center')
        return np.stack([(v @ e1) / d, (v @ e2) / d], axis=1)

    poly = Polygon(project(ext), [project(h) for h in holes])
    if not poly.is_valid:
        poly = shapely.make_valid(poly)
    poly = poly.simplify(math.radians(SIMPLIFY_DEG), preserve_topology=True)
    poly = poly.buffer(math.radians(GROW_DEG), join_style='mitre', mitre_limit=2.0)
    cell = math.tan(math.radians(CELL_DEG))
    ids, verts, tris = {}, [], []

    def vertex(x, y):
        key = (round(x * 1e9), round(y * 1e9))
        if key not in ids:
            ids[key] = len(verts)
            verts.append((x, y))
        return ids[key]

    def triangulate(pg):
        if pg.is_empty or pg.area < 1e-14:
            return
        rings = [np.asarray(pg.exterior.coords)[:-1]] + [np.asarray(r.coords)[:-1] for r in pg.interiors]
        pts = np.concatenate(rings)
        ends = np.cumsum([len(r) for r in rings]).astype(np.uint32)
        local = [vertex(x, y) for x, y in pts]
        for a, b, d in earcut.triangulate_float64(pts, ends).reshape(-1, 3):
            tris.append((local[a], local[b], local[d]))

    x0, y0, x1, y1 = poly.bounds
    if x1 - x0 <= cell and y1 - y0 <= cell:
        for pg in polygons_of(poly):
            triangulate(pg)
    else:
        shapely.prepare(poly)
        for i in range(math.floor(x0 / cell), math.ceil(x1 / cell)):
            for j in range(math.floor(y0 / cell), math.ceil(y1 / cell)):
                b = box(i * cell, j * cell, (i + 1) * cell, (j + 1) * cell)
                if poly.intersects(b):
                    for pg in polygons_of(poly.intersection(b)):
                        triangulate(pg)
    v2 = np.array(verts)
    v3 = v2[:, :1] * e1 + v2[:, 1:2] * e2 + c
    v3 /= np.linalg.norm(v3, axis=1, keepdims=True)
    t = np.array(tris, dtype=np.uint32).reshape(-1, 3)
    a, b, d = v3[t[:, 0]], v3[t[:, 1]], v3[t[:, 2]]
    facing = (np.cross(b - a, d - a) * (a + b + d)).sum(axis=1)
    keep = np.abs(facing) > 1e-13          # drop slivers with no area
    t, facing = t[keep], facing[keep]
    t[facing < 0] = t[facing < 0][:, [0, 2, 1]]     # counter-clockwise seen from outside
    # Positions are stored as 16-bit integers. A triangle smaller than that grid collapses to a
    # line or a point, which would draw nothing and confuse the crust lookup, so drop those here.
    q = np.round(v3 * 32767)
    a, b, d = q[t[:, 0]], q[t[:, 1]], q[t[:, 2]]
    t = t[(np.cross(b - a, d - a) * (a + b + d)).sum(axis=1) > 0]
    return v3, t


def main():
    plates, rows, _ = keyframe_table()
    index = {pid: i for i, pid in enumerate(plates)}
    pieces = []
    skipped = {'no_rotation': 0, 'never_within_span': 0}
    for feat in pygplates.FeatureCollection(str(model_files(MODEL)['static_polygons'])):
        pid = feat.get_reconstruction_plate_id()
        begin, end = feat.get_valid_time()
        if pid not in index:
            skipped['no_rotation'] += 1
            continue
        until = min(begin, rows[pid]['reaches_ma'], SPAN_MA)
        since = max(end, 0.0)
        if since > until:                 # crust with begin age 0 exists today and only today
            skipped['never_within_span'] += 1
            continue
        for g in feat.get_geometries():
            ext = to_xyz(g.get_exterior_ring_points())
            holes = [to_xyz(g.get_interior_ring_points(k)) for k in range(g.get_number_of_interior_rings())]
            v, t = mesh_polygon(ext, holes)
            pieces.append((index[pid], until, since, v, t, g.get_area()))
    pieces.sort(key=lambda p: p[0])          # plate order is drawing order

    V, T, plate, until, since, ranges = [], [], [], [], [], [[0, 0] for _ in plates]
    offset, tri_count, flat_area, true_area = 0, 0, 0.0, 0.0
    for p, u, s, v, t, area in pieces:
        if ranges[p][1] == 0:
            ranges[p][0] = tri_count
        ranges[p][1] += len(t)
        tri_count += len(t)
        V.append(v)
        T.append(t + offset)
        offset += len(v)
        plate.append(np.full(len(v), p, dtype='<u2'))
        until.append(np.full(len(v), min(65535, round(u * AGE_SCALE)), dtype='<u2'))
        since.append(np.full(len(v), round(s * AGE_SCALE), dtype='<u2'))
        a, b, d = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]
        flat_area += 0.5 * np.linalg.norm(np.cross(b - a, d - a), axis=1).sum()
        true_area += area
    V = np.concatenate(V)
    T = np.concatenate(T).astype('<u4')
    blocks = [np.round(V * 32767).astype('<i2').tobytes(), np.concatenate(plate).tobytes(),
              np.concatenate(until).tobytes(), np.concatenate(since).tobytes()]
    head = sum(len(b) for b in blocks)
    pad = (-head) % 4
    blocks.append(b'\0' * pad)
    blocks.append(T.tobytes())
    OUT.mkdir(parents=True, exist_ok=True)
    raw = b''.join(blocks)
    packed_bytes = write_packed(OUT / 'mesh.bin', raw)
    meta = {
        'vertices': int(len(V)), 'triangles': int(len(T)), 'plates': len(plates), 'age_scale': AGE_SCALE,
        'layout': 'little-endian: int16 xyz/32767 per vertex, uint16 plate, uint16 until, uint16 since, '
                  'padding to 4 bytes, uint32 triangle indices',
        'index_offset': head + pad,
        'plate_triangles': ranges,
        'packed': 'gzip', 'unpacked_bytes': len(raw),
    }
    write_json(OUT / 'mesh.json', meta)
    RESULTS.mkdir(parents=True, exist_ok=True)
    summary = {'polygons': len(pieces), 'skipped': skipped, 'vertices': meta['vertices'], 'triangles': meta['triangles'],
               'cell_deg': CELL_DEG, 'simplify_deg': SIMPLIFY_DEG, 'grow_deg': GROW_DEG,
               'flat_area_over_true_area': round(float(flat_area / true_area), 5),
               'bytes': packed_bytes, 'unpacked_bytes': len(raw)}
    write_json(RESULTS / 'mesh.json', summary)
    print(summary)


if __name__ == '__main__':
    main()
