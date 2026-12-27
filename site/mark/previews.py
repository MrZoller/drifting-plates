"""Makes the pictures that links copied from Share show, and the table that picks one for a place.

A link copied from Share carries its place and time where the host can read them, and the host
answers with a picture of about that time (site/host/preview.js). The host cannot draw a globe, so
the pictures are made here, ahead of time: the site's own link picture (mark/share.py), with the
globe of each time in place of Pangaea, seen from four sides.

- Back from today: every 20 million years to a billion, 51 times.
- Ahead of today: every 25 million years in each of the four scenarios, as far as each runs, 36 times.
- Four sides each, a quarter turn apart: 348 pictures.

Each globe is the built site's own, opened by the same kind of link a visitor would use and
photographed with everything around it hidden. A picture carries no place and no time in words:
the globe is of a time up to 10 million years from the link's own, so the link's title says the
time and the picture does not. A picture of a time ahead says it is a scenario and not a forecast.

Also runs mark/sides.mjs, which works out which side of the globe each part of today's Earth was
on at each of those times, and writes both into site/host/previews.js. The pictures go in
site/public/previews/<name>/, where the name is made from the pictures themselves, so a browser or
an app may keep one for good.

Usage: (cd site && npm run build) && python3 site/mark/previews.py
       --only past-240-2,aurica-250-0 --keep DIR    a few pictures, left in DIR, for a look
       --part 1/2 --keep DIR                        half of them, to run two at once
       --assemble DIR                               gather what --part made, and write the table
       --site DIR                                   photograph a copy of the built site, so that site/dist is free to rebuild
Needs the built site, with the data bundle, Node, and Playwright with Chromium. About 25 minutes.
"""
import base64
import hashlib
import io
import json
import pathlib
import shutil
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'passes'))
sys.argv.append('--built')
from common import SOFTWARE, ready, serve  # noqa: E402

FONTS = ROOT / 'site' / 'node_modules' / '@fontsource-variable'
PUBLIC = ROOT / 'site' / 'public' / 'previews'
TABLE = ROOT / 'site' / 'host' / 'previews.js'
PAST = list(range(0, 1001, 20))
AHEAD = {'novopangaea': 200, 'pangaea-ultima': 250, 'aurica': 250, 'amasia': 200}      # how far each scenario runs (src/scenarios.js)
AHEAD_STEP = 25
FACINGS = [-160, -70, 20, 110]           # the middle of each side: the Pacific, the Americas, Africa and Europe, Asia and Australia
TILT = 8                                 # as the site's one picture has it
OPENS_ON = -95                           # where the site's globe faces when it opens (src/globe/renderer.js)
GRID = 5
SITE = None                              # a copy of the built site to photograph, if not site/dist (--site DIR)
GLOBE = 606                              # the side of the square the globe, its pins and its shadow fill, in the picture's pixels
NOT_A_FORECAST = 'One of four published scenarios, not a forecast.'        # src/scenarios.js, word for word
CAVEAT = NOT_A_FORECAST.replace(', ', ',<br>')                              # on two lines, broken at its comma

# Everything but the globe, its axis pins and its shadow is hidden, and nothing is left behind it.
ALONE = """
  html, body, #app, .stage { background: transparent !important; }
  #app > :not(.stage), .stage > :not(#shadow):not(#globe):not(#overlay) { visibility: hidden !important; }
"""

