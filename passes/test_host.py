"""The host pass's judgment of the page counter, tried on reports made up for the purpose.

The browser half of the check needs a deployed site. This half is plain: given what the counter sent,
does the pass say the right thing? Run with: python3 -m unittest discover -s passes -p 'test_*.py'
"""
import json
import sys
import unittest

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from host import PLACE_AND_TIME, addresses_in, kept_after_the_hash, page_counter  # noqa: E402

BASE = 'https://driftingplates.com/'
# The addresses a page had during a visit: as opened, with a place pinned, then with a time as well.
VISIT = [BASE, BASE + '#p=12.162,-58.514&c=201', BASE + '#t=40&p=12.162,-58.514&c=201&v=-33,6']


def report(location, quiet=False, left=False, as_link=False, shared=False, **more):
    return {'body': json.dumps({'location': location, 'versions': {'js': '1'}, **more}),
            'only the address is changing': quiet, 'the page is being left': left, 'opened at a place and time': as_link,
            'opened by a link from Share': shared}


UNREAD = {'body': None, 'only the address is changing': False, 'the page is being left': False, 'opened at a place and time': False,
          'opened by a link from Share': False}
GOOD = [report(BASE), report(BASE, left=True), report(BASE + 'about.html'), report(BASE, as_link=True), report(BASE, shared=True)]
SHARED = BASE + 'at?' + PLACE_AND_TIME[1:]        # the address a link copied from Share arrives at


