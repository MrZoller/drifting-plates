"""The draw pass: "Pick one for me", a place drawn for a visitor who has none in mind.

Unit tests hold which places can be drawn and how the draw spreads them over the world. What they cannot
see is the page doing it, so this pass presses the link on a running page:

1. A press, on a phone and on a computer: a place is pinned, by name and with its state or country, and it
   is one the list marks as fit to draw. No run sets off: time stays at today. The globe turns to face the
   place. A screen reader is told the name in full, and focus goes to the card. Once the globe is at rest
   the address carries the pin, and that address opens on the same place.
2. Pressed again and again: never the same place twice, and never two in a row from the same part of the
   world or on the same plate.
3. Pressed in the past, and ahead of today in a scenario: the place is pinned at that time, which does not
   change.
4. Where the device asks for less motion: the globe faces the place at once.
5. By keyboard: the link comes after the card's heading and before the box to type in, and Enter presses it.
6. With the list of places out of reach: the card says so, and pins nothing.
7. The link takes no room and sits clear of the other controls, on nine screens: it is 24 px tall or more,
   inside the card, on no other control, and clear of the label beside it.
8. Nothing is kept: the browser's storage is empty after all of it.

What it cannot see: whether a drawn name means something to the person looking at it.

Usage: python3 passes/draw.py [--built]
Result: passes/results/draw.json
"""
import json
import math
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from common import RESULTS, SITE, SOFTWARE, build_site, ready, serve, write_json  # noqa: E402

COMPUTER, PHONE = (1280, 800), (390, 664)
SCREENS = [(320, 568), (360, 640), (390, 664), (430, 932), (568, 320), (844, 390), (900, 600), (1280, 720), (1440, 900)]
BOX = 30

# What the page holds after a press.
NOW = """() => { const dp = window.driftingPlates, pin = dp.state.pin, view = dp.globe.view;
  const there = pin && pin.trail[Math.round(dp.state.age)] ? Array.from(pin.trail[Math.round(dp.state.age)]) : null;
  return { pinned: !document.getElementById('pinned').hidden, picking: !document.getElementById('pick').hidden,
    name: document.getElementById('pin-name').textContent, where: document.getElementById('pin-where').textContent,
    pin: pin ? { name: pin.name, lat: pin.lat, lon: pin.lon, plate: pin.plateId, until: pin.until } : null, there,
    age: dp.state.age, target: dp.state.target, playing: Boolean(dp.state.playing), view: { lon: view.lon, lat: view.lat },
    status: document.getElementById('status').textContent, focus: document.activeElement?.id ?? '', note: document.getElementById('form-note').textContent,
    main: document.getElementById('readout-main').textContent, hash: location.hash }; }"""
# For `ms` after now: every age a frame showed, and whether a run was ever under way.
WATCH = """(ms) => new Promise((done) => {
  const dp = window.driftingPlates, ages = new Set(), t0 = performance.now(); let ran = false;
  const tick = () => {
    ages.add(Math.round(dp.state.age * 10) / 10); ran = ran || Boolean(dp.state.playing);
    if (performance.now() - t0 > ms) return done({ ages: ages.size, ran });
    requestAnimationFrame(tick);
  };
  tick();
})"""
KEPT = "({ local: window.localStorage.length, session: window.sessionStorage.length, cookies: document.cookie })"
ROOM = """() => { const one = document.getElementById('pick-one'), m = one.getBoundingClientRect(), shown = getComputedStyle(one).display !== 'none' && m.width > 0;
  const card = document.getElementById('card').getBoundingClientRect(), label = document.querySelector('#place-form label').getBoundingClientRect();
  let nearest = null; const overlaps = [];
  for (const e of document.querySelectorAll('button, a, input')) {
    if (e === one) continue;
    const r = e.getBoundingClientRect();
    if (!r.width || !r.height || getComputedStyle(e).visibility === 'hidden') continue;
    const dx = Math.max(0, r.left - m.right, m.left - r.right), dy = Math.max(0, r.top - m.bottom, m.top - r.bottom), gap = Math.round(Math.hypot(dx, dy) * 10) / 10;
    const what = e.id || e.textContent.trim().slice(0, 24);
    if (Math.min(r.right, m.right) - Math.max(r.left, m.left) > 0.5 && Math.min(r.bottom, m.bottom) - Math.max(r.top, m.top) > 0.5) overlaps.push(what);
    if (!nearest || gap < nearest.gap) nearest = { gap, what };
  }
  return { shown, says: one.textContent, tall: Math.round(m.height * 10) / 10, wide: Math.round(m.width), overlaps, nearest,
    in_the_card: m.left >= card.left && m.right <= card.right && m.top >= card.top && m.bottom <= card.bottom,
    from_the_label: Math.round(m.left - label.right), one_line: m.height < 30,
    card: Math.round(card.height * 10) / 10, page: document.documentElement.scrollHeight }; }"""
