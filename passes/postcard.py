"""The postcard pass: the Share sheet and the picture it saves, tried in a browser.

The postcard's words are tested without a browser (site/tests/postcard.test.js). This pass asks what
those tests cannot: that a picture is really drawn, that it is the place and time on screen, that
saving it hands over the same file, and that the page is left as it was.

What it checks:

1. A postcard for each of a set of views: a pin in the past, today and ahead of today, no pin, ground
   that did not exist yet, the plates view, and a long name. Each must come out at the full size, hold
   the card on its paper and a globe that is not blank, with the pin in the picture where there is
   one, and with all of its words inside the card.
2. The page is left as it was: the globe's canvas at its size, facing where it faced.
3. "Save image" downloads the file the sheet showed, under the name the postcard has.
4. "Copy link" puts the link to the view on the clipboard: the view the page's address holds after
   its # sign, carried before it, at /at?…, so that the host can read it and an app can show a preview.
   Opening what was copied gives the same place and time back, with the address as it was.
5. A pin placed by the device's location: the link leaves it out and the sheet says so. The picture
   shows the pin, and the sheet says that too.
6. Opening the sheet stops time, and a postcard made later is of the later time.
7. The sheet fits phones upright and on their side, and computers, without scrolling.
8. Escape closes the sheet, the focus goes back to Share, and the picture is let go of.
9. The keys that move time on the page do nothing under the sheet, wherever the focus is.
10. The postcard keeps up with the page. Left alone it is drawn once. If a map of the age on screen
    arrives after the sheet has opened, with no easing to give it away (reduced motion), the postcard
    is drawn again and matches one made afresh. A run that was set to follow the camera to a place
    just picked does not start under the sheet. The slow turn of an untouched globe holds still.

What it cannot see: a phone's own share sheet, which is where "Save image" goes on a phone or
tablet. A headless browser has none, so this tries the download that other devices get. Whether
the picture then lands in a phone's photos is for a person with a phone.

Usage: python3 passes/postcard.py [--built]
"""
import re
import sys
import urllib.parse

from playwright.sync_api import sync_playwright

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from common import RESULTS, SOFTWARE, build_site, ready, serve, write_json  # noqa: E402

PIN = 'p=29.424,-98.494&c=101&n=San%20Antonio'
# name, link, a button to press first, and whether a pin should be in the picture
VIEWS = [
    ('a pin in the past', f'#t=90&{PIN}', None, True),
    ('a pin today', f'#{PIN}', None, True),
    ('a pin ahead of today', f'#t=-150&s=aurica&{PIN}', None, True),
    ('the past, no pin', '#t=250&v=20,8', None, False),
    ('ahead of today, no pin', '#t=-150&s=aurica', None, False),
    ('ground that did not exist yet', '#t=250&p=21.307,-157.858&n=Honolulu', None, False),
    ('the plates view', f'#t=120&{PIN}', '#plates', True),
    ('a long name', '#t=90&p=47.386,0.724&n=Saint-Pierre-des-Corps-sur-Loire', None, True),
]
SCREENS = [('phone', 320, 568), ('phone', 360, 640), ('phone', 390, 844), ('phone on its side', 667, 375), ('phone on its side', 844, 390),
           ('tablet', 768, 1024), ('computer', 900, 600), ('computer', 1280, 720), ('computer', 1920, 1080)]

