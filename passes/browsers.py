"""The browser pass: the same short visit in each browser engine that can be run here.

The spec asks for the current and previous major versions of Safari, Chrome, Firefox and Edge. Chrome
and Edge share Chromium, which every other pass uses. This one runs Playwright's builds of Firefox and
WebKit, the engine under Safari, through one visit: the page loads and unpacks its data, a place is
found by typing, time is moved by a link, a story takes two steps, the Sources sheet opens, a postcard
is drawn, the plates view colors the sea floor by its age, and both reading pages fill in. Nothing may
throw an error on the way.

A machine without a graphics chip may not give an engine WebGL 2. The page then shows a still picture
and says why, which is itself checked; the globe in that engine is left for a real device.

These are Playwright's builds, not the browsers people install: close, not the same. Safari on an
iPhone and Firefox on Android are not covered at all.

Usage: python3 passes/browsers.py [--built]
"""
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from common import RESULTS, build_site, ready, serve, write_json  # noqa: E402

FIREFOX_PREFS = {'webgl.force-enabled': True, 'webgl.disabled': False, 'gfx.webrender.software': True}


def visit(browser, base, name):
    ctx = browser.new_context(viewport={'width': 1280, 'height': 800})
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)[:200]))
    page.on('console', lambda m: errors.append(m.text[:200]) if m.type == 'error' else None)
    out = {'engine': name, 'version': browser.version}
    page.goto(base)
    ready(page)
    page.wait_for_timeout(1500)
    out['webgl2'] = page.evaluate("!!document.createElement('canvas').getContext('webgl2')")
    out['state'] = page.evaluate("document.getElementById('app').dataset.state")
    if out['state'] == 'ready':
        page.fill('#place', 'San Antonio')
        page.wait_for_timeout(1500)
        page.keyboard.press('Enter')
        page.wait_for_timeout(2500)
        out['pin'] = page.evaluate('window.driftingPlates.state.pin && window.driftingPlates.state.pin.name')
        out['readout_once_pinned'] = page.inner_text('#readout-main')[:90]
        page.goto('about:blank')
        page.goto(base + '#t=90&p=29.424,-98.494&c=101&n=San%20Antonio')
        ready(page)
        page.wait_for_timeout(4000)
        out['readout_90'] = page.inner_text('#pinned')[:160].replace('\n', ' ')
        out['ancient_maps_loaded'] = page.evaluate("performance.getEntriesByType('resource').some((r) => /paleo-\\d\\.webp/.test(r.name))")
        out['sea_history_unpacked'] = 'sea' in out['readout_90'].lower() or 'land' in out['readout_90'].lower()
        page.goto('about:blank')
        page.goto(base)
        ready(page)
        page.wait_for_timeout(1200)
        page.click('#story-offer')
        page.wait_for_timeout(400)
        page.click('.story-row >> nth=0')
        page.wait_for_timeout(5500)
        page.click('#story-next')
        page.wait_for_timeout(5500)
        out['story'] = {'step': page.inner_text('#story-count'), 'age': page.evaluate('window.driftingPlates.state.age')}
        page.click('#story-leave')
        page.click('#open-sources')
        page.wait_for_timeout(500)
        out['sources_listed'] = page.locator('#source-list .source').count()
        out['limits_listed'] = page.locator('#limits li').count()
        page.click('#close-sources')
        # a postcard: the engine has to hand its own picture of the globe to a canvas, set type on it, and make a file of it
        page.goto('about:blank')
        page.goto(base + '#t=90&p=29.424,-98.494&c=101&n=San%20Antonio')
        ready(page)
        page.wait_for_timeout(3000)
        page.click('#share')
        for _ in range(80):
            # shown, and read by the engine: its size is nothing until the picture has been decoded, which WebKit can do a moment after showing it
            if page.evaluate("(() => { const i = document.getElementById('postcard'); return !i.hidden && i.naturalWidth > 0; })()"):
                break
            page.wait_for_timeout(250)
        out['postcard'] = page.evaluate("""() => { const c = window.driftingPlates.postcard, i = document.getElementById('postcard');
          return { drawn: !i.hidden, wide: i.naturalWidth, tall: i.naturalHeight, fits: c.fits, file: c.file && c.file.name, bytes: c.file && c.file.size, spaced: 'letterSpacing' in document.createElement('canvas').getContext('2d') }; }""")
        page.click('#close-share')
        # the sea floor by its age: the engine has to fetch a picture whose bytes are ages and hand it to the globe as it is stored
        page.goto('about:blank')
        page.goto(base + '#t=60')
        ready(page)
        page.wait_for_timeout(1500)
        page.click('#plates')
        page.wait_for_function("document.getElementById('plates').getAttribute('aria-busy') === null && !document.getElementById('plates-legend').hidden", timeout=30000)
        page.click('#floor-age')
        for _ in range(80):
            if page.evaluate("!document.getElementById('floor-key').hidden"):
                break
            page.wait_for_timeout(250)
        page.wait_for_timeout(2500)
        out['sea_floor_age'] = page.evaluate("""() => { const u = window.driftingPlates.globe.uniforms, picture = u.uFloorAge.value && u.uFloorAge.value.image;
          return { key: !document.getElementById('floor-key').hidden, colored: u.uFloor.value, picture: picture ? [picture.width, picture.height] : null, step: u.uFloorStep.value }; }""")
        # and the age under a pin: the engine has to read one pixel of that picture back as it is stored, through a canvas of its own
        page.goto('about:blank')
        page.goto(base + '#p=-12.38,-22.88&n=A%20spot')
        ready(page)
        page.wait_for_timeout(1500)
        page.click('#plates')
        page.wait_for_function("document.getElementById('plates').getAttribute('aria-busy') === null && !document.getElementById('plates-legend').hidden", timeout=30000)
        page.click('#floor-age')
        for _ in range(80):
            if page.evaluate("!document.getElementById('floor-key').hidden"):
                break
            page.wait_for_timeout(250)
        page.wait_for_timeout(1500)
        out['age_under_a_pin'] = page.evaluate("document.getElementById('readout-note').textContent")
        out['globe_passed'] = (bool(out['pin']) and out['ancient_maps_loaded'] and out['sea_history_unpacked'] and out['story']['age'] == 200 and out['sources_listed'] >= 8
                               and out['postcard']['drawn'] and out['postcard']['wide'] == 2400 and out['postcard']['fits'] is True and (out['postcard']['bytes'] or 0) > 60_000
                               and out['sea_floor_age'] == {'key': True, 'colored': 1, 'picture': [2048, 1024], 'step': 1.4}
                               and out['age_under_a_pin'] == 'The sea floor under it is about 48 million years old.')
    else:
        out['fallback'] = {'words': page.inner_text('#pick')[:70].replace('\n', ' '), 'still_picture': page.evaluate("Boolean(document.querySelector('#stage img')?.naturalWidth)")}
        out['globe_passed'] = None
    page.goto(base + 'methods.html#versions-head')
    page.wait_for_load_state('networkidle')
    page.wait_for_timeout(800)
    out['methods'] = {'limits': page.locator('#limits li').count(), 'layers': page.locator('#layers .layer').count(), 'versions': page.locator('#versions tbody tr').count(),
                      'landed_on_its_section': page.evaluate("Math.abs(document.getElementById('versions-head').getBoundingClientRect().top) < 40"),
                      'sideways': page.evaluate('document.documentElement.scrollWidth - innerWidth')}
    page.goto(base + 'about.html')
    page.wait_for_load_state('networkidle')
    out['about'] = {'heading': page.inner_text('h1'), 'face': page.evaluate("getComputedStyle(document.querySelector('h1')).fontFamily.split(',')[0]")}
    out['errors'] = errors[:8]
    out['pages_passed'] = out['methods']['limits'] > 20 and out['methods']['layers'] >= 8 and out['methods']['versions'] >= 4 and out['methods']['landed_on_its_section'] and out['methods']['sideways'] <= 0 and out['about']['heading'] == 'About'
    out['passed'] = out['pages_passed'] and out['globe_passed'] is not False and not errors and (out['state'] == 'ready' or out['fallback']['still_picture'])
    ctx.close()
    return out


def main():
    build_site()
    server, base, _ = serve()
    rows = []
    try:
        with sync_playwright() as p:
            for name, launch in (('Firefox', lambda: p.firefox.launch(firefox_user_prefs=FIREFOX_PREFS)), ('WebKit', lambda: p.webkit.launch())):
                try:
                    browser = launch()
                except Exception as err:             # the engine is not installed here: playwright install firefox webkit
                    rows.append({'engine': name, 'ran': False, 'why': str(err).split('\n')[0][:160], 'passed': None})
                    print(f'{name}: not run ({rows[-1]["why"]})')
                    continue
                row = visit(browser, base, name)
                browser.close()
                rows.append({'ran': True, **row})
                print(f"{name} {row['version']}: " + ('the globe draws; ' if row['state'] == 'ready' else 'no WebGL 2 here, so the still picture and the reason show; ')
                      + ('the visit passed' if row['passed'] else f'MISSED: {row}'))
    finally:
        server.shutdown()
    ran = [r for r in rows if r.get('ran')]
    result = {'engines': rows, 'passed': bool(ran) and all(r['passed'] for r in ran)}
    write_json(RESULTS / 'browsers.json', result)
    return result


if __name__ == '__main__':
    sys.exit(0 if main()['passed'] else 1)
