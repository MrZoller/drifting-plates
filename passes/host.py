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
3b. Links from Share. A link copied from Share, /at?…, is answered with the site's page, and the
   lines at its top that an app reads for a preview name the link's place and time and point at a
   picture of about that time that is there to be fetched. The answer is never kept. A time ahead
   says it is a scenario. A picture address from an older set gets the site's one picture.
4. Second addresses. The front page at the root and the reading pages under their short names,
   without sending the browser anywhere.
5. The security headers, on pages and on files. And plain HTTP: on the site's own domain the
   same address without the s must send the browser to HTTPS. Elsewhere what it answers is only
   recorded, since an address lent by the host has no switch for it.
6. Search engines. Any workers.dev address says "noindex" on every answer; the site's own domain
   never does.
7. Found and shared. Each page names its one official address and the picture a shared link shows,
   and that picture, the site map and the home-screen icons are all there.
8. In a browser: the globe draws, a pin drops, the reading pages open, nothing is refused by the
   content policy, and no request goes anywhere but to the site itself, or on the site's own domain
   to the page counter.
9. The page counter. It belongs on the site's own domain and nowhere else. There, the About page
   says what it is told, and this reads its reports to see that it is so: a page is reported when
   it is opened and not when its address changes afterwards, and no report holds what follows the
   ? or the # of an address, which is where the place and the time are. That is asked of a page
   opened from a link with a place and time in it, of a page opened by a link copied from Share,
   which carries them before the # sign until the page moves them, and of a page being left with
   them in its address. Every report must be read, and with none to read the check fails there: an unread
   counter is not a checked one. Reports are stopped at the browser's door to be read, so the
   pass's own visit is not counted as a visitor's. passes/counter.py rehearses the
   same check on this machine before the domain is live.

Needs only Python for 1 to 7. Parts 8 and 9 need Playwright and are recorded as not run without it.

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
    hidden = [{'address': name, 'status': ask(base + name)[0]} for name in ('host/worker.js', 'host/preview.js', 'host/previews.js', '_headers', '_redirects', 'wrangler.jsonc', 'host/missing.js')]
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


def plain_http(base):
    """What the same address answers without the s. On the site's own domain it must send the browser to HTTPS:
    the header that asks for HTTPS is only ever seen by a browser that is already there."""
    url = urllib.parse.urlsplit(base)
    if url.scheme != 'https' or url.hostname in ('127.0.0.1', 'localhost'):
        return {'ran': False, 'why': 'asked of an address that is plain HTTP already', 'passed': None}
    try:
        status, headers, _ = ask('http://' + url.netloc + '/')
    except OSError as err:
        return {'status': None, 'error': str(err)[:120], 'passed': False if base == HOME else None}
    to = headers.get('location', '')
    sent = status in (301, 302, 307, 308) and to.startswith('https://' + url.netloc + '/')
    out = {'status': status, 'sent to https': sent, 'passed': sent if base == HOME else None}
    if not sent:
        out['why'] = 'plain HTTP shows the site instead of sending the browser to HTTPS' if status == 200 else f'plain HTTP answers {status}'
    return out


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


# A link as Share hands it over, what its preview must say, and the picture it must point at.
SHARED = [
    ('at?t=90&p=29.424,-98.494&c=101&n=San%20Antonio', 'San Antonio, 90 million years ago', 'How the continents moved', r'past-80-1\.jpg'),
    ('at?t=250&v=20,8', 'The Earth 250 million years ago', 'How the continents moved', r'past-240-2\.jpg'),
    ('at?t=-150&s=aurica&p=19.076,72.878&c=501&n=Mumbai', 'Mumbai, 150 million years ahead', 'One of four published scenarios, not a forecast. Aurica: ', r'aurica-150-[0-3]\.jpg'),
    ('at?t=700&p=51.507,-0.128&c=315&n=London', 'London, 700 million years ago', 'Positions this old are inferred from sparse evidence.', r'past-700-[0-3]\.jpg'),
]


