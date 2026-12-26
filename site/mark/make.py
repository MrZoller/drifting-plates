"""Draws the site's mark, the ridge, and writes its icons.

The mark is a globe parting along a mid-ocean ridge, with new crust showing in the gap. The ridge is
stepped, as real ones are where faults offset them. It has two drawings: a full one with ink
outlines, and a plain one for a browser tab. Every edge of the plain one falls on a 16-pixel grid,
so it stays sharp at the smallest size a tab uses.

Writes:
  site/public/icon.svg              the plain drawing, for a browser tab at any size
  site/public/favicon-32.png        the same as a picture, for browsers that want one
  site/public/apple-touch-icon.png  180 px, for a phone's home screen: the full drawing on the site's table
  site/public/icon-192.png, icon-512.png   the same drawing for an Android home screen (site.webmanifest).
                                    The mark sits inside the middle four fifths, so a round mask cuts none of it
  docs/img/mark.svg                 the full drawing

Usage: python3 site/mark/make.py
Needs Playwright with Chromium, which turns the drawings into the two PNGs.
"""
import math
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
INK, TABLE, TABLE_FRONT, DEEP, PIN = '#1b1d1e', '#dde2e3', '#cad0d1', '#1a6074', '#e2522c'   # the site's own colors

# On a 64-unit square, 4 units to a pixel at tab size. The ridge runs down x = 36, 28, 32, stepping
# at y = 24 and 40, and each half is pulled 4 units from it. All of those are whole pixels at 16 px.
TOP_X, MID_X, LOW_X, STEP_A, STEP_B, PULL = 36, 28, 32, 24, 40, 4


def halves(r):
    """The two halves of a disc of radius r, cut along the ridge, as SVG paths before they are pulled apart."""
    top = 32 - math.sqrt(r * r - (TOP_X - 32) ** 2)
    low = 32 + math.sqrt(r * r - (LOW_X - 32) ** 2)
    ridge_down = f'V{STEP_A}H{MID_X}V{STEP_B}H{LOW_X}V{low:.2f}'
    ridge_up = f'V{STEP_B}H{MID_X}V{STEP_A}H{TOP_X}'
    west = f'M{TOP_X} {top:.2f}{ridge_down}A{r} {r} 0 1 1 {TOP_X} {top:.2f}Z'
    east = f'M{TOP_X} {top:.2f}A{r} {r} 0 0 1 {LOW_X} {low:.2f}{ridge_up}Z'
    return west, east


def mark(outlined):
    r = 25 if outlined else 27
    west, east = halves(r)
    ink = f' stroke="{INK}" stroke-width="3" stroke-linejoin="round"' if outlined else ''
    return (f'<circle cx="32" cy="32" r="{r - 1.5}" fill="{PIN}"/>'
            f'<path d="{west}" transform="translate({-PULL} 0)" fill="{DEEP}"{ink}/>'
            f'<path d="{east}" transform="translate({PULL} 0)" fill="{DEEP}"{ink}/>')


def on_the_table(body):
    """The full drawing as the site shows its globe: on the table, with its shadow."""
    return (f'<rect width="64" height="64" fill="{TABLE}"/><rect y="36" width="64" height="28" fill="{TABLE_FRONT}"/>'
            f'<ellipse cx="32" cy="55.5" rx="17" ry="2.6" fill="{INK}" opacity=".2"/>'
            f'<g transform="translate(32 30.5) scale(.76) translate(-32 -32)">{body}</g>')


def svg(body, title):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><title>{title}</title>{body}</svg>\n')


def png(page, drawing, size, path, clear):
    page.set_viewport_size({'width': size, 'height': size})
    page.set_content(f'<body style="margin:0">{drawing.replace("<svg ", f"<svg width={size} height={size} style=display:block ")}</body>')
    page.screenshot(path=str(path), omit_background=clear)


def main():
    plain = svg(mark(False), 'Drifting Plates')
    full = svg(mark(True), 'Drifting Plates')
    home = svg(on_the_table(mark(True)), 'Drifting Plates')
    (ROOT / 'site/public/icon.svg').write_text(plain)
    (ROOT / 'docs/img/mark.svg').write_text(full)
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_context(device_scale_factor=1).new_page()
        png(page, plain, 32, ROOT / 'site/public/favicon-32.png', clear=True)
        png(page, home, 180, ROOT / 'site/public/apple-touch-icon.png', clear=False)
        png(page, home, 192, ROOT / 'site/public/icon-192.png', clear=False)
        png(page, home, 512, ROOT / 'site/public/icon-512.png', clear=False)
        browser.close()
    print('wrote icon.svg, favicon-32.png, apple-touch-icon.png, icon-192.png, icon-512.png and docs/img/mark.svg')


if __name__ == '__main__':
    main()
