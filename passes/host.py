"""The host pass: is a deployed copy of the site served the way the repository says it should be?

Everything else in passes/ opens the site from a server on this machine. This one is pointed at an
address where the site is hosted, and asks the host itself:

1. The files. Every data file the bundle's manifest lists is there and is, byte for byte, the file
   the manifest describes. The packed files (.bin) arrive as packed, the text files compressed on
   the way, and what a first visit fetches by itself stays inside the speed pass's budget.
2. What a browser may keep. Built files and data files for a year, since their addresses change
   with their contents; pages not at all without asking again.
3. What is missing. An address with no file answers 404 and is never kept (site/host/missing.js
   says why that matters). The files that only instruct the host are not served.
4. Second addresses. The front page at the root and the reading pages under their short names,
   without sending the browser anywhere.
5. The security headers, on pages and on files.
6. Search engines. Any workers.dev address says "noindex" on every answer; the site's own domain
   never does.
7. Found and shared. Each page names its one official address and the picture a shared link shows,
   and that picture, the site map and the home-screen icons are all there.
8. In a browser: the globe draws, a pin drops, the reading pages open, nothing is refused by the
   content policy, and no request goes anywhere but to the site itself. The one exception is the
   page counter, on the site's own domain only: there it may run, and what it reports is read to
   see that it is told a page, never the place or time in the page's address.

Needs only Python for 1 to 7. Part 8 needs Playwright and is recorded as not run without it.

To try the rules before a deploy, serve the built site with Cloudflare's own local server:
    cd site && npm run build && npx wrangler dev
    python3 passes/host.py http://127.0.0.1:8787

Usage: python3 passes/host.py <address> [--no-browser]
Writes passes/results/host.json. Exits 1 on a miss.
"""
import gzip
import hashlib
import json
import pathlib
import re
import sys
import urllib.error
import urllib.parse
import urllib.request

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from common import RESULTS, SOFTWARE, write_json  # noqa: E402

YEAR = 31536000
PAGES = ['index.html', 'about.html', 'methods.html']
SECOND = {'': 'index.html', 'about': 'about.html', 'methods': 'methods.html'}      # public/_redirects
SECURITY = {'content-security-policy': "default-src 'self'", 'x-content-type-options': 'nosniff', 'strict-transport-security': 'max-age=31536000',
            'referrer-policy': 'strict-origin-when-cross-origin', 'permissions-policy': 'geolocation=(self)'}
HOME = 'https://driftingplates.com/'               # the site's one official address, whatever address it is being asked at
COUNTER = {'static.cloudflareinsights.com', 'cloudflareinsights.com'}     # Cloudflare Web Analytics: its script, and where it reports
AS_A_BROWSER = {'Accept-Encoding': 'gzip, deflate, br, zstd', 'User-Agent': 'Mozilla/5.0 (compatible; drifting-plates host pass)'}


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


OPEN = urllib.request.build_opener(NoRedirect)


def ask(url, headers=None, method='GET'):
    """One request, as sent: no redirect followed, nothing decoded. Returns status, headers, bytes on the wire."""
    req = urllib.request.Request(url, headers={'User-Agent': AS_A_BROWSER['User-Agent'], 'Accept-Encoding': 'gzip', **(headers or {})}, method=method)
    try:
        with OPEN.open(req, timeout=60) as reply:
            return reply.status, {k.lower(): v for k, v in reply.headers.items()}, reply.read()
    except urllib.error.HTTPError as err:
        return err.code, {k.lower(): v for k, v in err.headers.items()}, err.read()


def plain(headers, body):
    """The body as the file it is, whatever it was wrapped in on the way (only gzip was offered)."""
    return gzip.decompress(body) if headers.get('content-encoding') == 'gzip' else body


def kept_for(headers):
    cc = headers.get('cache-control', '').lower()
    age = re.search(r'max-age=(\d+)', cc)
    return {'header': headers.get('cache-control'), 'seconds': int(age.group(1)) if age else None,
            'immutable': 'immutable' in cc, 'never': 'no-store' in cc}


