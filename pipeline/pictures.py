"""The picture test: the globe at 12 key ages, compared with the pictures kept from the build before.

The other accuracy checks compare numbers. This one catches what numbers miss: a tint that drifted, a
layer that stopped drawing, a seam. It builds the site, opens it in headless Chromium with software
drawing (the same on every machine), sets each view by its link, and takes a picture of the stage.

The pictures of the last accepted build are kept in pipeline/results/pictures/. A view passes if it
matches its kept picture to within a small tolerance. When a change is meant, look at the new pictures
(written beside the old in $DRIFTING_PLATES_DATA/work/pictures/) and accept them:

    python3 pipeline/check.py --accept-pictures

Needs Playwright (pip install playwright; playwright install chromium) and the site's npm packages.
Usage: python3 pipeline/pictures.py [--accept]
"""
import functools
import http.server
import io
import subprocess
import sys
import threading

import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from lib import REPO, RESULTS, WORK, write_json  # noqa: E402

KEPT = RESULTS / 'pictures'
SIZE = (1000, 760)                  # the window; the stage takes its place in the wide layout
QUALITY = 90
# A pixel has changed if any channel moved by more than this many levels of 255...
PIXEL_LEVELS = 24
# ...and a view has changed if more than this share of its pixels did, or the average moved by more than this.
CHANGED_SHARE = 0.002
MEAN_LEVELS = 1.0

# name, the link that sets the view, and whether the plates view is on. Twelve views that between them
# use every way the globe draws: today's relief, the maps of each age, the ground before the maps
# begin, the plates view, the fork and a future sketch.
VIEWS = [
    ('today', '', False),
    ('34-ma-australia-leaves-antarctica', '#t=34&v=135,-50', False),
    ('66-ma-the-impact', '#t=66&v=-75,25', False),
    ('90-ma-plates-view', '#t=90&v=-60,25', True),
    ('170-ma-the-atlantic-opens', '#t=170&v=-35,25', False),
    ('250-ma-pangaea', '#t=250&v=-10,5', False),
    ('400-ma', '#t=400&v=-20,-30', False),
    ('540-ma-the-oldest-map', '#t=540&v=60,-40', False),
    ('750-ma-before-the-maps', '#t=750&v=120,10', False),
    ('1000-ma', '#t=1000&v=150,20', False),
    ('25-million-years-ahead-the-fork', '#t=-25&v=-40,20', False),
    ('250-million-years-ahead-aurica', '#t=-250&s=aurica&v=140,0', False),
]

# The picture is of the globe: its buttons and notices are hidden, so a reworded button is not a changed globe.
# Every button on the stage, whatever its class. The list once named them one by one, and two added
# later were not on it: the motion control, which shows here because these pictures are taken as a
# device that asks for less motion, and the way back to today for a phone held on its side.
QUIET = ('.toast, .stage-switch, .stage-controls, .stage button { visibility: hidden !important; } '
         '*, *::before, *::after { transition: none !important; animation: none !important; }')


class Silent(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def serve(folder):
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Silent, directory=str(folder)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server


def as_kept(png):
    """A fresh screenshot, put through the same compression as the kept pictures, as an array."""
    packed = io.BytesIO()
    Image.open(io.BytesIO(png)).convert('RGB').save(packed, 'WEBP', quality=QUALITY, method=6)
    return packed.getvalue(), np.asarray(Image.open(io.BytesIO(packed.getvalue())).convert('RGB'), np.int16)


# The page is usable before everything a view is drawn from has arrived: today's outlines, the mask of
# ice, and, for an age in the past, the maps of that age all follow the first view, and until they do
# the globe shows today's surface carried back. A picture taken then would be of the wrong thing. This
# is true once every layer the age on screen is drawn from is in and has been brought fully in.
LAYERS_IN = """() => {
  const { state, globe } = window.driftingPlates;
  if (!globe.outlines || !globe.paleo?.started) return false;
  if (state.age > 0 && !globe.paleo.loaded.every(Boolean)) return false;
  return globe.uniforms.uMaps.value === globe.mapsWanted && globe.heightsIn === globe.heightsWanted;
}"""


def take(page, base, link, plates):
    page.goto('about:blank')
    page.goto(base + link)
    page.wait_for_function("document.getElementById('app').dataset.state !== 'loading'", timeout=60000)
    if plates:
        page.click('#plates')
    page.add_style_tag(content=QUIET)
    page.wait_for_function(LAYERS_IN, timeout=120000)
    stage = page.locator('#stage')
    last, steady = None, 0
    for _ in range(40):                       # then wait until the stage stops changing: a camera move or a fade may still be running
        page.wait_for_timeout(500)
        shot = stage.screenshot()
        steady = steady + 1 if shot == last else 0
        if steady >= 2:
            return shot
        last = shot
    raise RuntimeError(f'the stage never settled at {link or "today"}')


def compare(accept=False):
    built = subprocess.run(['npm', 'run', 'build'], cwd=REPO / 'site', capture_output=True, text=True)
    if built.returncode:
        return {'ran': False, 'why': 'the site did not build: ' + (built.stderr or built.stdout)[-300:], 'passed': None}
    server = serve(REPO / 'site' / 'dist')
    base = f'http://127.0.0.1:{server.server_address[1]}/'
    fresh = {}
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
            page = browser.new_context(viewport={'width': SIZE[0], 'height': SIZE[1]}, device_scale_factor=1, reduced_motion='reduce').new_page()
            for name, link, plates in VIEWS:
                fresh[name] = as_kept(take(page, base, link, plates))
            browser.close()
    finally:
        server.shutdown()

    KEPT.mkdir(parents=True, exist_ok=True)
    side = WORK / 'pictures'
    rows, changed, first = [], [], []
    for name, (packed, now) in fresh.items():
        kept = KEPT / f'{name}.webp'
        if not kept.exists():
            first.append(name)
            kept.write_bytes(packed)
            rows.append({'view': name, 'kept': 'for the first time'})
            continue
        before = np.asarray(Image.open(kept).convert('RGB'), np.int16)
        if before.shape != now.shape:
            share, mean = 1.0, 255.0
        else:
            apart = np.abs(now - before).max(axis=2)
            share, mean = float((apart > PIXEL_LEVELS).mean()), float(apart.mean())
        same = share <= CHANGED_SHARE and mean <= MEAN_LEVELS
        rows.append({'view': name, 'share_of_pixels_changed': round(share, 5), 'mean_difference_levels': round(mean, 3), 'same': same})
        if not same:
            changed.append(name)
            side.mkdir(parents=True, exist_ok=True)
            (side / f'{name}.new.webp').write_bytes(packed)
            (side / f'{name}.kept.webp').write_bytes(kept.read_bytes())
            if accept:
                kept.write_bytes(packed)
    return {
        'ran': True, 'views': len(VIEWS), 'same': len(VIEWS) - len(changed) - len(first), 'kept_for_the_first_time': first, 'changed': changed,
        'accepted': bool(accept and changed), 'window': list(SIZE),
        'tolerance': {'pixel_levels': PIXEL_LEVELS, 'share_of_pixels': CHANGED_SHARE, 'mean_levels': MEAN_LEVELS},
        'new_pictures_in': str(side) if changed else None, 'rows': rows,
        'passed': not changed or bool(accept),
    }


if __name__ == '__main__':
    result = compare(accept='--accept' in sys.argv[1:])
    write_json(RESULTS / 'pictures.json', result)
    print({k: v for k, v in result.items() if k != 'rows'})
    sys.exit(0 if result['passed'] is not False else 1)
