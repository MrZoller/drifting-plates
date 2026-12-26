"""The tap pass: what a tap on the globe does when the place list is slow.

The list of place names is fetched at the first touch of the page, so the first tap can come before
it is in. The tap waits up to 0.9 seconds for it, and names its pin by coordinates if it is slower.
This pass holds the list back by a set time and checks that only the name ever waits:

1. With time running, the pin lands on the ground that was under the tap when it was made, the same
   ground the same tap finds with time standing still at that age. In 0.9 seconds of play about a
   hundred million years go by, so ground looked up after the wait would be other ground.
2. Of two taps made while the list is slow, the later one is the pin.
3. A pin named late is only renamed. Time set running in between keeps running, and the globe keeps
   following the pin.
4. The same holds ahead of today, where a tap lands on a block of a scenario.

Unit tests cannot reach any of this: it is all in the order things happen in a running page.

Usage: python3 passes/taps.py [--built]
"""
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from common import RESULTS, SOFTWARE, build_site, ready, serve, write_json  # noqa: E402

SCREEN = {'width': 1280, 'height': 800}
WAIT_S = 0.9                      # how long a tap waits for the list: placesSoon in site/src/main.js
DELAYS = (0, 700, 3000)           # the list on time, late but inside the wait, and later than the wait
CLOSE = 0.3                       # degrees: the same ground, allowing for the frame the tap fell in

# Holds back the place list, notes the age at a tap once armed, and the age at which a pin first shows.
LATE = """(() => {
  const late = %d, real = window.fetch.bind(window);
  if (late) window.fetch = (u, o) => (/places-1/.test(String(u)) ? new Promise((r) => setTimeout(r, late)).then(() => real(u, o)) : real(u, o));
  addEventListener('pointerup', () => { if (window.__armed && window.__tap === undefined) window.__tap = window.driftingPlates.state.age; }, true);
  setInterval(() => { const d = window.driftingPlates; if (d && d.state.pin && window.__landed === undefined) window.__landed = d.state.age; }, 10);
})();"""
STATE = """(() => { const s = window.driftingPlates.state; return { age: s.age, playing: Boolean(s.playing), follow: Boolean(s.follow),
  name: s.pin ? s.pin.name : null, at: s.pin ? [s.pin.lon, s.pin.lat] : null, shown: document.getElementById('pin-name').textContent,
  tap: window.__tap, landed: window.__landed }; })()"""


def opened(browser, base, link, delay=0):
    ctx = browser.new_context(viewport=SCREEN)
    page = ctx.new_page()
    page.errors = []
    page.on('pageerror', lambda e: page.errors.append(str(e)[:200]))
    page.on('console', lambda m: page.errors.append(m.text[:200]) if m.type == 'error' else None)
    page.add_init_script(LATE % delay)
    page.goto(base + link)
    ready(page)
    page.wait_for_timeout(2500)          # every layer of the age in, and nothing yet touched
    box = page.locator('#stage').bounding_box()
    return ctx, page, (box['x'] + box['width'] / 2, box['y'] + box['height'] / 2)


def apart(a, b):
    return None if not a or not b else round(max(abs((a[0] - b[0] + 180) % 360 - 180), abs(a[1] - b[1])), 2)


def place(s):
    return None if not s['at'] else [round(s['at'][0], 2), round(s['at'][1], 2)]


def standing(browser, base, link, dx=0):
    """Where a tap lands with time standing still and the list on time: the reference."""
    ctx, page, (x, y) = opened(browser, base, link)
    page.mouse.click(x + dx, y)
    page.wait_for_timeout(1500)
    s = page.evaluate(STATE)
    ctx.close()
    return s


