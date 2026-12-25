"""Paint the present-day relief picture that the globe wraps around its plates.

Source: the 0 Ma map of the Scotese & Wright PaleoDEM set, on a 6 arc-minute grid. Land is tinted
by height and the sea floor by depth, then both are shaded as if lit from the north-west, the
convention on printed relief maps. A second, smaller picture says how deep the water is (black on
land), so the site can give water its own shine.

The sea is meant to read as thin water over a floor with shapes of its own. Depth alone does not
do that: a ridge 2 km high on a floor 5 km down is one dark blue beside another. So the floor is
shaded from the grid nearly as it comes, and each spot is tinted as if it were shallower or deeper
by how far it stands above or below the floor around it. Ridges, seamount chains and fracture
zones come up light, trenches go dark, and the broad run from shelf to deep plain keeps its colors.

This is today's surface. The site carries it back on the plates, so in the past it shows today's
shapes in older positions, not ancient shorelines. Those arrive with the Phase 2 maps.

Writes relief.webp and water.webp to the bundle. Usage: python3 pipeline/relief.py
"""
import sys

import cv2
import netCDF4
import numpy as np
from PIL import Image

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from lib import OUT, RESULTS, WORK, write_json  # noqa: E402

WIDTH, HEIGHT = 2048, 1024
LAND_EXAGGERATION = 34.0       # how much taller than life the land is shaded
SEA_EXAGGERATION = 22.0        # the sea floor of the old maps, which the site shades itself (tints.js keeps this in step)
FLOOR_EXAGGERATION = 36.0      # today's sea floor, shaded here
FLOOR_BLUR = 0.7               # grid cells the depths are smoothed by before shading; the old value, 1.6, wiped out fracture zones
FLOOR_SHADE = 0.72             # how strongly the shading shows
RISE_REACH = 18                # grid cells (1.8 degrees) that count as "the floor around" a spot
RISE_GAIN = 1.2                # a rise is tinted this many times its own height shallower, a deep as much deeper
RISE_LIMIT = 1500.0            # meters; taller rises and deeper deeps count as this
QUALITY = 84

LAND_STOPS = [(0, '#C9D2B2'), (350, '#D9D8B6'), (1200, '#E6DCBA'), (3000, '#F1EAD9'), (5200, '#F8F4EC')]
SEA_STOPS = [(0, '#A9DCD0'), (150, '#93CFC6'), (1000, '#5FA9B4'), (3000, '#2E7F92'), (4800, '#1A6074'), (7500, '#124F62')]


def rgb(h):
    return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], dtype=np.float32) / 255


def ramp(values, stops):
    xs = np.array([s[0] for s in stops], dtype=np.float32)
    cols = np.stack([rgb(s[1]) for s in stops])
    return np.stack([np.interp(values, xs, cols[:, k]) for k in range(3)], axis=-1)


def hillshade(z, exaggeration, cell_m):
    """Lambert shading from the north-west at 45 degrees. z is meters, rows run north to south."""
    lat = np.linspace(90, -90, z.shape[0])[:, None]
    dx = cv2.Sobel(z, cv2.CV_32F, 1, 0, ksize=3) / (8 * cell_m * np.maximum(np.cos(np.radians(lat)), 0.05))
    dy = cv2.Sobel(z, cv2.CV_32F, 0, 1, ksize=3) / (8 * cell_m)       # positive down the image, which is south
    nx, ny, nz = -dx * exaggeration, dy * exaggeration, np.ones_like(z)
    norm = np.sqrt(nx * nx + ny * ny + nz * nz)
    light = np.array([-0.5, 0.5, 0.7071], dtype=np.float32)            # west, north, up
    return np.clip((nx * light[0] + ny * light[1] + nz * light[2]) / norm, 0, 1)


