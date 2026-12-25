"""Ancient land, sea floor and ice for the globe, as pictures in present-day coordinates.

The globe moves every plate with the Cao et al. 2024 model. The PaleoDEMs were drawn with a
different plate model, PALEOMAP, so they cannot be wrapped round the globe as they are: the
coastlines would sit hundreds of kilometers from the plates that carry them. Instead each map is
brought back to where its ground is today. Every spot of a present-day grid is moved back with the
PALEOMAP model, the one the map was drawn with, and the map's height is read there. The site then
looks the picture up from where each piece of crust sits today, exactly as it does for the
present-day relief, so land and sea ride on the plates and coastlines cannot drift off them.

One picture per map age, 109 of them. A spot whose crust did not exist yet at that age, by the
PALEOMAP model, has no reading. The two models do not agree on where continents end: the model
that moves the globe carries a continent's crust out to the foot of its slope, and PALEOMAP stops
nearer the shore. Left alone, that strip would show today's sea along every old suture, a blue
line through the middle of Pangaea. So a spot with no reading takes the nearest reading if one
lies within 400 km, measured on the sphere. A second, smaller picture per age says where the old
maps are used at all (a reading, or the continuation of one), and how much of the pixel lay under
an ice sheet (from ice.py). Everywhere else the site keeps today's surface, carried back.

Heights are stored in one byte: 128 is sea level, and the step is fine near sea level and coarse
far from it (the square root of the height), because the shoreline is what the eye follows.

Writes paleo-*.webp, paleo-known.webp and paleo.json to the bundle. Usage: python3 pipeline/paleo.py
"""
import json
import sys

import cv2
import numpy as np
import pygplates
from PIL import Image
from scipy.spatial import cKDTree

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from ice import atlas_maps, ice_mask, nearest_map, on_nodes  # noqa: E402
from lib import EARTH_RADIUS_KM, OUT, RESULTS, WORK, load_model, write_json  # noqa: E402
from sea import DEEP_M, assign_plates, dem_files, read_dem, rotation_matrix, unit  # noqa: E402

WIDTH, HEIGHT = 512, 256      # the maps hold about 1 degree of detail; this is 0.7 degrees a pixel
Z_MAX = 7500.0                # heights and depths beyond this are stored as this
TILE_COLS, TILE_ROWS = 4, 7   # pictures per file: 28, so four files hold the 109 ages
MASK_SHRINK = 2               # the "known and ice" pictures are this many times smaller each way
MASK_COLS = 8
QUALITY = 90
BLUR_PIXELS = 0.4             # the 6 arc-minute map is smoothed by this share of a picture pixel before it is read
CONTINUE_KM = 400             # a spot with no reading takes the nearest one within this distance
PLAIN_M = -4100.0             # stored where the old maps say nothing; the site does not draw it


def encode(z):
    s = np.sign(z) * np.sqrt(np.minimum(np.abs(z), Z_MAX) / Z_MAX)
    return np.clip(np.rint(128 + 127 * s), 1, 255).astype(np.uint8)


def decode(v):
    s = (v.astype(np.float32) - 128) / 127
    return np.sign(s) * s * s * Z_MAX


def level_poles(z):
    """The pole rows carry a few calibration cells (10,500 m in places). Level them."""
    z = z.copy()
    z[-1, :] = np.median(z[-2, :])
    z[0, :] = np.median(z[1, :])
    return z


def smooth(a, sigma):
    """Gaussian blur on the node grid that wraps round the date line."""
    pad = int(np.ceil(3 * sigma)) + 1
    wide = np.concatenate([a[:, -pad:], a, a[:, :pad]], axis=1)
    return cv2.GaussianBlur(wide, (0, 0), sigma, borderType=cv2.BORDER_REPLICATE)[:, pad:-pad]


def read_at(grid, v):
    """Bilinear reading of a 1801 x 3600 node grid (south first, from 180 W) at unit vectors v."""
    fi = (np.degrees(np.arcsin(np.clip(v[:, 2], -1, 1))) + 90) / 0.1
    fj = ((np.degrees(np.arctan2(v[:, 1], v[:, 0])) + 180) / 0.1) % 3600
    i0 = np.clip(np.floor(fi).astype(int), 0, 1799)
    j0 = np.floor(fj).astype(int) % 3600
    j1 = (j0 + 1) % 3600
    a, b = (fi - i0).astype(np.float32), (fj - np.floor(fj)).astype(np.float32)
    return ((grid[i0, j0] * (1 - b) + grid[i0, j1] * b) * (1 - a) + (grid[i0 + 1, j0] * (1 - b) + grid[i0 + 1, j1] * b) * a)


