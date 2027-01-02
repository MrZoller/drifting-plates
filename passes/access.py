"""The access pass: an audit of every view, a walk with the keyboard alone, and the colors that carry meaning.

  Audit      axe-core (an npm package of the site's) is run on every view of the page at a phone's
             size and a computer's, on each sheet, on the view a browser without WebGL gets, and on
             the two reading pages, against WCAG 2.2 levels A and AA. Any violation fails.
  Keyboard   Tab reaches every control that can be seen, and each shows where the focus is. The arrow
             keys move time; with the globe in focus they turn it, plus and minus zoom it, and Enter
             drops a pin at its middle; Space plays and stops; Escape closes a sheet and the focus
             goes back to what opened it. What changed is put into words for a screen reader.
  Colors     The tints of the sea strip, and the pin against land and sea, must stay apart for the
             three common kinds of color blindness (simulated after Machado and others, 2009).
  Contrast   Every color words are set in, against every ground they are set on, must reach 4.5 to 1.
             The audit checks this where it can see the ground; this works out the rest.

Not checked here: a real screen reader, a switch, voice control, or a person who uses them.

Usage: python3 passes/access.py [--built]
"""
import re
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from common import RESULTS, SITE, SOFTWARE, build_site, ready, serve, write_json  # noqa: E402

AXE = SITE / 'node_modules' / 'axe-core' / 'axe.min.js'
RULES = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']
PIN = 'p=29.424,-98.494&c=101&n=San%20Antonio'
SCREENS = {'phone': {'viewport': {'width': 390, 'height': 760}, 'has_touch': True, 'is_mobile': True},
           'computer': {'viewport': {'width': 1280, 'height': 800}}}
NO_WEBGL = "const real = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...rest) { return /webgl/.test(kind) ? null : real.call(this, kind, ...rest); };"


def press(*selectors):
    def go(page):
        for s in selectors:
            if page.is_visible(s) and page.is_enabled(s):
                page.click(s)
                page.wait_for_timeout(450)
    return go


def ages(page):
    # the plates view with the sea floor colored by its age: the switch is a button on a large stage and a link elsewhere
    press('#plates', '#floor-age', '#floor-age-small')(page)
    page.wait_for_function("!document.getElementById('floor-key').hidden", timeout=20000)
    page.wait_for_timeout(300)


def why(page):
    # a why card, opened from the plates view's key: its drawing, its three answers and its links
    press('#plates')(page)
    page.wait_for_function("document.getElementById('plates').getAttribute('aria-busy') === null && !document.getElementById('plates-legend').hidden", timeout=20000)
    page.click('.key-why[data-why=trench]')
    page.wait_for_timeout(500)


def feature(page):
    # a feature's card, opened from the words in a pinned place's own sentence
    page.wait_for_selector('#readout-main .why-inline', timeout=20000)
    page.click('#readout-main .why-inline')
    page.wait_for_timeout(500)


def story(page):
    page.click('#story-offer' if page.is_visible('#story-offer') else '#open-moments')
    page.wait_for_timeout(300)
    page.click('.story-row >> nth=0')
    page.wait_for_timeout(1200)


def share(page):
    page.click('#share')
    for _ in range(60):                       # the sheet is audited with its postcard on show
        if page.evaluate("!document.getElementById('postcard').hidden"):
            break
        page.wait_for_timeout(250)


def search(page):
    page.fill('#place', 'San')
    page.wait_for_timeout(900)


def offered(page):
    # a pinned place's name becomes the way in to its own story once its record is in
    page.wait_for_function("document.getElementById('pin-story').getAttribute('role') === 'button'", timeout=20000)
    page.wait_for_timeout(300)


def own_story(page):
    # the place's own story, at its Pangaea step: the one whose line names two sources
    offered(page)
    page.click('#pin-story')
    for _ in range(12):
        page.wait_for_timeout(400)
        if page.evaluate("document.querySelectorAll('#story-from a').length") == 2 or not page.is_enabled('#story-next'):
            break
        page.click('#story-next')


