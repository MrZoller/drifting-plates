"""The turn from the site's reference frame to the mantle frame, for each million years back to 200.

The site places ground with Cao et al. 2024 in its paleomagnetic frame: by latitude under the Earth's
spin axis, which is what "where was this place" asks. How fast a place moved, and how far, is asked
of another yardstick: the deep mantle the plates slide over. Measured against the spin axis instead,
the whole Earth turns as one piece (about 5 degrees in the last 10 million years in this model), and
that turn would be counted as every place's speed. Sydney comes out at under 3 cm a year that way,
and at about 7 against the mantle, which is what is measured today.

Müller et al. 2022 publish a mantle frame for the same plate motions. From today back to 540 million
years the two models move every plate they share the same way against every other, so the two
frames differ by one rotation at each moment, the same for every plate. This step works that
rotation out, and proves it is the same for every plate before trusting it:

  mantle position = turn(t) applied to the site's position at t

- every plate the site has that the mantle model also has gives the same turn, to within LIMIT_KM;
- blending the turns of two whole ages gives the turn half-way between, to within LIMIT_KM.

The build stops if either fails. Plates the mantle model does not have (Cao et al. added some) take
the same turn: the frame is the whole Earth's, not a plate's.

The table stops at 200 million years. The site gives speed and distance only for the last 180, where
the sea floor itself records how the plates moved; the rest is room for averaging a speed at 180.

Writes site/public/data/v1/frame.json and pipeline/results/frame.json.
Usage: python3 pipeline/frame.py
"""
import json
import math
import sys

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from lib import EARTH_RADIUS_KM, MODEL, OUT, RESULTS, load_model, model_files, write_json  # noqa: E402

MANTLE = 'muller2022_mantle'
REACH_MA = 200
ANCHOR = 701              # Africa: in both models, for the whole span
LIMIT_KM = 1.0


def quaternion(rot):
    if rot.represents_identity_rotation():
        return (0.0, 0.0, 0.0, 1.0)
    pole, angle = rot.get_euler_pole_and_angle()
    x, y, z = pole.to_xyz()
    s = math.sin(angle / 2)
    return (x * s, y * s, z * s, math.cos(angle / 2))


def slerp(a, b, t):
    dot = sum(p * q for p, q in zip(a, b))
    if dot < 0:
        b, dot = tuple(-v for v in b), -dot
    if dot > 0.9999999:
        mixed = tuple(p + (q - p) * t for p, q in zip(a, b))
    else:
        theta = math.acos(dot)
        ka, kb = math.sin((1 - t) * theta) / math.sin(theta), math.sin(t * theta) / math.sin(theta)
        mixed = tuple(ka * p + kb * q for p, q in zip(a, b))
    n = math.sqrt(sum(v * v for v in mixed))
    return tuple(v / n for v in mixed)


def km_apart(a, b):
    """How far apart two rotations put a point, at most: the angle of one undone by the other, on the ground."""
    dot = min(1.0, abs(sum(p * q for p, q in zip(a, b))))
    return 2 * math.acos(dot) * EARTH_RADIUS_KM


def main():
    import pygplates
    site, _ = load_model(MODEL)
    mantle, _ = load_model(MANTLE)
    motion = json.loads((OUT / 'motion.json').read_text())
    known = set()
    for path in model_files(MANTLE)['rotations']:
        for feature in pygplates.FeatureCollection(str(path)):
            pole = feature.get_total_reconstruction_pole()
            if pole:
                known.add(pole[1])
    shared = [(p, reach) for p, reach in zip(motion['ids'], motion['reaches']) if p in known]
    only_here = [p for p in motion['ids'] if p not in known]

    def turn(plate, t):
        return quaternion(mantle.get_rotation(float(t), plate) * site.get_rotation(float(t), plate).get_inverse())

    turns = [turn(ANCHOR, t) for t in range(REACH_MA + 1)]
    # 1. the same turn whichever plate it is worked out from
    worst_plate = {'km': 0.0}
    compared = 0
    for t in range(REACH_MA + 1):
        for plate, reach in shared:
            if reach < t:
                continue
            compared += 1
            km = km_apart(turn(plate, t), turns[t])
            if km > worst_plate['km']:
                worst_plate = {'km': km, 'plate': plate, 'age_ma': t}
    # 2. a blend of two whole ages is the turn between them
    worst_blend = {'km': 0.0}
    for t in range(REACH_MA):
        for part in (0.25, 0.5, 0.75):
            km = km_apart(slerp(turns[t], turns[t + 1], part), turn(ANCHOR, t + part))
            if km > worst_blend['km']:
                worst_blend = {'km': km, 'age_ma': t + part}
    angle = [round(math.degrees(2 * math.acos(min(1.0, abs(q[3])))), 2) for q in turns]
    summary = {
        'from': MODEL, 'to': MANTLE, 'reach_ma': REACH_MA, 'anchor_plate': ANCHOR, 'limit_km': LIMIT_KM,
        'plates_in_both': len(shared), 'plates_only_in_the_site': len(only_here), 'plate_moments_compared': compared,
        'worst_between_plates': {k: (round(v, 4) if k == 'km' else v) for k, v in worst_plate.items()},
        'worst_blend': {k: (round(v, 4) if k == 'km' else v) for k, v in worst_blend.items()},
        'turn_degrees_at': {str(t): angle[t] for t in (0, 10, 50, 100, 150, 180, 200)},
        'passed': worst_plate['km'] <= LIMIT_KM and worst_blend['km'] <= LIMIT_KM,
    }
    write_json(RESULTS / 'frame.json', summary)
    print(summary)
    if not summary['passed']:
        sys.exit('the two frames do not differ by one turn per moment: see pipeline/results/frame.json')
    write_json(OUT / 'frame.json', {
        'from': MODEL, 'to': MANTLE,
        'what': 'turns[n] is the rotation [x, y, z, w] that takes a position in the site\'s frame n million years ago to the mantle frame',
        'step_ma': 1, 'tolerance_km': LIMIT_KM,
        'turns': [[round(v, 8) for v in q] for q in turns],
    })
    print('wrote', (OUT / 'frame.json').relative_to(OUT.parents[3]), (OUT / 'frame.json').stat().st_size, 'bytes')


if __name__ == '__main__':
    main()