def running(browser, base, errors):
    rows = []
    for delay in DELAYS:
        ctx, page, (x, y) = opened(browser, base, '#t=40&v=20,0', delay)
        page.click('#play-past')
        page.wait_for_timeout(250)
        page.evaluate('window.__armed = true')
        page.mouse.click(x, y)
        page.wait_for_timeout(4500)
        got = page.evaluate(STATE)
        errors += page.errors
        ctx.close()
        still = standing(browser, base, '#t=%.3f&v=20,0' % got['tap']) if got['tap'] is not None else {'at': None}
        off = apart(got['at'], still['at'])
        rows.append({'list late by, ms': delay, 'tapped at, Ma': round(got['tap'], 1) if got['tap'] is not None else None,
                     'pin landed at, Ma': round(got['landed'], 1) if got['landed'] is not None else None,
                     'pin': place(got), 'the same tap with time standing still': place(still), 'apart, degrees': off,
                     'passed': off is not None and off <= CLOSE})
    # the check means something only if time really moved on while a tap waited
    moved = [r['pin landed at, Ma'] - r['tapped at, Ma'] for r in rows if r['list late by, ms'] and r['pin landed at, Ma'] is not None]
    return {'taps': rows, 'time moved on while the late ones waited, Myr': [round(m) for m in moved],
            'passed': all(r['passed'] for r in rows) and len(moved) == 2 and min(moved) > 30}


def two_taps(browser, base, errors):
    link, dx = '#v=10,48', 70
    first, second = standing(browser, base, link, -dx), standing(browser, base, link, dx)
    ctx, page, (x, y) = opened(browser, base, link, 3000)
    page.mouse.click(x - dx, y)
    page.wait_for_timeout(200)
    page.mouse.click(x + dx, y)
    page.wait_for_timeout(1600)          # both waits are over; the list is still not in
    got = page.evaluate(STATE)
    page.wait_for_timeout(2600)          # and now it is
    named = page.evaluate(STATE)
    errors += page.errors
    ctx.close()
    return {'first tap alone': place(first), 'second tap alone': place(second), 'pin after both': place(got),
            'from the second, degrees': apart(got['at'], second['at']), 'from the first, degrees': apart(got['at'], first['at']),
            'named once the list came': named['name'], 'as the second alone is named': second['name'],
            'passed': apart(got['at'], second['at']) is not None and apart(got['at'], second['at']) <= CLOSE
                      and apart(first['at'], second['at']) > 1 and named['name'] == second['name'] and apart(named['at'], second['at']) <= CLOSE}


def late_name(browser, base, errors, link, ahead):
    ctx, page, (x, y) = opened(browser, base, link, 3000)
    page.mouse.click(x, y)
    page.wait_for_timeout(1300)          # past the wait: the pin is in, named by where it is
    before = page.evaluate(STATE)
    if not ahead:
        page.click('#play-past')         # the visitor does not wait for the name
        page.wait_for_timeout(300)
    going = page.evaluate(STATE)
    page.wait_for_timeout(2600)          # the list arrives
    after = page.evaluate(STATE)
    errors += page.errors
    ctx.close()
    out = {'named at first': before['name'], 'named once the list came': after['name'], 'shown on the card': after['shown'],
           'pin moved, degrees': apart(before['at'], after['at']),
           'passed': bool(before['name']) and '°' in before['name'] and bool(after['name']) and '°' not in after['name']
                     and after['shown'] == after['name'] and apart(before['at'], after['at']) == 0}
    if not ahead:
        out.update({'following the pin, before and after': [going['follow'], after['follow']],
                    'time, before and after, Ma': [round(going['age'], 1), round(after['age'], 1)], 'still running': after['playing']})
        out['passed'] = out['passed'] and going['follow'] and after['follow'] and going['playing'] and after['age'] > going['age'] + 30
    return out


if __name__ == '__main__':
    build_site()
    server, base, _ = serve()
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch(args=SOFTWARE)
        checks = {
            'with time running, a tap pins the ground that was under it': running(browser, base, errors),
            'of two taps while the list is slow, the later one is the pin': two_taps(browser, base, errors),
            'a pin named late is only renamed': late_name(browser, base, errors, '#v=-98.49,29.42', False),
            'and the same ahead of today': late_name(browser, base, errors, '#t=-1&s=aurica&v=-98.49,29.42', True),
        }
        browser.close()
    server.shutdown()
    passed = all(c['passed'] for c in checks.values()) and not errors
    write_json(RESULTS / 'taps.json', {'screen': SCREEN, 'the wait for the list, s': WAIT_S, 'close, degrees': CLOSE,
                                       'checks': checks, 'errors': errors[:10], 'passed': passed})
    for name, c in checks.items():
        print(f'{name}: {"yes" if c["passed"] else "NO"}')
    if errors:
        print('errors:', errors[:5])
    print('tap pass: ' + ('passed' if passed else 'MISSED'))
    sys.exit(0 if passed else 1)
