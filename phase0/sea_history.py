"""Sea history for present-day places, read from the PALEOMAP PaleoDEMs (Scotese & Wright 2018).

Each PaleoDEM is a map of land height and sea depth at one age, drawn in PALEOMAP's own
reconstruction. To read a place's history we move the place back with the PALEOMAP plate model
(the one the maps were drawn with), then read the map at that spot.

Writes results/sea_history.json, results/frame_compare_paleomap.json and
../docs/img/phase0-sea-history.svg.

Usage: python3 sea_history.py     (run compare_models.py first)
"""
import glob
import itertools
import json
import re
import statistics
import sys

import netCDF4
import numpy as np
import pygplates

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from common import HERE, PLACES, RESULTS, WORK, haversine_km, load_model, write_json  # noqa: E402

DEEP_M = -1000         # below this the sea counts as deep ocean; flooded continents and shelves sit above it
BOX_DEG = 0.5          # half-width of the box used to decide "near the shoreline"
SHOW = ['San Antonio', 'Miami', 'New York', 'London', 'Moscow', 'Mumbai', 'Beijing', 'Sydney', 'Cape Town', 'Lima']


def dem_files():
    out = []
    for f in glob.glob(str(WORK / 'paleodem_6min' / '*' / '*.nc')):
        out.append((float(re.search(r'_([0-9.]+)Ma\.nc$', f).group(1)), f))
    return sorted(out)


def classify(z, lo, hi):
    if lo <= 0 < hi:
        return 'near shore'
    if z > 0:
        return 'land'
    return 'shallow sea' if z > DEEP_M else 'deep ocean'


def main():
    rm, files = load_model('paleomap')
    part = pygplates.PlatePartitioner(pygplates.FeatureCollection(str(files['static_polygons'])), rm)
    places = []
    for name, lon, lat in PLACES:
        pt = pygplates.PointOnSphere(lat, lon)
        f = part.partition_point(pt).get_feature()
        begin, _ = f.get_valid_time()
        places.append({'name': name, 'lon': lon, 'lat': lat, 'pt': pt,
                       'plate': f.get_reconstruction_plate_id(), 'appears': begin, 'rows': []})

    half = int(round(BOX_DEG / 0.1))
    ages = []
    for age, path in dem_files():
        ages.append(age)
        ds = netCDF4.Dataset(path)
        z = np.asarray(ds.variables['z'][:], dtype=np.float32)     # [latitude 1801][longitude 3601], metres
        if float(ds.variables['latitude'][0]) > 0:                # these grids run north to south
            z = z[::-1]
        assert abs(float(ds.variables['longitude'][0]) + 180) < 1e-6
        for p in places:
            rot = rm.get_rotation(age, p['plate'], use_identity_for_missing_plate_ids=False)
            if age > p['appears'] or rot is None:
                p['rows'].append([age, None, None, None, 'not yet formed'])
                continue
            la, lo = (rot * p['pt']).to_lat_lon()
            i = int(round((la + 90) / 0.1))
            j = int(round((lo + 180) / 0.1)) % 3600
            i0, i1 = max(0, i - half), min(1800, i + half)
            cols = [(j + d) % 3600 for d in range(-half, half + 1)]
            box = z[i0:i1 + 1][:, cols]
            p['rows'].append([age, round(lo, 2), round(la, 2), round(float(z[i, j])),
                              classify(float(z[i, j]), float(box.min()), float(box.max()))])

    out = {'source': 'Scotese & Wright 2018 PaleoDEMs, 6 arc-minute grids, sampled in the PALEOMAP plate model',
           'rules': {'deep_below_m': DEEP_M, 'near_shore_box_deg': BOX_DEG * 2}, 'ages': ages, 'places': {}}
    for p in places:
        rows = [r for r in p['rows'] if r[4] != 'not yet formed']
        span = rows[-1][0] if rows else 0
        share = {c: round(sum(1 for r in rows if r[4] == c) / len(rows), 3) for c in
                 ('land', 'near shore', 'shallow sea', 'deep ocean')} if rows else {}
        wet = [r[0] for r in rows if r[4] in ('shallow sea', 'deep ocean')]
        last_wet = min(wet) if wet else None
        dry_after = max([r[0] for r in rows if r[0] < last_wet and r[4] == 'land'], default=None) if wet else None
        out['places'][p['name']] = {
            'plate': p['plate'], 'record_reaches_ma': span, 'share_of_record': share,
            'youngest_age_under_sea_ma': last_wet, 'next_younger_age_on_land_ma': dry_after,
            'elevation_today_m': rows[0][3] if rows else None, 'rows': p['rows']}
    write_json(RESULTS / 'sea_history.json', out)

    # How far apart are PALEOMAP and the Cao 2024 spine for the same places?
    cao = json.loads((RESULTS / 'paths.json').read_text())
    cao_ages, cao_paths = cao['ages'], cao['models']['cao2024']
    names = [p['name'] for p in places if p['name'] in cao_paths]
    by_name = {p['name']: p for p in places}
    rows = []
    for age in [a for a in cao_ages if 0 < a <= 540]:
        pos, lat_d = {}, []
        for n in names:
            p = by_name[n]
            rot = rm.get_rotation(float(age), p['plate'], use_identity_for_missing_plate_ids=False)
            _, clo, cla = cao_paths[n]['track'][cao_ages.index(age)]
            if age > p['appears'] or rot is None or clo is None:
                continue
            la, lo = (rot * p['pt']).to_lat_lon()
            pos[n] = ((lo, la), (clo, cla))
            lat_d.append(abs(la - cla))
        spacing = [abs(haversine_km(*pos[a][0], *pos[b][0]) - haversine_km(*pos[a][1], *pos[b][1]))
                   for a, b in itertools.combinations(pos, 2)]
        rows.append({'age': age, 'median_latitude_deg': round(statistics.median(lat_d), 1),
                     'max_latitude_deg': round(max(lat_d), 1),
                     'median_spacing_km': round(statistics.median(spacing)),
                     'p90_spacing_km': round(sorted(spacing)[int(0.9 * len(spacing))])})
    bands = {}
    for lo, hi in ((10, 100), (110, 250), (260, 400), (410, 540)):
        sel = [r for r in rows if lo <= r['age'] <= hi]
        bands[f'{lo}-{hi} Ma'] = {k: round(statistics.median(r[k] for r in sel), 1) for k in
                                  ('median_latitude_deg', 'median_spacing_km', 'p90_spacing_km')}
        bands[f'{lo}-{hi} Ma']['max_latitude_deg'] = max(r['max_latitude_deg'] for r in sel)
    write_json(RESULTS / 'frame_compare_paleomap.json', {'places': names, 'by_band': bands, 'by_age': rows})

    draw(out)
    for n in SHOW[:4]:
        s = out['places'][n]
        print(n, s['share_of_record'], 'youngest sea', s['youngest_age_under_sea_ma'],
              'then land at', s['next_younger_age_on_land_ma'], 'today', s['elevation_today_m'], 'm')
    for b, v in bands.items():
        print('PALEOMAP vs cao2024', b, v)