class ThePageCounter(unittest.TestCase):
    def test_a_counter_that_reports_each_page_once_and_nothing_after_the_hash_passes(self):
        out = page_counter(True, True, GOOD, VISIT, BASE)
        self.assertEqual(out['wrong'], [])
        self.assertTrue(out['passed'])
        self.assertEqual(out['pages it reported'], [BASE, BASE + 'about.html'])
        self.assertEqual(out['the address changed with the page still open'], 2)

    def test_no_counter_on_the_sites_own_domain_is_a_miss(self):
        out = page_counter(True, False, [], VISIT, BASE)
        self.assertIs(out['passed'], False)
        self.assertIn('no page counter ran', out['wrong'][0])

    def test_reports_that_cannot_be_read_are_a_miss(self):
        out = page_counter(True, True, [UNREAD], VISIT, BASE)
        self.assertIs(out['passed'], False)
        self.assertIn('could not be read', out['wrong'][0])

    def test_one_unread_report_among_good_ones_is_a_miss(self):
        for unread in (UNREAD, {**UNREAD, 'body': 'not json'}):
            out = page_counter(True, True, GOOD + [unread], VISIT, BASE)
            self.assertIs(out['passed'], False)
            self.assertEqual(out['wrong'], ['1 of its 6 reports could not be read, and an unread report is an unchecked one'])

    def test_an_address_with_a_place_or_time_in_a_report_is_a_miss(self):
        for leak in (BASE + '#t=90&p=29.4,-98.5', BASE + '?t=90'):
            for sent in (report(leak), report(BASE, referrer=leak)):
                out = page_counter(True, True, GOOD + [sent], VISIT, BASE)
                self.assertIs(out['passed'], False, leak)
                self.assertEqual(out['addresses with a place or time in them'], [leak])

    def test_a_piece_of_the_place_or_time_is_a_miss_whatever_field_it_is_in(self):
        for sent in (report(BASE, path='/#t=40&p=12.162,-58.514'),       # not a whole address, so not caught as one
                     report(BASE, where='12.162,-58.514'),
                     report(BASE, title='San Antonio'),                 # the name in the link the pass opens
                     {**UNREAD, 'body': 'not json, and c=201 all the same'}):
            out = page_counter(True, True, GOOD + [sent], VISIT, BASE)
            self.assertIs(out['passed'], False, sent['body'])
            self.assertTrue(out['pieces of a place or time anywhere in a report'], sent['body'])

    def test_what_is_kept_after_the_hash_is_split_into_its_pieces(self):
        pieces = kept_after_the_hash([BASE, BASE + PLACE_AND_TIME])
        self.assertEqual(pieces, {'t=90', 'p=29.424,-98.494', '29.424,-98.494', 'c=101', 'n=San%20Antonio', 'San%20Antonio', 'San Antonio'})

    def test_an_address_is_found_wherever_the_report_keeps_it(self):
        deep = {'a': [{'b': {'c': BASE + '#t=1'}}], 'n': 3, 'text': 'not an address'}
        self.assertEqual(addresses_in(deep), [BASE + '#t=1'])

    def test_a_report_sent_while_only_the_address_changed_is_a_miss(self):
        out = page_counter(True, True, GOOD + [report(BASE, quiet=True)], VISIT, BASE)
        self.assertIs(out['passed'], False)
        self.assertEqual(out['reports sent while only the address changed'], 1)

    def test_a_visit_in_which_the_address_never_changed_proves_nothing(self):
        out = page_counter(True, True, GOOD, VISIT[:1], BASE)
        self.assertIs(out['passed'], False)

    def test_the_page_opened_as_a_shared_link_must_be_among_the_reports(self):
        sent = [report(BASE), report(BASE, left=True), report(BASE + 'no-such-page', as_link=True), report(BASE, shared=True)]
        out = page_counter(True, True, sent, VISIT, BASE)
        self.assertEqual(out['wrong'], ['no report was read that names the page opened at an address with a place and time in it'])

    def test_the_report_sent_as_a_page_is_left_must_be_among_them_too(self):
        out = page_counter(True, True, [r for r in GOOD if not r['the page is being left']], VISIT, BASE)
        self.assertEqual(out['wrong'], ['no report was read as the page was left with a place and time in its address'])

    def test_a_page_opened_by_a_link_from_share_is_reported_as_the_front_page(self):
        out = page_counter(True, True, GOOD, VISIT, BASE)
        self.assertEqual(out['a page opened by a link from Share was reported as'], [BASE])
        self.assertEqual(out['reports from a page opened by a link from Share'], 1)
        self.assertEqual(out['reports from that page that hold the path the link arrived at'], 0)

    def test_a_report_naming_the_address_the_link_arrived_at_is_a_miss(self):
        out = page_counter(True, True, GOOD[:-1] + [report(SHARED, shared=True)], VISIT, BASE)
        self.assertIs(out['passed'], False)
        self.assertEqual(out['addresses with a place or time in them'], [SHARED])
        self.assertIn('a page opened by a link from Share was not reported as the front page and nothing else: ' + SHARED, out['wrong'])

    def test_the_path_the_link_arrived_at_is_a_miss_whatever_field_it_is_in(self):
        for sent in (report(BASE, shared=True, name='/at'),                       # as a browser's own timing record would hold it, cut short
                     report(BASE, shared=True, timings={'name': BASE + 'at'}),
                     {**UNREAD, 'body': 'unreadable, and /at? all the same', 'opened by a link from Share': True}):
            out = page_counter(True, True, GOOD + [sent], VISIT, BASE)
            self.assertIs(out['passed'], False, sent['body'])
            self.assertEqual(out['reports from that page that hold the path the link arrived at'], 1, sent['body'])
        # words that only begin like it are not it
        for sent in (report(BASE, shared=True, kind='text/atom', page='/atlas.html', other='/at-home'),):
            out = page_counter(True, True, GOOD[:-1] + [sent], VISIT, BASE)
            self.assertEqual(out['wrong'], [], sent['body'])

    def test_no_report_from_the_page_a_link_from_share_opened_is_a_miss(self):
        out = page_counter(True, True, GOOD[:-1], VISIT, BASE)
        self.assertEqual(out['wrong'], ['a page opened by a link from Share was not reported as the front page and nothing else: no report of it was read'])

    def test_away_from_the_sites_own_domain_no_counter_is_right_and_a_counter_is_a_miss(self):
        there = 'https://example.workers.dev/'
        quiet = page_counter(False, False, [], [there], there)
        self.assertIsNone(quiet['passed'])
        self.assertIn('belongs on the site', quiet['why'])
        loud = page_counter(False, True, [report(there)], [there], there)
        self.assertIs(loud['passed'], False)


if __name__ == '__main__':
    unittest.main()