def floor_contrast(color, wet):
    """How much the deep floor's shapes show in a picture: the typical difference between a pixel's
    brightness and the brightness around it, as a share of the mean, over water deeper than 2,000 m.
    Rows near the poles are left out; a pixel there is a sliver of ground."""
    lum = color @ np.array([0.299, 0.587, 0.114], np.float32)
    deep = cv2.resize(wet, (lum.shape[1], lum.shape[0])) > 0.25 + 0.75 * np.sqrt(2000 / 6000)
    rows = slice(lum.shape[0] // 6, 5 * lum.shape[0] // 6)
    apart = np.abs(lum - cv2.GaussianBlur(lum, (0, 0), 6))[rows][deep[rows]]
    return float(apart.mean() / lum[rows][deep[rows]].mean())


def main():
    path = next((WORK / 'paleodem_6min').rglob('Map01_*_0Ma.nc'))
    with netCDF4.Dataset(path) as ds:
        z = np.asarray(ds.variables['z'][:], dtype=np.float32)
        lat = np.asarray(ds.variables['latitude'][:])
    if lat[0] < lat[-1]:
        z = z[::-1]                         # rows north to south
    z[0, :] = np.median(z[0, 16:])          # the pole row carries a few calibration cells (10,500 m); level it
    z = np.ascontiguousarray(z[:-1, :-1])   # drop the repeated pole row and seam column: 1800 x 3600
    cell_m = 6371000 * np.radians(0.1)
    wrap = np.concatenate([z[:, -2:], z, z[:, :2]], axis=1)             # so shading has no seam at 180 degrees
    smooth = cv2.GaussianBlur(wrap, (0, 0), 0.8)
    shade_land = hillshade(smooth, LAND_EXAGGERATION, cell_m)[:, 2:-2]
    shade_sea = hillshade(cv2.GaussianBlur(wrap, (0, 0), FLOOR_BLUR), FLOOR_EXAGGERATION, cell_m)[:, 2:-2]
    # how far each spot of the floor stands above or below the floor around it; land counts as sea level
    pad = 4 * RISE_REACH
    floor = np.minimum(np.concatenate([z[:, -pad:], z, z[:, :pad]], axis=1), 0)
    rise = (cv2.GaussianBlur(floor, (0, 0), 1.0) - cv2.GaussianBlur(floor, (0, 0), RISE_REACH))[:, pad:-pad]
    seen_depth = np.clip(-z - RISE_GAIN * np.clip(rise, -RISE_LIMIT, RISE_LIMIT), 0, SEA_STOPS[-1][0])
    flat = float(hillshade(np.zeros((3, 3), np.float32), 1, cell_m)[1, 1])    # shade of level ground
    land = ramp(np.clip(z, 0, None), LAND_STOPS) * (0.80 + 0.62 * (shade_land - flat))[..., None]
    sea = ramp(seen_depth, SEA_STOPS) * (0.95 + FLOOR_SHADE * (shade_sea - flat))[..., None]
    water = (z < 0).astype(np.float32)
    small = lambda a: cv2.resize(a, (WIDTH, HEIGHT), interpolation=cv2.INTER_AREA)
    w = small(water)
    color = small(sea) * w[..., None] + small(land) * (1 - w[..., None])
    depth = small(np.clip(-z, 0, 6000) / 6000)
    wet = np.where(w > 0.5, 0.25 + 0.75 * np.sqrt(depth), 0.0) * np.clip((w - 0.35) / 0.3, 0, 1)
    OUT.mkdir(parents=True, exist_ok=True)
    to8 = lambda a: (np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)
    Image.fromarray(to8(color), 'RGB').save(OUT / 'relief.webp', quality=QUALITY, method=6)
    Image.fromarray(to8(cv2.resize(wet, (WIDTH // 2, HEIGHT // 2), interpolation=cv2.INTER_AREA)), 'L').save(
        OUT / 'water.webp', quality=80, method=6)
    shipped = np.asarray(Image.open(OUT / 'relief.webp').convert('RGB'), np.float32) / 255
    shipped_wet = np.asarray(Image.open(OUT / 'water.webp').convert('L'), np.float32) / 255
    summary = {'source': path.name, 'size': [WIDTH, HEIGHT], 'land_exaggeration': LAND_EXAGGERATION,
               'sea_exaggeration': SEA_EXAGGERATION, 'floor': {'exaggeration': FLOOR_EXAGGERATION, 'blur_cells': FLOOR_BLUR, 'shade': FLOOR_SHADE,
                                                              'rise_reach_cells': RISE_REACH, 'rise_gain': RISE_GAIN, 'rise_limit_m': RISE_LIMIT},
               'bytes': (OUT / 'relief.webp').stat().st_size,
               'water_bytes': (OUT / 'water.webp').stat().st_size,
               'land_share': round(float(1 - water.mean()), 4),
               'deep_floor_contrast': round(floor_contrast(shipped, shipped_wet), 4),
               'deep_floor_contrast_before_the_floor_was_repainted': 0.0511}
    write_json(RESULTS / 'relief.json', summary)
    print(summary)


if __name__ == '__main__':
    main()