def draw(out):
    """One strip per place: land, near shore, shallow sea, deep ocean, 540 Ma to today."""
    colour = {'land': '#E6DFCF', 'near shore': 'url(#shore)', 'shallow sea': '#8FCFC2', 'deep ocean': '#1A6074',
              'not yet formed': '#FFFFFF'}
    ages = out['ages']
    x0, w, row_h, top = 150, 760, 26, 64
    x = lambda a: x0 + w * (1 - a / 540)
    periods = [('Cambrian', 538.8, 485.4), ('Ordovician', 485.4, 443.8), ('Silurian', 443.8, 419.2),
               ('Devonian', 419.2, 358.9), ('Carboniferous', 358.9, 298.9), ('Permian', 298.9, 251.9),
               ('Triassic', 251.9, 201.4), ('Jurassic', 201.4, 145.0), ('Cretaceous', 145.0, 66.0),
               ('Paleogene', 66.0, 23.0), ('Neogene', 23.0, 0)]
    h = top + row_h * len(SHOW) + 70
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 940 {h}" font-family="Helvetica, Arial, sans-serif" font-size="12">',
         '<defs><pattern id="shore" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">'
         '<rect width="6" height="6" fill="#E6DFCF"/><rect width="3" height="6" fill="#8FCFC2"/></pattern></defs>',
         f'<rect width="940" height="{h}" fill="#FBFAF7"/>',
         '<text x="20" y="26" font-size="16" font-weight="700" fill="#1B1D1E">When each place was under the sea, 540 million years ago to today</text>']
    for name, a, b in periods:
        xa, xb = x(min(a, 540)), x(b)
        s.append(f'<line x1="{xa:.1f}" y1="{top - 8}" x2="{xa:.1f}" y2="{top + row_h * len(SHOW)}" stroke="#1B1D1E" stroke-width="0.5" stroke-dasharray="2 3"/>')
        if xb - xa > 44:
            s.append(f'<text x="{(xa + xb) / 2:.1f}" y="{top - 12}" text-anchor="middle" fill="#2E3437">{name}</text>')
    for k, name in enumerate(SHOW):
        y = top + k * row_h
        s.append(f'<text x="{x0 - 10}" y="{y + 16}" text-anchor="end" font-weight="600" fill="#1B1D1E">{name}</text>')
        rows = out['places'][name]['rows']
        for i, r in enumerate(rows):
            older = (ages[i] + ages[i + 1]) / 2 if i + 1 < len(ages) else 540
            younger = (ages[i] + ages[i - 1]) / 2 if i else 0
            s.append(f'<rect x="{x(older):.1f}" y="{y + 3}" width="{x(younger) - x(older) + 0.3:.1f}" height="{row_h - 7}" fill="{colour[r[4]]}"/>')
        s.append(f'<rect x="{x0}" y="{y + 3}" width="{w}" height="{row_h - 7}" fill="none" stroke="#1B1D1E" stroke-width="0.8"/>')
    yb = top + row_h * len(SHOW) + 14
    for a in (500, 400, 300, 200, 100, 0):
        s.append(f'<text x="{x(a):.1f}" y="{yb}" text-anchor="middle" fill="#2E3437">{a if a else "today"}</text>')
    s.append(f'<text x="{x0 + w / 2}" y="{yb + 16}" text-anchor="middle" fill="#2E3437">million years ago</text>')
    lx = x0
    for label, key in (('Land', 'land'), ('Near the shoreline', 'near shore'), ('Shallow sea', 'shallow sea'), ('Deep ocean', 'deep ocean')):
        s.append(f'<rect x="{lx}" y="{yb + 30}" width="16" height="12" fill="{colour[key]}" stroke="#1B1D1E" stroke-width="0.6"/>')
        s.append(f'<text x="{lx + 22}" y="{yb + 40}" fill="#1B1D1E">{label}</text>')
        lx += 60 + 7 * len(label)
    s.append('</svg>')
    img = HERE.parent / 'docs' / 'img' / 'phase0-sea-history.svg'
    img.write_text('\n'.join(s) + '\n')


if __name__ == '__main__':
    main()
