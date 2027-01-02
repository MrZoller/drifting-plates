"""The device pass: on every screen, in every view, the page is never taller or wider than the screen.

The page is one screen: globe, card and timeline share it, and nothing is reached by scrolling the page.
This opens each view at each size in headless Chromium and measures. A view fails if the page runs
past the screen in either direction, or if the globe is left less than 170 points of height.

Where a view is too tall for a short phone the card scrolls inside itself; how much of it is out of
sight is recorded for each view.

A pin's speed and distance are one line of the card that the page fits by measuring: both sentences,
the speed alone, or neither, whichever is the most the card has room for. For each view the pass records
which, and fails the view if the line is there while the card or the page runs over, or if the page chose
less than would have fitted. A phone smaller than 360 by 600 is too small for one screen: there
the page may scroll down, and the rule is only that it never scrolls sideways.

Usage: python3 passes/sizes.py [--stories] [390x664 ...]
  --stories    also walk every step of every story on phones
  390x664      measure only the screens named, and leave the kept result alone
  --resized    with screens named, also check that the line is fitted again when a screen changes size
  --today      with screens named, also check "Back to today" beside the time
  --story      with screens named, also check a pinned place's own story
  --floor      with screens named, also check the switch for the sea floor's age, and the colors it draws
  --ground     with screens named, also check where a pinned place's ground begins
  --strip      with screens named, also check that a place's strip under the timeline starts where its ground begins
"""
import re
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from common import RESULTS, SITE, SOFTWARE, build_site, ready, serve, write_json  # noqa: E402

GLOBE_AT_LEAST = 170
ONE_SCREEN_FROM = (360, 600)         # an upright phone at least this wide and tall shows every view in one screen
PHONES = [(320, 568), (360, 640), (360, 660), (360, 680), (375, 667), (390, 664), (393, 659), (384, 700), (414, 719), (360, 740), (390, 740), (390, 760), (412, 780), (430, 740), (360, 800), (375, 812), (390, 844), (393, 852), (412, 915), (430, 932)]
ON_THEIR_SIDE = [(568, 320), (667, 375), (740, 360), (844, 390), (932, 430)]
TABLETS = [(768, 1024), (1024, 768), (820, 1180), (1180, 820)]
COMPUTERS = [(900, 600), (1024, 600), (1280, 650), (1366, 650), (1280, 720), (1366, 768), (1440, 900), (1536, 864), (1920, 1080)]
PIN = 'p=29.424,-98.494&c=101&n=San%20Antonio'
# name, link, and what to press once the page is ready
VIEWS = [
    ('on arrival', '', []),
    ('a place pinned today', f'#{PIN}', []),
    ('young ground pinned today', '#p=21.307,-157.858&n=Honolulu', []),          # the longest the travel line gets
    ('young ground at its oldest moment', '#t=83&p=21.307,-157.858&n=Honolulu', []),      # where the card says that this is as far back as it goes
    ('the past, no pin', '#t=90', []),
    ('the past with a pin', f'#t=90&{PIN}', []),
    ('the deep past with a pin', f'#t=450&{PIN}', []),
    ('before the maps, with a pin', f'#t=750&{PIN}', []),
    ('the plates view with its key', '#t=90', ['#plates']),
    ('the plates view with a pin', f'#t=90&{PIN}', ['#plates']),
    # the sea floor by its age: the switch is a button on a large stage and a link elsewhere, and only the one that shows is pressed
    ('the sea floor by its age', '#t=90', ['#plates', '#floor-age', '#floor-age-small']),
    ('the sea floor by its age, with a pin', f'#t=90&{PIN}', ['#plates', '#floor-age', '#floor-age-small']),
    # today, on crust with a measured age: the card says the age, and here the line on the place's own record follows it, the longest that note gets
    ('the sea floor by its age, with a pin on it today', '#p=64.15,-21.94&n=Reykjavik', ['#plates', '#floor-age', '#floor-age-small']),
    ('the period note open', '#t=90', ['#period-button']),
    ('the fork', '#t=-25', []),
    ('the fork with a pin', f'#t=-25&{PIN}', []),
    ('a scenario with a pin', f'#t=-200&s=aurica&{PIN}', []),
    ('a scenario in the plates view', '#t=-200&s=novopangaea', ['#plates']),
]
MEASURE = """() => ({
  tall: document.documentElement.scrollHeight - innerHeight,
  wide: document.documentElement.scrollWidth - innerWidth,
  globe: Math.round(document.getElementById('stage').getBoundingClientRect().height),
  card_hidden: Math.max(0, document.getElementById('card').scrollHeight - document.getElementById('card').clientHeight),
  ...(() => {
    // The travel line: what the page chose to show, and whether the next fuller choice would have fitted.
    const line = document.getElementById('readout-travel'), more = line.querySelector('.more'), card = document.getElementById('card');
    if (line.hidden || document.getElementById('pinned').hidden) return { travel: 'no line here' };
    const shown = getComputedStyle(line).display === 'none' ? 'none' : getComputedStyle(more).display === 'none' || !more.textContent ? 'speed' : 'speed and distance';
    const over = () => card.scrollHeight > card.clientHeight || document.documentElement.scrollHeight > innerHeight;
    const chose = line.dataset.room, fuller = { none: 'speed', speed: 'both' }[chose];
    let more_would_fit = false;
    if (fuller && !(chose === 'speed' && !more.textContent)) {
      line.dataset.room = fuller;
      more_would_fit = !over();
      line.dataset.room = chose;
    }
    return { travel: shown, travel_over: shown !== 'none' && over(), more_would_fit };
  })(),
})"""
# A pin's speed and distance arrive after the page is ready, with a table fetched for the first pin. The card is
# measured once that line has been decided, since it is one of the lines the card has to hold.
PIN_MEASURED = "!window.driftingPlates.state.pin || 'travel' in window.driftingPlates.state.pin"


# The line is fitted again when the screen changes size, both ways. Each pair is a size where the pinned card
# at today has room for less of the line and one where it has room for more: one pair with the card beside the
# globe, where the card's own box does not change when the window grows, and one with it under the globe.
RESIZED = [((900, 600), (900, 720)), ((390, 740), (390, 844))]
SHOWN = """() => { const line = document.getElementById('readout-travel'), more = line.querySelector('.more');
  return line.hidden ? 'no line here' : getComputedStyle(line).display === 'none' ? 'none' : getComputedStyle(more).display === 'none' || !more.textContent ? 'speed' : 'speed and distance'; }"""


def refits(browser, base):
    """Changing the size of the screen must leave the line as a page opened at that size would have it."""
    rows = []
    for small, large in RESIZED:
        fresh = {}
        for w, h in (small, large):
            ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, reduced_motion='reduce')
            page = ctx.new_page()
            page.goto(base + f'#{PIN}')
            ready(page)
            page.wait_for_function(PIN_MEASURED, timeout=20000)
            page.wait_for_timeout(500)
            fresh[(w, h)] = page.evaluate(SHOWN)
            other = large if (w, h) == small else small
            page.set_viewport_size({'width': other[0], 'height': other[1]})
            page.wait_for_timeout(700)
            fresh[((w, h), other)] = page.evaluate(SHOWN)
            ctx.close()
        row = {'from': f'{small[0]}x{small[1]}', 'to': f'{large[0]}x{large[1]}', 'opened small': fresh[small], 'opened large': fresh[large],
               'small made large': fresh[(small, large)], 'large made small': fresh[(large, small)]}
        row['passed'] = row['small made large'] == row['opened large'] and row['large made small'] == row['opened small'] and row['opened small'] != row['opened large']
        rows.append(row)
    return rows


# "Back to today", beside the time when no place is pinned. On each of these screens: where it shows and where it
# does not, that the globe is no smaller for it, that it is at least 24 px tall and under no other control, and
# that pressing it goes there.
TODAY_ON = [(320, 568), (360, 640), (390, 664), (430, 932), (844, 390), (932, 430), (900, 600), (1280, 720), (1440, 900)]
TODAY = """() => { const both = [document.getElementById('when-today'), document.getElementById('stage-today')].filter((e) => getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden');
  const b = both[0] ?? document.getElementById('when-today'), shown = both.length > 0, m = b.getBoundingClientRect();
  let nearest = null, overlaps = null;
  if (shown) for (const e of document.querySelectorAll('button, a, input')) {
    if (e === b) continue;
    const r = e.getBoundingClientRect();
    if (!r.width || !r.height || getComputedStyle(e).visibility === 'hidden') continue;
    const dx = Math.max(0, r.left - m.right, m.left - r.right), dy = Math.max(0, r.top - m.bottom, m.top - r.bottom), gap = Math.round(Math.hypot(dx, dy) * 10) / 10;
    const what = e.id || e.textContent.trim().slice(0, 24);
    if (!nearest || gap < nearest.gap) nearest = { gap, what };
    if (Math.min(r.right, m.right) - Math.max(r.left, m.left) > 0.5 && Math.min(r.bottom, m.bottom) - Math.max(r.top, m.top) > 0.5) overlaps = what;
  }
  const words = document.getElementById('when').getBoundingClientRect();
  return { shown, one: both.length <= 1, where: shown ? b.id : null, nearest, overlaps, tall: Math.round(m.height), clear_of_the_time: !shown || m.left >= words.right + 4 || m.top >= words.bottom,
    stage: Math.round(document.getElementById('stage').getBoundingClientRect().height),
    page: document.documentElement.scrollHeight, wide: document.documentElement.scrollWidth - innerWidth,
    age: window.driftingPlates.state.age, playing: Boolean(window.driftingPlates.state.playing) }; }"""


def back_to_today(browser, base, screens=None):
    rows = []
    for w, h in screens or TODAY_ON:
        touch = w < 1000
        ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, has_touch=touch, is_mobile=touch, reduced_motion='reduce')
        page = ctx.new_page()

        def at(link, wait=600):
            page.goto('about:blank')
            page.goto(base + link)
            ready(page)
            page.wait_for_function(PIN_MEASURED, timeout=20000)
            page.wait_for_timeout(wait)
            return page.evaluate(TODAY)

        row = {'screen': f'{w}x{h}'}
        row['today, no pin'] = at('')['shown']
        row['the past, a place pinned'] = at(f'#t=90&{PIN}')['shown']
        past = at('#t=90')
        ahead = at('#t=-120&s=aurica', wait=1500)
        # the same view with the control taken away: the page must be no taller for having it
        page.add_style_tag(content='#when-today, #stage-today { display: none !important; }')
        page.wait_for_timeout(300)
        without = page.evaluate(TODAY)
        row.update({'the past, no pin': past['shown'], 'ahead, no pin': ahead['shown'], 'where': past['where'], 'one at a time': past['one'] and ahead['one'], 'tall': past['tall'], 'nearest': past['nearest'], 'overlaps': past['overlaps'] or ahead['overlaps'],
                    'clear of the time': past['clear_of_the_time'] and ahead['clear_of_the_time'], 'globe with it': ahead['stage'], 'globe without it': without['stage'],
                    'page wider than the screen by': max(past['wide'], ahead['wide'])})
        at('#t=300')
        page.click(f"#{past['where']}")
        page.wait_for_timeout(600)
        after = page.evaluate(TODAY)
        row['pressed'] = {'age': after['age'], 'playing': after['playing'], 'still shown': after['shown']}
        # in a story the card is the story's, and the control stands down
        page.goto('about:blank')
        page.goto(base + '#t=90')
        ready(page)
        page.wait_for_timeout(400)
        page.click('#story-offer')
        page.wait_for_timeout(250)
        page.click('.story-row >> nth=0')
        page.wait_for_timeout(1200)
        row['in a story'] = page.evaluate("document.getElementById('app').classList.contains('in-story') ? ['when-today', 'stage-today'].some((id) => getComputedStyle(document.getElementById(id)).display !== 'none') : 'no story began'")
        ctx.close()
        row['passed'] = bool(not row['today, no pin'] and not row['the past, a place pinned'] and row['the past, no pin'] and row['ahead, no pin'] and row['in a story'] is False
                             and row['tall'] >= 24 and row['overlaps'] is None and row['clear of the time'] and row['one at a time']
                             and row['globe with it'] == row['globe without it'] and row['page wider than the screen by'] <= 0
                             and row['pressed'] == {'age': 0, 'playing': False, 'still shown': False})
        rows.append(row)
    return rows


