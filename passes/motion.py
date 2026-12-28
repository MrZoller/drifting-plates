"""The motion pass: a device that asks for less motion, and the visitor's way to turn motion on.

A device can ask websites for less motion, and the page then cuts where it would have moved. The setting is
often not the visitor's own (a work computer set that way for everyone), so where a device asks, and only
there, a control by the globe turns motion on for the visit. Unit tests hold the words and the wiring. What
they cannot see is whether the globe then moves, so this pass watches a running page:

1. Where the device asks for less motion: the control is there and says so, the globe does not turn by
   itself, and a run with a named end is a cut.
2. Pressed: the control says motion is on, the globe turns again, the same run now takes its time, and the
   page's own styles move again. Pressed once more, with a run under way: that run ends at once, and the
   next is a cut again.
3. Where the device asks for nothing: no control, and the page moves as it always has.
4. The device's setting changed while the page is open: the control comes and goes with it.
5. The choice lasts for the visit and is kept nowhere: nothing in the browser's storage, and a page opened
   again starts from what the device asks.
6. The control takes no room from the page, and sits clear of the other controls, on a phone and a computer.
7. The same cut, run and cut in Firefox and in WebKit, the engine under Safari, where Playwright has them and
   they can draw the globe here. An engine that cannot draw it shows a still picture, and no control.

What it cannot see: a real work computer, whose setting comes from Windows and not from a test's switch.

Usage: python3 passes/motion.py [--built]
Result: passes/results/motion.json
"""
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from common import RESULTS, SOFTWARE, build_site, ready, serve, write_json  # noqa: E402

FIREFOX_PREFS = {'webgl.force-enabled': True, 'webgl.disabled': False, 'gfx.webrender.software': True}       # as in browsers.py

PIN = '#p=29.424,-98.494&c=101&n=San%20Antonio'
COMPUTER, PHONE = {'width': 1280, 'height': 800}, {'width': 390, 'height': 664}
# For `ms` after now: every age and every facing of the globe that a frame showed.
WATCH = """(ms) => new Promise((done) => {
  const dp = window.driftingPlates, ages = new Set(), lons = new Set(), t0 = performance.now();
  const tick = () => {
    ages.add(Math.round(dp.state.age * 10) / 10);
    lons.add(Math.round(dp.globe.view.lon * 100) / 100);
    if (performance.now() - t0 > ms) return done({ ages: ages.size, facings: lons.size, age: Math.round(dp.state.age * 10) / 10, playing: Boolean(dp.state.playing) });
    requestAnimationFrame(tick);
  };
  tick();
})"""
CONTROL = """() => { const b = document.getElementById('motion'), shown = !b.hidden && getComputedStyle(b).display !== 'none';
  const why = document.getElementById('motion-why'), r = b.getBoundingClientRect();
  return { shown, says: shown ? document.getElementById('motion-name').textContent + (getComputedStyle(why).display === 'none' ? '' : why.textContent) : null,
    pressed: b.getAttribute('aria-pressed'), told: b.title, html: document.documentElement.classList.contains('motion-on'),
    box: shown ? [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)] : null }; }"""
# how long the period's note takes to fade: one of the page's own styles that the device's setting stops
FADE = "getComputedStyle(document.querySelector('.period-note > *')).transitionDuration"
FRAMES = "new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done, 200))))"
KEPT = "({ local: window.localStorage.length, session: window.sessionStorage.length, cookies: document.cookie })"
# every other control a finger or pointer could mean, and how far the nearest is from the motion control
NEAREST = """() => { const m = document.getElementById('motion').getBoundingClientRect(); let nearest = null;
  for (const e of document.querySelectorAll('button, a, input')) {
    if (e.id === 'motion') continue;
    const r = e.getBoundingClientRect();
    if (!r.width || !r.height || getComputedStyle(e).visibility === 'hidden') continue;
    const dx = Math.max(0, r.left - m.right, m.left - r.right), dy = Math.max(0, r.top - m.bottom, m.top - r.bottom), gap = Math.round(Math.hypot(dx, dy));
    if (!nearest || gap < nearest.gap) nearest = { gap, what: e.id || e.textContent.trim().slice(0, 24) };
  }
  const stage = document.getElementById('stage').getBoundingClientRect();
  return { nearest, tall: Math.round(m.height), in_the_stage: m.top >= stage.top - 1 && m.right <= stage.right + 1,
    stage: Math.round(stage.height), page: document.documentElement.scrollHeight }; }"""


def opened(browser, base, link, screen=COMPUTER, less=True, errors=None):
    ctx = browser.new_context(viewport=screen, device_scale_factor=1, has_touch=screen is PHONE, is_mobile=screen is PHONE,
                              reduced_motion='reduce' if less else 'no-preference')
    page = ctx.new_page()
    if errors is not None:
        page.on('pageerror', lambda e: errors.append(str(e)[:200]))
    page.goto(base + link)
    ready(page)
    page.wait_for_timeout(1200)
    return ctx, page


