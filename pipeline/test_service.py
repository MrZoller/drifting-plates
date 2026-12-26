"""Tests of how the independent check is judged. They need nothing but Python:
    python3 -m unittest discover -s pipeline -p 'test_*.py'
"""
import math
import unittest

from service import judge, placed

AGES = [50, 100, 250, 400, 540]


def km_apart(lon1, lat1, lon2, lat2):
    a, b = math.radians(lat1), math.radians(lat2)
    h = math.sin((b - a) / 2) ** 2 + math.cos(a) * math.cos(b) * math.sin(math.radians(lon2 - lon1) / 2) ** 2
    return 2 * 6371 * math.asin(math.sqrt(h))


def twenty(site_missing=(), service_missing=(), off_km=0.0):
    """Twenty places at five ages, the site and the service agreeing except where told otherwise."""
    spot = lambda i, age: [i * 9.0 - 90, (age % 70) - 35.0]
    positions = [{'name': f'place {i}', 'at': {str(age): (None if (i, age) in site_missing else spot(i, age)) for age in AGES}} for i in range(20)]
    answers = {age: [None if (i, age) in service_missing else [spot(i, age)[0], spot(i, age)[1] + off_km / 111.19] for i in range(20)] for age in AGES}
    return positions, answers


class Judging(unittest.TestCase):
    def test_agreement_passes(self):
        out = judge(*twenty(off_km=0.8), 10.0, km_apart)
        self.assertTrue(out['passed'])
        self.assertEqual((out['asked'], out['compared'], out['site_has_no_ground']), (100, 100, 0))
        self.assertAlmostEqual(out['worst_km'], 0.8, places=1)

    def test_a_pair_too_far_apart_fails(self):
        self.assertFalse(judge(*twenty(off_km=11), 10.0, km_apart)['passed'])

    def test_ground_only_the_site_lacks_fails(self):
        # one city gone from the site at every age: 95 pairs still agree, and the check must not pass on them
        out = judge(*twenty(site_missing={(7, age) for age in AGES}), 10.0, km_apart)
        self.assertEqual((out['compared'], out['site_has_no_ground']), (95, 5))
        self.assertFalse(out['passed'])
        self.assertEqual([r['place'] for r in out['rows'] if 'site' in r], ['place 7'] * 5)

    def test_ground_the_service_cannot_place_is_set_aside(self):
        both = {(3, 540), (9, 400)}
        out = judge(*twenty(site_missing=both, service_missing=both | {(4, 540)}), 10.0, km_apart)
        self.assertTrue(out['passed'])
        self.assertEqual((out['compared'], out['site_has_no_ground'], out['only_the_site_places']), (97, 0, 1))

    def test_nothing_compared_does_not_pass(self):
        everything = {(i, age) for i in range(20) for age in AGES}
        self.assertFalse(judge(*twenty(service_missing=everything), 10.0, km_apart)['passed'])

    def test_a_short_answer_is_an_error_not_a_pass(self):
        positions, answers = twenty()
        answers[250] = answers[250][:19]
        with self.assertRaises(ValueError):
            judge(positions, answers, 10.0, km_apart)

    def test_what_counts_as_placed(self):
        self.assertTrue(placed([12.5, -40.0]))
        for not_placed in (None, [], [None, None], [999.0, 999.0], [10.0, 99.0]):
            self.assertFalse(placed(not_placed))


if __name__ == '__main__':
    unittest.main()