# the controls of the card's first face, in the order the Tab key reaches them
ORDER = "[...document.querySelectorAll('#pick button, #pick input')].filter((e) => getComputedStyle(e).display !== 'none' && !e.disabled).map((e) => e.id || e.textContent.trim())"


def fit_to_draw():
    """name -> the rows the pipeline marked: a 1 for a capital, a 2 for any other place that may be drawn."""
    rows = json.loads((SITE / 'public' / 'data' / 'v1' / 'places-1.json').read_text(encoding='utf-8'))['rows']
    marked = {}
    for r in rows:
        if len(r) > 7 and r[7] in (1, 2):
            marked.setdefault(r[0], []).append((r[4], r[5]))
    return marked


def box_of(lat, lon):
    return f'{math.floor((lat + 90) / BOX)},{math.floor(((lon + 180) % 360) / BOX)}'


def lon_lat(v):
    return math.degrees(math.atan2(v[1], v[0])), math.degrees(math.asin(max(-1, min(1, v[2]))))


def turn(a, b):
    return abs((a - b + 540) % 360 - 180)


def opened(browser, base, link='', screen=COMPUTER, less=False, errors=None):
    phone = screen[0] < 800 and screen[1] > screen[0]
    ctx = browser.new_context(viewport={'width': screen[0], 'height': screen[1]}, device_scale_factor=1, has_touch=phone, is_mobile=phone,
                              reduced_motion='reduce' if less else 'no-preference')
    page = ctx.new_page()
    if errors is not None:
        page.on('pageerror', lambda e: errors.append(str(e)[:200]))
    page.goto(base + link)
    ready(page)
    page.wait_for_timeout(900)
    return ctx, page


def pressed(page, marked, wait=400):
    """Press the link and say what the page then holds."""
    page.click('#pick-one')
    for _ in range(40):                         # the first press may have the list to fetch
        page.wait_for_timeout(100)
        if page.evaluate("!document.getElementById('pinned').hidden || document.getElementById('form-note').textContent !== ''"):
            break
    page.wait_for_timeout(wait)
    now = page.evaluate(NOW)
    pin = now['pin']
    now['fit_to_draw'] = bool(pin and any(abs(lat - pin['lat']) < 0.01 and turn(lon, pin['lon']) < 0.01 for lat, lon in marked.get(pin['name'], [])))
    now['box'] = box_of(pin['lat'], pin['lon']) if pin else None
    return now


def facing(now, where=None):
    """How far the globe is from facing the pin, in degrees each way. The globe keeps a pin a little above center."""
    lon, lat = where if where else (now['pin']['lon'], now['pin']['lat'])
    return {'lon': round(turn(now['view']['lon'], lon), 2), 'lat': round(abs(now['view']['lat'] - max(-70, min(70, lat * 0.85))), 2)}


def a_press(browser, base, marked, errors):
    out = {}
    for name, screen in (('phone', PHONE), ('computer', COMPUTER)):
        ctx, page = opened(browser, base, screen=screen, errors=errors)
        before = page.evaluate(NOW)
        now = pressed(page, marked, wait=0)
        watched = page.evaluate(WATCH, 2500)
        page.wait_for_timeout(3500)                 # the turn eases out: the last hundredth of a degree takes a few seconds
        rest = page.evaluate(NOW)
        row = {'before': {'picking': before['picking'], 'age': before['age']}, 'place': f"{now['name']}, {now['where']}", 'fit_to_draw': now['fit_to_draw'],
               'no_run': watched, 'age_after': rest['age'], 'turned_by': round(turn(before['view']['lon'], rest['view']['lon']), 1), 'off_facing': facing(rest),
               'status': now['status'], 'focus': now['focus'], 'address': rest['hash']}
        # the address, opened fresh, is the same place
        again = ctx.new_page()
        again.goto(base + rest['hash'])
        ready(again)
        again.wait_for_timeout(600)
        back = again.evaluate(NOW)
        row['address_opens_on'] = back['name']
        row['passed'] = bool(
            before['picking'] and now['pinned'] and not now['picking'] and now['fit_to_draw'] and now['where'] and now['pin']['name'] == now['name']
            and watched['ages'] == 1 and not watched['ran'] and rest['age'] == 0 and rest['target'] == 0
            and row['off_facing']['lon'] < 1 and row['off_facing']['lat'] < 1
            and now['status'].startswith(f"Picked for you: {now['name']}, {now['where']}. Today") and now['name'] in now['status'].split('. ', 1)[1]
            and now['focus'] == 'card'
            and 'p=' in rest['hash'] and 'c=' in rest['hash'] and 'n=' in rest['hash'] and 't=' not in rest['hash'] and back['name'] == now['name'] and back['pinned'])
        out[name] = row
        ctx.close()
    out['passed'] = all(r['passed'] for r in out.values())
    return out


