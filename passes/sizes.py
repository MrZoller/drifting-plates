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
"""
import re
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from common import RESULTS, SOFTWARE, build_site, ready, serve, write_json  # noqa: E402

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
    ('the past, no pin', '#t=90', []),
    ('the past with a pin', f'#t=90&{PIN}', []),
    ('the deep past with a pin', f'#t=450&{PIN}', []),
    ('before the maps, with a pin', f'#t=750&{PIN}', []),
    ('the plates view with its key', '#t=90', ['#plates']),
    ('the plates view with a pin', f'#t=90&{PIN}', ['#plates']),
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


def main():
    stories = '--stories' in sys.argv[1:]
    only = {tuple(map(int, a.split('x'))) for a in sys.argv[1:] if re.fullmatch(r'\d+x\d+', a)}
    build_site()
    server, base, _ = serve()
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
                        for selector in presses:
                            if page.is_visible(selector) and page.is_enabled(selector):      # on a wide screen the period's note is always open
                                page.click(selector)
                                page.wait_for_timeout(400)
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
            browser.close()
    finally:
        server.shutdown()
    result = summarize(rows, missed, stories)
    if resized is not None:
        result['a_screen_that_changes_size'] = resized
        result['passed'] = result['passed'] and all(r['passed'] for r in resized)
        for r in resized:
            print(f"{r['from']} to {r['to']} and back: " + ('the line is fitted again both ways' if r['passed'] else f'NOT fitted again: {r}'))
    if not only:
        write_json(RESULTS / 'sizes.json', result)
    print(f"{len(rows)} views measured on {result['screens_measured']} screens: " + ('all fit' if not missed else f'{len(missed)} do not fit'))
    return result


if __name__ == '__main__':
    sys.exit(0 if main()['passed'] else 1)