# name, address, what to do once the page is ready
VIEWS = [
    ('on arrival', '', None),
    ('a place pinned today', f'#{PIN}', offered),
    ('the past with a pin', f'#t=90&{PIN}', None),
    ('the plates view', '#t=90', press('#plates')),
    ('the sea floor by its age', '#t=90', ages),
    ('a why card', '#t=90', why),
    ('a feature’s why card, from a place’s sentence', f'#t=90&{PIN}', feature),
    ('the period note open', '#t=90', press('#period-button')),
    ('the fork', '#t=-25', None),
    ('a scenario with a pin', f'#t=-200&s=aurica&{PIN}', None),
    ('a story step', '', story),
    ('a step of a place’s own story', f'#{PIN}', own_story),
    ('the list of matches', '', search),
    ('the Sources sheet', '', press('#open-sources')),
    ('the moments sheet', '', press('#open-moments')),
    ('the four futures sheet', '#t=-25', press('#about-scenarios')),
    ('the Share sheet', f'#t=90&{PIN}', share),
    ('About', 'about.html', None),
    ('Methods', 'methods.html', None),
]
RUN = """async (tags) => {
  const found = await axe.run(document, { runOnly: { type: 'tag', values: tags }, resultTypes: ['violations', 'incomplete'] });
  const brief = (list) => list.map((v) => ({ rule: v.id, impact: v.impact, help: v.help,
    where: v.nodes.slice(0, 6).map((n) => ({ at: n.target.join(' '), why: (n.failureSummary || '').replace(/\\s+/g, ' ').slice(0, 260) })), count: v.nodes.length }));
  return { violations: brief(found.violations), could_not_tell: brief(found.incomplete) };
}"""


def audit(browser, base):
    rows = []
    for screen, options in SCREENS.items():
        ctx = browser.new_context(**options, reduced_motion='reduce')
        page = ctx.new_page()
        for name, address, act in VIEWS:
            page.goto('about:blank')
            page.goto(base + address)
            if address.endswith('.html'):
                page.wait_for_load_state('networkidle')
            else:
                ready(page)
            page.wait_for_timeout(600)
            if act:
                act(page)
            page.add_script_tag(path=str(AXE))
            rows.append({'view': name, 'screen': screen, **page.evaluate(RUN, RULES)})
        ctx.close()
    # a browser that cannot draw the globe gets a still picture and a reason: that view is audited too
    ctx = browser.new_context(**SCREENS['phone'])
    page = ctx.new_page()
    page.add_init_script(NO_WEBGL)
    page.goto(base)
    ready(page)
    page.wait_for_timeout(600)
    still = page.evaluate("({ words: document.getElementById('pick').innerText.slice(0, 80), picture: Boolean(document.querySelector('#stage img')?.naturalWidth) })")
    page.add_script_tag(path=str(AXE))
    rows.append({'view': 'without WebGL', 'screen': 'phone', **still, **page.evaluate(RUN, RULES)})
    ctx.close()
    return rows


FOCUSABLE = """() => [...document.querySelectorAll('a[href], button, input, select, textarea, [tabindex]')]
  .filter((e) => !e.disabled && e.tabIndex >= 0 && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[hidden], dialog:not([open])'))
  .map((e) => e.id || e.textContent.trim().slice(0, 30))"""
FOCUSED = """() => { const e = document.activeElement;
  // the globe's ring is drawn on the stage that holds it, so that the globe's faded edge cannot hide it
  const ring = [e, e.parentElement].some((n) => { const s = getComputedStyle(n); return s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0; });
  return e === document.body ? null : { name: e.id || e.textContent.trim().slice(0, 30), ring }; }"""
STATE = "(() => { const s = window.driftingPlates.state, v = window.driftingPlates.globe.view; return { target: s.target, playing: Boolean(s.playing), pin: s.pin ? s.pin.name : null, pinAt: s.pin ? [s.pin.lon, s.pin.lat] : null, lon: v.lon, lat: v.lat, zoom: v.zoom, said: document.getElementById('status').textContent }; })()"