def files(base):
    """Finds the built files and the data folder from the front page, as a browser would, and checks every data file."""
    status, headers, body = ask(base + 'index.html')
    if status != 200:
        raise SystemExit(f'{base}index.html answered {status}: is the site deployed at this address?')
    html = plain(headers, body).decode()
    built = sorted(set(re.findall(r'(?:src|href)="\./(assets/[^"]+)"', html)))
    folder = None
    for name in built:
        if name.endswith('.js'):
            found = re.search(r'data/[0-9a-f]{16}/', plain(*ask(base + name)[1:]).decode('utf-8', 'replace'))
            folder = folder or (found.group(0) if found else None)
    if not folder:
        raise SystemExit('the built scripts name no data folder: was the site built with the bundle in place?')
    status, headers, body = ask(base + folder + 'manifest.json')
    listed = json.loads(plain(headers, body))['files'] if status == 200 else {}
    rows, wrong = [], []
    for name, want in sorted(listed.items()):
        status, headers, body = ask(base + folder + name, AS_A_BROWSER)
        wire, encoding = len(body), headers.get('content-encoding')
        status, headers, body = ask(base + folder + name)               # again, offering only gzip, to read the file itself
        got = plain(headers, body) if status == 200 else b''
        same = status == 200 and len(got) == want['bytes'] and hashlib.sha256(got).hexdigest() == want['sha256']
        rows.append({'file': name, 'bytes': want['bytes'], 'on the wire': wire, 'wrapped in': encoding, 'type': headers.get('content-type'),
                     'as the manifest describes': same})
        if not same:
            wrong.append(name)
    packed = [r for r in rows if r['file'].endswith('.bin')]
    text = [r for r in rows if r['file'].endswith('.json') and r['bytes'] > 2000]
    return html, built, folder, {
        'data folder': folder, 'data files': len(rows), 'not as the manifest describes': wrong,
        'packed files sent as they are': all(r['wrapped in'] is None and r['on the wire'] == r['bytes'] for r in packed),
        'text files compressed on the way': all(r['wrapped in'] in ('gzip', 'br', 'zstd') for r in text),
        'all data, MB': round(sum(r['bytes'] for r in rows) / 1e6, 2), 'all data on the wire, MB': round(sum(r['on the wire'] for r in rows) / 1e6, 2),
        'rows': rows,
        'passed': bool(rows) and not wrong and all(r['wrapped in'] is None and r['on the wire'] == r['bytes'] for r in packed)
                  and all(r['wrapped in'] in ('gzip', 'br', 'zstd') for r in text)}


def first_view(base, built, folder):
    """The files the speed pass saw a first visit fetch by itself, weighed as this host sends them.

    The speed record names built files as they were named then. A file built since from other source
    has another name, so each is looked up by the part of its name that does not change."""
    record = RESULTS / 'speed.json'
    if not record.exists():
        return {'ran': False, 'why': 'no record of the speed pass to take the list of files from', 'passed': None}
    visit = json.loads(record.read_text())['first_visit']
    steady = lambda name: re.sub(r'-[A-Za-z0-9_-]{8}(\.\w+)$', r'\1', name)
    now = {steady(name): name for name in built}
    total, absent = 0, []
    for row in visit['files']:
        here = re.sub(r'^data/[^/]+/', folder, row['file'])
        here = '' if here == 'index.html' else now.get(steady(here), here)
        status, _, body = ask(base + here, AS_A_BROWSER)
        if status != 200:
            absent.append(here)
        total += len(body)
    return {'ran': True, 'files': len(visit['files']), 'not on the host': absent, 'on the wire, MB': round(total / 1e6, 2),
            'by the speed pass, MB': round(visit['by_itself_in_all']['bytes'] / 1e6, 2), 'budget, MB': round(visit['budget_bytes'] / 1e6, 2),
            'passed': not absent and total <= visit['budget_bytes']}


def keeping(base, built, folder):
    rows = []
    for name in [*built, folder + 'manifest.json', folder + 'mesh.bin', folder + 'paleo-0.webp']:
        status, headers, _ = ask(base + name)
        k = kept_for(headers)
        rows.append({'address': name, 'status': status, **k, 'right': status == 200 and k['seconds'] == YEAR and k['immutable']})
    for name in ['', *PAGES, 'robots.txt', 'icon.svg']:
        status, headers, _ = ask(base + name)
        k = kept_for(headers)
        rows.append({'address': name or '/', 'status': status, **k, 'right': status == 200 and not k['immutable'] and (k['seconds'] or 0) <= 3600})
    return {'rows': rows, 'passed': all(r['right'] for r in rows)}


