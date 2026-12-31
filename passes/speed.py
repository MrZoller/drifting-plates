"""The speed pass: what a first visit downloads, and how long before the globe can be used.

The spec's targets: an initial download under 2.5 MB, with deep-time data loaded on demand; a first
interactive view within 3 seconds on a mid-range phone on mobile data; 60 frames a second, never under 30.

Measured here, in headless Chromium on a phone-sized screen, with the site served the way a host
serves it (text compressed on the way out, everything else sent as it is):

  First visit    Everything the page fetches by itself, without the visitor touching it: up to the
                 first interactive view, and in the ten seconds after. All of it must come to under
                 2.5 MB, and none of the heavy files may be in it: the maps of each age (their small
                 mask of ice, which today's picture is drawn with, is not one), the place list, the
                 sea history, the plates view.
  First use      What one touch of the page then brings: the place list and the maps. Recorded.
  Time to use    From the start of loading to the first interactive view, on a good mobile connection
                 (9 Mbit/s down, 1.5 up, 165 ms delay). The middle of three runs must be within
                 3 seconds. Recorded too on a poor one (1.6 Mbit/s down, 0.75 up, 560 ms delay), and
                 with the processor slowed four times.

Not measured here: frames a second. This machine has no graphics chip, so the globe is drawn in
software, many times slower than any phone draws it. The page lowers its own drawing detail when
frames run slow (main.js), and that needs trying on real phones.

Usage: python3 passes/speed.py [--built]
"""
import re
import statistics
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from common import RESULTS, SOFTWARE, build_site, ready, serve, write_json  # noqa: E402

BUDGET = 2_500_000
SECONDS = 3.0
HEAVY = re.compile(r'paleo-\d|paleo-base|places-|sea\.bin|plates\.bin|floor-age')      # paleo-known, the small ice mask, is not: today's picture needs it
GOOD = {'name': 'a good mobile connection', 'down_mbit': 9, 'up_mbit': 1.5, 'delay_ms': 165}
POOR = {'name': 'a poor mobile connection', 'down_mbit': 1.6, 'up_mbit': 0.75, 'delay_ms': 560}
PHONE = {'viewport': {'width': 390, 'height': 760}, 'device_scale_factor': 2, 'is_mobile': True, 'has_touch': True}
MARK = """new MutationObserver(() => {
  const app = document.getElementById('app');
  if (app && app.dataset.state && app.dataset.state !== 'loading' && !window.__usable) window.__usable = performance.now();
}).observe(document, { attributes: true, subtree: true, attributeFilter: ['data-state'] });"""


def first_visit(browser, base, log):
    page = browser.new_context(**PHONE).new_page()
    del log[:]
    page.goto(base)
    ready(page)
    by_first_view = list(log)
    page.wait_for_timeout(10000)                      # hands off: what else arrives by itself?
    by_itself = list(log)
    page.touchscreen.tap(60, 26)                      # one touch of the page, on its name, which does nothing else
    page.wait_for_timeout(8000)
    on_first_use = log[len(by_itself):]
    page.context.close()
    heavy = [path for path, _ in by_itself if HEAVY.search(path)]
    total = sum(n for _, n in by_itself)
    return {
        'budget_bytes': BUDGET,
        'by_the_first_view': {'files': len(by_first_view), 'bytes': sum(n for _, n in by_first_view)},
        'by_itself_in_all': {'files': len(by_itself), 'bytes': total},
        'heavy_files_fetched_unasked': heavy,
        'on_first_use': {'files': len(on_first_use), 'bytes': sum(n for _, n in on_first_use), 'which': [path for path, _ in on_first_use]},
        'files': [{'file': path, 'bytes': n, 'when': 'by the first view' if i < len(by_first_view) else 'after it, unasked'} for i, (path, n) in enumerate(by_itself)],
        'passed': total <= BUDGET and not heavy,
    }


def time_to_use(browser, base, link, slowdown=1, runs=3):
    times = []
    for _ in range(runs):
        ctx = browser.new_context(**PHONE)
        page = ctx.new_page()
        page.add_init_script(MARK)
        cdp = ctx.new_cdp_session(page)
        cdp.send('Network.enable')
        cdp.send('Network.emulateNetworkConditions', {'offline': False, 'latency': link['delay_ms'],
                                                      'downloadThroughput': link['down_mbit'] * 1e6 / 8, 'uploadThroughput': link['up_mbit'] * 1e6 / 8})
        if slowdown > 1:
            cdp.send('Emulation.setCPUThrottlingRate', {'rate': slowdown})
        page.goto(base, wait_until='commit')
        page.wait_for_function('window.__usable > 0', timeout=180000)
        times.append(round(page.evaluate('window.__usable') / 1000, 2))
        ctx.close()
    return {'connection': link, 'processor_slowed': slowdown, 'seconds': times, 'middle': statistics.median(times)}


def main():
    build_site()
    server, base, log = serve()
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(args=SOFTWARE)
            visit = first_visit(browser, base, log)
            print(f"first visit: {visit['by_the_first_view']['bytes'] / 1e6:.2f} MB by the first view, {visit['by_itself_in_all']['bytes'] / 1e6:.2f} MB by itself in all "
                  f"(budget {BUDGET / 1e6:g}); {visit['on_first_use']['bytes'] / 1e6:.2f} MB more at the first touch")
            good = time_to_use(browser, base, GOOD)
            print(f"time to use on {GOOD['name']}: {good['seconds']} s")
            poor = time_to_use(browser, base, POOR, runs=1)
            slow = time_to_use(browser, base, GOOD, slowdown=4, runs=1)
            print(f"  on {POOR['name']}: {poor['middle']} s; with the processor slowed four times: {slow['middle']} s")
            browser.close()
    finally:
        server.shutdown()
    timing = {'target_seconds': SECONDS, 'judged_on': good, 'for_information': [poor, slow],
              'note': 'Headless Chromium drawing in software on this machine. A phone draws the first frame faster and may parse the script slower.',
              'passed': good['middle'] <= SECONDS}
    result = {'first_visit': visit, 'time_to_use': timing,
              'frames_a_second': {'ran': False, 'why': 'no graphics chip here: needs real phones'},
              'passed': visit['passed'] and timing['passed']}
    write_json(RESULTS / 'speed.json', result)
    print('speed pass: ' + ('passed' if result['passed'] else 'MISSED'))
    return result


if __name__ == '__main__':
    sys.exit(0 if main()['passed'] else 1)