def links_from_share(base):
    """What the host answers for a link copied from Share, asked the way an app that shows previews asks."""
    origin = base.rstrip('/')
    line = lambda html, name: (re.search(rf'<meta property="{re.escape(name)}" content="([^"]*)"', html) or [None, None])[1]
    unescaped = lambda text: (text or '').replace('&amp;', '&').replace('&quot;', '"').replace('&lt;', '<').replace('&gt;', '>')
    rows, pictures = [], {}
    for link, title, says, picture in SHARED:
        status, headers, body = ask(base + link)
        html = plain(headers, body).decode('utf-8', 'replace') if status == 200 else ''
        got = {name: unescaped(line(html, name)) for name in ('og:title', 'og:description', 'og:url', 'og:image', 'og:image:alt')}
        secure = all(headers.get(name, '').startswith(value) for name, value in SECURITY.items())
        image = got['og:image']
        if image.startswith(origin + '/previews/') and image not in pictures:
            s, h, b = ask(image)
            keep = kept_for(h)
            pictures[image] = {'status': s, 'type': h.get('content-type'), 'bytes': len(b), 'kept for': keep,
                               'right': s == 200 and h.get('content-type') == 'image/jpeg' and 20000 < len(b) < 160000 and keep['seconds'] == YEAR and keep['immutable']}
        rows.append({'link': link, 'status': status, 'kept': headers.get('cache-control'), 'security headers': secure, 'the site\'s page': 'id="app"' in html, **got,
                     'right': status == 200 and headers.get('cache-control') == 'no-store' and secure and 'id="app"' in html
                              and got['og:title'] == title and says in got['og:description'] and got['og:url'] == f'{origin}/{link}'
                              and bool(re.fullmatch(re.escape(origin) + r'/previews/[0-9a-f]{12}/' + picture, image)) and pictures.get(image, {}).get('right', False)
                              and bool(got['og:image:alt'])})
    # a link that says nothing is the page as it is
    status, headers, body = ask(base + 'at')
    html = plain(headers, body).decode('utf-8', 'replace') if status == 200 else ''
    bare = {'status': status, 'og:title': line(html, 'og:title'), 'og:image': line(html, 'og:image'),
            'right': status == 200 and line(html, 'og:title') == 'Drifting Plates' and line(html, 'og:image') == HOME + 'share.jpg'}
    status, headers, _ = ask(base + 'at/?t=90')
    slash = {'status': status, 'to': headers.get('location'), 'right': status == 308 and (headers.get('location') or '').endswith('/at?t=90')}
    status, headers, _ = ask(base + 'at?t=90', method='POST')
    sent = {'status': status, 'right': status == 405}
    # a picture from a set that is gone gets the site's one picture, and not for good
    status, headers, body = ask(base + 'previews/000000000000/past-80-1.jpg')
    one = ask(base + 'share.jpg')[2]
    old = {'status': status, 'type': headers.get('content-type'), 'kept for': kept_for(headers), 'the one picture': body == one,
           'right': status == 200 and headers.get('content-type') == 'image/jpeg' and body == one and kept_for(headers)['seconds'] == 3600}
    return {'links': rows, 'pictures': pictures, 'a link that says nothing': bare, 'with a slash after it': slash, 'sent to, not asked': sent, 'a picture from an older set': old,
            'passed': all(r['right'] for r in rows) and all(p['right'] for p in pictures.values()) and bare['right'] and slash['right'] and sent['right'] and old['right']}


def until(page, expression, seconds=90):
    """Waits for an expression to hold. Playwright's own wait evaluates a string inside the page, which
    the site's content policy refuses, as it should; asking from outside, again and again, is allowed."""
    for _ in range(int(seconds * 5)):
        if page.evaluate(expression):
            return True
        page.wait_for_timeout(200)
    return False


PLACE_AND_TIME = '#t=90&p=29.424,-98.494&c=101&n=San%20Antonio'      # an address as a shared link has it
SHARE_LINK = 'at?' + PLACE_AND_TIME[1:]                                # the same view as Share hands it over (src/link.js)


