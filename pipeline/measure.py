"""Measure what a first visit downloads, from the built site in site/dist.

Counts each file as a server would send it: compressed with gzip unless it is already a
compressed format. Fonts for other alphabets and the place list are not part of the first view.
Usage: python3 pipeline/measure.py   (after npm run build in site/)
"""
import gzip
import sys

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from lib import REPO, RESULTS, VERSION, write_json  # noqa: E402

DIST = REPO / 'site' / 'dist'
PACKED = {'.webp', '.woff2', '.png', '.jpg'}
PACKED_NAMES = {'sea.bin'}          # packed by the pipeline itself
BUDGET = 2_500_000


def sent(path):
    raw = path.read_bytes()
    return len(raw) if path.suffix in PACKED or path.name in PACKED_NAMES else len(gzip.compress(raw, 9))


def main():
    data = DIST / 'data' / VERSION
    first = [DIST / 'index.html', *sorted((DIST / 'assets').glob('index-*.js')), *sorted((DIST / 'assets').glob('index-*.css')),
             *sorted((DIST / 'assets').glob('*-latin-wght-normal-*.woff2')),
             *[data / n for n in ('mesh.bin', 'mesh.json', 'motion.bin', 'motion.json', 'manifest.json', 'relief.webp', 'water.webp')]]
    later = [data / 'places-1.json', data / 'places-2.json', data / 'sea.json', data / 'sea.bin', data / 'outlines.json', data / 'outlines.webp', data / 'plates.json', data / 'plates.bin', data / 'future.json', data / 'future-lines.json', data / 'paleo.json', *sorted(data.glob('paleo-*.webp'))]
    rows = {str(p.relative_to(DIST)): sent(p) for p in first}
    total = sum(rows.values())
    out = {'first_view_bytes': total, 'budget_bytes': BUDGET, 'within_budget': total <= BUDGET, 'first_view_files': rows,
           'loaded_after_first_view': {str(p.relative_to(DIST)): sent(p) for p in later}}
    write_json(RESULTS / 'download.json', out)
    for k, v in rows.items():
        print(f'{v:9,d}  {k}')
    print(f'{total:9,d}  first view, of a {BUDGET:,d} byte budget')
    for k, v in out['loaded_after_first_view'].items():
        print(f'{v:9,d}  {k} (after the first view)')
    sys.exit(0 if out['within_budget'] else 1)


if __name__ == '__main__':
    main()