# The switch for the sea floor's age, within the plates view. On each of these screens: that one switch shows there
# and none out of that view or ahead of today, that it is at least 24 px tall and under no other control, that a
# button on the stage stands clear of the globe, that pressing it brings the key and the colors, and that the
# picture of ages is fetched when it is first pressed and only then. Pressing it changes the size of nothing: the
# globe is as tall with the ages as without, to within a point, and the page no taller. The one exception is a
# phone too small for one screen, where the key takes a row more and the page, which scrolls there already, may be
# that much longer.
# A phone on its side has no keys under the timeline, so it has no switch and no colors: one screen turned on its
# side with the ages on must put them away, and bring them back when it is turned upright again. A story is told
# without them too, and they come back when it is left.
FLOOR_ON = [(320, 568), (360, 640), (390, 664), (430, 932), (900, 600), (1024, 600), (1024, 768), (1280, 720), (1440, 900), (1920, 1080)]
A_ROW = 26          # one more row of the key: its line, the 8 px that keep the key's rows apart, and a little for rounding
TURNED = ((390, 844), (844, 390))
KEY_SHOWN = "!document.getElementById('floor-key').hidden"
FLOOR = """() => { const dp = window.driftingPlates;
  const both = [document.getElementById('floor-age'), document.getElementById('floor-age-small')].filter((e) => !e.hidden && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
  const b = both[0] ?? null, m = b ? b.getBoundingClientRect() : null;
  let nearest = null, overlaps = null;
  if (b) for (const e of document.querySelectorAll('button, a, input')) {
    if (e === b) continue;
    const r = e.getBoundingClientRect();
    if (!r.width || !r.height || getComputedStyle(e).visibility === 'hidden') continue;
    const dx = Math.max(0, r.left - m.right, m.left - r.right), dy = Math.max(0, r.top - m.bottom, m.top - r.bottom), gap = Math.round(Math.hypot(dx, dy) * 10) / 10;
    const what = e.id || e.textContent.trim().slice(0, 24);
    if (!nearest || gap < nearest.gap) nearest = { gap, what };
    if (Math.min(r.right, m.right) - Math.max(r.left, m.left) > 0.5 && Math.min(r.bottom, m.bottom) - Math.max(r.top, m.top) > 0.5) overlaps = what;
  }
  const stage = document.getElementById('stage').getBoundingClientRect(), key = document.getElementById('floor-key'), paths = document.querySelector('#plates-legend .path-key'), credit = document.getElementById('credit');
  // how far the switch stands from the globe's disc, which is drawn about the middle of the stage
  const cx = stage.left + stage.width / 2, cy = stage.top + stage.height / 2;
  const clear = m ? Math.round(Math.hypot(Math.min(Math.max(cx, m.left), m.right) - cx, Math.min(Math.max(cy, m.top), m.bottom) - cy) - dp.globe.size.radius) : null;
  return { shown: both.length, where: b ? b.id : null, says: b ? b.textContent.trim() : null, pressed: b ? b.getAttribute('aria-pressed') : null, tall: m ? Math.round(m.height) : null, nearest, overlaps, clear,
    key: !key.hidden && key.getClientRects().length > 0, paths_key: paths.getClientRects().length > 0, colored: dp.globe.uniforms.uFloor.value,
    stage: Math.round(stage.height * 10) / 10, page: document.documentElement.scrollHeight, wide: document.documentElement.scrollWidth - innerWidth,
    credit: credit.getClientRects().length ? credit.innerText.trim() : null }; }"""
# The color the globe itself draws at the middle of the stage: the middle value of a patch nine points across, read from
# the globe's own picture, which holds no pin, label or trail.
MIDDLE = """() => { const g = window.driftingPlates.globe, k = g.canvas.width / g.size.width, n = Math.max(3, Math.round(9 * k));
  g.render();
  const c = document.createElement('canvas'); c.width = c.height = n;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(g.canvas, Math.round(g.canvas.width / 2 - n / 2), Math.round(g.canvas.height / 2 - n / 2), n, n, 0, 0, n, n);
  const d = x.getImageData(0, 0, n, n).data, mid = (o) => [...d].filter((_, i) => i % 4 === o).sort((a, b) => a - b)[(n * n) >> 1];
  return [mid(0), mid(1), mid(2)]; }"""
# Spots of sea floor whose age today the picture of ages holds steady for a degree or two around, in million years,
# and two with no age: land, and a shallow sea over a continent's edge. The old one has no sea floor at all at the
# same longitude south of the equator, so a picture read upside down would show.
SPOTS = [('new floor at the East Pacific Rise', '-113.2,-17', 1), ('the middle of the Pacific', '-160,17', 104), ('old floor in the west Pacific', '155,17', 166)]
NO_AGE = [('land, at San Antonio', '-98.5,29.4'), ('the shelf off Louisiana', '-91,28.5')]
AGE_STOPS = [(int(a), [int(h[i:i + 2], 16) for i in (0, 2, 4)]) for a, h in
             re.findall(r"\[(\d+), '#([0-9A-Fa-f]{6})'\]", re.search(r'FLOOR_AGE_STOPS = (.*);', (SITE / 'src' / 'globe' / 'tints.js').read_text(encoding='utf-8')).group(1))]


def reads_as(rgb):
    """The age whose color in the site's key a drawn color is, whatever its shade: the globe shades every color by the relief under it."""
    best = None
    for tenth in range(AGE_STOPS[-1][0] * 10 + 1):
        age = tenth / 10
        (a0, c0), (a1, c1) = next((lo, hi) for lo, hi in zip(AGE_STOPS, AGE_STOPS[1:]) if age <= hi[0])
        color = [x + (y - x) * (age - a0) / (a1 - a0) for x, y in zip(c0, c1)]
        shade = sum(s * c for s, c in zip(rgb, color)) / sum(c * c for c in color)
        off = sum((s - shade * c) ** 2 for s, c in zip(rgb, color)) ** 0.5
        if best is None or off < best[0]:
            best = (off, age, shade)
    return {'age': best[1], 'shade': round(best[2], 2), 'off by': round(best[0], 1)}


def sea_floor_colors(browser, base):
    """On one screen, what the globe draws: each spot in the color of its age, the same spot paler at an earlier time, and no color where there is no age."""
    ctx = browser.new_context(viewport={'width': 1280, 'height': 720}, device_scale_factor=1, reduced_motion='reduce')
    page = ctx.new_page()

    def middle(link):
        page.goto('about:blank')
        page.goto(base + link)
        ready(page)
        page.wait_for_function(PIN_MEASURED, timeout=20000)
        page.wait_for_timeout(600)
        page.click('#plates')
        page.wait_for_function("document.getElementById('plates').getAttribute('aria-busy') === null", timeout=20000)
        page.wait_for_timeout(900)
        plain = page.evaluate(MIDDLE)
        page.click('#floor-age')
        page.wait_for_function(KEY_SHOWN, timeout=20000)
        page.wait_for_timeout(900)
        return plain, page.evaluate(MIDDLE)

    out = {'spots': [], 'no age': []}
    for name, at, age in SPOTS:
        plain, drawn = middle(f'#t=0&v={at}')
        read = reads_as(drawn)
        out['spots'].append({'spot': name, 'age today': age, 'drawn': drawn, 'reads as': read, 'without the ages': plain,
                             'passed': abs(read['age'] - age) <= 10 and read['off by'] <= 12 and 0.6 <= read['shade'] <= 1.0})
    # the same spot of the Pacific, pinned so that the globe keeps it in the middle, 50 million years back: it was 54 then
    lon, lat = SPOTS[1][1].split(',')
    _, then = middle(f'#t=50&p={lat},{lon}&n=A%20spot')
    read = reads_as(then)
    out['an earlier time'] = {'spot': SPOTS[1][0], 'age today': SPOTS[1][2], 'shown': '50 million years ago', 'age then': SPOTS[1][2] - 50, 'drawn': then, 'reads as': read,
                              'passed': abs(read['age'] - (SPOTS[1][2] - 50)) <= 10 and read['off by'] <= 12}
    for name, at in NO_AGE:
        _, drawn = middle(f'#t=0&v={at}')
        out['no age'].append({'spot': name, 'drawn': drawn, 'most and least of its three colors apart by': max(drawn) - min(drawn), 'passed': max(drawn) - min(drawn) <= 24 and min(drawn) >= 150})
    ctx.close()
    out['passed'] = all(r['passed'] for r in out['spots'] + out['no age']) and out['an earlier time']['passed']
    return out


def sea_floor_age(browser, base, log, screens=None):
    rows = []
    for w, h in screens or FLOOR_ON:
        touch = (w, h) not in COMPUTERS
        ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, has_touch=touch, is_mobile=touch, reduced_motion='reduce')
        page = ctx.new_page()
        fetched = lambda since: {name: sum(1 for path, _ in log[since:] if path.endswith(name)) for name in ('floor-age.json', 'floor-age.webp')}

        def plates_view(link, wait=600):
            page.goto('about:blank')
            page.goto(base + link)
            ready(page)
            page.wait_for_timeout(wait)
            before = page.evaluate(FLOOR)
            page.click('#plates')
            page.wait_for_function("document.getElementById('plates').getAttribute('aria-busy') === null && !document.getElementById('plates-legend').hidden", timeout=20000)
            page.wait_for_timeout(900)
            return before, page.evaluate(FLOOR)

        mark = len(log)
        terrain, off = plates_view('#t=90')
        unasked = fetched(mark)
        if not off['where']:        # nothing to press: the switch is not on this screen at all
            ctx.close()
            rows.append({'screen': f'{w}x{h}', 'out of the plates view': terrain['shown'], 'in the plates view': 0, 'where': None, 'passed': False})
            continue
        where = f"#{off['where']}"
        page.click(where)
        page.wait_for_function(KEY_SHOWN, timeout=20000)
        page.wait_for_timeout(700)
        on = page.evaluate(FLOOR)
        page.click(where)
        page.wait_for_timeout(600)
        again = page.evaluate(FLOOR)
        # by keyboard: it takes focus, and Enter presses it
        page.focus(where)
        page.keyboard.press('Enter')
        page.wait_for_timeout(700)
        keyed = page.evaluate(FLOOR)
        asked = fetched(mark)
        _, ahead = plates_view('#t=-120&s=aurica', wait=1500)
        ctx.close()
        told = lambda m: {'pressed': m['pressed'], 'key': m['key'], 'colored': m['colored'], 'says': m['says']}
        label = (lambda state: 'Sea-floor age') if off['where'] == 'floor-age' else (lambda state: f'Sea-floor age: {state}')
        row = {'screen': f'{w}x{h}', 'out of the plates view': terrain['shown'], 'in the plates view': off['shown'], 'ahead of today': ahead['shown'], 'where': off['where'],
               'tall': off['tall'], 'nearest': off['nearest'], 'overlaps': off['overlaps'] or on['overlaps'], 'clear of the globe by': on['clear'] if off['where'] == 'floor-age' else None,
               'before': told(off), 'pressed': told(on), 'pressed again': told(again), 'by keyboard': told(keyed), 'the key to the paths, with the ages': on['paths_key'],
               'globe without the ages': off['stage'], 'globe with them': on['stage'], 'page taller by': on['page'] - off['page'], 'page wider than the screen by': max(off['wide'], on['wide']),
               'fetched before it was pressed': unasked, 'fetched in all': asked, 'credit': on['credit']}
        is_on = lambda m: m == {'pressed': 'true', 'key': True, 'colored': 1, 'says': label('on')}
        is_off = lambda m: m == {'pressed': 'false', 'key': False, 'colored': 0, 'says': label('off')}
        given_up = row['globe without the ages'] - row['globe with them']
        one_screen = (w, h) not in PHONES or (w >= ONE_SCREEN_FROM[0] and h >= ONE_SCREEN_FROM[1])
        row['passed'] = bool(terrain['shown'] == 0 and off['shown'] == 1 and ahead['shown'] == 0 and row['tall'] >= 24 and row['overlaps'] is None
                             and (row['clear of the globe by'] is None or row['clear of the globe by'] >= 0)
                             and is_off(row['before']) and is_on(row['pressed']) and is_off(row['pressed again']) and is_on(row['by keyboard'])
                             and abs(given_up) < 1 and row['globe with them'] >= GLOBE_AT_LEAST
                             and row['page taller by'] <= (0 if one_screen else A_ROW) and row['page wider than the screen by'] <= 0
                             and unasked == {'floor-age.json': 0, 'floor-age.webp': 0} and asked == {'floor-age.json': 1, 'floor-age.webp': 1}
                             and (row['credit'] is None or 'Sea-floor ages from Seton and others, 2020' in row['credit']))
        rows.append(row)
    return rows


def sea_floor_in_a_story(browser, base):
    """A story begun and left, with the visitor's own ages on and then off: the steps written to be told with the ages have them, and no others."""
    seen_js = """() => { const dp = window.driftingPlates, both = [document.getElementById('floor-age'), document.getElementById('floor-age-small')].filter((e) => !e.hidden && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
      const key = document.getElementById('floor-key'), step = dp.state.story ? dp.state.story.story.steps[dp.state.story.index] : null, credit = document.getElementById('credit');
      return { shown: both.length, key: !key.hidden && key.getClientRects().length > 0, colored: dp.globe.uniforms.uFloor.value, 'the plates view': document.getElementById('plates').getAttribute('aria-pressed'),
        told: step ? Boolean(step.floor) : null, 'credits the ages': credit.getClientRects().length ? /Sea-floor ages from/.test(credit.innerText) : null }; }"""
    out = {}
    for name, own in (('with the visitor’s own ages on', True), ('with them off, and the plates view off', False)):
        ctx = browser.new_context(viewport={'width': 1280, 'height': 720}, device_scale_factor=1, reduced_motion='reduce')
        page = ctx.new_page()
        page.goto(base + '#t=90')
        ready(page)
        page.wait_for_timeout(600)
        if own:
            page.click('#plates')
            page.wait_for_function("document.getElementById('plates').getAttribute('aria-busy') === null && !document.getElementById('plates-legend').hidden", timeout=20000)
            page.click('#floor-age')
            page.wait_for_function(KEY_SHOWN, timeout=20000)
            page.wait_for_timeout(700)
        seen = lambda: {k: v for k, v in page.evaluate(seen_js).items() if k not in ('told', 'credits the ages')}
        run = {'before': seen()}
        page.click('#story-offer')
        page.wait_for_timeout(250)
        page.click('.story-row >> nth=1')          # "How we know": its steps show the plates view, and two of them the ages
        page.wait_for_timeout(1200)
        steps = page.evaluate('window.driftingPlates.state.story.story.steps.length')
        during = []
        for i in range(steps):
            if i:
                page.click('#story-next')
                page.wait_for_timeout(700)
            if page.evaluate(seen_js)['told']:          # the picture of ages is fetched when the story starts, and may take a moment
                page.wait_for_function(KEY_SHOWN, timeout=20000)
                page.wait_for_timeout(500)
            during.append(page.evaluate(seen_js))
        run['story'] = page.evaluate('window.driftingPlates.state.story.story.title')
        run['steps'] = steps
        run['steps with the plates view'] = sum(1 for d in during if d['the plates view'] == 'true')
        run['steps written to be told with the ages'] = [i + 1 for i, d in enumerate(during) if d['told']]
        run['steps with the key and the colors'] = [i + 1 for i, d in enumerate(during) if d['key'] and d['colored'] == 1]
        run['steps with either'] = [i + 1 for i, d in enumerate(during) if d['key'] or d['colored']]
        run['steps that credit the ages’ source'] = [i + 1 for i, d in enumerate(during) if d['credits the ages']]
        run['steps with a switch'] = sum(1 for d in during if d['shown'])
        page.click('#story-leave')
        page.wait_for_timeout(900)
        run['after'] = seen()
        ctx.close()
        as_it_was = {'shown': 1, 'key': True, 'colored': 1, 'the plates view': 'true'} if own else {'shown': 0, 'key': False, 'colored': 0, 'the plates view': 'false'}
        told = run['steps written to be told with the ages']
        run['passed'] = (run['before'] == as_it_was and run['after'] == as_it_was and run['steps with a switch'] == 0 and len(told) >= 1
                         and run['steps with the key and the colors'] == told and run['steps with either'] == told and run['steps that credit the ages’ source'] == told)
        out[name] = run
    out['passed'] = all(run['passed'] for run in out.values())
    return out