# Reads the picture on show back off its pixels, in the postcard's own units (1200 by 630).
LOOK = """async () => {
  const card = window.driftingPlates.postcard;
  const img = document.getElementById('postcard');
  await img.decode();
  // The page can overtake the postcard between the wait for it and this reading of it: a layer that arrives
  // late has it drawn again, and until the new one lands there is no file to save. Wait for it, as a person
  // would have to, and read the picture that is then on show.
  for (let i = 0; i < 100 && !card.file; i += 1) await new Promise((done) => setTimeout(done, 100));
  const file = card.file;          // held here: the page may overtake the postcard again before the last line below
  if (!file) return { file: null };
  await img.decode();
  const canvas = document.createElement('canvas');
  canvas.width = 1200; canvas.height = 630;
  const c = canvas.getContext('2d', { willReadFrequently: true });
  c.drawImage(img, 0, 0, 1200, 630);
  const at = (x, y) => Array.from(c.getImageData(x, y, 1, 1).data.slice(0, 3));
  const near = (p, q, by) => Math.abs(p[0] - q[0]) <= by && Math.abs(p[1] - q[1]) <= by && Math.abs(p[2] - q[2]) <= by;
  // the globe: how many different colors in a block at its middle, and whether the pin's red is near it
  const block = c.getImageData(210, 204, 200, 200).data;
  const colors = new Set();
  let red = 0;
  for (let i = 0; i < block.length; i += 4) {
    colors.add((block[i] >> 4) << 8 | (block[i + 1] >> 4) << 4 | (block[i + 2] >> 4));
    if (block[i] > 190 && block[i + 1] > 50 && block[i + 1] < 120 && block[i + 2] < 90) red += 1;
  }
  return {
    file: file.name, bytes: file.size, type: file.type, wide: img.naturalWidth, tall: img.naturalHeight,
    alt: img.alt, fits: card.fits, title: card.words.title, when: card.words.when,
    paper: near(at(660, 74), [251, 250, 247], 6), table: near(at(12, 12), [221, 226, 227], 6), table_front: near(at(12, 618), [202, 208, 209], 6),
    globe_colors: colors.size, pin_red: red,
  };
}"""
STAGE = """() => { const g = window.driftingPlates.globe; return { width: g.canvas.width, height: g.canvas.height, lon: +g.view.lon.toFixed(3), lat: +g.view.lat.toFixed(3), zoom: +g.view.zoom.toFixed(3), over: [document.getElementById('overlay').width, document.getElementById('overlay').height] }; }"""


# The file Save image would hand over, once there is one: a postcard being drawn again has none until it lands.
FILE = """async () => { const card = window.driftingPlates.postcard;
  for (let i = 0; i < 100 && !card.file; i += 1) await new Promise((done) => setTimeout(done, 100));
  const file = card.file;
  return file ? { name: file.name, bytes: file.size } : null; }"""


def open_share(page, wait=20, to_save=False):
    """Presses Share and waits for the postcard to show. to_save: and for Save image to be ready to press.

    A postcard the page has overtaken stays on show while the next is drawn, with nothing to save until it
    lands (holdPostcard in site/src/main.js). A check that reads the file to be saved waits for that, as a
    person would have to: the button is disabled until then."""
    page.click('#share')
    shown = "!document.getElementById('postcard').hidden"
    there = shown + " && !document.getElementById('save-postcard').disabled && Boolean(window.driftingPlates.postcard.file)" if to_save else shown
    for _ in range(wait * 5):
        if page.evaluate(there):
            return True
        page.wait_for_timeout(200)
    return False


def postcards(browser, base):
    ctx = browser.new_context(viewport={'width': 1280, 'height': 800}, reduced_motion='reduce')
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)[:200]))
    page.on('console', lambda m: errors.append(m.text[:200]) if m.type == 'error' else None)
    rows = []
    for name, link, press, pinned in VIEWS:
        page.goto('about:blank')
        page.goto(base + link)
        ready(page)
        page.wait_for_timeout(2500)
        if press:
            page.click(press)
            page.wait_for_timeout(1200)
        before = page.evaluate(STAGE)
        drawn = open_share(page, to_save=True)
        row = {'view': name, 'drawn': drawn}
        if drawn:
            row.update(page.evaluate(LOOK))
            page.click('#close-share')
            page.wait_for_timeout(300)
            row['stage left as it was'] = page.evaluate(STAGE) == before
            row['passed'] = (row['wide'] == 2400 and row['tall'] == 1260 and row['type'] == 'image/jpeg' and 60_000 < row['bytes'] < 900_000
                             and row['fits'] is True and row['paper'] and row['table'] and row['table_front'] and row['globe_colors'] >= 12
                             and (row['pin_red'] >= 40) == pinned and bool(row['alt']) and row['file'].endswith('.jpg') and row['stage left as it was'])
        else:
            row['passed'] = False
        rows.append(row)
    ctx.close()
    return {'rows': rows, 'errors': errors[:8], 'passed': all(r['passed'] for r in rows) and not errors}


