"""A drawing test for Phase 3: the four scenarios on one sheet, in the kind of sketch the future view could use.

Flat paper land with pencil hatching on a plain sea, and no relief: the scenarios say where continents
go, not what they look like. Each pixel asks each block "were you here?" by turning the pixel back to
today and looking up which block that spot rides. The site's shader can draw the future the same way.
Where two blocks overlap, the hatching is crossed: the published blocks are rigid and run into each other.

Reads the bundle's future.json (pipeline/future.py) and the present-day elevation map.
Usage: python3 phase3/sheet.py docs/img/four-futures-test.webp
"""
import json, sys
import cv2, netCDF4, numpy as np
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, str(__import__('pathlib').Path(__file__).resolve().parent.parent / 'pipeline'))
import future as F
from lib import OUT, WORK
b = json.load(open(OUT / 'future.json'))
W, H = b['grid']['width'], b['grid']['height']
grid = np.zeros(W * H, np.uint8); at = 0
for v, n in zip(b['grid']['runs'][::2], b['grid']['runs'][1::2]):
    grid[at:at + n] = v; at += n
grid = grid.reshape(H, W)
with netCDF4.Dataset(next((WORK / 'paleodem_6min').rglob('Map01_*_0Ma.nc'))) as ds:
    z = np.asarray(ds.variables['z'][:], np.float32); lat = np.asarray(ds.variables['latitude'][:])
if lat[0] < lat[-1]: z = z[::-1]
land = z[:-1, :-1] > 0                                   # 1800 x 3600, from the north pole, from 180 west
S = 2                                                     # drawn at twice the size, then shrunk
R = 150 * S; SIZE = 2 * R + 40 * S
TABLE, SEA, PAPER, INK, PIN = (221, 226, 227), (214, 226, 229), (251, 250, 247), (27, 29, 30), (226, 82, 44)
yy, xx = np.mgrid[0:SIZE, 0:SIZE]
px, py = (xx - SIZE / 2) / R, -(yy - SIZE / 2) / R
disc = px ** 2 + py ** 2 <= 1
depth = np.sqrt(np.clip(1 - px ** 2 - py ** 2, 0, 1))
def view(lon0, lat0):
    lo, la = np.radians(lon0), np.radians(lat0)
    toward = np.array([np.cos(la) * np.cos(lo), np.cos(la) * np.sin(lo), np.sin(la)])
    east = np.array([-np.sin(lo), np.cos(lo), 0.0]); north = np.cross(toward, east)
    return toward, east, north
# each block's middle today, weighted by ground: to aim each drawing at where the land is
_la = np.radians(90 - (np.arange(H) + 0.5) / H * 180); _lo = np.radians((np.arange(W) + 0.5) / W * 360 - 180)
_cells = np.stack([np.cos(_la)[:, None] * np.cos(_lo)[None, :], np.cos(_la)[:, None] * np.sin(_lo)[None, :], np.sin(_la)[:, None] * np.ones(W)[None, :]], axis=-1)
MIDDLES = [(_cells * (np.cos(_la)[:, None, None] * (grid == i + 1)[..., None])).sum(axis=(0, 1)) for i in range(len(b['blocks']))]
def aim(scenario, ahead):
    v = sum(F.turn(F.stored(scenario, i, ahead), m) for i, m in enumerate(MIDDLES)); v = v / np.linalg.norm(v)
    return float(np.degrees(np.arctan2(v[1], v[0]))), float(np.clip(np.degrees(np.arcsin(v[2])), -55, 55))