# The age of the sea floor under a pin, said on its card while the ages are on the globe. What it should say is read
# here from the same picture the page reads, by the same rule (site/src/floor-age.js).
UNDER = [('sea floor in the south Atlantic', -12.38, -22.88, 'sea floor'), ('old floor in the west Pacific', 20, 155, 'sea floor'), ('the Red Sea’s young floor', 20, 38.5, 'sea floor'),
         ('Reykjavik, on a ridge above the sea', 64.15, -21.94, 'crust'), ('San Antonio, on a continent', 29.424, -98.494, None), ('the Black Sea, with no measured age', 43, 34, None)]
NOTE_CARD = """() => { const note = document.getElementById('readout-note'), key = document.getElementById('floor-key');
  return { main: document.getElementById('readout-main').textContent, note: note.textContent, links: [...note.querySelectorAll('a')].map((a) => a.textContent),
    ages: !key.hidden && key.getClientRects().length > 0, travel: document.getElementById('readout-travel').getClientRects().length > 0 }; }"""


def sea_floor_under_a_pin(browser, base):
    from PIL import Image
    import json
    meta = json.loads((SITE / 'public' / 'data' / 'v1' / 'floor-age.json').read_text(encoding='utf-8'))
    picture = Image.open(SITE / 'public' / 'data' / 'v1' / meta['file']).convert('RGB')
    wide, tall = picture.size

    def measured(lat, lon):
        x = min(wide - 1, int(((lon + 180) % 360) / 360 * wide))
        y = min(tall - 1, max(0, int((90 - lat) / 180 * tall)))
        red, green, _ = picture.getpixel((x, y))
        return None if green < 128 else red * meta['age_step']

    def line(my, noun):
        if my is None:
            return None
        return f"The {noun} under it is {'less than 2' if my < 2 else 'about ' + str(int(my + 0.5))} million years old."

    rows = []
    for (w, h), touch in (((390, 844), True), ((1280, 720), False)):
        ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, has_touch=touch, is_mobile=touch, reduced_motion='reduce')
        page = ctx.new_page()
        switch = '#floor-age-small' if touch else '#floor-age'
        places = []
        for name, lat, lon, noun in UNDER:
            page.goto('about:blank')
            page.goto(base + f'#p={lat},{lon}&n=A%20spot')
            ready(page)
            page.wait_for_function("window.driftingPlates.state.pin && window.driftingPlates.state.pin.sea !== undefined", timeout=20000)
            page.wait_for_timeout(700)
            plain = page.evaluate(NOTE_CARD)
            page.click('#plates')
            page.wait_for_function("document.getElementById('plates').getAttribute('aria-busy') === null && !document.getElementById('plates-legend').hidden", timeout=20000)
            page.wait_for_timeout(300)
            plates = page.evaluate(NOTE_CARD)
            page.click(switch)
            page.wait_for_function(KEY_SHOWN, timeout=20000)
            page.wait_for_timeout(500)
            on = page.evaluate(NOTE_CARD)
            page.click(switch)
            page.wait_for_timeout(400)
            off = page.evaluate(NOTE_CARD)
            page.click(switch)
            page.wait_for_timeout(300)
            page.evaluate("window.driftingPlates.state.pin && document.getElementById('go-back').click()")
            page.wait_for_timeout(1500)
            past = page.evaluate("({ age: window.driftingPlates.state.age, note: document.getElementById('readout-note').textContent, main: document.getElementById('readout-main').textContent })")
            my = measured(lat, lon)
            want = line(my, noun) if noun else None
            row = {'place': name, 'the picture has': None if my is None else round(my, 1), 'the card should say': want, 'before the ages': plain['note'], 'with the ages': on['note'], 'its links': on['links'], 'in the past': past}
            checks = {
                'without the ages the card is as it was': plates['note'] == plain['note'] and off['note'] == plain['note'],
                'with them it says the age, first in the note': (on['note'].startswith(want) if want else on['note'] == plain['note'] and 'million years old' not in on['note']),
                'and keeps the line on the place’s own record after it': want is None or plain['note'] == 'Move the timeline to see where it has been.' or on['note'] == f"{want} {plain['note']}",
                'whose links are still links': on['links'] == plain['links'],
                'the hint to move the timeline gives way to it': want is None or 'Move the timeline' not in on['note'],
                'no speed beside it: the plates view has none': on['ages'] and not on['travel'],
                # Reykjavik's ground begins today on this globe, so its card has no way into the past and time stays put
                'in the past the card says nothing of it': ('million years old' not in past['note'] and 'million years old' not in past['main']) if past['age'] > 0.5 else name.startswith('Reykjavik'),
            }
            row['checks'] = checks
            row['passed'] = all(checks.values())
            places.append(row)
        ctx.close()
        rows.append({'screen': f'{w}x{h}', 'places': places, 'passed': all(r['passed'] for r in places)})
    return rows


def sea_floor_turned(browser, base):
    """A phone with the ages on, turned on its side and back."""
    (w, h), side = TURNED
    ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, has_touch=True, is_mobile=True, reduced_motion='reduce')
    page = ctx.new_page()
    page.goto(base + '#t=90')
    ready(page)
    page.wait_for_timeout(600)
    page.click('#plates')
    page.wait_for_function("document.getElementById('plates').getAttribute('aria-busy') === null && !document.getElementById('plates-legend').hidden", timeout=20000)
    page.click('#floor-age-small')
    page.wait_for_function(KEY_SHOWN, timeout=20000)
    page.wait_for_timeout(700)
    seen = lambda: {k: v for k, v in page.evaluate(FLOOR).items() if k in ('shown', 'key', 'colored')}
    out = {'screen': f'{w}x{h}', 'upright': seen()}
    page.set_viewport_size({'width': side[0], 'height': side[1]})
    page.wait_for_timeout(900)
    out['on its side'] = {**seen(), 'the plates view': page.get_attribute('#plates', 'aria-pressed')}
    page.set_viewport_size({'width': w, 'height': h})
    page.wait_for_timeout(900)
    out['upright again'] = seen()
    ctx.close()
    shows = {'shown': 1, 'key': True, 'colored': 1}
    out['passed'] = out['upright'] == shows and out['on its side'] == {'shown': 0, 'key': False, 'colored': 0, 'the plates view': 'true'} and out['upright again'] == shows
    return out


# Where a pinned place's ground begins. A run back through time from the card stops at the oldest age the ground
# has, and three things have to agree there: time rests at that age, the card says that this is as far back as the
# place goes, and the button to go further is gone. Sea floor whose age is not a whole number is the case that
# once left the button standing with nothing to do: 47.9 rests at 47. One step older, the card says the ground
# did not exist yet. Asked with motion and without, since a run is cut short where the device asks for less.
YOUNG = [('sea floor in the south Atlantic', '-12.38,-22.88'), ('sea floor off Chile', '-37.38,-85.88'), ('Honolulu', '21.307,-157.858')]
BEGINS = re.search(r"export const BEGINS = '([^']+)';", (SITE / 'src' / 'readout.js').read_text(encoding='utf-8')).group(1)
CARD = """() => { const s = window.driftingPlates.state, b = document.getElementById('go-back'), card = document.getElementById('card');
  return { age: s.age, playing: Boolean(s.playing), until: s.pin ? s.pin.until : null, main: document.getElementById('readout-main').textContent, note: document.getElementById('readout-note').textContent,
    button: b.hidden ? null : b.textContent, card_hidden: Math.max(0, card.scrollHeight - card.clientHeight), tall: document.documentElement.scrollHeight - innerHeight }; }"""


def ground_begins(browser, base):
    rows = []
    for (w, h), touch, motion in (((390, 664), True, 'reduce'), ((1280, 720), False, 'no-preference')):
        ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, has_touch=touch, is_mobile=touch, reduced_motion=motion)
        page = ctx.new_page()
        for name, at in YOUNG:
            page.goto('about:blank')
            page.goto(base + f'#p={at}&n=A%20spot')
            ready(page)
            page.wait_for_function(PIN_MEASURED, timeout=20000)
            page.wait_for_timeout(600)
            today = page.evaluate(CARD)
            until = today['until']
            rest = int(until * 10 + 1e-6) / 10 if until < 10 else int(until + 1e-6)          # oldestRest in site/src/time.js
            page.click('#go-back')
            page.wait_for_function("!window.driftingPlates.state.playing", timeout=30000)
            page.wait_for_timeout(700)
            there = page.evaluate(CARD)
            pressable = page.is_visible('#go-back')
            # one step older, by a link: the ground is not there
            page.goto('about:blank')
            page.goto(base + f'#t={int(rest) + 1}&p={at}&n=A%20spot')
            ready(page)
            page.wait_for_function(PIN_MEASURED, timeout=20000)
            page.wait_for_timeout(600)
            older = page.evaluate(CARD)
            row = {'screen': f'{w}x{h}', 'motion': 'as the device asks: less' if motion == 'reduce' else 'allowed', 'place': name, 'its ground formed': until, 'time may rest at': rest,
                   'at today the button says': today['button'], 'the run stopped at': there['age'], 'the card says there': there['note'], 'the button there': there['button'],
                   'the card hides': there['card_hidden'], 'one step older': older['main'], 'the button one step older': older['button']}
            row['passed'] = bool(today['button'] == 'Into the past' and there['age'] == rest and there['note'].endswith(BEGINS) and there['button'] is None and not pressable
                                 and there['tall'] <= 0 and older['main'] == 'This ground did not exist yet.' and older['button'] is None)
            rows.append(row)
        ctx.close()
    return rows


# The strip under the timeline is a place's record for as long as the place has been there. On a phone and a
# computer, for five places: young sea floor and a young island, whose strips start where their ground begins, the
# younger one nearer today; a place whose ground is older than the maps and a place as old as the timeline, whose
# strips both start at the oldest map; and ground that formed today, which has no strip. Where the ground begins
# inside the timeline a mark ends there, if the row has room for its two words. The key names the hatching when
# there is some. And the tag under the pointer says why a place has no reading before its ground formed.
STRIPS = [('sea floor in the south Atlantic', '#t=20&p=-12.38,-22.88&n=A%20spot'), ('Honolulu', '#t=20&p=21.307,-157.858&n=Honolulu'),
          ('San Antonio', f'#t=20&{PIN}'), ('Lagos', '#t=20&p=6.455,3.394&c=760&n=Lagos'), ('Reykjavik', '#p=64.147,-21.94&n=Reykjavik')]
STRIP = """() => { const box = (e) => { if (!e || e.hidden || !e.getClientRects().length) return null; const b = e.getBoundingClientRect(); return { left: Math.round(b.left * 10) / 10, right: Math.round(b.right * 10) / 10, y: Math.round(b.top + b.height / 2) }; };
  const s = window.driftingPlates.state, strip = document.getElementById('sea'), mark = document.getElementById('sea-begins'), key = document.getElementById('sea-legend');
  return { until: s.pin.until, strip: box(strip), mark: box(mark), alone: mark.classList.contains('alone'), says: mark.textContent,
    hatched: Boolean(box(strip)) && Boolean(strip.querySelector('.sea-none')), key: box(key) ? [...key.children].filter((e) => !e.hidden).map((e) => e.textContent.trim()) : null,
    bar: box(document.getElementById('periods')), tall: document.documentElement.scrollHeight - innerHeight, wide: document.documentElement.scrollWidth - innerWidth }; }"""
SEA_READY = "(() => { const s = window.driftingPlates.state; return Boolean(s.pin && s.pin.sea && 'travel' in s.pin); })()"


