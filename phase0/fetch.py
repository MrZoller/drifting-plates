"""Download the Phase 0 datasets, verify their checksums and unpack them.

Usage: python3 fetch.py
Files go to $DRIFTING_PLATES_DATA (default ./data), which git ignores.
"""
import hashlib
import sys
import urllib.parse
import urllib.request
import zipfile

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from common import RAW, WORK, SOURCES  # noqa: E402


def md5(path):
    h = hashlib.md5()
    with open(path, 'rb') as f:
        for chunk in iter(lambda: f.read(1 << 20), b''):
            h.update(chunk)
    return h.hexdigest()


def main():
    RAW.mkdir(parents=True, exist_ok=True)
    WORK.mkdir(parents=True, exist_ok=True)
    ok = True
    for ds in SOURCES['datasets']:
        if ds.get('manual'):
            print(f"[manual] {ds['key']}: {ds['manual']}")
            continue
        for f in ds['files']:
            dest = RAW / f['name']
            if not dest.exists():
                url = ds['url_template'].format(name=urllib.parse.quote(f['name']))
                print(f"[fetch] {f['name']}")
                urllib.request.urlretrieve(url, dest)
            got = md5(dest)
            if got != f['md5']:
                print(f"[BAD CHECKSUM] {f['name']}: {got} != {f['md5']}")
                ok = False
                continue
            out = WORK / f['unpack_to']
            if not out.exists():
                out.mkdir(parents=True)
                with zipfile.ZipFile(dest) as z:
                    z.extractall(out)
            print(f"[ok] {f['name']} -> {out}")
    sys.exit(0 if ok else 1)


if __name__ == '__main__':
    main()