def in_a_browser(base, counted=None, prepare=None):
    """Uses the site as a visitor would. Returns what the browser saw, and what the page counter did.

    counted says whether the page counter belongs at this address; left out, only the site's own domain.
    prepare is given the browser context before any page opens: the rehearsal uses it."""
    try:
        from playwright.sync_api import sync_playwright
    except ImportError as err:
        not_run = {'ran': False, 'why': f'Playwright is not installed ({err.name})', 'passed': None}
        return not_run, dict(not_run)
    home = urllib.parse.urlsplit(base).netloc
    counted = base == HOME if counted is None else counted
    errors, refused, elsewhere, failed, reports = [], [], set(), [], []
    now = {'only the address is changing': False, 'the page is being left': False, 'opened at a place and time': False, 'opened by a link from Share': False}

    def seen(request):
        url = urllib.parse.urlsplit(request.url)
        if url.scheme in ('http', 'https') and url.netloc != home:
            elsewhere.add(url.netloc)

    def caught(route):
        # A report is stopped here, before it leaves the browser. Stopped, its body can always be read, which a
        # report sent as a page is left otherwise cannot. And the pass's own visit is not counted as a visitor's.
        request = route.request
        if request.method != 'POST':
            return route.continue_()
        try:
            body = request.post_data
        except Exception:                        # a body that is not text cannot be read, and is counted as unread
            body = None
        reports.append({'body': body, **now})
        route.fulfill(status=204, body='', headers={'access-control-allow-origin': request.headers.get('origin', '*'), 'access-control-allow-credentials': 'true'})

    def wait_for_a_report(page, after, seconds=15):
        for _ in range(seconds * 5):
            if len(reports) > after:
                return True
            page.wait_for_timeout(200)
        return False
    with sync_playwright() as p:
        browser = p.chromium.launch(args=SOFTWARE)
        context = browser.new_context(viewport={'width': 1280, 'height': 800})
        context.route(re.compile(r'/cdn-cgi/rum(\?|$)'), caught)
        if prepare:
            prepare(context)
        page = context.new_page()
        page.add_init_script("window.__refused = []; addEventListener('securitypolicyviolation', (e) => window.__refused.push(e.violatedDirective + ' ' + (e.blockedURI || 'inline')));")
        page.on('console', lambda m: errors.append(m.text[:200]) if m.type == 'error' else None)
        page.on('pageerror', lambda e: errors.append(str(e)[:200]))
        page.on('request', seen)
        page.on('response', lambda r: failed.append(f'{r.status} {urllib.parse.urlsplit(r.url).path}') if r.status >= 400 else None)
        steps = {}
        page.goto(base)
        until(page, "document.getElementById('app').dataset.state !== 'loading'")
        steps['the globe draws'] = page.evaluate("document.getElementById('app').dataset.state") == 'ready'
        if counted:
            wait_for_a_report(page, 0)           # the report of the page being opened comes first, or the next minute cannot be read
        # From here until the page is left, nothing loads: the visitor only moves, and only the address changes.
        now['only the address is changing'] = True
        addresses = [page.evaluate('location.href')]

        def linger(ms):
            for _ in range(ms // 250):
                page.wait_for_timeout(250)
                here = page.evaluate('location.href')
                if here != addresses[-1]:
                    addresses.append(here)
        box = page.locator('#stage').bounding_box()
        page.mouse.click(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2)
        linger(2500)
        steps['a tap drops a pin'] = page.evaluate('Boolean(window.driftingPlates.state.pin)')
        page.mouse.click(box['x'] + box['width'] / 2 + 90, box['y'] + box['height'] / 2 + 30)
        linger(2000)                                        # a second place: by now the address has changed twice, after the # sign
        page.click('#play-past')
        linger(4000)
        steps['time runs into the past, with its maps'] = page.evaluate('window.driftingPlates.state.age > 20 && window.driftingPlates.globe.heightsIn > 0')
        page.click('#plates')
        linger(1500)
        steps['the plates view opens'] = page.evaluate("document.getElementById('plates').getAttribute('aria-pressed')") == 'true'
        linger(1500 if counted else 0)                      # a late report still counts against this minute
        now['only the address is changing'] = False
        refused += page.evaluate('window.__refused')
        if counted:
            # The visitor turns to another tab, with a place and a time in the address. A counter reports once more then.
            now['the page is being left'] = True
            page.evaluate("Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange'))")
            page.wait_for_timeout(1500)
            now['the page is being left'] = False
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
        if counted:
            # A page opened the way a link in the address bar opens it, with a place and a time after the # sign.
            before = len(reports)
            now['opened at a place and time'] = True
            page.goto(base + PLACE_AND_TIME)
            until(page, "document.getElementById('app').dataset.state !== 'loading'")
            wait_for_a_report(page, before)
            page.wait_for_timeout(1000)
            refused += page.evaluate('window.__refused')
            now['opened at a place and time'] = False
        # Last, a page opened by a link copied from Share. That link carries the place and the time before the # sign,
        # where the host reads them; the page must put them behind it at once, and show the view they describe.
        so_far = len(reports)
        page.goto(base + 'about.html')                      # away first, so that what follows is a page being opened
        if counted:
            wait_for_a_report(page, so_far)                 # and that page's own report in, so that it is not taken for the next one's
            page.wait_for_timeout(800)
        before = len(reports)
        now['opened by a link from Share'] = True
        page.goto(base + SHARE_LINK)
        until(page, "document.getElementById('app').dataset.state !== 'loading'")
        if counted:
            wait_for_a_report(page, before)
        page.wait_for_timeout(1500)
        here = urllib.parse.urlsplit(page.evaluate('location.href'))
        steps['a link from Share opens its view, and the address keeps it only after the # sign'] = (
            here.path == '/' and here.query == '' and here.fragment.startswith(PLACE_AND_TIME[1:])
            and page.evaluate("window.driftingPlates.state.target === 90 && window.driftingPlates.state.pin && window.driftingPlates.state.pin.name === 'San Antonio'") is True)
        refused += page.evaluate('window.__refused')
        if counted:
            # and as that page is left, with the view long since behind the # sign
            page.evaluate("Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange'))")
            page.wait_for_timeout(1500)
        browser.close()
    strangers = sorted(elsewhere - COUNTER) if counted else sorted(elsewhere)
    browser_saw = {'ran': True, 'steps': steps, 'refused by the content policy': sorted(set(refused)), 'requests to other hosts': strangers,
                   'answers of 400 or more': failed, 'errors': errors[:10],
                   'passed': all(steps.values()) and not refused and not strangers and not failed and not errors}
    return browser_saw, page_counter(counted, bool(elsewhere & COUNTER), reports, addresses, base)


def addresses_in(said):
    """Every web address anywhere in a report, whatever Cloudflare calls the field it is in."""
    if isinstance(said, dict):
        return [a for v in said.values() for a in addresses_in(v)]
    if isinstance(said, list):
        return [a for v in said for a in addresses_in(v)]
    return [said] if isinstance(said, str) and re.match(r'https?://', said) else []


def kept_after_the_hash(addresses):
    """What the addresses hold after the # sign, as the pieces a report must never hold: each
    name=value pair, and by themselves the place's coordinates and its name."""
    pieces = set()
    for address in addresses:
        for pair in urllib.parse.urlsplit(address).fragment.split('&'):
            name, _, value = pair.partition('=')
            if not value:
                continue
            pieces.add(pair)
            if name in ('p', 'n') and len(value) >= 6:       # a short name could be found by chance, inside another word
                pieces |= {value, urllib.parse.unquote(value)}
    return pieces


def page_counter(counted, script_came, reports, addresses, base):
    """What the page counter did and what it was told, judged against what the About page says of it.

    reports: one per report the browser sent, as {'body', 'only the address is changing', 'the page is
    being left', 'opened at a place and time'}. addresses: each address the page had while it stayed
    open, in turn; the first is the address it was opened at."""
    home = urllib.parse.urlsplit(base).netloc
    read = []
    for r in reports:
        try:
            read.append({**r, 'said': json.loads(r['body'])})
        except (TypeError, ValueError):
            pass
    told = sorted({a for r in read for a in addresses_in(r['said']) if '#' in a or '?' in a})
    # Whatever shape a report takes, nothing the page kept after the # sign may be anywhere in it.
    pieces = kept_after_the_hash(list(addresses) + [base + PLACE_AND_TIME])
    held = sorted({piece for piece in pieces for r in reports if piece in (r['body'] or '')})
    as_link = sorted({a for r in read if r['opened at a place and time'] for a in addresses_in(r['said']) if urllib.parse.urlsplit(a).netloc == home})
    from_share = [r for r in reports if r.get('opened by a link from Share')]
    as_shared = sorted({a for r in read if r.get('opened by a link from Share') for a in addresses_in(r['said']) if urllib.parse.urlsplit(a).netloc == home})
    # The path such a link arrives at must be nowhere in what was sent while that page was open, whatever field it would be in.
    path_held = sum(bool(re.search(r'/at(?![A-Za-z0-9_.-])', r['body'] or '')) for r in from_share)
    out = {'ran': bool(script_came or reports), 'belongs here': counted,
           'reports': len(reports), 'reports read': len(read),
           'script version': sorted({str((r['said'].get('versions') or {}).get('js')) for r in read if isinstance(r['said'], dict)}),
           'pages it reported': sorted({a for r in read for a in addresses_in(r['said']) if urllib.parse.urlsplit(a).netloc == home}),
           'the address changed with the page still open': len(addresses) - 1,
           'reports sent while only the address changed': sum(r['only the address is changing'] for r in reports),
           'reports read as the page was left, with a place and time in its address': sum(r['the page is being left'] for r in read),
           'a page opened at a place and time was reported as': as_link,
           'reports from a page opened by a link from Share': len(from_share),
           'a page opened by a link from Share was reported as': as_shared,
           'reports from that page that hold the path the link arrived at': path_held,
           'addresses with a place or time in them': told,
           'pieces of a place or time anywhere in a report': held}
    if not counted:
        out['why'] = 'the page counter ran here, and it belongs on the site\'s own domain only' if out['ran'] else 'the page counter belongs on the site\'s own domain, and this is not it'
        out['passed'] = False if out['ran'] else None
        return out
    wrong = []
    if not out['ran']:
        wrong.append('no page counter ran, and the About page says visits are counted')
    elif len(read) < len(reports):
        wrong.append(f'{len(reports) - len(read)} of its {len(reports)} reports could not be read, and an unread report is an unchecked one')
    if told:
        wrong.append('a report holds an address with a place or time in it')
    if held:
        wrong.append('a report holds a piece of what the page kept after the # sign')
    if out['reports sent while only the address changed']:
        wrong.append('it reported while only the address changed: the place, the time or the view')
    if read and len(addresses) < 3:
        wrong.append('the address did not change while the page was open, so nothing was learned about that')
    if read and base not in as_link:
        wrong.append('no report was read that names the page opened at an address with a place and time in it')
    if read and not out['reports read as the page was left, with a place and time in its address']:
        wrong.append('no report was read as the page was left with a place and time in its address')
    if read and as_shared != [base]:
        wrong.append('a page opened by a link from Share was not reported as the front page and nothing else: ' + (', '.join(as_shared) or 'no report of it was read'))
    if path_held:
        wrong.append('a report from a page opened by a link from Share holds the path that link arrived at')
    out['wrong'] = wrong
    out['passed'] = not wrong
    return out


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
        'links from Share': links_from_share(base),
        'second addresses': second_addresses(base),
        'security headers': security(base, built, folder),
        'plain http': plain_http(base),
        'search engines': search_engines(base, built, folder),
        'found and shared': found_and_shared(base),
    }
    off = {'ran': False, 'why': 'switched off with --no-browser', 'passed': None}
    checks['in a browser'], checks['the page counter'] = (off, dict(off)) if '--no-browser' in sys.argv else in_a_browser(base)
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
    if checks['plain http']['passed'] is False:
        print('  plain http: ' + checks['plain http'].get('why', ''))
    for line in checks['the page counter'].get('wrong', []):
        print('  the page counter: ' + line)
    print('host pass: ' + ('passed' if not missed else 'MISSED: ' + ', '.join(missed)))
    sys.exit(1 if missed else 0)
