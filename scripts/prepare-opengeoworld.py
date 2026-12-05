"""Split an OpenGeoWorld GeoJSON export into clipped, attributed app layers.
Requires shapely. Usage: python3 scripts/prepare-opengeoworld.py export.geojson
"""
import json
import sys
from pathlib import Path
from shapely.geometry import shape, mapping
from shapely.ops import unary_union

source = Path(sys.argv[1]) if len(sys.argv) > 1 else None
prefix = sys.argv[2] if len(sys.argv) > 2 else 'shibata-ogw'
label = sys.argv[3] if len(sys.argv) > 3 else 'Shibata City Hall'
if not source or not source.is_file():
    raise SystemExit('Usage: python3 scripts/prepare-opengeoworld.py <export.geojson>')
original = json.loads(source.read_text())
info = original.get('opengeoworld') or {}
if original.get('type') != 'FeatureCollection' or not str(info.get('generator', '')).startswith('OpenGeoWorld '):
    raise SystemExit('OpenGeoWorld GeoJSON export required')
area_features = [f for f in original['features'] if f.get('properties', {}).get('layer') == 'area']
if not area_features:
    raise SystemExit('OpenGeoWorld area feature required for clipping')
area = unary_union([shape(f['geometry']) for f in area_features])
if not area.is_valid:
    area = area.buffer(0)
layers = {'building': 'buildings', 'road': 'roads', 'railway': 'railways',
          'tree': 'trees', 'vegetation': 'trees', 'water': 'water'}
groups = {name: [] for name in set(layers.values())}
allowed = {'measured', 'mapped', 'estimated', 'generated'}
for feature in original['features']:
    props = feature.get('properties') or {}
    layer = layers.get(props.get('layer'))
    if not layer or not feature.get('geometry'):
        continue
    geom = shape(feature['geometry']).intersection(area)
    if geom.is_empty or geom.geom_type == 'GeometryCollection':
        continue
    quality = (props.get('height_from') if layer == 'buildings' else
               (props.get('position_from') or props.get('outline_from')) if layer == 'trees' else
               props.get('outline_from') or 'mapped')
    normalized = {**props, 'quality': quality if quality in allowed else 'unknown'}
    if layer == 'buildings':
        normalized['height'] = props.get('total_height_m') or props.get('height_m')
    groups[layer].append({**feature, 'geometry': mapping(geom), 'properties': normalized})
output = Path('public/data')
output.mkdir(parents=True, exist_ok=True)
origin = info.get('origin') or {}
for layer, features in sorted(groups.items()):
    if not features:
        print(layer, '0 (not written)')
        continue
    metadata = {
        'layer': layer,
        'source': f"{info['generator']} export / {features[0]['properties'].get('source', 'source in feature properties')}",
        'sourceUrl': 'https://urbangeoanalytics.com/opengeoworld/',
        'license': 'OpenGeoWorld MIT; underlying OSM ODbL and GSI terms (see attribution)',
        'quality': 'estimated' if layer == 'buildings' else 'unknown',
        'crs': 'EPSG:4326',
        'coverage': f"{label}, {info.get('radius_m')} m radius; origin {origin.get('lat')}, {origin.get('lon')}; clipped to exported area polygon",
        'height': 'total_height_m = min_height_m + height_m + roof_height_m; height_from retained per feature' if layer == 'buildings' else None,
        'heightUnit': 'm' if layer == 'buildings' else None,
        'derived': 'Clipped to the OpenGeoWorld area polygon; feature source and *_from fields retained',
        'attribution': info.get('attribution'),
        'provenance': info.get('provenance'),
    }
    path = output / f'{prefix}-{layer}.geojson'
    path.write_text(json.dumps({'type': 'FeatureCollection', 'metadata': metadata,
                                'opengeoworld': info, 'features': features}, ensure_ascii=False, separators=(',', ':')))
    print(path, len(features))