def keyboard(browser, base):
    ctx = browser.new_context(**SCREENS['computer'], reduced_motion='reduce')
    page = ctx.new_page()
    page.goto(base)
    ready(page)
    page.wait_for_timeout(800)
    checks = {}
    # 1. Tab goes round every control on show, and each shows a ring
    want = page.evaluate(FOCUSABLE)
    seen, no_ring = [], []
    for _ in range(len(want) + 6):
        page.keyboard.press('Tab')
        at = page.evaluate(FOCUSED)
        if at is None or (seen and at['name'] == seen[0]):
            break
        seen.append(at['name'])
        if not at['ring']:
            no_ring.append(at['name'])
    checks['tab reaches every control on show'] = {'controls': len(want), 'reached': len(seen), 'missed': [w for w in want if w not in seen], 'passed': all(w in seen for w in want)}
    checks['each shows where the focus is'] = {'without a ring': no_ring, 'passed': not no_ring}
    # 2. time by keys
    page.focus('#track')
    before = page.evaluate(STATE)
    page.keyboard.press('ArrowLeft')
    one = page.evaluate(STATE)
    page.keyboard.press('Shift+ArrowLeft')
    ten = page.evaluate(STATE)
    page.keyboard.press('Home')
    oldest = page.evaluate(STATE)
    page.keyboard.press('End')
    today = page.evaluate(STATE)
    checks['arrow keys move time'] = {'steps': [before['target'], one['target'], ten['target']], 'home': oldest['target'], 'end': today['target'], 'said': ten['said'],
                                      'passed': one['target'] > before['target'] and ten['target'] >= one['target'] + 10 and oldest['target'] == 1000 and today['target'] == 0 and bool(ten['said'])}
    page.wait_for_timeout(600)
    page.keyboard.press('Space')
    page.wait_for_timeout(500)
    going = page.evaluate(STATE)
    page.keyboard.press('Space')
    page.wait_for_timeout(300)
    stopped = page.evaluate(STATE)
    checks['space plays and stops'] = {'passed': going['playing'] and not stopped['playing']}
    # 3. the globe by keys
    page.goto('about:blank')
    page.goto(base)
    ready(page)
    page.wait_for_timeout(800)
    page.focus('#overlay')
    a = page.evaluate(STATE)
    page.keyboard.press('ArrowRight')
    page.keyboard.press('ArrowUp')
    b = page.evaluate(STATE)
    page.keyboard.press('+')
    c = page.evaluate(STATE)
    page.keyboard.press('Enter')
    page.wait_for_timeout(1500)
    d = page.evaluate(STATE)
    # The pin belongs at the middle of the view as the keys left it, however soon Enter came after them.
    # The second go sends the keys with no frame drawn in between, which a quick hand on a slow device can do.
    off = lambda s: None if not s['pinAt'] else round(max(abs((s['pinAt'][0] - c['lon'] + 180) % 360 - 180), abs(s['pinAt'][1] - c['lat'])), 2)
    page.goto('about:blank')
    page.goto(base + '#v=20,5')
    ready(page)
    page.wait_for_timeout(800)
    page.focus('#overlay')
    page.evaluate("""() => { const el = document.getElementById('overlay');
        for (const key of ['ArrowRight', 'ArrowUp', 'Enter']) el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); }""")
    page.wait_for_timeout(1500)
    e = page.evaluate(STATE)
    quick = None if not e['pinAt'] else round(max(abs(e['pinAt'][0] - e['lon']), abs(e['pinAt'][1] - e['lat'])), 2)
    checks['with the globe in focus the keys turn it, zoom it and drop a pin'] = {
        'turned': [round(b['lon'] - a['lon'], 1), round(b['lat'] - a['lat'], 1)], 'zoom': [a['zoom'], round(c['zoom'], 2)], 'time kept': b['target'] == a['target'], 'pin': d['pin'], 'said': d['said'],
        'pin off the middle of the view, in degrees': off(d), 'and with the keys sent at once': quick,
        'passed': b['lon'] != a['lon'] and b['lat'] != a['lat'] and b['target'] == a['target'] and c['zoom'] > a['zoom'] and bool(d['pin']) and bool(d['said'])
                  and off(d) is not None and off(d) < 0.5 and quick is not None and quick < 0.5}
    # 4. a sheet closes on Escape and gives the focus back
    sheets = {}
    for opener, sheet in (('#open-sources', '#sources'), ('#open-moments', '#moments'), ('#share', '#share-sheet')):
        page.focus(opener)
        page.keyboard.press('Enter')
        page.wait_for_timeout(400)
        opened = page.evaluate(f"document.querySelector('{sheet}').open")
        inside = page.evaluate(f"document.querySelector('{sheet}').contains(document.activeElement)")
        page.keyboard.press('Escape')
        page.wait_for_timeout(400)
        closed = not page.evaluate(f"document.querySelector('{sheet}').open")
        back = page.evaluate(f"document.activeElement === document.querySelector('{opener}')")
        sheets[sheet] = {'opened': opened, 'focus moved inside': inside, 'closed by Escape': closed, 'focus back on its opener': back}
    checks['a sheet opens, closes on Escape and gives the focus back'] = {'sheets': sheets, 'passed': all(all(v.values()) for v in sheets.values())}
    ctx.close()
    return checks