def handing_over(browser, base):
    """Save image and Copy link, as a device with no share sheet of its own gets them."""
    ctx = browser.new_context(viewport={'width': 1280, 'height': 800}, reduced_motion='reduce', accept_downloads=True)
    ctx.grant_permissions(['clipboard-read', 'clipboard-write'])
    page = ctx.new_page()
    page.goto(base + f'#t=90&{PIN}')
    ready(page)
    page.wait_for_timeout(2500)
    open_share(page, to_save=True)
    shown = page.evaluate(FILE)
    with page.expect_download() as got:
        page.click('#save-postcard')
    path = got.value.path()
    saved = {'name': got.value.suggested_filename, 'bytes': len(open(path, 'rb').read()), 'starts as a JPEG': open(path, 'rb').read(3) == b'\xff\xd8\xff'}
    saved_note = page.inner_text('#share-note')
    page.click('#share-link')
    page.wait_for_timeout(400)
    copied = page.evaluate('navigator.clipboard.readText()')
    link_note = page.inner_text('#share-note')
    address = page.evaluate('location.href')
    view = "({ time: window.driftingPlates.state.target, place: window.driftingPlates.state.pin && window.driftingPlates.state.pin.name })"
    was = page.evaluate(view)
    # What was copied is opened as whoever is sent it would open it.
    other = ctx.new_page()
    other.goto(copied)
    ready(other)
    other.wait_for_timeout(2500)
    opened = {'address': other.evaluate('location.href'), **other.evaluate(view)}
    other.close()
    out = {'the sheet showed': shown, 'saved': saved, 'said after saving': saved_note, 'copied': copied, 'the address': address, 'said after copying': link_note,
           'link button reads': page.inner_text('#share-link'), 'the view': was, 'opening what was copied': opened}
    out['passed'] = (saved['name'] == shown['name'] and saved['bytes'] == shown['bytes'] and saved['starts as a JPEG'] and 'downloads' in saved_note
                     and copied == base + 'at?' + urllib.parse.urlsplit(address).fragment and 't=90' in copied and '#' not in copied and link_note == 'Link copied.'
                     and opened == {'address': address, **was} and was == {'time': 90, 'place': 'San Antonio'})
    ctx.close()
    return out


def by_location(browser, base):
    ctx = browser.new_context(viewport={'width': 1280, 'height': 800}, reduced_motion='reduce', geolocation={'latitude': 29.424, 'longitude': -98.494}, permissions=['geolocation', 'clipboard-read', 'clipboard-write'])
    page = ctx.new_page()
    page.goto(base)
    ready(page)
    page.wait_for_timeout(1500)
    page.click('#locate')
    for _ in range(40):
        if page.evaluate('Boolean(window.driftingPlates.state.pin)'):
            break
        page.wait_for_timeout(250)
    page.wait_for_timeout(1500)
    personal = page.evaluate('Boolean(window.driftingPlates.state.pin && window.driftingPlates.state.pin.personal)')
    drawn = open_share(page)
    lede = page.inner_text('#share-lede')
    page.click('#share-link')
    page.wait_for_timeout(400)
    copied = page.evaluate('navigator.clipboard.readText()')
    said = page.inner_text('#share-note')
    title = page.evaluate('window.driftingPlates.postcard.words && window.driftingPlates.postcard.words.title')
    out = {'the pin is the device\'s own': personal, 'drawn': drawn, 'the sheet says': lede, 'copied': copied, 'said after copying': said, 'the picture is titled': title}
    out['passed'] = (personal and drawn and 'Your location is not in it' in lede and 'picture does show your pin' in lede
                     and 'p=' not in copied and '29.4' not in copied and 'Your location is not in it' in said and bool(title))
    ctx.close()
    return out


