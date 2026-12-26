"""The accuracy checks: the last step of the data build. The build fails on any miss.

The spec lists five. Four run here, on the finished bundle, with the site's own code:

  Point test         500 places are pinned and moved by the site's code (site/checks/accuracy.mjs, which
                     calls the functions the page calls) and by pyGPlates, at 60 ages: 20 whole ages, 20
                     half-way between, and 20 just beside moments where a plate changes course. The 300
                     hardest plate-moments found by scanning every plate are added. No pair may differ by
                     more than 10 km.
  Known events       Twelve textbook facts must hold (site/checks/known-events.json).
  Independent check  The site's answers for 20 cities at five ages are compared with the GPlates Web
                     Service, which shares no code or files with this build. If the service cannot be
                     reached the check is recorded as not run; it does not fail the build.
  Picture test       The globe is drawn at 12 key ages and compared with the pictures kept from the
                     build before (pipeline/pictures.py). Needs Playwright; recorded as not run without it.

The fifth, a geoscientist's read, needs a person.

pyGPlates' answers are worked out afresh here from the model's files. Only the list of places, and
which plate-moments are hardest, come from Phase 0 (export_rotations.py and keyframes.py).

Writes results/accuracy.json. Exits 1 if any check that ran found a miss.
Usage: python3 pipeline/check.py [--accept-pictures] [--no-pictures] [--no-service]
"""
import datetime
import json
import subprocess
import sys
import urllib.error
import urllib.request

import pygplates

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from lib import BUILD, EARTH_RADIUS_KM, MODEL, OUT, REPO, RESULTS, SPAN_MA, load_model, model_files, sha256, write_json  # noqa: E402
from common import PLACES, haversine_km  # noqa: E402

LIMIT_KM = 10.0
EDGE_KM = 5.0             # the site's plate outlines are simplified by up to 2 km and grown by 3 km
SERVICE = 'https://gws.gplates.org/reconstruct/reconstruct_points/'
SERVICE_MODEL = 'CAO2024'
SERVICE_AGES = [50, 100, 250, 400, 540]


def reference():
    """pyGPlates' answers for the point test, worked out now from the model's files.

    Also returns a function giving how far a place lies from the edge of its plate's outline, in km."""
    rm, _ = load_model(MODEL)
    listed = json.loads((BUILD / MODEL / 'cases.json').read_text())
    part = pygplates.PlatePartitioner(pygplates.FeatureCollection(str(model_files(MODEL)['static_polygons'])), rm)
    places = []

    def from_edge(lon, lat):
        point = pygplates.PointOnSphere(lat, lon)
        outline = part.partition_point(point).get_feature().get_geometries()
        return min(pygplates.GeometryOnSphere.distance(point, g, geometry1_is_solid=False, geometry2_is_solid=False)
                   for g in outline) * EARTH_RADIUS_KM

    for p in listed['places']:
        f = part.partition_point(pygplates.PointOnSphere(p['lat'], p['lon'])).get_feature()
        begin, _ = f.get_valid_time()
        places.append({'name': p['name'], 'lon': p['lon'], 'lat': p['lat'], 'plate': f.get_reconstruction_plate_id(),
                       'appears': SPAN_MA + 1 if begin == float('inf') else begin})
    ages = listed['whole_ages'] + listed['half_ages'] + listed['odd_ages']
    cases = []
    for i, p in enumerate(places):
        point = pygplates.PointOnSphere(p['lat'], p['lon'])
        for age in ages:
            if age > min(p['appears'], SPAN_MA):
                continue                    # a place is not tested before its crust exists
            rot = rm.get_rotation(float(age), p['plate'], use_identity_for_missing_plate_ids=False)
            if rot is None:
                continue                    # the model has no rotation for this plate this far back
            lat, lon = (rot * point).to_lat_lon()
            cases.append([i, age, round(lon, 7), round(lat, 7)])
    hard = []
    for c in json.loads((BUILD / MODEL / 'cases_hard.json').read_text())['cases']:
        rot = rm.get_rotation(float(c['age']), c['plate'], use_identity_for_missing_plate_ids=False)
        lat, lon = (rot * pygplates.PointOnSphere(c['lat'], c['lon'])).to_lat_lon()
        hard.append({'plate': c['plate'], 'age': c['age'], 'lon': c['lon'], 'lat': c['lat'], 'pygplates': [lon, lat]})
    return {'model': MODEL, 'whole_ages': listed['whole_ages'], 'half_ages': listed['half_ages'], 'odd_ages': listed['odd_ages'],
            'places': places, 'cases': cases, 'hard': hard}, from_edge


def site_answers(ref):
    """Run the site's code on the bundle (site/checks/run.mjs)."""
    work = BUILD / MODEL
    write_json(work / 'check_reference.json', ref)
    write_json(work / 'check_sample.json', {'places': [list(p) for p in PLACES], 'ages': SERVICE_AGES})
    done = subprocess.run(['node', 'site/checks/run.mjs', str(work / 'check_reference.json'), str(work / 'check_sample.json')],
                          cwd=REPO, capture_output=True, text=True)
    if done.returncode:
        sys.exit(f'the site\'s checks did not run:\n{done.stderr}')
    return json.loads(done.stdout)