CARD = """<!doctype html><meta charset="utf-8"><style>
  @font-face { font-family: Display; src: url('data:font/woff2;base64,%(display)s') format('woff2'); font-weight: 200 800; }
  @font-face { font-family: Text; src: url('data:font/woff2;base64,%(text)s') format('woff2'); font-weight: 400 700; }
  * { box-sizing: border-box; margin: 0; }
  body { width: 1200px; height: 630px; overflow: hidden; position: relative; color: #1b1d1e; font-family: Text, sans-serif;
         background: linear-gradient(#dde2e3 0 71%%, #cad0d1 71%% 100%%); }      /* the table, and its front edge */
  .words { position: absolute; left: 72px; top: 112px; width: 520px; }
  h1 { font-family: Display, sans-serif; font-weight: 800; font-size: 92px; line-height: .92; letter-spacing: -3.2px; }
  .line { margin-top: 26px; font-size: 33px; line-height: 1.24; font-weight: 500; color: #2e3437; letter-spacing: -.3px; }
  .ahead { position: absolute; left: 72px; bottom: 62px; width: 520px; font-size: 27px; line-height: 1.26; font-weight: 600; letter-spacing: -.2px; }
</style>
<div class="words"><h1>Drifting Plates</h1><p class="line">How the continents moved, and&nbsp;where they may go next.</p></div>
%(ahead)s
"""


def wanted():
    """Every picture: its name, and the link that shows its globe."""
    out = []
    for age in PAST:
        for side, lon in enumerate(FACINGS):
            out.append((f'past-{age}-{side}', (f't={age}&' if age else '') + f'v={lon},{TILT}', False))
    for key, ends in AHEAD.items():
        for ahead in range(AHEAD_STEP, ends + 1, AHEAD_STEP):
            for side, lon in enumerate(FACINGS):
                out.append((f'{key}-{ahead}-{side}', f't=-{ahead}&s={key}&v={lon},{TILT}', True))
    return out


def font(family):
    return base64.b64encode((FONTS / family / 'files' / f'{family}-latin-wght-normal.woff2').read_bytes()).decode()


# Every layer of the time on screen is drawn: the outlines, and back from today the maps of that age.
DRAWN = """([past, key]) => { const { globe, state } = window.driftingPlates;
  if (!globe.outlines || state.playing || state.age !== state.target) return false;
  if (key && state.scenario !== key) return false;
  if (!past) return true;
  return Boolean(globe.paleo?.started) && globe.paleo.loaded.every(Boolean) && globe.uniforms.uMaps.value === globe.mapsWanted && globe.heightsIn === globe.heightsWanted; }"""


def make(names, keep):
    from PIL import Image
    from playwright.sync_api import sync_playwright
    keep.mkdir(parents=True, exist_ok=True)
    todo = [w for w in wanted() if w[0] in names and not (keep / f'{w[0]}.jpg').exists()]
    if not todo:
        return
    server, base, _ = serve(*([pathlib.Path(SITE)] if SITE else []))
    with sync_playwright() as p:
        browser = p.chromium.launch(args=SOFTWARE)
        fonts = {'display': font('bricolage-grotesque'), 'text': font('instrument-sans')}
        card = browser.new_context(viewport={'width': 1200, 'height': 630}, device_scale_factor=1).new_page()
        frames = {}
        for ahead in (False, True):
            card.set_content(CARD % {**fonts, 'ahead': f'<p class="ahead">{CAVEAT}</p>' if ahead else ''})
            card.evaluate('document.fonts.ready')
            card.wait_for_timeout(300)
            frames[ahead] = Image.open(io.BytesIO(card.screenshot())).convert('RGB')
        # The globe, twice as fine as it will be shown. A tall narrow window gives the globe the whole stage.
        context = browser.new_context(viewport={'width': GLOBE, 'height': GLOBE + 420}, device_scale_factor=2, reduced_motion='reduce')
        for n, (name, link, ahead) in enumerate(todo):
            page = context.new_page()
            page.goto(f'{base}#{link}')
            ready(page)
            page.wait_for_function(DRAWN, arg=[not ahead and 't=' in link, link.split('s=')[1].split('&')[0] if ahead else None], timeout=120000)
            page.add_style_tag(content=ALONE)
            shot, same = None, 0
            for _ in range(40):                                # the same picture three times running: nothing more is arriving
                page.wait_for_timeout(450)
                again = page.locator('#stage').screenshot(omit_background=True)
                same = same + 1 if again == shot else 0
                shot = again
                if same >= 2:
                    break
            else:
                raise SystemExit(f'{name}: the globe never came to rest')
            page.close()
            # The globe sits in the middle of its stage and is as wide as the stage's shorter side allows, whatever
            # the words above it have done to the stage's height. The square in the middle of the stage is the globe,
            # its axis pins and its shadow, and scaled to one size every picture's globe is the same size.
            picture = Image.open(io.BytesIO(shot))
            side = min(picture.size)
            left, top = (picture.size[0] - side) // 2, (picture.size[1] - side) // 2
            globe = picture.crop((left, top, left + side, top + side)).resize((GLOBE, GLOBE), Image.LANCZOS)
            drawn = frames[ahead].copy()
            drawn.paste(globe, (1200 - 10 - GLOBE, 12), globe)
            drawn.save(keep / f'{name}.jpg', 'JPEG', quality=76, optimize=True, progressive=True)
            if n % 10 == 0:
                print(f'{n + 1} of {len(todo)}: {name}', flush=True)
        browser.close()
    server.shutdown()


