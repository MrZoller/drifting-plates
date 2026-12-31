"""Build the data bundle the site loads, write its manifest, then check it.

Steps, in order:
  1. the sampled rotations, keyframes and the point test's places from Phase 0 (run here if they are missing);
  2. mesh.py, motion.py, frame.py, relief.py, places.py, sea.py, paleo.py, base.py, outlines.py, plates.py,
     floor_age.py, future.py, future_lines.py: one layer of the bundle each;
  3. manifest.json: every file with its size and checksum, and the sources behind each layer;
  4. check.py: the accuracy checks, run with the site's own code on the bundle just built. The build
     fails here, with a non-zero exit, on any miss. Its flags pass through: --accept-pictures,
     --no-pictures, --no-service.

Datasets must already be in $DRIFTING_PLATES_DATA (python3 phase0/fetch.py).
Usage: python3 pipeline/build.py [--only frame.py,...] [--accept-pictures] [--no-pictures] [--no-service]
  --only   build just the layers named, and leave every other file of the bundle as it is. The manifest
           is still written afresh and the checks still run on the whole bundle.
"""
import datetime
import json
import subprocess
import sys

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from lib import BUILD, MODEL, OUT, REPO, VERSION, gzip_size, sha256, write_json  # noqa: E402


def run(*args):
    print('\n==', ' '.join(args))
    subprocess.run([sys.executable, *args], check=True, cwd=REPO)


def manifest():
    mine = json.loads((REPO / 'pipeline' / 'sources.json').read_text())
    datasets = {d['key']: d for d in json.loads((REPO / 'phase0' / 'sources.json').read_text())['datasets']}
    datasets.update({d['key']: d for d in mine['datasets']})
    layers = []
    for layer in mine['layers']:
        d = datasets[layer['dataset']]
        layers.append({'key': layer['key'], 'label': layer['label'], 'short': layer['short'], 'title': d['title'],
                       'authors': d['authors'], 'license': d['license'], 'record': d['record'],
                       'version': d.get('version', ''), 'doi': d.get('doi', ''), 'retrieved': d.get('retrieved', ''),
                       'processing': layer['processing']})
    files = {}
    for p in sorted(OUT.iterdir()):
        if p.name != 'manifest.json':
            files[p.name] = {'bytes': p.stat().st_size, 'gzip_bytes': gzip_size(p), 'sha256': sha256(p)}
    write_json(OUT / 'manifest.json', {'version': VERSION, 'built': datetime.date.today().isoformat(), 'model': MODEL,
                                       'files': files, 'sources': layers})
    first = ['mesh.bin', 'mesh.json', 'motion.bin', 'motion.json', 'relief.webp', 'water.webp', 'manifest.json']
    total = sum(files[f]['gzip_bytes'] for f in first if f in files)
    print(f'\nbundle {VERSION}: {len(files)} files, first load about {total / 1e6:.2f} MB compressed')


def main():
    if not (BUILD / MODEL / 'fine_samples.npz').exists():
        run('phase0/blend_error.py', MODEL)
    if not (BUILD / MODEL / 'keyframes.bin').exists():
        run('phase0/keyframes.py', MODEL)
    if not (BUILD / MODEL / 'cases.json').exists():
        run('phase0/export_rotations.py', MODEL)          # the 500 places of the point test
    steps = ('mesh.py', 'motion.py', 'frame.py', 'relief.py', 'places.py', 'sea.py', 'paleo.py', 'base.py', 'outlines.py', 'plates.py', 'floor_age.py', 'future.py', 'future_lines.py')
    flags = sys.argv[1:]
    only = None
    if '--only' in flags:
        at = flags.index('--only')
        only = flags[at + 1].split(',')
        flags = flags[:at] + flags[at + 2:]
        unknown = [s for s in only if s not in steps]
        if unknown:
            sys.exit(f'no such layer: {", ".join(unknown)}')
    for step in steps:
        if only is None or step in only:
            run(f'pipeline/{step}')
    manifest()
    # Last, the accuracy checks, on the bundle just built. A miss stops the build here, with a non-zero exit.
    run('pipeline/check.py', *flags)


if __name__ == '__main__':
    main()
