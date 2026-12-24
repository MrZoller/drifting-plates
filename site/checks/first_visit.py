"""Time a first visit in a headless browser at phone size: load the page, type a city, press
Enter, and wait for the first run to rest 250 million years back.

This is a stand-in, not the gate. The Phase 1 gate is a person who has never seen the site,
holding a real phone. Headless Chromium draws the globe in software, so frame rates here say
nothing about real devices; the times that matter are when things happen.

Usage: serve site/dist (for example: python3 -m http.server 4173 --directory site/dist), then
       python3 site/checks/first_visit.py [url]
Needs Playwright with Chromium. Writes pipeline/results/first_visit.json.
"""
import json
import pathlib
import sys
import time

from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:4173/'
CITY = 'San Antonio'
OUT = pathlib.Path(__file__).resolve().parents[2] / 'pipeline' / 'results' / 'first_visit.json'


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(args=['--enable-unsafe-swiftshader'])
        page = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True).new_page()
        start = time.time()
        since = lambda: round(time.time() - start, 2)
        page.goto(URL)
        page.wait_for_function("document.getElementById('app').dataset.state === 'ready'")
        ready = since()
        page.click('#place')
        page.keyboard.type(CITY, delay=110)                 # an unhurried typist
        page.wait_for_selector('#matches li')
        typed = since()
        page.keyboard.press('Enter')
        page.wait_for_function("!document.getElementById('pinned').hidden && document.getElementById('readout-main').textContent.length > 0")
        first = since()
        first_words = page.inner_text('#readout-main')
        page.wait_for_function('window.driftingPlates.state.playing === 1', timeout=20000)
        moving = since()
        page.wait_for_function('window.driftingPlates.state.playing === 0 && window.driftingPlates.state.age === 250', timeout=60000)
        rest = since()
        result = {
            'note': 'Headless Chromium at 390 x 844, software rendering, site served from this machine with no network delay.',
            'city': CITY,
            'seconds_from_page_load': {'globe_on_screen': ready, 'city_typed': typed, 'pin_dropped_with_first_readout': first,
                                       'moving_back_in_time': moving, 'resting_250_million_years_back': rest},
            'first_run_seconds': round(rest - moving, 2),
            'first_readout': first_words,
            'resting_readout': page.inner_text('#readout-main'),
        }
        browser.close()
    OUT.write_text(json.dumps(result, indent=1) + '\n')
    print(json.dumps(result, indent=1))


if __name__ == '__main__':
    main()
