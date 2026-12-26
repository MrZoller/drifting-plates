"""Shared paths and helpers for the data build.

The build reuses Phase 0's dataset loaders and its sampled rotations. Source datasets and
intermediate files live in $DRIFTING_PLATES_DATA (default phase0/data); nothing there is committed.
The finished bundle is written to site/public/data/<version>/, which is committed: the host builds
the site from the repository (docs/hosting.md).
"""
import gzip
import hashlib
import json
import pathlib
import sys

REPO = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO / 'phase0'))
from common import BUILD, DATA, RAW, WORK, EARTH_RADIUS_KM, load_model, model_files, write_json  # noqa: E402,F401

MODEL = 'cao2024'
VERSION = 'v1'
OUT = REPO / 'site' / 'public' / 'data' / VERSION
RESULTS = REPO / 'pipeline' / 'results'
FIXTURES = REPO / 'site' / 'tests' / 'fixtures'
SPAN_MA = 1000.0          # v1 reaches back this far


def sha256(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for chunk in iter(lambda: f.read(1 << 20), b''):
            h.update(chunk)
    return h.hexdigest()


def gzip_size(path):
    return len(gzip.compress(pathlib.Path(path).read_bytes(), 9))


def write_packed(path, raw):
    """Write a binary file of the bundle packed with gzip. The site unpacks it itself.

    Hosts compress text on the way out, but few compress a file of plain bytes: Cloudflare's list of
    types it compresses leaves out application/octet-stream. Packed here, the file is the same size
    on the wire whatever serves it. mtime=0 keeps the packed bytes the same from one build to the next."""
    packed = gzip.compress(raw, 9, mtime=0)
    pathlib.Path(path).write_bytes(packed)
    return len(packed)


def keyframe_table():
    """Plate ids in the order the site numbers them, with each plate's keyframe rows."""
    table = json.loads((BUILD / MODEL / 'keyframes.json').read_text())
    plates = sorted(int(p) for p in table['plates'])
    return plates, {int(p): v for p, v in table['plates'].items()}, table
