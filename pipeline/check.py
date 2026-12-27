"""The accuracy checks: the last step of the data build. The build fails on any miss.

The spec lists five. Four run here, on the finished bundle, with the site's own code:

  Point test         500 places are pinned and moved by the site's code (site/checks/accuracy.mjs, which
                     calls the functions the page calls) and by pyGPlates, at 60 ages: 20 whole ages, 20
                     half-way between, and 20 just beside moments where a plate changes course. The 300
                     hardest plate-moments found by scanning every plate are added. No pair may differ by
                     more than 10 km.
  Known events       Twelve textbook facts must hold (site/checks/known-events.json).
  Independent check  The site's answers for 20 cities at five ages are compared with the GPlates Web
                     Service, which shares no code or files with this build. A city the service places
                     and the site has no ground for is a miss. If the service cannot be reached the
                     check is recorded as not run; it does not fail the build.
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
from service import judge  # noqa: E402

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
            'places': places, 'cases': cases, 'hard': hard, 'travel': travel_reference(places)}, from_edge


TRAVEL_MODEL = 'muller2022_mantle'
TRAVEL_SINCE = [5, 20, 60, 100, 140, 180]          # how far a place has come since each of these ages
TRAVEL_AT = [0, 30, 90, 150]                       # and how fast it was moving at each of these
TRAVEL_STEP, TRAVEL_WINDOW, TRAVEL_REACH = 0.5, 5.0, 200.0      # as the site measures (site/src/travel.js)


def travel_reference(places):
    """pyGPlates' answers for the travel test: each place's path against the mantle, from the mantle-frame model itself.

    The site reaches the mantle frame another way: its own model's motion, turned by one rotation per moment
    (pipeline/frame.py). Nothing of that is used here. A place on a plate the mantle-frame model does not have is
    left out, and so is an age within a speed's window of where a place's crust begins, since the site and the
    model's polygons need not agree to the million years on when that was."""
    rm, files = load_model(TRAVEL_MODEL)
    known = set()
    for path in files['rotations']:
        for feature in pygplates.FeatureCollection(str(path)):
            pole = feature.get_total_reconstruction_pole()
            if pole:
                known.add(pole[1])
    rows = []
    for i, p in enumerate(places):
        if p['plate'] not in known:
            continue
        ends = min(p['appears'], TRAVEL_REACH)
        if ends < 10:
            continue
        point = pygplates.PointOnSphere(p['lat'], p['lon'])
        steps = int(ends / TRAVEL_STEP)
        path = [rm.get_rotation(n * TRAVEL_STEP, p['plate']) * point for n in range(steps + 1)]
        km = [0.0]
        for a, b in zip(path, path[1:]):
            km.append(km[-1] + pygplates.GeometryOnSphere.distance(a, b) * EARTH_RADIUS_KM)
        at = lambda age: km[int(round(age / TRAVEL_STEP))]
        since = [[age, round(at(age), 3)] for age in TRAVEL_SINCE if age <= ends - TRAVEL_WINDOW]
        fast = []
        for age in TRAVEL_AT:
            if age + TRAVEL_WINDOW > ends - TRAVEL_WINDOW:
                continue
            lo, hi = max(0.0, age - TRAVEL_WINDOW / 2), age + TRAVEL_WINDOW / 2
            fast.append([age, round((at(hi) - at(lo)) / (hi - lo) / 10, 4)])
        if since or fast:
            rows.append({'place': i, 'km': since, 'cm': fast})
    return {'model': TRAVEL_MODEL, 'since_ages': TRAVEL_SINCE, 'speed_ages': TRAVEL_AT, 'places': rows}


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
    """The site's answers against the GPlates Web Service. How they are judged is in service.py."""
    lons = ','.join(str(lon) for _, lon, _ in PLACES)
    lats = ','.join(str(lat) for _, _, lat in PLACES)
    answers = {}
    try:
        for age in SERVICE_AGES:
            url = f'{SERVICE}?lons={lons}&lats={lats}&time={age}&model={SERVICE_MODEL}'
            with urllib.request.urlopen(url, timeout=60) as reply:
                answers[age] = json.load(reply)['coordinates']
        judged = judge(positions, answers, LIMIT_KM, haversine_km)
    except (urllib.error.URLError, TimeoutError, ValueError, KeyError) as err:
        return {'ran': False, 'why': f'the GPlates Web Service could not be reached, or its answer could not be read: {err}', 'passed': None}
    return {'ran': True, 'service': SERVICE, 'model': SERVICE_MODEL, **judged}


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
    travel = site['travel_test']
    print(f'travel test: {travel["places"]} places, {travel["distances"]} distances, {travel["speeds"]} speeds; worst distance {travel["worst_distance"]["km"]} km '
          f'({travel["worst_distance"].get("what")}), worst speed {travel["worst_speed"]["cm"]} cm a year; {travel["over_the_limit"]} over the limit')
    service = {'ran': False, 'why': 'switched off with --no-service', 'passed': None} if '--no-service' in flags else independent(site['positions'])
    print('independent check: ' + (f'worst {service["worst_km"]} km over {service["compared"]} pairs; the site has no ground for {service["site_has_no_ground"]} that the service places'
                                   if service['ran'] else service['why']))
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

    checks = {'point_test': point, 'known_events': known, 'travel_test': travel, 'independent_check': service, 'picture_test': drawn}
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