def assemble(keep):
    names = [w[0] for w in wanted()]
    lost = [n for n in names if not (keep / f'{n}.jpg').exists()]
    if lost:
        raise SystemExit(f'{len(lost)} pictures are not made yet: {", ".join(lost[:5])}')
    mark = hashlib.sha256()
    for n in names:
        mark.update(n.encode())
        mark.update((keep / f'{n}.jpg').read_bytes())
    folder = mark.hexdigest()[:12]
    if PUBLIC.exists():
        shutil.rmtree(PUBLIC)
    (PUBLIC / folder).mkdir(parents=True)
    for n in names:
        shutil.copyfile(keep / f'{n}.jpg', PUBLIC / folder / f'{n}.jpg')
    ask = {'grid': GRID, 'facings': FACINGS, 'past': PAST, 'open': OPENS_ON,
           'ahead': {key: list(range(AHEAD_STEP, ends + 1, AHEAD_STEP)) for key, ends in AHEAD.items()}}
    table = json.loads(subprocess.run(['node', str(ROOT / 'site' / 'mark' / 'sides.mjs'), json.dumps(ask)], check=True, capture_output=True, text=True).stdout)
    table = {'dir': f'previews/{folder}/', 'tilt': TILT, **table}
    lines = ['// Made by mark/previews.py with the pictures in public/previews/. Not written by hand.',
             '//',
             '// dir: where the pictures are. facings: the longitude in the middle of each side. past and ahead: the',
             '// times a picture was made for, in millions of years; for each, a line of `sides` with one mark per',
             f'// cell of today\'s globe ({GRID} degrees on a side, from the north-west corner, row by row), saying which side that',
             '// ground was on then, or "-" where it did not exist or no block carries it; and in `homes` the side',
             '// most of the ground was on, which a link that names no place and no view is shown from.',
             f'export default {json.dumps(table, indent=1)};', '']
    TABLE.write_text('\n'.join(lines))
    size = sum((PUBLIC / folder / f'{n}.jpg').stat().st_size for n in names)
    print(f'{len(names)} pictures in site/public/previews/{folder}/, {size / 1e6:.1f} MB; wrote {TABLE.relative_to(ROOT)}, {TABLE.stat().st_size / 1000:.0f} kB')


def main():
    global SITE
    args = sys.argv[1:]
    value = lambda flag: args[args.index(flag) + 1] if flag in args else None
    SITE = value('--site')
    names = [w[0] for w in wanted()]
    if value('--assemble'):
        return assemble(pathlib.Path(value('--assemble')))
    keep = pathlib.Path(value('--keep') or '/tmp/previews')
    if value('--only'):
        return make(set(value('--only').split(',')), keep)
    if value('--part'):
        i, n = map(int, value('--part').split('/'))
        return make(set(names[i - 1::n]), keep)
    make(set(names), keep)
    assemble(keep)


if __name__ == '__main__':
    main()
