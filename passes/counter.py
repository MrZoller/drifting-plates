"""A rehearsal of the page counter, before the site's own domain is live.

On driftingplates.com the host adds Cloudflare Web Analytics to each page, and the About page says
what that counter is told. The host pass reads the counter's reports there (passes/host.py, part 9).
This runs the same check ahead of time, on this machine:

- it opens the built site from a local server;
- it adds Cloudflare's tag to each page the way the host does, last in the page;
- the browser fetches Cloudflare's script from Cloudflare, as it is served today;
- every report the script sends is caught before it leaves this machine, and read;
- it opens a link as Share hands it over, and reads what the host answers an app that asks for its preview.

Nothing reaches Cloudflare but the request for the script itself. The token in the tag is made up.

The tag is the host's own, copied from driftingplates.com with the token changed. If the host changes
how it writes its tag, the host pass on the site's own domain is what notices.

Usage: cd site && npm run build && npm run host       (Cloudflare's local server, with the site's content policy)
       python3 passes/counter.py http://127.0.0.1:8787
Writes passes/results/counter.json. Exits 1 on a miss.
"""
import datetime
import sys
import urllib.parse

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from common import RESULTS, write_json  # noqa: E402
from host import in_a_browser, links_from_share  # noqa: E402

SCRIPT = 'https://static.cloudflareinsights.com/beacon.min.js'
# As the host wrote it on driftingplates.com on 26 December 2026: a module script, last in the page, with a version, a
# token, and "spa": 2, which asks the script to follow address changes within a page. With a version given, the script
# reports to the site's own address. Only the token here is made up.
TAG = f'<script type="module" src="{SCRIPT}" data-cf-beacon=\'{{"version":"2024.11.0","token":"{"0" * 32}","r":1,"spa":2}}\' crossorigin="anonymous"></script>'


def rehearsal(base):
    def with_the_tag(route):
        answer = route.fetch()
        body = answer.text()
        if 'text/html' in answer.headers.get('content-type', '') and '</body>' in body:
            body = body.replace('</body>', TAG + '</body>')
        route.fulfill(response=answer, body=body)

    def prepare(context):
        context.route(lambda url: url.startswith(base) and urllib.parse.urlsplit(url).path.rsplit('/', 1)[-1].rsplit('.', 1)[-1] in ('', 'html', 'about', 'methods', 'no-such-page', 'at'), with_the_tag)
    return in_a_browser(base, counted=True, prepare=prepare)


if __name__ == '__main__':
    given = [a for a in sys.argv[1:] if not a.startswith('--')]
    if len(given) != 1:
        raise SystemExit('usage: python3 passes/counter.py http://127.0.0.1:8787')
    base = given[0].rstrip('/') + '/'
    if urllib.parse.urlsplit(base).hostname not in ('127.0.0.1', 'localhost'):
        raise SystemExit('the rehearsal is for a server on this machine; on the site\'s own domain, run passes/host.py')
    browser, counter = rehearsal(base)
    # The host's answer to a link copied from Share is the script's own doing, and Cloudflare's local server runs
    # that script as the host does. So that answer is rehearsed here too, as an app that shows previews would ask for it.
    shared = links_from_share(base)
    passed = bool(browser['passed']) and bool(counter['passed']) and bool(shared['passed'])
    write_json(RESULTS / 'counter.json', {
        'asked': 'this machine',
        'on': datetime.date.today().isoformat(),
        'how': 'a rehearsal: the host\'s own tag, as it writes it on the site\'s own domain, added to each page; Cloudflare\'s script as served that day; every report stopped before it left',
        'the page counter': counter, 'in a browser': browser, 'links from Share': shared, 'passed': passed})
    print(f'script version {", ".join(counter["script version"]) or "unknown"}: {counter["reports"]} reports, {counter["reports read"]} read')
    print(f'pages it reported: {", ".join(counter["pages it reported"]) or "none"}')
    print(f'the address changed {counter["the address changed with the page still open"]} times with the page open: {counter["reports sent while only the address changed"]} reports sent while it did')
    print(f'a page opened at a place and time was reported as: {", ".join(counter["a page opened at a place and time was reported as"]) or "nothing"}')
    print(f'a page opened by a link from Share was reported as: {", ".join(counter["a page opened by a link from Share was reported as"]) or "nothing"}')
    print('links from Share: ' + ('answered as they should be' if shared['passed'] else 'NOT answered as they should be: ' + str([r['link'] for r in shared['links'] if not r['right']] or [k for k, v in shared.items() if isinstance(v, dict) and v.get('right') is False])))
    for line in counter.get('wrong', []):
        print('  ' + line)
    if not browser['passed']:
        print('  in the browser: ' + str({k: v for k, v in browser.items() if k not in ('steps', 'ran', 'passed') and v} or [k for k, v in browser['steps'].items() if not v]))
    print('counter rehearsal: ' + ('passed' if passed else 'MISSED'))
    sys.exit(0 if passed else 1)