def strip_begins(browser, base):
    rows = []
    for (w, h), touch in (((390, 844), True), ((1280, 720), False)):
        ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, has_touch=touch, is_mobile=touch, reduced_motion='reduce')
        page = ctx.new_page()
        seen = {}
        for name, link in STRIPS:
            page.goto('about:blank')
            page.goto(base + link)
            ready(page)
            page.wait_for_function(SEA_READY, timeout=30000)
            page.wait_for_timeout(700)
            seen[name] = page.evaluate(STRIP)
            if not touch and name == STRIPS[0][0]:
                # the tag under the pointer, on either side of where this floor begins
                m = seen[name]
                said = {}
                for side, x in (('before its ground formed', m['strip']['left'] - 40), ('since', (m['strip']['left'] + m['strip']['right']) / 2)):
                    page.mouse.move(x, m['bar']['y'])
                    page.wait_for_timeout(350)
                    said[side] = page.inner_text('#period-tag-sea') if page.is_visible('#period-tag-sea') else None
                page.mouse.move(5, 5)
                seen[name]['the tag says'] = said
        ctx.close()
        floor, island, older, whole, today = (seen[n] for n, _ in STRIPS)
        floor['the strip away'] = None
        if touch:
            # A short phone puts the strip away ahead of today, to give the scenarios its room. The mark must go with it.
            short = browser.new_context(viewport={'width': 360, 'height': 640}, device_scale_factor=1, has_touch=True, is_mobile=True, reduced_motion='reduce')
            page = short.new_page()
            away = {}
            for when, link in (('in the past', '#t=20&p=21.307,-157.858&n=Honolulu'), ('ahead of today', '#t=-20&p=21.307,-157.858&n=Honolulu')):
                page.goto('about:blank')
                page.goto(base + link)
                ready(page)
                page.wait_for_function(SEA_READY, timeout=30000)
                page.wait_for_timeout(900)
                m = page.evaluate(STRIP)
                away[when] = {'the strip': m['strip'] is not None, 'the mark': m['mark'] is not None}
            short.close()
            floor['the strip away'] = away
        row = {'screen': f'{w}x{h}', 'places': {n: {'its ground formed': seen[n]['until'], 'the strip': seen[n]['strip'], 'the mark': seen[n]['mark'], 'a stroke of its own': seen[n]['alone'] if seen[n]['mark'] else None, 'the key': seen[n]['key']} for n, _ in STRIPS}}
        ends_at_strip = lambda m: bool(m['strip'] and m['mark'] and not m['alone'] and abs(m['mark']['right'] - m['strip']['left']) <= 1.5 and m['says'] == 'Ground begins')
        names_hatching = lambda m: m['key'] is None or (('No record' in m['key']) == m['hatched'])
        checks = {
            'young ground: the strip starts later than the oldest map': bool(floor['strip'] and island['strip'] and whole['strip'] and island['strip']['left'] > whole['strip']['left'] + 2),
            'the younger ground starts nearer today': bool(floor['strip'] and island['strip'] and floor['strip']['left'] > island['strip']['left'] + 1),
            'the mark ends where the strip starts': ends_at_strip(floor) and ends_at_strip(island),
            'ground older than the maps starts at the oldest map': bool(older['strip'] and whole['strip'] and abs(older['strip']['left'] - whole['strip']['left']) <= 0.5),
            'and its mark, where there is room, is a stroke of its own to the left': older['mark'] is None or bool(older['alone'] and older['mark']['right'] < older['strip']['left']),
            'ground as old as the timeline has no mark': whole['mark'] is None,
            'ground that formed today has no strip, key or mark': today['strip'] is None and today['key'] is None and today['mark'] is None,
            'the key names the hatching when there is some': all(names_hatching(m) for m in seen.values()) and bool(floor['hatched'] and (floor['key'] is None or 'No record' in floor['key'])),
            'the page fits': all(m['tall'] <= 0 and m['wide'] <= 0 for m in seen.values()),
        }
        if floor['the strip away']:
            row['Honolulu on a 360 by 640 phone'] = floor['the strip away']
            checks['where a short phone puts the strip away, the mark goes with it'] = (floor['the strip away'] == {'in the past': {'the strip': True, 'the mark': True}, 'ahead of today': {'the strip': False, 'the mark': False}})
        if 'the tag says' in floor:
            row['the tag under the pointer'] = floor['the tag says']
            checks['the tag says why there is no reading before the ground formed'] = (floor['the tag says']['before its ground formed'] == 'A spot: its ground did not exist yet'
                                                                                        and floor['the tag says']['since'] in ('A spot: no record', 'A spot: deep ocean'))
        row['checks'] = checks
        row['passed'] = all(checks.values())
        rows.append(row)
    return rows


# The sheet the time opens: what it lists, in order, and what "Show me a story" makes of it.
SHEET = """() => { const sheet = document.getElementById('moments'), head = sheet.querySelector('.sheet-head').getBoundingClientRect();
  const items = [...document.querySelectorAll('#moment-list > li')].filter((li) => li.getClientRects().length);
  const kind = (li) => li.classList.contains('moments-skip') ? 'the way down' : li.classList.contains('moments-part') ? 'heading' : li.querySelector('.story-row') ? 'story' : 'moment';
  const part = document.querySelector('.moments-part'), title = part.querySelector('h3'), skip = document.getElementById('skip-to-stories');
  const shown = (e) => e.getClientRects().length > 0, now = document.querySelector('#moment-list [aria-current]');
  return { title: document.getElementById('moments-title').textContent, kinds: items.map(kind), names: items.map((li) => (li.querySelector('.moment-name, h3, .link') || li).textContent),
    heading: shown(part) ? { says: title.textContent, line: part.querySelector('p').textContent, top: Math.round(part.getBoundingClientRect().top * 10) / 10, 'title top': Math.round(title.getBoundingClientRect().top * 10) / 10 } : null,
    'way down': shown(skip) ? { says: skip.textContent, tall: Math.round(skip.getBoundingClientRect().height) } : null,
    'first rule': items.length ? getComputedStyle(items[0]).borderTopWidth : null, 'rule over the heading': getComputedStyle(part).borderTopWidth,
    'head bottom': Math.round(head.bottom * 10) / 10, 'at its end': sheet.scrollTop + sheet.clientHeight >= sheet.scrollHeight - 1, wide: sheet.scrollWidth - sheet.clientWidth,
    resting: now ? now.querySelector('.moment-name').textContent : null, focus: document.activeElement ? (document.activeElement.querySelector('.moment-name') || document.activeElement).textContent : null }; }"""


def sheet_of_moments(browser, base):
    rows = []
    for (w, h), touch in (((390, 844), True), ((320, 568), True), ((1280, 720), False)):
        ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, has_touch=touch, is_mobile=touch, reduced_motion='reduce')
        page = ctx.new_page()

        def start(link, opener):
            page.goto('about:blank')
            page.goto(base + link)
            ready(page)
            page.wait_for_timeout(600)
            page.click(opener)
            page.wait_for_timeout(400)
            return page.evaluate(SHEET)

        plain = start('', '#open-moments')
        page.click('#skip-to-stories')
        page.wait_for_timeout(300)
        down = page.evaluate(SHEET)
        page.click('#moment-list .moment:not(.story-row):has-text("Pangaea")')
        page.wait_for_timeout(600)
        jumped = page.evaluate("({ open: document.getElementById('moments').open, target: window.driftingPlates.state.target })")
        pinned = start('#p=6.455,3.394&n=Lagos', '#open-moments')
        stories = start('', '#story-offer')
        ctx.close()
        story_names = [n for k, n in zip(plain['kinds'], plain['names']) if k == 'story']
        row = {'screen': f'{w}x{h}', 'opened from the time': {'named': plain['title'], 'lists': plain['kinds'], 'the heading': plain['heading'], 'the way down': plain['way down'], 'resting on': plain['resting']},
               'after the way down': {'the heading': down['heading'], 'the name above it ends at': down['head bottom'], 'the sheet is at its end': down['at its end'], 'the keyboard is on': down['focus']},
               'a moment pressed': jumped, 'with Lagos pinned, the stories begin': [n for k, n in zip(pinned['kinds'], pinned['names']) if k == 'story'][:2],
               'opened from "Show me a story"': {'named': stories['title'], 'lists': stories['kinds'], 'a rule over its first row': stories['first rule']}}
        moments = plain['kinds'].count('moment')
        checks = {
            'the sheet named for moments lists the moments first': plain['title'] == 'Jump to a moment' and plain['kinds'][:1 + moments] == ['the way down'] + ['moment'] * moments and moments >= 10,
            'then the stories, under a heading that says what a story is': plain['kinds'][1 + moments:] == ['heading'] + ['story'] * len(story_names) and len(story_names) >= 7
                and bool(plain['heading']) and plain['heading']['says'] == 'Stories' and plain['heading']['line'] == 'A story takes you through several moments, one step at a time.',
            'a heavier rule sets the stories off': plain['rule over the heading'] == '3px',
            'the row where time is resting is still marked': plain['resting'] == 'Today',
            'the way down is big enough to press': bool(plain['way down']) and plain['way down']['says'] == 'Skip to the stories' and plain['way down']['tall'] >= 44,
            # in full and with air over it, on a phone so narrow that the sheet's name takes two lines as well
            'it brings the heading up under the sheet’s name, in full': bool(down['heading']) and down['heading']['title top'] >= down['head bottom'] + 12 and (down['at its end'] or down['heading']['top'] <= down['head bottom'] + 1),
            'and hands the keyboard the first story': down['focus'] == story_names[0],
            'a moment’s row still jumps there': jumped['open'] is False and jumped['target'] > 0,
            'a pinned place’s own story is first among the stories': pinned['kinds'] == plain['kinds'][:1 + moments] + ['heading'] + ['story'] * (len(story_names) + 1)
                and [n for k, n in zip(pinned['kinds'], pinned['names']) if k == 'story'][0] == 'Lagos through time',
            '“Show me a story” opens the stories alone, under their own name': stories['title'] == 'Pick a story' and stories['kinds'] == ['story'] * len(story_names) and stories['first rule'] == '0px',
            'the sheet is never wider than its screen': max(plain['wide'], down['wide'], pinned['wide'], stories['wide']) <= 0,
        }
        row['checks'] = checks
        row['passed'] = all(checks.values())
        rows.append(row)
    return rows


# Why cards: each opens from what it explains, fits its screen, and leads on to what it says it does.
WHY_CARD = """() => { const d = document.getElementById('why'), r = d.getBoundingClientRect(), svg = d.querySelector('.section'), s = svg.getBoundingClientRect(), body = document.getElementById('why-body').getBoundingClientRect();
  const texts = [...svg.querySelectorAll('text')].map((t) => t.getBoundingClientRect());
  const crossing = texts.filter((a, i) => texts.some((b, j) => j > i && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 3)).length;          // a label's box is taller than its letters: two lines set close share a sliver of it
  return { open: d.open, title: document.getElementById('why-title').textContent, on_screen: r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5,
    wide: d.scrollWidth - d.clientWidth, scrolls: d.scrollHeight - d.clientHeight, drawing: [Math.round(s.width), Math.round(s.height)], 'drawing in the card': s.left >= body.left - 0.5 && s.right <= body.right + 0.5,
    'label px': Math.round(12 * s.width / 280 * 10) / 10, labels: texts.length, 'labels in the drawing': texts.every((t) => t.left >= s.left - 0.5 && t.right <= s.right + 0.5 && t.top >= s.top - 3 && t.bottom <= s.bottom + 3), 'labels crossing': crossing,
    beside: getComputedStyle(document.querySelector('.why')).flexDirection === 'row', answers: [...d.querySelectorAll('.why-answer h3')].map((h) => h.textContent), sources: d.querySelectorAll('.why-from a[href^="https://"]').length,
    see: (d.querySelector('.why-answer .why-see') || {}).textContent || null, also: [...d.querySelectorAll('.why-also .link')].map((a) => a.textContent), focus: document.activeElement ? document.activeElement.id || document.activeElement.textContent.slice(0, 24) : null }; }"""
PLATES_ON = "document.getElementById('plates').getAttribute('aria-busy') === null && !document.getElementById('plates-legend').hidden"


