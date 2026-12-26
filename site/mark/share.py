"""Draws the picture a shared link shows: the site's name and line beside the globe of Pangaea.

Every link to the site carries this one picture (og:image in the three pages). The globe in it is
the site's own, drawn by the built site at 250 million years ago and photographed with everything
around it hidden; the table, the type and the colors are the site's (src/tokens.css).

Writes site/public/share.jpg, 1200 by 630, the size link previews ask for.

Usage: (cd site && npm run build) && python3 site/mark/share.py
Needs the built site, with the data bundle, and Playwright with Chromium.
"""
import base64
import io
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'passes'))
sys.argv.append('--built')
from common import SOFTWARE, build_site, ready, serve  # noqa: E402

FONTS = ROOT / 'site' / 'node_modules' / '@fontsource-variable'
OUT = ROOT / 'site' / 'public' / 'share.jpg'
AGE, FACING = 250, '20,8'                # Pangaea whole, Africa in the middle
GLOBE = 606                              # the side of the square the globe, its pins and its shadow fill, in the picture's pixels
TRIASSIC = '#812b92'                     # the period's color on the timeline (International Chronostratigraphic Chart)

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
  .globe { position: absolute; right: 10px; top: 12px; width: %(globe)dpx; height: %(globe)dpx; }
  .words { position: absolute; left: 72px; top: 112px; width: 520px; }
  h1 { font-family: Display, sans-serif; font-weight: 800; font-size: 92px; line-height: .92; letter-spacing: -3.2px; }
  .line { margin-top: 26px; font-size: 33px; line-height: 1.24; font-weight: 500; color: #2e3437; letter-spacing: -.3px; }
  .when { position: absolute; left: 72px; bottom: 76px; display: flex; align-items: center; gap: 12px; font-size: 22px; font-weight: 600; }
  .when i { width: 18px; height: 18px; background: %(period)s; border: 1.5px solid #1b1d1e; border-radius: 2px; }
</style>
<img class="globe" src="data:image/png;base64,%(picture)s" alt="">
<div class="words"><h1>Drifting Plates</h1><p class="line">How the continents moved, and&nbsp;where they may go next.</p></div>
<p class="when"><i></i>Pangaea, 250 million years ago</p>
"""


def font(family):
    return base64.b64encode((FONTS / family / 'files' / f'{family}-latin-wght-normal.woff2').read_bytes()).decode()


def main():
    from PIL import Image
    from playwright.sync_api import sync_playwright
    build_site()
    server, base, _ = serve()
    with sync_playwright() as p:
        browser = p.chromium.launch(args=SOFTWARE)
        # The globe, twice as fine as it will be shown. A tall narrow window gives the globe the whole stage.
        page = browser.new_context(viewport={'width': GLOBE, 'height': GLOBE + 420}, device_scale_factor=2).new_page()
        page.goto(f'{base}#t={AGE}&v={FACING}')
        ready(page)
        page.wait_for_function("""() => { const { globe } = window.driftingPlates;        // every layer of that age drawn
            return globe.outlines && globe.paleo?.started && globe.paleo.loaded.every(Boolean)
              && globe.uniforms.uMaps.value === globe.mapsWanted && globe.heightsIn === globe.heightsWanted; }""", timeout=120000)
        page.add_style_tag(content=ALONE)
        page.wait_for_timeout(1500)
        picture = page.locator('#stage').screenshot(omit_background=True)
        shot = Image.open(io.BytesIO(picture))
        box = shot.getbbox()                                   # the globe, its pins and its shadow, without the empty margin
        side = max(box[2] - box[0], box[3] - box[1])
        cx, top = (box[0] + box[2]) // 2, box[1]
        square = shot.crop((cx - side // 2, top, cx - side // 2 + side, top + side))
        held = io.BytesIO()
        square.save(held, 'PNG')
        card = browser.new_context(viewport={'width': 1200, 'height': 630}, device_scale_factor=1).new_page()
        card.set_content(CARD % {'display': font('bricolage-grotesque'), 'text': font('instrument-sans'), 'globe': GLOBE,
                                 'period': TRIASSIC, 'picture': base64.b64encode(held.getvalue()).decode()})
        card.evaluate('document.fonts.ready')
        card.wait_for_timeout(300)
        drawn = Image.open(io.BytesIO(card.screenshot())).convert('RGB')
        browser.close()
    server.shutdown()
    drawn.save(OUT, 'JPEG', quality=88, optimize=True, progressive=True)
    print(f'wrote {OUT.relative_to(ROOT)}: {drawn.size[0]} by {drawn.size[1]}, {OUT.stat().st_size / 1000:.0f} kB')


if __name__ == '__main__':
    main()