def again_and_again(browser, base, marked, errors, presses=14):
    ctx, page = opened(browser, base, errors=errors)
    picks = []
    for _ in range(presses):
        now = pressed(page, marked, wait=150)
        picks.append({'place': f"{now['name']}, {now['where']}", 'box': now['box'], 'plate': now['pin']['plate'] if now['pin'] else None, 'fit_to_draw': now['fit_to_draw']})
        page.click('#remove-pin')
        page.wait_for_timeout(150)
    kept = page.evaluate(KEPT)
    ctx.close()
    pairs = list(zip(picks, picks[1:]))
    out = {'places': [p['place'] for p in picks], 'different_places': len({p['place'] for p in picks}), 'presses': presses,
           'same_part_of_the_world_in_a_row': sum(a['box'] == b['box'] for a, b in pairs), 'same_plate_in_a_row': sum(a['plate'] == b['plate'] for a, b in pairs),
           'parts_of_the_world': len({p['box'] for p in picks}), 'plates': len({p['plate'] for p in picks}), 'kept_in_the_browser': kept}
    out['passed'] = bool(all(p['fit_to_draw'] for p in picks) and out['different_places'] == presses and not out['same_part_of_the_world_in_a_row']
                         and not out['same_plate_in_a_row'] and kept == {'local': 0, 'session': 0, 'cookies': ''})
    return out


def at_another_time(browser, base, marked, errors):
    out = {}
    for name, link, age in (('300 million years ago', '#t=300', 300), ('100 million years ahead, in a scenario', '#t=-100&s=aurica', -100)):
        ctx, page = opened(browser, base, link, errors=errors)
        before = page.evaluate(NOW)
        now = pressed(page, marked, wait=0)
        watched = page.evaluate(WATCH, 2000)
        page.wait_for_timeout(3500)
        rest = page.evaluate(NOW)
        row = {'place': f"{now['name']}, {now['where']}", 'fit_to_draw': now['fit_to_draw'], 'age_before': before['age'], 'age_after': rest['age'], 'no_run': watched,
               'says': rest['main'], 'status': now['status']}
        if age > 0 and rest['there']:                # in the past the globe goes to where the place was, if its ground is that old
            row['off_facing'] = facing(rest, lon_lat(rest['there']))
        row['passed'] = bool(now['pinned'] and now['fit_to_draw'] and before['age'] == age and rest['age'] == age and rest['target'] == age and watched['ages'] == 1 and not watched['ran']
                             and now['status'].startswith(f"Picked for you: {now['name']}, {now['where']}. ")
                             and ('off_facing' not in row or (row['off_facing']['lon'] < 1 and row['off_facing']['lat'] < 1)))
        out[name] = row
        ctx.close()
    out['passed'] = all(r['passed'] for r in out.values())
    return out


def less_motion(browser, base, marked, errors):
    ctx, page = opened(browser, base, less=True, errors=errors)
    now = pressed(page, marked, wait=250)
    out = {'place': f"{now['name']}, {now['where']}", 'off_facing_a_quarter_second_on': facing(now), 'age': now['age']}
    out['passed'] = bool(now['pinned'] and now['fit_to_draw'] and out['off_facing_a_quarter_second_on']['lon'] < 1 and out['off_facing_a_quarter_second_on']['lat'] < 1 and now['age'] == 0)
    ctx.close()
    return out