def independent(positions):
    """The site's answers against the GPlates Web Service."""
    lons = ','.join(str(lon) for _, lon, _ in PLACES)
    lats = ','.join(str(lat) for _, _, lat in PLACES)
    rows, worst = [], 0.0
    try:
        for age in SERVICE_AGES:
            url = f'{SERVICE}?lons={lons}&lats={lats}&time={age}&model={SERVICE_MODEL}'
            with urllib.request.urlopen(url, timeout=60) as reply:
                coords = json.load(reply)['coordinates']
            for place, c in zip(positions, coords):
                ours = place['at'][str(age)]
                if c is None or c[0] is None or abs(c[0]) > 360 or abs(c[1]) > 90:
                    rows.append({'place': place['name'], 'age': age, 'service': 'does not place it at this age'})
                elif ours is None:
                    rows.append({'place': place['name'], 'age': age, 'site': 'has no ground for it at this age'})
                else:
                    km = haversine_km(ours[0], ours[1], c[0], c[1])
                    worst = max(worst, km)
                    rows.append({'place': place['name'], 'age': age, 'km_apart': round(km, 2)})
    except (urllib.error.URLError, TimeoutError, ValueError, KeyError) as err:
        return {'ran': False, 'why': f'the GPlates Web Service could not be reached: {err}', 'passed': None}
    compared = [r for r in rows if 'km_apart' in r]
    return {'ran': True, 'service': SERVICE, 'model': SERVICE_MODEL, 'limit_km': LIMIT_KM, 'asked': len(rows), 'compared': len(compared),
            'worst_km': round(worst, 2), 'passed': bool(compared) and worst <= LIMIT_KM, 'rows': rows}


def pictures(accept):
    try:
        import pictures as picture_test
    except ImportError as err:
        return {'ran': False, 'why': f'Playwright is not installed ({err.name}); pip install playwright, then playwright install chromium', 'passed': None}
    return picture_test.compare(accept=accept)


def main():
    flags = set(sys.argv[1:])
    manifest = json.loads((OUT / 'manifest.json').read_text())
    print('pyGPlates: working out the reference answers')
    ref, from_edge = reference()
    print(f'  {len(ref["places"])} places, {len(ref["cases"])} pairs, {len(ref["hard"])} hardest plate-moments')
    site = site_answers(ref)
    point, known = site['point_test'], site['known_events']
    # A place the site puts on a neighboring plate must lie where the two outlines meet: the site's
    # outlines are simplified and grown a little, so a point that close to an edge can fall either side.
    for place in point['places_on_a_neighboring_plate']:
        place['km_from_the_edge_of_its_plate'] = round(from_edge(place['lon'], place['lat']), 2)
    point['edge_limit_km'] = EDGE_KM
    point['passed'] = point['passed'] and all(p['km_from_the_edge_of_its_plate'] <= EDGE_KM for p in point['places_on_a_neighboring_plate'])
    print(f'point test: worst {point["worst_km"]} km of {point["pairs"]} pairs (limit {LIMIT_KM:g}); '
          f'{point["places_on_the_same_plate"]} of {point["places"]} places on the plate pyGPlates gives, the rest within '
          f'{max([p["km_from_the_edge_of_its_plate"] for p in point["places_on_a_neighboring_plate"]], default=0)} km of an edge')
    print(f'known events: {known["held"]} of {len(known["events"])} hold')
    service = {'ran': False, 'why': 'switched off with --no-service', 'passed': None} if '--no-service' in flags else independent(site['positions'])
    print('independent check: ' + (f'worst {service["worst_km"]} km over {service["compared"]} pairs' if service['ran'] else service['why']))
    drawn = {'ran': False, 'why': 'switched off with --no-pictures', 'passed': None} if '--no-pictures' in flags else pictures('--accept-pictures' in flags)
    if not drawn['ran']:
        print('picture test: ' + drawn['why'])
    else:
        first = len(drawn['kept_for_the_first_time'])
        print(f'picture test: {drawn["same"]} of {drawn["views"]} unchanged'
              + (f', {first} kept for the first time' if first else '')
              + (f', changed: {", ".join(drawn["changed"])}' if drawn['changed'] else '')
              + (' (the new pictures were accepted)' if drawn.get('accepted') else '')
              + (f'. Compare them in {drawn["new_pictures_in"]}' if drawn['changed'] and not drawn.get('accepted') else ''))

    checks = {'point_test': point, 'known_events': known, 'independent_check': service, 'picture_test': drawn}
    missed = [name for name, c in checks.items() if c['passed'] is False]
    not_run = [name for name, c in checks.items() if c['passed'] is None]
    write_json(RESULTS / 'accuracy.json', {
        'checked': datetime.date.today().isoformat(),
        'bundle': {'version': manifest['version'], 'built': manifest['built'],
                   'motion_sha256': sha256(OUT / 'motion.bin'), 'mesh_sha256': sha256(OUT / 'mesh.bin')},
        'passed': not missed, 'missed': missed, 'not_run': not_run, **checks,
    })
    if missed:
        sys.exit('ACCURACY CHECKS FAILED: ' + ', '.join(missed) + '. See pipeline/results/accuracy.json.')
    print('accuracy checks passed' + (f' ({", ".join(not_run)} not run)' if not_run else ''))


if __name__ == '__main__':
    main()