def missing(base, folder):
    rows = []
    for name in ['assets/main-NOTBUILT.js', folder + 'no-such-file.bin', 'data/0123456789abcdef/mesh.bin', 'data/v1/mesh.bin', 'no-such-page', 'deeper/no-such-page.html']:
        for mode in ('navigate', 'cors', None):
            status, headers, body = ask(base + name, {'Sec-Fetch-Mode': mode} if mode else None)
            k = kept_for(headers)
            rows.append({'address': name, 'asked as': mode or 'no mode named', 'status': status, 'kept': k['header'],
                         'the not-found page': b'No page at this address' in plain(headers, body),
                         'right': status == 404 and k['never']})
    hidden = [{'address': name, 'status': ask(base + name)[0]} for name in ('_headers', '_redirects', 'wrangler.jsonc', 'host/missing.js')]
    return {'rows': rows, 'files that only instruct the host': hidden,
            'passed': all(r['right'] for r in rows) and all(h['status'] == 404 for h in hidden)}


def second_addresses(base):
    rows = []
    for short, name in SECOND.items():
        a_status, a_headers, a_body = ask(base + short, {'Sec-Fetch-Mode': 'navigate'})
        b_status, b_headers, b_body = ask(base + name, {'Sec-Fetch-Mode': 'navigate'})
        rows.append({'address': '/' + short, 'status': a_status, 'serves': name, 'the file itself': b_status,
                     'right': a_status == 200 and b_status == 200 and plain(a_headers, a_body) == plain(b_headers, b_body)})
    return {'rows': rows, 'passed': all(r['right'] for r in rows)}


def security(base, built, folder):
    rows = []
    for name in ['', 'about.html', built[0], folder + 'mesh.bin', 'no-such-page']:
        _, headers, _ = ask(base + name)
        lacks = [h for h, part in SECURITY.items() if part not in headers.get(h, '')]
        rows.append({'address': name or '/', 'lacks': lacks})
    _, headers, _ = ask(base)
    policy = headers.get('content-security-policy', '')
    scripts = re.search(r"script-src ([^;]*)", policy)
    loose = bool(scripts) and any(word in scripts.group(1) for word in ("'unsafe-inline'", "'unsafe-eval'", '*', 'data:'))
    return {'rows': rows, 'policy': policy, 'scripts may come from': scripts.group(1).split() if scripts else None,
            'passed': all(not r['lacks'] for r in rows) and bool(scripts) and not loose}


def search_engines(base, built, folder):
    host = urllib.parse.urlsplit(base).hostname
    hidden = host.endswith('.workers.dev')
    rows = []
    for name in ['', 'about.html', built[0], folder + 'manifest.json', 'no-such-page']:
        _, headers, _ = ask(base + name)
        rows.append({'address': name or '/', 'x-robots-tag': headers.get('x-robots-tag')})
    status, headers, body = ask(base + 'robots.txt')
    robots = plain(headers, body).decode('utf-8', 'replace') if status == 200 else ''
    shut = bool(re.search(r'(?im)^\s*disallow:\s*/\s*$', robots))      # a crawler kept out cannot read "noindex"
    right = all((r['x-robots-tag'] or '').lower() == 'noindex' for r in rows) if hidden else all(r['x-robots-tag'] is None for r in rows)
    return {'this address should be': 'kept out of search engines' if hidden else 'findable', 'rows': rows,
            'robots.txt': {'status': status, 'shuts crawlers out': shut}, 'passed': right and status == 200 and not shut}