def why_cards(browser, base):
    rows = []
    for (w, h), touch in (((390, 844), True), ((320, 568), True), ((844, 390), True), ((820, 1180), True), ((1280, 720), False)):
        ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, has_touch=touch, is_mobile=touch, reduced_motion='reduce')
        page = ctx.new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)[:160]))
        page.goto(base)
        ready(page)
        page.wait_for_timeout(600)
        page.click('#plates')
        page.wait_for_function(PLATES_ON, timeout=20000)
        page.wait_for_timeout(300)
        keys = page.evaluate("""() => [...document.querySelectorAll('.key-why')].filter((b) => b.getClientRects().length).map((b) => { const r = b.getBoundingClientRect(); return { opens: b.dataset.why, says: b.textContent, tall: Math.round(r.height), wide: Math.round(r.width) }; })""")
        cards = {}
        for key in [k['opens'] for k in keys]:
            page.click(f'.key-why[data-why={key}]')
            page.wait_for_timeout(350)
            cards[key] = page.evaluate(WHY_CARD)
            page.click('#close-why')
            page.wait_for_timeout(150)
            cards[key]['focus after closing'] = page.evaluate("document.activeElement.dataset.why || document.activeElement.id")
        row = {'screen': f'{w}x{h}', 'words in the key that open a card': keys, 'cards': cards}
        checks = {}
        if keys:
            # from the trench's card to the collision's, in the same sheet, and on to the story it offers
            page.click('.key-why[data-why=trench]')
            page.wait_for_timeout(300)
            page.click('.why-also .link:text-is("Collision")')
            page.wait_for_timeout(350)
            cards['collision'] = page.evaluate(WHY_CARD)
            page.click('.why-answer .why-see')
            page.wait_for_timeout(1200)
            row['the collision card’s link'] = page.evaluate("({ card: document.getElementById('why').open, story: window.driftingPlates.state.story ? window.driftingPlates.state.story.story.key : null })")
            page.click('#story-leave')
            page.wait_for_timeout(600)
            if page.is_visible('#go-today'):
                page.click('#go-today')
                page.wait_for_timeout(900)
            # the ridge's card turns the ages on
            if not page.evaluate(PLATES_ON):
                page.click('#plates')
                page.wait_for_function(PLATES_ON, timeout=20000)
            page.click('.key-why[data-why=ridge]')
            page.wait_for_timeout(300)
            page.click('.why-answer .why-see')
            page.wait_for_function(KEY_SHOWN, timeout=20000)
            page.wait_for_timeout(400)
            row['the ridge card’s link'] = page.evaluate("({ card: document.getElementById('why').open, ages: window.driftingPlates.globe.uniforms.uFloor.value })")
            page.click('.key-why[data-why=ridge]')
            page.wait_for_timeout(300)
            row['the ridge card with the ages already on'] = {'offers them': page.evaluate(WHY_CARD)['see']}
            page.click('#close-why')
            checks.update({
                'Ridge, Trench and Fault in the key each open a card, 24 px tall to press': [k['opens'] for k in keys] == ['ridge', 'trench', 'fault'] and all(k['tall'] >= 24 for k in keys),
                'closing a card hands the keyboard back to the word that opened it': all(cards[k]['focus after closing'] == k for k in ('ridge', 'trench', 'fault')),
                'the trench’s card leads on to the collision’s, in the same sheet': cards['collision']['title'] == 'Collision' and cards['collision']['focus'] == 'close-why',
                'the collision’s card starts the story of India’s run': row['the collision card’s link'] == {'card': False, 'story': 'india'},
                'the ridge’s card turns the sea floor’s ages on, and does not offer them once they show': row['the ridge card’s link'] == {'card': False, 'ages': 1} and row['the ridge card with the ages already on']['offers them'] is None,
            })
        # a story that tells of one of these things leads on to its card, which offers no way out of the story.
        # From the rift's card the others are walked in the same sheet, so every card is opened on a screen with no key too
        walked = []

        def walk(page=page, cards=cards, walked=walked):
            for title, key in (('Ridge', 'ridge'), ('Fault', 'fault'), ('Ridge', None), ('Trench', 'trench'), ('Collision', 'collision'), ('Trench', None), ('Island arc', 'arc'), ('Hotspot chain', 'hotspot')):
                page.click(f'.why-also .link:text-is("{title}")')
                page.wait_for_timeout(300)
                card = page.evaluate(WHY_CARD)
                walked.append(card['title'])
                if key:
                    cards.setdefault(key, card)
                    if key in ('arc', 'hotspot'):
                        cards[key] = card

        in_stories = {}
        for story, key, says, then in (('India', 'collision', 'More on collisions', None), ('Pangaea breaks apart', 'rift', 'More on rift valleys', walk),
                                       ('A sea across Texas', 'shallow-sea', 'More on shallow seas', None), ('Before Pangaea', 'mountains', 'More on mountain belts', None)):
            page.goto('about:blank')
            page.goto(base)
            ready(page)
            page.wait_for_timeout(600)
            page.click('#story-offer')
            page.wait_for_timeout(250)
            page.click(f'.story-row:has-text("{story}")')
            page.wait_for_timeout(900)
            steps = page.evaluate('window.driftingPlates.state.story.story.steps.length')
            told = None
            for i in range(steps):
                if i:
                    page.click('#story-next')
                    page.wait_for_timeout(500)
                if page.is_visible('.story-why'):
                    told = {'step': i + 1, 'says': page.inner_text('.story-why'), 'tall': page.evaluate("Math.round(document.querySelector('.story-why').getBoundingClientRect().height)")}
                    page.click('.story-why')
                    page.wait_for_timeout(350)
                    cards[f'{key}, from the story'] = page.evaluate(WHY_CARD)
                    if then:
                        then()
                    page.click('#close-why')
                    page.wait_for_timeout(150)
                    told['the story goes on'] = page.evaluate("Boolean(window.driftingPlates.state.story) && window.driftingPlates.state.story.index") == i
                    told['as written'] = told['says'] == says
                    break
            in_stories[key] = told
        told = in_stories['collision']
        row['in the story of India’s run'] = told
        row['in the other stories'] = {key: in_stories[key] for key in ('rift', 'shallow-sea', 'mountains')}
        row['from the rift’s card, card to card'] = walked
        # a place that lay under a shallow sea says so in its own sentence, and those words open the card
        page.goto('about:blank')
        page.goto(base + '#t=90&p=29.424,-98.494')
        ready(page)
        page.wait_for_function("document.querySelector('#readout-main .why-inline')", timeout=20000)
        page.wait_for_timeout(600)
        words = page.evaluate("""() => { const m = document.getElementById('readout-main'), a = m.querySelector('.why-inline'), r = a.getBoundingClientRect(), s = getComputedStyle(a), p = getComputedStyle(m);
          return { sentence: m.textContent, link: a.textContent, role: a.tagName.toLowerCase(), opens: a.getAttribute('aria-haspopup'), 'as the sentence': s.fontSize === p.fontSize && s.fontWeight === p.fontWeight && s.fontFamily === p.fontFamily,
            underlined: s.textDecorationLine.includes('underline'), lines: a.getClientRects().length, tall: Math.round(r.height) }; }""")
        page.click('.why-inline')
        page.wait_for_timeout(350)
        cards['shallow-sea'] = page.evaluate(WHY_CARD)
        page.click('#close-why')
        page.wait_for_timeout(150)
        words['focus after closing'] = page.evaluate("document.activeElement.className")
        page.click('.why-inline')
        page.wait_for_timeout(300)
        page.click('.why-answer .why-see')
        page.wait_for_timeout(1200)
        words['the card’s link'] = page.evaluate("({ card: document.getElementById('why').open, story: window.driftingPlates.state.story ? window.driftingPlates.state.story.story.key : null })")
        row['in a place’s own sentence'] = words
        ctx.close()
        row['errors'] = errors
        every = list(cards.values())
        others = row['in the other stories']
        checks.update({
            'every one of the nine cards was opened': sorted({c['title'] for c in every}) == sorted(['Ridge', 'Trench', 'Fault', 'Collision', 'Hotspot chain', 'Mountain belt', 'Rift valley', 'Island arc', 'Shallow sea']),
            'a story that tells of a rift, a shallow sea or a mountain belt leads on to its card, and goes on after': all(others[k] and others[k]['as written'] and others[k]['the story goes on']
                                                                                                                       and cards[f'{k}, from the story']['see'] is None for k in others),
            'one card leads to the next in the same sheet, from the rift’s to the hotspot chain’s': walked == ['Ridge', 'Fault', 'Ridge', 'Trench', 'Collision', 'Trench', 'Island arc', 'Hotspot chain'],
            'a place that lay under a shallow sea says so in words that open the card, set as the sentence is': words['link'] == 'a shallow sea' and words['role'] == 'button' and words['opens'] == 'dialog'
                and words['as the sentence'] and words['underlined'] and cards['shallow-sea']['title'] == 'Shallow sea',
            'closing that card hands the keyboard back to the words, and its link starts the story of a sea across Texas': 'why-inline' in words['focus after closing'] and words['the card’s link'] == {'card': False, 'story': 'texas-sea'},
            'a phone on its side has no key, and so no word to press': bool(keys) == (not (w >= 540 and h <= 519)),
            'every card opens on the screen, no wider than it': all(c['open'] and c['on_screen'] and c['wide'] <= 0 for c in every),
            'its drawing fits the card, with labels 10 px or larger that stay inside it and clear of each other': all(c['drawing in the card'] and c['label px'] >= 10 and c['labels in the drawing'] and c['labels crossing'] == 0 for c in every),
            'three answers in the same order, and its sources': all(c['answers'] == ['What is this?', 'Why does it happen?', 'How do we know?'] and c['sources'] >= 1 for c in every),
            'on a wide screen the drawing stands beside the words': all(c['beside'] == (w >= 800) for c in every),
            'the story’s step leads on to the collision card, which offers no way out of the story': bool(told) and told['says'] == 'More on collisions' and told['the story goes on']
                and cards['collision, from the story']['title'] == 'Collision' and cards['collision, from the story']['see'] is None,
            'no errors on the page': not errors,
        })
        row['checks'] = checks
        row['passed'] = all(checks.values())
        rows.append(row)
    return rows


def judge(m, one_screen=True):
    travel = not m.get('travel_over') and not m.get('more_would_fit')       # the line neither costs the card its buttons nor is held back for nothing
    return m['wide'] <= 0 and m['globe'] >= GLOBE_AT_LEAST and (m['tall'] <= 0 or not one_screen) and travel


def summarize(rows, missed, stories):
    """The record that is kept: one line a screen, and each view where something gave."""
    screens = []
    for name in dict.fromkeys(r['screen'] for r in rows):
        mine = [r for r in rows if r['screen'] == name]
        screens.append({
            'screen': name, 'kind': mine[0]['kind'], 'views': len(mine), 'one_screen': mine[0]['one_screen'],
            'page_past_the_screen_by': max(0, max(r['tall'] for r in mine)), 'globe_at_least': min(r['globe'] for r in mine),
            'card_scrolls_inside_itself': {r['view']: r['card_hidden'] for r in mine if r['card_hidden'] > 0},
            # what the card had room to say of a pin's speed and distance, in each view where there is something to say
            'speed_line': {r['view']: r['travel'] for r in mine if r.get('travel') in ('speed and distance', 'speed', 'none')},
        })
    return {'screens_measured': len(screens), 'views': len(VIEWS), 'stories_walked': stories, 'measured': len(rows),
            'rule': {'globe_at_least': GLOBE_AT_LEAST, 'one_screen_from': list(ONE_SCREEN_FROM), 'never_sideways': True},
            'missed': missed, 'passed': not missed, 'screens': screens}


# A place whose card names two moments of its own past: the last time under the sea, and an ice sheet.
LAGOS = '#p=6.455,3.394&c=760&n=Lagos'
# One whose last time under the sea, by the maps, is older than the ground the plate model follows: no link.
MEXICO_CITY = '#p=19.428,-99.128&n=Mexico%20City'
MOMENTS = """() => { const note = document.getElementById('readout-note'), card = document.getElementById('card'), dp = window.driftingPlates;
  const box = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map((v) => Math.round(v * 10) / 10); };
  const links = [...note.querySelectorAll('a.own-moment')];
  const controls = [...document.querySelectorAll('button, input')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.height && getComputedStyle(e).visibility !== 'hidden'; });
  const on = (a) => controls.some((e) => { const r = e.getBoundingClientRect(); return [...a.getClientRects()].some((m) => Math.min(r.right, m.right) - Math.max(r.left, m.left) > 0.5 && Math.min(r.bottom, m.bottom) - Math.max(r.top, m.top) > 0.5); });
  return { text: note.textContent, links: links.map((a) => ({ words: a.textContent, to: a.getAttribute('href'), name: a.getAttribute('aria-label'), on_a_control: on(a) })),
    note: box(note), card: box(card), card_runs_over: card.scrollHeight - card.clientHeight, actions: box(document.querySelector('#pinned .actions')), stage: Math.round(document.getElementById('stage').getBoundingClientRect().height),
    age: dp.state.age, playing: Boolean(dp.state.playing), main: document.getElementById('readout-main').textContent, focus: document.activeElement?.id ?? '', name: document.getElementById('pin-name').textContent }; }"""
LINKS_IN = "document.querySelectorAll('#readout-note a.own-moment').length > 0"
# For up to eight seconds: how many whole ages a frame showed before time came to rest at `age`.
RUN_TO = """(age) => new Promise((done) => { const dp = window.driftingPlates, seen = new Set(), t0 = performance.now();
  const tick = () => { seen.add(Math.round(dp.state.age));
    if ((!dp.state.playing && dp.state.age === age) || performance.now() - t0 > 8000) return done({ ages: seen.size, ms: Math.round(performance.now() - t0), age: dp.state.age });
    requestAnimationFrame(tick); };
  tick(); })"""


def own_moments(browser, base, screens=None):
    """The links in a pinned place's card to the moments it names: there, on no control, and taking no room."""
    rows = []
    for w, h in screens or TODAY_ON:
        touch = w < 1000
        ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, has_touch=touch, is_mobile=touch, reduced_motion='reduce')
        page = ctx.new_page()
        page.goto(base + LAGOS)
        ready(page)
        page.wait_for_function(PIN_MEASURED, timeout=20000)
        page.wait_for_function(LINKS_IN, timeout=20000)
        page.wait_for_timeout(500)
        linked = page.evaluate(MOMENTS)
        # the same card with the links taken out and their words left: every box must be where it was
        page.evaluate("(() => { const n = document.getElementById('readout-note'); n.textContent = n.textContent; })()")
        page.wait_for_timeout(200)
        plain = page.evaluate(MOMENTS)
        row = {'screen': f'{w}x{h}', 'links': [link['words'] for link in linked['links']], 'on a control': any(link['on_a_control'] for link in linked['links']),
               'the same with plain words': all(linked[k] == plain[k] for k in ('text', 'note', 'card', 'card_runs_over', 'actions', 'stage')) and not plain['links']}
        went = {}
        for n, (kind, age, says) in enumerate((('the sea', 15, 'It lay under a shallow sea.'), ('the ice', 445, 'It lay under an ice sheet.'))):
            page.goto('about:blank')
            page.goto(base + LAGOS)
            ready(page)
            page.wait_for_function(LINKS_IN, timeout=20000)
            page.click(f'#readout-note a.own-moment >> nth={n}')
            page.wait_for_timeout(400)
            there = page.evaluate(MOMENTS)
            went[kind] = {'age': there['age'], 'says': there['main'], 'focus': there['focus'], 'links left': len(there['links']),
                          'passed': there['age'] == age and there['main'].endswith(says) and there['focus'] == 'card' and not there['links'] and not there['playing']}
        # and back at today the links are there again
        page.click('#go-today')
        page.wait_for_timeout(500)
        back = page.evaluate(MOMENTS)
        row.update({'pressed': went, 'back at today': [link['words'] for link in back['links']]})
        row['passed'] = bool(row['links'] == ['about 15 million years ago', 'An ice sheet covered it'] and not row['on a control'] and row['the same with plain words']
                             and all(g['passed'] for g in went.values()) and row['back at today'] == row['links'])
        rows.append(row)
        ctx.close()
    return rows


