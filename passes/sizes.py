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
            today = back_to_today(browser, base) if not only or '--today' in sys.argv[1:] else None
            moments = (own_moments(browser, base), own_moments_elsewhere(browser, base)) if not only or '--moments' in sys.argv[1:] else None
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
    if not only:
        write_json(RESULTS / 'sizes.json', result)
    print(f"{len(rows)} views measured on {result['screens_measured']} screens: " + ('all fit' if not missed else f'{len(missed)} do not fit'))
    return result


if __name__ == '__main__':
    sys.exit(0 if main()['passed'] else 1)