def found_and_shared(base):
    """What a search engine and a link preview are told, and that what they are pointed at is there."""
    pages = []
    for name, path in (('index.html', ''), ('about.html', 'about.html'), ('methods.html', 'methods.html')):
        status, headers, body = ask(base + name)
        html = plain(headers, body).decode('utf-8', 'replace') if status == 200 else ''
        tag = lambda pattern: (re.search(pattern, html) or [None, None])[1]
        got = {'canonical': tag(r'<link rel="canonical" href="([^"]*)"'), 'og:url': tag(r'<meta property="og:url" content="([^"]*)"'),
               'og:image': tag(r'<meta property="og:image" content="([^"]*)"'), 'card': tag(r'<meta name="twitter:card" content="([^"]*)"'),
               'manifest': tag(r'<link rel="manifest" href="([^"]*)"')}
        pages.append({'page': name, **got, 'right': got['canonical'] == HOME + path and got['og:url'] == HOME + path
                      and got['og:image'] == HOME + 'share.jpg' and got['card'] == 'summary_large_image'
                      and (got['manifest'] or '').lstrip('./') == 'site.webmanifest'})      # the build writes it relative to the page
    status, headers, body = ask(base + 'share.jpg')
    picture = {'status': status, 'type': headers.get('content-type'), 'bytes': len(body), 'right': status == 200 and headers.get('content-type') == 'image/jpeg' and 20000 < len(body) < 300000}
    status, headers, body = ask(base + 'sitemap.xml')
    listed = re.findall(r'<loc>([^<]+)</loc>', plain(headers, body).decode('utf-8', 'replace')) if status == 200 else []
    there = [{'address': loc, 'here': ask(base + loc[len(HOME):], {'Sec-Fetch-Mode': 'navigate'})[0]} for loc in listed if loc.startswith(HOME)]
    site_map = {'status': status, 'lists': listed, 'answers here': there, 'right': status == 200 and len(there) == 3 == len(listed) and all(r['here'] == 200 for r in there)}
    status, headers, body = ask(base + 'site.webmanifest')
    try:
        icons = [i['src'] for i in json.loads(plain(headers, body))['icons']] if status == 200 else []
    except (ValueError, KeyError):
        icons = []
    manifest = {'status': status, 'icons': sorted(set(icons)), 'icons there': all(ask(base + src.lstrip('/'))[0] == 200 for src in icons),
                'right': status == 200 and len(icons) >= 2 and all(ask(base + src.lstrip('/'))[0] == 200 for src in icons)}
    return {'pages': pages, 'the picture for shared links': picture, 'the site map': site_map, 'the home-screen manifest': manifest,
            'passed': all(p['right'] for p in pages) and picture['right'] and site_map['right'] and manifest['right']}


def until(page, expression, seconds=90):
    """Waits for an expression to hold. Playwright's own wait evaluates a string inside the page, which
    the site's content policy refuses, as it should; asking from outside, again and again, is allowed."""
    for _ in range(int(seconds * 5)):
        if page.evaluate(expression):
            return True
        page.wait_for_timeout(200)
    return False