# ---- colors

SEEN_AS = {      # linear RGB matrices for the three kinds, full strength (Machado, Oliveira and Fernandes, 2009)
    'protanopia': [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
    'deuteranopia': [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.011820, 0.042940, 0.968881]],
    'tritanopia': [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.303900]],
}
APART = 12.0        # a difference in CIE L*a*b* that reads at a glance between two tints side by side


def linear(hex_color):
    return [(lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)(int(hex_color[i:i + 2], 16) / 255) for i in (1, 3, 5)]


def lab(rgb):
    r, g, b = [min(1.0, max(0.0, c)) for c in rgb]
    x, y, z = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, 0.2126 * r + 0.7152 * g + 0.0722 * b, (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883
    f = lambda t: t ** (1 / 3) if t > 0.008856 else 7.787 * t + 16 / 116
    return 116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))


def apart(a, b, how=None):
    seen = [[sum(m * c for m, c in zip(row, rgb)) for row in how] if how else rgb for rgb in (linear(a), linear(b))]
    la, lb = lab(seen[0]), lab(seen[1])
    return sum((p - q) ** 2 for p, q in zip(la, lb)) ** 0.5


def luminance(hex_color):
    r, g, b = linear(hex_color)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def ratio(a, b):
    hi, lo = sorted((luminance(a), luminance(b)), reverse=True)
    return round((hi + 0.05) / (lo + 0.05), 2)


def contrast():
    """Every color words are set in, against every ground they are set on. The audit cannot always tell
    what is behind a word (the table is a gradient, a sheet lies over the page), so this works it out."""
    css = (SITE / 'src' / 'tokens.css').read_text() + (SITE / 'src' / 'styles.css').read_text()
    token = lambda name: re.search(rf'--{name}:\s*(#[0-9a-fA-F]{{6}})', css).group(1)
    grounds = {'the table': token('table'), 'the front of the table': token('table-front'), 'paper': token('paper')}
    rows = [{'words': name, 'on': ground, 'ratio': ratio(token(key), color)}
            for name, key in (('ink', 'ink'), ('soft ink', 'ink-soft'), ('a link', 'link'), ('a link under the pointer', 'link-hover')) for ground, color in grounds.items()]
    rows.append({'words': 'a note in the form', 'on': 'paper', 'ratio': ratio(token('pin-dark'), token('paper'))})
    rows.append({'words': 'ink', 'on': 'the main button', 'ratio': ratio(token('ink'), re.search(r'\.primary { background: (#[0-9a-fA-F]{6})', css).group(1))})
    rows.append({'words': 'the example in the place box', 'on': 'white', 'ratio': ratio(re.search(r'#place::placeholder { color: (#[0-9a-fA-F]{6})', css).group(1), '#ffffff')})
    lowest = min(r['ratio'] for r in rows)
    return {'at_least': 4.5, 'lowest': lowest, 'rows': rows, 'passed': lowest >= 4.5}