def asked(browser, base, errors):
    """Checks 1, 2 and 5 on one page each: the globe by itself, and a pinned place sent into the past."""
    out = {}
    # the globe by itself: still, then turning, then still
    ctx, page = opened(browser, base, '', errors=errors)
    out['control'] = page.evaluate(CONTROL)
    out['by itself, as the device asks'] = page.evaluate(WATCH, 1200)
    page.click('#motion')
    out['control, pressed'] = page.evaluate(CONTROL)
    out['by itself, motion on'] = page.evaluate(WATCH, 1200)
    out['fade, motion on'] = page.evaluate(FADE)
    out['kept in the browser'] = page.evaluate(KEPT)
    page.click('#motion')
    out['control, pressed again'] = page.evaluate(CONTROL)
    out['fade, as the device asks'] = page.evaluate(FADE)
    out['by itself, off again'] = page.evaluate(WATCH, 1200)
    page.click('#motion')
    page.reload()
    ready(page)
    page.wait_for_timeout(800)
    out['control, after the page is opened again'] = page.evaluate(CONTROL)
    ctx.close()
    # a run with a named end: a cut, then a run, then a cut
    ctx, page = opened(browser, base, PIN, errors=errors)
    page.click('#go-back')
    out['a run, as the device asks'] = page.evaluate(WATCH, 700)
    page.click('#motion')
    page.click('#go-today')
    out['a run, motion on'] = page.evaluate(WATCH, 700)
    page.click('#motion')                 # off, with that run still under way: it must end there and then
    out['that run, once motion is turned off'] = page.evaluate(WATCH, 500)
    page.click('#go-back')
    out['a run, off again'] = page.evaluate(WATCH, 700)
    ctx.close()
    c, p, again, opened_again = out['control'], out['control, pressed'], out['control, pressed again'], out['control, after the page is opened again']
    cut = lambda w: w['ages'] == 1 and not w['playing'] and w['age'] > 50          # there at once, and stopped  # noqa: E731
    out['passed'] = bool(
        c['shown'] and c['says'] == 'Motion: off, as your device asks' and c['pressed'] == 'false' and 'less motion' in c['told'] and not c['html']
        and out['by itself, as the device asks']['facings'] == 1
        and p['shown'] and p['says'] == 'Motion: on' and p['pressed'] == 'true' and p['html']
        and out['by itself, motion on']['facings'] >= 5 and out['fade, motion on'] != '0s' and out['fade, as the device asks'] == '0s'
        and again['says'] == 'Motion: off, as your device asks' and again['pressed'] == 'false' and not again['html']
        and out['by itself, off again']['facings'] == 1
        and out['kept in the browser'] == {'local': 0, 'session': 0, 'cookies': ''}
        and opened_again['says'] == 'Motion: off, as your device asks' and not opened_again['html']
        and cut(out['a run, as the device asks']) and cut(out['a run, off again'])
        and out['a run, motion on']['ages'] >= 5 and out['a run, motion on']['playing']
        and out['that run, once motion is turned off'] == {'ages': 1, 'facings': out['that run, once motion is turned off']['facings'], 'age': 0, 'playing': False})
    return out


def not_asked(browser, base, errors):
    """Check 3: a device that asks for nothing sees no control, and everything moves."""
    out = {}
    ctx, page = opened(browser, base, '', less=False, errors=errors)
    out['control'] = page.evaluate(CONTROL)
    out['by itself'] = page.evaluate(WATCH, 1200)
    out['fade'] = page.evaluate(FADE)
    ctx.close()
    ctx, page = opened(browser, base, PIN, less=False, errors=errors)
    page.click('#go-back')
    out['a run'] = page.evaluate(WATCH, 700)
    ctx.close()
    out['passed'] = bool(not out['control']['shown'] and not out['control']['html'] and out['by itself']['facings'] >= 5 and out['fade'] != '0s'
                         and out['a run']['ages'] >= 5 and out['a run']['playing'])
    return out


def changed(browser, base, errors):
    """Check 4: the device's setting changes while the page is open."""
    out = {}
    ctx, page = opened(browser, base, '', less=False, errors=errors)
    out['before'] = page.evaluate(CONTROL)['shown']
    # A browser tells a page of the change when it next draws. The globe stops turning the moment the device asks,
    # so nothing here would make it draw: FRAMES asks for two, as any movement of a pointer over a real page does.
    page.emulate_media(reduced_motion='reduce')
    page.evaluate(FRAMES)
    out['the device now asks for less'] = page.evaluate(CONTROL)
    out['by itself'] = page.evaluate(WATCH, 1000)
    page.emulate_media(reduced_motion='no-preference')
    page.evaluate(FRAMES)
    out['and no longer asks'] = page.evaluate(CONTROL)['shown']
    out['by itself, after'] = page.evaluate(WATCH, 1000)
    ctx.close()
    out['passed'] = bool(not out['before'] and out['the device now asks for less']['shown'] and out['the device now asks for less']['pressed'] == 'false'
                         and out['by itself']['facings'] == 1 and not out['and no longer asks'] and out['by itself, after']['facings'] >= 5)
    return out