def one_moment(browser, base):
    ctx = browser.new_context(viewport={'width': 1280, 'height': 800})
    page = ctx.new_page()
    page.goto(base + f'#{PIN}')
    ready(page)
    page.wait_for_timeout(2500)
    page.click('#go-back')
    page.wait_for_timeout(1500)
    was_playing = page.evaluate('window.driftingPlates.state.playing !== 0')
    drawn = open_share(page)
    # The page writes its address a moment after time stops: wait for it, so that a change found later is the keys' doing.
    seen = None
    for _ in range(20):
        page.wait_for_timeout(300)
        now = page.evaluate('location.hash')
        if now == seen and 't=' in now:
            break
        seen = now
    STATE = "({ age: window.driftingPlates.state.target, playing: window.driftingPlates.state.playing, open: document.getElementById('share-sheet').open, link: location.hash, when: window.driftingPlates.postcard.words.when, facing: [Math.round(window.driftingPlates.globe.view.lon), Math.round(window.driftingPlates.globe.view.lat)] })"
    first = page.evaluate(STATE)
    first['alt'] = page.evaluate("document.getElementById('postcard').alt")
    # The keys that move time on the page must not move it under the sheet: the link and the postcard would part.
    keys = {}
    for focus in ('close-share', 'share-link', 'share-sheet'):
        page.evaluate("(id) => { const e = document.getElementById(id); if (id === 'share-sheet') { e.tabIndex = -1; } e.focus(); }", focus)
        for key in ('ArrowLeft', 'ArrowRight', 'Shift+ArrowLeft', 'Home', 'End') + (('Space',) if focus == 'share-sheet' else ()):
            page.keyboard.press(key)
        page.wait_for_timeout(400)
        keys[focus] = page.evaluate(STATE)
    held = all(k == {name: first[name] for name in k} and k['open'] and 't=' in k['link'] for k in keys.values())
    page.evaluate("document.getElementById('close-share').focus()")
    page.keyboard.press('Escape')
    page.wait_for_timeout(300)
    closed = page.evaluate("({ open: document.getElementById('share-sheet').open, focus: document.activeElement && document.activeElement.id, src: document.getElementById('postcard').getAttribute('src'), file: window.driftingPlates.postcard.file })")
    page.goto('about:blank')
    page.goto(base + f'#t=250&{PIN}')
    ready(page)
    page.wait_for_timeout(2500)
    open_share(page)
    later = page.evaluate("window.driftingPlates.postcard.words.when")
    out = {'time was running': was_playing, 'drawn': drawn, 'when the sheet opened': first, 'after the keys that move time': keys, 'after Escape': closed, 'a postcard made later says': later}
    out['passed'] = (was_playing and drawn and held and first['playing'] == 0 and first['age'] > 0 and first['when'].endswith('years ago') and str(round(first['age'])) in first['when']
                     and closed == {'open': False, 'focus': 'share', 'src': None, 'file': None} and later == '250 million years ago')
    ctx.close()
    return out


HASH = """async () => { const b = new Uint8Array(await window.driftingPlates.postcard.file.arrayBuffer()); const d = await crypto.subtle.digest('SHA-256', b);
  return Array.from(new Uint8Array(d)).map((x) => x.toString(16).padStart(2, '0')).join('').slice(0, 16); }"""
# keeps a small copy of the globe's half of the postcard on show, to compare with a later one
KEEP = """async (name) => { const bmp = await createImageBitmap(window.driftingPlates.postcard.file); const c = document.createElement('canvas'); c.width = 120; c.height = 63;
  const x = c.getContext('2d'); x.drawImage(bmp, 0, 0, 120, 63); (window.keptForThePass ??= {})[name] = x.getImageData(0, 0, 55, 63).data; return true; }"""
APART = """([a, b]) => { const p = window.keptForThePass[a], q = window.keptForThePass[b]; let sum = 0, n = 0;
  for (let i = 0; i < p.length; i += 4) { sum += Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2]); n += 3; } return Math.round(sum / n * 100) / 100; }"""
MADE = 'window.driftingPlates.postcard.making'


def settled(page, quiet=1500, limit=20000):
    """Waits until no postcard has been made for a while, and says how many had been by then."""
    last, since, waited = page.evaluate(MADE), 0, 0
    while since < quiet and waited < limit:
        page.wait_for_timeout(250)
        waited += 250
        now = page.evaluate(MADE)
        since = since + 250 if now == last and page.evaluate("!!window.driftingPlates.postcard.file") else 0
        last = now
    return last


