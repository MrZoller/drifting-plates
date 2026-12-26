"""The host pass's judgment of the page counter, tried on reports made up for the purpose.

The browser half of the check needs a deployed site. This half is plain: given what the counter sent,
does the pass say the right thing? Run with: python3 -m unittest discover -s passes -p 'test_*.py'
"""
import json
import sys
import unittest

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from host import addresses_in, page_counter  # noqa: E402

BASE = 'https://driftingplates.com/'


def report(location, quiet=False, as_link=False, **more):
    return {'body': json.dumps({'location': location, 'versions': {'js': '1'}, **more}),
            'only the address is changing': quiet, 'opened at a place and time': as_link}


GOOD = [report(BASE), report(BASE + 'about.html'), report(BASE, as_link=True)]


class ThePageCounter(unittest.TestCase):
    def test_a_counter_that_reports_each_page_once_and_nothing_after_the_hash_passes(self):
        out = page_counter(True, True, GOOD, 4, BASE)
        self.assertEqual(out['wrong'], [])
        self.assertTrue(out['passed'])
        self.assertEqual(out['pages it reported'], [BASE, BASE + 'about.html'])

    def test_no_counter_on_the_sites_own_domain_is_a_miss(self):
        out = page_counter(True, False, [], 4, BASE)
        self.assertIs(out['passed'], False)
        self.assertIn('no page counter ran', out['wrong'][0])

    def test_reports_that_cannot_be_read_are_a_miss(self):
        unread = [{'body': None, 'only the address is changing': False, 'opened at a place and time': False}]
        out = page_counter(True, True, unread, 4, BASE)
        self.assertIs(out['passed'], False)
        self.assertIn('none of its reports could be read', out['wrong'][0])

    def test_an_address_with_a_place_or_time_in_a_report_is_a_miss(self):
        for leak in (BASE + '#t=90&p=29.4,-98.5', BASE + '?t=90'):
            for sent in (report(leak), report(BASE, referrer=leak)):
                out = page_counter(True, True, GOOD + [sent], 4, BASE)
                self.assertIs(out['passed'], False, leak)
                self.assertEqual(out['addresses with a place or time in them'], [leak])

    def test_an_address_is_found_wherever_the_report_keeps_it(self):
        deep = {'a': [{'b': {'c': BASE + '#t=1'}}], 'n': 3, 'text': 'not an address'}
        self.assertEqual(addresses_in(deep), [BASE + '#t=1'])

    def test_a_report_sent_while_only_the_address_changed_is_a_miss(self):
        out = page_counter(True, True, GOOD + [report(BASE, quiet=True)], 4, BASE)
        self.assertIs(out['passed'], False)
        self.assertEqual(out['reports sent while only the address changed'], 1)

    def test_a_visit_in_which_the_address_never_changed_proves_nothing(self):
        out = page_counter(True, True, GOOD, 0, BASE)
        self.assertIs(out['passed'], False)

    def test_the_page_opened_as_a_shared_link_must_be_among_the_reports(self):
        out = page_counter(True, True, [report(BASE), report(BASE + 'no-such-page', as_link=True)], 4, BASE)
        self.assertIs(out['passed'], False)
        self.assertIn('opened at an address with a place and time', out['wrong'][0])

    def test_away_from_the_sites_own_domain_no_counter_is_right_and_a_counter_is_a_miss(self):
        quiet = page_counter(False, False, [], 4, 'https://example.workers.dev/')
        self.assertIsNone(quiet['passed'])
        self.assertIn('belongs on the site', quiet['why'])
        loud = page_counter(False, True, [report('https://example.workers.dev/')], 4, 'https://example.workers.dev/')
        self.assertIs(loud['passed'], False)


if __name__ == '__main__':
    unittest.main()