def own_moments_elsewhere(browser, base):
    """What one screen is enough for: a run where motion is allowed, the keyboard, a new tab, a moment the ground does not reach, and a pin placed by location."""
    out = {}
    ctx = browser.new_context(viewport={'width': 1280, 'height': 720}, device_scale_factor=1, geolocation={'latitude': 6.455, 'longitude': 3.394}, permissions=['geolocation'])
    page = ctx.new_page()
    page.goto(base + LAGOS)
    ready(page)
    page.wait_for_function(LINKS_IN, timeout=20000)
    page.wait_for_timeout(1500)
    first = page.evaluate(MOMENTS)
    # where the device allows motion, time runs there: more than one age is shown on the way
    page.click('#readout-note a.own-moment >> nth=1')
    ages = page.evaluate(RUN_TO, 445)
    out['a run where motion is allowed'] = {**ages, 'passed': ages['age'] == 445 and ages['ages'] >= 5 and 1500 <= ages['ms'] <= 5000}
    # by keyboard: the link takes focus in its turn, and Enter presses it
    page.goto('about:blank')
    page.goto(base + LAGOS)
    ready(page)
    page.wait_for_function(LINKS_IN, timeout=20000)
    page.focus('#remove-pin')
    page.keyboard.press('Tab')
    reached = page.evaluate("document.activeElement.textContent")
    page.keyboard.press('Enter')
    arrived = page.evaluate(RUN_TO, 15)
    there = page.evaluate(MOMENTS)
    out['by keyboard'] = {'tab from Remove pin reaches': reached, 'enter goes to': arrived['age'], 'focus': there['focus'],
                          'passed': reached == 'about 15 million years ago' and arrived['age'] == 15 and there['focus'] == 'card'}
    # the link's own address, opened as a new tab would open it
    fresh = ctx.new_page()
    fresh.goto(base + first['links'][1]['to'])
    ready(fresh)
    fresh.wait_for_function(PIN_MEASURED, timeout=20000)
    fresh.wait_for_timeout(800)
    opened = fresh.evaluate(MOMENTS)
    fresh.close()
    out['the address in the link'] = {'address': first['links'][1]['to'], 'name': first['links'][1]['name'], 'opens on': opened['name'], 'at': opened['age'], 'says': opened['main'],
                                      'passed': first['links'][1]['to'] == '#t=445&p=6.455,3.394&c=760&n=Lagos' and first['links'][1]['name'].startswith('An ice sheet covered it: ')
                                      and opened['name'] == 'Lagos' and opened['age'] == 445 and opened['main'].endswith('It lay under an ice sheet.')}
    # a moment older than the ground the plate model follows: the words are there, and are not a link
    page.goto('about:blank')
    page.goto(base + MEXICO_CITY)
    ready(page)
    page.wait_for_function("document.getElementById('readout-note').textContent.includes('last under the sea')", timeout=20000)
    page.wait_for_timeout(600)
    old = page.evaluate(MOMENTS)
    until = page.evaluate("window.driftingPlates.state.pin.until")
    out['a moment older than the ground'] = {'says': old['text'], 'the ground goes back': round(until), 'links': [link['words'] for link in old['links']],
                                             'passed': 'It was last under the sea about 350 million years ago.' in old['text'] and until < 350 and not old['links']}
    # a pin placed by device location: the links are there, and the place is in none of their addresses
    page.goto('about:blank')
    page.goto(base)
    ready(page)
    page.wait_for_timeout(800)
    page.click('#locate')
    page.wait_for_function("!document.getElementById('pinned').hidden && window.driftingPlates.state.playing", timeout=20000)      # a place found this way sets off the first run back
    page.click('#go-today')
    page.wait_for_function(LINKS_IN, timeout=20000)
    mine = page.evaluate(MOMENTS)
    out['a pin placed by location'] = {'addresses': [link['to'] for link in mine['links']],
                                       'passed': len(mine['links']) == 2 and all(link['to'].startswith('#t=') and 'p=' not in link['to'] and 'n=' not in link['to'] for link in mine['links'])}
    ctx.close()
    out['passed'] = all(check['passed'] for check in out.values())
    return out


# A place's own story (site/src/place-story.js). Lagos has seven steps. The second place has the longest name
# on the list of places, and its Pangaea step is the most room a step can take: words that wrap to four lines
# on the narrowest phone over a line of two sources, which wraps there too.
LONGEST_NAME = '#p=43.389,10.436&n=Rosignano%20Solvay-Castiglioncello'
NO_STORY = '#p=34.694,135.502&n=Osaka'          # ground 30 million years old: too short a record for a story
STORY_OFFERED = "document.getElementById('pin-story').getAttribute('role') === 'button'"
NAME = """() => { const dp = window.driftingPlates, link = document.getElementById('pin-story'), name = document.getElementById('pin-name'), card = document.getElementById('card'), mark = link.querySelector('.story-mark');
  const box = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map((v) => Math.round(v * 10) / 10); };
  const shown = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
  const offered = link.getAttribute('role') === 'button';
  const others = [...document.querySelectorAll('button, input, a')].filter((e) => e !== link && !link.contains(e) && shown(e));
  const press = offered ? [...link.getClientRects()] : [];
  const on = others.filter((e) => { const r = e.getBoundingClientRect(); return press.some((m) => Math.min(r.right, m.right) - Math.max(r.left, m.left) > 0.5 && Math.min(r.bottom, m.bottom) - Math.max(r.top, m.top) > 0.5); }).map((e) => e.id || e.textContent.trim().slice(0, 30));
  // the book stands on the line the name's last letter stands on: it never starts a line of its own
  const letters = name.getClientRects(), last = letters[letters.length - 1], book = mark.querySelector('svg').getBoundingClientRect();
  return { offered, can_take_focus: link.tabIndex === 0, says: link.getAttribute('aria-label'), hint: link.title,
    book: getComputedStyle(mark).display === 'none' ? null : { size: [Math.round(book.width), Math.round(book.height)], on_the_names_last_line: book.top < last.bottom && book.bottom > last.top, after_it: Math.round((book.left - last.right) * 10) / 10 },
    press: press.length ? [Math.round(Math.max(...press.map((m) => m.width))), Math.round(Math.min(...press.map((m) => m.height)))] : null, on,
    // what must stay where it is whether or not the name is the way in: the head's own box, and everything under and around it
    boxes: { head: box(document.querySelector('#pinned .pin-head')), remove: box(document.getElementById('remove-pin')),
      main: box(document.getElementById('readout-main')), note: box(document.getElementById('readout-note')), actions: box(document.querySelector('#pinned .actions')), card: box(card),
      stage: box(document.getElementById('stage')) }, card_runs_over: card.scrollHeight - card.clientHeight, lines: letters.length,
    color: getComputedStyle(link).color, underline: getComputedStyle(name).textDecorationLine }; }"""
STEP = """() => { const dp = window.driftingPlates, s = dp.state, card = document.getElementById('card'); const vis = (id) => !document.getElementById(id).hidden;
  return { face: vis('story') ? 'story' : vis('pinned') ? 'pinned' : 'pick', title: document.getElementById('story-title').textContent, count: document.getElementById('story-count').textContent,
    text: document.getElementById('story-text').textContent, sources: [...document.querySelectorAll('#story-from a')].map((a) => a.textContent), next: document.getElementById('story-next').textContent,
    away: vis('story') && !document.getElementById('story-away').hidden, age: s.age, playing: Boolean(s.playing), pin: s.pin ? s.pin.name : null, key: s.story ? s.story.story.key : null,
    focus: document.activeElement ? document.activeElement.id : '', main: document.getElementById('readout-main').textContent, link: location.hash,
    tall: document.documentElement.scrollHeight - innerHeight, wide: document.documentElement.scrollWidth - innerWidth, card_hidden: Math.max(0, card.scrollHeight - card.clientHeight),
    globe: Math.round(document.getElementById('stage').getBoundingClientRect().height) }; }"""
LAGOS_STEPS = ['Start 1 billion years ago', '445 million years ago an ice sheet covers Lagos', '425 million years ago Lagos is about 87° south', '250 million years ago most of the world’s land is one continent, Pangaea.',
               '66 million years ago, on the dinosaurs’ last day,', '15 million years ago Lagos lies under a shallow sea.', 'Today Lagos is about 6° north of the equator.']


def walk(page, limit=10):
    """Every step of the story on show, from the one it is on to the last: what each says and the room it takes."""
    steps = []
    while True:
        page.wait_for_timeout(600)
        steps.append(page.evaluate(STEP))
        if steps[-1]['next'] != 'Next' or len(steps) >= limit:
            return steps
        page.click('#story-next')


def place_story(browser, base, screens=None):
    """A pinned place's own story: its name is the way in and moves nothing, and every step fits."""
    rows = []
    for w, h in screens or TODAY_ON:
        touch = w < 1000
        upright = h > w
        ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, has_touch=touch, is_mobile=touch, reduced_motion='reduce')
        page = ctx.new_page()
        row = {'screen': f'{w}x{h}'}
        for place, link in (('Lagos', LAGOS), ('the longest name', LONGEST_NAME)):
            page.goto('about:blank')
            page.goto(base + link)
            ready(page)
            page.wait_for_function(PIN_MEASURED, timeout=20000)
            page.wait_for_function(STORY_OFFERED, timeout=20000)
            page.wait_for_timeout(500)
            linked = page.evaluate(NAME)
            # the same card with the name a plain name, as for a place with no story: the head and every box under it must be where they were
            page.evaluate("(() => { const link = document.getElementById('pin-story'); link.dataset.was = link.getAttribute('aria-label'); for (const a of ['role', 'tabindex', 'aria-label']) link.removeAttribute(a); })()")
            page.wait_for_timeout(200)
            plain = page.evaluate(NAME)
            page.evaluate("(() => { const link = document.getElementById('pin-story'); link.setAttribute('role', 'button'); link.tabIndex = 0; link.setAttribute('aria-label', link.dataset.was); delete link.dataset.was; })()")
            page.wait_for_timeout(100)
            page.click('#pin-story')
            steps = walk(page)
            worst = {'tall': max(s['tall'] for s in steps), 'wide': max(s['wide'] for s in steps), 'globe': min(s['globe'] for s in steps), 'card_hidden': max(s['card_hidden'] for s in steps)}
            # A phone on its side shows the card beside the globe, and a long step scrolls inside it there, as a long
            # step of a written story does. Everywhere else the whole step is in sight, down to its buttons.
            one_screen = not upright or (w >= ONE_SCREEN_FROM[0] and h >= ONE_SCREEN_FROM[1])
            in_sight = worst['wide'] <= 0 and (not one_screen or worst['tall'] <= 0) and (not upright or worst['globe'] >= GLOBE_AT_LEAST) and (worst['card_hidden'] == 0 or (touch and not upright) or not one_screen)
            page.click('#story-next')
            page.wait_for_timeout(500)
            after = page.evaluate(STEP)
            mine = {'the way in': {k: linked[k] for k in ('offered', 'can_take_focus', 'says', 'hint', 'book', 'press', 'on')},
                    'the same with a plain name': linked['boxes'] == plain['boxes'] and linked['card_runs_over'] == plain['card_runs_over'] and not plain['offered'] and plain['book'] is None,
                    'steps': len(steps), 'the worst step': worst, 'every step in sight': in_sight,
                    'after the last': {k: after[k] for k in ('face', 'pin', 'age', 'focus')}}
            book = linked['book'] or {}
            mine['passed'] = bool(linked['offered'] and linked['can_take_focus'] and linked['says'].endswith(f': its story, in {WORDS[len(steps)]} steps') and linked['press'][0] >= 24 and linked['press'][1] >= 24
                                  and book.get('size') == [14, 14] and book.get('on_the_names_last_line') and 0 <= book.get('after_it', -1) <= 8
                                  and not linked['on'] and linked['underline'] == 'underline' and plain['underline'] == 'none' and mine['the same with a plain name'] and in_sight
                                  and steps[0]['face'] == 'story' and steps[0]['count'] == f'Step 1 of {len(steps)}' and steps[0]['focus'] == 'story-next' and steps[-1]['next'] == 'Done' and steps[-1]['age'] == 0
                                  and all(len(s['text']) <= 140 and s['sources'] and not s['playing'] for s in steps)
                                  and after['face'] == 'pinned' and after['age'] == 0 and after['focus'] == 'card' and after['pin'] == steps[0]['pin'])
            if place == 'Lagos':
                mine['says'] = [s['text'] for s in steps]
                mine['passed'] = mine['passed'] and steps[0]['title'] == 'Lagos through time' and len(steps) == 7 and all(s['text'].startswith(start) for s, start in zip(steps, LAGOS_STEPS)) \
                    and [s['age'] for s in steps] == [1000, 445, 425, 250, 66, 15, 0] and steps[3]['sources'] == ['National Park Service', 'Cao and others, 2024']
            else:
                mine['passed'] = mine['passed'] and steps[0]['title'] == 'This place through time' and max(len(s['sources']) for s in steps) == 2
            row[place] = mine
        row['passed'] = row['Lagos']['passed'] and row['the longest name']['passed']
        rows.append(row)
        ctx.close()
    return rows


WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
SHEET_ROWS = "[...document.querySelectorAll('#moment-list .story-row')].map((r) => r.textContent)"
# how many written stories the site has: the list shows that many rows, and one more for a pinned place's own
WRITTEN = len(re.findall(r"\n    key: '", (SITE / 'src' / 'stories.js').read_text(encoding='utf-8')))


def place_story_elsewhere(browser, base):
    """What one screen is enough for: a run with motion, the keyboard, the list, another pin dropped midway, a written story over the pin, a place with no story, a pin placed by location, a written story's last button."""
    out = {}
    ctx = browser.new_context(viewport={'width': 1280, 'height': 720}, device_scale_factor=1, geolocation={'latitude': 6.455, 'longitude': 3.394}, permissions=['geolocation'])
    page = ctx.new_page()

    def pinned(link):
        page.goto('about:blank')
        page.goto(base + link)
        ready(page)
        page.wait_for_function(PIN_MEASURED, timeout=20000)
        page.wait_for_function(STORY_OFFERED, timeout=20000)
        page.wait_for_timeout(600)

    # where the device allows motion, time runs to a step: more than one age is shown on the way, in a few seconds
    pinned(LAGOS)
    page.click('#pin-story')
    ages = page.evaluate(RUN_TO, 1000)
    there = page.evaluate(STEP)
    out['a run where motion is allowed'] = {**ages, 'passed': ages['age'] == 1000 and ages['ages'] >= 20 and 2500 <= ages['ms'] <= 6500 and there['face'] == 'story' and there['pin'] == 'Lagos'}
    # leaving midway keeps the place pinned and the time where it stands
    page.click('#story-next')
    page.evaluate(RUN_TO, 445)
    page.click('#story-leave')
    page.wait_for_timeout(500)
    left = page.evaluate(STEP)
    out['leaving midway'] = {k: left[k] for k in ('face', 'pin', 'age', 'main', 'focus')}
    out['leaving midway']['passed'] = left['face'] == 'pinned' and left['pin'] == 'Lagos' and left['age'] == 445 and left['main'].endswith('It lay under an ice sheet.') and left['focus'] == 'card'
    ctx.close()

    ctx = browser.new_context(viewport={'width': 1280, 'height': 720}, device_scale_factor=1, geolocation={'latitude': 6.455, 'longitude': 3.394}, permissions=['geolocation'], reduced_motion='reduce')
    page = ctx.new_page()
    # by keyboard: the name is the card's first stop, Enter starts the story and each Enter after it goes on
    pinned(LAGOS)
    page.focus('#pin-story')
    page.keyboard.press('Tab')
    after_name = page.evaluate("document.activeElement.id")
    page.focus('#pin-story')
    page.keyboard.press('Enter')
    page.wait_for_timeout(500)
    started = page.evaluate(STEP)
    for _ in range(7):
        page.keyboard.press('Enter')
        page.wait_for_timeout(300)
    done = page.evaluate(STEP)
    # Space presses it as it comes up, as it does a button, and is not also the page's key for play and stop
    page.focus('#pin-story')
    page.keyboard.down('Space')
    page.wait_for_timeout(300)
    held = page.evaluate("(() => { const s = window.driftingPlates.state; return { target: s.target, playing: Boolean(s.playing), in_story: Boolean(s.story) }; })()")
    page.keyboard.up('Space')
    page.wait_for_timeout(500)
    spaced = page.evaluate(STEP)
    page.click('#story-leave')
    page.wait_for_timeout(300)
    role = page.evaluate("[document.getElementById('pin-story').getAttribute('role'), document.getElementById('pin-story').tabIndex]")
    out['by keyboard'] = {'tab from the name reaches': after_name, 'enter starts': started['count'], 'focus then': started['focus'], 'seven more': [done['face'], done['age'], done['focus']],
                          'while space is down': held, 'space starts': spaced['count'], 'it is a': role,
                          'passed': after_name == 'remove-pin' and started['count'] == 'Step 1 of 7' and started['focus'] == 'story-next' and done['face'] == 'pinned' and done['age'] == 0 and done['focus'] == 'card'
                          and held == {'target': 0, 'playing': False, 'in_story': False} and spaced['count'] == 'Step 1 of 7' and spaced['tall'] <= 0 and role == ['button', 0]}
    # the list of stories has the place's own first, and it starts from there
    if page.is_visible('#go-today'):
        page.click('#go-today')
        page.wait_for_timeout(400)
    page.click('#open-moments')
    page.wait_for_timeout(400)
    listed = page.evaluate(SHEET_ROWS)
    page.click('#own-story-row')
    page.wait_for_timeout(500)
    from_row = page.evaluate(STEP)
    out['the row in the list'] = {'rows': [text[:60] for text in listed], 'starts': [from_row['key'], from_row['count']],
                                  'passed': WRITTEN >= 4 and len(listed) == WRITTEN + 1 and listed[0] == 'Lagos through timeA story in seven steps. Where it has been, written from its own record.' and from_row['key'] == 'place' and from_row['count'] == 'Step 1 of 7'}
    # Another pin dropped while the story runs: the card says the step has been left, the way back puts the place
    # back as it was, and the story's end leaves it pinned.
    for _ in range(6):
        page.click('#story-next')
        page.wait_for_timeout(300)
    spot = page.evaluate("(() => { const r = document.getElementById('stage').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2 - 90]; })()")
    page.mouse.click(spot[0], spot[1])
    page.wait_for_timeout(900)
    other = page.evaluate(STEP)
    page.click('#story-return')
    page.wait_for_timeout(600)
    back = page.evaluate(STEP)
    page.click('#story-next')
    page.wait_for_timeout(500)
    ended = page.evaluate(STEP)
    # and left while away, the pin dropped last is the visitor's choice, and stays
    page.click('#pin-story')
    page.wait_for_timeout(500)
    page.mouse.click(spot[0], spot[1])
    page.wait_for_timeout(900)
    again = page.evaluate(STEP)
    page.click('#story-leave')
    page.wait_for_timeout(500)
    stayed = page.evaluate(STEP)
    out['another pin dropped midway'] = {'then': [other['pin'], other['away']], 'the way back': [back['pin'], back['away'], back['count']], 'at the end': [ended['face'], ended['pin']],
                                         'dropped again': [again['pin'], again['away']], 'left while away': [stayed['face'], stayed['pin']],
                                         'passed': other['pin'] != 'Lagos' and other['away'] and back['pin'] == 'Lagos' and not back['away'] and back['count'] == 'Step 7 of 7'
                                         and ended['face'] == 'pinned' and ended['pin'] == 'Lagos' and again['away'] and again['pin'] != 'Lagos' and stayed['face'] == 'pinned' and stayed['pin'] == again['pin']}
    # A written story about a place puts its own pin down. The list does not offer that pin's story while it runs,
    # and the visitor's place is back, name and link, when it is left.
    pinned(LAGOS)
    page.click('#open-moments')
    page.wait_for_timeout(300)
    page.click('#moment-list .story-row:has-text("A sea across Texas")')
    page.wait_for_timeout(700)
    texas = page.evaluate(STEP)
    page.click('#open-moments')
    page.wait_for_timeout(300)
    during = page.evaluate(SHEET_ROWS)
    page.click('#close-moments')
    page.click('#story-leave')
    page.wait_for_timeout(600)
    restored = page.evaluate(STEP)
    name = page.evaluate(NAME)
    out['a written story over the pin'] = {'its pin': texas['pin'], 'rows during it': len(during), 'after': [restored['face'], restored['pin']], 'the name is the way in again': name['offered'] and name['says'],
                                           'passed': texas['key'] == 'texas-sea' and texas['pin'] == 'San Antonio' and len(during) == WRITTEN and restored['face'] == 'pinned' and restored['pin'] == 'Lagos'
                                           and name['offered'] and name['book'] is not None and name['says'] == 'Lagos: its story, in seven steps'}
    # a place whose record is too short: a plain name, and no row
    page.goto('about:blank')
    page.goto(base + NO_STORY)
    ready(page)
    page.wait_for_function(PIN_MEASURED, timeout=20000)
    page.wait_for_function("window.driftingPlates.state.pin.sea !== undefined", timeout=20000)
    page.wait_for_timeout(800)
    none = page.evaluate(NAME)
    page.click('#open-moments')
    page.wait_for_timeout(300)
    rows = page.evaluate(SHEET_ROWS)
    page.click('#close-moments')
    until = page.evaluate("window.driftingPlates.state.pin.until")
    page.click('#pin-story')          # a press on a plain name starts nothing
    page.wait_for_timeout(300)
    pressed = page.evaluate(STEP)
    out['a place with too short a record'] = {'the ground goes back': round(until), 'offered': none['offered'], 'can take focus': none['can_take_focus'], 'book': none['book'], 'underline': none['underline'], 'rows': len(rows),
                                              'a press on the name': pressed['face'],
                                              'passed': not none['offered'] and not none['can_take_focus'] and none['book'] is None and none['underline'] == 'none' and none['says'] is None
                                              and len(rows) == WRITTEN and until < 50 and pressed['face'] == 'pinned'}
    # a pin placed by device location has its story too, and the place is in no address while it runs
    page.goto('about:blank')
    page.goto(base)
    ready(page)
    page.wait_for_timeout(800)
    page.click('#locate')
    page.wait_for_function("!document.getElementById('pinned').hidden", timeout=20000)
    page.wait_for_function(STORY_OFFERED, timeout=20000)
    page.click('#pin-story')
    steps = walk(page)
    out['a pin placed by location'] = {'steps': len(steps), 'addresses': sorted({s['link'] for s in steps}),
                                       'passed': len(steps) == 7 and steps[0]['key'] == 'place' and all('p=' not in s['link'] and 'n=' not in s['link'] for s in steps)}

    # A written story's last button goes on to the fork in the future. A story about a place takes its place along:
    # it stays pinned, as the visitor's own from there, so that what comes next is still about the place the story
    # was about. That holds over a pin of the visitor's own, and over one placed by device location, which is then
    # in no address. A story about no one place leaves the visitor's pin as it was.
    def to_last(title):
        page.click('#open-moments')
        page.wait_for_timeout(300)
        page.click(f'#moment-list .story-row:has-text("{title}")')
        page.wait_for_timeout(700)
        return walk(page)[-1]

    def onward():
        page.click('#story-next')
        page.wait_for_function("(() => { const s = window.driftingPlates.state; return !s.story && !s.playing && Math.abs(s.age + 25) < 0.01; })()", timeout=30000)
        page.wait_for_timeout(900)
        return {**page.evaluate(STEP), 'name': page.evaluate(NAME), 'notice': page.evaluate("(() => { const t = document.getElementById('toast'); return t.hidden ? null : t.textContent; })()")}

    to_last('A sea across Texas')          # over the pin placed by location, with that pin's own story still on its last step
    located = onward()
    pinned(LAGOS)
    last = to_last('India')
    india = onward()
    pinned(LAGOS)
    to_last('Pangaea breaks apart')
    pangaea = onward()
    out['a written story’s last button'] = {
        'it says': last['next'],
        'after a story about a place': {'card': india['face'], 'pin': india['pin'], 'age': india['age'], 'the name says': india['name']['says'], 'the card says': india['main'], 'the notice': india['notice'], 'focus': india['focus']},
        'after one over a pin placed by location': {'pin': located['pin'], 'address': located['link']},
        'after a story about no one place': {'card': pangaea['face'], 'pin': pangaea['pin'], 'age': pangaea['age']},
        'passed': last['key'] == 'india' and last['pin'] == 'Nagpur' and last['next'] == 'See what may come next'
        and india['face'] == 'pinned' and india['pin'] == 'Nagpur' and india['age'] == -25 and india['focus'] == 'card'
        and india['name']['offered'] and india['name']['says'].startswith('Nagpur: its story, in ') and india['main'].startswith('25 million years ahead') and 'Nagpur' in india['main']
        and (india['notice'] or '').startswith('Four scenarios part here.')
        and located['pin'] == 'San Antonio' and 'n=San%20Antonio' in located['link'] and '6.4' not in located['link'] and '3.39' not in located['link'] and 'Lagos' not in located['link']
        and pangaea['face'] == 'pinned' and pangaea['pin'] == 'Lagos' and pangaea['age'] == -25}
    ctx.close()
    out['passed'] = all(check['passed'] for check in out.values())
    return out