def continue_readings(vec, known, layers):
    """Give each spot without a reading the nearest reading within CONTINUE_KM, on the sphere.

    vec: unit vectors of the pixels. known: which have a reading. layers: arrays to fill in place.
    Returns which pixels the old maps are used for: a reading, or the continuation of one.
    """
    shown = known.copy()
    if known.all() or not known.any():
        return shown
    have, lack = np.nonzero(known)[0], np.nonzero(~known)[0]
    reach = 2 * np.sin(CONTINUE_KM / EARTH_RADIUS_KM / 2)
    d, n = cKDTree(vec[have]).query(vec[lack], k=1, distance_upper_bound=reach, workers=-1)
    near = np.isfinite(d)
    for a, plain in layers:
        a[lack] = plain
        a[lack[near]] = a[have[n[near]]]
    shown[lack[near]] = True
    return shown


def even_out_poles(picture):
    """Smooth each row east to west in step with how little ground its pixels cover.

    Toward the poles of the picture a pixel is a sliver, far finer than anything the maps hold, and
    the lossy packing leaves ripples there that the site's relief shading would pick out.
    """
    out = picture.copy()
    lat = 90 - 180 / HEIGHT * (np.arange(HEIGHT) + 0.5)
    for y in np.nonzero(np.cos(np.radians(lat)) < 0.6)[0]:
        sigma = min(0.45 / max(np.cos(np.radians(lat[y])), 1e-3), WIDTH / 8)
        pad = min(int(np.ceil(3 * sigma)) + 1, WIDTH)
        row = np.concatenate([picture[y, -pad:], picture[y], picture[y, :pad]])[None, :]
        out[y] = cv2.GaussianBlur(row, (0, 1), sigmaX=sigma, sigmaY=0.1, borderType=cv2.BORDER_REPLICATE)[0, pad:-pad]
    return out


def present_day_grid():
    lon = -180 + 360 / WIDTH * (np.arange(WIDTH) + 0.5)
    lat = 90 - 180 / HEIGHT * (np.arange(HEIGHT) + 0.5)          # north first, like the relief picture
    glon, glat = np.meshgrid(lon, lat)
    return glon.ravel(), glat.ravel()


def place_on_plates(rm, files, lon, lat):
    """The PALEOMAP plate under each pixel. Slow, so it is kept between runs."""
    cache = WORK / f'paleo_plates_{WIDTH}x{HEIGHT}.npz'
    if cache.exists():
        d = np.load(cache)
        return d['plate'], d['appears']
    part = pygplates.PlatePartitioner(pygplates.FeatureCollection(str(files['static_polygons'])), rm)
    plate, appears = assign_plates(part, lon, lat)
    np.savez(cache, plate=plate, appears=appears)
    return plate, appears


def pictures():
    """Yields (age, heights in meters, ice 0..1, known) for each map, on the present-day grid."""
    rm, files = load_model('paleomap')
    lon, lat = present_day_grid()
    plate, appears = place_on_plates(rm, files, lon, lat)
    vec = unit(lon, lat)
    groups = {int(p): np.nonzero(plate == p)[0] for p in np.unique(plate) if p >= 0}
    maps = atlas_maps()
    sigma = BLUR_PIXELS * (360 / WIDTH) / 0.1
    for age, path in dem_files():
        raw = read_dem(path)
        z = smooth(level_poles(raw), sigma)
        ice = on_nodes(ice_mask(maps[nearest_map(age, maps)[0]], raw, age)) & (raw > DEEP_M)
        ice = smooth(ice.astype(np.float32), sigma) if ice.any() else None
        height = np.zeros(len(lon), np.float32)
        frozen = np.zeros(len(lon), np.float32)
        known = np.zeros(len(lon), bool)
        for pid, idx in groups.items():
            rot = rm.get_rotation(age, pid, use_identity_for_missing_plate_ids=False)
            if rot is None:
                continue
            idx = idx[appears[idx] >= age]
            if not len(idx):
                continue
            v = vec[idx] @ rotation_matrix(rot).T
            height[idx] = read_at(z, v)
            if ice is not None:
                frozen[idx] = read_at(ice, v)
            known[idx] = True
        layers = [(height, PLAIN_M)] + ([(frozen, 0.0)] if ice is not None else [])
        shown = continue_readings(vec, known, layers)
        shape = (HEIGHT, WIDTH)
        yield (age, even_out_poles(height.reshape(shape)), even_out_poles(frozen.reshape(shape)) if ice is not None else None,
               shown.reshape(shape), known.reshape(shape))