def by_keyboard(browser, base, marked, errors):
    ctx, page = opened(browser, base, errors=errors)
    order = page.evaluate(ORDER)
    page.focus('#story-offer')
    page.keyboard.press('Tab')
    reached = page.evaluate("document.activeElement.id")
    page.keyboard.press('Enter')
    for _ in range(40):
        page.wait_for_timeout(100)
        if page.evaluate("!document.getElementById('pinned').hidden"):
            break
    now = page.evaluate(NOW)
    out = {'order': order, 'tab_from_the_heading_reaches': reached, 'enter_pins': now['name'], 'focus_after': now['focus']}
    out['passed'] = bool(order == ['story-offer', 'pick-one', 'place', 'Drop a pin', 'locate'] and reached == 'pick-one' and now['pinned'] and now['focus'] == 'card')
    ctx.close()
    return out


def no_list(browser, base, errors):
    ctx = browser.new_context(viewport={'width': COMPUTER[0], 'height': COMPUTER[1]}, device_scale_factor=1)
    page = ctx.new_page()
    page.route('**/places-*.json', lambda route: route.abort())
    page.goto(base)
    ready(page)
    page.wait_for_timeout(900)
    page.click('#pick-one')
    page.wait_for_timeout(1500)
    now = page.evaluate(NOW)
    out = {'says': now['note'], 'pinned': now['pinned']}
    out['passed'] = bool(now['note'] == 'The place list did not load. Check the connection, or tap the globe.' and not now['pinned'] and now['picking'])
    ctx.close()
    return out


def room(browser, base, errors):
    out = {}
    for screen in SCREENS:
        row = {}
        for view, link in (('on arrival', ''), ('in the past', '#t=300')):
            ctx, page = opened(browser, base, link, screen=screen, errors=errors)
            row[view] = page.evaluate(ROOM)
            ctx.close()
        row['passed'] = all(v['shown'] and v['says'] == 'Pick one for me' and v['tall'] >= 24 and v['one_line'] and v['in_the_card'] and not v['overlaps'] and v['from_the_label'] >= 12
                            for v in (row['on arrival'], row['in the past']))
        out[f'{screen[0]}x{screen[1]}'] = row
    out['passed'] = all(r['passed'] for r in out.values())
    return out


def main():
    build_site()
    marked = fit_to_draw()
    server, base, _ = serve()
    errors = []
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(args=SOFTWARE)
            checks = {
                'a press': a_press(browser, base, marked, errors),
                'pressed again and again': again_and_again(browser, base, marked, errors),
                'at another time': at_another_time(browser, base, marked, errors),
                'where the device asks for less motion': less_motion(browser, base, marked, errors),
                'by keyboard': by_keyboard(browser, base, marked, errors),
                'with the list out of reach': no_list(browser, base, errors),
                'the room the link takes': room(browser, base, errors),
            }
            browser.close()
    finally:
        server.shutdown()
    result = {'places_fit_to_draw': sum(len(v) for v in marked.values()), 'checks': checks, 'page_errors': errors,
              'passed': all(c['passed'] for c in checks.values()) and not errors}
    write_json(RESULTS / 'draw.json', result)
    for name, check in checks.items():
        print(f"{name}: " + ('passed' if check['passed'] else 'MISSED'))
    for name in ('phone', 'computer'):
        row = checks['a press'][name]
        print(f"  {name}: {row['place']}; the globe turned {row['turned_by']} degrees and showed {row['no_run']['ages']} age; focus on the {row['focus']}")
    again = checks['pressed again and again']
    print(f"  {again['presses']} presses: {again['different_places']} places in {again['parts_of_the_world']} parts of the world on {again['plates']} plates: " + '; '.join(again['places'][:6]) + '; ...')
    for name, row in checks['at another time'].items():
        if isinstance(row, dict):
            print(f"  {name}: {row['place']}; time stayed at {row['age_after']}")
    for name, row in checks['the room the link takes'].items():
        if isinstance(row, dict):
            v = row['on arrival']
            print(f"  {name}: {v['tall']} px tall, {v['nearest']['gap']} px from the nearest control ({v['nearest']['what']}), {v['from_the_label']} px from the label" + ('' if row['passed'] else '  MISSED'))
    if errors:
        print('page errors:', errors[:3])
    print('draw pass: ' + ('passed' if result['passed'] else 'MISSED'))
    return result


if __name__ == '__main__':
    sys.exit(0 if main()['passed'] else 1)