def room(browser, base, errors):
    """Check 6: the control costs the page nothing and crowds no other control."""
    out = {}
    for name, screen, link in (('phone', PHONE, ''), ('phone, a place pinned in the past', PHONE, '#t=90&' + PIN[1:]), ('computer', COMPUTER, ''), ('phone on its side', {'width': 844, 'height': 390}, '')):
        ctx, page = opened(browser, base, link, screen=screen, errors=errors)
        with_it = page.evaluate(NEAREST)
        said = page.evaluate(CONTROL)['says']
        ctx.close()
        ctx, page = opened(browser, base, link, screen=screen, less=False, errors=errors)
        without = page.evaluate("({ stage: Math.round(document.getElementById('stage').getBoundingClientRect().height), page: document.documentElement.scrollHeight })")
        ctx.close()
        row = {'says': said, **with_it, 'stage without it': without['stage'], 'page without it': without['page']}
        row['passed'] = bool(with_it['tall'] >= 24 and with_it['in_the_stage'] and with_it['nearest']['gap'] >= 8
                             and with_it['stage'] == without['stage'] and with_it['page'] == without['page']
                             and said == ('Motion: off, as your device asks' if screen is COMPUTER else 'Motion: off'))
        out[name] = row
    out['passed'] = all(r['passed'] for r in out.values())
    return out


def engines(p, base, errors):
    """Check 7: the other two engines, as far as each can be run here."""
    out = {}
    for name, launch in (('Firefox', lambda: p.firefox.launch(firefox_user_prefs=FIREFOX_PREFS)), ('WebKit', lambda: p.webkit.launch())):
        try:
            browser = launch()
        except Exception as err:             # the engine is not installed here: playwright install firefox webkit
            out[name] = {'ran': False, 'why': str(err).splitlines()[0][:120], 'passed': True}
            continue
        row = {'ran': True, 'version': browser.version}
        ctx, page = opened(browser, base, PIN, errors=errors)
        row['state'] = page.evaluate("document.getElementById('app').dataset.state")
        row['control'] = page.evaluate(CONTROL)
        if row['state'] == 'ready':
            page.click('#go-back')
            row['a run, as the device asks'] = page.evaluate(WATCH, 700)
            page.click('#motion')
            row['control, pressed'] = page.evaluate(CONTROL)
            page.click('#go-today')
            row['a run, motion on'] = page.evaluate(WATCH, 700)
            row['passed'] = bool(row['control']['says'] == 'Motion: off, as your device asks' and row['a run, as the device asks']['ages'] == 1
                                 and row['control, pressed']['says'] == 'Motion: on' and row['control, pressed']['html'] and row['a run, motion on']['ages'] >= 3)
        else:                                # no globe in this engine on this machine: a still picture, and nothing to turn on
            row['passed'] = not row['control']['shown']
        ctx.close()
        browser.close()
        out[name] = row
    out['passed'] = all(r['passed'] for r in out.values())
    return out


def main():
    build_site()
    server, base, _ = serve()
    errors = []
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(args=SOFTWARE)
            checks = {
                'where the device asks for less motion': asked(browser, base, errors),
                'where it asks for nothing': not_asked(browser, base, errors),
                'when the setting changes with the page open': changed(browser, base, errors),
                'the room the control takes': room(browser, base, errors),
            }
            browser.close()
            checks['in the other engines'] = engines(p, base, errors)
    finally:
        server.shutdown()
    result = {'checks': checks, 'page_errors': errors, 'passed': all(c['passed'] for c in checks.values()) and not errors}
    write_json(RESULTS / 'motion.json', result)
    for name, check in checks.items():
        print(f"{name}: " + ('passed' if check['passed'] else 'MISSED'))
    a = checks['where the device asks for less motion']
    print(f"  as the device asks: the globe by itself showed {a['by itself, as the device asks']['facings']} facing, and a run showed {a['a run, as the device asks']['ages']} age")
    print(f"  motion on: the globe by itself showed {a['by itself, motion on']['facings']} facings, and a run showed {a['a run, motion on']['ages']} ages")
    for name, row in checks['the room the control takes'].items():
        if isinstance(row, dict):
            print(f"  {name}: \"{row['says']}\", {row['tall']} px tall, {row['nearest']['gap']} px from the nearest control ({row['nearest']['what']})")
    for name, row in checks['in the other engines'].items():
        if isinstance(row, dict):
            print(f"  {name}: " + ('not installed here' if not row['ran'] else 'cannot draw the globe here: a still picture, and no control' if row['state'] != 'ready'
                                    else f"cut ({row['a run, as the device asks']['ages']} age), then a run ({row['a run, motion on']['ages']} ages) with motion on"))
    if errors:
        print('page errors:', errors[:3])
    print('motion pass: ' + ('passed' if result['passed'] else 'MISSED'))
    return result


if __name__ == '__main__':
    sys.exit(0 if main()['passed'] else 1)
