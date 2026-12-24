"""Shared paths, model loaders and test places for the Phase 0 data spike.

Datasets are never committed. They live in the folder named by the
DRIFTING_PLATES_DATA environment variable (default: ./data, which is ignored by git)
and are fetched by fetch.py.
"""
import json
import math
import os
import pathlib

HERE = pathlib.Path(__file__).resolve().parent
DATA = pathlib.Path(os.environ.get('DRIFTING_PLATES_DATA', HERE / 'data'))
RAW = DATA / 'raw'
WORK = DATA / 'work'
BUILD = DATA / 'build'
RESULTS = HERE / 'results'

SOURCES = json.loads((HERE / 'sources.json').read_text())

EARTH_RADIUS_KM = 6371.0

# Present-day places used throughout: (name, lon, lat)
PLACES = [
    ('San Antonio', -98.49, 29.42),
    ('Miami', -80.19, 25.76),
    ('Dakar', -17.47, 14.72),
    ('New York', -74.01, 40.71),
    ('Halifax', -63.57, 44.65),
    ('Casablanca', -7.59, 33.57),
    ('London', -0.13, 51.51),
    ('Moscow', 37.62, 55.75),
    ('Mumbai', 72.88, 19.08),
    ('Lhasa', 91.10, 29.65),
    ('Beijing', 116.40, 39.90),
    ('Tokyo', 139.69, 35.69),
    ('Sydney', 151.21, -33.87),
    ('Hobart', 147.33, -42.88),
    ('Cape Town', 18.42, -33.92),
    ('Nairobi', 36.82, -1.29),
    ('Douala', 9.70, 4.05),
    ('Natal', -35.21, -5.79),
    ('Lima', -77.04, -12.05),
    ('Anchorage', -149.90, 61.22),
]


def model_files(key):
    """Rotation files, static polygons and other layers for a plate model."""
    if key == 'cao2024':
        d = WORK / 'cao2024' / '1.8Ga_model_GSF'
        return {
            'rotations': [d / '1000_0_rotfile.rot', d / '1800_1000_rotfile.rot'],
            'static_polygons': d / 'static_polygons.gpmlz',
            'continents': d / 'shapes_continents.gpmlz',
            'coastlines': d / 'shapes_coasts.gpmlz',
            'topologies': [d / '250-0_plate_boundaries.gpml', d / '410-250_plate_boundaries.gpml',
                           d / '1000-410_plate_boundaries.gpml', d / 'TopologyBuildingBlocks.gpml'],
        }
    if key in ('muller2022_mantle', 'muller2022_pmag'):
        d = WORK / 'muller2022'
        rot = (d / 'optimisation' / '1000_0_rotfile_MantleOpt.rot' if key == 'muller2022_mantle'
               else d / 'Rotations' / '1000_0_rotfile.rot')
        return {
            'rotations': [rot],
            'static_polygons': d / 'StaticPolygons' / 'shapes_static_polygons_Merdith_etal.gpml',
            'continents': d / 'Continents' / 'shapes_continents.gpml',
            'coastlines': d / 'Coastlines' / 'shapes_coastlines_Merdith_etal.gpmlz',
        }
    if key == 'paleomap':
        d = WORK / 'paleoatlas'
        g = next(d.rglob('PALEOMAP Global Plate Model'))
        return {'rotations': [g / 'PALEOMAP_PlateModel.rot'],
                'static_polygons': g / 'PALEOMAP_PlatePolygons.gpml'}
    raise KeyError(key)


def load_model(key):
    import pygplates
    f = model_files(key)
    rm = pygplates.RotationModel([str(p) for p in f['rotations']])
    return rm, f


def haversine_km(lon1, lat1, lon2, lat2):
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dl = math.radians(lon2 - lon1)
    a = math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * EARTH_RADIUS_KM * math.asin(min(1.0, math.sqrt(a)))


def write_json(path, obj):
    path = pathlib.Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(obj, indent=1) + '\n')
