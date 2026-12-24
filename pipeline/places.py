"""Build the bundled list of cities and towns that place search uses.

Source: GeoNames "cities15000" (every place with at least 15,000 people), CC BY 4.0. The list
ships with the site, so nothing a visitor types leaves their device. It is split in two so that
the larger places are ready first.

Also writes a small test fixture: for a spread of cities, the plate pyGPlates assigns them and
where pyGPlates puts them at a few ages. The site's tests check its own lookup and motion against it.

Usage: python3 pipeline/places.py
"""
import json
import sys
import urllib.request
import zipfile

import numpy as np
import pygplates

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from lib import FIXTURES, MODEL, OUT, RAW, RESULTS, SPAN_MA, WORK, keyframe_table, load_model, sha256, write_json  # noqa: E402

BASE = 'https://download.geonames.org/export/dump/'
FILES = ['cities15000.zip', 'admin1CodesASCII.txt', 'countryInfo.txt', 'readme.txt']
FIRST_TIER = 100_000            # places at least this large load first
FIXTURE_AGES = [20, 66, 150, 250, 400, 600]


def fetch():
    raw = RAW / 'geonames'
    raw.mkdir(parents=True, exist_ok=True)
    for name in FILES:
        if not (raw / name).exists():
            print('[fetch]', name)
            urllib.request.urlretrieve(BASE + name, raw / name)
    work = WORK / 'geonames'
    work.mkdir(parents=True, exist_ok=True)
    if not (work / 'cities15000.txt').exists():
        with zipfile.ZipFile(raw / 'cities15000.zip') as z:
            z.extract('cities15000.txt', work)
    return raw, work


def main():
    raw, work = fetch()
    countries = {}
    for line in (raw / 'countryInfo.txt').read_text(encoding='utf-8').splitlines():
        if line and not line.startswith('#'):
            c = line.split('\t')
            countries[c[0]] = c[4]
    regions = {}
    for line in (raw / 'admin1CodesASCII.txt').read_text(encoding='utf-8').splitlines():
        c = line.split('\t')
        regions[c[0]] = c[1]
    rows = []
    for line in (work / 'cities15000.txt').read_text(encoding='utf-8').splitlines():
        c = line.split('\t')
        rows.append({'name': c[1], 'ascii': c[2], 'lat': float(c[4]), 'lon': float(c[5]), 'cc': c[8],
                     'region': regions.get(f'{c[8]}.{c[10]}', ''), 'pop': int(c[14]), 'capital': c[7] == 'PPLC'})
    rows.sort(key=lambda r: -r['pop'])
    country_list = sorted({countries.get(r['cc'], r['cc']) for r in rows})
    region_list = sorted({r['region'] for r in rows if r['region']})
    ci = {n: i for i, n in enumerate(country_list)}
    ri = {n: i for i, n in enumerate(region_list)}

    def pack(r):
        # name, plain-letter name when it differs, region, country, lat, lon, people in thousands,
        # and a final 1 for a national capital, so a search for a country can offer it
        row = [r['name'], r['ascii'] if r['ascii'] != r['name'] else 0, ri.get(r['region'], -1),
               ci[countries.get(r['cc'], r['cc'])], round(r['lat'], 3), round(r['lon'], 3), round(r['pop'] / 1000)]
        return row + [1] if r['capital'] else row

    OUT.mkdir(parents=True, exist_ok=True)
    first = [pack(r) for r in rows if r['pop'] >= FIRST_TIER]
    rest = [pack(r) for r in rows if r['pop'] < FIRST_TIER]
    dump = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))
    (OUT / 'places-1.json').write_text(dump({'countries': country_list, 'regions': region_list, 'rows': first}), encoding='utf-8')
    (OUT / 'places-2.json').write_text(dump({'rows': rest}), encoding='utf-8')

    # Test fixture: what pyGPlates says about a spread of cities.
    rm, files = load_model(MODEL)
    plates, kf, _ = keyframe_table()
    polygons = pygplates.FeatureCollection(str(files['static_polygons']))
    partitioner = pygplates.PlatePartitioner(polygons, rm)
    picked = rows[:4000:10]
    cases = []
    for r in picked:
        point = pygplates.PointOnSphere(r['lat'], r['lon'])
        hit = partitioner.partition_point(point)
        if hit is None:
            continue
        feature = hit.get_feature()
        pid = feature.get_reconstruction_plate_id()
        begin, _ = feature.get_valid_time()
        until = min(begin, kf[pid]['reaches_ma'], SPAN_MA)
        at = {}
        for age in FIXTURE_AGES:
            if age <= until:
                rot = rm.get_rotation(float(age), pid, use_identity_for_missing_plate_ids=False)
                if rot is not None:
                    lat, lon = (rot * point).to_lat_lon()
                    at[str(age)] = [round(lon, 5), round(lat, 5)]
        cases.append({'name': r['name'], 'lon': r['lon'], 'lat': r['lat'], 'plate': pid, 'until': round(until, 2), 'at': at})
    write_json(FIXTURES / 'cities_pygplates.json', {
        'note': 'Written by pipeline/places.py. Plate ids and reconstructed positions come from pyGPlates and the Cao et al. 2024 model.',
        'ages': FIXTURE_AGES, 'cases': cases})
    summary = {'places': len(rows), 'capitals': sum(r['capital'] for r in rows), 'first_tier': len(first), 'second_tier': len(rest),
               'bytes': [(OUT / 'places-1.json').stat().st_size, (OUT / 'places-2.json').stat().st_size],
               'fixture_cities': len(cases),
               'source_sha256': {n: sha256(raw / n) for n in FILES[:3]}}
    write_json(RESULTS / 'places.json', summary)
    print(summary)


if __name__ == '__main__':
    main()