def main():
    stories = '--stories' in sys.argv[1:]
    only = {tuple(map(int, a.split('x'))) for a in sys.argv[1:] if re.fullmatch(r'\d+x\d+', a)}
    build_site()
    server, base, log = serve()
    rows, missed = [], []
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(args=SOFTWARE)
            for kind, sizes in (('phone', PHONES), ('phone on its side', ON_THEIR_SIDE), ('tablet', TABLETS), ('computer', COMPUTERS)):
                for w, h in sizes:
                    if only and (w, h) not in only:
                        continue
                    touch = kind != 'computer'
                    one_screen = kind != 'phone' or (w >= ONE_SCREEN_FROM[0] and h >= ONE_SCREEN_FROM[1])
                    ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, has_touch=touch, is_mobile=touch, reduced_motion='reduce')
                    page = ctx.new_page()
                    for name, link, presses in VIEWS:
                        page.goto('about:blank')
                        page.goto(base + link)
                        ready(page)
                        page.wait_for_function(PIN_MEASURED, timeout=20000)
                        page.wait_for_timeout(500)
                        pressed = []
                        for selector in presses:
                            if page.is_visible(selector) and page.is_enabled(selector):      # on a wide screen the period's note is always open
                                page.click(selector)
                                page.wait_for_timeout(400)
                                pressed.append(selector)
                        # The ages are fetched when first asked for, and their key comes with them. A phone on its side
                        # has no switch for them, and the view there is the plates view as it stands.
                        if '#floor-age' in pressed or '#floor-age-small' in pressed:
                            page.wait_for_function(KEY_SHOWN, timeout=20000)
                            page.wait_for_timeout(300)
                        m = page.evaluate(MEASURE)
                        row = {'screen': f'{w}x{h}', 'kind': kind, 'view': name, **m, 'one_screen': one_screen, 'fits': judge(m, one_screen)}
                        rows.append(row)
                        if not row['fits']:
                            missed.append(row)
                    if stories and kind == 'phone':
                        page.goto('about:blank')
                        page.goto(base)
                        ready(page)
                        page.wait_for_timeout(700)
                        count = page.evaluate("document.querySelectorAll('.story-row').length") or 4
                        for n in range(count):
                            page.click('#story-offer' if page.is_visible('#story-offer') else '#open-moments')
                            page.wait_for_timeout(250)
                            page.click(f'.story-row >> nth={n}')
                            page.wait_for_timeout(900)
                            steps = page.evaluate('window.driftingPlates.state.story.story.steps.length')
                            worst = {'tall': -10 ** 6, 'wide': -10 ** 6, 'globe': 10 ** 6, 'card_hidden': 0}
                            for i in range(steps):
                                if i:
                                    page.click('#story-next')
                                    page.wait_for_timeout(700)
                                # a step told with the sea floor's ages is measured with their key on the page: the picture of ages may take a moment to come
                                if page.evaluate("Boolean(window.driftingPlates.state.story.story.steps[window.driftingPlates.state.story.index].floor) && !matchMedia('(min-width: 540px) and (max-height: 519px)').matches"):
                                    page.wait_for_function(KEY_SHOWN, timeout=20000)
                                    page.wait_for_timeout(200)
                                m = page.evaluate(MEASURE)
                                worst = {'tall': max(worst['tall'], m['tall']), 'wide': max(worst['wide'], m['wide']), 'globe': min(worst['globe'], m['globe']),
                                         'card_hidden': max(worst['card_hidden'], m['card_hidden'])}
                            row = {'screen': f'{w}x{h}', 'kind': kind, 'view': f'story {n + 1}, the worst of its {steps} steps', **worst, 'one_screen': one_screen, 'fits': judge(worst, one_screen)}
                            rows.append(row)
                            if not row['fits']:
                                missed.append(row)
                            page.click('#story-leave')
                            page.wait_for_timeout(300)
                            if page.is_visible('#go-today'):
                                page.click('#go-today')
                                page.wait_for_timeout(500)
                        # And a pinned place's own story: for the place every view here pins, and for the place whose
                        # steps take the most room. Its steps are held to more than a written story's: on a phone that
                        # shows the page in one screen, nothing of the card may be out of sight either.
                        for label, link in (('the pinned place’s own story', f'#{PIN}'), ('the own story of the longest name', LONGEST_NAME)):
                            page.goto('about:blank')
                            page.goto(base + link)
                            ready(page)
                            page.wait_for_function(PIN_MEASURED, timeout=20000)
                            page.wait_for_function(STORY_OFFERED, timeout=20000)
                            page.wait_for_timeout(400)
                            page.click('#pin-story')
                            steps = walk(page)
                            worst = {'tall': max(s['tall'] for s in steps), 'wide': max(s['wide'] for s in steps), 'globe': min(s['globe'] for s in steps), 'card_hidden': max(s['card_hidden'] for s in steps)}
                            row = {'screen': f'{w}x{h}', 'kind': kind, 'view': f'{label}, the worst of its {len(steps)} steps', **worst, 'one_screen': one_screen,
                                   'fits': judge(worst, one_screen) and (worst['card_hidden'] == 0 or not one_screen)}
                            rows.append(row)
                            if not row['fits']:
                                missed.append(row)
                    ctx.close()
                    if not one_screen:
                        print(f'  smaller than {ONE_SCREEN_FROM[0]}x{ONE_SCREEN_FROM[1]}: the page may scroll down, by up to {max(r["tall"] for r in rows if r["screen"] == f"{w}x{h}")} here')
                    scrolls = [r for r in rows if r['screen'] == f'{w}x{h}' and r['card_hidden'] > 0]
                    if scrolls:
                        print(f'  the card scrolls inside itself in {len(scrolls)}: ' + ', '.join(f"{r['view']} ({r['card_hidden']})" for r in scrolls))
                    sys.stdout.flush()
                    print(f'{kind} {w}x{h}: ' + ('fits in every view' if not [r for r in missed if r['screen'] == f'{w}x{h}'] else
                          '; '.join(f"{r['view']} (tall {r['tall']}, wide {r['wide']}, globe {r['globe']})" for r in missed if r['screen'] == f'{w}x{h}')))
            resized = refits(browser, base) if not only or '--resized' in sys.argv[1:] else None
            today = back_to_today(browser, base) if not only or '--today' in sys.argv[1:] else None
            moments = (own_moments(browser, base), own_moments_elsewhere(browser, base)) if not only or '--moments' in sys.argv[1:] else None
            story = (place_story(browser, base), place_story_elsewhere(browser, base)) if not only or '--story' in sys.argv[1:] else None
            floor = (sea_floor_age(browser, base, log), sea_floor_colors(browser, base), sea_floor_turned(browser, base), sea_floor_in_a_story(browser, base), sea_floor_under_a_pin(browser, base)) if not only or '--floor' in sys.argv[1:] else None
            ground = ground_begins(browser, base) if not only or '--ground' in sys.argv[1:] else None
            strips = strip_begins(browser, base) if not only or '--strip' in sys.argv[1:] else None
            sheet = sheet_of_moments(browser, base) if not only or '--sheet' in sys.argv[1:] else None
            why = why_cards(browser, base) if not only or '--why' in sys.argv[1:] else None
            browser.close()
    finally:
        server.shutdown()
    result = summarize(rows, missed, stories)
    if resized is not None:
        result['a_screen_that_changes_size'] = resized
        result['passed'] = result['passed'] and all(r['passed'] for r in resized)
        for r in resized:
            print(f"{r['from']} to {r['to']} and back: " + ('the line is fitted again both ways' if r['passed'] else f'NOT fitted again: {r}'))
    if today is not None:
        result['back_to_today'] = today
        result['passed'] = result['passed'] and all(r['passed'] for r in today)
        for r in today:
            print(f"back to today on {r['screen']}: " + (f"there when wanted, {r['nearest']['gap']} px from {r['nearest']['what']}, the globe {r['globe with it']} px with it and {r['globe without it']} without"
                                                          if r['passed'] else f'MISSED: {r}'))
    if moments is not None:
        result['own_moments'] = {'screens': moments[0], 'elsewhere': moments[1]}
        result['passed'] = result['passed'] and all(r['passed'] for r in moments[0]) and moments[1]['passed']
        for r in moments[0]:
            print(f"a place's own moments on {r['screen']}: " + ('two links, on no control, and every box where it was without them; each goes where it says' if r['passed'] else f'MISSED: {r}'))
        for name, check in moments[1].items():
            if isinstance(check, dict):
                print(f"  {name}: " + ('passed' if check['passed'] else f'MISSED: {check}'))
    if story is not None:
        result['place_story'] = {'screens': story[0], 'elsewhere': story[1]}
        result['passed'] = result['passed'] and all(r['passed'] for r in story[0]) and story[1]['passed']
        for r in story[0]:
            lagos, longest = r['Lagos'], r['the longest name']
            print(f"a place's own story on {r['screen']}: " + (f"the name and its book are the way in ({lagos['the way in']['press'][0]} by {lagos['the way in']['press'][1]} px to press) and move nothing under them; "
                                                               f"{lagos['steps']} and {longest['steps']} steps, each in sight" if r['passed'] else f'MISSED: {r}'))
        for name, check in story[1].items():
            if isinstance(check, dict):
                print(f"  {name}: " + ('passed' if check['passed'] else f'MISSED: {check}'))
    if floor is not None:
        result['sea_floor_age'] = {'screens': floor[0], 'colors': floor[1], 'a phone turned on its side': floor[2], 'in a story': floor[3], 'under a pin': floor[4]}
        result['passed'] = result['passed'] and all(r['passed'] for r in floor[0]) and floor[1]['passed'] and floor[2]['passed'] and floor[3]['passed'] and all(r['passed'] for r in floor[4])
        for r in floor[0]:
            print(f"sea-floor age on {r['screen']}: " + ((f"a button on the stage, {r['clear of the globe by']} px clear of the globe" if r['where'] == 'floor-age' else "a link at the end of the plates view's key")
                                                         + f", {r['tall']} px tall; pressing it brings the key and the colors, and the globe stays {r['globe with them']} px"
                                                         + (f"; the page is {r['page taller by']} px longer" if r['page taller by'] > 0 else '') if r['passed'] else f'MISSED: {r}'))
        print('a phone turned on its side with the ages on: ' + ('they are put away with the keys, and come back when it is upright again' if floor[2]['passed'] else f'MISSED: {floor[2]}'))
        for name, run in ((k, v) for k, v in floor[3].items() if isinstance(v, dict)):
            print(f'a story begun {name}: ' + (f"steps {run['steps with the key and the colors']} of the {run['steps']} of “{run['story']}” are told with the ages, as written, with no switch at any step, and the view is as it was when the story is left" if run['passed'] else f'MISSED: {run}'))
        for r in floor[4]:
            for place in r['places']:
                print(f"  the age under a pin on {r['screen']}, {place['place']}: " + ((f"“{place['the card should say']}”" if place['the card should say'] else 'no age, and the card is as it was') if place['passed']
                                                                                   else 'MISSED: ' + ', '.join(k for k, v in place['checks'].items() if not v) + f" {place}"))
        for r in floor[1]['spots'] + [floor[1]['an earlier time']]:
            print(f"  {r['spot']}{', ' + r['shown'] if 'shown' in r else ''}: " + (f"drawn in the color of {r['reads as']['age']} million years, for {r.get('age then', r['age today'])}" if r['passed'] else f'MISSED: {r}'))
        for r in floor[1]['no age']:
            print(f"  {r['spot']}: " + ('a plain tone' if r['passed'] else f'MISSED: {r}'))
    if ground is not None:
        result['where_the_ground_begins'] = ground
        result['passed'] = result['passed'] and all(r['passed'] for r in ground)
        for r in ground:
            print(f"where the ground begins, {r['place']} on {r['screen']}, motion {r['motion']}: " + (f"formed {r['its ground formed']} million years ago; the run stops at {r['the run stopped at']}, the card says so and the button is gone" if r['passed'] else f'MISSED: {r}'))
    if strips is not None:
        result['where_the_strip_begins'] = strips
        result['passed'] = result['passed'] and all(r['passed'] for r in strips)
        for r in strips:
            mark = r['places']['San Antonio']['the mark']
            print(f"a place's strip on {r['screen']}: " + ("it starts where the ground begins, with the mark ending there; the key names the hatching; "
                                                           + ('ground older than the maps has a mark of its own' if mark else 'no room for a mark beside ground older than the maps') if r['passed']
                                                           else 'MISSED: ' + ', '.join(k for k, v in r['checks'].items() if not v) + f" {r['places']}"))
    if sheet is not None:
        result['the_sheet_of_moments'] = sheet
        result['passed'] = result['passed'] and all(r['passed'] for r in sheet)
        for r in sheet:
            lists = r['opened from the time']['lists']
            print(f"the sheet of moments on {r['screen']}: " + (f"{lists.count('moment')} moments, then {lists.count('story')} stories under their heading; the way down reaches them; “Show me a story” lists the stories alone"
                                                                if r['passed'] else 'MISSED: ' + ', '.join(k for k, v in r['checks'].items() if not v) + f" {r}"))
    if why is not None:
        result['why_cards'] = why
        result['passed'] = result['passed'] and all(r['passed'] for r in why)
        for r in why:
            cards = r['cards']
            print(f"why cards on {r['screen']}: " + (f"{len(cards)} opened, each on the screen with its drawing and three answers; labels {min(c['label px'] for c in cards.values())} px or larger; "
                                                    + (f"the key's {len(r['words in the key that open a card'])} words, other cards, four stories and a place's sentence lead to them" if r['words in the key that open a card'] else "no key here: four stories, a place's sentence and other cards lead to them")
                                                    if r['passed'] else 'MISSED: ' + ', '.join(k for k, v in r['checks'].items() if not v) + f" {r}"))
    if not only:
        write_json(RESULTS / 'sizes.json', result)
    print(f"{len(rows)} views measured on {result['screens_measured']} screens: " + ('all fit' if not missed else f'{len(missed)} do not fit'))
    return result


if __name__ == '__main__':
    sys.exit(0 if main()['passed'] else 1)