def sheet(tiles, cols):
    h, w = tiles[0].shape
    rows = -(-len(tiles) // cols)
    out = np.zeros((rows * h, cols * w), np.uint8)
    for n, t in enumerate(tiles):
        r, c = divmod(n, cols)
        out[r * h:(r + 1) * h, c * w:(c + 1) * w] = t
    return out, rows


def mask(known, ice):
    """0: the old maps are not used here. 1 to 255: they are, and how much of the pixel lay under an ice sheet."""
    size = (WIDTH // MASK_SHRINK, HEIGHT // MASK_SHRINK)
    small = lambda a: cv2.resize(a.astype(np.float32), size, interpolation=cv2.INTER_AREA)
    frozen = np.clip(small(ice), 0, 1) if ice is not None else 0
    return np.where(small(known) >= 0.5, 1 + np.rint(frozen * 254), 0).astype(np.uint8)


def main():
    ages, heights, masks, ice_ages, rows_out = [], [], [], [], []
    for age, height, ice, shown, known in pictures():
        ages.append(age)
        heights.append(encode(height))
        masks.append(mask(shown, ice))
        if masks[-1].max() > 128:
            ice_ages.append(age)
        rows_out.append({'age_ma': age, 'reading': round(float(known.mean()), 4), 'continued': round(float((shown & ~known).mean()), 4)})
        if len(ages) % 20 == 1:
            print(f'  {age:5.0f} Ma  a reading for {rows_out[-1]["reading"]:.1%} of pixels, continued over {rows_out[-1]["continued"]:.1%} more', flush=True)
    OUT.mkdir(parents=True, exist_ok=True)
    for old in OUT.glob('paleo-*.webp'):
        old.unlink()
    per_file = TILE_COLS * TILE_ROWS
    files, total, errors = [], 0, []
    for n in range(0, len(ages), per_file):
        tiles = heights[n:n + per_file]
        picture, rows = sheet(tiles, TILE_COLS)
        name = f'paleo-{n // per_file}.webp'
        Image.fromarray(picture, 'L').save(OUT / name, quality=QUALITY, method=6)
        back = np.asarray(Image.open(OUT / name).convert('L'))
        errors.append((decode(back) - decode(picture)).ravel())
        files.append({'file': name, 'first': n, 'count': len(tiles), 'cols': TILE_COLS, 'rows': rows})
        total += (OUT / name).stat().st_size
    errors = np.concatenate(errors)
    truth = decode(np.concatenate([sheet(heights[n:n + per_file], TILE_COLS)[0].ravel() for n in range(0, len(ages), per_file)]))
    near_shore = np.abs(truth) < 200
    mask_picture, mask_rows = sheet(masks, MASK_COLS)
    Image.fromarray(mask_picture, 'L').save(OUT / 'paleo-known.webp', lossless=True, method=6)
    mask_bytes = (OUT / 'paleo-known.webp').stat().st_size
    meta = {
        'size': [WIDTH, HEIGHT], 'ages': ages, 'z_max': Z_MAX,
        'encoding': 'one byte per pixel; s = (byte - 128) / 127; height in meters = sign(s) * s * s * z_max',
        'layout': 'tiles in reading order; each tile runs north to south, from 180 W',
        'files': files,
        'known': {'file': 'paleo-known.webp', 'size': [WIDTH // MASK_SHRINK, HEIGHT // MASK_SHRINK], 'cols': MASK_COLS, 'rows': mask_rows,
                  'encoding': '0: the old maps say nothing here at that age. Otherwise (byte - 1) / 254 is the share of the pixel under an ice sheet'},
        'ice_ages': ice_ages,
    }
    (OUT / 'paleo.json').write_text(json.dumps(meta, separators=(',', ':')))
    write_json(RESULTS / 'paleo.json', {
        'size': [WIDTH, HEIGHT], 'ages': len(ages), 'quality': QUALITY,
        'bytes': {'heights': total, 'known_and_ice': mask_bytes, 'index': (OUT / 'paleo.json').stat().st_size},
        'packing_error_m': {'typical_within_200_m_of_sea_level': round(float(np.abs(errors[near_shore]).mean()), 1),
                            'worst_within_200_m_of_sea_level': round(float(np.abs(errors[near_shore]).max()), 1),
                            'typical_anywhere': round(float(np.abs(errors).mean()), 1),
                            'pixels_on_the_wrong_side_of_sea_level': round(float(((truth > 0) != (truth + errors > 0)).mean()), 5)},
        'ages_with_ice': len(ice_ages),
        'by_age': rows_out,
    })
    print(f'{len(ages)} ages, heights {total:,} bytes in {len(files)} files, known and ice {mask_bytes:,} bytes')
    print(json.dumps(json.loads((RESULTS / 'paleo.json').read_text())['packing_error_m']))


if __name__ == '__main__':
    main()