def keeps_up(browser, base):
    out = {}
    # ---- left alone, the postcard is drawn once
    ctx = browser.new_context(viewport={'width': 1280, 'height': 800})
    page = ctx.new_page()
    page.goto(base + f'#t=90&{PIN}')
    ready(page)
    page.wait_for_timeout(4000)        # every map of this age is in, and the globe has come to rest
    drawn = open_share(page)
    first = {'made': page.evaluate(MADE), 'picture': page.evaluate(HASH)}
    page.wait_for_timeout(3000)
    after = {'made': page.evaluate(MADE), 'picture': page.evaluate(HASH)}
    out['left alone'] = {'drawn': drawn, 'when it appeared': first, 'three seconds on': after, 'passed': drawn and first == after}
    ctx.close()

    # ---- a map that arrives after the sheet has opened, with nothing easing to give it away
    ctx = browser.new_context(viewport={'width': 1280, 'height': 800}, reduced_motion='reduce')
    page = ctx.new_page()
    held, let_go = [], []
    page.route(re.compile(r'/paleo-\d+\.webp'), lambda route: route.continue_() if let_go else held.append(route))
    page.goto(base + '#t=250&v=20,8')
    ready(page)
    page.wait_for_timeout(2000)
    waiting = len(held)
    drawn = open_share(page)
    page.wait_for_timeout(800)
    early = {'made': page.evaluate(MADE), 'picture': page.evaluate(HASH)}
    page.evaluate(KEEP, 'early')
    let_go.append(True)
    for route in held:
        route.continue_()
    made = settled(page)
    late = {'made': made, 'picture': page.evaluate(HASH), 'save image can be pressed': page.evaluate("!document.getElementById('save-postcard').disabled")}
    page.evaluate(KEEP, 'late')
    page.keyboard.press('Escape')
    page.wait_for_timeout(400)
    open_share(page)
    settled(page, quiet=1000)
    page.evaluate(KEEP, 'afresh')
    apart = {'the early one from the late one': page.evaluate(APART, ['early', 'late']), 'the late one from one made afresh': page.evaluate(APART, ['late', 'afresh'])}
    out['a map that arrives late'] = {
        'maps still on their way when the sheet opened': waiting, 'drawn before they came': drawn, 'before': early, 'after': late, 'how far apart the globes are, of 255': apart,
        'passed': bool(waiting and drawn and late['made'] > early['made'] and late['picture'] != early['picture'] and late['save image can be pressed']
                       and apart['the early one from the late one'] > 3 and apart['the late one from one made afresh'] < 0.5),
    }
    ctx.close()

    # ---- the run that follows the camera to a place just picked does not start under the sheet
    ctx = browser.new_context(viewport={'width': 1280, 'height': 800})
    page = ctx.new_page()
    page.goto(base)
    ready(page)
    page.wait_for_timeout(1500)
    page.fill('#place', 'San Antonio')
    page.wait_for_timeout(1500)
    page.keyboard.press('Enter')
    page.wait_for_function('window.driftingPlates.state.flight && window.driftingPlates.state.pin', timeout=5000)
    # Pressed from inside the page, in the same breath as the look at the camera: a click sent from outside can land after the camera has arrived.
    on_its_way = page.evaluate("() => { const flying = Boolean(window.driftingPlates.state.flight) && !window.driftingPlates.state.playing; document.getElementById('share').click(); return flying; }")
    samples = []
    for _ in range(8):
        page.wait_for_timeout(500)
        samples.append(page.evaluate('[window.driftingPlates.state.playing, window.driftingPlates.state.target]'))
    made = settled(page)        # the page is young: the place's record and the maps arrive, and each has the postcard drawn again
    samples.append(page.evaluate('[window.driftingPlates.state.playing, window.driftingPlates.state.target]'))
    shown = page.evaluate("({ drawn: !document.getElementById('postcard').hidden, when: window.driftingPlates.postcard.words && window.driftingPlates.postcard.words.when, title: window.driftingPlates.postcard.words && window.driftingPlates.postcard.words.title, save: !document.getElementById('save-postcard').disabled })")
    page.keyboard.press('Escape')
    page.wait_for_timeout(1500)
    closed = page.evaluate('[window.driftingPlates.state.playing, window.driftingPlates.state.target]')
    out['a run that was to follow'] = {
        'the camera was on its way when Share was pressed': on_its_way, 'time under the sheet, each half second': samples, 'postcards made by the time the page had everything': made,
        'the postcard': shown, 'after the sheet closed': closed,
        'passed': on_its_way and all(s == [0, 0] for s in samples) and shown == {'drawn': True, 'when': 'Today', 'title': 'San Antonio', 'save': True} and closed == [0, 0],
    }
    ctx.close()

    # ---- the slow turn of a globe nobody has touched holds still under the sheet, and goes on after
    ctx = browser.new_context(viewport={'width': 1280, 'height': 800}, permissions=['clipboard-read', 'clipboard-write'])
    page = ctx.new_page()
    page.goto(base)
    ready(page)
    page.wait_for_timeout(1500)
    lon = 'window.driftingPlates.globe.view.lon'
    def turned(ms=700):
        a = page.evaluate(lon)
        page.wait_for_timeout(ms)
        return round(abs(page.evaluate(lon) - a), 3)
    before = turned()
    drawn = open_share(page)
    under = turned()
    # The page is still young, so maps and outlines may yet arrive and each has the postcard drawn again. Once they are in, it is left alone.
    made = [settled(page, quiet=2500)]
    page.wait_for_timeout(2500)
    made.append(page.evaluate(MADE))
    still = turned()
    page.click('#share-link')
    page.wait_for_timeout(300)
    copied = page.evaluate('navigator.clipboard.readText()')
    page.keyboard.press('Escape')
    page.wait_for_timeout(300)
    after = turned()
    out['a globe nobody has touched'] = {
        'degrees turned in 0.7 s': {'before': before, 'under the sheet': under, 'under the sheet, later': still, 'after': after}, 'drawn': drawn,
        'postcards made, once the page had everything and 2.5 s on': made, 'the link copied': copied,
        'passed': drawn and before > 0.5 and under == 0 and still == 0 and after > 0.5 and made[0] == made[1] and '#' not in copied,
    }
    ctx.close()
    out['passed'] = all(v['passed'] for v in out.values())
    return out