def globe(scenario, ahead, lon0=None, lat0=None, marks=()):
    if lon0 is None: lon0, lat0 = aim(scenario, ahead)
    toward, east, north = view(lon0, lat0)
    v = depth[..., None] * toward + px[..., None] * east + py[..., None] * north
    owner = np.zeros((SIZE, SIZE), np.uint8); count = np.zeros((SIZE, SIZE), np.uint8)
    for i in range(len(b['blocks'])):
        q = F.stored(scenario, i, ahead)
        back = F.turn(np.append(-q[:3], q[3]), v.reshape(-1, 3)).reshape(SIZE, SIZE, 3)
        lon = np.degrees(np.arctan2(back[..., 1], back[..., 0])); la = np.degrees(np.arcsin(np.clip(back[..., 2], -1, 1)))
        gx = np.clip(((lon + 180) / 360 * W).astype(int), 0, W - 1); gy = np.clip(((90 - la) / 180 * H).astype(int), 0, H - 1)
        lx = np.clip(((lon + 180) / 360 * 3600).astype(int), 0, 3599); ly = np.clip(((90 - la) / 180 * 1800).astype(int), 0, 1799)
        here = disc & (grid[gy, gx] == i + 1) & land[ly, lx]
        count += here; owner[here & (owner == 0)] = i + 1
    img = np.zeros((SIZE, SIZE, 3), np.float32) + TABLE
    shade = 0.90 + 0.10 * depth                           # a little darker toward the edge, as a ball is
    img[disc] = (np.array(SEA) * shade[..., None])[disc]
    equator = disc & (np.abs(v[..., 2]) < 0.006) & ((xx // (3 * S)) % 2 == 0)
    img[equator] = img[equator] * 0.45 + np.array((20, 88, 107)) * 0.55
    is_land = owner > 0
    hatch = ((xx + yy) % (7 * S) < 1.2 * S)
    cross = ((xx - yy) % (7 * S) < 1.2 * S)
    paper = np.array(PAPER) * shade[..., None]
    img[is_land] = paper[is_land]
    img[is_land & hatch] = img[is_land & hatch] * 0.86 + np.array(INK) * 0.14
    img[(count > 1) & cross] = img[(count > 1) & cross] * 0.7 + np.array(INK) * 0.3      # where two continents overlap
    edge = cv2.morphologyEx(owner, cv2.MORPH_GRADIENT, np.ones((3, 3), np.uint8)) > 0
    edge = cv2.dilate(edge.astype(np.uint8), np.ones((S, S), np.uint8)) > 0
    img[edge & disc] = img[edge & disc] * 0.25 + np.array(INK) * 0.75
    rim = np.abs(np.sqrt(px ** 2 + py ** 2) - 1) < 1.2 / R * S
    img[rim] = img[rim] * 0.4 + np.array(INK) * 0.6
    out = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).resize((SIZE // S, SIZE // S), Image.LANCZOS)
    d = ImageDraw.Draw(out)
    for name, lon, lat_ in marks:
        blk = int(grid[min(H - 1, int((90 - lat_) / 180 * H)), min(W - 1, int((lon + 180) / 360 * W))]) - 1
        p = F.turn(F.stored(scenario, blk, ahead), F.vec(lon, lat_))
        if p @ toward > 0.05:
            x, y = SIZE / S / 2 + (p @ east) * R / S, SIZE / S / 2 - (p @ north) * R / S
            d.ellipse([x - 4, y - 4, x + 4, y + 4], fill=PIN, outline=PAPER, width=1)
    return out
font = lambda n: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', n)
plain = lambda n: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', n)
if __name__ == '__main__':
    cell = SIZE // S; times = [25, 100, 175, None]
    sheet = Image.new('RGB', (150 + 4 * cell, 60 + 4 * (cell + 8) + 40), TABLE); d = ImageDraw.Draw(sheet)
    d.text((16, 14), 'Four futures, as the published files have them. Each globe faces the land. Dots: Miami and Dakar.', fill=INK, font=font(17))
    marks = [('Miami', -80.19, 25.76), ('Dakar', -17.47, 14.72)]
    for r, s in enumerate(b['scenarios']):
        y = 60 + r * (cell + 8)
        d.text((16, y + cell / 2 - 22), s['name'].replace(' ', '\n'), fill=INK, font=font(15), spacing=4)
        for c, t in enumerate(times):
            t = s['ends'] if t is None else t
            sheet.paste(globe(s, float(t), marks=marks), (150 + c * cell, y))
            d.text((150 + c * cell + 20, y + 4), f'+{int(t)} million years', fill=INK, font=plain(12))
    d.text((16, 60 + 4 * (cell + 8) + 10), 'A drawing test, not the site. The dotted line is the equator. Data: Davies, Green & Duarte 2018, CC BY-NC 3.0.', fill=INK, font=plain(12))
    sheet.save(sys.argv[1], quality=86); print(sheet.size)
