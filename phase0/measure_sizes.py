"""Rough size of what the site would download, to check it fits the hosting limits in the spec.

Measures, on a sample of ages: plate boundary lines (as 16-bit lon/lat pairs) and the land and
sea-depth pictures (as 8-bit PNG at the 6 arc-minute grid). Scales each to the full age range.

Usage: python3 measure_sizes.py
"""
import glob
import gzip
import io
import re
import sys

import netCDF4
import numpy as np
import pygplates
from PIL import Image

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from common import RESULTS, WORK, load_model, write_json  # noqa: E402


def main():
    rm, files = load_model('cao2024')
    topo = [str(p) for p in files['topologies']]
    per_age = {}
    for age in (0, 50, 100, 150, 200, 250, 300, 400, 500, 750, 1000):
        resolved, shared = [], []
        pygplates.resolve_topologies(topo, rm, resolved, float(age), shared)
        pts = []
        kinds = {}
        for sec in shared:
            kind = sec.get_feature().get_feature_type().get_name()
            for sub in sec.get_shared_sub_segments():
                ll = sub.get_resolved_geometry().to_lat_lon_array()
                pts.append(np.round(np.asarray(ll) * 100).astype('<i2'))
                kinds[kind] = kinds.get(kind, 0) + len(ll)
        raw = np.concatenate(pts).tobytes() if pts else b''
        per_age[age] = {'plates': len(resolved), 'vertices': int(len(raw) / 4), 'bytes': len(raw),
                        'bytes_gzip': len(gzip.compress(raw, 9)), 'vertices_by_type': kinds}
    mean_gz = float(np.mean([v['bytes_gzip'] for v in per_age.values()]))

    pngs = {}
    for f in sorted(glob.glob(str(WORK / 'paleodem_6min' / '*' / '*.nc'))):
        age = float(re.search(r'_([0-9.]+)Ma\.nc$', f).group(1))
        if age not in (0.0, 100.0, 250.0, 400.0, 540.0):
            continue
        z = np.asarray(netCDF4.Dataset(f).variables['z'][:], dtype=np.float32)
        # 8 bits: 40 m steps from -6000 m to +4200 m, which is the grid's own step size
        img = np.clip((z + 6000) / 40, 0, 255).astype(np.uint8)
        full, half = io.BytesIO(), io.BytesIO()
        Image.fromarray(img).save(full, format='PNG')
        Image.fromarray(img[::2, ::2]).save(half, format='PNG')
        pngs[age] = {'png_3601x1801_bytes': full.getbuffer().nbytes, 'png_1801x901_bytes': half.getbuffer().nbytes}
    mean_full = float(np.mean([v['png_3601x1801_bytes'] for v in pngs.values()]))
    mean_half = float(np.mean([v['png_1801x901_bytes'] for v in pngs.values()]))

    out = {
        'plate_boundaries': {'sampled_ages': per_age, 'mean_bytes_gzip_per_age': round(mean_gz),
                             'estimate_every_1_myr_mb': round(mean_gz * 1001 / 1e6, 1),
                             'estimate_every_5_myr_mb': round(mean_gz * 201 / 1e6, 1)},
        'elevation_pictures': {'sampled_ages': pngs, 'maps_available': 109,
                               'estimate_all_maps_full_mb': round(mean_full * 109 / 1e6, 1),
                               'estimate_all_maps_half_mb': round(mean_half * 109 / 1e6, 1),
                               'note': 'These are the PaleoDEMs as published, before they are cut to plates.'},
    }
    write_json(RESULTS / 'sizes.json', out)
    print({a: (v['plates'], v['vertices'], v['bytes_gzip']) for a, v in per_age.items()})
    print('boundaries: every 1 Myr', out['plate_boundaries']['estimate_every_1_myr_mb'], 'MB; every 5 Myr',
          out['plate_boundaries']['estimate_every_5_myr_mb'], 'MB')
    print('elevation: full', out['elevation_pictures']['estimate_all_maps_full_mb'], 'MB; half',
          out['elevation_pictures']['estimate_all_maps_half_mb'], 'MB', {a: v for a, v in pngs.items()})


if __name__ == '__main__':
    main()