def fits_screens(browser, base):
    rows = []
    for kind, w, h in SCREENS:
        touch = kind != 'computer'
        ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, has_touch=touch, is_mobile=touch, reduced_motion='reduce')
        page = ctx.new_page()
        page.goto(base + f'#t=90&{PIN}')
        ready(page)
        page.wait_for_timeout(1500)
        drawn = open_share(page)
        m = page.evaluate("""() => {
          const d = document.getElementById('share-sheet'), r = d.getBoundingClientRect(), f = document.querySelector('.postcard-frame').getBoundingClientRect();
          const b = document.getElementById('save-postcard').getBoundingClientRect();
          return { scrolls: d.scrollHeight - d.clientHeight, left: Math.round(r.left), top: Math.round(r.top), right: Math.round(innerWidth - r.right), bottom: Math.round(innerHeight - r.bottom),
                   postcard: [Math.round(f.width), Math.round(f.height)], button: [Math.round(b.width), Math.round(b.height)] };
        }""")
        row = {'screen': f'{w}x{h}', 'kind': kind, 'drawn': drawn, **m}
        row['fits'] = drawn and m['scrolls'] <= 1 and min(m['left'], m['top'], m['right'], m['bottom']) >= 0 and m['postcard'][0] >= 180 and m['button'][1] >= 44
        rows.append(row)
        ctx.close()
    return {'rows': rows, 'passed': all(r['fits'] for r in rows)}


if __name__ == '__main__':
    if '--built' not in sys.argv:
        build_site()
    server, base, _ = serve()
    with sync_playwright() as p:
        browser = p.chromium.launch(args=SOFTWARE)
        checks = {
            'a postcard for each view': postcards(browser, base),
            'save image and copy link': handing_over(browser, base),
            'a pin placed by location': by_location(browser, base),
            'one moment, and the sheet closes cleanly': one_moment(browser, base),
            'the postcard keeps up with the page': keeps_up(browser, base),
            'the sheet fits the screen': fits_screens(browser, base),
        }
        browser.close()
    server.shutdown()
    missed = [name for name, c in checks.items() if not c['passed']]
    write_json(RESULTS / 'postcard.json', {'checks': checks, 'missed': missed, 'passed': not missed})
    for row in checks['a postcard for each view']['rows']:
        print(f"{'ok  ' if row['passed'] else 'MISS'} {row['view']}: {row.get('file', 'not drawn')} {row.get('bytes', 0) // 1000} kB, {row.get('globe_colors', 0)} colors on the globe")
    for name, c in checks.items():
        print(f"{name}: {'passed' if c['passed'] else 'MISSED'}")
    for row in checks['the sheet fits the screen']['rows']:
        if not row['fits']:
            print('  does not fit:', row)
    print('postcard pass: ' + ('passed' if not missed else 'MISSED: ' + ', '.join(missed)))
    sys.exit(0 if not missed else 1)