def colors():
    css = (SITE / 'src' / 'tokens.css').read_text() + (SITE / 'src' / 'styles.css').read_text()
    token = lambda name: re.search(rf'--{name}:\s*(#[0-9a-fA-F]{{6}})', css).group(1)
    def swatch(name):          # the strip's own tints, as the stylesheet gives them
        value = re.search(rf'\.sea-{name} {{ background: ([^;]+); }}', css).group(1)
        value = token(value[6:-1]) if value.startswith('var(--') else value
        return value if len(value) == 7 else '#' + ''.join(c * 2 for c in value[1:])
    tints = {'land': swatch('land'), 'shallow sea': swatch('shallow'), 'deep ocean': swatch('deep'), 'ice sheet': swatch('ice')}
    pairs = [(a, b) for i, a in enumerate(tints) for b in list(tints)[i + 1:]]
    rows = []
    for a, b in pairs:
        rows.append({'pair': f'{a} and {b}', 'full sight': round(apart(tints[a], tints[b]), 1), **{kind: round(apart(tints[a], tints[b], m), 1) for kind, m in SEEN_AS.items()}})
    pin = token('pin')
    for ground in ('land', 'shallow sea', 'deep ocean'):
        rows.append({'pair': f'the pin on {ground}', 'full sight': round(apart(pin, tints[ground]), 1), **{kind: round(apart(pin, tints[ground], m), 1) for kind, m in SEEN_AS.items()}})
    closest = min(min(r[k] for k in SEEN_AS) for r in rows)
    return {'tints': tints, 'pin': pin, 'apart_at_least': APART, 'closest': closest, 'rows': rows, 'passed': closest >= APART,
            'note': 'Near the shoreline is drawn hatched, not as a tint of its own. The certainty of an age is a line style, the plates view\'s tints mean nothing, '
                    'and each period is named in words wherever its color shows.'}


def main():
    build_site()
    server, base, _ = serve()
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(args=SOFTWARE)
            audited = audit(browser, base)
            keys = keyboard(browser, base)
            browser.close()
    finally:
        server.shutdown()
    failing = [r for r in audited if r['violations']]
    for r in failing:
        for v in r['violations']:
            print(f"  {r['view']} ({r['screen']}): {v['rule']} [{v['impact']}] x{v['count']}: {v['help']} | {v['where'][0]['at']}")
    print(f"audit: {len(audited)} views, {len(failing)} with violations")
    for name, c in keys.items():
        print(f"keyboard: {name}: {'yes' if c['passed'] else 'NO ' + str({k: v for k, v in c.items() if k != 'passed'})}")
    seen = colors()
    print(f"colors: the closest pair is {seen['closest']} apart (at least {APART:g} wanted)")
    words = contrast()
    print(f"contrast: the lowest is {words['lowest']} to 1 (at least 4.5 wanted)")
    brief = [{'view': r['view'], 'screen': r['screen'], 'violations': r['violations'], 'could_not_tell': sorted({v['rule'] for v in r['could_not_tell']}),
              **({'words': r['words'], 'picture': r['picture']} if 'words' in r else {})} for r in audited]
    result = {'audit': {'rules': RULES, 'views': len(audited), 'with_violations': len(failing), 'passed': not failing, 'rows': brief},
              'keyboard': {'passed': all(c['passed'] for c in keys.values()), 'checks': keys},
              'colors': seen, 'contrast': words}
    result['passed'] = result['audit']['passed'] and result['keyboard']['passed'] and seen['passed'] and words['passed']
    write_json(RESULTS / 'access.json', result)
    print('access pass: ' + ('passed' if result['passed'] else 'MISSED'))
    return result


if __name__ == '__main__':
    sys.exit(0 if main()['passed'] else 1)