def in_a_browser(base):
    try:
        from playwright.sync_api import sync_playwright
    except ImportError as err:
        return {'ran': False, 'why': f'Playwright is not installed ({err.name})', 'passed': None}
    home = urllib.parse.urlsplit(base).netloc
    counted = base == HOME                 # the page counter belongs on the site's own domain and nowhere else
    errors, refused, elsewhere, failed, reports = [], [], set(), [], []

    def seen(request):
        url = urllib.parse.urlsplit(request.url)
        if url.scheme in ('http', 'https') and url.netloc != home:
            elsewhere.add(url.netloc)
        if url.path.endswith('/cdn-cgi/rum') and request.method == 'POST':
            reports.append(request.post_data or '')
    with sync_playwright() as p:
        browser = p.chromium.launch(args=SOFTWARE)
        page = browser.new_context(viewport={'width': 1280, 'height': 800}).new_page()
        page.add_init_script("window.__refused = []; addEventListener('securitypolicyviolation', (e) => window.__refused.push(e.violatedDirective + ' ' + (e.blockedURI || 'inline')));")
        page.on('console', lambda m: errors.append(m.text[:200]) if m.type == 'error' else None)
        page.on('pageerror', lambda e: errors.append(str(e)[:200]))
        page.on('request', seen)
        page.on('response', lambda r: failed.append(f'{r.status} {urllib.parse.urlsplit(r.url).path}') if r.status >= 400 else None)
        steps = {}
        page.goto(base)
        until(page, "document.getElementById('app').dataset.state !== 'loading'")
        steps['the globe draws'] = page.evaluate("document.getElementById('app').dataset.state") == 'ready'
        box = page.locator('#stage').bounding_box()
        page.mouse.click(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2)
        page.wait_for_timeout(2500)
        steps['a tap drops a pin'] = page.evaluate('Boolean(window.driftingPlates.state.pin)')
        address = page.evaluate('location.href')            # by now the pin and the time are in the address, after the # sign
        page.click('#play-past')
        page.wait_for_timeout(4000)
        steps['time runs into the past, with its maps'] = page.evaluate('window.driftingPlates.state.age > 20 && window.driftingPlates.globe.heightsIn > 0')
        page.click('#plates')
        page.wait_for_timeout(1500)
        steps['the plates view opens'] = page.evaluate("document.getElementById('plates').getAttribute('aria-pressed')") == 'true'
        refused += page.evaluate('window.__refused')
        for name in ('methods.html', 'about.html', 'methods'):
            page.goto(base + name)
            page.wait_for_load_state('networkidle')
            steps[f'{name} opens'] = page.locator('h1').count() == 1 and page.evaluate('getComputedStyle(document.body).backgroundColor') != 'rgba(0, 0, 0, 0)'
            refused += page.evaluate('window.__refused')
        steps['the methods page fills in from the data'] = page.locator('#limits li, .limits li').count() > 5 or page.evaluate("document.body.innerText.includes('Cao')")
        so_far = len(errors)
        page.goto(base + 'no-such-page')
        steps['a wrong address shows the not-found page'] = page.locator('h1').inner_text() == 'No page at this address'
        failed = [f for f in failed if not f.endswith('/no-such-page')]
        errors[so_far:] = [e for e in errors[so_far:] if '404' not in e]     # the browser's own note that the address was not found
        browser.close()
    # What the counter was told. Every address in a report must stop before the ? and the #: the place and the time live after them.
    told = sorted({word for body in reports for word in re.findall(r'https?:[^"\s]+', body.replace('\\/', '/')) if '#' in word or '?' in word})
    counter = {'belongs here': counted, 'ran': bool(elsewhere & COUNTER) or bool(reports), 'reports read': len(reports),
               'a place and time were in the page address': '#' in address, 'addresses with a place or time in them': told}
    strangers = sorted(elsewhere - COUNTER) if counted else sorted(elsewhere)
    return {'ran': True, 'steps': steps, 'refused by the content policy': sorted(set(refused)), 'requests to other hosts': strangers,
            'the page counter': counter, 'answers of 400 or more': failed, 'errors': errors[:10],
            'passed': all(steps.values()) and not refused and not strangers and not failed and not errors and not told}


if __name__ == '__main__':
    given = [a for a in sys.argv[1:] if not a.startswith('--')]
    if len(given) != 1:
        raise SystemExit(__doc__.split('Usage:')[1].split('\n')[0].strip().join(['usage: ', '']))
    base = given[0].rstrip('/') + '/'
    host = urllib.parse.urlsplit(base).hostname or ''
    kind = 'a workers.dev address' if host.endswith('.workers.dev') else 'this machine' if host in ('127.0.0.1', 'localhost') else host
    html, built, folder, the_files = files(base)
    checks = {
        'the files': the_files,
        'the first visit': first_view(base, built, folder),
        'what a browser may keep': keeping(base, built, folder),
        'what is missing': missing(base, folder),
        'second addresses': second_addresses(base),
        'security headers': security(base, built, folder),
        'search engines': search_engines(base, built, folder),
        'found and shared': found_and_shared(base),
        'in a browser': {'ran': False, 'why': 'switched off with --no-browser', 'passed': None} if '--no-browser' in sys.argv else in_a_browser(base),
    }
    missed = [name for name, c in checks.items() if c['passed'] is False]
    not_run = [name for name, c in checks.items() if c['passed'] is None]
    # The address itself stays out of the record: a workers.dev address is unlisted, and names the account.
    write_json(RESULTS / 'host.json', {'asked': kind, 'checks': checks, 'missed': missed, 'not_run': not_run, 'passed': not missed})
    for name, c in checks.items():
        print(f'{name}: ' + ('yes' if c['passed'] else 'not run: ' + c.get('why', '') if c['passed'] is None else 'NO'))
    f = checks['the files']
    print(f'  {f["data files"]} data files in {f["data folder"]}, {f["all data, MB"]} MB, {f["all data on the wire, MB"]} MB on the wire')
    v = checks['the first visit']
    if v.get('ran'):
        print(f'  a first visit fetches {v["on the wire, MB"]} MB by itself from this host; the speed pass measured {v["by the speed pass, MB"]} MB (budget {v["budget, MB"]})')
    print('host pass: ' + ('passed' if not missed else 'MISSED: ' + ', '.join(missed)))
    sys.exit(1 if missed else 0)
