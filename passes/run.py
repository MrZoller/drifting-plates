"""Run the eight passes one after another: speed, sizes, access, browsers, taps, postcard, motion, draw. Exits 1 if any missed.

Each is a stand-in for people with real devices, and says in its own header what it cannot see.
They need the data bundle (python3 pipeline/build.py), the site's npm packages, and Playwright with
Chromium; the browser pass also uses Firefox and WebKit if Playwright has them
(playwright install chromium firefox webkit).

Usage: python3 passes/run.py [--stories]       --stories: the device pass also walks every story on phones
Results: passes/results/*.json
"""
import subprocess
import sys

from common import REPO, build_site

if __name__ == '__main__':
    build_site()
    missed = []
    for name, extra in (('speed', []), ('sizes', [a for a in sys.argv[1:] if a == '--stories']), ('access', []), ('browsers', []), ('taps', []), ('postcard', []), ('motion', []), ('draw', [])):
        print(f'\n== {name}')
        if subprocess.run([sys.executable, f'passes/{name}.py', '--built', *extra], cwd=REPO).returncode:
            missed.append(name)
    print('\n' + ('every pass passed' if not missed else 'MISSED: ' + ', '.join(missed)))
    sys.exit(1 if missed else 0)
